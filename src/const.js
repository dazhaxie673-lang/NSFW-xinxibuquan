/** 扩展常量、续写视角、声线滤镜与默认配置。 */

export const EXT_ID = 'nsfw-lore-gen';
export const EXT_VERSION = '1.0.0';
export const STORE_NS = 'nsfw-lore-gen';
export const CONFIG_KEY = 'config';
export const SECRET_KEY = 'apiKey';
export const PROFILE_SECRETS_KEY = 'profileSecrets';

/** 续写人称衔接模式 */
export const PERSPECTIVE_MODES = [
    {
        id: 'auto_match',
        label: '顺应原文人称续写',
        badge: '无缝衔接',
        desc: '自动识别原条目是第三人称还是第一人称，顺着原文的人称、文风、叙事语感往后无缝续写。',
    },
    {
        id: 'first_person',
        label: '第一人称「我」自述',
        badge: '私密交底',
        desc: '原文保留不动，续写的私密模块统一采用角色本人「我」的口吻像交底私房账一样坦白。',
    },
    {
        id: 'full_rewrite',
        label: '整篇重铸为自述档案',
        badge: '全篇改写',
        desc: '把原条目连同新续写的 NSFW 模块一起重铸成通篇第一人称的完整角色自述。',
    },
];

/** 叙事声线滤镜：决定续写文字的文学笔触 */
export const VOICE_LENSES = [
    {
        id: 'seamless',
        label: '贴合原文笔触',
        tag: '续写默认',
        summary: '细读所选角色条目的用词密度、句式长短与时代语境，像原作者亲手往下续写一样自然。',
        directive: '仔细模仿目标条目原文的句式节奏、用词质感与世界观语境往下续写，不突兀换文风；同时落点具体、平实有肉感，靠动作细节与生理反应撑起张力。',
    },
    {
        id: 'ledger',
        label: '冷峻盘账',
        tag: 'A24 冷白',
        summary: '平实冷白、像冷静清点私房底账，克制却极有肉感。',
        directive: '行文像冷静清点私房底账：句子短促利落、落点具体，不煽情不喊口号，越是写到羞耻或失控处越用平实白描，靠微动作与生理破绽撑起张力。',
    },
    {
        id: 'diary',
        label: '深夜独白',
        tag: '私密手记',
        summary: '带呼吸停顿与自我审视的私密手记感，欲言又止却诚实。',
        directive: '行文带私密独白的呼吸停顿、自我审视与嘴硬后的诚实承认，突出角色面对自身欲望时的真实拉扯。',
    },
    {
        id: 'anatomy_mind',
        label: '心理侧写',
        tag: '高反差',
        summary: '敏锐剖析「日常身份规训如何被生理本能背叛」，适合高傲/清冷角色。',
        directive: '行文偏重敏锐的心理与生理反差侧写：清晰刻画角色平日端着的身份规训与亲密时身体本能如何互相拉扯、步步失守。',
    },
    {
        id: 'classical',
        label: '古风/奇幻白描',
        tag: '去现代词',
        summary: '剔除现代工业织物、医学与网络词汇，适配古风、仙侠、西幻世界书。',
        directive: '严格匹配古风或奇幻架空语境：严禁出现现代工业织物（如尼龙、蕾丝内衣、荷尔蒙、多巴胺、心理创伤等现代词），改用贴合角色时代背景的起居器物、衣料肌理与气血感官白描。',
    },
];

/** 三种写入/导出落盘模式（默认：原条目末尾续写；保留：单独角色世界书 & 同书拆分绿灯子条目） */
export const WRITE_MODES = [
    {
        id: 'append',
        label: '续写进原条目',
        badge: '默认 · 原文不动',
        desc: '原角色条目正文一字不改，将本次续写的私密模块追加到该条目末尾（若此前续写过则智能更新续写段）。',
    },
    {
        id: 'standalone_book',
        label: '生成单独角色世界书',
        badge: '专属多条目世界书',
        desc: '不动原世界书，为该角色单独创建/更新一本专属世界书（含常驻基础条目 + 按分组拆分的精准关键词触发私密条目，支持直接写入宿主或导出 JSON）！',
    },
    {
        id: 'companion',
        label: '同书独立绿灯子条目',
        badge: '省常驻 Token',
        desc: '在当前世界书内新建/更新一条「角色名 · 私密补全」关键词触发子条目，仅在亲密词出现时激活（带 2 轮粘滞）。',
    },
    {
        id: 'replace',
        label: '整篇覆盖原条目',
        badge: '重铸模式用',
        desc: '用完整结果替换原条目全文（写入前自动永久备份初始原文）。',
    },
];

