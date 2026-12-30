/**
 * OpenAI 兼容接口客户端：支持 SSE 实时流式输出、思考链剥离、宿主 API 借用、连通性测速与非流式自动回退。
 */

/** "https://x/v1" / "https://x/v1/" / "…/chat/completions" 都归一到 chat completions 端点。 */
export function chatEndpoint(baseURL) {
    const base = String(baseURL ?? '').trim().replace(/\/+$/, '');
    if (base === '') throw new Error('请先填写 Base URL');
    if (base.endsWith('/chat/completions')) return base;
    return `${base}/chat/completions`;
}

function authHeaders(apiKey) {
    const key = String(apiKey ?? '').trim();
    return key ? { Authorization: `Bearer ${key}` } : {};
}

/**
 * 兼容旧配置的行解析器：一行一个 `Name: value`，`#` 开头是注释。
 * @param {string} text
 * @returns {Record<string, string>}
 */
export function parseHeaderLines(text) {
    const out = {};
    for (const line of String(text ?? '').split(/\r?\n/)) {
        const trimmed = line.trim();
        if (trimmed === '' || trimmed.startsWith('#')) continue;
        const colon = trimmed.indexOf(':');
        if (colon <= 0) continue;
        const name = trimmed.slice(0, colon).trim();
        const value = trimmed.slice(colon + 1).trim();
        if (name === '' || value === '') continue;
        try {
            new Headers([[name, value]]);
        } catch {
            continue;
        }
        out[name] = value;
    }
    return out;
}

/**
 * 解析自定义标头。默认格式是 JSON 对象：
 *   {"HTTP-Referer": "https://example.com", "X-Api-Key": "sk-1"}
 * 为了兼容旧配置，也接受一行一个 `Name: value` 的写法。
 * @param {string} text
 * @returns {Record<string, string>}
 */
export function parseHeaders(text) {
    const raw = String(text ?? '').trim();
    if (raw === '') return {};

    if (raw.startsWith('{') || raw.startsWith('[')) {
        let parsed;
        try {
            parsed = JSON.parse(raw);
        } catch (error) {
            throw new Error(`标头 JSON 格式有误：${error.message}`);
        }
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
            throw new Error('标头必须是 JSON 对象，例如 {"X-Api-Key":"sk-1"}');
        }
        const out = {};
        for (const [rawName, rawValue] of Object.entries(parsed)) {
            const name = String(rawName).trim();
            if (name === '') continue;
            if (rawValue !== null && typeof rawValue === 'object') {
                throw new Error(`标头「${name}」的值必须是字符串`);
            }
            const value = String(rawValue ?? '').trim();
            if (value === '') continue;
            try {
                new Headers([[name, value]]);
            } catch {
                throw new Error(`标头名不合法：${name}`);
            }
            out[name] = value;
        }
        return out;
    }

    return parseHeaderLines(raw);
}

/** 剥离部分推理模型混在正文开头的 <think>...</think> 块，同时保留给状态栏展示。 */
export function splitThinkingBlock(rawText) {
    const text = String(rawText ?? '');
    const openMatch = text.match(/^\s*<think>([\s\S]*?)(?:<\/think>|$)/i);
    if (!openMatch) {
        return { content: text, thinking: '', isThinking: false };
    }
    const closed = /<\/think>/i.test(text);
    const thinking = openMatch[1].trim();
    const content = closed ? text.replace(/^\s*<think>[\s\S]*?<\/think>\s*/i, '') : '';
    return { content, thinking, isThinking: !closed };
}

/** 检查宿主是否暴露了可用的静默生成函数（SillyTavern / TauriTavern）。 */
export function canUseHostGenerator() {
    const ctx = globalThis.SillyTavern?.getContext?.();
    return Boolean(
        typeof globalThis.__NSFW_LORE_MOCK_STREAM__ === 'function'
        || typeof ctx?.generateRaw === 'function'
        || typeof ctx?.generateQuietPrompt === 'function',
    );
}

/** 借用宿主当前已连接的大模型生成。 */
async function generateViaHost({ messages, signal, onChunk }) {
    if (typeof globalThis.__NSFW_LORE_MOCK_STREAM__ === 'function') {
        return globalThis.__NSFW_LORE_MOCK_STREAM__({ messages, signal, onChunk });
    }
    const ctx = globalThis.SillyTavern?.getContext?.();
    const sys = messages.find(m => m.role === 'system')?.content ?? '';
    const usr = messages.filter(m => m.role !== 'system').map(m => m.content).join('\n\n');

    if (typeof ctx?.generateRaw === 'function') {
        const res = await ctx.generateRaw({
            systemPrompt: sys,
            prompt: usr,
            quietToLoud: false,
        });
        const out = String(res ?? '').trim();
        if (!out) throw new Error('宿主 generateRaw 未返回文本');
        onChunk?.({ text: out, delta: out, thinking: '', isThinking: false, done: true });
        return out;
    }
    if (typeof ctx?.generateQuietPrompt === 'function') {
        const combined = sys ? `${sys}\n\n${usr}` : usr;
        const res = await ctx.generateQuietPrompt(combined, false, false);
        const out = String(res ?? '').trim();
        if (!out) throw new Error('宿主 generateQuietPrompt 未返回文本');
        onChunk?.({ text: out, delta: out, thinking: '', isThinking: false, done: true });
        return out;
    }
    throw new Error('当前宿主未暴露 generateRaw / generateQuietPrompt，请关闭「借用宿主接口」并填写独立 API');
}

