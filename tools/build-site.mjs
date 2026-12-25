/* 生成供部署的 dist/：把程式及文字資料合為一檔，大檔以內容雜湊命名並長期快取，減少請求數目 */
import fs from 'fs';
import { createHash } from 'crypto';
const root = new URL('../', import.meta.url).pathname, out = root + 'dist/';
const read = (f) => fs.readFileSync(root + f);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out + 'a', { recursive: true });
const FILES = {};
const put = (name, data) => { const [, b, x] = name.match(/([^/]+)\.(\w+)$/); const f = `a/${b}.${createHash('sha256').update(data).digest('hex').slice(0, 10)}.${x}`; fs.writeFileSync(out + f, data); return (FILES[name] = f); };
for (const k of ['cn', 'by', 'eu', 'eo', 'as', 'ru', 'su', 'na', 'oc', 'jp', 'tw']) put(`data/geo-${k}.js`, read(`data/geo-${k}.js`));
for (const k of ['cn', 'eu', 'as', 'ru', 'na', 'oc', 'jp', 'tw']) put(`img/relief-${k}.webp`, read(`img/relief-${k}.webp`));
let html = read('index.html').toString();
const [block] = html.match(/<!-- app -->[\s\S]*<!-- \/app -->/);
const list = [...block.matchAll(/src="([^"]+)"/g)].map((m) => m[1]).filter((f) => f !== 'js/load.js');
const app = put('js/app.js', list.map((f) => read(f)).join('\n;\n'));
/* 樣式及載入程式直接寫入網頁；地圖數據與主程式同時下載 */
const boot = `window.FILES=${JSON.stringify(FILES)};
${read('js/load.js')}
(function(){var m='cn';try{m=JSON.parse(localStorage.getItem('yutu.v1')).set.map||m}catch(e){}
if(!/^(cn|by|eu|eo|as|ru|su|na|oc|jp|tw)$/.test(m))m='cn';
LOAD('data/geo-'+m+'.js',function(){return window.GEO&&window.GEO[m]}).catch(function(){});
LOAD('js/app.js',function(){return window.MAP&&window.APP}).catch(function(){document.querySelector('#panel').innerHTML='<h2>未能載入</h2><p>請檢查網絡後重新載入。Please check your connection.</p><button class="btn go" onclick="location.reload()">重新載入 Reload</button>'})})();`;
if (/<\/script/i.test(boot)) throw new Error('載入程式不可含 </script');
html = html.replace(block, () => `<script>${boot}</script>`).replace('<link rel="stylesheet" href="css/style.css">', () => `<style>${read('css/style.css')}</style>\n<link rel="preload" as="script" href="${app}">`);
fs.writeFileSync(out + 'index.html', html);
fs.writeFileSync(out + '404.html', '<!DOCTYPE html><meta charset="utf-8"><title>404</title><p>找不到此頁。<a href="/">返回輿圖</a></p>');
fs.writeFileSync(out + '_headers', '/a/*\n  Cache-Control: public, max-age=31536000, immutable\n');
console.log('已生成 dist/', html.length, '字元；主程式', (fs.statSync(out + app).size / 1024).toFixed(0), 'KB');