/** 各分组在「单独角色世界书」中自动挂载的默认情境触发词 */
export const GROUP_TRIGGER_KEYWORDS = {
    body: ['脱衣', '宽衣', '沐浴', '擦身', '赤裸', '肌肤', '锁骨', '耳后', '腰', '胸', '腿', '体温', '体香', '敏感', '触碰', '抚摸'],
    desire: ['情欲', '渴望', '想要', '忍耐', '夜深', '燥热', '自慰', '排解', '初夜', '经验', '过往', '发烫'],
    mind: ['害羞', '羞耻', '矜持', '拒绝', '推开', '抗拒', '底线', '雷区', '求饶', '索要', '嘴硬', '破防', '失控'],
    interact: ['亲吻', '接吻', '吻', '喘息', '呻吟', '低语', '勾引', '主动', '撩拨', '吃醋', '嫉妒', '独占', '名分'],
    kink: ['抱起', '按住', '深入', '体位', '节奏', '高潮', '痉挛', '性癖', '事后', '清理', '吻痕', '留痕', '穿衣'],
};

/** 绿灯私密子条目默认次级触发词 */
export const DEFAULT_INTIMATE_TRIGGER_KEYS = [
    '亲吻', '接吻', '吻', '拥抱', '抱紧', '喘息', '耳根', '锁骨',
    '衣领', '脱', '床', '贴近', '体温', '颤抖', '膝盖', '腰',
    '抚摸', '指尖', '滚烫', '潮红', '呼吸', '亲昵',
];

/** 默认最长等待/空闲自动断联时间：30 分钟（适配慢速深度思考模型、大批量续写与本地推理） */
export const DEFAULT_TIMEOUT_MINUTES = 30;
export const DEFAULT_TIMEOUT_MS = DEFAULT_TIMEOUT_MINUTES * 60 * 1000;

export const DEFAULT_CONFIG = {
    baseURL: 'https://api.openai.com/v1',
    model: '',
    temperature: 0.85,
    maxTokens: 4096,
    /** 自动断联超时时长（分钟），默认 30 分钟 */
    timeoutMinutes: DEFAULT_TIMEOUT_MINUTES,
    /** 自定义请求头，JSON 对象文本 */
    headers: '',
    /** 自定义系统提示词；空字符串表示用内置的 */
    systemPrompt: '',
    /** 是否启用 SSE 流式实时输出 */
    stream: true,
    /** 生成协议：'openui' (Thesys OpenUI 交互续写流) | 'markdown' (直出文本续写流) */
    protocol: 'openui',
    /** 续写人称模式：'auto_match' (顺应原文) | 'first_person' (第一人称自述) | 'full_rewrite' (整篇重铸) */
    perspective: 'auto_match',
    /** 是否优先借用 SillyTavern / TauriTavern 宿主当前已连接的生成接口 */
    useHostApi: false,
    /** 是否在同名或勾选时联动当前打开的角色卡信息 */
    linkActiveCard: true,
    /** 写入策略：默认 'append'（原条目末尾续写） */
    writeMode: 'append',
    /** 拆分绿灯子条目时的次级触发词（逗号分隔） */
    companionKeys: DEFAULT_INTIMATE_TRIGGER_KEYS.join(', '),
    /** 叙事声线滤镜 */
    voiceLens: 'seamless',
    /** 视觉主题：'darkroom' (A24 暗房胶片) | 'manuscript' (暖白手稿纸) */
    theme: 'darkroom',
    /** 多接口预设槽位 */
    profiles: [],
    activeProfileId: '',
    /** 锁定的模块 id（重生成或微调时保持原样） */
    pinnedModules: [],
    /** 上次选的世界书 file_id 与条目 uid */
    worldBook: '',
    entryUid: null,
    /** 上次勾选的模块 id */
    modules: ['body_detail', 'erogenous', 'psychology', 'foreplay_talk'],
};
