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
                    key: ['洛琪希', '米格路迪亚'],
                    keysecondary: ['水圣级', '魔杖'],
                    comment: '角色:洛琪希·米格路迪亚(青少年篇·魔大陆寻人旅途)',
                    constant: true,
                    selective: false,
                    order: 130,
                    position: 0,
                    depth: 4,
                    disable: false,
                    content: `洛琪希·米格路迪亚，成年米格路迪亚族水圣级魔术师（因种族特征外貌娇小，身高一米四五，已成年独立行旅多年）。常年披耐磨灰袍与防风斗篷，蓝发编成两条麻花辫垂在胸前。平日认真严谨、礼数周全，唯独对依旧稚嫩的身形暗自有些自卑，夜宿旅店单人房卸下斗篷洗漱时总会对着铜镜暗自叹气。`,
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

function getCharacterVoiceBank(charName, tendency = '') {
    const tendencyTail = tendency
        ? `说到底我自己心里也清楚——${tendency.slice(0, 42)}，也就关起门独自窝在被子里时才敢认这个账。`
        : '';

    if (charName.includes('洛琪希')) {
        return {
            whisper: tendency
                ? `这副不管过多少年都像没长开的身子有什么好看的……偏偏夜里独处时——${tendency.slice(0, 26)}。`
                : '这副不管过多少年都像没长开的矮小身子有什么好看的……可每回在旅店做完那种羞死人的春梦醒来，斗篷底下总是湿得一塌糊涂。',
            bios: [
                ['who', '我是谁', '我叫洛琪希·米格路迪亚，是个独自四处漂泊的水圣级魔术师。虽然在同族里我早就彻底成年、独立在外闯荡好些年头了，可一到人类城镇酒馆里，总有人拿打量半大孩子的眼神看我——没办法，谁让我只有一米四五，灰袍子一罩连点大人的威严都撑不起来。'],
                ['look', '我眼里的自己与行旅穿戴', '常年风餐露宿在魔大陆赶路，我身上穿的永远是耐磨耐脏的灰布魔术袍和厚防风斗篷，蓝色长发老老实实编成两条麻花辫垂在胸前。每次在旅店单人房脱了斗篷对着铜镜擦身，看着镜子里那副稚气未脱的窄小骨架，我都会忍不住叹气，总觉得自己这辈子怕是都长不出人类女性那种成熟惑人的风情了。'],
            ],
            parts: {
                neck_collar: ['斗篷领扣总系得严严实实，春梦里一梦见被人从背后吻住后颈就浑身发软', '我平时在外头赶路最讲礼数，斗篷风纪扣总是规规矩矩系到锁骨上头，生怕露多了显得更像偷穿大人衣服的小孩。其实我脖子后头连着耳根那块皮肤薄得要命，洗澡时热毛巾刚敷上去都会激起一层细小鸡皮疙瘩；有一回在旅店做春梦，梦见有个看不清脸的高大身影从背后把我整个人圈进怀里、滚烫鼻息贴着我后颈绒毛一路往下吮吻到锁骨窝，我在梦里居然一点反抗魔术都念不出来，醒来时脖子根烫得像发烧，连呼吸都抖个不停。'],
                breasts_nipples: ['平平淡淡一小团我自己洗澡都懒得多看，偏偏磨着粗布衬里自己发硬发胀', '老实讲，我对自己胸前这两团实在自卑得很，跟酒馆里那些胸襟鼓鼓囊囊的人类姑娘比起来简直寒酸得可怜，平时裹在灰袍底下连点起伏都瞧不见。\\n\\n可气人的是它虽然只够自己手心浅浅拢住一小团软肉，底下却敏感得要命——赶路出汗后粗布衬里稍微磨蹭几下，两颗浅粉乳尖就会悄悄充血硬挺起来，又酸又麻地顶着布料。偶尔在旅店锁死房门、从荒唐春梦里醒来熬不住的时候，我会臊红着脸把手伸进衣摆揉两下，学着梦里被人欺负的样子拿指腹夹住乳尖轻轻一捻，浑身就像过电似的发颤，连带着小腹底下都会跟着一阵阵缩紧漏水。'],
                calves_feet: ['整天闷在旅行短靴里的小脚秀气怕痒，自己洗脚碰到足心都会蜷紧脚趾', '因为个子矮，我的小腿和脚掌也比寻常成年女人小上一圈，平日走岩石荒原全靠厚实的皮短靴和棉袜护着。每晚回房脱掉靴袜用温水泡脚时，看着那双白生生、十颗脚趾圆润泛粉的小脚，我自己都觉得稚气得丢人。偏偏我足弓和脚趾缝怕痒敏感到了极点，自己拿帕子擦重一点脚背都会绷得笔直；有时候我甚至会脸红心跳地胡思乱想——倘若将来真有个不嫌弃我矮小的心上人，在榻上握住我的脚踝架高、甚至低头拿热舌头去舔我足心，我怕是当场就要羞耻得哭出来了。'],
                vulva_scent: ['白天还端着水圣级魔术师的体面，做场春梦就把棉布亵裤濡湿成黏糊糊的一片', '这种羞死人的地方本来打死我都不想细说的……因为骨架小，我腿心那处生得也窄小紧贴，毛发细软得只有浅浅一撮，平时我都必用洁净魔术清理得干干净净。\\n\\n最让我抬不起头的是我明明连真正的男女之事都没经历过，这具身子到了夜深独处时却实在太没出息——有时候只不过在被窝里妄想将来被人抱在膝头亲吻抚摸，我底下两瓣粉软花唇就开始发烫充血，滚烫滑腻的水液止不住地往外冒，把棉布亵裤濡湿成黏糊糊拉丝的一团。每次半夜做贼似的爬起来偷洗湿透的亵裤，我都臊得恨不得把整张脸埋进麻花辫里。'],
                moans_dirtytalk: ['旅店木板隔音差，自己偷偷排解时死咬被角只敢漏出细碎哭腔', '魔大陆小旅店的单人房隔音差得要命，这让我每次夜里实在熬不住、红着脸把手探进湿透亵裤里自己排解时都像在做贼！我总是把半边被角死死塞进嘴里咬住，打定主意绝不漏出半点动静，可一旦指腹沾着滑腻水液按准了前端那颗发烫的小珠子打圈，细碎湿软的抽气和带着哭腔的鼻音还是会从齿缝里溢出来。每到高潮痉挛退去后，我都会抓着被子羞恼地小声骂自己：「堂堂水圣级魔术师……怎么私底下这么不知羞啊……」'],
            },
        };
    }

    if (charName === '秦红袖') {
        return {
            whisper: tendency
                ? `走南闯北押了十年镖没让哪个臭男人占过便宜，偏偏夜里独处时——${tendency.slice(0, 26)}。`
                : '走南闯北押了十年镖，我这身蜜色紧实皮肉可没便宜过哪个混账——也就夜宿客栈做完春梦醒来时，裹胸布底下烫得要命。',
            bios: [
                ['who', '我是谁', '我叫秦红袖，今年二十九，临安「镇远镖局」归我当家。一口九环雁翎刀跟了我十一年，码头上的脚夫和道上的朋友都敬我一声秦当家，喝酒划拳我可从没输过哪个老爷们。'],
                ['look', '我得意的身段与右肩旧刀疤', '常年风里来雨里去押镖，我没养出深闺小姐那种苍白娇气劲，浑身是晒得匀净的浅蜜色紧实皮肉，腰腿发力时绷得利落有劲——我自己沐浴照镜子时都觉得这身段够飒够带劲。右肩头横着一道三寸长的旧刀疤，那是早年替镖队挡冷箭留下的，平日穿窄袖劲装遮着，外人休想瞧见。'],
                ['habit', '我的烈性脾气与独身规矩', '我平日嘴上不饶人，遇着脸皮薄的年轻后生总爱逗两句看人耳根发红；外头都传我秦当家风流不羁，其实我眼界高得很，至今没让谁真上过我的榻——我要找就得找个镇得住我、绝不敢背叛我半分的冤家。'],
            ],
            parts: {
                neck_collar: ['右肩旧疤连着颈侧这一片平时谁碰跟谁急，春梦里偏最馋滚烫粗喘贴上来', '我颈子生得修长结实，练完刀汗湿后浅蜜色皮肤在灯下泛着亮，一直连到右肩头那道三寸旧刀疤。外人面前我向来昂着下巴说话，谁敢把眼珠子往我领口里瞟我能拿刀鞘拍他；可我自己洗澡拿热帕子擦过颈侧大筋和刀疤边缘时，整条脊背都会窜起一阵莫名的酥麻。不止一回在春梦里，我梦见有个胆大包天的家伙按着我后脑勺、滚烫嘴唇顺着我颈侧一路往下狠吮到旧刀疤上，梦里的我居然连刀都提不起劲，只会仰着脖子往人怀里贴。'],
                breasts_nipples: ['束胸布一解开弹出来沉甸甸一对，出汗磨硬了乳尖连我自己揉着都眼热', '平日走镖为了挥刀利索我总拿软布束着胸口，外人瞧着还不显山露水，真回房解开缠布弹出来，其实是相当饱满挺拔的一对！浅蜜色乳肉紧实弹手，我自己一只手掌都拢不全。乳晕是偏深的熟杏色，有时候骑马颠簸出了一身热汗，粗布束胸磨得两颗乳尖充血硬得发疼；夜深锁好门沐浴时，我偶尔也会顺着热气自己重重抓揉两把、拿带着薄茧的指腹夹捻发胀的乳尖，边喘边暗笑这身好本钱将来不知要便宜哪个有福气的小子。'],
                calves_feet: ['脱了马靴后跟腱紧致漂亮，平时踹人狠辣，偏偏足弓怕痒得要命', '常年骑马练刀让我的小腿线条紧实匀称，没有半点浮肉，脚踝骨细而韧，足底带着薄薄一层习武磨出的软茧，洗净后泛着暖玉似的健康红润。平时踹人踢刀利索得很，可这双脚偏偏有个不为人知的软肋——足弓内侧怕痒敏感得厉害，我自己擦脚时指尖滑过去脚趾头都会猛地蜷紧。有时候我躺在榻上翘着腿想，倘若将来真在床上被人一把攥住脚踝架到肩头、甚至低头拿热舌头去舔我足心，我这平日里天不怕地不怕的少当家怕是也要臊得笑骂讨饶了。'],
                vulva_scent: ['蜜色腿心紧实干净，独宿客栈动了春心时湿得比谁都坦荡诚实', '我腿根内侧比外头晒着的地方白嫩得多，毛发天生浓密乌黑，但我爱干净，常拿小剪修得齐整利落。花唇饱满紧实地合着，平日只有练武出汗后淡淡的烈日皂角味；我不是那种扭扭捏捏死不认欲望的小媳妇，每逢押完大镖喝了点烈酒、夜里在客栈被窝里动了春心，内里浅绯色软肉很快就会充血翻开，滚烫滑腻的水液涌出来把腿根蹭得一片亮晶晶，连我自己伸手下去摸一把都能拉出滚烫黏丝，满手都是甜腻勾人的情欲热香。'],
                moans_dirtytalk: ['独处自摸时都压不住胸腔里湿哑的低喘，做梦还爱拿姐姐架子挑衅人', '我性子本来就直爽，夜深锁紧镖局后院房门自己伸手下去痛快排解的时候，也懒得像深闺小姑娘那样捂嘴憋得脸发紫——指尖往湿滑紧致的深处一探、另一只手重重按揉前端发烫的软珠，喉咙里自然就会滚出低哑湿热的急喘。在那些格外荒唐的春梦里，我起初还爱跨在梦里那人腰上勾着下巴挑衅「就这点力气？」，结果梦里被狠狠顶到最深处失控攀顶时，醒来嗓子都哑了半截，抓着汗湿的床单直吸气。'],
            },
        };
    }

    if (charName === '小桃') {
        return {
            whisper: tendency
                ? `竹帘外头就是师姐的药房，我明明还没许过人家……偏偏夜里独处时——${tendency.slice(0, 24)}。`
                : '我明明还没许过人家呢……可每回夜里在竹帘后头做完那种羞死人的怪梦把亵裤弄湿，我都慌得怕自己身子是不是坏掉了……',
            bios: [],
            parts: {
                neck_collar: ['细白脖颈皮肤薄得能看见青筋，自己洗脸碰重一点都会泛起羞红', '我的脖子又细又软，皮肤白得能看清底下浅青的小血管，平时穿浅碧布衫总规规矩矩系好领口，生怕露出一丁点叫人笑话。这一片皮肤最不经碰，夏天夜里我拿湿帕子擦脖子根和锁骨窝时，稍微擦慢一点浑身就会泛起细细的酥痒；有好几回做春梦，梦见在漆黑耳房里被人从背后抱住、滚烫的嘴唇贴着我后颈吸出红印子，吓得我醒来第一件事就是摸摸衣领有没有扣紧，生怕第二天煎药时叫师姐瞧出我满脸心虚。'],
                breasts_nipples: ['洗得发软的小衣底下鼓鼓软软，磨着粗布自己发硬发酸时羞得想哭', '我个头虽然看着小，这两年贴身小衣底下却悄悄长开了一对白生生、软绵绵的乳肉，自己洗澡低头看时总觉得鼓鼓囊囊的好羞人，平时走路快了晃动起来我都赶紧拿手臂挡着。乳晕是很淡很淡的樱粉色，乳尖小小一颗特别娇气，有时候捣药出汗磨着洗薄了的旧小衣，两颗小尖尖就会自己发硬发胀；夜里躲在被窝里好奇拿手指轻轻碰一下，那股又酸又麻的劲儿就会直冲小腹，吓得我眼泪汪汪地缩回手，心跳得快从嗓子眼蹦出来了。'],
                calves_feet: ['总裹在素白软棉袜里的小脚圆润怕痒，连师姐面前都不好意思光脚露出来', '我平日整天在药庐跑前跑后，最注重把鞋袜洗得干干净净，脱了那双素白软棉袜，一双脚生得小巧圆润，足弓弯出浅浅的弧度，十颗脚趾头圆滚滚地透着水粉。我打小就觉得女孩子的脚是顶私密的地方，连大夏天在耳房里都不好意思光着脚乱晃，而且我足心怕痒到了极点——自己洗脚揉搓足弓时都会痒得脚趾头全蜷缩起来，真不敢想倘若将来嫁了人、被人捉住脚踝褪掉白棉袜握在滚烫手心里把玩亲吻，我该羞成什么样。'],
                vulva_scent: ['明明还是清清白白的大姑娘，做场春梦就把棉布亵裤濡湿了一大片', '这种羞死人的地方我连想一想耳根都要烧起来……我腿心那处生得极娇嫩，细软绒毛只有浅浅一撮，两瓣粉润软肉紧紧贴合着，平时干爽时只有晒过太阳的棉布与草药清甜。可我真不知道自己身子是不是太不知羞了——明明还没经历过半点男女之事，只要夜里听着雨声胡思乱想、做一场被人抱在膝头亲吻耳根的春梦，我底下就会不争气地涌出滚烫清亮的水液，把棉布亵裤濡湿成黏糊糊拉丝的一团，害我天没亮就得红着眼眶偷偷打冷水洗干净藏在枕头底下晾。'],
                moans_dirtytalk: ['跟前院只隔一道竹帘，夜里被春梦激醒自己偷揉时死死咬住指节怕漏声', '我的小耳房跟前院只隔着一道竹帘和半扇木窗，这让我每回夜里被滚烫春潮折磨得睡不着、羞耻得一边掉眼泪一边把手探进亵裤里轻轻磨蹭前端小珠子时，吓得大气都不敢喘！我总是把另一只手的指节死死塞进嘴里咬出牙印，可底下越揉越湿滑酸麻，细碎湿软的鼻音和带着哭腔的抽气还是止不住从指缝漏出来，心里又慌又臊地小声念叨：「不、不能出声……竹帘外头会听见的……呜……怎么停不下来呀……」'],
            },
        };
    }

    // 默认：沈青芜（或伊芙琳·维斯），冷面端庄自持 × 独处春梦与隐秘自慰的强烈主观拧巴反差
    const isSciFi = charName.includes('伊芙琳');
    return {
        whisper: tendency
            ? `白日里端着规矩体面连多看旁人一眼都嫌轻浮，关起门独自入夜却——${tendency.slice(0, 26)}。`
            : (isSciFi
                ? '舰桥上三万人都惧我风纪严苛，谁能想到锁死舰长室舱门后，后颈神经插槽擦过睡袍领口都能让我腿根湿透。'
                : '替人搭了九年脉、守足了医家女儿的清冷规矩，偏偏夜深封炉落闩后，一场荒唐春梦就能叫我把亵裤濡得一塌糊涂。'),
        bios: isSciFi
            ? [
                ['who', '我是谁', '我是伊芙琳·维斯，三十一岁，联邦第七巡航舰队旗舰「赫卡忒号」的上校舰长。出身军官世家的教养让我习惯把生活与军纪都控制在毫秒不差的轨道上，也从未允许任何男人踏进我的私人舱室。'],
                ['look', '我的风纪制服与病态敏感的后颈禁区', '我永远把银白长发一丝不苟盘在脑后，漆黑笔挺的舰长制服风纪扣必扣到喉结最顶上一颗，双手戴白色战术手套，长靴裹紧双腿。因为常年深度神经接驳驾驶重巡舰，我后颈插槽周围那一圈皮肤敏锐得近乎屈辱，平时绝不准任何下属站进我身后半米以内。'],
            ]
            : [
                ['who', '我是谁', '我叫沈青芜，今年二十六岁，在临安城南守着叔父留下的这间「济世堂」，至今未曾婚配。我打小跟着叔父认药行针，十七岁起自己独立坐堂，这九年里不管是码头扛包的脚夫还是大户人家的内眷，来找我诊脉正骨的没有一千也有八百。'],
                ['look', '我眼里的自己与常年严实的穿戴', '我身量偏清瘦修长，平日为了行针稳当也为了免去闲话，常年穿半旧的鸦青窄袖布衫，领口袖口都收得极严实，头发只拿一根乌木簪挽紧，指尖终年浸着洗不掉的苦艾与当归味。外人不知道的是，我左腰窝那儿留着一枚铜钱大小的淡粉旧烫痕——那是幼时替叔父看药炉被滚汤溅伤留下的，我自己沐浴照镜时总嫌它破了皮肉干净，极少多碰。'],
                ['habit', '我的医家体面与落闩后的空落', '单身女医坐堂最重清誉规矩，我白日问诊习惯垂着眼皮少说废话，遇上嘴碎轻浮的病患，冷冷抬眼一针扎下去就能叫他老实闭嘴。可医者终究也是血肉之躯，每回戌时落闩封了药炉、独自在灯下记完账对着空荡后堂发呆时，这具二十六岁从未开过荤的身子到底在燥热空落什么，我自己最清楚不过。'],
            ],
        parts: {
            eyes_gaze: ['白日里冷冷垂眼不拿正眼瞧人，夜深独自动情失控时连铜镜都不敢看一眼', `我平时给人搭脉看诊，眼神向来清冷平静，谁也休想从我脸上瞧出半点波澜。可只有我自己知道，每逢梅雨夜独自在卧房榻上被春梦或情潮折磨得失了分寸时，眼尾居然会不受控制地洇出一片湿艳薄红，水汽漫上眼眶——有一回半夜起身喝水瞥见铜镜里那双湿漉漉、泛着媚意的眼睛，我自己都臊得当场把镜子扣了过去，生怕哪天真动了凡心，在人前露出这副丢尽医家体面的神情。${tendencyTail}`],
            lips_tongue: ['平日总抿成冷淡直线，春梦醒来唇瓣发烫时连咬住自己湿润指尖都臊得慌', '我的嘴唇平时颜色偏淡，坐堂时永远端端正正抿成一条冷淡直线，多半句软话都懒得讲。可到了荒唐的春梦里，我偏偏总梦见被人捏开下颌、拿滚烫舌尖强行撬开齿关勾缠深吮，吻得津液来不及咽下顺着嘴角牵出银丝；好几次猛然惊醒，嘴唇还烫得发麻，鬼使神差拿自己食指抵进湿热舌尖轻轻含吮了一下，静夜里细微的啧啧水声当场就把我耳根烧透了。'],
            ears_breath: ['耳垂薄软怕热气，夜风或湿发擦过耳后都会激得半边身子发麻', '我耳廓生得薄，平日乌木簪束发时碎发拢在耳后，露出一小截白净耳垂。别看我表面冷淡，其实耳根到鬓角这一小片敏锐得要命——沐浴后还没擦干的温热湿发贴着耳后滑过去，或是夜里自己翻身时热气烘在枕巾上返到耳廓边，血色都会立刻从耳根烧进衣领里；倘若将来真叫喜欢的人贴着我耳后半寸放慢呼吸、甚至含住耳垂用气音说两句荤话，我怕是连推人的手都要软得使不上半点劲。'],
            neck_collar: ['领口常年扣到最顶一颗，偏偏沐浴抚过锁骨窝或春梦被吻后颈时最软脊梁', '我白日坐堂极重仪表，衣领永远扣到最顶上一颗布扣，连锁骨窝都不许外人多瞧一眼。可关起门脱衣沐浴，温热水珠顺着细长脖颈滚进深陷的锁骨窝时，我自己指尖擦过去都会不由自主仰起脖子轻喘；每回在春梦里妄想被人从背后拢住颈侧脉搏、拿滚烫唇舌贴在后颈软肉上狠狠吮出深红吻痕，醒来后我整条脊梁骨都是酥软的，第二天坐堂还得心虚地把领口再扯高半寸。'],
            shoulders_back: ['清瘦蝴蝶骨覆着微凉薄肉，热帕子顺脊沟滑下去便起栗塌腰', '褪下那身半旧的鸦青窄袖布衫后，我的肩背虽然偏清瘦，两片蝴蝶骨在俯身擦洗时却支起清晰匀停的弧度，中间一道浅浅脊沟一路滑向腰窝。平时坐堂我脊背总挺得笔直，唯独夜里沐浴用滚烫湿帕子顺着脊柱一节节往下慢擦时，细腻皮肤上立刻会激起一层细密战栗；我有时候趴在枕上胡乱想，倘若将来真有人耐着性子一寸寸吻过我的肩胛骨和脊沟，我那点清高架子怕是不到三息就要塌腰软下去了。'],
            wrists_fingers: ['白日执银针稳如磐石的手，夜深独处探进衣摆底下时却抖得不成样子', '我这双手常年执银针、切药材，手指修长白净，指腹带着极薄一层软茧，白日里替谁行针搭脉都稳如磐石。最讽刺的是到了夜深封炉落闩、实在熬不住春潮燥热的时候，也是这双平日最讲规矩的手，一只死死抠紧身下床单直到指节泛白，另一只却颤抖着探进自己贴身亵裤底下干尽羞死人的事——甚至在春梦里妄想手腕被人反扣按死在枕边动弹不得时，心底窜上来的羞耻快感反而比平日更凶。'],
            breasts_nipples: ['窄袖布衫遮得严实，解开小衣却是盈满一掌的温软雪乳与磨硬发酸的茱萸粉尖', '外人看我身量清瘦又常穿宽窄合度的旧布衫，总以为我衣衫底下没什么料；其实解开素白小衣后，一对乳肉生得圆润饱满、弧度挺翘，我自己双手捧着都能沉甸甸地拢满掌心，指缝间溢出温热软腻的白肉。乳晕是极干净的浅淡茱萸粉，最叫我羞恼的是每逢梅雨天闷热或夜里春心浮动，两颗乳尖在布料底下自己就会充血硬挺起来，磨得又酸又胀；独自在浴桶里拿热指腹揉捏乳肉、夹住硬挺乳尖轻轻捻弄两下，连带着腿心都会跟着一阵阵发紧漏水。'],
            waist_belly: ['细窄腰肢配着左腰窝那枚羞于示人的旧烫痕，情潮攀顶时小腹抽紧乱颤', '我的腰肢收得很细，小腹平坦温软，唯有左腰窝那儿留着幼时滚汤溅伤的铜钱大淡粉旧印子——我对这道疤向来有些介怀，总觉得不够无瑕。可偏偏腰窝与侧腰这一带怕痒敏感得厉害，夜里自己指尖无意抚过旧烫痕边缘，小腹底下都会猛地一缩；每逢独自排解快要攀上顶峰、或是春梦里妄想被人死死掐住细腰往怀里深撞把小腹内里撑满时，平坦肚皮都会剧烈起伏抽紧，腰眼酸软得直打哆嗦。'],
            hips_glutes: ['清瘦骨架下藏着坐堂养出的圆润臀肉，自己换裤子都嫌弧度太勾人', '说起来我自己都有些不好意思，别看我肩窄腰细，常年久坐问诊加上懂些汤药调养，臀部反而养得相当丰润圆翘，白生生两团软肉极富弹性，平时我总特意穿垂坠的长衫把臀线遮严实了。夜里沐浴擦身时两团软肉陷进自己掌心的丰腴触感总叫我脸热，更别提春梦醒来趴跪在榻上平复呼吸时，窄腰往下一塌臀肉便高高翘起——一想到倘若将来被人从后面双手重重揉抓甚至轻拍出红印，尾椎骨就会窜起一阵羞耻至极的酥麻。'],
            thighs_inner: ['素日端坐并拢的修长双腿，夜里夹紧磨蹭排解时腿根湿滑泥泞得没眼看', '我平日坐堂最讲医家仪态，双膝从来并得端端正正。可褪去长裤后一双腿修长匀称，越往大腿内侧腿根处皮肉越是细嫩白腻，稍微磨重一点都会泛起浅红。夜深实在难耐却又羞于伸手进去的时候，我总下意识拿双腿死死夹紧被角磨蹭，结果腿根软肉间涌出来的滚烫水液反而磨出黏腻羞人的水声；一想到倘若将来真在榻上被人强行握住膝弯把这双腿大大分开看清泥泞腿心，羞耻感简直能直冲头顶。'],
            calves_feet: ['常年裹在素白软袜里的清瘦长足，足弓怕痒敏感，连想一想被人握住脚踝都耳热', `我那双脚白日里永远规规矩矩收在素白棉袜和鸦青布鞋里，从不在外人面前露半寸皮肉。脱了袜子后脚型清瘦秀气，脚背白得能看清淡青脉络，脚踝骨精致微凸，足弓弯出一道漂亮弧线，十颗脚趾圆润干净透着淡粉，带着点药草与皂角微香。我足底和脚趾缝敏感怕痒到了极点，自己洗脚擦拭时都会缩脚趾——倘若将来真叫喜欢的人在榻上攥住脚踝架到肩头、甚至低头亲吻足弓含吮脚趾，我怕是会羞耻得浑身绷紧、脚趾死死蜷缩起来连踢人的力气都使不出。${tendencyTail}`],
            vulva_scent: ['毛发细软齐整、花唇闭合紧致，苦艾清香底下藏着春梦醒来湿透亵裤的滚烫黏腻', '我极有洁癖，每晚封炉后必用温水仔细涤净下身。腿心毛发天生偏细软稀疏，修剪得干净齐整；两瓣饱满外唇平时严丝合缝地拢着内里浅绯色软肉，干爽时只有我身上惯有的微苦艾草与暖玉体香。可白日端得再清冷自持，到了夜深做了荒唐春梦醒来时，那点体面就全碎干净了——滚烫清亮的水液从深处一股股涌出来，把花唇浇得湿亮充血，棉布亵裤贴在腿心黏稠拉丝，散发出浓郁甜腻的雌性热香，逼得我黑灯瞎火爬起来换洗。'],
            clit_switch: ['包覆在软肉顶端的小小软珠，夜深锁门隔着湿透小衣打圈慢磨时最要命', '这种私密至极的丑事我也就敢在心里认一句……我私处前端那颗小小阴蒂平时藏在薄薄软肉底下，一旦动了春心充血，就会悄悄挺立成一颗鲜红滚烫的小珠子，磨着亵裤布料又酸又麻。我脸皮薄又没经历过男人，夜深实在空落难耐时，从不敢粗暴干搓，只敢锁死房门吹熄蜡烛，沾着自己涌出来的滚烫汁水拿指腹抵住它不轻不重地打圈慢磨——不消片刻腰臀就会不受控制地乱颤，甚至会羞耻地妄想将来若被人拿湿热舌尖直接含吮这儿该有多要命。'],
            inner_depth: ['未经人事的甬道窄紧湿热，独处羞耻探入一指试探便被层层软肉死死绞紧', '我守身自持了二十六年，穴内甬道自然紧窄得厉害，内壁全是温热细密的软肉褶皱。统共也没几回夜深被春梦折磨得狠了，我才红着眼眶大着胆子借着滚烫爱液往里慢慢探进一根自己的手指试探——刚进去半截就被内里滚烫软肉层层吸附箍紧，尤其是前壁往里两寸那块微微凸起的敏感软肉，指腹稍微按揉两下就会激得穴内剧烈收缩绞紧，带出泥泞噗嗤的细微水声；真不敢想倘若将来被真正滚烫粗硬的东西寸寸撑开顶到底，我这具没见过世面的身子会失控成什么样。'],
            backdoor: ['连沐浴擦洗都羞于多碰的紧缩禁地，春梦里一旦擦边触及便羞愤得浑身发颤', '后庭那一处浅绯色紧致菊穴是我医家女儿羞耻心的最后一道底线，平日每晚温水涤身时我都是匆匆擦过便罢，绝不敢多做停留，哪怕自己指尖隔着湿帕子不小心按重了一分都会浑身一颤。这种过于悖德羞人的地方我清醒时连想都不敢往深处想，唯有在最荒唐失控的一两场春梦里，模糊梦见被人抱在怀里哄诱着涂满湿滑汁水去触碰那圈紧绷褶皱，单是梦里那股酸胀异物感就把我吓得眼角带泪惊醒过来，心脏狂跳半宿都平复不下。'],
            moans_dirtytalk: ['独处自摸时死咬下唇只肯漏出湿热鼻音，羞恼至极还会红着脸低声骂自己', '我死要面子惯了，哪怕夜里关起门独自在被窝里排解、底下早就被自己弄得泥泞不堪，下嘴唇也总是咬出深白齿印，绝不肯放肆出声——从齿缝里漏出来的全是一声声压不住的细碎湿热鼻音和急促抽气。只有在春梦里梦见被人坏心眼地顶在最酸麻处逼问、或是自己指尖按准敏感点快要灭顶失控时，我才会把滚烫的脸埋进枕头里，漏出哑得不成样子的气音梦呓：「先把灯吹了……别看我……慢一些……」'],
            posture_habit: ['独自排解必吹熄烛火蜷在被窝里，假想将来同榻也只敢背过身或埋进肩窝', '就凭我这嘴硬脸皮薄的性子，哪怕独自在卧房里偷偷抚慰，也必须先把烛火吹得一干二净、严严实实裹在锦被底下蜷缩着夹腿才敢动手，绝受不了亮着灯看自己失态的模样。我有时候对着黑漆漆的帐顶想，倘若将来真有了认定的心上人滚到一张榻上，我也定是拉不下脸主动开口讨要的，多半只敢吹熄灯火让人从背后严严实实抱紧、或是把发烫的脸死死埋进对方颈窝里半推半就。'],
            climax_afterglow: ['攀顶时浑身过电失声绞紧，退潮后黑灯瞎火爬起来偷洗湿亵裤毁尸灭迹', '真正自己在被窝里攀上高潮顶峰那一瞬，我反而发不出半点声音，脖颈仰起绷紧，十颗脚趾猛地蜷缩，内壁滚烫软肉一阵接一阵剧烈痉挛空绞，浑身像过电一样细细发抖，眼角还会沁出生理性的湿泪，一股滚烫热液直接浇湿了掌心和亵裤。等那阵灭顶余韵退去，我第一反应就是抓过被角盖住烧透的脸平复急喘，缓过劲来便黑灯瞎火做贼似的起身打温水擦洗、把湿透的亵裤揉进水盆洗净，天亮坐堂时又恢复那副清冷端庄的沈大夫模样，谁也瞧不出半点破绽。'],
        },
    };
}

