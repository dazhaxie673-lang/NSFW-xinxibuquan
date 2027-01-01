/**
 * 整体文风引擎与酒馆 AIRP 预设文风提取器 (v2.4)
 * - 解决“不管什么角色写出来都一股古风味”的核心痛点；
 * - 提供三大文风模式：「默认通用（现代白话·杀古风）」/「让模型自己选（按角色世界观智能择风）」/「选择其他（12+ 款精选 AIRP 文风 + 自定义 + 一键导入酒馆预设 .json）」；
 * - 内置 5 项高人气 AIRP 感官特写开关（衣袜勒痕、半脱凌乱、汗湿体香、喘息对白化、口嫌体正直）。
 */

export const PROSE_STYLE_MODES = [
    {
        id: 'universal',
        label: '默认通用',
        shortDesc: '现代自然白话 · 自动校准时代用词，彻底杜绝无脑古风腔与旧话本艳词',
    },
    {
        id: 'auto',
        label: 'AI自选',
        shortDesc: 'AI 先读角色世界观与性格底色，从现代/日轻/西幻/都市情欲/古韵中自动择优匹配',
    },
    {
        id: 'pick',
        label: '指定文风',
        shortDesc: '从 17 款内置文风、酒馆预设导入文风或手写自定义文风中指定',
    },
];

export const PROSE_STYLE_GROUPS = [
    { id: 'modern', label: '现代与日常活人感' },
    { id: 'acg', label: '二次元与日系轻小说' },
    { id: 'erotic', label: '色气与感官张力特化' },
    { id: 'genre', label: '电影白描与西幻译本' },
    { id: 'ancient', label: '中式古风 · 仙侠闺阁（专属古风文风）' },
    { id: 'imported', label: '从酒馆 AIRP 预设导入' },
    { id: 'custom', label: '自定义专属文风' },
];

/**
 * 严苛的「去古风艳情话本词」通用校准令（在默认通用及所有非古风文风下全面生效）
 */
export const ANTI_ARCHAIC_CALIBRATION_RULE = `【时代用词与去古风铁律（严禁串味！）】
1. **现代标准白话基底**：叙述与心理独白一律采用干净、自然、无地域方言腔的当代现代白话；严禁滑入半文半白、酸腐古言或旧式艳情话本腔调（禁用「甚是、偏生、那厮、羞煞、这般、亦是、岂料」等文白夹杂词，也禁用「老子、哥俩、敞亮、利索」等茶馆市井油滑腔）。
2. **贴身衣物与生活器物必须严丝合缝贴合现代/对应世界观**：
   - 现代/都市/校园角色：写「内衣、文胸、内裤、棉质底裤、丝袜、衬衫、裙摆、床单、浴室镜子、花洒」；
   - 西幻/日系异界角色：写「亚麻衬衣、贴身底裤、斗篷、长靴、旅店木床、水盆」；
   - 科幻/星际角色：写「制服、作战底衣、金属舱床、淋浴间、神经接驳口」；
   - **绝对禁止蹦出「小衣、亵裤、肚兜、罗裙、榻上、卧榻、男女之事、未经人事、云雨、巫山、床第、客栈、一炷香」等中式古风词！（古风词汇仅在用户显式选用「中式古风」专属文风时才可使用）**
3. **封杀旧式艳情隐喻与恶俗比喻**：严禁使用「花唇、花心、花径、花核、春水、玉液、琼浆、茱萸、菊花、菊穴、甬道、物什、娇躯、玉足、雪乳、青葱玉指、乳瓜、水蜜桃臀、黑森林、小兽」；身体部位与体液直接用自然贴切的现代口语表达。`;

/**
 * 默认最通用文风（proseStyleMode === 'universal' 时启用）
 * 融合 TRANS-AM 基础文风/杀古风 + 双人成行 活人感基准 + v0.91 情色服饰细节
 */
export const UNIVERSAL_PROSE_STYLE_PROMPT = `【当前整体文风：默认通用 · 现代自然白话（100% 零古风串味 × 高活人感）】
- **语感定位**：跨题材最稳健通用的当代自然白话自述。像一个真实活在当下的成年人关起门来坦白自己的身体与隐秘欲望——句子干净利落、用词准确直白，不端文艺腔、不掉书袋、绝对不带半点中式古风话本味或译制片腔。
- **自由间接活人感**：念头是即兴、带个人偏见、会嘴硬找借口或说到羞耻处停顿半截的；用具体的生活动作、衣物触感和身体失控细节说话，绝不写前因后果齐全的心理剖析报告。
- **直白肉感与服饰互动**：优先依靠精准动词与触觉细节（布料勒进软肉的浅印、皮肤温差、充血硬挺的酸胀、体液濡湿内裤布料的黏腻拉丝与急促呼吸）把色气一步写透。`;

/**
 * 17 款内置文风目录（16 款精选 AIRP 大师文风 + 1 款自定义，其中古风独立归入专属分组）
 */
