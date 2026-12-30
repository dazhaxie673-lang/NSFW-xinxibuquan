/**
 * 独立交互演示宿主（仅被 demo.html 加载，不影响真实 SillyTavern / TauriTavern 运行）：
 * - 模拟 TauriTavern 世界书内存数据库（含多角色世界书《江南医武录》与《深空折跃舰队》）
 * - 模拟当前打开的角色卡切换器（直观验证同名联动与异名配角防串卡）
 * - 内置高拟真 60fps OpenUI Lang 逐字流式生成引擎（无需填 API Key 也能完整体验流式雷达图、单块重骰、导演返修、试戏沙盒与生成单独角色世界书；填入真实 Base URL + Key 则立即走真实大模型！）
 */

import { MODULE_INDEX, orderedModules } from './modules.js';

const MOCK_WORLDBOOKS = {
    jiangnan_med: {
        label: '江南医武录（多角色世界书）',
        data: {
            entries: {
                0: {
                    uid: 0,
                    key: ['沈青芜', '沈大夫'],
                    keysecondary: [],
                    comment: '沈青芜',
                    constant: true,
                    selective: false,
                    order: 100,
                    position: 0,
                    depth: 4,
                    disable: false,
                    content: `沈青芜，二十六岁，临安城南「济世堂」坐堂女医。自幼随叔父习岐黄之术，十七岁独立坐堂，替码头脚夫与大户内眷诊脉正骨已有九年。
身量清瘦修长，常年穿半旧的鸦青窄袖布衫，发髻只用一根乌木簪束紧；指尖与袖口终年染着散不去的苦艾与当归药香，左腰窝处有一枚幼时煎药滚汤溅伤留下的淡粉旧痕。
性情冷淡自持，极重医家规矩与体面，问诊时眉眼微垂、说话从不多半句废话；遇到轻浮调笑的病患只需冷冷抬眼搭脉，一针下去便叫人不敢造次。唯独夜深封炉记账后，偶尔会对着空荡后堂发呆。`,
                },
                1: {
                    uid: 1,
                    key: ['秦红袖', '秦当家'],
                    keysecondary: ['镖局', '红袖'],
                    comment: '秦红袖',
                    constant: false,
                    selective: false,
                    order: 110,
                    position: 0,
                    depth: 4,
                    disable: false,
                    content: `秦红袖，二十九岁，「镇远镖局」少当家，使一口九环雁翎刀。常年走南闯北押镖，皮肤是健康的浅蜜色，腰腿紧实有力，肩头有一道三寸长的旧刀疤。
为人豪爽泼辣、风流不羁，喝酒划拳从不输男人，平日最爱调戏脸皮薄的读书人与年轻后生，看似游刃有余、主动撩拨，实则极度护短且吃不得半点背叛。`,
                },
                2: {
                    uid: 2,
                    key: ['小桃'],
                    keysecondary: [],
                    comment: '小桃',
                    constant: false,
                    selective: false,
                    order: 120,
                    position: 0,
                    depth: 4,
                    disable: false,
                    content: `我是济世堂后院看药炉的学徒小桃，今年刚满十九岁。我打小手脚笨，认不全药材时总怕被师姐责备，一紧张就会攥紧围裙边小声咬嘴唇。我还没许过人家，住在药庐东头只隔一道竹帘的小耳房里，夜里听见隔院动静总会把被角蒙过耳朵。`,
                },
            },
        },
    },
    deep_space: {
        label: '深空折跃舰队（科幻角色书）',
        data: {
            entries: {
                0: {
                    uid: 0,
                    key: ['伊芙琳', '维斯舰长', 'Evelyn'],
                    keysecondary: [],
                    comment: '伊芙琳·维斯',
                    constant: true,
                    selective: false,
                    order: 100,
                    position: 0,
                    depth: 4,
                    disable: false,
                    content: `伊芙琳·维斯（Evelyn Weiss），三十一岁，联邦第七巡航舰队旗舰「赫卡忒号」上校舰长。出身军官世家，永远穿着扣到喉结最顶一颗风纪扣的漆黑笔挺制服与白色战术手套。
性格严苛高傲，控制欲极强，在舰桥上发号施令如精密钟表；因长期神经接驳驾驶重巡舰，后颈神经插槽周围皮肤极度敏锐，绝不允许任何下属站在她身后半米以内。`,
                },
            },
        },
    },
};

