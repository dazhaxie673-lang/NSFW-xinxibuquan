/**
 * OpenAI 兼容接口客户端：
 * - 支持 30 分钟（默认 1,800,000 ms，可自定义）超长连接与空闲看门狗保护
 * - 支持网关/移动网络中途断流自动重连与断点无缝续接（30 分钟窗口内绝不轻易丢稿）
 * - 支持 SSE 实时流式输出、推理模型 <think> 剥离、宿主 API 借用与连通测速
 */

import { DEFAULT_TIMEOUT_MINUTES, DEFAULT_TIMEOUT_MS } from './const.js';

const RETRYABLE_HTTP_STATUS = new Set([408, 429, 502, 503, 504, 522, 524]);
const MAX_AUTO_RECONNECTS = 4;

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

/** 将分钟配置安全转换为毫秒（默认 30 分钟，范围 1 ~ 120 分钟）。 */
export function resolveTimeoutMs(timeoutMinutes) {
    const mins = Number(timeoutMinutes);
    if (!Number.isFinite(mins) || mins <= 0) return DEFAULT_TIMEOUT_MS;
    return Math.min(120, Math.max(1, mins)) * 60 * 1000;
}

/**
 * 创建带滑动空闲看门狗（默认 30 分钟）与外部用户取消信号联动的控制器。
 * 只要流式通道有任意字节/心跳到达，touch() 就会刷新 30 分钟计时器。
 */
export function createManagedTimeoutController({ userSignal, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
    const controller = new AbortController();
    let timedOut = false;
    let timer = null;

    const arm = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            timedOut = true;
            controller.abort(new Error(`TIMEOUT_${timeoutMs}`));
        }, timeoutMs);
    };

    const onUserAbort = () => {
        clearTimeout(timer);
        controller.abort(userSignal?.reason);
    };

    if (userSignal) {
        if (userSignal.aborted) onUserAbort();
        else userSignal.addEventListener('abort', onUserAbort, { once: true });
    }

    arm();

    return {
        signal: controller.signal,
        touch: arm,
        isTimedOut: () => timedOut,
        isUserAborted: () => Boolean(userSignal?.aborted),
        cleanup() {
            clearTimeout(timer);
            if (userSignal) userSignal.removeEventListener('abort', onUserAbort);
        },
    };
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

function isTransientNetworkError(err) {
    if (!err) return false;
    if (err.retryable === true) return true;
    if (err.name === 'TypeError') return true;
    const msg = String(err.message ?? '');
    return /network|fetch|terminated|reset|incomplete|aborted|socket|stream|timeout|502|503|504|524/i.test(msg);
}

async function sleepWithAbort(ms, userSignal) {
    if (userSignal?.aborted) {
        const err = new Error('Aborted');
        err.name = 'AbortError';
        throw err;
    }
    await new Promise((resolve, reject) => {
        const id = setTimeout(resolve, ms);
        const onAbort = () => {
            clearTimeout(id);
            const err = new Error('Aborted');
            err.name = 'AbortError';
            reject(err);
        };
        userSignal?.addEventListener('abort', onAbort, { once: true });
    });
}

/**
 * 单次底层 HTTP 请求尝试（受 30 分钟滑动看门狗保护）。
 */
