/** 自定义 OpenAI 兼容接口的最小客户端。 */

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

/**
 * 调一次补全，返回纯文本。
 * @param {{ baseURL: string, apiKey: string, model: string, temperature?: number,
 *           maxTokens?: number, messages: Array<{role:string,content:string}>,
 *           signal?: AbortSignal, headers?: Record<string,string> }} options
 */
export async function chatComplete({ baseURL, apiKey, model, temperature, maxTokens, messages, signal, headers }) {
    if (!String(model ?? '').trim()) throw new Error('请先填写模型名');
    const response = await fetch(chatEndpoint(baseURL), {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...authHeaders(apiKey),
            ...(headers ?? {}),
        },
        body: JSON.stringify({
            model,
            messages,
            temperature: Number.isFinite(temperature) ? temperature : 0.85,
            max_tokens: Number.isFinite(maxTokens) ? maxTokens : 4096,
            stream: false,
        }),
        signal,
    });

    if (!response.ok) {
        const text = await response.text().catch(() => '');
        if (response.status === 401 || response.status === 403) {
            throw new Error(`鉴权失败 (${response.status})，检查 API Key 或该 Key 是否允许此模型`);
        }
        throw new Error(`接口返回 ${response.status}: ${text.slice(0, 300)}`);
    }

    const data = await response.json().catch(() => null);
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content === 'string' && content.trim() !== '') return content;

    const alt = data?.choices?.[0]?.text;
    if (typeof alt === 'string' && alt.trim() !== '') return alt;
    throw new Error('接口没有返回可用的文本内容');
}

/** 拉模型列表，失败就当不支持（很多中转没有 /models）。 */
export async function listModels(baseURL, apiKey, headers) {
    const base = String(baseURL ?? '').trim().replace(/\/+$/, '');
    if (base === '') throw new Error('请先填写 Base URL');
    const url = base.endsWith('/models') ? base : `${base}/models`;
    const response = await fetch(url, { headers: { ...authHeaders(apiKey), ...(headers ?? {}) } });
    if (!response.ok) throw new Error(`/models 返回 ${response.status}`);
    const data = await response.json().catch(() => null);
    const list = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
    return list.map(item => String(item?.id ?? item)).filter(Boolean);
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
