/**
 * 手机端强穿透字体引擎 (src/fonts.js)：
 * 解决安卓/鸿蒙/iOS 手机开启「系统默认主题字体」或国内网络受限导致自定义字体失效的三大根因：
 * 1. 自动剥离 @font-face 中的 `local(...)` 声明，并重命名为私有字体族名 (`__NSFW_*__`)，
 *    彻底绕开小米/华为/vivo/OPPO 系统底层 fonts.xml 对 local() 与通用族名的拦截替换；
 * 2. 国内高速镜像 (npm.elemecdn.com / fonts.loli.net / unpkg) 与海外源并发竞速加载分片 woff2；
 * 3. 支持用户直接从手机本地选一个 `.ttf / .woff2 / .otf` 字体文件导入（IndexedDB 持久化，离线永久生效）。
 */

const INJECTED_FONT_STYLE_ID = 'nsfw-anti-hijack-fontfaces';
const IDB_NAME = 'nsfw_lore_fonts_db';
const IDB_STORE = 'custom_fonts';
const CUSTOM_FONT_KEY = 'user_primary_font';

const WENKAI_CSS_MIRRORS = [
    'https://npm.elemecdn.com/lxgw-wenkai-screen-webfont@1.7.0/style.css',
    'https://unpkg.com/lxgw-wenkai-screen-webfont@1.7.0/style.css',
    'https://cdn.jsdelivr.net/npm/lxgw-wenkai-screen-webfont@1.7.0/style.css',
];

const GOOGLE_CSS_MIRRORS = [
    'https://fonts.loli.net/css2?family=M+PLUS+Rounded+1c:wght@400;500;700&family=Noto+Serif+SC:wght@400;600;700&family=Shippori+Mincho:wght@500;700&family=ZCOOL+XiaoWei&display=swap',
    'https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@400;500;700&family=Noto+Serif+SC:wght@400;600;700&family=Shippori+Mincho:wght@500;700&family=ZCOOL+XiaoWei&display=swap',
];