async function executeSingleAttempt({
    endpoint,
    apiKey,
    model,
    temperature,
    maxTokens,
    messages,
    headers,
    wantStream,
    timeoutMs,
    userSignal,
    accumulatedPrefix = '',
    onProgress,
}) {
    const guard = createManagedTimeoutController({ userSignal, timeoutMs });
    let localRaw = '';
    let localReasoning = '';
    let sawStreamDone = false;

    try {
        const response = await fetch(endpoint, {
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
            signal: guard.signal,
        });

        guard.touch();

        if (!response.ok) {
            const text = await response.text().catch(() => '');
            if (response.status === 401 || response.status === 403) {
                throw new Error(`鉴权失败 (${response.status})，请检查 API Key 或该 Key 是否拥有此模型权限`);
            }
            const err = new Error(`接口返回 ${response.status}: ${text.slice(0, 320)}`);
            if (RETRYABLE_HTTP_STATUS.has(response.status)) err.retryable = true;
            throw err;
        }

        const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
        if (!wantStream || !response.body || contentType.includes('application/json')) {
            const data = await response.json().catch(() => null);
            guard.touch();
            const raw = data?.choices?.[0]?.message?.content ?? data?.choices?.[0]?.text ?? '';
            if (typeof raw !== 'string' || raw.trim() === '') {
                throw new Error('接口没有返回可用的文本内容');
            }
            localRaw = raw;
            sawStreamDone = true;
            onProgress?.({ fullRaw: accumulatedPrefix + localRaw, delta: localRaw, reasoning: '', done: true });
            return { raw: localRaw, reasoning: '', completedCleanly: true };
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';

        const processLine = line => {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith(':')) return; // SSE 注释心跳行（已在 read 后 touch 刷新 30 分钟计时）
            const payload = trimmed.startsWith('data:') ? trimmed.slice(5).trim() : trimmed;
            if (payload === '[DONE]') {
                sawStreamDone = true;
                return;
            }
            try {
                const parsed = JSON.parse(payload);
                const choice = parsed?.choices?.[0];
                if (choice?.finish_reason) sawStreamDone = true;
                const deltaObj = choice?.delta ?? choice?.message ?? {};
                const reasoningDelta = deltaObj?.reasoning_content ?? deltaObj?.reasoning ?? '';
                if (typeof reasoningDelta === 'string' && reasoningDelta) {
                    localReasoning += reasoningDelta;
                }
                const piece = deltaObj?.content ?? choice?.text ?? '';
                if (typeof piece === 'string' && piece) {
                    localRaw += piece;
                    onProgress?.({
                        fullRaw: accumulatedPrefix + localRaw,
                        delta: piece,
                        reasoning: localReasoning,
                        done: false,
                    });
                } else if (reasoningDelta) {
                    onProgress?.({
                        fullRaw: accumulatedPrefix + localRaw,
                        delta: '',
                        reasoning: localReasoning,
                        done: false,
                    });
                }
            } catch {
                // 忽略非 JSON 心跳行
            }
        };

        try {
            while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                guard.touch(); // 任意数据块到达即重置 30 分钟自动断联计时器
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split(/\r?\n/);
                buffer = lines.pop() ?? '';
                for (const line of lines) processLine(line);
            }
            buffer += decoder.decode();
            if (buffer.trim()) {
                if (localRaw === '' && buffer.trim().startsWith('{')) {
                    try {
                        const parsed = JSON.parse(buffer.trim());
                        const direct = parsed?.choices?.[0]?.message?.content ?? parsed?.choices?.[0]?.text ?? '';
                        if (direct) {
                            localRaw = direct;
                            sawStreamDone = true;
                        }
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

        return { raw: localRaw, reasoning: localReasoning, completedCleanly: sawStreamDone || localRaw.length > 0 };
    } catch (error) {
        if (guard.isUserAborted()) {
            const abortErr = new Error('Aborted');
            abortErr.name = 'AbortError';
            throw abortErr;
        }
        if (guard.isTimedOut()) {
            const mins = Math.round(timeoutMs / 60000);
            const timeoutErr = new Error(`请求超过 ${mins} 分钟无响应，已自动断联（已接收 ${accumulatedPrefix.length + localRaw.length} 字）`);
            timeoutErr.partialRaw = accumulatedPrefix + localRaw;
            timeoutErr.isTimeout = true;
            throw timeoutErr;
        }
        error.partialChunk = localRaw;
        throw error;
    } finally {
        guard.cleanup();
    }
}

/**
 * 流式或非流式补全：
 * - 默认允许长达 30 分钟（timeoutMinutes = 30）的思考/生成窗口；
 * - 若中间网关（如 Cloudflare 100s / Nginx 60s）在 30 分钟窗口内提前掐断连接，自动重连或从断点无缝续接！
 */
export async function chatStream(options) {
    const {
        baseURL,
        apiKey,
        model,
        temperature,
        maxTokens,
        timeoutMinutes = DEFAULT_TIMEOUT_MINUTES,
        messages,
        signal,
        headers,
        stream = true,
        useHostApi = false,
        onChunk,
        onReconnect,
    } = options;

    if (useHostApi || (typeof globalThis.__NSFW_LORE_MOCK_STREAM__ === 'function' && String(baseURL).startsWith('mock://'))) {
        return generateViaHost({ messages, signal, onChunk });
    }

    if (!String(model ?? '').trim()) throw new Error('请先填写模型名');

    const endpoint = chatEndpoint(baseURL);
    const wantStream = Boolean(stream);
    const timeoutMs = resolveTimeoutMs(timeoutMinutes);
    const deadline = Date.now() + timeoutMs;

    let accumulatedContent = '';
    let accumulatedReasoning = '';
    let attempt = 0;

    const emitUnified = (rawText, deltaText, reasoningText, done) => {
        const split = splitThinkingBlock(rawText);
        const combinedThinking = [accumulatedReasoning, reasoningText, split.thinking].filter(Boolean).join('\n');
        onChunk?.({
            text: split.content,
            delta: deltaText,
            thinking: combinedThinking,
            isThinking: !done && (split.isThinking || (combinedThinking !== '' && split.content === '')),
            done,
        });
    };

    while (true) {
        const remainingMs = deadline - Date.now();
        if (remainingMs <= 1000) {
            if (accumulatedContent.trim()) break;
            throw new Error(`请求已达 ${Math.round(timeoutMs / 60000)} 分钟最长等待上限，已自动断联`);
        }

        const attemptMessages = accumulatedContent.trim() === ''
            ? messages
            : [
                ...messages,
                { role: 'assistant', content: accumulatedContent },
                {
                    role: 'user',
                    content: '连接刚才在传输中途断开。请紧接你上一条输出的末尾最后一个字符往后继续输出剩余未完成的部分，严禁重复已输出过的前文，也不要加任何解释或开场白。',
                },
            ];

        try {
            const res = await executeSingleAttempt({
                endpoint,
                apiKey,
                model,
                temperature,
                maxTokens,
                messages: attemptMessages,
                headers,
                wantStream,
                timeoutMs: remainingMs,
                userSignal: signal,
                accumulatedPrefix: accumulatedContent,
                onProgress: ({ fullRaw, delta, reasoning, done }) => {
                    emitUnified(fullRaw, delta, reasoning, done);
                },
            });

            accumulatedContent += res.raw;
            if (res.reasoning) accumulatedReasoning += `\n${res.reasoning}`;
            break;
        } catch (error) {
            if (error?.name === 'AbortError') throw error;

            // 先把本次断流前已经收到的正文片段抢救进累积缓冲
            if (typeof error?.partialChunk === 'string' && error.partialChunk) {
                const splitPartial = splitThinkingBlock(error.partialChunk);
                if (splitPartial.content) {
                    accumulatedContent += splitPartial.content;
                }
            }

            const leftMs = deadline - Date.now();
            const canRetry = !error?.isTimeout
                && attempt < MAX_AUTO_RECONNECTS
                && leftMs > 5000
                && isTransientNetworkError(error);

            if (!canRetry) {
                // 若已经收到了可观的正文但最后一次重连仍失败，保留已生成内容给上层，避免前功尽弃
                if (accumulatedContent.trim().length >= 80) {
                    emitUnified(accumulatedContent, '', '', true);
                    return accumulatedContent.trim();
                }
                throw error;
            }

            attempt += 1;
            const leftMin = Math.max(1, Math.ceil(leftMs / 60000));
            const backoffMs = Math.min(6000, 1200 * attempt);
            onReconnect?.({
                attempt,
                maxAttempts: MAX_AUTO_RECONNECTS,
                leftMinutes: leftMin,
                hasPartial: accumulatedContent.length > 0,
            });
            await sleepWithAbort(backoffMs, signal);
        }
    }

    const finalSplit = splitThinkingBlock(accumulatedContent);
    const resultText = (finalSplit.content || accumulatedContent).trim();
    if (!resultText) {
        throw new Error('响应已结束，但未收到有效正文内容');
    }
    emitUnified(accumulatedContent, '', '', true);
    return resultText;
}

/** 兼容旧版一次性补全签名。 */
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
    const guard = createManagedTimeoutController({ timeoutMs: 60_000 });
    try {
        const response = await fetch(url, {
            headers: { ...authHeaders(apiKey), ...(headers ?? {}) },
            signal: guard.signal,
        });
        if (!response.ok) throw new Error(`/models 返回 ${response.status}`);
        const data = await response.json().catch(() => null);
        const list = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
        return list.map(item => String(item?.id ?? item)).filter(Boolean);
    } finally {
        guard.cleanup();
    }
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
        if (!String(model ?? '').trim()) {
            throw new Error('/models 不可用，请先填写模型名再测速');
        }
        await chatStream({
            baseURL,
            apiKey,
            model,
            maxTokens: 8,
            temperature: 0,
            timeoutMinutes: 2,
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
