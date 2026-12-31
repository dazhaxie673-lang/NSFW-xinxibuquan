/** 扩展常量与默认配置。 */

export const EXT_ID = 'nsfw-lore-gen';
export const EXT_VERSION = '2.4.0';
export const STORE_NS = 'nsfw-lore-gen';
export const CONFIG_KEY = 'config';
export const SECRET_KEY = 'apiKey';
export const PROFILE_SECRETS_KEY = 'profileSecrets';

/** 默认最长等待/空闲自动断联时间：30 分钟 */
export const DEFAULT_TIMEOUT_MINUTES = 30;
export const DEFAULT_TIMEOUT_MS = DEFAULT_TIMEOUT_MINUTES * 60 * 1000;

/** 改写/续写判定模式 */
export const REWRITE_MODES = [
    {
        id: 'auto',
        label: '智能判断（推荐）',
        desc: '原文不是第一人称 Markdown 自述 → 借鉴原文全部设定，整篇复写为第一人称 MD 自述；原文已是第一人称 MD → 在原基础上无缝续写。',
    },
    {
        id: 'rewrite',
        label: '强制全篇复写为自述',
        desc: '无论原文当前是什么格式，均吸收原文事实整篇重写为第一人称「我」的 Markdown 自述。',
    },
    {
        id: 'continue',
        label: '仅在原文末尾续写',
        desc: '不动原文已有段落，只将本次所选身体部位以第一人称 Markdown 小节续写到末尾。',
    },
];

/** 落盘目标 */
export const WRITE_MODES = [
    {
        id: 'smart_entry',
        label: '写入当前条目',
        desc: '全篇复写时替换原条目正文（自动永久备份原文）；续写时无缝追加/更新至原条目末尾。',
    },
    {
        id: 'standalone_book',
        label: '另存为单独角色世界书',
        desc: '不动原书，为该角色单独生成一本专属多条目世界书（含基础自述 + 按部位分组的情境触发绿灯条目）。',
    },
    {
        id: 'companion',
        label: '存为同书独立绿灯子条目',
        desc: '原条目不动，在同一本世界书内新增/更新「角色名 · 私密自述」绿灯条目（亲密词触发，省常驻 Token）。',
    },
];

/** 各部位分组在「单独角色世界书」中挂载的情境触发词 */
export const GROUP_TRIGGER_KEYWORDS = {
    upper: ['眼神', '对视', '脸红', '嘴唇', '亲吻', '接吻', '吻', '舌', '耳', '呼吸', '脖颈', '后颈', '锁骨', '肩', '背', '吻痕'],
    torso: ['手腕', '手指', '十指', '牵手', '胸', '乳', '内衣', '解开', '脱', '腰', '小腹', '肚', '抱紧'],
    lower: ['臀', '屁股', '大腿', '膝', '腿根', '小腿', '脚踝', '足', '脚趾', '鞋', '袜', '丝袜', '赤足'],
    secret: ['私处', '腿间', '内裤', '底裤', '阴蒂', '小穴', '湿', '烫', '蹭', '抚摸', '探入', '深处', '紧'],
    vibe: ['喘', '哼', '呜咽', '求', '床', '被窝', '姿势', '高潮', '颤抖', '事后', '清理', '穿衣'],
};

/** 5 款精选中文排版字体方案（跨 Android / iOS / PC 自动加载 WebFont 并带本地优雅回退） */
export const FONT_PRESETS = [
    {
        id: 'wenkai',
        label: '霞鹜文楷',
        tag: '温润手札',
        desc: '带钢笔手写温度与呼吸感的现代文楷，读私房独白最有活人亲昵感。',
    },
    {
        id: 'notoserif',
        label: '思源宋体',
        tag: '清冷书卷',
        desc: '端庄克制的现代文学衬线体，适合外冷内热、精装小说质感。',
    },
    {
        id: 'xiaowei',
        label: '小薇簪花',
        tag: '古典秀丽',
        desc: '站酷小薇柳叶纤秀标题配温润宋体正文，古风与奇幻角色极出彩。',
    },
    {
        id: 'mincho',
        label: '复古明朝',
        tag: '暗夜情书',
        desc: '日式明朝铅字韵味，冷艳细腻，适合禁欲反差与电影感叙事。',
    },
    {
        id: 'yuanrun',
        label: '柔润圆黑',
        tag: '软糯清晰',
        desc: '笔画末端圆润柔和无棱角，在手机小屏上格外清晰软糯。',
    },
    {
        id: 'custom',
        label: '手机本地字体',
        tag: '导入 .ttf/.woff2',
        desc: '直接选用你从手机里导入的字体文件，离线也能 100% 强制生效。',
    },
];

export const DEFAULT_INTIMATE_TRIGGER_KEYS = [
    '亲吻', '接吻', '吻', '拥抱', '抱紧', '喘息', '耳根', '脖颈', '锁骨',
    '衣领', '内衣', '脱', '床', '贴近', '体温', '胸', '腰', '腿', '足', '脚', '抚摸', '指尖', '滚烫', '潮红',
];

export const DEFAULT_CONFIG = {
    baseURL: 'https://api.openai.com/v1',
    model: '',
    temperature: 0.9,
    maxTokens: 4096,
    /** 自动断联超时时长（分钟），默认 30 分钟 */
    timeoutMinutes: DEFAULT_TIMEOUT_MINUTES,
    headers: '',
    systemPrompt: '',
    stream: true,
    protocol: 'openui',
    /** 'auto' | 'rewrite' | 'continue' */
    rewriteMode: 'auto',
    /** 整体文风模式：'universal' (默认通用现代白话) | 'auto' (让模型自选) | 'pick' (选择其他文风) */
    proseStyleMode: 'universal',
    /** 当 proseStyleMode === 'pick' 时选中的文风 ID */
    proseStyleId: 'modern_daily',
    /** 当 proseStyleId === 'custom' 时手写或粘贴的自定义文风 */
    customProseStyle: '',
    /** 从酒馆 AIRP 预设 .json 提取保存的文风列表 */
    importedStyles: [],
    /** 勾选的 AIRP 感官特写开关 ID 列表 */
    sensoryTags: [],
    useHostApi: false,
    linkActiveCard: true,
    /** 'smart_entry' | 'standalone_book' | 'companion' */
    writeMode: 'smart_entry',
    companionKeys: DEFAULT_INTIMATE_TRIGGER_KEYS.join(', '),
    /** 'darkroom' (绯夜暗香) | 'manuscript' (暖玉信笺) */
    theme: 'darkroom',
    /** 字体预设：'wenkai' | 'notoserif' | 'xiaowei' | 'mincho' | 'yuanrun' | 'custom' */
    fontPreset: 'wenkai',
    /** 用户上次填写的本次倾向与自定义额外部位 */
    tendency: '',
    customParts: '',
    profiles: [],
    activeProfileId: '',
    pinnedModules: [],
    worldBook: '',
    entryUid: null,
    /** 默认精选几处最直观有张力的部位 */
    modules: ['neck_collar', 'breasts_nipples', 'calves_feet', 'vulva_scent', 'moans_dirtytalk'],
};