const FAMILY_REMAP = [
    [/font-family:\s*['"]?LXGW WenKai Screen['"]?\s*;/gi, 'font-family: "__NSFW_WenKai__";'],
    [/font-family:\s*['"]?LXGW WenKai['"]?\s*;/gi, 'font-family: "__NSFW_WenKai__";'],
    [/font-family:\s*['"]?Noto Serif SC['"]?\s*;/gi, 'font-family: "__NSFW_NotoSerif__";'],
    [/font-family:\s*['"]?ZCOOL XiaoWei['"]?\s*;/gi, 'font-family: "__NSFW_XiaoWei__";'],
    [/font-family:\s*['"]?Shippori Mincho['"]?\s*;/gi, 'font-family: "__NSFW_Mincho__";'],
    [/font-family:\s*['"]?M PLUS Rounded 1c['"]?\s*;/gi, 'font-family: "__NSFW_Rounded__";'],
];

let bootPromise = null;
let customFontLoadedName = '';

/** 将 CSS 中的相对 url(...) 转为基于镜像源目录的绝对地址，并彻底剥离 local(...) 防止安卓系统字体劫持 */
export function sanitizeAndRewriteFontCss(cssText, sourceUrl) {
    const baseDir = sourceUrl.slice(0, sourceUrl.lastIndexOf('/') + 1);
    let out = String(cssText ?? '');

    // 1. 剥离所有 local('...') 声明，强制 WebView 走真实 woff2 渲染而非手机系统替换字体
    out = out.replace(/local\([^)]+\)\s*,\s*/gi, '');

    // 2. 将相对 url('./files/xxx.woff2') 改写为绝对 CDN URL
    out = out.replace(/url\(\s*(['"]?)(?!https?:|data:)([^'")]+)\1\s*\)/gi, (_m, _q, relPath) => {
        try {
            const abs = new URL(relPath, baseDir).href;
            return `url("${abs}")`;
        } catch {
            return `url("${baseDir}${relPath.replace(/^\.\//, '')}")`;
        }
    });

    // 3. 映射为私有族名，杜绝系统或宿主对常见字体名的拦截
    for (const [pattern, replacement] of FAMILY_REMAP) {
        out = out.replace(pattern, replacement);
    }

    // 4. 确保 font-display: swap 不阻塞渲染
    out = out.replace(/@font-face\s*\{/g, '@font-face { font-display: swap;');
    return out;
}

async function fetchFastestCss(urls, timeoutMs = 6500) {
    const attempts = urls.map(async url => {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), timeoutMs);
        try {
            const res = await fetch(url, { signal: ctrl.signal, mode: 'cors' });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const css = await res.text();
            if (!css.includes('@font-face')) throw new Error('Invalid font CSS');
            return sanitizeAndRewriteFontCss(css, url);
        } finally {
            clearTimeout(timer);
        }
    });
    return Promise.any(attempts);
}

function getStyleSlot() {
    let el = document.getElementById(INJECTED_FONT_STYLE_ID);
    if (!el) {
        el = document.createElement('style');
        el.id = INJECTED_FONT_STYLE_ID;
        document.head.append(el);
    }
    return el;
}

/** 启动多镜像防劫持 WebFont 加载（同时保留 <link> 兜底） */
export function bootAntiHijackWebFonts() {
    if (bootPromise) return bootPromise;

    bootPromise = (async () => {
        // 先尝试恢复用户此前从手机本地导入过的自定义字体文件
        await restoreCustomFontFromDb().catch(() => {});

        const chunks = [];
        const [wkRes, gfRes] = await Promise.allSettled([
            fetchFastestCss(WENKAI_CSS_MIRRORS),
            fetchFastestCss(GOOGLE_CSS_MIRRORS),
        ]);

        if (wkRes.status === 'fulfilled') chunks.push(wkRes.value);
        if (gfRes.status === 'fulfilled') chunks.push(gfRes.value);

        if (chunks.length > 0) {
            getStyleSlot().textContent = chunks.join('\n\n');
        } else {
            // 若 fetch 因极端 CORS 策略受阻，回退为双镜像 <link> 注入
            for (const [id, href] of [
                ['nsfw-fallback-wk-eleme', WENKAI_CSS_MIRRORS[0]],
                ['nsfw-fallback-gf-loli', GOOGLE_CSS_MIRRORS[0]],
            ]) {
                if (!document.getElementById(id)) {
                    const link = document.createElement('link');
                    link.id = id;
                    link.rel = 'stylesheet';
                    link.href = href;
                    link.crossOrigin = 'anonymous';
                    document.head.append(link);
                }
            }
        }
    })();

    return bootPromise;
}

/* ── 手机本地 .ttf / .woff2 / .otf 字体文件导入与 IndexedDB 永久缓存 ── */

function openFontDb() {
    return new Promise((resolve, reject) => {
        if (typeof indexedDB === 'undefined') {
            reject(new Error('当前环境不支持 IndexedDB'));
            return;
        }
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) {
                db.createObjectStore(IDB_STORE);
            }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

async function registerCustomFontBuffer(buffer, fileName = '手机自定义字体') {
    if (typeof FontFace === 'undefined' || !document.fonts) {
        throw new Error('当前浏览器不支持 FontFace 接口');
    }
    const face = new FontFace('__NSFW_Custom__', buffer, { display: 'swap' });
    await face.load();
    document.fonts.add(face);
    customFontLoadedName = fileName.replace(/\.(ttf|otf|woff2?|ttc)$/i, '');
    return customFontLoadedName;
}

export async function importCustomFontFile(file) {
    if (!file) throw new Error('未选择字体文件');
    const buffer = await file.arrayBuffer();
    const cleanName = await registerCustomFontBuffer(buffer, file.name);

    try {
        const db = await openFontDb();
        await new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).put({ name: file.name, buffer, at: Date.now() }, CUSTOM_FONT_KEY);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
        db.close();
    } catch (err) {
        console.warn('[nsfw-lore-gen] 缓存自定义字体至 IndexedDB 失败（本次会话仍生效）', err);
    }

    return cleanName;
}

export async function restoreCustomFontFromDb() {
    const db = await openFontDb();
    const record = await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(CUSTOM_FONT_KEY);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => reject(req.error);
    });
    db.close();
    if (record?.buffer) {
        return registerCustomFontBuffer(record.buffer, record.name || '自定义字体');
    }
    return '';
}

export function getCustomFontName() {
    return customFontLoadedName;
}