/**
 * 流式或非流式补全（默认 SSE 流式，若中转站直接返回 JSON 对象也能无缝兼容）。
 * @param {{
 *   baseURL: string,
 *   apiKey: string,
 *   model: string,
 *   temperature?: number,
 *   maxTokens?: number,
 *   messages: Array<{role:string,content:string}>,
 *   signal?: AbortSignal,
 *   headers?: Record<string,string>,
 *   stream?: boolean,
 *   useHostApi?: boolean,
 *   onChunk?: (info: { text: string, delta: string, thinking: string, isThinking: boolean, done: boolean }) => void
 * }} options
 */
export async function chatStream(options) {
    const {
        baseURL,
        apiKey,
        model,
        temperature,
        maxTokens,
        messages,
        signal,
        headers,
        stream = true,
        useHostApi = false,
        onChunk,
    } = options;

    // 演示沙盒或显式启用宿主 API
    if (useHostApi || (typeof globalThis.__NSFW_LORE_MOCK_STREAM__ === 'function' && String(baseURL).startsWith('mock://'))) {
        return generateViaHost({ messages, signal, onChunk });
    }

    if (!String(model ?? '').trim()) throw new Error('请先填写模型名');

    const wantStream = Boolean(stream);
    const response = await fetch(chatEndpoint(baseURL), {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Accept: wantStream ? 'text/event-stream, application/json' : 'application/json',
            ...authHeaders(apiKey),
            ...(headers ?? {}),
        },
        body: JSON.stringify({
            model,
            messages,
            temperature: Number.isFinite(temperature) ? temperature : 0.85,
            max_tokens: Number.isFinite(maxTokens) ? maxTokens : 4096,
            stream: wantStream,
        }),
        signal,
    });

    if (!response.ok) {
        const text = await response.text().catch(() => '');
        if (response.status === 401 || response.status === 403) {
            throw new Error(`鉴权失败 (${response.status})，请检查 API Key 或该 Key 是否拥有此模型权限`);
        }
        throw new Error(`接口返回 ${response.status}: ${text.slice(0, 320)}`);
    }

    const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
    // 非流式或中转站忽略了 stream:true 直接返回 JSON
    if (!wantStream || !response.body || contentType.includes('application/json')) {
        const data = await response.json().catch(() => null);
        const raw = data?.choices?.[0]?.message?.content ?? data?.choices?.[0]?.text ?? '';
        if (typeof raw !== 'string' || raw.trim() === '') {
            throw new Error('接口没有返回可用的文本内容');
        }
        const split = splitThinkingBlock(raw);
        const finalContent = split.content || raw;
        onChunk?.({
            text: finalContent,
            delta: finalContent,
            thinking: split.thinking,
            isThinking: false,
            done: true,
        });
        return finalContent;
    }

    // SSE 流式读取
    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let fullRaw = '';
    let reasoningAcc = '';

    const emitProgress = (deltaText, done = false) => {
        const split = splitThinkingBlock(fullRaw);
        const combinedThinking = [reasoningAcc, split.thinking].filter(Boolean).join('\n');
        onChunk?.({
            text: split.content,
            delta: deltaText,
            thinking: combinedThinking,
            isThinking: !done && (split.isThinking || (reasoningAcc !== '' && split.content === '')),
            done,
        });
    };

    const processLine = line => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith(':')) return;
        const payload = trimmed.startsWith('data:') ? trimmed.slice(5).trim() : trimmed;
        if (payload === '[DONE]') return;
        try {
            const parsed = JSON.parse(payload);
            const choice = parsed?.choices?.[0];
            const deltaObj = choice?.delta ?? choice?.message ?? {};
            const reasoningDelta = deltaObj?.reasoning_content ?? deltaObj?.reasoning ?? '';
            if (typeof reasoningDelta === 'string' && reasoningDelta) {
                reasoningAcc += reasoningDelta;
            }
            const piece = deltaObj?.content ?? choice?.text ?? '';
            if (typeof piece === 'string' && piece) {
                fullRaw += piece;
                emitProgress(piece, false);
            } else if (reasoningDelta) {
                emitProgress('', false);
            }
        } catch {
            // 忽略非 JSON 心跳行
        }
    };

    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() ?? '';
            for (const line of lines) processLine(line);
        }
        buffer += decoder.decode();
        if (buffer.trim()) {
            // 某些不规范网关没有发 data: 前缀而是直接吐了整块 JSON
            if (fullRaw === '' && buffer.trim().startsWith('{')) {
                try {
                    const parsed = JSON.parse(buffer.trim());
                    const direct = parsed?.choices?.[0]?.message?.content ?? parsed?.choices?.[0]?.text ?? '';
                    if (direct) fullRaw = direct;
                } catch {
                    for (const line of buffer.split(/\r?\n/)) processLine(line);
                }
            } else {
                for (const line of buffer.split(/\r?\n/)) processLine(line);
            }
        }
    } finally {
        reader.releaseLock();
    }

    const finalSplit = splitThinkingBlock(fullRaw);
    const resultText = (finalSplit.content || fullRaw).trim();
    if (!resultText) {
        throw new Error('流式响应已结束，但未收到有效正文内容');
    }
    emitProgress('', true);
    return resultText;
}