const MOCK_CHARACTERS = [
    {
        name: '沈青芜',
        tags: ['古风', '坐堂女医', '冷面自持', '高反差'],
        description: '临安济世堂二十六岁坐堂女医，乌木簪束发，指尖常带苦艾药香，极重规矩体面。',
        personality: '外冷内热、嘴硬心软、自尊心极强，一旦端着的医家架子被攻破会羞愤失声。',
        scenario: '梅雨夜济世堂早已落闩熄灯，后堂药炉尚温。',
        first_mes: '「亥时已过，铺子封炉了……你浑身淋成这样闯进来，先坐下把手腕递我。」',
    },
    {
        name: '伊芙琳·维斯',
        tags: ['科幻', '星际舰长', '制服禁欲', '控制欲'],
        description: '第七舰队上校舰长，风纪扣永远扣到最顶，戴白色战术手套，后颈有高敏神经接驳口。',
        personality: '高傲威严、不容置疑，私下因高压指挥渴望在绝对信任之人面前卸下控制权。',
        scenario: '跃迁巡航夜班结束后的舰长私人舱室，隔音气密门刚刚锁死。',
        first_mes: '「报告放下。另外——谁准许你未经通报踏进私人舱室警戒线以内的？」',
    },
];

let activeCharIdx = 0;
const listeners = new Map();

globalThis.SillyTavern = {
    getContext() {
        return {
            characterId: activeCharIdx >= 0 ? activeCharIdx : null,
            characters: MOCK_CHARACTERS,
            name2: activeCharIdx >= 0 ? MOCK_CHARACTERS[activeCharIdx].name : '',
            getRequestHeaders: () => ({ 'Content-Type': 'application/json' }),
            eventTypes: {
                APP_READY: 'APP_READY',
                CHARACTER_SELECTED: 'CHARACTER_SELECTED',
                CHAT_CHANGED: 'CHAT_CHANGED',
                CHARACTER_EDITED: 'CHARACTER_EDITED',
            },
            eventSource: {
                on(type, fn) {
                    if (!listeners.has(type)) listeners.set(type, []);
                    listeners.get(type).push(fn);
                },
                once(type, fn) {
                    fn();
                },
            },
        };
    },
};

function notifyHostInspect() {
    window.dispatchEvent(new CustomEvent('demo-worldbook-updated'));
}

// 内存世界书 API 网关
globalThis.__NSFW_LORE_MOCK_WORLDINFO__ = async (path, body) => {
    await new Promise(r => setTimeout(r, 40));
    if (path === '/api/worldinfo/list') {
        return Object.entries(MOCK_WORLDBOOKS).map(([id, obj]) => ({
            file_id: id,
            name: obj.label,
        }));
    }
    if (path === '/api/worldinfo/get') {
        const hit = MOCK_WORLDBOOKS[body.name];
        if (!hit) throw new Error(`找不到世界书 ${body.name}`);
        return structuredClone(hit.data);
    }
    if (path === '/api/worldinfo/edit') {
        const id = body.name;
        const existing = MOCK_WORLDBOOKS[id];
        MOCK_WORLDBOOKS[id] = {
            label: existing ? existing.label : `${id}（新建单独角色世界书）`,
            data: structuredClone(body.data),
        };
        notifyHostInspect();
        return { ok: true };
    }
    throw new Error(`未知接口 ${path}`);
};