export const BUILTIN_PROSE_STYLES = [
    // ── 现代与日常活人感 ──────────────────────────────
    {
        id: 'modern_daily',
        group: 'modern',
        label: '现代生活流',
        tag: '松弛日常',
        allowArchaic: false,
        desc: '当代都市/校园自然口语，从通勤穿搭、浴室花洒与被窝日常切入，烟火气与私密体温交融。',
        prompt: `【当前整体文风：现代都市生活流（参考 AIRP 生活感 & 对白去油）】
- 全篇采用清爽自然的当代都市口语，场景与器物锚定在真实的日常生活（浴室雾气、换下来的内衣裤、床单褶皱、空调温度、手机屏幕微光或通勤制服）。
- 在平实熟悉的起居习惯里捕捉身体突然失控、发热或起反应的瞬间；省掉一切虚假修辞与华丽形容词堆砌，越像日常真人的私下独白越勾人。`,
    },
    {
        id: 'urban_desire',
        group: 'modern',
        label: '成年情欲',
        tag: '张力拉满',
        allowArchaic: false,
        desc: '克制体面的成年外壳与滚烫欲望正面冲撞，触觉与衣料紧绷感优先，慢热蓄力至溃堤。',
        prompt: `【当前整体文风：现代成年情欲小说（参考 AIRP 现代情欲 @呼噜）】
- 核心美学是「体面禁欲外壳的一寸寸剥离」：白日里越是克制规矩、衣冠楚楚，独处或情动时身体的潮热溃堤越具有反差冲击力。
- 感官优先级：触觉（皮肤热度、手指按压软肉的凹陷、内衣或丝袜勒紧的束缚感）＞ 听觉（布料摩擦声、吞咽声、潮湿水声与压抑喘息）＞ 视觉。长句铺垫蓄力，短句突击生理失控。`,
    },
    {
        id: 'tucao_confession',
        group: 'modern',
        label: '深夜吐槽',
        tag: '活人感爆表',
        allowArchaic: false,
        desc: '像半夜窝在沙发跟死党倒苦水自嘲，冷幽默吐槽自己不争气的敏感身体，鲜活接地气。',
        prompt: `【当前整体文风：深夜损友吐槽风（参考 AIRP 吐槽文风 @S姐）】
- 叙事基调像深夜窝在被窝里跟最铁的朋友半自暴自弃地吐槽自己：「说出来都丢人」「反正也没外人听见」。
- 不追求文学腔调，敢用「说白了、反正、真是服了」干脆跳过废话，带点冷幽默和自我锐评去招认自己身体那些不争气的敏感软肋与荒唐春梦；比喻要鲜活接地气，到了写湿热生理反应时又极其诚实露骨。`,
    },

    // ── 二次元与日系轻小说 ────────────────────────────
    {
        id: 'acg_lightnovel',
        group: 'acg',
        label: '日系轻小说',
        tag: '二次元首选',
        allowArchaic: false,
        desc: '电击文库/MF文库J式轻快节奏，叙述即角色心声，心口不一的碎碎念与鲜明个人语癖。',
        prompt: `【当前整体文风：日系轻小说 · 自由间接文体（参考 AIRP 日系轻小说 & 黛岚日常日轻）】
- 叙述者就是角色本人当下的即时脑内频道：多用 1～3 句的轻快短段与清楚气口，把「嘴上死撑的借口」和「身体诚实到不行的反应」直接撞出反差。
- 严格采用地道日轻汉化词汇与现代白话，彻底封杀中式四字成语堆砌、仙侠网文腔与古风用词；语气词随人物性格自然落笔（严禁给冷淡角色硬塞廉价卖萌口癖），做到遮住名字光看抱怨口气就能认出是谁。`,
    },
    {
        id: 'galgame_heartbeat',
        group: 'acg',
        label: 'Galgame 心跳',
        tag: '耳畔呼吸',
        allowArchaic: false,
        desc: '近距离贴身镜头，放大耳根发烫、发梢黏肤、捏衣角与湿润微喘的细腻少女心绪。',
        prompt: `【当前整体文风：Galgame 近距心跳叙事（参考 AIRP 流转心跳 & kolochia特调）】
- 像戴着耳机听角色贴在耳边讲悄悄话：镜头极近，聚焦在发梢水汽、锁骨随呼吸的起伏、指尖捏紧布料的微颤、耳根烧起来的温差以及内裤边缘悄悄湿透的羞涩感。
- 情绪在微甜、害臊、别扭与隐秘渴望之间细腻流转，用柔和却极富触觉挑逗力的现代口语把少女/成女的私房心事写得让人心痒难耐。`,
    },

    // ── 色气与感官张力特化 ────────────────────────────
    {
        id: 'haitang_lush',
        group: 'erotic',
        label: '海棠浓艳',
        tag: '高浓色气',
        allowArchaic: false,
        desc: '潮湿黏腻的高密度肉欲感官轰炸，放大充血、体液拉丝与羞耻快感，现代白话不古腐。',
        prompt: `【当前整体文风：海棠浓艳肉欲风（参考 AIRP 🌺海棠文风 & 感知特化）】
- 将潮湿、黏腻、滚烫的肉体官能密度拉到顶格：毫不留情地放大软肉挤压变形、乳尖充血硬痛、爱液涌出浸透布料拉出亮丝、内壁收缩痉挛与体温蒸腾的湿热气味。
- 重点刻画「理智上的羞耻抗拒」与「肉体食髓知味般的诚实湿透」之间的剧烈撕扯；全程保持当代现代白话的滚烫质感，绝不滑向旧式古文艳情话本。`,
    },
    {
        id: 'explicit_blunt',
        group: 'erotic',
        label: '现代直白',
        tag: '零遮掩直给',
        allowArchaic: false,
        desc: '用最直接的现代口语大白话直称器官、体液与动作，利落短句直给生理冲击，绝不绕弯。',
        prompt: `【当前整体文风：现代直白露骨风（参考 AIRP 🔞直白露骨）】
- 彻底抛弃一切含蓄代称、文艺隐喻和妇科医学词，直接用自然直白的现代大白话称呼器官、体液与动作（如胸、奶子、乳头、乳晕、屁股、大腿根、阴蒂、小穴、穴口、内壁、水、白浆；揉、捏、掐、磨、蹭、插、夹紧——粗细度贴合角色本身教养与性格，不强迫温柔角色满嘴脏话）。
- 多用干脆利落的短句和有重量的动作词，直截了当地写清受力挤压、湿滑水声与肌肉抽搐，生理刺激一步到位。`,
    },
    {
        id: 'subtle_tension',
        group: 'erotic',
        label: '含蓄拉丝',
        tag: '高级擦边',
        allowArchaic: false,
        desc: '不堆砌粗口，专写衣料绷紧、袜口勒痕、走光边缘与湿透布料的隐秘窥视欲，越藏越色。',
        prompt: `【当前整体文风：含蓄拉丝 · 高级擦边张力（参考 AIRP 🫧含蓄拉丝 & 青春暧昧）】
- 不靠粗暴堆砌器官词取胜，而是把色气浓缩在「隔着一层布料的失控边缘」：被胸臀顶出紧绷轮廓的衣料、内衣带或袜口陷进白软皮肉的浅红印、腿根夹紧时布料变深透肉的潮湿感、紊乱发烫的鼻息与说到一半咬住嘴唇的留白。
- 写快要失守却还在嘴硬掩饰的拉丝感，让每一寸遮掩都比直接剥光更勾起窥视与触碰欲。`,
    },
    {
        id: 'sensory_asmr',
        group: 'erotic',
        label: 'ASMR 感官',
        tag: '听觉触觉特化',
        allowArchaic: false,
        desc: '触觉与湿润水声、断续鼻音气喘绝对优先，脉冲式层层堆高生理刺激直至大脑空白。',
        prompt: `【当前整体文风：脉冲感官失控 · ASMR 听觉触觉特化（参考 AIRP 木珠文风 & 呻吟声指导）】
- 采用「细微刺激触发 → 生理反应逐级放大」的脉冲节奏：身体体验绝对优先于讲道理，顺着微热发痒、充血酸胀、液体黏腻搅弄声到全身过电痉挛层层递进。
- 强化近耳 ASMR 级的听觉与触觉细节：真实穿插湿润水泽擦碰声、急促吞咽声，以及带鼻音与呼吸停顿的破碎人声（「唔……嗯……哈啊……」），写出理智被快感淹没的失神感。`,
    },
    {
        id: 'gentle_sensual',
        group: 'erotic',
        label: '温柔官能',
        tag: '细腻不粗鄙',
        allowArchaic: false,
        desc: '沉静细腻的女性向体感，重呼吸起伏、体温浸润与直白干净的现代用词，绝无油腻粗鄙感。',
        prompt: `【当前整体文风：温柔女性向官能（参考 AIRP 温柔官能 @nana）】
- 基调沉静、细腻、充满切肤温度：欲望是身体与心绪的自然流动，重在描绘体温攀升、呼吸错拍、指尖微颤与余韵回落的完整过程。
- 使用直白干净的现代中文称呼器官与体液（如胸、乳头、小腹、阴蒂、小穴、爱液），既不用古风隐喻躲闪，也绝不使用贬低人格、暴力粗鄙或油腻套词，克制滥用感叹号，保持绵密温热的呼吸流动感。`,
    },
    {
        id: 'visual_flirt',
        group: 'erotic',
        label: '视觉慢热',
        tag: '特写分镜',
        allowArchaic: false,
        desc: '像特写镜头般凝视姿态、光线与衣着曲线，在克制试探与切肤触感间慢热拉满性张力。',
        prompt: `【当前整体文风：视觉慢热官能 · 画面凝视流（参考 AIRP 视觉官能 @Eula）】
- 围绕极具画面张力的近景凝视展开：先捕捉光线落在锁骨、腰臀曲线或半褪衣物上的静态美感，再切入呼吸乱拍与局部触碰时的动态肉感。
- 器官直白不绕古风借代，着重体现细微生理反应如何打乱自己原本平稳的说话气息与体面分寸，多用流畅有韵律的中短句。`,
    },

    // ── 电影白描与西幻译本 ────────────────────────────
    {
        id: 'cinema_baimiao',
        group: 'genre',
        label: '电影白描',
        tag: '克制高级',
        allowArchaic: false,
        desc: '砍掉形容词堆砌与心理总结，全靠动作链、器物痕迹、停顿与真实生理反应说话。',
        prompt: `【当前整体文风：冷感电影白描（参考 AIRP 凝嘤嘤白描 & 零度写作 & 电影镜头）】
- 克制一切空泛形容词、副词和比喻，绝不自己给自己贴心理标签或做情绪总结；只用准确的名词、干脆的动词和可见可触的物理事实推进。
- 用极平静克制的笔触去记录极私密滚烫的失态（例如手指在床单上抓出的褶皱、换下内裤时粘连的水痕、做到一半停住的动作、镜面上的雾气），越不动声色，底下的情欲暗流越汹涌。`,
    },
    {
        id: 'western_fantasy',
        group: 'genre',
        label: '写实西幻',
        tag: '西幻严禁古风',
        allowArchaic: false,
        desc: '经典奇幻小说现代白话译本感，皮革、火塘、雨水与旅店木床，彻底隔绝中式古风修仙词。',
        prompt: `【当前整体文风：写实西幻 · 现代奇幻译本语感（参考 AIRP 猎魔人西幻 & 史诗西幻）】
- 保持纯正的西方奇幻小说现代标准白话质感：细节锚定在亚麻衬衣、皮革束带、金属搭扣、防风斗篷、旅店橡木床、壁炉火光、雨水与麦酒气息上。
- **严禁混入任何中式古风/武侠/修仙词汇**（绝对禁用：小衣、亵裤、肚兜、客栈、掌柜、盘缠、一炷香、丹田、真气、走火入魔及中式歇后语）！粗粝具象的旅途日常与隐秘滚烫的肉体欲望形成鲜明张力。`,
    },

    // ── 中式古风 · 仙侠闺阁（专属古风文风） ──────────
    {
        id: 'classical_ancient',
        group: 'ancient',
        label: '古风白话',
        tag: '清雅古风',
        allowArchaic: true,
        desc: '七分流畅白话配三分古典意韵，小衣、木簪、卧榻与烛影留白，端庄礼数下藏滚烫肉感。',
        prompt: `【当前整体文风：古风雅致白话 · 七白三古（参考 AIRP 古代文风）】
- 语体比例遵循「七分流畅现代白话 + 三分古典器物意韵」：读起来温润自然，绝不写成晦涩难懂的文言文或酸腐网文。
- 贴合中式古风背景使用地道的古典衣着与居所细节（如素白小衣、软棉袜、罗裙、腰封、木簪、卧榻、铜镜、屏风与烛火微光），以动静结合与移情于物烘托氛围，在端庄家教或清冷规矩之下写透滚烫濡湿的身体失控反差。`,
    },
    {
        id: 'gufeng_huajian',
        group: 'ancient',
        label: '花间辞色',
        tag: '闺阁香艳',
        allowArchaic: true,
        desc: '简净流丽的古意白话，善写闺阁小女儿嘴上不认、心底打鼓的揣度心思与锦被春潮。',
        prompt: `【当前整体文风：古风花间辞色体（参考 AIRP 花间辞色体 @YO姐）】
- 取《花间集》的含蓄寄情与闺阁私语的绵密心思：简净流丽的古意白话，善用「莫非、许是、怕不是、罢了、便是」等揣度词写出嘴上不认、心底反复打鼓的羞怯情动。
- 情藏于物（案上凉茶、跳动的烛花、拨弄的衣带、锦被下的肚兜与亵裤），少用空洞副词堆砌，把闺房独处时春潮暗涌、软肉濡湿与羞恼自语写得既风流婉转又香艳入骨。`,
    },
    {
        id: 'gufeng_honglou',
        group: 'ancient',
        label: '明清古白话',
        tag: '明清话本',
        allowArchaic: true,
        desc: '纯正明清近代古白话语感，吃穿起居器物考究，红烛帐暖间的浓郁古典肉欲风情。',
        prompt: `【当前整体文风：明清世情古白话（参考 AIRP 红楼一梦 @四神花ル水）】
- 采用纯正舒缓的明清近代古白话节奏（自然运用「偏、倒教、却是、生生、原是」等近古生活口语，杜绝半吊子文不文白不白的现代网文套话）。
- 极其讲究日常起居、绸缎衣料、香露汤浴、抹胸软袜的细腻触感，用鲜活考究的闺闱日常包裹浓艳滚烫的肌肤与春梦情潮。`,
    },
    {
        id: 'xianxia_jianghu',
        group: 'ancient',
        label: '修仙江湖',
        tag: '仙侠武侠',
        allowArchaic: true,
        desc: '人前高冷剑修/师尊/女侠，关起洞府禁制或房门后却是会吐槽、受不住敏感道体的活人。',
        prompt: `【当前整体文风：修仙江湖反差风（参考 AIRP 修仙日常 @高欢 & 武侠风）】
- 正剧仙侠/江湖为骨，鲜活活人为皮：保留原汁原味的修行或江湖设定（道袍、剑意、丹田、灵力、洞府禁制或刀疤束胸），但私下内心独白采用接地气的流畅口语，允许冷幽默自嘲（如吐槽清心咒压不住半夜春梦、嫌束胸布勒得慌）。
- 重点写出「人前高不可攀或飒爽凌厉」与「设下隔音禁制独处时，这具敏感肉身被情潮折磨得道心发乱、软在榻上喘息」的强烈活人反差。`,
    },

    // ── 自定义专属文风 ────────────────────────────────
    {
        id: 'custom',
        group: 'custom',
        label: '自定义文风',
        tag: '自由定制',
        allowArchaic: false,
        desc: '在下方直接输入你想要的作家风格，或粘贴任意酒馆 AIRP 预设里的文风片段。',
        prompt: '',
    },
];

