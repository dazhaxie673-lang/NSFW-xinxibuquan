/** 扩展常量与默认值。 */

export const EXT_ID = 'nsfw-lore-gen';
export const STORE_NS = 'nsfw-lore-gen';
export const CONFIG_KEY = 'config';
export const SECRET_KEY = 'apiKey';

export const DEFAULT_CONFIG = {
    baseURL: 'https://api.openai.com/v1',
    model: '',
    temperature: 0.85,
    maxTokens: 4096,
    /** 自定义请求头，JSON 对象文本 */
    headers: '',
    /** 自定义系统提示词；空字符串表示用内置的 */
    systemPrompt: '',
    /** 上次选的世界书 file_id 与条目 uid */
    worldBook: '',
    entryUid: null,
    /** 上次勾选的模块 id */
    modules: [],
};
