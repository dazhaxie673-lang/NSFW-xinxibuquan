/**
 * Keeps src/styles.js byte-for-byte synced with a24.css so hosts that drop <link rel="stylesheet">
 * always inject the exact latest stylesheet.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const css = readFileSync(resolve(root, 'a24.css'), 'utf8');
const escaped = css.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');

const js = `/** a24.css 的自动同步内联副本：宿主有时会静默丢掉扩展样式表，运行时注入 <style> 兜底。 */\nexport const PANEL_CSS = \`${escaped}\`;\n`;
writeFileSync(resolve(root, 'src/styles.js'), js, 'utf8');
console.log(`Synced src/styles.js (${js.length} bytes)`);