export const BUILTIN_PROSE_STYLE_INDEX = new Map(BUILTIN_PROSE_STYLES.map(s => [s.id, s]));

/**
 * 8 项提炼自全球高口碑创作社区（AIRP / AO3 / Pixiv R-18 / 韩网 19+ / 法式触感日记）的「描写侧重开关」
 */
export const SENSORY_FOCUS_TAGS = [
    {
        id: 'lingerie_imprint',
        label: '勒痕湿印',
        prompt: '【服饰勒痕与湿印特写】：严禁把身体写成真空白板！必须写出贴身内衣/底裤/袜口在软肉上压出的浅粉勒痕、布料被胸臀顶紧的张力，以及被汗水或爱液浸湿后颜色变深、黏附在皮肤上的触感。',
    },
    {
        id: 'half_dressed',
        label: '衣着阻隔',
        prompt: '【半脱遮掩与衣着阻隔】：比起一丝不挂，重点放大日常体面外衣未脱完时的错位张力——扣子解开半截、上衣推卡在胸口、裙摆掀起或底裤只拨开一侧边缝，布料卡顿与摩擦把羞耻放大十倍。',
    },
    {
        id: 'sweat_scent',
        label: '体温汗香',
        prompt: '【体温差、薄汗与大白话体香】：放大皮肤发热后的细密薄汗光泽、黏在颈侧鬓角的湿发、滚烫鼻息，以及平时清淡洗护味与动情湿透后贴肤体香之间的反差（严禁写“前调/中调/后调”）。',
    },
    {
        id: 'vocal_dialogue',
        label: '喘息对白',
        prompt: '【喘息、低骂与梦呓对白化】：凡是春梦梦呓、独处自摸漏出的鼻音、急喘、敬语破音或假想讨饶，一律写成带引号的真实破碎人声（「唔……嗯……」「慢一点……哈啊……」），严禁用旁白敷衍概括。',
    },
    {
        id: 'tsundere_cracks',
        label: '言行拆台',
        prompt: '【言行错位与生理拆台】：强化嘴上找借口死撑体面与身体诚实失控之间的反差——嘴里越说「没什么」「真麻烦」，夹紧发颤的大腿、蜷紧的脚趾与湿透拉丝的底裤越是当场打脸。',
    },
    {
        id: 'pacing_tension',
        label: '慢热拉扯',
        prompt: '【焦らし慢燃与刻意悬停】：汲取日系焦らし与英文 Slow Burn 精髓——故意拉长似碰非碰的距离感、贴近边缘却停半拍的煎熬等待与刻意克制的呼吸停顿，绝不粗暴一秒直奔终点。',
    },
    {
        id: 'sound_asmr',
        label: '水声耳语',
        prompt: '【近耳 ASMR 微声学特写】：强化安静环境下的微弱声响——丝袜与棉布摩擦声、吞咽口水的喉结轻响、指腹捻过湿热软肉的细微水泽声，以及被捂在掌心或袖口里闷不住的湿软气音。',
    },
    {
        id: 'afterglow_snap',
        label: '事后余韵',
        prompt: '【退潮脆弱与回魂反差（Aftercare）】：绝不高潮一结束就草草收尾！重点写攀顶退潮后那几分钟汗湿脱力、嗓音微哑、贪恋安抚的软糯空隙，以及回过神来羞恼蒙被子或嘴硬不认账的活人余韵。',
    },
];