// 为任意角色与模块生成贴合人称与风味的拟真 OpenUI Lang 代码流
function buildMockOpenUiProgram({ userPrompt }) {
    const isFirst = /第一人称「我」|通篇第一人称/.test(userPrompt);
    const isIntense = /拉高感官浓度|强化感官|升温/.test(userPrompt);
    const isRestraint = /克制冷峻|嘴硬|克制/.test(userPrompt);

    let charName = '沈青芜';
    for (const name of ['沈青芜', '秦红袖', '小桃', '伊芙琳·维斯']) {
        if (userPrompt.includes(name)) {
            charName = name;
            break;
        }
    }

    const S = isFirst ? '我' : charName;
    const P = isFirst ? '我' : (charName === '秦红袖' || charName === '沈青芜' || charName === '小桃' || charName.includes('伊芙琳') ? '她' : '他');

    // 检查是不是单模块手术重骰请求
    const singleMatch = userPrompt.match(/只单独重写.*?moduleId="([a-z_]+)"/);
    const proseBank = getProseBank(charName, S, P, { isIntense, isRestraint });

    if (singleMatch) {
        const mid = singleMatch[1];
        const meta = MODULE_INDEX.get(mid) || { id: mid, prefix: '[私密]', name: mid };
        const text = proseBank.modules[mid] || proseBank.fallback(meta.name);
        return `mod_${mid} = IntimateModule("${mid}", "${meta.prefix}", "${meta.name}", "亲密接触与试探升温时激活", "${text}")`;
    }

    // 解析提示词中勾选了哪些模块
    const pickedIds = [];
    for (const m of orderedModules(Array.from(MODULE_INDEX.keys()))) {
        if (userPrompt.includes(`(id: ${m.id})`)) pickedIds.push(m.id);
    }
    const finalIds = pickedIds.length > 0 ? pickedIds : ['body_detail', 'erogenous', 'psychology', 'foreplay_talk'];
    const isFullRewrite = /整篇重铸/.test(userPrompt);

    const secRefs = isFullRewrite ? ['sec_who', 'sec_look'] : [];
    const modRefs = finalIds.map(id => `mod_${id}`);
    const allRefs = ['radar', ...secRefs, 'atlas', 'ladder', ...modRefs, 'matrix'].join(', ');

    const lines = [
        `root = Dossier("${charName}", "${proseBank.epithet}", "${proseBank.archetype}", "${proseBank.confession}", [${allRefs}])`,
        'radar = PsychRadar([ax1, ax2, ax3, ax4, ax5, ax6])',
        ...proseBank.axes.map((ax, i) => `ax${i + 1} = Axis("${ax[0]}", ${ax[1]}, "${ax[2]}")`),
    ];

    if (isFullRewrite) {
        lines.push(`sec_who = LoreSection("who", "我是谁", "${proseBank.who}")`);
        lines.push(`sec_look = LoreSection("look", "我长什么样", "${proseBank.look}")`);
    }

    lines.push('atlas = BodyAtlas([z1, z2, z3])');
    proseBank.zones.forEach((z, i) => {
        lines.push(`z${i + 1} = Zone("${z[0]}", ${z[1]}, "${z[2]}", "${z[3]}", "${z[4]}")`);
    });

    lines.push('ladder = DefenseLadder([st1, st2, st3])');
    proseBank.stages.forEach((st, i) => {
        lines.push(`st${i + 1} = Stage("${st[0]}", "${st[1]}", "${st[2]}", "${st[3]}")`);
    });

    for (const id of finalIds) {
        const meta = MODULE_INDEX.get(id);
        const body = proseBank.modules[id] || proseBank.fallback(meta.name);
        lines.push(`mod_${id} = IntimateModule("${id}", "${meta.prefix}", "${meta.name}", "${meta.intent.replace(/"/g, '”')}", "${body}")`);
    }

    lines.push('matrix = TriggerMatrix([r1, r2, r3])');
    proseBank.rules.forEach((r, i) => {
        lines.push(`r${i + 1} = Rule("${r[0]}", "${r[1]}", "${r[2]}")`);
    });

    return lines.join('\n');
}

