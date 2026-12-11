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
    tiers: ['light', 'medium'],
    /** 用户逐条勾选的字段；为空表示用 tiers 里的档位全选 */
    fields: [],
    /** 让模型自己判断哪些字段需要新增/重写 */
    autoPick: false,
    skipExisting: true,
    extraRequirement: '',
    worldBook: '',
    wrapTag: true,
    /** 自定义请求头，一行一个 `Name: value` */
    headers: '',
    /** 自定义系统提示词；空字符串表示用内置的 */
    systemPrompt: '',
};

/** SillyTavern WorldInfoEntry 的完整默认结构，缺字段会让宿主世界书面板报错。 */
export const ENTRY_TEMPLATE = {
    key: [],
    keysecondary: [],
    comment: '',
    content: '',
    constant: false,
    vectorized: false,
    selective: false,
    selectiveLogic: 0,
    addMemo: true,
    order: 100,
    position: 4,
    disable: false,
    ignoreBudget: false,
    excludeRecursion: false,
    preventRecursion: false,
    matchPersonaDescription: false,
    matchCharacterDescription: false,
    matchCharacterPersonality: false,
    matchCharacterDepthPrompt: false,
    matchScenario: false,
    matchCreatorNotes: false,
    delayUntilRecursion: 0,
    probability: 100,
    useProbability: true,
    depth: 4,
    outletName: '',
    group: '',
    groupOverride: false,
    groupWeight: 100,
    scanDepth: null,
    caseSensitive: null,
    matchWholeWords: null,
    useGroupScoring: null,
    automationId: '',
    role: 0,
    sticky: null,
    cooldown: null,
    delay: null,
    triggers: [],
};

/** 按分组给 order：感官 110 / 性癖 120 / 开发 130，只是排序，不影响触发。 */
export const TIER_ORDER = { light: 110, medium: 120, heavy: 130 };

export const TIER_LABEL = { light: '感官', medium: '性癖', heavy: '开发' };