export const SENSORY_TAG_INDEX = new Map(SENSORY_FOCUS_TAGS.map(t => [t.id, t]));

/**
 * 本地快速分析角色条目的世界观时代与题材背景，供「让模型自选」模式参考
 */
export function detectSettingEraAndGenre(text = '', label = '') {
    const sample = `${label}\n${text}`.slice(0, 2600);

    const ancientHits = (sample.match(/(?:江湖|朝廷|镖局|坐堂|女医|药庐|师姐|师尊|宗门|门派|修仙|修真|灵气|丹田|元神|道侣|客栈|掌柜|丫鬟|奴婢|公子|王爷|皇宫|陛下|锦衣卫|大侠|少侠|剑修|戌时|亥时|铜钱|银两|临安|长安|洛阳|京城|发髻|木簪|布衫|罗裙|肚兜|亵裤|小衣)/g) || []).length;
    const scifiHits = (sample.match(/(?:星际|舰队|旗舰|巡航舰|舰长|太空|联邦|帝国军|神经接驳|义体|赛博|仿生人|机甲|折跃|激光|全息|空间站|终端|基因|辐射|舱门|宇航)/g) || []).length;
    const westFantasyHits = (sample.match(/(?:魔大陆|魔术师|魔法师|魔导师|水圣级|魔杖|法杖|咏唱|魔力|精灵|矮人|勇者|魔王|地下城|迷宫|冒险者|公会|骑士团|圣女|修女|教会|教廷|领主|公爵|巨龙|魔物|哥布林|斗篷|羊皮纸)/g) || []).length;
    const acgCampusHits = (sample.match(/(?:学园|高中|高校|女子高|社团|部活|学生会|风纪委员|前辈|学长|学姐|后辈|青梅竹马|水手服|百褶裙|JK|制服|便当|电车|天台|保健室|轻小说|傲娇|雌小鬼)/g) || []).length;
    const modernUrbanHits = (sample.match(/(?:公寓|独居|出租屋|写字楼|办公室|公司|加班|老板|同事|便利店|地铁|出租车|手机|微信|消息|屏幕|数位屏|插画|美院|画室|助教|空调|冰箱|洗衣机|花洒|淋浴|大学|研究生|教授|医院|护士|警官|酒吧|咖啡厅|外卖|奶茶|耳机|键盘|笔记本|西装|衬衫|丝袜|过膝袜|针织|高跟鞋|牛仔裤|卫衣|文胸|内裤)/g) || []).length;

    const scores = [
        { id: 'scifi_cyber', label: '科幻 / 赛博星际', recommendedStyle: '冷感电影白描 / 现代成年情欲', allowArchaic: false, score: scifiHits * 2.2 },
        { id: 'western_fantasy', label: '西幻 / 异界奇幻', recommendedStyle: '写实西幻译本腔 / 日系轻小说', allowArchaic: false, score: westFantasyHits * 2.0 },
        { id: 'acg_campus', label: '二次元 / 校园日常', recommendedStyle: '日系轻小说 / Galgame 近距心跳', allowArchaic: false, score: acgCampusHits * 2.0 },
        { id: 'modern_urban', label: '现代都市 / 日常', recommendedStyle: '现代都市生活流 / 现代成年情欲', allowArchaic: false, score: modernUrbanHits * 1.8 },
        { id: 'ancient_cn', label: '中式古风 / 武侠修仙', recommendedStyle: '古风雅致白话 / 花间辞色 / 修仙江湖反差', allowArchaic: true, score: ancientHits * 1.7 },
    ].sort((a, b) => b.score - a.score);

    if (scores[0].score >= 3 && scores[0].score > (scores[1]?.score ?? 0)) {
        return scores[0];
    }

    return {
        id: 'general_modern',
        label: '通用现代背景',
        recommendedStyle: '现代自然白话（零古风）',
        allowArchaic: false,
        score: 0,
    };
}

