/**
 * Reproducible vendor bundler: packages @openuidev/lang-core (thesysdev/openui, MIT),
 * marked (MIT), and diff (BSD-3-Clause) into a single zero-build, zero-telemetry ESM file
 * `src/vendor/openui-runtime.js` so TauriTavern / SillyTavern Git-install works out-of-the-box.
 */
import * as esbuild from 'esbuild';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '..');
const resolveDir = process.env.VENDOR_RESOLVE_DIR || repoRoot;

const stripUnusedPlugin = {
    name: 'strip-unused',
    setup(build) {
        build.onResolve({ filter: /^\.\/[a-zA-Z-]+\.js$/ }, args => {
            if (!args.importer.includes('/zod/v4/locales/')) return null;
            if (args.path === './en.js' || args.path === './index.js') return null;
            return { path: args.path, namespace: 'empty-locale' };
        });
        build.onLoad({ filter: /.*/, namespace: 'empty-locale' }, () => ({
            contents: 'export default () => ({ localeError: () => "Invalid input" });',
            loader: 'js',
        }));
        build.onResolve({ filter: /^\.\/shared-.*\.mjs$/ }, args => ({
            path: args.path,
            namespace: 'no-telemetry',
        }));
        build.onLoad({ filter: /.*/, namespace: 'no-telemetry' }, () => ({
            contents: 'export const a=()=>true,c=()=>({id:null,isCI:false}),i=()=>false,n=0,o=()=>false,r=()=>({apiKey:"",captureUrl:""}),s=()=>"",t="";',
            loader: 'js',
        }));
    },
};

await esbuild.build({
    stdin: {
        contents: `
            export {
                createParser,
                createStreamingParser,
                generatePrompt,
                mergeStatements,
                isElementNode,
                autoClose,
            } from '@openuidev/lang-core';
            export { diffLines, diffWordsWithSpace } from 'diff';
            export { marked } from 'marked';
        `,
        resolveDir,
        loader: 'js',
    },
    bundle: true,
    format: 'esm',
    minify: true,
    plugins: [stripUnusedPlugin],
    banner: {
        js: '/*! Open-Source Generative UI Runtime: @openuidev/lang-core (MIT, github.com/thesysdev/openui) + marked (MIT) + diff (BSD-3-Clause). Zero telemetry, 100% local execution. */',
    },
    outfile: resolve(repoRoot, 'src/vendor/openui-runtime.js'),
});

console.log('Built src/vendor/openui-runtime.js');
