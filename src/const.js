/** 扩展常量与默认配置 (v3.1.0)。 */

export const EXT_ID = 'nsfw-lore-gen';
export const EXT_VERSION = '3.1.0';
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
        desc: '不动原文已有段落，只将本次所选身体部位与破防链以第一人称 Markdown 小节续写到末尾。',
    },
];

/** 落盘目标（新增 v3.0「分层破防递进绿灯组」，彻底根治酒馆首回合秒发情与常驻 Token 爆炸） */
export const WRITE_MODES = [
    {
        id: 'smart_entry',
        label: '写入当前条目',
        desc: '全篇复写时替换原条目正文（自动永久备份原文）；续写时无缝追加/合并至原条目末尾。',
    },
    {
        id: 'stage_gated',
        label: '分层破防递进绿灯组（防首回合秒发情 · 强推）',
        desc: '日常人设保持干净不泄底，自动拆出「浅层擦边破绽 → 褪衣贴肤 → 私密深处与事后反扑」3 级绿灯条目（scanDepth=2 + 双递归隔离）并附挂 @D0 防速通现实感限制器！',
    },
    {
        id: 'standalone_book',
        label: '另存为单独角色世界书',
        desc: '不动原书，为该角色单独生成一本专属多条目世界书（含基础自述 + 破防因果链 + 按部位分组绿灯条目 + @D0 防速通限制器）。',
    },
    {
        id: 'companion',
        label: '存为同书独立绿灯子条目',
        desc: '原条目不动，在同一本世界书内新增/更新「角色名 · 私密自述」绿灯条目（亲密词按需触发，省常驻预算）。',
    },
];

/** 各部位分组在「单独角色世界书 / 分层递进绿灯」中挂载的情境触发词 */
export const GROUP_TRIGGER_KEYWORDS = {
    upper: ['眼神', '对视', '脸红', '嘴唇', '亲吻', '接吻', '吻', '舌', '耳', '呼吸', '脖颈', '后颈', '锁骨', '肩', '背', '吻痕'],
    torso: ['手腕', '手指', '十指', '牵手', '胸', '乳', '内衣', '文胸', '解开', '脱', '腰', '小腹', '肚', '抱紧'],
    lower: ['臀', '屁股', '大腿', '膝', '腿根', '小腿', '脚踝', '足', '脚趾', '鞋', '袜', '丝袜', '过膝袜', '赤足'],
    secret: ['私处', '腿间', '内裤', '底裤', '阴蒂', '小穴', '蜜穴', '湿', '烫', '蹭', '抚摸', '探入', '深处', '紧'],
    vibe: ['喘', '哼', '呜咽', '求', '床', '被窝', '姿势', '高潮', '绝顶', '颤抖', '事后', '清理', '穿衣'],
};

/** 6 款精选中文排版字体方案（跨 Android / iOS / PC 自动加载 WebFont 并带本地优雅回退） */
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
    /** 整体文风模式：'universal' | 'auto' | 'pick' */
    proseStyleMode: 'universal',
    proseStyleId: 'modern_daily',
    customProseStyle: '',
    importedStyles: [],
    /** v3.0 自白叙事透镜：'candid_monologue' | 'unreliable_denial' | 'insomnia_memo' | 'cornered_confession' | 'weakness_autopsy' | 'unsent_projection' */
    narrativeLens: 'candid_monologue',
    /** v3.0 直白器官语域锁：'natural_colloquial' | 'jp_acg_eroge' | 'raw_vulgar' | 'clinical_cold' */
    organRegister: 'natural_colloquial',
    /** 勾选的 AIRP 感官特写开关 ID 列表 */
    sensoryTags: [],
    /** v3.0 身体部位点选视图：'pills' (分组胶囊) | 'bodymap' (正反双面交互式人体热区图) */
    partViewMode: 'pills',
    /** v3.0 各部位敏感度梯度字典：{ [moduleId]: 'normal' | 'fatal' | 'denial' | 'taboo' } */
    zoneRatings: {
        neck_collar: 'fatal',
        breasts_nipples: 'denial',
        calves_feet: 'taboo',
    },
    /** v3.0 是否同时生成「四阶防线失守与破防因果链」 */
    includeCollapseChain: true,
    /** v3.0 落盘分条世界书时是否自动附挂 @D0 防速通现实感限制器 */
    injectPacingDirector: true,
    /** v3.0 是否萃取酒馆当前实况聊天记录中的最新暧昧记忆 */
    useChatMemory: false,
    /** v3.0 同书暗中对比参照角色条目 UID（null 表示不启用） */
    contrastUid: null,
    /** v3.1 意愿表里四态：'heart_near_shy' | 'true_aligned' | 'body_hot_mind_aloof' | 'forbearing_yield' */
    willpowerState: 'heart_near_shy',
    /** v3.1 生成自述时是否自动融合当前摇出的贴身衣橱/鞋袜叠穿/香氛微时态盲盒 */
    useWardrobeGachaInGen: false,
    useHostApi: false,
    linkActiveCard: true,
    /** 'smart_entry' | 'stage_gated' | 'standalone_book' | 'companion' */
    writeMode: 'smart_entry',
    companionKeys: DEFAULT_INTIMATE_TRIGGER_KEYS.join(', '),
    /** 'darkroom' | 'manuscript' */
    theme: 'darkroom',
    fontPreset: 'wenkai',
    tendency: '',
    customParts: '',
    profiles: [],
    activeProfileId: '',
    pinnedModules: [],
    worldBook: '',
    entryUid: null,
    modules: ['neck_collar', 'breasts_nipples', 'calves_feet', 'vulva_scent', 'moans_dirtytalk'],
};