/**
 * 解析当前生效的文风指令块，供系统提示词与组合提示词直接注入
 */
export function resolveActiveProseStyle({
    proseStyleMode = 'universal',
    proseStyleId = 'modern_daily',
    customProseStyle = '',
    importedStyles = [],
    entryText = '',
    entryLabel = '',
    templateMode = false,
} = {}) {
    const era = detectSettingEraAndGenre(entryText, entryLabel);

    // 1. 默认最通用模式：100% 纯净现代自然白话，彻底绝缘古风腔（想写古风可切到专属古风文风或让模型自选）
    if (proseStyleMode === 'universal') {
        return {
            mode: 'universal',
            badgeLabel: '默认通用 · 现代白话',
            allowArchaic: false,
            era,
            promptBlock: `${UNIVERSAL_PROSE_STYLE_PROMPT}\n\n${ANTI_ARCHAIC_CALIBRATION_RULE}`,
        };
    }

    // 2. 让模型自己选择文风模式：模板展示态输出无角色绑定的思考规则；实际发送态结合原条目时代特征兜底
    if (proseStyleMode === 'auto') {
        if (templateMode) {
            return {
                mode: 'auto',
                badgeLabel: 'AI自选',
                allowArchaic: false,
                era,
                promptBlock: [
                    '【当前整体文风：由模型按人物世界观与性格自由择风】',
                    '- 先识别所附原人物条目的世界观时代（现代都市 / 二次元日轻 / 西幻译本 / 科幻赛博 / 中式古风），再结合人物自身的年龄、职业与性格底色选定最契合的第一人称文风；',
                    '- 人物本人的说话脾气与自我评价态度永远优先于修辞套路；凡非明确中式古风/武侠修仙背景，严禁滑入半文言或使用「小衣、亵裤、榻上、花唇、春水」等旧话本艳词！',
                ].join('\n'),
            };
        }

        const guard = era.allowArchaic
            ? '检测到该人物属于中式古风/武侠修仙背景：请从【古风白话 / 花间辞色 / 明清古白话 / 修仙江湖】中择优匹配最贴合其身份的古典文风，使用地道古典衣物器物词（小衣、罗裙、卧榻、木簪或道袍），但杜绝酸腐晦涩与网文八股。'
            : `${ANTI_ARCHAIC_CALIBRATION_RULE}\n（当前条目识别为「${era.label}」，严禁选用中式古风/半文言腔调！）`;

        return {
            mode: 'auto',
            badgeLabel: `AI自选 · ${era.label}`,
            allowArchaic: era.allowArchaic,
            era,
            promptBlock: [
                '【当前整体文风：由模型根据人物世界观与性格自动择优匹配】',
                `- 请先审视原条目的世界观时代（系统预判倾向：**${era.label}**，推荐方向：${era.recommendedStyle}）与人物自身的年龄、职业、教养及性格底色，自主选定最契合的文风。`,
                '- 人物本人的说话脾气与自我评价态度永远优先于文风修辞，做到「正因为是这个人活在这个世界里，才会用这种腔调谈论自己的身体与欲望」。',
                guard,
            ].join('\n'),
        };
    }

    // 3. 用户指定其他文风（内置 17 款 / 导入的酒馆预设文风 / 自定义手写）
    const allImported = Array.isArray(importedStyles) ? importedStyles : [];
    const picked = BUILTIN_PROSE_STYLE_INDEX.get(proseStyleId)
        || allImported.find(s => s && s.id === proseStyleId)
        || BUILTIN_PROSE_STYLES[0];

    if (picked.id === 'custom') {
        const customText = String(customProseStyle ?? '').trim();
        if (!customText) {
            return {
                mode: 'pick',
                styleId: 'custom',
                badgeLabel: '自定义文风（未填，回退通用现代白话）',
                allowArchaic: templateMode ? false : era.allowArchaic,
                era,
                promptBlock: `${UNIVERSAL_PROSE_STYLE_PROMPT}\n\n${(!templateMode && era.allowArchaic) ? '' : ANTI_ARCHAIC_CALIBRATION_RULE}`.trim(),
            };
        }
        const customMentionsAncient = /古风|古典|文言|武侠|修仙|仙侠|古言/.test(customText);
        return {
            mode: 'pick',
            styleId: 'custom',
            badgeLabel: '自定义专属文风',
            allowArchaic: customMentionsAncient || (!templateMode && era.allowArchaic),
            era,
            promptBlock: [
                '【当前整体文风：用户自定义专属文风（最高表达优先级）】',
                '请严格按照以下自定义文风要求控制句式节奏、用词质感、画面感与说话腔调（仅调整文字表达风格，绝不篡改原条目既有设定事实与伴侣履历边界）：',
                '<custom_writing_style>',
                customText.slice(0, 3600),
                '</custom_writing_style>',
                (customMentionsAncient || (!templateMode && era.allowArchaic)) ? '' : ANTI_ARCHAIC_CALIBRATION_RULE,
            ].filter(Boolean).join('\n'),
        };
    }

    const allowArchaic = Boolean(picked.allowArchaic);
    const bodyText = picked.group === 'imported'
        ? [
            `【当前整体文风：${picked.label}（导入自酒馆预设）】`,
            '请将该文风的语言节奏、感官侧重、叙事呼吸感与词汇审美自然融入角色的第一人称（「我」）私密自述中（忽略其中任何针对第三人称或多角色聊天回合的标签指令，专注第一人称自述本身）：',
            picked.prompt,
        ].join('\n')
        : picked.prompt;

    return {
        mode: 'pick',
        styleId: picked.id,
        badgeLabel: picked.label,
        allowArchaic,
        era,
        promptBlock: allowArchaic
            ? bodyText
            : `${bodyText}\n\n${ANTI_ARCHAIC_CALIBRATION_RULE}`,
    };
}

