/**
 * 独立交互演示宿主（仅由 demo.html 加载，不影响真实 SillyTavern / TauriTavern 环境）：
 * - 内置三类典型世界书条目：
 *   1. 《沈青芜》《秦红袖》：第三人称普通段落 → 自动识别为非第一人称 MD，触发「借鉴原文 · 整篇复写为第一人称 MD 自述」；
 *   2. 《小桃》：已经是 `# 小桃` / `## 我是谁` 第一人称 Markdown 自述 → 自动识别并触发「保留原文 · 顺着『我』无缝续写」；
 *   3. 《济世堂行规与宵禁》：非人物设定条目 → 自动排在人物条目下方，不抢视野。
 * - 内置高活人感、浓色气的 60fps 流式自述演示引擎（填入真实接口与密钥后则直接请求真实大模型）。
 */

import { MODULE_INDEX, MODULES, orderedModules } from './modules.js';

const MOCK_WORLDBOOKS = {
    jiangnan_med: {
        label: '江南医武录（多角色世界书）',
        data: {
            entries: {
                0: {
                    uid: 0,
                    key: ['临安宵禁', '济世堂行规'],
                    keysecondary: [],
                    comment: '设定：临安城南宵禁与医馆行规',
                    constant: true,
                    selective: false,
                    order: 50,
                    position: 0,
                    depth: 4,
                    disable: false,
                    content: '临安城南每逢戌时三刻落锁宵禁，唯有悬壶医馆可留一盏角灯接急诊。济世堂立有祖训：夜诊须留学徒在堂前照应，坐堂大夫不得私自留外客宿于后堂内室。',
                },
                1: {
                    uid: 1,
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
                2: {
                    uid: 2,
                    key: ['小桃'],
                    keysecondary: [],
                    comment: '小桃',
                    constant: false,
                    selective: false,
                    order: 110,
                    position: 0,
                    depth: 4,
                    disable: false,
                    content: `# 小桃

> 师姐总说我笨手笨脚记不住药方，可他一站在药炉边看我，我连扇火的蒲扇都拿不稳了。

## 我是谁
我叫小桃，今年刚满十九岁，是在济世堂后院看药炉、晒药材的小学徒。我十四岁那年家里遭了水灾，是沈师姐心软留我一口饭吃，让我在药庐东头只隔一道竹帘的小耳房里住下。

## 我平日里的笨拙习惯
我打小胆子小，认不全生僻药材时总怕被师姐训，一紧张就会攥紧粗布围裙边、小声咬下嘴唇。我还没许过人家，平日穿得最多的就是洗得发软的浅碧布衫和白棉袜，夜里听见外院野猫踩瓦片或是隔壁有一点动静，就会红着脸把被角蒙过耳朵。`,
                },
                3: {
                    uid: 3,
                    key: ['秦红袖', '秦当家'],
                    keysecondary: ['镖局', '红袖'],
                    comment: '秦红袖',
                    constant: false,
                    selective: false,
                    order: 120,
                    position: 0,
                    depth: 4,
                    disable: false,
                    content: `秦红袖，二十九岁，「镇远镖局」少当家，使一口九环雁翎刀。常年走南闯北押镖，皮肤是健康的浅蜜色，腰腿紧实有力，右肩头有一道三寸长的旧刀疤。
为人豪爽泼辣、风流不羁，喝酒划拳从不输男人，平日最爱调戏脸皮薄的读书人与年轻后生，看似游刃有余、主动撩拨，实则极度护短且吃不得半点背叛。`,
                },
                4: {
                    uid: 4,
                    key: ['洛琪希', '米格路迪亚'],
                    keysecondary: ['水圣级', '魔杖'],
                    comment: '角色:洛琪希·米格路迪亚(青少年篇·魔大陆寻人旅途)',
                    constant: true,
                    selective: false,
                    order: 130,
                    position: 0,
                    depth: 4,
                    disable: false,
                    content: `洛琪希·米格路迪亚，成年米格路迪亚族水圣级魔术师（因种族特征外貌娇小，身高一米四五，已成年独立行旅多年）。常年披耐磨灰袍与防风斗篷，蓝发编成两条麻花辫垂在胸前。平日认真严谨、礼数周全，唯独对依旧稚嫩的身形暗自有些自卑，在绝对信任的伴侣面前卸下斗篷时会下意识抓紧衣摆。`,
                },
                5: {
                    uid: 5,
                    key: ['魔大陆', '魔术等级'],
                    keysecondary: [],
                    comment: '魔大陆地理与水圣级魔术体系',
                    constant: false,
                    selective: false,
                    order: 60,
                    position: 0,
                    depth: 4,
                    disable: false,
                    content: '魔大陆常年遍布高危魔物与岩石荒原，城镇之间相隔数日路程。水系魔术自初级至水圣级、水王级逐阶递进，水圣级可呼唤大范围豪雨雷云。',
                },
                6: {
                    uid: 6,
                    key: ['状态栏'],
                    keysecondary: [],
                    comment: '状态栏与变量初始化',
                    constant: true,
                    selective: false,
                    order: 10,
                    position: 0,
                    depth: 4,
                    disable: false,
                    content: '<status>\n当前时辰：戌时\n好感度变量：{{getvar::affection}}\n</status>',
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
                    content: `姓名：伊芙琳·维斯（Evelyn Weiss）
年龄：31岁
身份：联邦第七巡航舰队旗舰「赫卡忒号」上校舰长
外貌：银白长发一丝不苟盘于脑后，永远穿着扣到喉结最顶一颗风纪扣的漆黑制服与白色战术手套，长靴包裹笔直双腿。
性格：严苛高傲、控制欲极强；因长期神经接驳驾驶重巡舰，后颈神经插槽周围皮肤极度敏感，绝不允许任何下属站在她身后半米以内。`,
                },
            },
        },
    },
};

const MOCK_CHARACTERS = [
    {
        name: '沈青芜',
        tags: ['古风', '坐堂女医', '冷面嘴硬'],
        description: '临安济世堂二十六岁坐堂女医，乌木簪束发，指尖常带苦艾药香，极重规矩体面。',
        personality: '外冷内热、嘴硬心软、自尊心极强，一旦端着的医家架子被攻破会羞得咬唇失声。',
        scenario: '梅雨夜济世堂早已落闩熄灯，后堂药炉尚温。',
        first_mes: '「亥时已过，铺子封炉了……你浑身淋成这样闯进来，先坐下把手腕递我。」',
    },
    {
        name: '小桃',
        tags: ['古风', '药庐学徒', '怕羞易哄'],
        description: '济世堂后院十九岁看炉小学徒，浅碧布衫白棉袜，一紧张就攥围裙咬嘴唇。',
        personality: '怯生生又容易心软，嘴上小声求饶，被人哄两句就会红着眼眶乖乖听话。',
        scenario: '药庐东头只隔一道竹帘的小耳房，外头正下着夜雨。',
        first_mes: '「师、师姐还在前堂对账呢……你别挨我这么近，竹帘外头会听见的……」',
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
                once(_type, fn) {
                    fn();
                },
            },
        };
    },
};

