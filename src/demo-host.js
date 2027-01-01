/**
 * 独立交互演示宿主（仅由 demo.html 加载，不影响真实 SillyTavern / TauriTavern 环境）：
 * - 内置三套跨题材典型世界书：
 *   1. 《现代都市·二次元多角色书》（默认）：现代插画师《林知夏》、轻小说学妹《早川凛》（已是第一人称 MD 自述）、西幻魔术师《洛琪希》及世界观条目；
 *   2. 《江南医武录（古风多角色世界书）》：女医《沈青芜》、学徒《小桃》、镖师《秦红袖》，供测试专属「中式古风」文风组；
 *   3. 《深空折跃舰队（科幻角色书）》：舰长《伊芙琳·维斯》。
 * - 内置文风感知型 60fps 流式自述演示引擎（默认通用模式 100% 现代自然白话零古风零八股；切到「中式古风」专属文风时自动切换雅致古风遣词；支持一键按文风改写与一键洗去古风/AI味；填入真实接口与密钥后则直接请求真实大模型）。
 */

import { MODULE_INDEX, MODULES, orderedModules } from './modules.js';

const MOCK_WORLDBOOKS = {
    modern_acg_mix: {
        label: '现代都市·二次元多角色书（默认推荐）',
        data: {
            entries: {
                0: {
                    uid: 0,
                    key: ['画室门禁', '公寓租约'],
                    keysecondary: [],
                    comment: '设定：美院画室晚间门禁与青年公寓租约',
                    constant: true,
                    selective: false,
                    order: 40,
                    position: 0,
                    depth: 4,
                    disable: false,
                    content: '美院综合画室每晚十点半统一熄灯锁门，助教需核对画架与电源后方可离校。校外单身公寓隔音一般，夜间十一点后禁止大声喧哗。',
                },
                1: {
                    uid: 1,
                    key: ['林知夏', '知夏助教'],
                    keysecondary: [],
                    comment: '林知夏',
                    constant: true,
                    selective: false,
                    order: 100,
                    position: 0,
                    depth: 4,
                    disable: false,
                    content: `林知夏，24岁，美院插画系兼职助教、独立商业插画师，目前独居在校外一居室公寓，单身未谈过恋爱。
平时总戴一副银边细框圆眼镜，习惯穿宽松米白针织开衫、深灰百褶长裙与包裹小腿的黑色过膝棉袜，手指常年沾着洗不掉的铅笔灰与松节油味。
性格安静慢热、有点社恐与身材自卑——因为胸口比同龄女生丰满不少，她总觉得穿修身衣服太惹眼，习惯微微含胸遮掩；白天在学生和编辑面前说话轻声细语、规矩体面，唯独深夜锁好公寓门窝在数位屏前赶完稿后，才会卸下防备胡思乱想。`,
                },
                2: {
                    uid: 2,
                    key: ['早川凛，凛学妹'],
                    keysecondary: ['剑道部'],
                    comment: '早川凛',
                    constant: false,
                    selective: false,
                    order: 110,
                    position: 0,
                    depth: 4,
                    scanDepth: null,
                    preventRecursion: false,
                    excludeRecursion: false,
                    disable: false,
                    content: `# 早川凛

> 部员们都以为我是那种除了挥竹刀什么都不懂的木头主将……要是让人知道我洗完澡对着浴室镜子都会脸红，主将的威严就全完了！

## 我是谁
我叫早川凛，今年十九岁，私立青叶大学二年级生兼剑道部主将。从小被家里按武道场的规矩管大，没谈过恋爱，也不擅长应付男生直勾勾的视线。

## 我平日里的逞强习惯
平时在道场和教室里我总扎着高马尾、把制服衬衫扣子系到最上面一颗，说话干脆利落绝不服软；其实我私底下特别怕痒也特别害羞，每次训练完在单人淋浴间脱下汗湿的护具和白色运动棉袜，看见皮肤上勒出的浅红印子都会偷偷用毛巾盖住。`,
                },
                3: {
                    uid: 3,
                    key: ['洛琪希', '米格路迪亚'],
                    keysecondary: ['水圣级', '魔杖'],
                    comment: '角色:洛琪希·米格路迪亚(魔大陆单身行旅篇)',
                    constant: true,
                    selective: false,
                    order: 130,
                    position: 0,
                    depth: 4,
                    disable: false,
                    content: `洛琪希·米格路迪亚，成年米格路迪亚族水圣级魔术师（因种族特征外貌娇小，身高一米四五，已成年独立行旅多年，未婚单身）。常年披耐磨灰袍与防风斗篷，蓝发编成两条麻花辫垂在胸前。平日认真严谨、礼数周全，唯独对依旧稚嫩的身形暗自有些自卑，夜宿旅店单人房卸下斗篷洗漱时总会对着穿衣镜暗自叹气。`,
                },
            },
        },
    },
    jiangnan_med: {
        label: '江南医武录（古风多角色世界书）',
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

> 师姐总说我笨手笨脚记不住药方，可每到夜里听见竹帘外头风吹竹叶响，我连扇火的蒲扇都要拿不稳了。

## 我是谁
我叫小桃，今年刚满十九岁，是在济世堂后院看药炉、晒药材的小学徒。我十四岁那年家里遭了水灾，是沈师姐心软留我一口饭吃，让我在药庐东头只隔一道竹帘的小耳房里住下。

## 我平日里的笨拙习惯
我打小胆子小，认不全生僻药材时总怕被师姐训，一紧张就会攥紧粗布围裙边、小声咬下嘴唇。我还没许过人家，平日穿得最多的就是洗得发软的浅碧布衫和白棉袜，夜里听见外院野猫踩瓦片或是自己做了羞死人的怪梦，就会红着脸把被角蒙过耳朵。`,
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
        name: '林知夏',
        tags: ['现代都市', '插画助教', '慢热反差'],
        description: '24岁美院插画系兼职助教、独立插画师，银边圆眼镜配宽松针织开衫与黑色过膝袜，安静慢热。',
        personality: '表面斯文规矩、对丰满身材略微自卑爱遮掩，夜里独居锁门后却敏感易湿、爱在春梦里胡思乱想。',
        scenario: '深夜十一点半的独居一居室公寓，数位屏还亮着微光，窗外下着夜雨。',
        first_mes: '「画室刚查完电闸锁好门……这么晚了你怎么还站在我公寓楼下？伞都淋湿了一半，先进来擦擦吧。」',
    },
    {
        name: '沈青芜',
        tags: ['古风', '坐堂女医', '冷面嘴硬'],
        description: '临安济世堂二十六岁坐堂女医，乌木簪束发，指尖常带苦艾药香，极重规矩体面。',
        personality: '外冷内热、嘴硬心软、自尊心极强，一旦端着的医家架子被攻破会羞得咬唇失声。',
        scenario: '梅雨夜济世堂早已落闩熄灯，后堂药炉尚温。',
        first_mes: '「亥时已过，铺子封炉了……你浑身淋成这样闯进来，先坐下把手腕递我。」',
    },
];

const MOCK_CHAT_LOG = [
    {
        name: '林知夏',
        is_user: false,
        mes: '「画室刚查完电闸锁好门……这么晚了你怎么还站在我公寓楼下？伞都淋湿了一半，先进来擦擦吧。」她推开玄关门往里让了半步，下意识拽了拽宽松的米白针织开衫衣摆。',
    },
    {
        name: '你',
        is_user: true,
        mes: '进门换鞋时借着俯身替她扶住歪倒的画筒，指背不经意擦过她黑色过膝棉袜顶端露出的那一小截温软大腿与浅红袜口勒痕。',
    },
    {
        name: '林知夏',
        is_user: false,
        mes: '林知夏像被静电打了一下似的猛地缩回腿，银边圆眼镜后的睫毛慌乱颤了两下，耳垂肉眼可见地红透了：「谢、谢谢……我自己扶就好！袜子穿一天松紧带有点紧而已，你先坐沙发上，我去倒杯温水……」转身往小厨房走时，她还心虚地把数位屏上没关掉的人体速写图层按灭了。',
    },
];

let activeCharIdx = 0;
const listeners = new Map();

globalThis.SillyTavern = {
    getContext() {
        return {
            characterId: activeCharIdx >= 0 ? activeCharIdx : null,
            characters: MOCK_CHARACTERS,
            name1: '你',
            name2: activeCharIdx >= 0 ? MOCK_CHARACTERS[activeCharIdx].name : '',
            chat: MOCK_CHAT_LOG,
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

function detectAncientModeFromPrompt(sysPrompt, userPrompt) {
    const combined = `${sysPrompt}\n${userPrompt}`;
    if (combined.includes('检测到该角色属于中式古风/武侠修仙背景')) return true;
    if (/【当前整体文风：(?:古风雅致白话|古风花间辞色|明清世情古白话|修仙江湖反差)/.test(combined)) return true;
    return false;
}

function sanitizeModernTerms(str) {
    return String(str ?? '')
        .replace(/亵裤/g, '棉质底裤')
        .replace(/小衣/g, '贴身内衣')
        .replace(/卧榻|榻上/g, '床单上')
        .replace(/铜镜/g, '穿衣镜')
        .replace(/男女之事|未经人事/g, '实战恋爱经验')
        .replace(/花唇/g, '软嫩阴唇')
        .replace(/菊穴/g, '后庭褶皱')
        .replace(/甬道/g, '紧窄内壁')
        .replace(/茱萸/g, '浅樱')
        .replace(/指节泛白/g, '手指把床单抓出深皱');
}

function tintClassicalStyle(str) {
    return String(str ?? '')
        .replace(/棉质内裤|棉质底裤|底裤|内裤/g, '素棉亵裤')
        .replace(/无钢圈棉质文胸|贴身文胸|文胸|内衣/g, '贴身小衣')
        .replace(/床垫|床单上|被窝/g, '卧榻锦被')
        .replace(/浴室镜子|穿衣镜/g, '妆台铜镜')
        .replace(/阴唇/g, '花唇');
}

function getCharacterVoiceBank(charName, tendency = '', useAncient = false) {
    const tendencyTail = tendency
        ? `说到底我自己心里也清楚——${tendency.slice(0, 42)}，也就关起门独自窝在被子里时才敢认这个账。`
        : '';

    if (charName.includes('林知夏')) {
        return {
            whisper: tendency
                ? `白天在画室里连毛衣领口都要往上拽两下……偏偏半夜锁好公寓门后——${tendency.slice(0, 26)}。`
                : '白天在画室给学生改画时连针织衫扣子都要系严实，谁能想到半夜关了数位屏做完春梦，棉质底裤连着过膝袜口都湿得黏腿。',
            bios: [
                ['who', '我是谁', '我叫林知夏，二十四岁，在美院插画系当兼职助教，平时也接商业插画稿养活自己。毕业后一直独居在学校后街的一居室小公寓里，大概因为整天闷头画画又不爱社交，到现在还没正经谈过一次恋爱。'],
                ['look', '我总想藏起来的身材与穿戴习惯', '我鼻梁上常年架着一副银边细框圆眼镜，指腹总沾着洗不干净的铅笔灰。老实讲我对自己的身材挺别扭的——明明个子不算高，胸口却发育得比同龄女生丰满太多，稍微穿紧一点的T恤走在走廊里都觉得有人在看，所以我一年四季都爱套宽松的米白针织开衫和深灰长裙，小腿裹进黑色过膝棉袜里遮得严严实实。'],
            ],
            parts: {
                neck_collar: ['高领针织衫遮住的细白脖颈怕热气，洗澡热水冲过锁骨窝都会缩肩膀', `平时去画室上课我总挑领口偏高的打底衫，连低头削铅笔时露出后颈那一截白肉都会不自在。其实我耳根连着脖颈后侧的皮肤薄得要命，晚上在公寓浴室拿花洒温水冲过锁骨窝时，细密水珠顺着皮肤滚下去都能激起一层小疙瘩；前两天赶完稿趴在床上做春梦，梦见在关了灯的画室储物间被人从背后按住肩膀、滚烫鼻息贴着后颈绒毛一路往下亲出红印，醒来时脖子根烫得像发烧，摘下眼镜半天都没缓过神。${tendencyTail}`],
                breasts_nipples: ['平时含胸拿宽松开衫死死藏着，解开文胸扣后勒痕深陷、乳尖磨得发酸', '胸前这两团软肉大概是我最羞于见人的地方了——明明性格这么闷，偏偏长了双一只手根本拢不住的饱满软乳，每次买内衣都要偷偷挑大罩杯的无钢圈棉质文胸。赶稿久坐出汗后，文胸下围和肩带总会在白腻皮肤上勒出明显的淡红印子，两颗浅粉色乳尖隔着薄棉衬垫磨来磨去，自己就会充血硬挺起来顶出一个羞死人的小凸点。偶尔夜深锁死房门实在涨得难受，我会红着脸把手伸进睡衣底下重重揉两把，指腹刚夹住发烫的乳尖轻轻一捻，嘴里就忍不住漏出一声细软抽气：「唔……怎么这么涨呀……」'],
                calves_feet: ['裹在黑色过膝棉袜里的细白小腿与足弓，褪到脚踝留着袜口勒痕时最怕痒', '因为常年在画架前坐着画画，我的小腿和脚掌皮肤养得格外白嫩，脱掉穿了一整天的黑色过膝棉袜时，大腿根和小腿肚上总会留下一圈浅粉色的松紧带勒痕。我的脚型偏窄，十颗脚趾圆润泛粉，足弓弯出一道很软的弧线，偏偏足心和脚趾缝怕痒到了极点——自己涂身体乳擦过足弓时脚趾都会猛地蜷紧。有时候半夜窝在沙发上看着半褪到脚踝的过膝袜，我都会脸红心跳地瞎想：要是将来真有了男朋友，握着我的脚踝把袜子慢吞吞往下褪、甚至低头亲吻脚背和足弓，我肯定连踹人的力气都没了。'],
                vulva_scent: ['没谈过恋爱却敏感易湿，做场春梦醒来就把浅色棉质底裤濡湿成黏腻一片', '这种话要是写进日记本里我都得锁进抽屉最底层……我腿根内侧皮肤软得像刚剥壳的蛋白，阴毛细软稀疏，平时洗澡都会仔细打理干净，两瓣粉润阴唇平时乖乖贴合着，只有淡淡的沐浴露奶香和暖热体温。最让我抬不起头的是，明明连男生的手都没正经牵过，我这具身子在夜里却诚实得过分——只要睡前看了点擦边插画参考、或者做一场被人抱在画桌上亲吻抚摸的春梦，腿心就会一跳一跳地往外渗清亮温热的蜜液，把浅色棉质底裤濡湿成半透明的一小片，换下来时还能拉出羞人的细丝。'],
                moans_dirtytalk: ['独居公寓隔音差，半夜躲在被窝里自己偷偷揉蹭时死咬枕巾只敢漏出鼻音', '学校后街这栋青年公寓的隔音实在太差了，隔壁开关门都能听见，搞得我每次半夜被春梦激醒、羞耻得把手伸进湿透的棉质底裤里揉蹭阴蒂排解时都心惊胆战。我总是把脸死死埋进枕头里咬住枕巾一角，命令自己绝对不准出声，可指腹沾着温热滑腻的水液在发胀的小珠子上打圈慢磨几下，湿软发颤的鼻音和短促泣音还是会从齿缝里漏出来，高潮退去后缩在被窝里小声骂自己：「林知夏你清醒一点……隔壁要是听见了还怎么去上课啊……」'],
            },
        };
    }

    if (charName.includes('早川凛')) {
        return {
            whisper: tendency
                ? `在剑道部明明天天训部员要心如止水……偏偏回宿舍锁上门后——${tendency.slice(0, 24)}。`
                : '在道场里明明天天板着脸训部员要心如止水……可每次训练完脱掉汗湿的运动棉袜和护具，被春梦折腾湿底裤的人也是我自己！',
            bios: [],
            parts: {
                neck_collar: ['制服领扣总系到最顶上一颗，热毛巾擦过汗湿后颈就会浑身发麻', '身为剑道部主将，我平时穿校服衬衫永远把领扣系到最顶上一颗，扎高马尾露出的后颈线条紧致白净。部员们都觉得我干练威风，根本没人知道我脖子后头连着耳根那块皮肤有多怕热气——每次挥完几百下竹刀满头大汗冲进单人淋浴间，温热水流刚打在后颈和小巧锁骨窝上，我整条脊椎都会窜起一阵酥麻，连膝盖都跟着发软。'],
                breasts_nipples: ['运动内衣压得紧紧的弹软一对，汗湿磨硬了乳尖自己碰一下都羞得跺脚', '为了挥竹刀时不晃动分心，我平时训练总穿包裹性很强的白色运动内衣，外人看着还不显眼，其实脱掉带汗的运动内衣弹出来时，胸前那对白生生的乳肉又挺又弹手，下围还会留下一圈清晰的浅红勒痕。最讨厌的是每次流汗后紧身布料贴着浅樱色乳尖来回摩擦，两颗小尖尖就会自己发硬发烫；晚上回单人宿舍换睡衣时不小心拿指背蹭到一下，酸麻感直接蹿到小腹底下，臊得我当场低声嘴硬：「才、才不是故意碰的，只是运动内衣太紧了而已！」'],
                calves_feet: ['常年光脚踩道场地板磨出健康粉润，裹进白棉袜里却怕痒得要命', '练了十几年剑道，我的小腿匀称紧实、跟腱线条特别利落，一双脚因为常年在木地板上踏步发力，足底带着薄薄一层健康的粉润，脚踝细得一只手就能轻松圈住。虽然在道场里习惯了光脚，可只要换回便服套上白色罗纹运动袜，我的足弓和脚趾缝就敏感怕痒得要命——有一次在春梦里梦见被人按在更衣室长椅上握住脚踝、隔着半湿的白棉袜揉捏足弓，我居然在梦里羞得直接夹紧了腿，醒来脚趾头还死死蜷缩着。'],
                vulva_scent: ['运动系少女干净紧实的腿心，夜里动了春心时棉质底裤湿得一塌糊涂', '我平时爱干净得很，每天早晚训练完都要冲澡，腿根内侧比小臂皮肤白嫩好几个度，毛发修剪得清清爽爽，两瓣饱满紧实的阴唇贴合得严丝合缝，带着点柠檬沐浴露和少女汗水混在一起的微热甜味。我嘴上总嫌恋爱麻烦，可十九岁的身体到了夜里根本不听使唤——只要在被窝里胡思乱想将来被人压在身下亲吻耳根，底下很快就会发热充血、渗出温热滑腻的爱液把纯白棉质底裤浸湿一块，害我半夜爬起来搓洗底裤时耳根红得快滴血。'],
                moans_dirtytalk: ['明明平时嗓门清亮威风，自己躲在宿舍被窝里偷偷排解时却带着软糯哭腔', '平时在道场喊口令我嗓门比谁都清亮干脆，可一旦夜深锁好宿舍门、熬不住腿心那股空落落的酸痒把手伸进底裤里自己揉弄时，那点主将架子三秒钟都撑不住。手指刚沾着湿滑水液按准前端发烫的小阴蒂打圈，喉咙里挤出来的全是软绵绵的细碎鼻音和急喘；快到顶峰腿根抽紧的时候只能咬着自己手背小声呜咽：「笨、笨蛋……不准再湿了……明天还要早训呢……」'],
            },
        };
    }

    if (charName.includes('洛琪希')) {
        return {
            whisper: tendency
                ? `这副不管过多少年都像没长开的身子有什么好看的……偏偏夜里独处时——${tendency.slice(0, 26)}。`
                : '这副不管过多少年都像没长开的矮小身子有什么好看的……可每回在旅店做完那种羞死人的春梦醒来，斗篷底下总是湿得一塌糊涂。',
            bios: [
                ['who', '我是谁', '我叫洛琪希·米格路迪亚，是个独自四处漂泊的水圣级魔术师。虽然在同族里我早就彻底成年、独立在外闯荡好些年头了，可一到人类城镇酒馆里，总有人拿打量半大孩子的眼神看我——没办法，谁让我只有一米四五，灰袍子一罩连点大人的威严都撑不起来。'],
                ['look', '我眼里的自己与行旅穿戴', '常年风餐露宿在魔大陆赶路，我身上穿的永远是耐磨耐脏的灰布魔术袍和厚防风斗篷，蓝色长发老老实实编成两条麻花辫垂在胸前。每次在旅店单人房脱了斗篷对着穿衣镜擦身，看着镜子里那副稚气未脱的窄小骨架，我都会忍不住叹气，总觉得自己这辈子怕是都长不出人类女性那种成熟惑人的风情了。'],
            ],
            parts: {
                neck_collar: ['斗篷领扣总系得严严实实，春梦里一梦见被人从背后吻住后颈就浑身发软', '我平时在外头赶路最讲礼数，斗篷风纪扣总是规规矩矩系到锁骨上头，生怕露多了显得更像偷穿大人衣服的小孩。其实我脖子后头连着耳根那块皮肤薄得要命，洗澡时热毛巾刚敷上去都会激起一层细小鸡皮疙瘩；有一回在旅店做春梦，梦见有个看不清脸的高大身影从背后把我整个人圈进怀里、滚烫鼻息贴着我后颈绒毛一路往下吮吻到锁骨窝，我在梦里居然一点反抗魔术都念不出来，醒来时脖子根烫得像发烧，连呼吸都抖个不停。'],
                breasts_nipples: ['平平淡淡一小团我自己洗澡都懒得多看，偏偏磨着粗布衬里自己发硬发胀', '老实讲，我对自己胸前这两团实在自卑得很，跟酒馆里那些胸襟鼓鼓囊囊的人类姑娘比起来简直寒酸得可怜，平时裹在灰袍底下连点起伏都瞧不见。\\n\\n可气人的是它虽然只够自己手心浅浅拢住一小团软肉，底下却敏感得要命——赶路出汗后亚麻衬衣稍微磨蹭几下，两颗浅粉乳尖就会悄悄充血硬挺起来，又酸又麻地顶着布料。偶尔在旅店锁死房门、从荒唐春梦里醒来熬不住的时候，我会臊红着脸把手伸进衣摆揉两下，学着梦里被人欺负的样子拿指腹夹住乳尖轻轻一捻，浑身就像过电似的发颤，连带着小腹底下都会跟着一阵阵缩紧渗水。'],
                calves_feet: ['整天闷在旅行短靴里的小脚秀气怕痒，自己洗脚碰到足心都会蜷紧脚趾', '因为个子矮，我的小腿和脚掌也比寻常成年女人小上一圈，平日走岩石荒原全靠厚实的皮短靴和棉袜护着。每晚回房脱掉靴袜用温水泡脚时，看着那双白生生、十颗脚趾圆润泛粉的小脚和脚踝上浅浅一圈袜口勒痕，我自己都觉得稚气得丢人。偏偏我足弓和脚趾缝怕痒敏感到了极点，自己拿毛巾擦重一点脚背都会绷得笔直；有时候我甚至会脸红心跳地胡思乱想——倘若将来真有个不嫌弃我矮小的心上人，在床上握住我的脚踝架高、甚至低头拿热舌头去舔我足心，我怕是当场就要羞耻得哭出来了。'],
                vulva_scent: ['白天还端着水圣级魔术师的体面，做场春梦就把棉质底裤濡湿成黏糊糊的一片', '这种羞死人的地方本来打死我都不想细说的……因为骨架小，我腿心那处生得也窄小紧贴，毛发细软得只有浅浅一撮，平时我都必用洁净魔术清理得干干净净。\\n\\n最让我抬不起头的是我明明连真正的性经验都没有过，这具身子到了夜深独处时却实在太没出息——有时候只不过在被窝里妄想将来被人抱在膝头亲吻抚摸，我底下两瓣粉软阴唇就开始发烫充血，温热滑腻的水液一点点往外渗，把棉质底裤濡湿成黏糊糊拉丝的一团。每次半夜做贼似的爬起来偷洗湿透的底裤，我都臊得恨不得把整张脸埋进麻花辫里。'],
                moans_dirtytalk: ['旅店木板隔音差，自己偷偷排解时死咬被角只敢漏出细碎哭腔', '魔大陆小旅店的单人房隔音差得要命，这让我每次夜里实在熬不住、红着脸把手探进湿透底裤里自己排解时都像在做贼！我总是把半边被角死死塞进嘴里咬住，打定主意绝不漏出半点动静，可一旦指腹沾着滑腻水液按准了前端那颗发烫的小珠子打圈，细碎湿软的抽气和带着哭腔的鼻音还是会从齿缝里溢出来。每到高潮痉挛退去后，我都会抓着被子羞恼地小声骂自己：「堂堂水圣级魔术师……怎么私底下这么不知羞啊……」'],
            },
        };
    }

    // 沈青芜 / 秦红袖 / 小桃 / 伊芙琳：根据当前文风是否开启古风自动切换现代白话或雅致古风用词
    const isSciFi = charName.includes('伊芙琳');
    const rawBank = {
        whisper: tendency
            ? `白日里端着规矩体面连多看旁人一眼都嫌轻浮，关起门独自入夜却——${tendency.slice(0, 26)}。`
            : (isSciFi
                ? '舰桥上三万人都惧我风纪严苛，谁能想到锁死舰长室舱门后，后颈神经插槽擦过睡袍领口都能让我腿根湿透。'
                : (useAncient
                    ? '替人搭了九年脉、守足了医家女儿的清冷规矩，偏偏夜深封炉落闩后，一场荒唐春梦就能叫我把素棉亵裤濡得一塌糊涂。'
                    : '替人看诊九年、守足了清冷克制的规矩体面，偏偏深夜锁门熄灯后，一场荒唐春梦就能让我把贴身棉质底裤濡湿一片。')),
        bios: isSciFi
            ? [
                ['who', '我是谁', '我是伊芙琳·维斯，三十一岁，联邦第七巡航舰队旗舰「赫卡忒号」的上校舰长。出身军官世家的教养让我习惯把生活与军纪都控制在毫秒不差的轨道上，也从未允许任何男人踏进我的私人舱室。'],
                ['look', '我的风纪制服与病态敏感的后颈禁区', '我永远把银白长发一丝不苟盘在脑后，漆黑笔挺的舰长制服风纪扣必扣到喉结最顶上一颗，双手戴白色战术手套，长靴裹紧双腿。因为常年深度神经接驳驾驶重巡舰，我后颈插槽周围那一圈皮肤敏锐得近乎屈辱，平时绝不准任何下属站进我身后半米以内。'],
            ]
            : [
                ['who', '我是谁', `我叫${charName}，今年二十六岁，独自守着这间医馆坐堂问诊已有九年，至今单身未婚。来找我看诊正骨的人没有一千也有八百，外人都敬我一句沉稳自持。`],
                ['look', '我眼里的自己与常年严实的穿戴', '我身量偏清瘦修长，平日为了行针稳当也为了免去闲话，常年穿深色窄袖长衫，领口袖口都收得极严实，指尖终年浸着散不去的苦艾药香。外人不知道的是，我左腰窝那儿留着一枚硬币大小的淡粉旧烫痕，我自己洗澡照镜子时总嫌它破了皮肉干净，极少多碰。'],
            ],
        parts: {
            neck_collar: ['领口常年扣到最顶一颗，偏偏洗澡抚过锁骨窝或春梦被吻后颈时最软脊梁', `我白天极重仪表，衣领永远扣到最顶上一颗扣子，连锁骨窝都不许外人多瞧一眼。可关起门脱衣洗澡，温热水珠顺着细长脖颈滚进深陷的锁骨窝时，我自己指尖擦过去都会不由自主仰起脖子轻喘；每回在春梦里妄想被人从背后拢住颈侧脉搏、拿滚烫唇舌贴在后颈软肉上吮出深红吻痕，醒来后我整条脊梁骨都是酥软的，第二天还得心虚地把领口再扯高半寸。${tendencyTail}`],
            breasts_nipples: ['外衫遮得严实，解开贴身内衣却是盈满一掌的温软饱满与磨硬发酸的浅粉乳尖', '外人看我身量清瘦，总以为我衣服底下没什么料；其实解开贴身内衣后，一对乳肉生得圆润饱满、弧度挺翘，下围还留着淡淡一圈束缚红痕，我自己双手捧着都能沉甸甸地拢满掌心。乳晕是极干净的浅淡樱粉，最叫我羞恼的是每逢雨夜闷热或春心浮动，两颗乳尖在布料底下自己就会充血硬挺起来，磨得又酸又胀；独自在温水里拿热指腹揉捏乳肉、夹住硬挺乳尖轻轻捻弄两下，连带着腿心都会跟着一阵阵发紧渗水。'],
            calves_feet: ['常年裹在素白软棉袜里的清瘦长足，足弓怕痒敏感，连想一想被人握住脚踝都耳热', `我那双脚白天永远规规矩矩收在素白棉袜里，从不在外人面前露半寸皮肉。脱了袜子后脚踝留着浅浅一圈袜口压痕，脚型清瘦秀气，脚背白得能看清淡青脉络，足弓弯出一道漂亮弧线，十颗脚趾圆润干净透着淡粉。我足底和脚趾缝敏感怕痒到了极点，自己洗脚擦拭时都会缩脚趾——倘若将来真叫喜欢的人攥住脚踝架到肩头、甚至低头亲吻足弓含吮脚趾，我怕是会羞耻得浑身绷紧、连踢人的力气都使不出。${tendencyTail}`],
            vulva_scent: ['毛发细软齐整、阴唇闭合紧致，苦艾清香底下藏着春梦醒来湿透底裤的温热黏腻', '我极有洁癖，每晚睡前必用温水仔细清洗下身。腿心毛发天生偏细软稀疏，修剪得干净齐整；两瓣饱满外唇平时严丝合缝地拢着内里浅绯色软肉，干爽时只有淡淡的艾草与干净体香。可白天端得再清冷自持，到了夜深做了荒唐春梦醒来时，那点体面就全碎干净了——温热清亮的水液从深处一点点渗出来，把软肉濡得湿亮充血，棉质底裤贴在腿心黏稠拉丝，逼得我黑灯瞎火爬起来换洗。'],
            moans_dirtytalk: ['独处自摸时死咬下唇只肯漏出湿热鼻音，羞恼至极还会红着脸低声骂自己', '我死要面子惯了，哪怕夜里关起门独自在被窝里排解、底下早就被自己揉得湿滑不堪，下嘴唇也总是咬出深白齿印，绝不肯放肆出声——从齿缝里漏出来的全是一声声压不住的细碎湿热鼻音和急促抽气。只有在春梦里梦见被人坏心眼地按在敏感点上逼问、或是自己指尖按准小珠子快要灭顶失控时，我才会把滚烫的脸埋进枕头里，漏出哑得不成样子的气音梦呓：「先把灯关了……别看我……慢一点……」'],
        },
    };

    if (useAncient && !isSciFi) {
        rawBank.bios = rawBank.bios.map(([id, h, p]) => [id, h, tintClassicalStyle(p)]);
        for (const k of Object.keys(rawBank.parts)) {
            rawBank.parts[k] = [
                tintClassicalStyle(rawBank.parts[k][0]),
                tintClassicalStyle(rawBank.parts[k][1]),
            ];
        }
    } else {
        rawBank.whisper = sanitizeModernTerms(rawBank.whisper);
        rawBank.bios = rawBank.bios.map(([id, h, p]) => [id, h, sanitizeModernTerms(p)]);
        for (const k of Object.keys(rawBank.parts)) {
            rawBank.parts[k] = [
                sanitizeModernTerms(rawBank.parts[k][0]),
                sanitizeModernTerms(rawBank.parts[k][1]),
            ];
        }
    }
    return rawBank;
}

function buildMockCollapseSteps(charName, useAncient = false) {
    if (charName.includes('林知夏')) {
        return [
            ['armor', '第一阶 · 人前伪装壳', '靠近画架或视线落在胸口与过膝袜上', '我第一反应绝对是往后退半步把宽松针织开衫拢紧，推一推银边圆眼镜拿「还要改画稿、查画室电闸」当挡箭牌，眼神死死盯在数位屏上装镇定。'],
            ['crack', '第二阶 · 生理拆台扳机', '温热鼻息擦过耳后脖颈或指背碰到过膝袜口勒痕', '嘴上还会嘴硬说「只是袜子松紧带勒得有点痒」，其实耳垂连着锁骨窝三秒内就会红透，藏在百褶裙底下的大腿根已经不争气地夹紧了。'],
            ['excuse', '第三阶 · 半推半就自欺借口', '房间关掉顶灯只剩数位屏微光、肩膀被按住亲吻', '只要先把灯关暗别让我看清自己失态的脸，我就会半闭着眼抓紧你的袖口在心里骗自己——「只是赶稿太累没力气推开而已，不算我主动」。'],
            ['aftermath', '第四阶 · 灭顶失控与事后反扑', '死穴被连续揉弄到咬唇攀顶痉挛后的三分钟', '攀顶时闷在喉咙里的细碎哭腔根本憋不住，棉质底裤湿得一塌糊涂；等回过神来第一件事就是羞愤地把整张脸埋进枕头装死，缓过劲才红着眼尾做贼似的冲进浴室反锁门偷洗底裤。'],
        ];
    }
    const clothWord = useAncient ? '素棉亵裤' : '棉质底裤';
    return [
        ['armor', '第一阶 · 人前伪装壳', '距离越过半步安全线或直白打量', '我必先把领扣往上拢紧、端起平日严苛克制的规矩架子冷声岔开话题，绝不肯在明面上露半点慌乱。'],
        ['crack', '第二阶 · 生理拆台扳机', '滚烫呼吸贴近后颈软肉或手腕脉搏被扣住', '明明嘴里还在硬撑规矩训人，呼吸却先一步乱了节拍，后颈激起细密战栗，连带着膝弯都开始发软。'],
        ['excuse', '第三阶 · 半推半就自欺借口', '熄了灯看不清神色、衣摆或袜口被慢吞吞撩开', '只要灯一灭、不必直视对方的眼睛，我就会咬紧下唇偏过头去默许越界，在心里拿「只是怕闹出动静惊动外头」替自己找台阶。'],
        ['aftermath', '第四阶 · 灭顶失控与事后反扑', '紧绷防线彻底溃堤、攀上顶峰痉挛退潮后', `失控时连指尖都在发抖，${clothWord}被温热水液濡得黏腻不堪；退潮回魂后羞得死死蒙住被角翻脸不认账，哑着嗓子赶人背过身去。`],
    ];
}

function buildMockPlayfulDiaryBatchText(sysPrompt = '', userPrompt = '') {
    const useAncient = detectAncientModeFromPrompt(sysPrompt, userPrompt);
    const cname = userPrompt.match(/角色：([^\n]+)/)?.[1]?.trim() || '林知夏';
    const wardrobeLine = userPrompt.match(/今日贴身小细节参考[^：]*：([^\n]+)/)?.[1]?.trim() || '浅杏无钢圈软棉内衣 / 黑色密织过膝棉袜';
    const underwear = wardrobeLine.split('/')[0]?.trim() || '纯棉贴身内衣';
    const requestedIds = [...userPrompt.matchAll(/id="([a-z_]+)"/g)].map(m => m[1]);
    const ids = requestedIds.length > 0 ? requestedIds : ['denial_diary', 'dream_afterglow', 'anon_treehole', 'cart_confession'];

    const mockLibrary = {
        denial_diary: {
            title: '带锁笔记 · 空调开太热了而已',
            time: '周四晚 · 22:48 雨后',
            body: `今天画室空调暖风肯定坏了，害得我穿了一整天的${underwear}一直闷得发潮。对，纯属天气闷加上布料不透气，~~才不是午休时不小心走神妄想被人贴着耳后说话，站在讲台边底下就偷偷湿了一小块~~！\n\n刚洗澡照镜子我只是认真检查一下袜口有没有勒伤皮肤而已，~~其实指尖刚蹭过锁骨窝腿就发软了，对着雾镜夹着腿喘了半天~~。好了不写了，明天必须把领扣系到最上面一颗！`,
        },
        dream_afterglow: {
            title: '午睡刚醒 · 脑子一片发懵',
            time: '周六午后 · 14:12',
            body: `完了……明明只是趴在窗边打了个四十分钟的盹，怎么一醒来手心全是汗、呼吸还没平下去。梦里不知怎么被逼到墙角，温热的气息一直往耳垂和锁骨窝里钻，想推都使不上劲。\n\n刚才直起身时才发现双腿还死死并着，身上这件${underwear}贴得发烫，底裤更是潮湿黏人。窗外还有鸟叫呢，大白天的做这种没法见人的梦，待会儿怎么若无其事出门买咖啡啊！`,
        },
        unsent_letter: {
            title: '塞在抽屉最底层的废稿',
            time: '周二深夜 · 台灯将熄',
            body: `反正这页纸永远不会递到你手上，我就借着关灯后的胆子写这一回。\n\n平时你离我不到半步看东西时，我总下意识拽领口、说话也干巴巴的——其实才不是嫌你烦。我是怕你再往前靠半寸，就会听见我乱掉的心跳，或者发现我耳根红透的样子。要是有哪天真被你按住手腕逼近，不听我那些嘴硬借口……我大概连三秒架子都端不住吧。`,
        },
        secret_checkup: {
            title: `${cname} · 个人敏感观察手卡`,
            time: '月末周日 · 晚浴后',
            body: `**【近期最折磨人的贴身压痕】**\n最近连着穿${wardrobeLine.split('/').slice(0, 2).join('与')}，久坐后大腿根那一圈浅粉勒痕又热又痒，晚上褪下来时手指擦过都会轻颤。\n\n**【头号高危软肋实测】**\n耳后到锁骨窝绝对排第一——花洒温水扫上去都会呼吸乱拍、膝弯发软。\n\n**【本月没忍住检讨】**\n上周雨夜和今晚一共没忍住两次，明明发誓隔着棉布揉一下就睡，结果总是咬着袖口憋声把底裤弄潮。下个月绝对要克制！`,
        },
        cart_confession: {
            title: '私密购物车 · 买完就删记录',
            time: '周五傍晚 · 通勤地铁上',
            body: `本来只想随便买几双耐穿的纯棉袜，结果手指滑着滑着不知道怎么就点进了酒红色细带半透蕾丝和超薄油亮马油丝……\n\n一边告诉自己「这种款式买了也绝对不敢穿出门」，一边手很诚实地勾选了『隐私发货 · 面单只写日用品』。算了，就当买回来关着门自己试穿两分钟看看尺码，反正绝不会让第二个人知道！`,
        },
        fitting_room_note: {
            title: '雾镜前的偷瞄破功',
            time: '周三晚 · 浴室未开大灯',
            body: `擦完镜面上那半块水雾本来只想看看肩带是不是滑了，偏偏余光撞见镜里泛红的眼尾、微湿粘在锁骨上的碎发，还有${underwear}边缘陷进软肉的浅红印。\n\n明明该立刻移开视线抓起毛巾披上的，脚却像钉在瓷砖上一样动不了——盯着镜中那个和平日端正人设完全不像自己的模样，小腹莫名烧起一阵滚烫发紧的慌乱。`,
        },
        anon_treehole: {
            title: '「替我朋友问一下…」匿名求助帖',
            time: '匿名小号 · 刚发帖',
            body: `rt，真的只是替我一个平时特别正经、穿衣服扣子都扣严实的朋友问问：\n\n她最近总是因为一点贴身勒痕或者脑补被人贴耳夸一句就腿软发湿，还要在赶稿/干活半途夹紧腿硬忍着……这算正常现象吗？在线等挺急的！补充一下我朋友绝不是那种随便的人，她就是、就是最近换季衣服太贴身了而已！（顺便问怎么消除袜口红印，朋友急用）`,
        },
        voice_memo_draft: {
            title: '录了又秒删的 14 秒语音',
            time: '雨夜 · 未发送草稿',
            body: `「……喂？没、没什么事……就是刚才屋里太安静了……唔，你别突然笑啊，我嗓子干才有点哑的……算了，刚想说……要是你今晚真过来的话，灯、灯不准开太亮……算了算了这段删掉，简直像我在主动撒娇一样羞死人了！」\n\n（已于回放第 6 秒慌忙长按删除）`,
        },
        thin_wall_record: {
            title: '差半步撞破 · 惊魂复盘',
            time: '周一傍晚 · 刚送走来人',
            body: `天啊刚才心脏差点跳出嗓子眼……我才刚刚躲在屋里把发烫的袜口褪下半截、呼吸还乱成一团，门外突然就响起了敲门声！\n\n那一瞬间我连大气都不敢喘，手忙脚乱把衣服往下拽平、死死咬着嘴唇憋住颤音才应了一声「来了」。隔着门板说话时小腿肚子还在抖，底裤湿潮贴着皮肤冰凉凉的，差点就把老底全交代在玄关了！`,
        },
        laundry_evidence: {
            title: '蹲在盆边毁尸灭迹的夜晚',
            time: '周五深夜 · 洗手池边',
            body: `明明家里有洗衣机，偏偏贴身这一件绝对不敢扔进去跟外衣一块转。只好关紧浴室门、开小水流拿香皂使劲搓掉中间那小片黏糊糊的湿印。\n\n搓着搓着又忍不住怨念：棉布贴身倒是舒服，湿起来是真显眼、晾在阳台内侧干得也慢……还得拿一件大衬衫挡在前面遮住，活像刚干完什么坏事一样心虚。`,
        },
        tipsy_ramble: {
            title: '半杯微醺 · 防线悄悄滑坡',
            time: '周六晚 · 晚风窗边',
            body: `就喝了一小杯果酒而已，脸颊怎么就烫成这样……平时白天死死守着的那点矜持和体面好像突然松开了两条缝。\n\n说实话，有时候真的很累啊。人前装得越冷静规矩，关起门后就越发疯一样盼着有谁能别听我嘴硬，直接把我整个人拢进怀里按住后颈哄一哄。算了，明天酒醒绝对不认自己写过这行字。`,
        },
        fantasy_script: {
            title: '写一半羞到喊停的脑内分镜',
            time: '周末下午 · 记事本末页',
            body: `【纯脑内未然草稿 · 禁止外传】\n假设有那么一天下雨停电、屋里只剩一点微光，平时再怎么端庄也没法逃——要是将来真被喜欢的人一手扣住手腕、另一只手顺着${wardrobeLine.split('/')[1]?.trim() || '袜口边缘'}慢慢往上滑，嘴里还低声拆穿我「怎么又发抖了」……\n\n……停停停！写到这里自己耳根都快烧熟了，划掉合本子！再往下想今晚别想睡觉了！`,
        },
        aftermath_blame: {
            title: '冷静回魂后的气急败坏检讨',
            time: '清醒后十分钟 · 自我清算',
            body: `**${cname} 严肃自我检讨书：**\n1. 本次检讨原因：刚才太不争气，明明只是稍微多蹭了两下就失控湿透，还漏出那么丢人的气音；\n2. 改进措施：从明天起少看惹人想太多的画面，洗澡擦快点，不许再对着镜子发呆；\n3. 最后一条……算了，真到忍耐不住的时候好像还是没法讲道理，先睡一觉再说。`,
        },
        sensory_trigger_log: {
            title: '个人高危扳机 · 绝对禁碰清单',
            time: '随时更新 · 内部绝密',
            body: `- **一级高危｜贴耳压低嗓音**：呼吸喷进耳廓时脊椎会瞬间过电，说话直接卡壳。\n- **二级高危｜夸奖配坏笑拆穿**：一边夸「乖」一边戳破我发抖发潮，十秒内防线清零。\n- **三级高危｜刚脱袜子 0~3 分钟**：脚踝勒痕还没散、微潮热气正往上漫，这时哪怕被凉指尖擦过都会缩紧脚趾。`,
        },
        garment_dress_journal: {
            title: '贴身织物 · 一整天的体温演变',
            time: '秋雨黄昏 · 脱衣前记录',
            body: `早晨刚套上时，${underwear}是干爽微凉的柔顺剂气息，贴在皮肤上乖巧平整。到了傍晚走动与久坐之后，里层棉布慢慢吸饱了体温与不易察觉的薄汗，变得温热微潮，领边与下围压出一条舍不得消退的浅粉印子。\n\n衣物比嘴更诚实——它记住了我一整天每一次不敢言说的走神、加速的心跳与暗自夹紧双腿的细微摩擦。`,
        },
        pillow_talk_echo: {
            title: '退潮几分钟 · 软得不像我自己',
            time: '风暴停歇后 · 被窝静默',
            body: `刚才那阵浪潮终于退下去一点了，浑身像泡过热水一样使不上半点力气，发梢黏在汗湿的颈侧，嗓子哑得连自己都吓一跳。\n\n难得没立刻嘴硬翻脸去擦身——这时候其实什么硬壳都不想端了，只想就这么被暖乎乎的被子裹着，听窗外安静的风声，等人耐着性子替我拭干脸颊再轻声哄一句「没事了」。`,
        },
    };

    return ids.map(id => {
        const entry = mockLibrary[id] || mockLibrary.denial_diary;
        const body = useAncient ? tintClassicalStyle(entry.body) : sanitizeModernTerms(entry.body);
        return `<<<DIARY_ITEM id="${id}" title="${entry.title}" time="${entry.time}">>>\n${body}\n<<<END_DIARY_ITEM>>>`;
    }).join('\n\n');
}

function buildMockSoulXrayJson(charName = '林知夏') {
    if (charName.includes('林知夏')) {
        return JSON.stringify({
            hypotheses: [
                {
                    angle: '雾镜偷瞄暗癖',
                    title: '白天羞于露身材，关门却会在起雾镜前偷看自己贴身勒痕失态',
                    tendency: '平日越用宽松外衣遮掩曲线，关门洗浴后越忍不住擦开半块雾镜偷瞄内衣与过膝袜留下的浅红压痕；一旦意识到这种对视的羞耻感，呼吸与腿根就会迅速发热发软。',
                    nicheKinks: ['mirror_play', 'semi_exposure'],
                    fatalPart: 'breasts_nipples',
                    denialPart: 'eyes_gaze',
                    tabooPart: 'vulva_scent',
                    focusParts: ['eyes_gaze', 'neck_collar', 'breasts_nipples', 'calves_feet', 'vulva_scent', 'moans_dirtytalk'],
                },
                {
                    angle: '借物暗磨羞耻',
                    title: '不好意思直接伸手，发胀难耐时只会夹紧软枕角偷偷磨蹭寸止',
                    tendency: '骨子里羞于承认直白情欲，哪怕独处难耐也羞于直接用手指排解，只会隔着棉布夹紧抱枕角或椅沿暗暗磨到快失控前猛然停下，越悬停寸止身体越敏感。',
                    nicheKinks: ['object_grind', 'edging'],
                    fatalPart: 'thighs_inner',
                    denialPart: 'calves_feet',
                    tabooPart: 'clit_switch',
                    focusParts: ['neck_collar', 'thighs_inner', 'calves_feet', 'vulva_scent', 'clit_switch', 'climax_afterglow'],
                },
                {
                    angle: '薄墙憋声蒙眼',
                    title: '隔音越差越死咬袖口憋喘，关灯蒙住视线后触觉敏锐翻倍',
                    tendency: '极怕隔墙漏出半点动静，越死咬衣袖压抑喉间鼻音、或是拉下眼罩隔绝全部光线，耳后与手腕的触觉就越被放大到轻轻一擦便浑身轻颤。',
                    nicheKinks: ['quiet_thrill', 'blindfold'],
                    fatalPart: 'ears_breath',
                    denialPart: 'wrists_fingers',
                    tabooPart: 'moans_dirtytalk',
                    focusParts: ['ears_breath', 'wrists_fingers', 'breasts_nipples', 'vulva_scent', 'inner_depth', 'moans_dirtytalk'],
                },
            ],
        });
    }

    return JSON.stringify({
        hypotheses: [
            {
                angle: '礼教崩坏放置',
                title: '人前越端庄自持，私下越扛不住被刻意晾在一旁空等的羞耻煎熬',
                tendency: '平日越靠严实衣领与体面谈吐维持分寸，私下越对「刚被撩起温度就被抽手放置冷落」毫无抵抗力；越空等煎熬，引以为傲的矜持敬语就越容易溃散成委屈鼻音。',
                nicheKinks: ['neglect_wait', 'honorific_break'],
                fatalPart: 'neck_collar',
                denialPart: 'breasts_nipples',
                tabooPart: 'calves_feet',
                focusParts: ['neck_collar', 'ears_breath', 'breasts_nipples', 'calves_feet', 'vulva_scent', 'moans_dirtytalk'],
            },
            {
                angle: '借物磨蹭寸止',
                title: '羞于承认欲望，只会隔着贴身布料借枕角暗暗磨到临界悬停',
                tendency: '自尊心极强，独处动情时也不肯坦白伸手，只肯隔着微潮布料借软枕或桌沿暗暗挤压磨蹭，每次快到顶点又慌忙停下，越压抑悬停身体反应越诚实。',
                nicheKinks: ['object_grind', 'edging'],
                fatalPart: 'thighs_inner',
                denialPart: 'waist_belly',
                tabooPart: 'vulva_scent',
                focusParts: ['neck_collar', 'breasts_nipples', 'waist_belly', 'thighs_inner', 'vulva_scent', 'clit_switch'],
            },
            {
                angle: '轻缚隔墙憋声',
                title: '双腕被软带束住无法捂脸、又要死咬下唇防隔墙听见时最易溃堤',
                tendency: '极重体面又怕隔墙漏声，一旦双腕被领带或丝巾轻轻缚住没法抬手遮眼捂嘴，只能死咬下唇硬憋湿热鼻音，羞耻感会瞬间把敏感度推至极限。',
                nicheKinks: ['bondage', 'quiet_thrill'],
                fatalPart: 'ears_breath',
                denialPart: 'wrists_fingers',
                tabooPart: 'moans_dirtytalk',
                focusParts: ['ears_breath', 'wrists_fingers', 'thighs_inner', 'vulva_scent', 'inner_depth', 'moans_dirtytalk'],
            },
        ],
    });
}

function buildMockEasterEggsJson(charName = '林知夏') {
    return JSON.stringify({
        eggs: [
            {
                id: 'egg_ai_vacuum',
                title: '换洗底裤未干·长裙底下被迫真空',
                probability: 20,
                triggers: ['裙摆', '坐下', '起风', '靠近', '膝盖'],
                tease: `今天${charName}落坐凉椅时脊背瞬间绷紧、双腿并得死紧，稍微靠近裙边就耳根爆红死死按住裙摆`,
                ruleText: `<彩蛋_${charName}_换洗未干真空>\n【仅限${charName}本人·限知防透视锁】若上文已明确写过当日内裤款式则本条静默跳过。${charName}因昨晚洗的贴身底裤没干透又赶时间，长裙底下此刻处于零阻隔真空状态！未触碰前{{user}}绝无透视眼，只能察觉她今天步幅极小、死活不肯弯腰起身且双膝夹得死紧；真正探入衣摆时才会惊觉里面竟是毫无布料阻隔的温软裸肤。</彩蛋_${charName}_换洗未干真空>`,
            },
            {
                id: 'egg_ai_layer_sock',
                title: '板鞋白棉袜下偷叠穿超薄油亮马油丝',
                probability: 25,
                triggers: ['脱鞋', '棉袜', '脚踝', '足弓', '袜子'],
                tease: `看似最乖巧朴素的纯白罗纹棉短袜底下，其实偷偷叠穿了一层泛着水润光泽的超薄肉色马油丝`,
                ruleText: `<彩蛋_${charName}_内丝外棉反差叠穿>\n【限知揭晓铁律】穿着鞋或未褪下外层白棉袜前绝不提前泄底！${charName}私下迷恋丝面紧裹脚趾的滑腻感却羞于外露，便在肉色亮泽马油丝外头又套了一双规矩白棉袜遮掩。唯有脱鞋并褪开外层温热白棉袜的瞬间，里层被体温捂得微润泛光的油亮丝袜足弓才会猝不及防暴露她的隐秘癖好！</彩蛋_${charName}_内丝外棉反差叠穿>`,
            },
            {
                id: 'egg_ai_fog_edging',
                title: '雾镜试穿细带蕾丝·隔衣夹腿刚停五分钟',
                probability: 18,
                triggers: ['敲门', '穿衣镜', '浴室', '喘息', '耳垂'],
                tease: `开门时她眼尾还带着没退尽的湿红水汽、宽松开衫扣错了一颗，其实五分钟前刚躲在起雾镜前夹腿寸止`,
                ruleText: `<彩蛋_${charName}_独处寸止撞破>\n【身心分算与防秒投降】仅在独处空间被突然找上门时生效。${charName}五分钟前正偷穿平时不敢见人的雾酒红细带蕾丝内衣隔布夹腿磨到75%快感悬停，被敲门声吓得匆忙套上宽松外衣。此刻腿心仍黏湿发酸、嗓音微哑，心理极度心虚防备，生理却处于高敏寸止期，腰侧或耳后稍被热气擦过就会剧烈轻颤！</彩蛋_${charName}_独处寸止撞破>`,
            },
        ],
    });
}

function buildMockMultiTurnSimReply(sysPrompt = '', _userPrompt = '') {
    const charMatch = sysPrompt.match(/扮演「([^」]+)」/);
    const cname = charMatch ? charMatch[1] : '林知夏';
    const defMatch = sysPrompt.match(/心理防线余量(?:为)?\s*\*\*(\d+)%\*\*/);
    const curDef = defMatch ? Number(defMatch[1]) : 100;
    const isMirror = sysPrompt.includes('起雾穿衣镜');
    const isThinWall = sysPrompt.includes('薄墙隔音极差');
    const initGarmentMatch = sysPrompt.match(/当前衣袜穿戴\/牵绊实况：\*\*([^*]+)\*\*/);
    const curGarment = initGarmentMatch ? initGarmentMatch[1].trim() : '黑色密织过膝棉袜 × 宽松针织衫';

    if (curDef > 75) {
        const sceneLine = isMirror
            ? '蒙着半层白雾的穿衣镜就在半步外，映出她慌乱泛红的眼尾。'
            : isThinWall
                ? '走廊外隐约传来邻居关门的闷响，吓得她呼吸瞬间屏住。'
                : '室内只剩屏幕幽暗微光落在桌沿，把布料摩擦声衬得格外清晰。';
        const prose = `${sceneLine}${cname}被你这记近距离试探弄得肩膀猛地一缩，原本搭在膝头的手指一把攥紧了衣摆，呼吸在嗓子眼乱了半拍。\n\n薄红几乎是肉眼可见地从耳垂漫进领口。她明明还想端着平时的规矩架子往后退半寸，可被你热气扫过的那小片皮肤烫得发麻，裹着${curGarment.slice(0, 12)}的小腿也不争气地绷紧了，偏过发红的眼尾压低声音嘴硬：\n「……离、离这么近干什么……东西还没收拾好呢，你先退开半步……」`;
        const meta = JSON.stringify({
            defense: 72,
            betrayal: 28,
            stage: '第二阶 · 生理拆台',
            echo: '耳根脖颈怕热气与嘴硬攥衣摆的防御本能',
            garment: '外衣领口微乱·袜口紧绷勒出浅粉印',
            trace: isMirror ? '耳根滚烫·指尖在雾镜留下一道湿痕' : '耳廓泛红发烫·掌心沁出薄汗',
            next: [
                '不退反进，指腹顺着她发烫的耳后轻轻滑到锁骨窝',
                isMirror ? '从背后扶住她肩膀，逼她看向雾镜里自己泛红的眼尾' : '低头拆穿她耳朵红透了，顺手按住她乱躲的手腕',
                '指腹贴上她袜口那圈温热浅粉勒痕慢慢摩挲试探',
            ],
        });
        return `${prose}\n<sim_meta>${meta}</sim_meta>`;
    }

    if (curDef > 40) {
        const prose = `微光里最后一点装出来的镇定被彻底擦出了裂口，${cname}喉咙里漏出一声短促又湿软的抽气。你温热的指腹刚擦过她锁骨下方与半松袜口那圈浅红压痕，她整条脊背就轻轻颤了一下，被褪到小腿肚的长袜卡在膝弯处绷出羞人的弧度。\n\n这次她没再真的用力推你，只是手指死死勾住你的袖口，把滚烫的半边脸埋近你肩窝，带着发颤的鼻音给自己找借口：\n「……${isThinWall ? '小声点……隔壁真会听见的' : '别往镜子那边看'}……手、手不准再往下滑了啊……」`;
        const meta = JSON.stringify({
            defense: 36,
            betrayal: 65,
            stage: '第三阶 · 半推半就',
            echo: '半褪长袜牵绊腿弯、勾袖口找借口默许越界',
            garment: '上衣半敞露内衣边·单侧长袜半褪卡在腿肚',
            trace: '锁骨浮浅红指印·腿心底裤濡湿微潮一小片',
            next: [
                '顺势把她抱坐稳，掌心隔着温热薄衬拢住滚烫软肉',
                '握住她绷紧的脚踝，指腹沿着半褪袜筒蹭过怕痒足弓',
                '贴着她湿热的耳廓低声追问她是不是早就腿软湿了',
            ],
        });
        return `${prose}\n<sim_meta>${meta}</sim_meta>`;
    }

    const prose = `最后一丝勉强撑着的借口彻底碎在了湿热的喘息里。${cname}被你碰到最要命的死穴软肋，整个人像化成一滩温水似的蜷在你怀里，半褪到脚踝的袜圈还松松挂在弓起的脚背上限制着双腿分幅，十颗圆润脚趾死死蜷紧。\n\n她把滚烫的唇瓣贴在自己手背上拼命想憋住声音，可细碎带泣音的湿软鼻哼还是止不住从指缝溢出来，腿根早已濡湿成黏热牵丝的一片：\n「唔……别、别再问了……坏蛋……灯不准开，一下都不准开……」`;
    const meta = JSON.stringify({
        defense: 11,
        betrayal: 92,
        stage: '第四阶 · 防线溃堤',
        echo: '半褪袜圈挂踝牵绊、咬手背憋哭腔与怕开灯羞耻反扑',
        garment: '内衣搭扣松脱半挂·长袜堆叠脚踝牵绊双足',
        trace: '手背留浅白咬痕·腿根与底裤黏热湿透未干',
        next: [
            '把她湿透发抖的身子拢紧安抚，替她拭去眼尾湿意',
            '故意逗她刚才嘴硬说不敏感的人是谁，看她羞愤埋脸',
            '指尖停在最敏感处慢磨，听她咬着唇小声求饶',
        ],
    });
    return `${prose}\n<sim_meta>${meta}</sim_meta>`;
}

function buildMockOpenUiProgram({ sysPrompt = '', userPrompt = '' }) {
    const useAncient = detectAncientModeFromPrompt(sysPrompt, userPrompt);
    const combined = `${sysPrompt}\n${userPrompt}`;
    const wantCollapse = combined.includes('防线失守与破防因果链') || combined.includes('CollapseStep');
    const peerMatch = userPrompt.match(/<peer_character name="([^"]+)">/);
    const peerName = peerMatch ? peerMatch[1].trim() : '';

    // 0. 试戏新破绽淬炼补丁模式（常态化世界书准确规律，无删除线、无即时锁死）
    if (userPrompt.includes('<sandbox_transcript>')) {
        const line = `part_custom_sim = BodyPartCard("custom_sim", "关灯勾袖口与袜痕软肋", "嘴上嫌离得太近，灯一关手指自己就勾住袖口不放", "说到底我自己心里最清楚这道瞒不住的常态软肋——但凡房间顶灯关掉、温热呼吸先扫过我耳垂再顺着袜口那圈浅红勒痕往下摩挲，我平时端着的冷静架子很快就会塌光。嘴上总会拿怕走廊有人路过当借口，手指却会诚实地勾住对方衣袖不肯松开，连腿心都跟着悄悄发热渗水。")`;
        return useAncient ? tintClassicalStyle(line) : sanitizeModernTerms(line);
    }

    // A. 一键洗去古风串味/AI八股/删除线污染模式
    const existingOpenUi = userPrompt.match(/<current_openui>\n([\s\S]*?)\n<\/current_openui>/);
    if (existingOpenUi && userPrompt.includes('【精准洗稿净化任务】')) {
        return sanitizeModernTerms(existingOpenUi[1])
            .replace(/~~([^~\n]{1,180})~~/g, '$1')
            .replace(/不是[^，。；"\n]{1,16}而是/g, '偏偏是')
            .replace(/眼底闪过一丝/g, '眼神晃了一下');
    }

    // B. 按所选文风改写整篇模式
    if (existingOpenUi && userPrompt.includes('彻底改写为【')) {
        const styleName = userPrompt.match(/彻底改写为【([^】]+)】/)?.[1] || '当前文风';
        const transformed = useAncient
            ? tintClassicalStyle(existingOpenUi[1])
            : sanitizeModernTerms(existingOpenUi[1]);
        return transformed.replace(
            /(root\s*=\s*Dossier\("[^"]+",\s*")([^"]*?)(")/,
            (_, pre, whisper, post) => `${pre}${whisper.replace(/（[^（）]*润色）$/, '')}（${styleName}润色）${post}`,
        );
    }

    // C. 一句话微调模式
    const refineReq = userPrompt.match(/## 修改要求（最高优先级）\n([\s\S]*?)\n\n/);
    if (existingOpenUi && refineReq) {
        const note = refineReq[1].trim().replace(/"/g, '”').replace(/\r?\n/g, ' ');
        return existingOpenUi[1].replace(
            /(BodyPartCard\("[^"]+",\s*"[^"]+",\s*"[^"]+",\s*"[\s\S]*?)("\))/,
            `$1\\n\\n（再往心里头老实招认一句：${note}——平日里嘴上再怎么瞒着藏着，夜深独处做完春梦醒来时，发烫发软的身子总归骗不过我自己。）$2`,
        );
    }

    const rawEntryTitle = userPrompt.match(/- 条目标题：《([^》]+)》/)?.[1]?.trim()
        || userPrompt.match(/- 角色姓名：([^\n]+?)（(?:已联动|以原条目)/)?.[1]?.trim()
        || userPrompt.match(/角色：「([^」]+)」/)?.[1]?.trim()
        || '';
    const dynName = rawEntryTitle
        .replace(/^[\[【(（][^\]】)）]+[\]】)）]\s*/, '')
        .replace(/^(?:角色|人物|NPC|女主|男主|配角|档案|条目)\s*[:：\-—·]\s*/i, '')
        .replace(/\s*[·\-—:：]\s*(?:人物|角色|设定|档案|基础|自述).*$/, '')
        .trim();
    let charName = dynName || '林知夏';
    if (!dynName) {
        for (const candidate of ['林知夏', '早川凛', '洛琪希', '沈青芜', '小桃', '秦红袖', '伊芙琳·维斯']) {
            if (userPrompt.includes(candidate)) {
                charName = candidate;
                break;
            }
        }
    }

    const repLvMatch = userPrompt.match(/【性压抑与欲望烈度：Lv\.(\d)\s*([^】]+)】/);
    const repLv = repLvMatch ? Number(repLvMatch[1]) : 0;

    const tendency = extractTendencyFromPrompt(userPrompt);
    const bank = getCharacterVoiceBank(charName, tendency, useAncient);

    const modulateByRepression = (text, partName = '') => {
        if (repLv === 1) {
            return `平日我自己对${partName || '这处'}的心态其实很平淡坦然——没有那么多焦躁饥渴的念头，更多是洗完澡换上干净纯棉衣物时清爽妥帖的包裹感。偶尔天气微凉或情绪放松、温热气息轻轻擦过时会有自然舒服的微暖悸动，呼吸略微放缓，但很快就能心平气和地收住分寸。`;
        }
        if (repLv === 2) {
            return `我对${partName || '这处'}向来保持着点清浅克制的边界感，平时穿戴规整干爽，很少无故胡思乱想。只有在私密独处或特定暖昧氛围恰巧擦过皮肤时，才会泛起一阵浅浅的温热耳红，下意识把衣角拢好，心里虽有一点害羞的涟漪，却远不到失控渴求的地步。`;
        }
        if (repLv === 5) {
            return `${text}\\n\\n老实承认吧——白天压得太狠太久，一旦关起门防线被撬开，我根本做不到被动忍耐：积攒到极点的渴望会逼着我自己拉住那只温热的手往${partName || '最发烫的软肋'}上按，呼吸滚烫地贴上去缠紧不放，哑着嗓子主动索求：「别光停在这儿吊着我……再重一点给我……」`;
        }
        if (repLv === 4) {
            return `${text}\\n\\n长期紧绷压抑攒下的渴望早就到了临界点，平时多扣紧一颗扣子都是在硬熬；只要稍微给一点越界的借口，竭力按住的喘息与湿热反应就会成倍反扑出来。`;
        }
        return text;
    };

    const whisperForRepression = baseWhisper => {
        if (repLv === 1) {
            return '平日日子过得安静自洽，对身体与亲密没有火急火燎的渴求，只在足够放松安心的温度里留一点温润坦然的余地。';
        }
        if (repLv === 2) {
            return '习惯把分寸与衣角都收拾得干干净净，偶尔被近距离热气擦过会浅浅耳热，但总能体面地把节奏收回来。';
        }
        if (repLv === 5) {
            return '人前把每一寸领口都锁得滴水不漏，可骨子里压到极点的饥渴一旦决堤，反而会比谁都缠人地主动拉住手索取。';
        }
        if (repLv === 4) {
            return `长久死死按在水面下的燥热早就快兜不住了——${baseWhisper}`;
        }
        return baseWhisper;
    };

    // 1. 单部位卡片局部重写模式
    const singleMatch = userPrompt.match(/只单独重写\*{0,2}\s*身体部位「([^」]+)」\(partId="([^"]+)"\)/);
    if (singleMatch) {
        const [, partTitle, partId] = singleMatch;
        const hit = bank.parts[partId];
        const tease = repLv === 1
            ? '平日干爽自在、不急不躁，只在温热贴近时泛起温和舒服的微热'
            : repLv === 5
                ? '压抑到极点后最不甘心只被浅尝辄止、会主动贴上去讨要的一处'
                : (hit ? hit[0] : '平时遮得严严实实不好意思多提，偏偏独处动情时最先起反应');
        const rawProse = hit
            ? hit[1]
            : `说起我的「${partTitle}」，平时向来遮掩得严严实实不叫旁人多瞧半眼；可每逢锁门洗澡擦身或近距离温差擦过皮肤时，这处便格外敏锐诚实。`;
        const baseProse = modulateByRepression(rawProse, partTitle);
        return `part_${partId} = BodyPartCard("${partId}", "${partTitle}", "${tease}", "${baseProse}")`;
    }

    // 2. 完整生成（全篇复写 vs 无缝续写）
    const isRewrite = userPrompt.includes('【全篇复写模式】')
        || userPrompt.includes('【改写模式：全篇复写】')
        || userPrompt.includes('全篇复写为第一人称');
    const pickedIds = [];
    for (const m of orderedModules(MODULES.map(item => item.id))) {
        if (userPrompt.includes(`(id: ${m.id})`)) pickedIds.push(m.id);
    }
    const customMatches = [...userPrompt.matchAll(/- \*\*([^*]+)\*\* \(id: (custom_\d+)\)/g)];

    if (pickedIds.length === 0 && customMatches.length === 0) {
        pickedIds.push('neck_collar', 'breasts_nipples', 'calves_feet', 'vulva_scent', 'moans_dirtytalk');
    }

    const bioEntries = isRewrite && bank.bios.length > 0
        ? bank.bios.map(([id, h, p], idx) => {
            let nextP = p;
            if (peerName && idx === bank.bios.length - 1) {
                nextP += `偶尔碰见同在一处的${peerName}，我还会暗自拿自己的身段和脾气跟人家比一比——表面上装得若无其事，独处时却更在意自己这点小心思。`;
            }
            return [id, h, nextP];
        })
        : isRewrite
            ? [['who', '我是谁', `我叫${charName}，平时按自己的步调过日子，外人只看得到我日常言谈举止，却未必晓得我私下对身体分寸的真实看法。`]]
            : [];

    let collapseEntries = wantCollapse ? buildMockCollapseSteps(charName, useAncient) : [];
    if (collapseEntries.length > 0 && repLv === 1) {
        collapseEntries = [
            ['armor', '第一阶 · 日常清爽边界', '旁人距离稍近或视线停留', '我心态很平静，只会自然整理一下衣角拉开半步舒服的社交距离，语气平和不慌乱。'],
            ['crack', '第二阶 · 温和体感涟漪', '足够熟悉安心的温热气息擦过耳侧或手腕', '耳根会泛起淡淡暖意，呼吸稍微放轻半拍，身体有自然的微暖触感但依旧清醒从容。'],
            ['excuse', '第三阶 · 舒缓放松接纳', '灯光调柔、不急不躁的耐心安抚', '只要节奏温和不莽撞，我会顺着暖意慢慢放松肩膀靠过去，坦然享受贴肤的安心感。'],
            ['aftermath', '第四阶 · 平和余温收束', '亲密或独处微热平息之后', '呼吸很快恢复平稳绵长，没有狼狈失控的羞愤，只会慢条斯理整理好微乱的衣领去喝口温水。'],
        ];
    } else if (collapseEntries.length > 0 && repLv === 5) {
        collapseEntries = collapseEntries.map(([sid, phase, trig, react]) => (
            sid === 'aftermath'
                ? [sid, '第四阶 · 压抑决堤与主动索取', '防线被彻底撞破、压抑许久的饥渴全面反扑', '一旦最后那层体面壳子碎掉，我非但不会退缩躲藏，反而会红着眼尾死死勾住不放、主动把滚烫发颤的身子贴上去直白索求更多，直到彻底喂饱才肯罢休。']
                : [sid, phase, trig, react]
        ));
    }

    const bioRefs = bioEntries.map(b => `sec_${b[0]}`);
    const stepRefs = collapseEntries.map(s => `step_${s[0]}`);
    const partRefs = [
        ...pickedIds.map(id => `part_${id}`),
        ...customMatches.map(m => `part_${m[2]}`),
    ];
    const allRefs = [...bioRefs, ...stepRefs, ...partRefs].join(', ');

    const lines = [
        `root = Dossier("${charName}", "${whisperForRepression(bank.whisper)}", [${allRefs}])`,
    ];

    for (const [secId, heading, prose] of bioEntries) {
        lines.push(`sec_${secId} = BioSection("${secId}", "${heading}", "${prose}")`);
    }

    for (const [stepId, phase, trigger, reaction] of collapseEntries) {
        lines.push(`step_${stepId} = CollapseStep("${stepId}", "${phase}", "${trigger}", "${reaction}")`);
    }

    const kinkMatches = [...userPrompt.matchAll(/- 【(?:常规性癖|小众暗癖|进阶性癖|非常规性癖|性癖)：([^】]+)】/g)];
    const kinkHints = kinkMatches.map(m => m[1].trim()).filter(Boolean);

    pickedIds.forEach((id, pIdx) => {
        const meta = MODULE_INDEX.get(id);
        const hit = bank.parts[id];
        const pName = meta?.name || id;
        const tease = repLv === 1
            ? `日常穿戴清爽平淡，只在安心贴近时有温和舒服的微暖触感`
            : repLv === 5
                ? `平日死死压着渴求，一旦擦着火星就会反过来主动贴近索取的一处`
                : (hit ? hit[0] : '白天藏得严实，独处或近距触碰时最先发热起反应的一处');
        let prose = hit
            ? modulateByRepression(hit[1], pName)
            : modulateByRepression(`说起我的${pName}，平时贴身衣物摩擦或洗浴水温变化时体感格外清晰，顺着我自己的脾气总有一套外人瞧不见的小习惯。`, pName);
        if (kinkHints.length > 0 && pIdx < kinkHints.length) {
            prose += `\\n\\n更不好意思明说的是，一旦遇上「${kinkHints[pIdx]}」这种刺激，我身体里的反应速度更是比嘴上承认的快得多。`;
        }
        lines.push(`part_${id} = BodyPartCard("${id}", "${pName}", "${tease}", "${prose}")`);
    });

    for (const m of customMatches) {
        const customName = m[1].trim().replace(/"/g, '”');
        const customId = m[2];
        const customProse = modulateByRepression(
            `至于我身上的「${customName}」，平时更是半点不肯轻易示人；可独处洗浴或贴身衣物摩挲过这处时，细微温差顺着皮肤漫开的触感总叫我格外在意。`,
            customName,
        );
        lines.push(
            `part_${customId} = BodyPartCard("${customId}", "${customName}", "带着我个人偏见与隐秘体感的一处细节", "${customProse}")`,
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
                const isWorld = /宵禁|行规|门禁|租约|地理|体系|状态栏|变量|破防一阶|破防二阶|破防三阶|现实感限制器|盲盒|彩蛋|护栏/.test(d.title) || /<status>|{{pick::/.test(d.excerpt);
                return {
                    uid: d.uid,
                    type: isWorld ? 'world' : 'character',
                    tag: isWorld ? (/状态栏|限制器|盲盒|彩蛋|护栏/.test(d.title) ? '系统/盲盒' : '世界观') : '人物',
                };
            });
        } catch {
            items = [];
        }
        fullText = JSON.stringify({ items });
    } else if (sys.includes('纯娱乐番外读物')) {
        fullText = buildMockPlayfulDiaryBatchText(sys, usr);
    } else if (sys.includes('隐秘癖好推演引擎') || sys.includes('灵魂X光机')) {
        const cMatch = usr.match(/角色名：([^\n]+)/);
        fullText = buildMockSoulXrayJson(cMatch ? cMatch[1].trim() : '林知夏');
    } else if (sys.includes('概率暗癖彩蛋设计师')) {
        const cMatch = usr.match(/角色：([^\n]+)/);
        fullText = buildMockEasterEggsJson(cMatch ? cMatch[1].trim() : '林知夏');
    } else if (sys.includes('破防追击') || sys.includes('近距离对手戏测试')) {
        fullText = buildMockMultiTurnSimReply(sys, usr);
    } else {
        fullText = buildMockOpenUiProgram({ sysPrompt: sys, userPrompt: usr });
    }

    const step = 38;
    for (let i = 0; i < fullText.length; i += step) {
        if (signal?.aborted) {
            const err = new Error('Aborted');
            err.name = 'AbortError';
            throw err;
        }
        const slice = fullText.slice(0, i + step);
        const delta = fullText.slice(i, i + step);
        onChunk?.({ text: slice, delta, thinking: '', isThinking: false, done: false });
        await new Promise(r => setTimeout(r, 14));
    }
    onChunk?.({ text: fullText, delta: '', thinking: '', isThinking: false, done: true });
    return fullText;
};

// 初始化或升级演示沙盒默认配置
try {
    const key = 'nsfw-lore-gen:config';
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || !parsed.baseURL || parsed.baseURL === 'https://api.openai.com/v1') {
        localStorage.setItem(key, JSON.stringify({
            ...(parsed || {}),
            baseURL: 'mock://openui-demo/v1',
            model: 'demo-first-person-writer',
            worldBook: 'modern_acg_mix',
            entryUid: 1,
            proseStyleMode: 'universal',
            proseStyleId: 'modern_daily',
            rewriteMode: 'auto',
            writeMode: 'smart_entry',
            repressionLevel: 'auto',
            willpowerState: 'auto',
            zoneRatings: {},
            diaryCount: 4,
            diaryPinnedFormats: [],
            fetishTags: [],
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
                { idx: 0, label: '当前聊天角色卡：林知夏（现代）' },
                { idx: 1, label: '当前聊天角色卡：沈青芜（古风）' },
                { idx: -1, label: '未打开角色卡（纯靠世界书）' },
            ];
            charSwitcher.innerHTML = opts.map(o => `
                <button type="button" class="demo-chip ${activeCharIdx === o.idx ? 'is-on' : ''}" data-char-idx="${o.idx}">${o.label}</button>
            `).join('');
        }

        if (wbInspector) {
            wbInspector.innerHTML = Object.entries(MOCK_WORLDBOOKS).map(([, book]) => {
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