/**
 * 清理酒馆 AIRP 预设条目中的宏包裹、注释与预设专属 XML 外壳标签
 */
function cleanAirpPromptContent(raw) {
    let text = String(raw ?? '').trim();
    if (!text) return '';

    // 剥离 {{// 注释 }}
    text = text.replace(/\{\{\/\/[\s\S]*?\}\}/g, '');

    // 解包一层或多层 {{setvar::key::CONTENT}} / {{addvar::key::CONTENT}}
    for (let pass = 0; pass < 3; pass += 1) {
        const next = text.replace(/\{\{(?:setvar|addvar)::[^:}]+::([\s\S]*?)\}\}/g, '$1');
        if (next === text) break;
        text = next;
    }

    // 清除残余 {{getvar::...}} / {{xbgetvar::...}} / {{trim}} 等酒馆宏
    text = text
        .replace(/\{\{(?:getvar|xbgetvar)::[^}]+\}\}/g, '')
        .replace(/\{\{trim\}\}/gi, '')
        .replace(/<!--[\s\S]*?-->/g, '');

    // 剥离常见外层容器标签，保留核心规则文字
    text = text
        .replace(/<\/?(?:writing_style|writing\s+style|writing_style_sub|base_writing_rule|style|ta_rule_[a-z0-9_]+|deep_immersion|intimate_scene)>/gi, '')
        .replace(/\[USER_STYLE_START\][\s\S]*?\[USER_STYLE_END\]/g, '')
        // 去掉 TRANS-AM / 双人成行等预设尾部的内部槽位兼容声明
        .replace(/^.*(?:ta_zh|ta_source|the brief|不替代已启用的\s*NPC\s*独白规则|具体参照.*文风要求).*$/gm, '')
        .replace(/^\*{3,}\s*$/gm, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

    return text;
}