function getProseBank(charName, S, P, { isIntense, isRestraint }) {
    const spice = isIntense
        ? `体温升得极快，连呼吸都带着滚烫湿意，手指几乎失控地抠紧对方肩背。`
        : isRestraint
            ? `即便眼尾已洇出薄红，下颌仍绷得极紧，偏过脸死死咬住唇线不肯漏出半点声响。`
            : `呼吸在静室里悄然乱了节拍，原本端稳的指尖微微蜷起。`;

    if (charName === '秦红袖') {
        return {
            epithet: '蜜色刀疤与烈酒气息的镇远镖局少当家',
            archetype: '主动撩拨 · 被反客为主压制时反差服软',
            confession: '刀口舔血我没怕过谁，偏偏被你按住腰窝那寸旧伤时连刀都提不起。',
            who: '我是镇远镖局少当家秦红袖，二十九岁，一口九环雁翎刀走遍江南七省……',
            look: '我一身浅蜜色紧实皮肉，肩头横着三寸旧刀疤，腰腿发力时线条利落如猎豹……',
            axes: [
                ['自尊防线', 72, '江湖儿女表面洒脱，实则极怕被看轻'],
                ['情欲底色', 86, '气血旺盛精力充沛，动情来得坦荡浓烈'],
                ['感官敏锐', 78, '常年习武之人对掌心热度与呼吸极敏感'],
                ['主导倾向', 84, '习惯主动跨坐挑逗，遇强手反压才肯松口'],
                ['占有浓度', 90, '护短吃醋从不藏着，认准的人绝不许旁人沾染'],
                ['破防反差', 85, '平日豪迈带笑，真被弄哭时死死捂脸不让人看'],
            ],
            zones: [
                ['肩头三寸旧刀疤', 92, '温热唇舌顺着疤痕慢吻安抚', '整条脊背瞬间酥麻卸力，原本按人的手反软下来', '常年护着不让人碰的凶险伤处，被温柔对待便溃不成军'],
                ['耳垂银环内侧', 83, '含住耳垂轻拽呼吸擦过颈侧', '喉间滚出低哑鼻音，腿根不自觉收紧磨蹭', '喝酒微醺后最经不起此处撩拨'],
                ['紧实后腰凹陷', 88, '宽大掌心死死扣住按向怀里', '腰腹肌肉轻颤，嘴上的调笑立刻卡壳变调', '习刀发力的核心枢纽，被拿住就像失了重心'],
            ],
            stages: [
                ['初段 · 反客为主挑逗', '似笑非笑勾住对方衣领把人往榻边带，眼神灼热坦荡', '掌心其实已沁出热汗，心跳震得胸口起伏明显', '怎么，才挨这么近就不敢喘气了？过来点。'],
                ['中段 · 较劲反被压制', '试图翻身夺回主导权，腿弯缠着对方腰侧暗中较力', '被按中肩疤与腰窝后气息骤乱，笑意散尽只剩急喘', '你……手往哪儿按呢，轻点儿！'],
                ['末段 · 卸甲黏人反差', '平日女当家的威风荡然无存，手臂勾紧对方脖颈不撒手', '眼角泛潮嗓音沙哑，连脚趾都蜷缩着贴在对方小腿上', '不准走……今夜谁敲门都不许应，陪我。'],
            ],
            rules: [
                ['当伴侣低头虔诚亲吻肩头旧刀疤时', '浑身紧绷的肌肉骤然软化，呼吸猛地屏住半拍', '抬手按住对方后脑勺往怀里带，声音罕见地发颤发软'],
                ['当试图主导节奏却被翻身牢牢按住手腕时', '蜜色胸口剧烈起伏，双腿本能缠紧对方腰腹', '嘴上笑骂一句胆子肥了，眼神却水亮得彻底服软'],
                ['当闻到伴侣衣袖沾了陌生脂粉气时', '脸色当场沉下来，指尖直接掐住对方下巴凑近细闻', '冷笑一声把人拉进里屋锁门，非要在对方颈侧咬出印子讨债'],
            ],
            modules: {
                body_detail: `${S}骨架舒展匀亭，常年押镖挥刀练出了一身紧实流畅的浅蜜色皮肉，双乳饱满挺拔而不坠，腰腹覆着薄而韧的马甲肌理，肩头横着一道三寸长的浅白旧刀疤。\\n\\n日晒风吹与练武出汗让${P}体味带着干净的烈日皂角香，情动发热后则会透出一股微甜的皮革与热汗气息。\\n\\n平日解衣擦身坦荡利落，唯独彻底赤裸面对心上人注视肩头刀疤时，会罕见地曲起手臂遮掩半瞬。${spice}`,
                erogenous: `${P}常年握刀发力的腰眼与护在衣领下的肩头旧疤，恰是最经不起慢抚的反差命门。\\n\\n唇舌最吃带点咬合的深吻，乳首偏爱指腹粗粝刮擦，下体则最受不了隔着湿热掌心贴紧慢磨；另有耳垂内侧与脚踝跟腱两处开关，是某回酒后擦药被无意按中才暴露的。\\n\\n一旦被精准扣住后腰慢揉，${P}连握刀的指尖都会发麻失力，喉间压不住低哑闷哼。`,
                psychology: `${S}在江湖上当惯了说一不二的少当家，床第间起初总爱端着游刃有余的姐姐架子主动调戏。\\n\\n但只要伴侣不吃这套，沉住气把${P}手腕反扣按稳、贴着肩疤耐心慢吻，那层潇洒外壳便会寸寸失守。\\n\\n彻底破防后反而格外黏人护食，最怕被人点破「秦当家刚才哭着抓床单」的窘态。`,
                foreplay_talk: `${P}接吻向来霸道直接，喜欢捧着对方脸颊深吮追逐，双手习惯顺着脊背滑进衣摆探摸温度。\\n\\n动情时嗓音比平日低半度，带着微哑的胸腔共鸣与湿热鼻音；越到高处越懒得掩饰。\\n\\n称呼会从带笑的「小冤家」变成急促的直呼其名，失控时贴着耳畔哑声冒出一句「慢点……要被你弄散架了」，事后又嘴硬说是酒劲没过。`,
            },
            fallback: name => `${S}在「${name}」上延续了江湖儿女外放洒脱、内里极重情义的反差底色：表面主动大胆，一旦被伴侣拿准软肋便迅速卸下防备，${spice}`,
        };
    }

    // 默认（沈青芜 / 小桃 / 伊芙琳）高质感古风/冷面破防模板
    return {
        epithet: charName.includes('伊芙琳') ? '风纪扣扣至喉结的冷面旗舰上校' : '指尖常染苦艾药香的临安坐堂女医',
        archetype: '冷面自持 · 破防后失声抓腕',
        confession: charName.includes('伊芙琳')
            ? '在舰桥上我能统御三万官兵，却管不住后颈被你指尖擦过时的战栗。'
            : '替人诊了九年脉，偏偏被扣住自己寸关脉门时连银针都捏不稳。',
        who: `我是城南济世堂坐堂女医${charName}，今年二十六岁，十七岁起独立坐堂问诊……`,
        look: '我身量清瘦，常穿半旧鸦青窄袖布衫，乌木簪束发，左腰窝留有一枚幼时煎药溅伤的淡粉旧痕……',
        axes: [
            ['自尊防线', 91, '规矩体面刻进骨子，最怕在人前失态'],
            ['情欲底色', 65, '气血尚足却常年压抑，夜深独处才觉空落'],
            ['感官敏锐', 86, '常年敛神静气，皮肤对温度与轻重极挑剔'],
            ['主导倾向', 34, '嘴上惯于发令定规矩，真被按住反而手足无措'],
            ['占有浓度', 74, '嘴里绝不认账，却闻不得伴侣染半点旁人气味'],
            ['破防反差', 94, '越是死撑冷淡架子，鼻音漏出来时越收不住'],
        ],
        zones: [
            ['右腕寸关脉门', 95, '温热指腹贴着脉搏跳动处慢摩', '整条小臂酸麻失力，五指蜷缩连衣襟都推不开', '平日只许搭别人的脉，被反扣脉门便像被拿住了命门'],
            ['耳后碎发根部', 87, '温热鼻息隔半寸若有若无拂过', '肩胛骨猛地绷紧，呼吸当场漏掉半拍', '雨夜低头照明时被凑近耳语，当场指尖发颤'],
            ['左腰窝淡粉旧痕', 82, '滚烫掌心覆上去严严实实捂热', '腰肢发软往后缩，喉间溢出极轻的鼻音', '旧时留下的隐秘浅印，平日连自己擦身都刻意绕开'],
        ],
        stages: [
            ['初段 · 端着规矩架子', '蹙眉偏过脸拿身份规矩压人，手掌抵在对方胸口不肯卸力', '耳廓早已红透，抵着对方的指尖其实半点力气都没使上', '荒唐……门只落了一道闩，你先把手松开。'],
            ['中段 · 半推半就失守', '借口怕弄乱衣衫或催人熄灯，眼神躲闪再不敢直视', '呼吸彻底乱了章法，膝盖虚软发颤，反攥紧对方袖口', '把灯熄了……不许盯着看，也不许出声问。'],
            ['末段 · 彻底沉沦反差', '素日的清冷自持荡然无存，额头抵着对方颈窝急促轻喘', '嗓子哑得不成调，手指死死扣住对方手腕生怕人抽身离开', '别退开……再抱一会儿，就一会儿。'],
        ],
        rules: [
            ['当伴侣反扣住右腕脉门低声调笑时', '脉搏骤乱、手指蜷缩发软，薄红从耳根一路漫到锁骨', '冷着脸嘴硬说对方心浮气躁，实则半步也不往后退'],
            ['当在情动高处故意停下逼开口索要时', '眼尾泛起湿热水光，腰臀难耐地轻颤贴近', '死咬下唇撑不过三息，把脸埋进肩窝用气音小声嗔骂混账'],
            ['当事后替其拢好衣领并碰触颈侧留痕时', '像被烫到一样缩颈偏头，指尖慌乱摸向衣领高低', '耳根复又红透，板着脸叮嘱明日不许在人前提起半个字'],
        ],
        modules: {
            body_detail: `${S}骨架偏窄而匀称，常年执针劳作练出了一双线条紧实的小臂与修长手指；衣衫掩映下双乳圆润饱满，乳晕呈浅淡茱萸粉，腰肢收束纤细，左腰窝处留有一枚铜钱大小的淡粉旧烫痕。\\n\\n平日身上总萦绕着清苦微凉的艾草与皂角气，一旦情动出汗，温热皮肉便会蒸腾出一缕微甜湿润的奶木暖香。\\n\\n素日衣领必扣到锁骨之上，被剥去外衫赤裸相对时第一反应是屈起手臂护胸并偏头避开视线。${spice}`,
            privates: `下体轮廓紧致干净，外唇饱满贴合地拢住内里浅绯色软肉，平时闭合严实，唯有动情充血时才会微微吐露湿亮光泽。\\n\\n阴毛天生偏细软稀疏，因极爱干净每逢沐浴都会仔细修剪齐整、温水涤净，绝无半分异味，唯有梅雨季久坐后偶觉微潮不适。\\n\\n${P}对此处羞于启齿甚至不肯低头多看，若被伴侣拨开细瞧会羞得脚背绷紧去蹬人肩膀。`,
            erogenous: `${P}素日最紧绷防备的手腕脉门与后颈衣领边缘，恰是最一触即溃的敏感重灾区。\\n\\n唇舌吃不得急躁啃咬而偏爱温存缠绵的渡气深吻，乳首最怕指腹夹住轻捻打转，腿心软肉则极受用隔着湿润指节贴紧慢揉；外加左腰窝旧痕与足弓内侧两处私密开关。\\n\\n一旦脉门被按住同时耳后受热气吹拂，${P}便会瞬间软了脊梁，连推拒的手都会变成无意识抓握。`,
            psychology: `常年端着体面严谨的架子，心底总觉得白日里受人敬重的人绝不该在榻上露出贪欢失态的模样，亲密前总要确认门窗落锁、烛火吹熄。\\n\\n强硬逼迫只会让${P}冷脸闭嘴，唯有先顺着体面给足台阶、一边温柔安抚腰窝旧痕一边耐心哄诱，才能将${P}哄到半推半就地松开衣带。\\n\\n防线彻底崩塌后反而极怕冷落，会死死攥着伴侣衣角不放，心底最怕被当面点破「原来你早就湿透了」。`,
            foreplay_talk: `接吻初时总是唇瓣微抿、生涩克制，待呼吸被夺走后双手才会悄悄攀上对方后背攥紧衣料；奉仕上因洁癖与羞耻起初只肯用微凉柔软的指尖替人纾解，情浓至极才会垂着眼睫笨拙含纳。\\n\\n平日声线清越冷淡，动情时极力咬唇憋声，漏出来的全是细碎急促的鼻音与带着湿意的抽气。\\n\\n称呼从疏离端正的直呼，渐渐软化成带颤尾音的单字，彻底失控时会贴着颈侧漏出一句带着哭腔的「慢些……受不住了」，事后回想起来半日不敢看人眼睛。`,
            limits: `明面禁区极清：绝不在白日未落锁的堂前胡闹、不许开亮灯细盯下体、不许说折辱人格的粗鄙荤话、不许在颈侧衣领遮不住处留印；初犯冷脸警告，再犯直接推开裹衣下榻。\\n\\n潜意识里最招架不住的隐秘软肋，是被伴侣抓着手腕按在心口低声示弱求怜，瞬间便会心软溃败。\\n\\n唯有在久别重逢或确认对方生死无恙的剧烈情绪下才会主动破例纵容，事后多半装作无事发生却暗中替人煎补汤。`,
            asking: `自尊心高到宁可夜里辗转难眠也绝不肯直白张口索欢，忍到极处只会借故留人夜谈、拿微凉指尖若有若无去碰对方手背。\\n\\n真要开口也必先找好体面借口，诸如「今夜天寒替你暖榻」，且必附带「不许点灯、明日不准提」的条件；拒绝求欢时则会身体先僵、侧身避开耳廓并把脉枕隔在中间。\\n\\n倘若难得鼓起勇气试探却遭婉拒，当场便会恢复冷淡端正说一句「早些歇息」，一连三五日公事公办，非得对方主动低头哄上好半天才肯松口。`,
            aftercare: `高潮余韵刚退便会本能蜷身把脸埋进枕间平复急喘，待气息稍稳立刻撑着酸软腰腿起身寻温水与干净帕子，仔细擦净腿间黏腻并检查有无破皮红肿。\\n\\n肤质偏薄极易留印，稍微用力吮吻便会浮起两三日不散的绯红指痕与吻印，事后膝窝与腰眼常酸软微颤。\\n\\n穿衣速度极快且一丝不苟，必把领口拢高半寸遮严痕迹，次日哪怕腿根酸软也会强撑着端稳步态绝不叫外人瞧出破绽。`,
        },
        fallback: name => `${S}在「${name}」切面上处处透出日常清冷克制与床第身体诚实之间的强烈张力：越想维持端庄体面，生理上的热度与细微颤抖就越藏不住。${spice}`,
    };
}