function notifyHostInspect() {
    window.dispatchEvent(new CustomEvent('demo-worldbook-updated'));
}

globalThis.__NSFW_LORE_MOCK_WORLDINFO__ = async (path, body) => {
    await new Promise(r => setTimeout(r, 30));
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

function extractTendencyFromPrompt(userPrompt) {
    const m = userPrompt.match(/## 本次倾向与调调[^\n]*\n([\s\S]*?)\n\n## /);
    if (!m) return '';
    const raw = m[1].trim();
    if (raw.startsWith('（未额外指定')) return '';
    return raw.replace(/"/g, '”').replace(/\r?\n/g, ' ');
}

function getCharacterVoiceBank(charName, tendency = '', tone = 'normal') {
    const extraErotic = tone === 'erotic';
    const extraHuman = tone === 'human';
    const tendencyTail = tendency
        ? (extraHuman
            ? `说到底还不是被你摸准了我这点心思——${tendency.slice(0, 42)}，偏偏在你跟前我连装都装不像。`
            : '')
        : '';

    if (charName === '秦红袖') {
        return {
            whisper: tendency
                ? `走南闯北押了十年镖没怕过谁，偏叫你拿住了软肋——${tendency.slice(0, 26)}。`
                : '刀口舔血我没怵过谁，偏偏你掌心一贴上我后腰，我连雁翎刀都提不起劲。',
            bios: [
                ['who', '我是谁', '我叫秦红袖，今年二十九，临安「镇远镖局」归我当家。一口九环雁翎刀跟了我十一年，码头上的脚夫和道上的朋友都敬我一声秦当家，喝酒划拳我可从没输过哪个老爷们。'],
                ['look', '我的身段与旧刀疤', '常年风里来雨里去押镖，我没养出深闺小姐那种苍白娇气劲，浑身是晒得匀净的浅蜜色紧实皮肉，腰腿发力时绷得利落有劲。右肩头横着一道三寸长的旧刀疤，那是早年替镖队挡冷箭留下的，平日穿窄袖劲装遮着，外人瞧不见。'],
                ['habit', '我的脾气与护短规矩', '我平日嘴上不饶人，遇着脸皮薄的年轻后生总爱逗两句看人耳根发红；可真认准了谁，我比谁都护食——我的人，旁人多看一眼都不成，更吃不得半点敷衍和背叛。'],
            ],
            parts: {
                neck_collar: ['右肩旧疤连着颈侧这一片，平日谁碰跟谁急，偏吃不得慢吻', '我颈子生得修长结实，汗湿后浅蜜色皮肤在灯下泛着亮，一直连到右肩头那道三寸旧刀疤。外人面前我向来昂着下巴说话，可一旦关起门来被你按着后脑勺贴上来，滚烫嘴唇顺着我颈侧大筋一路往下吮到刀疤边上，我整条脊背当场就像过电似的软下来，嘴里的硬话顿时卡在嗓子眼，只会仰着脖子往你怀里贴。'],
                breasts_nipples: ['束胸布一解开弹出来沉甸甸一对，乳尖经不起粗粝指腹刮弄', '平日走镖为了利索我总拿软布束着胸口，真解开缠布弹出来，其实是相当饱满挺拔的一对，浅蜜色乳肉紧实弹手，你一只巴掌根本拢不全。乳晕是偏深的熟杏色，未动情时软软伏着，只要被你带着薄茧的指腹夹住刮两下、或是张嘴重重吸进舌尖顶弄，乳尖立刻充血硬得发疼，涨得我胸口剧烈起伏，自己都会抓着你的手往重里按。'],
                calves_feet: ['脱了马靴后跟腱紧致漂亮，被握住脚踝架高时反而最羞人', '常年骑马练刀让我的小腿线条紧实匀称，没有半点浮肉，脚踝骨细而韧，足底带着薄薄一层习武磨出的软茧，洗净后泛着暖玉似的健康红润。平时踹人踢刀利索得很，可真在榻上被你一把攥住脚踝架到肩头、甚至低头拿热舌头去舔我足弓内侧时，我反而比大姑娘还臊得慌，脚趾头猛地蜷紧，嘴上笑骂你没正形，腿却软得抽不回来。'],
                vulva_scent: ['蜜色腿心紧实干净，情动发热后湿得比谁都诚实', '我腿根内侧比外头晒着的地方白嫩得多，毛发天生浓密乌黑，但我爱干净，常拿小剪修得齐整利落。花唇饱满紧实地合着，平日只有练武出汗后淡淡的烈日皂角味；可只要被你按在榻上亲得起了火，内里浅绯色的软肉很快就会充血翻开，滚烫滑腻的水液涌出来把腿根蹭得一片亮晶晶，连我自己都能闻见那股甜腻滚烫的情欲味。'],
                moans_dirtytalk: ['起初还爱拿姐姐架子逗人，被顶狠了嗓子哑得直抓床单', '刚滚上床那会儿我总改不了爱逗人的毛病，爱跨在你腰上勾着你下巴笑问「就这点力气？」。可只要你沉下脸翻身把我手腕反扣按死、不管不顾往最深处重重撞进来，我那点威风不到三下就全散了架，嗓音哑得不成调，全是从胸腔里震出来的湿热急喘，到最后只能拿手臂死死箍着你脖子，贴着耳朵低哑讨饶：「慢点儿……小祖宗，真要被你弄散架了！」'],
            },
        };
    }

    if (charName === '小桃') {
        return {
            whisper: tendency
                ? `竹帘外头就是师姐的药房……${tendency.slice(0, 28)}，你轻一点儿好不好。`
                : '竹帘外头就是前院，你手一伸进我衣摆里，我连呼吸都不敢大声了……',
            bios: [],
            parts: {
                neck_collar: ['细白脖颈一捏就留红印，隔天还得拿衣领偷偷遮着怕师姐瞧见', '我的脖子又细又软，皮肤白得能看清底下浅青的小血管，平时穿浅碧布衫总规规矩矩系好领口。他一从背后抱住我、温热鼻息喷在我后颈绒毛上，我就像被拎住后颈皮的兔子一样缩起肩膀浑身发抖；要是被他吸出深红色的吻痕，我第二天煎药时一整天都得心虚地扯高领子，生怕师姐多问一句。'],
                breasts_nipples: ['洗得发软的小衣底下鼓鼓软软，乳尖一含就酸胀得想哭', '我身子虽然看着娇小，小衣底下却悄悄长开了一对白生生、软绵绵的乳肉，捧在手心里像刚出笼的温热奶糕，颤巍巍的。乳晕是很淡很淡的樱粉色，乳尖小小一颗特别怕羞，他只要隔着薄布衫揉两下，或者撩开小衣含进嘴里啧啧吮吸，那股酸麻劲就会直冲小腹，逼得我眼泪汪汪地捧着他的头小声哼哼，既怕疼又舍不得推开。'],
                calves_feet: ['总裹在白棉袜里的小脚圆润粉嫩，被握在掌心把玩时脚趾全蜷起来', '我平日整天在药庐跑前跑后，最注重把鞋袜洗得干干净净，脱了那双素白软棉袜，一双脚生得小巧圆润，足弓弯出乖巧的弧度，十颗脚趾头圆滚滚地透着水粉。我脚心最怕痒也最怕羞，一旦被他捉住脚踝褪掉棉袜、握在滚烫大掌里揉捏甚至含住脚趾尖轻咬，我整个人都会羞得把脸埋进枕头里，脚背绷得笔直，脚趾蜷缩着轻轻蹭他的手腕求饶。'],
                vulva_scent: ['未开垦似的稚嫩粉润，才被亲两口就把亵裤濡湿了一大片', `我腿心那处生得极娇嫩干净，细软绒毛只有浅浅一撮，两瓣软肉粉润紧贴着，平时干爽时带着点晒过太阳的棉布与草药清甜。因为脸皮薄又没经历过多少阵仗，他哪怕只是把我抱在膝头亲吻耳根、隔着亵裤磨蹭两下，我底下就会不争气地涌出滚烫清亮的水液，把棉布亵裤濡湿成黏糊糊的一团${extraErotic ? '，拨开湿透的布料时还会拉出晶亮银丝，羞得我死死并着膝盖不敢给他看' : ''}。`],
                moans_dirtytalk: ['怕隔着竹帘被听见，死死咬着自己指节漏出细碎哭腔', '耳房跟前院只隔着一道竹帘和半扇木窗，每次在榻上被他欺负，我最怕的就是声音传出去！我总是把手指节或枕巾塞进嘴里咬着憋气，可他一往深里顶弄，细碎湿软的鼻音和带着哭腔的抽气还是止不住往外漏，眼角挂着泪珠小声求他：「别、别那么重……竹帘外头会听见的……嗯啊……求你慢一点嘛……」'],
            },
        };
    }

    // 默认：沈青芜（或伊芙琳·维斯），冷面嘴硬 × 滚烫肉感反差
    const isSciFi = charName.includes('伊芙琳');
    return {
        whisper: tendency
            ? `白日里端着架子教训人，关起门却偏偏——${tendency.slice(0, 28)}。`
            : (isSciFi
                ? '舰桥上三万人都听我号令，偏偏关上舱门后，连风纪扣都是你替我一颗颗解开的。'
                : '替人搭了九年脉，偏偏你指尖一扣住我腕子，我自己倒先乱了寸关尺。'),
        bios: isSciFi
            ? [
                ['who', '我是谁', '我是伊芙琳·维斯，三十一岁，联邦第七巡航舰队旗舰「赫卡忒号」的上校舰长。出身军官世家的规矩让我习惯把一切都控制在毫秒不差的轨道上。'],
                ['look', '我的制服与后颈禁区', '我永远把银白长发一丝不苟盘在脑后，漆黑笔挺的舰长制服风纪扣必扣到喉结最顶上一颗，双手戴白色战术手套，长靴裹紧双腿。因为常年深度神经接驳驾驶重巡舰，我后颈插槽周围那一圈皮肤敏锐得近乎病态，平时绝不准任何下属站进我身后半米以内。'],
            ]
            : [
                ['who', '我是谁', '我叫沈青芜，今年二十六岁，在临安城南守着叔父留下的这间「济世堂」。我打小跟着叔父认药行针，十七岁起自己独立坐堂，这九年里不管是码头扛包的脚夫还是大户人家的内眷，来找我诊脉正骨的没有一千也有八百。'],
                ['look', '我的模样与平日穿戴', '我身量偏清瘦修长，平日为了行针方便，常年穿半旧的鸦青窄袖布衫，头发只拿一根乌木簪挽紧，指尖和袖口终年浸着洗不掉的苦艾与当归味。外人不知道的是，我左腰窝那儿留着一枚铜钱大小的淡粉旧痕——那是小时候替叔父看药炉被滚汤溅伤留下的，平时连我自己擦身都少去碰。'],
                ['habit', '我的冷脸规矩与夜深独处', '医家女儿最重体面规矩，我坐堂问诊时习惯垂着眼皮少说废话，遇上嘴碎轻浮的病患，冷冷抬眼一针扎下去就能叫他老实闭嘴。可每回戌时落闩封了药炉、独自在灯下记完账，对着空荡荡的后堂发呆时，心里到底在空落什么，我自己最清楚。'],
            ],
        parts: {
            eyes_gaze: ['白日里冷冷垂眼不拿正眼瞧人，情浓失控时眼尾红透泛着水汽', `我平时给人搭脉看诊，眼神向来清冷平静，谁也休想从我脸上瞧出半点慌乱。可一旦在榻上被你揉弄得失了分寸，眼尾就会不受控制地洇出一片湿艳薄红，水汽漫上眼眶，明明羞得偏过头闭紧眼睛不敢跟你对视，被你捏着下巴逼着睁眼时，湿漉漉的眸子又藏不住那点委屈又贪欢的媚意。${tendencyTail}`],
            lips_tongue: ['起初抿得紧紧不肯张口，舌根被勾缠深吮后津液顺着嘴角牵丝', '我的嘴唇平时颜色偏淡，总是端端正正抿成一条冷淡直线。刚开始接吻时我总下意识抿紧唇瓣不肯让你长驱直入，非得被你捏开下颌、拿滚烫舌尖耐着性子撬开齿关勾缠吮吸，我紧绷的肩背才会慢慢塌下去，生涩地伸出舌尖回应；吻得太深来不及咽下津液时，银亮水丝顺着唇角滑下来，细碎啧啧水声在静夜里听得我耳根发烫。'],
            ears_breath: ['耳垂薄软怕热气，贴着鬓角吹一口气半边身子都发麻', '我耳廓生得薄，平日乌木簪束发时碎发拢在耳后，露出一小截白净耳垂。这一块最受不了温热潮湿的鼻息——你只要凑到我耳后半寸故意放慢呼吸，或是张嘴含住耳垂轻轻一咬、用气音说两句荤话，血色立刻从耳根一路烧进衣领里，半边身子又酥又麻，连推你的手都使不上半点劲。'],
            neck_collar: ['领口常年扣到最顶一颗，偏偏后颈与锁骨窝一吮就软了脊梁', `我白日坐堂极重仪表，衣领永远扣得严严实实，连锁骨窝都不爱露给外人多瞧一眼。可关了门剥开领口，细长白腻的脖颈和深陷的锁骨窝反倒成了最经不起折腾的软肋——一旦被你大掌拢住颈侧脉搏，或是从背后把滚烫嘴唇贴在我后颈软肉上细细啃吻吸吮，我整个人都会不由自主仰起脖子轻喘${extraErotic ? '，锁骨上很快浮起深红暧昧的吻痕，第二天坐堂还得心虚地把领子再拢高半寸' : '，连脊梁骨都软得撑不住'}。`],
            shoulders_back: ['瘦削蝴蝶骨覆着细腻微凉的薄肉，指尖顺脊沟滑下去便起栗塌腰', '褪下那身鸦青窄袖布衫后，我的肩背其实比看着更有骨肉匀停的质感：肩头圆润白净，两片蝴蝶骨在趴伏时微微支起漂亮弧度，中间一道浅浅脊沟一路滑向腰窝。平时我脊背总挺得笔直，可被你滚烫手指顺着脊柱一节节往下慢抚、或是低头一寸寸吻过肩胛骨时，细腻皮肤上立刻激起一层细密战栗，腰背软软塌下去，根本端不住半点架子。'],
            wrists_fingers: ['常年搭脉行针的修长手指，在床上反被扣死脉门抠紧床单', '我这双手常年执银针、切药材，手指修长白净，指腹带着一星半点极薄的软茧，平时搭别人的脉稳如磐石。偏偏到了榻上被你反扣住右腕寸关脉门按在枕边时，整条小臂都会跟着酸麻卸力；嘴上还在硬撑让你松手，十指却早就不受控制地死死抠进身下床单，指节泛白，到了最难耐处又会反过来抓紧你的手腕不放。'],
            breasts_nipples: ['窄袖布衫遮得严实，解开小衣却是恰好盈满一掌的温软雪乳与茱萸粉尖', `外人看我身量清瘦，总以为我衣衫底下没什么料，其实解开素白小衣后，一对乳肉生得圆润饱满、弧度挺翘，恰好能被你一只宽大掌心沉甸甸地拢满，指缝间还会溢出温热软腻的白肉。乳晕是极干净的浅淡茱萸粉，平时软软缩着，只要被冷空气一激或是被你重重揉捏含进嘴里拿舌尖拨弄，两颗乳尖立刻充血硬挺起来${extraErotic ? '，又酸又胀得厉害，连带着腿心都会跟着一阵阵发紧流水' : '，磨得我咬紧牙关浑身轻颤'}。`],
            waist_belly: ['细窄腰肢配着左腰窝那枚淡粉旧烫痕，被大掌掐住往怀里撞时抖得最厉害', '我的腰肢收得很细，小腹平坦温软，底下没有一丝多余赘肉，唯有左腰窝那儿留着幼时滚汤溅伤的铜钱大淡粉旧印子。我平时最怕人盯着那道疤看，可你偏爱拿滚烫掌心严严实实覆在旧痕上摩挲，甚至双手死死掐住我的细腰往怀里深撞——每回吃得太深，我都能清晰感觉到平坦小腹内里被顶弄得满满当当，腰眼酸软得直打哆嗦。'],
            hips_glutes: ['清瘦骨架下藏着圆润弹手的臀肉，趴跪塌腰时弧度勾人得很', '别看我腰细肩窄，常年久坐问诊加上汤药调养，臀部反而养得相当丰润圆翘，白生生两团软肉极富弹性。要是被你逼着翻身趴跪在榻上，窄腰往下一塌、雪白臀肉便高高翘起一道羞人弧度；你大手一托一揉陷进指缝里，或是故意啪地轻拍一下激起肉波红印，我都会羞恼得把脸埋进枕头里闷哼，尾椎骨却酥麻得不自觉轻轻摆臀迎合。'],
            thighs_inner: ['素日端坐并拢的修长双腿，腿根细嫩皮肉湿透后磨蹭得泥泞发烫', '我平日坐堂最讲规矩，双膝从来并得端端正正。可褪去长裤后一双腿其实修长匀称，越往大腿内侧腿根处皮肤越是细嫩白腻，稍微蹭重一点都会泛起浅红。动情湿透却还不肯认账的时候，我总下意识夹紧双腿，结果腿根软肉间黏腻滚烫的水液反而磨蹭出羞人水声；一旦被你强行握着膝弯分向两侧，羞耻感直冲头顶，到了高潮时双腿又会死死盘上你的腰夹紧打颤。'],
            calves_feet: ['常年裹在素白软袜里的清瘦玉足，足弓怕痒敏感，一被吮脚趾就羞得蜷紧踢人', `我那双脚白日里永远规规矩矩收在素白棉袜和鸦青布鞋里，从不外露。脱了袜子后脚型清瘦秀气，脚背白得能看清淡青脉络，脚踝骨精致微凸，足弓弯出一道漂亮弧线，十颗脚趾圆润干净、透着健康的淡粉，带着淡淡药草与皂角香。我足底和脚趾缝敏感怕痒到了极点——一旦被你攥住脚踝架到肩头、甚至低头亲吻足背把脚趾含进湿热口腔里吮弄，我整个人都会羞耻得浑身绷紧，脚趾死死蜷缩起来，想抽回脚却连蹬在你肩上的力气都是软绵绵的。${tendencyTail}`],
            vulva_scent: ['毛发细软齐整、花唇闭合紧致，苦艾清香底下藏着情动后滚烫黏腻的湿滑', `我极有洁癖，每晚封炉后必用温水仔细涤净下身。腿心毛发天生偏细软稀疏，修剪得干净齐整；两瓣饱满外唇平时严丝合缝地拢着内里浅绯色软肉，干爽时只有我身上惯有的微苦艾草与暖玉体香。可只要被你按在怀里亲吻挑逗片刻，那点清冷体面就全装不下去了——滚烫清亮的水液从深处一股股涌出来，把花唇浇得湿亮充血${extraErotic ? '，黏稠汁水顺着腿根滑到床单上，散发出浓郁甜腻的雌性热香，手指轻轻一拨就是泥泞水声' : '，湿滑得一塌糊涂'}。`],
            clit_switch: ['包覆在软肉顶端的小小软珠，最受不了湿热指腹抵住打圈慢磨', '我私处前端那颗小小阴蒂平时藏在薄薄包皮底下，不仔细拨开根本瞧不见；可一旦动情充血，就会悄悄挺立成一颗鲜红滚烫的小珠子。我最怕急躁粗暴地干搓，最受不了你沾满了我的湿滑汁水后，拿温热指腹不轻不重地抵住它打圈慢磨，或是直接俯身用湿软舌尖轻轻勾舔吸吮——不消片刻我的腰臀就会剧烈乱颤，夜深实在空落难耐时，我也只敢隔着湿透的小衣偷偷按着这儿排解。'],
            inner_depth: ['甬道窄紧湿热，初纳入时层层吸附阻滞，浇透后越插越绞紧', `我平日清心寡欲，穴内甬道紧窄得厉害，内壁全是温热细密的软肉褶皱。刚开始纳入时总带着明显的生涩紧致阻力，得借着涌出来的滚烫爱液一寸寸撑开吞吃进去；可一旦彻底喂饱浇透，内里软肉就会像有生命似的层层吸附包裹上来，尤其是前壁往里两寸那块微微凸起的敏感软肉，每回被你重重顶弄研磨过去，都会激得我穴内猛烈收缩绞紧，泥泞噗嗤的水声听得我无地自容。`],
            backdoor: ['连看都不许人多看的紧缩禁地，唯有一寸寸温存哄透才肯含泪吞纳', '后庭那一处浅绯色紧致菊穴是我羞耻心的最后一道底线，平时擦洗都只敢匆匆带过，被你分开臀肉盯着看一眼我都会羞愤得伸手去捂。若是没涂足湿滑膏脂就硬闯我定会翻脸，唯有你耐着性子抱紧我、一边亲吻后颈哄诱一边拿沾满爱液的手指一寸寸温存揉开褶皱，紧绷的软肉才会颤抖着松开一线；等那种酸胀异物感慢慢化作灭顶的隐秘快感时，我只会把脸死死埋进枕头里漏出失控哭腔。'],
            moans_dirtytalk: ['死咬下唇只肯漏出细碎湿热鼻音，被逼狠了才会带哭腔小声嗔骂', `我死要面子，哪怕底下早就被弄得泥泞不堪，嘴唇也总是咬出深白齿印，绝不肯像风尘女子那样放声浪叫——从齿缝里漏出来的全是一声声压不住的细碎鼻音、急促抽气和湿软闷哼。只有你坏心眼地停在最深处逼我开口、或是连着重重顶在最酸麻那一点上时，我才会眼角泛泪地攀紧你肩膀，用哑得不成样子的气音贴着你耳朵讨饶：「混账……把灯吹了……慢一些，我快受不住了……」`],
            posture_habit: ['最爱吹熄烛火从背后被抱紧或埋在肩窝里，嘴硬半推半就', '我自己想要的时候绝拉不下脸直说，最多借口夜寒留你在后堂喝热茶、拿微凉指尖若有若无去碰你手背。到了榻上我最怕大亮着灯面对面被你看清失态的脸，反倒更偏爱吹熄烛火后被你从背后严严实实抱进怀里侧入，或是面对面把整张发烫的脸死死埋进你颈窝里；真撑不住想求饶时，我不会喊停，只会拿发软的手掌轻轻拍你后背两下。'],
            climax_afterglow: ['攀顶时浑身过电失声绞紧，退潮后一边心虚遮吻痕一边嘴硬翻旧账', '真正被送上高潮顶峰那一瞬，我反而发不出半点声音，脖颈仰起绷紧，脚趾猛地蜷缩，内壁滚烫软肉一阵接一阵剧烈痉挛绞紧，浑身像过电一样细细发抖，连眼角都会沁出生理性的湿泪。等那阵灭顶余韵退去，我第一反应就是抓过被角遮住滚烫的脸平复急喘，缓过劲来便急急忙忙起身找温水擦洗、把衣领拢高半寸遮严实锁骨吻痕，还得板起红透的脸叮嘱你：「今夜的事……明日在前堂敢提半个字，你就别想进这个门了。」'],
        },
    };
}

function buildMockOpenUiProgram({ userPrompt }) {
    const dynName = userPrompt.match(/- 角色姓名：([^\n]+?)（(?:已联动|以原条目)/)?.[1]?.trim()
        || userPrompt.match(/角色：「([^」]+)」/)?.[1]?.trim();
    let charName = dynName || '沈青芜';
    if (!dynName) {
        for (const candidate of ['沈青芜', '小桃', '秦红袖', '伊芙琳·维斯']) {
            if (userPrompt.includes(candidate)) {
                charName = candidate;
                break;
            }
        }
    }

    const tendency = extractTendencyFromPrompt(userPrompt);
    const tone = userPrompt.includes('色气和肉感再拉满')
        ? 'erotic'
        : userPrompt.includes('活人感和口语腔调拉满')
            ? 'human'
            : 'normal';

    const bank = getCharacterVoiceBank(charName, tendency, tone);

    // 1. 单部位卡片局部重写模式
    const singleMatch = userPrompt.match(/只单独重写\*{0,2}\s*身体部位「([^」]+)」\(partId="([^"]+)"\)/);
    if (singleMatch) {
        const [, partTitle, partId] = singleMatch;
        const hit = bank.parts[partId];
        const tease = hit ? hit[0] : `一碰我这处「${partTitle}」，平日端着的架子就先散了一半`;
        const baseProse = hit
            ? hit[1]
            : `说起我的「${partTitle}」，平日里遮掩得严严实实不叫旁人多瞧，可一旦关起门来被你温热掌心贴上来细细摩挲亲吻，皮肤底下立刻就烧起一片滚烫战栗，呼吸乱得连半句硬话都说不完整。`;
        const extra = tone === 'erotic'
            ? '\\n\\n只要你的唇舌和手指在这儿多流连片刻，滚烫湿意就会不受控制地往下涌，逼得我浑身发软颤抖，手指死死攥住你的衣角根本推不开。'
            : tone === 'human'
                ? '\\n\\n你少拿那种笑吟吟的眼神盯着我看……我也不是故意这般不经碰，换作旁人敢挨近半寸早叫我赶出去了，偏偏就对你没辙。'
                : '';
        return `part_${partId} = BodyPartCard("${partId}", "${partTitle}", "${tease}", "${baseProse}${extra}")`;
    }

    // 2. 一句话微调模式（若含有 <current_openui>）
    const existingOpenUi = userPrompt.match(/<current_openui>\n([\s\S]*?)\n<\/current_openui>/);
    const refineReq = userPrompt.match(/## 修改要求（最高优先级）\n([\s\S]*?)\n\n/);
    if (existingOpenUi && refineReq) {
        const note = refineReq[1].trim().replace(/"/g, '”').replace(/\r?\n/g, ' ');
        return existingOpenUi[1].replace(
            /(BodyPartCard\("[^"]+",\s*"[^"]+",\s*"[^"]+",\s*"[\s\S]*?)("\))/,
            `$1\\n\\n（顺着你的心意再坦白一句：关于「${note}」，真到了情浓失控那一步，我身体远比嘴上更诚实，被你拢在怀里摆弄时连指尖都在发烫打颤。）$2`,
        );
    }

    // 3. 完整生成（全篇复写 vs 无缝续写）
    const isRewrite = userPrompt.includes('【全篇复写模式】') || userPrompt.includes('全篇复写为第一人称 MD 自述');
    const pickedIds = [];
    for (const m of orderedModules(MODULES.map(item => item.id))) {
        if (userPrompt.includes(`(id: ${m.id})`)) pickedIds.push(m.id);
    }
    const customMatches = [...userPrompt.matchAll(/- \*\*([^*]+)\*\* \(id: (custom_\d+)\)/g)];

    if (pickedIds.length === 0 && customMatches.length === 0) {
        pickedIds.push('neck_collar', 'breasts_nipples', 'calves_feet', 'vulva_scent', 'moans_dirtytalk');
    }

    const bioEntries = isRewrite && bank.bios.length > 0
        ? bank.bios
        : isRewrite
            ? [['who', '我是谁', `我叫${charName}，平日里过着自己的日子，外人只道我规矩端正，却不知关起门后我也有藏不住的体温与私心。`]]
            : [];

    const bioRefs = bioEntries.map(b => `sec_${b[0]}`);
    const partRefs = [
        ...pickedIds.map(id => `part_${id}`),
        ...customMatches.map(m => `part_${m[2]}`),
    ];
    const allRefs = [...bioRefs, ...partRefs].join(', ');

    const lines = [
        `root = Dossier("${charName}", "${bank.whisper}", [${allRefs}])`,
    ];

    for (const [secId, heading, prose] of bioEntries) {
        lines.push(`sec_${secId} = BioSection("${secId}", "${heading}", "${prose}")`);
    }

    for (const id of pickedIds) {
        const meta = MODULE_INDEX.get(id);
        const hit = bank.parts[id];
        const pName = meta?.name || id;
        const tease = hit ? hit[0] : `平时藏得严实，被你一碰就漏了底`;
        const prose = hit
            ? hit[1]
            : `说起我的${pName}，平日里哪怕隔着衣料被旁人多看一眼我都会不自在；唯独在榻上被你温热的手掌与唇舌耐心贴上来摩挲时，这具身体就像不听使唤似的发热发软，连呼吸都变得滚烫急促。`;
        lines.push(`part_${id} = BodyPartCard("${id}", "${pName}", "${tease}", "${prose}")`);
    }

    for (const m of customMatches) {
        const customName = m[1].trim().replace(/"/g, '”');
        const customId = m[2];
        lines.push(
            `part_${customId} = BodyPartCard("${customId}", "${customName}", "连我自己都少去碰的私密处，偏偏最怕你细细把玩", "至于我身上的「${customName}」，平日里更是半点不肯轻易示人。可只要被你捉住了耐着性子亲吻摩挲，滚烫酥麻的快感就会顺着骨缝一路往上窜，羞得我死死咬住嘴唇往你怀里缩，连推拒的手指都软绵绵地使不上劲。")`,
        );
    }

    return lines.join('\n');
}

// 60fps 拟真流式推送
globalThis.__NSFW_LORE_MOCK_STREAM__ = async ({ messages, signal, onChunk }) => {
    const sys = messages.find(m => m.role === 'system')?.content ?? '';
    const usr = messages.filter(m => m.role !== 'system').map(m => m.content).join('\n');

    let fullText = '';
    if (sys.includes('世界书结构分析器')) {
        let items = [];
        try {
            const digest = JSON.parse(usr);
            items = digest.map(d => {
                const isWorld = /宵禁|行规|地理|体系|状态栏|变量/.test(d.title) || /<status>/.test(d.excerpt);
                return {
                    uid: d.uid,
                    type: isWorld ? 'world' : 'character',
                    tag: isWorld ? (/状态栏/.test(d.title) ? '系统/状态' : '世界观') : '人物',
                };
            });
        } catch {
            items = [];
        }
        fullText = JSON.stringify({ items });
    } else if (sys.includes('近距离对手戏测试')) {
        const charMatch = sys.match(/扮演「([^」]+)」/);
        const cname = charMatch ? charMatch[1] : '沈青芜';
        fullText = `灯芯轻轻爆开一朵细小火花。${cname}被你这记猝不及防的贴近弄得脊背猛地绷紧，原本垂在身侧的手指一下攥紧了衣角，连呼吸都在喉间乱了半拍。\n\n薄红几乎是肉眼可见地从耳廓一路烧进领口深处。想拿平日里的规矩架子去压你，可被你碰到的那处皮肤烫得厉害，腿根都不争气地有些发软，半晌才偏过发红的眼尾，从齿缝里挤出一句又羞又哑的低语：\n「……别闹。门只落了一道闩……你先把灯吹了，手不许乱往那儿按。」\n\n（呼应部位：耳廓与脖颈热息反应、嘴硬求吹灯的床第脾气）`;
    } else {
        fullText = buildMockOpenUiProgram({ userPrompt: usr });
    }

    const step = 30;
    for (let i = 0; i < fullText.length; i += step) {
        if (signal?.aborted) {
            const err = new Error('Aborted');
            err.name = 'AbortError';
            throw err;
        }
        const slice = fullText.slice(0, i + step);
        const delta = fullText.slice(i, i + step);
        onChunk?.({ text: slice, delta, thinking: '', isThinking: false, done: false });
        await new Promise(r => setTimeout(r, 16));
    }
    onChunk?.({ text: fullText, delta: '', thinking: '', isThinking: false, done: true });
    return fullText;
};

// 初始化或升级演示沙盒默认配置（保持 tendency 为空，以便用户首次点击生成即可体验「本次倾向」生成前询问弹窗）
try {
    const key = 'nsfw-lore-gen:config';
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || !parsed.baseURL || parsed.baseURL === 'https://api.openai.com/v1') {
        localStorage.setItem(key, JSON.stringify({
            ...(parsed || {}),
            baseURL: 'mock://openui-demo/v1',
            model: 'demo-first-person-writer',
            worldBook: 'jiangnan_med',
            entryUid: 1,
            rewriteMode: 'auto',
            writeMode: 'smart_entry',
            tendency: '',
            modules: ['neck_collar', 'breasts_nipples', 'calves_feet', 'vulva_scent', 'moans_dirtytalk'],
        }));
    }
} catch {
    // ignore
}

export function mountDemoHostInspector() {
    const charSwitcher = document.getElementById('demo_char_switcher');
    const wbInspector = document.getElementById('demo_wb_inspector');

    const renderHost = () => {
        if (charSwitcher) {
            const opts = [
                { idx: 0, label: '当前聊天角色卡：沈青芜' },
                { idx: 1, label: '当前聊天角色卡：小桃' },
                { idx: -1, label: '未打开角色卡（纯靠世界书）' },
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
                        <strong>${book.label}</strong>
                        <span class="demo-sub">${entries.length} 个条目</span>
                    </div>
                    <div class="demo-entry-stack">
                        ${entries.map(e => `
                        <details class="demo-entry-det" ${e.uid === 1 ? 'open' : ''}>
                            <summary>
                                <span>${e.constant ? '常驻' : '触发'} · <b>${e.comment}</b></span>
                                <span class="demo-sub">${e.content.length} 字</span>
                            </summary>
                            ${e.keysecondary?.length ? `<div class="demo-keys">触发词：${e.keysecondary.join('、')}</div>` : ''}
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