function buildMockOpenUiProgram({ userPrompt }) {
    const dynName = userPrompt.match(/- 角色姓名：([^\n]+?)（(?:已联动|以原条目)/)?.[1]?.trim()
        || userPrompt.match(/角色：「([^」]+)」/)?.[1]?.trim();
    let charName = dynName || '沈青芜';
    if (!dynName) {
        for (const candidate of ['洛琪希', '沈青芜', '小桃', '秦红袖', '伊芙琳·维斯']) {
            if (userPrompt.includes(candidate)) {
                charName = candidate;
                break;
            }
        }
    }

    const tendency = extractTendencyFromPrompt(userPrompt);
    const bank = getCharacterVoiceBank(charName, tendency);

    // 1. 单部位卡片局部重写模式
    const singleMatch = userPrompt.match(/只单独重写\*{0,2}\s*身体部位「([^」]+)」\(partId="([^"]+)"\)/);
    if (singleMatch) {
        const [, partTitle, partId] = singleMatch;
        const hit = bank.parts[partId];
        const tease = hit ? hit[0] : `平时遮得严严实实不好意思多提，偏偏夜深独处或做春梦时最不争气`;
        const baseProse = hit
            ? hit[1]
            : `说起我的「${partTitle}」，白日里向来遮掩得严严实实不叫旁人多瞧半眼；可每逢夜深锁门沐浴擦身、或是陷在荒唐春梦里妄想将来被心上人温热掌心贴上来细细摩挲亲吻时，这处皮肤底下立刻就烧起一片滚烫战栗，呼吸乱得连自己都觉得羞臊。`;
        return `part_${partId} = BodyPartCard("${partId}", "${partTitle}", "${tease}", "${baseProse}")`;
    }

    // 2. 一句话微调模式（若含有 <current_openui>）
    const existingOpenUi = userPrompt.match(/<current_openui>\n([\s\S]*?)\n<\/current_openui>/);
    const refineReq = userPrompt.match(/## 修改要求（最高优先级）\n([\s\S]*?)\n\n/);
    if (existingOpenUi && refineReq) {
        const note = refineReq[1].trim().replace(/"/g, '”').replace(/\r?\n/g, ' ');
        return existingOpenUi[1].replace(
            /(BodyPartCard\("[^"]+",\s*"[^"]+",\s*"[^"]+",\s*"[\s\S]*?)("\))/,
            `$1\\n\\n（再往心里头老实招认一句：${note}——平日里嘴上再怎么瞒着藏着，夜深独处做完春梦醒来时，滚烫发软的身子总归骗不过我自己。）$2`,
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
            ? [['who', '我是谁', `我叫${charName}，平日里按自己的规矩过日子，外人只道我端正自持，却不知夜深锁门独处时我也有藏不住的体温与荒唐春梦。`]]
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
        const tease = hit ? hit[0] : `白日里藏得严实，夜深独处或春梦里最先发热失控的一处`;
        const prose = hit
            ? hit[1]
            : `说起我的${pName}，平日里哪怕隔着贴身衣料摩擦重一点我都会不自在；每逢夜深沐浴时自己指尖无意擦过、或是在春梦里妄想将来被喜欢的人贴上来耐心亲吻摩挲时，这具身子就像不听使唤似的发热发软，连呼吸都变得滚烫急促。`;
        lines.push(`part_${id} = BodyPartCard("${id}", "${pName}", "${tease}", "${prose}")`);
    }

    for (const m of customMatches) {
        const customName = m[1].trim().replace(/"/g, '”');
        const customId = m[2];
        lines.push(
            `part_${customId} = BodyPartCard("${customId}", "${customName}", "平时连我自己都羞于多碰，春梦里一旦被触及就浑身发软", "至于我身上的「${customName}」，平日里更是半点不肯轻易示人。可每逢夜深独处自己指尖悄悄试探、或是在春梦里妄想被人捉住耐着性子亲吻把玩时，滚烫酥麻的快感就会顺着骨缝一路往上窜，羞得我死死咬住被角浑身轻颤。")`,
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