// 模拟流式 SSE 输出引擎
globalThis.__NSFW_LORE_MOCK_STREAM__ = async ({ messages, signal, onChunk }) => {
    const sys = messages.find(m => m.role === 'system')?.content ?? '';
    const usr = messages.filter(m => m.role !== 'system').map(m => m.content).join('\n');

    let fullText = '';
    if (sys.includes('角色扮演试戏测试')) {
        const charMatch = sys.match(/扮演「([^」]+)」/);
        const cname = charMatch ? charMatch[1] : '沈青芜';
        fullText = `烛火在穿堂风里轻轻一晃。${cname}被这一记猝不及防的试探逼得脊背骤然绷紧，原本搭在案边的五指猛地蜷起，连呼吸都在喉间漏了半拍。\n\n薄红几乎是肉眼可见地从耳根一路漫进窄袖衣领深处。偏过头想拿平日冷淡的眉眼去压人，可被扣住的脉门跳得又急又乱，抵在对方胸前的指尖软得使不出半分力气，半晌才从齿缝里挤出一句发颤的低语：\n「……胡闹。外头还没落透更鼓，你先把手指松开半寸……把灯吹了再说。」\n\n[触发归因] 敏感带与开关（脉门与耳后热息导致小臂酸麻失力） · 心理防线（初段拿规矩压人→中段求吹灯的半推半就失守）`;
    } else if (sys.includes('openui-lang')) {
        fullText = buildMockOpenUiProgram({ userPrompt: usr });
    } else {
        // 纯文本流式模式
        const prog = buildMockOpenUiProgram({ userPrompt: usr });
        const modLines = prog.split('\n').filter(l => l.startsWith('mod_'));
        fullText = '[私密与情事表现（仅在亲密接触或情欲场景下激活）]\n\n' + modLines.map(l => {
            const m = l.match(/IntimateModule\("[^"]+",\s*"([^"]+)",\s*"[^"]+",\s*"[^"]+",\s*"([\s\S]*)"\)$/);
            return m ? `${m[1]} ${m[2].replace(/\\n/g, '\n')}` : l;
        }).join('\n\n');
    }

    // 60fps 高速分块流式推送
    const step = 28;
    for (let i = 0; i < fullText.length; i += step) {
        if (signal?.aborted) {
            const err = new Error('Aborted');
            err.name = 'AbortError';
            throw err;
        }
        const slice = fullText.slice(0, i + step);
        const delta = fullText.slice(i, i + step);
        onChunk?.({ text: slice, delta, thinking: '', isThinking: false, done: false });
        await new Promise(r => setTimeout(r, 18));
    }
    onChunk?.({ text: fullText, delta: '', thinking: '', isThinking: false, done: true });
    return fullText;
};

// 初始化演示页预设配置（若本机尚未配真实 API，默认指向 mock://openui-demo 以便开箱即点即流式生成！）
try {
    const raw = localStorage.getItem('nsfw-lore-gen:config');
    if (!raw) {
        localStorage.setItem('nsfw-lore-gen:config', JSON.stringify({
            baseURL: 'mock://openui-demo/v1',
            model: 'openui-argon-director',
            worldBook: 'jiangnan_med',
            entryUid: 0,
            protocol: 'openui',
            perspective: 'auto_match',
            voiceLens: 'seamless',
            writeMode: 'append',
            modules: ['body_detail', 'erogenous', 'psychology', 'foreplay_talk'],
        }));
    }
} catch { /* ignore */ }

// 渲染宿主左侧实时世界书检视台
export function mountDemoHostInspector() {
    const charSwitcher = document.getElementById('demo_char_switcher');
    const wbInspector = document.getElementById('demo_wb_inspector');

    const renderHost = () => {
        if (charSwitcher) {
            const opts = [
                { idx: 0, label: '角色卡：沈青芜（与条目同名 → 自动联动）' },
                { idx: 1, label: '角色卡：伊芙琳·维斯（选秦红袖时测试防串卡）' },
                { idx: -1, label: '未打开任何角色卡（纯靠世界书条目续写）' },
            ];
            charSwitcher.innerHTML = opts.map(o => `
                <button type="button" class="demo-chip ${activeCharIdx === o.idx ? 'is-on' : ''}" data-char-idx="${o.idx}">${o.label}</button>
            `).join('');
        }

        if (wbInspector) {
            wbInspector.innerHTML = Object.entries(MOCK_WORLDBOOKS).map(([id, book]) => {
                const entries = Object.values(book.data.entries);
                return `
                <div class="demo-book-card">
                    <div class="demo-book-head">
                        <strong>📖 ${book.label}</strong>
                        <span class="demo-mono">file_id: ${id} · ${entries.length} 条目</span>
                    </div>
                    <div class="demo-entry-stack">
                        ${entries.map(e => `
                        <details class="demo-entry-det" ${e.uid === 0 ? 'open' : ''}>
                            <summary>
                                <span>${e.constant ? '🔵 常驻' : '🟢 触发'} · <b>${e.comment}</b></span>
                                <span class="demo-mono">${e.content.length} 字${e.sticky ? ` · sticky:${e.sticky}` : ''}</span>
                            </summary>
                            ${e.keysecondary?.length ? `<div class="demo-keys">次级触发词：${e.keysecondary.join('、')}</div>` : ''}
                            <pre class="demo-entry-pre">${e.content.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>
                        </details>`).join('')}
                    </div>
                </div>`;
            }).join('');
        }
    };

    charSwitcher?.addEventListener('click', e => {
        const btn = e.target.closest('[data-char-idx]');
        if (!btn) return;
        activeCharIdx = Number(btn.dataset.charIdx);
        renderHost();
        for (const fn of (listeners.get('CHARACTER_SELECTED') || [])) fn();
    });

    window.addEventListener('demo-worldbook-updated', renderHost);
    renderHost();
}