/**
 * 从用户导入的酒馆 OpenAI 预设 JSON（如 TRANS-AM、双人成行、MieMie、Ny、v0.91 等）自动提取可用文风条目！
 */
export function extractStylesFromAirpPresetJson(rawJsonText, sourceFileName = '') {
    const parsed = typeof rawJsonText === 'string' ? JSON.parse(rawJsonText) : rawJsonText;
    let prompts = parsed?.prompts;
    if (prompts && !Array.isArray(prompts) && typeof prompts === 'object') {
        prompts = Object.values(prompts);
    }
    if (!Array.isArray(prompts)) {
        throw new Error('未在该 JSON 中找到酒馆预设的 prompts 列表，请选择有效的酒馆对话预设 (.json)');
    }

    const prefix = String(sourceFileName ?? '')
        .replace(/\.json$/i, '')
        .replace(/[-_]?ver?\d.*$/i, '')
        .trim()
        .slice(0, 12);

    const styleNameRe = /(?:文风|写作基调|生活感|留白|电影镜头|轻小说|日轻|西幻|武侠|修仙|情欲|情色描写文风|海棠|直白露骨|含蓄拉丝|吐槽|白描|心跳叙事|感知特化|情感特化|语言特化|木珠)/i;
    const skipNameRe = /(?:--|───|汇总|禁词|自适应|自由文风|自填|自定义|自选文风|专属定制|恶搞|双人成行的日轻|说明|介绍)/i;

    const extracted = [];
    const seenLabels = new Set();

    for (let i = 0; i < prompts.length; i += 1) {
        const item = prompts[i];
        const rawName = String(item?.name ?? '').trim();
        const rawContent = String(item?.content ?? '').trim();
        if (!rawName || !rawContent || rawContent.length < 45) continue;

        const hasStyleTag = /<(?:writing_style|WritingStyle|Writing\s+style|ta_rule_style_|ta_rule_haitang|ta_rule_explicit_intimacy|ta_rule_subtle_intimacy)/i.test(rawContent);
        if (!styleNameRe.test(rawName) && !hasStyleTag) continue;
        if (skipNameRe.test(rawName)) continue;

        const cleaned = cleanAirpPromptContent(rawContent);
        if (cleaned.length < 40 || /^（放文风）|^填写提示词/.test(cleaned)) continue;

        // 清理名字前缀装饰符（如 "🌸丨黛岚的·日常日轻" / "○ 日系轻小说" / "📕文风:狼与香辛料(多选一)"）
        const cleanTitle = rawName
            .replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/, '')
            .replace(/^(?:丨|\||·|:|：|\s)+/, '')
            .replace(/^(?:文风\d*[-:：·\s]*|写作基调[-:：·\s]*)/, '')
            .replace(/[（(](?:多选一|三选一|二选一|选开|可以其他一起开)[^）)]*[）)]/g, '')
            .trim();

        if (!cleanTitle || seenLabels.has(cleanTitle)) continue;
        seenLabels.add(cleanTitle);

        const allowArchaic = /(?:古代|古风|武侠|修仙|仙侠|水浒|古典)/.test(cleanTitle);
        const safeSlug = `${Date.now().toString(36)}_${i}`;
        const displayLabel = prefix ? `${cleanTitle}（${prefix}）` : cleanTitle;

        extracted.push({
            id: `airp_${safeSlug}`,
            group: 'imported',
            label: displayLabel,
            tag: '预设导入',
            allowArchaic,
            desc: cleaned.replace(/\s+/g, ' ').slice(0, 72) + (cleaned.length > 72 ? '…' : ''),
            prompt: cleaned.slice(0, 3200),
        });
    }

    return extracted;
}
