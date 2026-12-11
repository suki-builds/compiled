// Builds plugin/page/compiled.template.html: the whole page as ONE file (scripts, styles and font inlined),
// so /compiled can open it straight from the person's disk. Run after changing index.html, js/ or fonts/:
//   node tools/build-local.mjs
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
let html = read('index.html');
const font = 'data:font/ttf;base64,' + fs.readFileSync(path.join(root, 'fonts/JetBrainsMono-VariableFont_wght.ttf')).toString('base64');
html = html.split('url(fonts/JetBrainsMono-VariableFont_wght.ttf)').join(`url(${font})`);
// Local CSP: inline code is allowed (it's one file), but the page can't contact anything at all.
html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,
  `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">`);
html = html.replace(/<script src="(js\/[\w.]+)"><\/script>/g, (_, src) => `<script>\n${read(src).replace(/<\/script/gi, '<\\/script')}\n</script>`);
html = html.replace('<script>', '<script type="application/json" id="compiled-data">__COMPILED_DATA__</script>\n<script>');
if (/src="js\/|url\(fonts\//.test(html)) throw new Error('something was not inlined');
fs.mkdirSync(path.join(root, 'plugin/page'), { recursive: true });
fs.writeFileSync(path.join(root, 'plugin/page/compiled.template.html'), html);
console.log(`plugin/page/compiled.template.html: ${(html.length / 1024).toFixed(0)} KB`);