/**
 * 兼容旧版一次性补全签名。
 */
export async function chatComplete(options) {
    return chatStream({ ...options, stream: false });
}

/** 拉模型列表，失败就当不支持（很多中转没有 /models）。 */
export async function listModels(baseURL, apiKey, headers) {
    if (String(baseURL ?? '').startsWith('mock://')) {
        return ['openui-argon-director', 'claude-sonnet-4-5', 'gemini-2.5-pro', 'deepseek-v3'];
    }
    const base = String(baseURL ?? '').trim().replace(/\/+$/, '');
    if (base === '') throw new Error('请先填写 Base URL');
    const url = base.endsWith('/models') ? base : `${base}/models`;
    const response = await fetch(url, { headers: { ...authHeaders(apiKey), ...(headers ?? {}) } });
    if (!response.ok) throw new Error(`/models 返回 ${response.status}`);
    const data = await response.json().catch(() => null);
    const list = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
    return list.map(item => String(item?.id ?? item)).filter(Boolean);
}

/** 一键测试接口连通性与首包延迟（ms）。 */
export async function pingEndpoint({ baseURL, apiKey, model, headers }) {
    const t0 = performance.now();
    if (String(baseURL ?? '').startsWith('mock://')) {
        await new Promise(r => setTimeout(r, 90));
        return { ok: true, latencyMs: Math.round(performance.now() - t0), mode: '内置沙盒演示流' };
    }
    try {
        const models = await listModels(baseURL, apiKey, headers);
        return {
            ok: true,
            latencyMs: Math.round(performance.now() - t0),
            mode: `/models 可用 (${models.length} 个模型)`,
        };
    } catch {
        // 某些中转站屏蔽了 /models，退回发一个 1-token 探针
        if (!String(model ?? '').trim()) {
            throw new Error('/models 不可用，请先填写模型名再测速');
        }
        await chatStream({
            baseURL,
            apiKey,
            model,
            maxTokens: 8,
            temperature: 0,
            stream: false,
            headers,
            messages: [{ role: 'user', content: 'ping' }],
        });
        return {
            ok: true,
            latencyMs: Math.round(performance.now() - t0),
            mode: 'Chat 探针响应正常',
        };
    }
}

/** 从模型输出里抠出 JSON 数组：容忍 ```json 围栏、前言、尾随逗号。 */
export function extractJsonArray(text) {
    let body = String(text ?? '').trim();
    const fence = body.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence) body = fence[1].trim();

    const start = body.indexOf('[');
    const end = body.lastIndexOf(']');
    if (start === -1 || end === -1 || end <= start) {
        throw new Error(`模型没有返回 JSON 数组，原始内容开头：${body.slice(0, 160)}`);
    }
    const slice = body.slice(start, end + 1);
    try {
        return JSON.parse(slice);
    } catch {
        const cleaned = slice.replace(/,(\s*[}\]])/g, '$1');
        return JSON.parse(cleaned);
    }
}

/** 估算中英混排世界书条目的上下文 Token 数（CJK ~0.68 token/字，ASCII ~0.26 token/字符）。 */
export function estimateTokens(text) {
    const str = String(text ?? '');
    if (!str) return 0;
    let cjk = 0;
    let other = 0;
    for (let i = 0; i < str.length; i += 1) {
        const code = str.charCodeAt(i);
        if (code >= 0x2e80 && code <= 0x9fff) cjk += 1;
        else other += 1;
    }
    return Math.max(1, Math.round(cjk * 0.68 + other * 0.27));
}
