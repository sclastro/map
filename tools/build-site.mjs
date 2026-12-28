/* 生成供部署的 dist/：把程式及文字資料合為一檔，大檔以內容雜湊命名並長期快取，減少請求數目 */
import fs from 'fs';
import { createHash } from 'crypto';
const root = new URL('../', import.meta.url).pathname, out = root + 'dist/';
const read = (f) => fs.readFileSync(root + f);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out + 'a', { recursive: true });
const FILES = {};
const put = (name, data) => { const [, b, x] = name.match(/([^/]+)\.(\w+)$/); const f = `a/${b}.${createHash('sha256').update(data).digest('hex').slice(0, 10)}.${x}`; fs.writeFileSync(out + f, data); return (FILES[name] = f); };
/* 各地圖的資料：以 VM 執行原檔取得內容，再按地圖分拆 */
import vm from 'vm';
const win = {}; vm.createContext(win); win.window = win;
const src = read('index.html').toString().match(/src="data\/[^"]+"/g).map((s) => s.slice(5, -1));
win.LOAD = win.FILE = () => {}; for (const f of src) vm.runInContext(read(f).toString(), win, { filename: f });
const MAPS = Object.keys(win.ATLAS);
/* 圖形路徑：M、L、Z 三種指令的座標改為與前一點的差值（單位 0.01） */
const pack = (d) => {
  if (!/^[MLZ\d.,-]+$/.test(d) || d.length < 200) return d;
  let x = 0, y = 0;
  const t = '~' + d.split('M').slice(1).map((p) => 'M' + p.replace('Z', '').split('L').map((q) => { const [a, b] = q.split(',').map((v) => Math.round(v * 100)), r = [a - x, b - y]; x = a; y = b; return r; }).flat().map((v, i) => (i && v >= 0 ? ' ' : '') + v).join('') + (p.endsWith('Z') ? 'Z' : '')).join('');
  return unpack({ t }).t === d ? t : d; // 還原後須與原文完全相同，否則保留原文
};
const box = {}; vm.createContext(box); box.window = box; box.location = {}; vm.runInContext(read('js/load.js').toString(), box); const unpack = box.UNPACK;
const walk = (v) => { for (const k in v) if (typeof v[k] === 'string') v[k] = pack(v[k]); else if (v[k] && typeof v[k] === 'object') walk(v[k]); return v; };
for (const k of MAPS) {
  vm.runInContext(read(`data/geo-${k}.js`).toString(), win);
  put(`data/geo-${k}.js`, `(window.GEO=window.GEO||{}).${k}=UNPACK(${JSON.stringify(walk(win.GEO[k]))});`);
  const names = new Set([...win.ATLAS[k].text.trim().split('\n').map((l) => l.slice(1).split('|')[l[0] === '@' ? 2 : 0]), ...win.ATLAS[k].features.trim().split('\n').map((l) => l.split('|')[1])]);
  const parts = [['ATLAS', { [k]: win.ATLAS[k] }], ['EN', Object.fromEntries([k, k + 'Slices', k + 'Who'].filter((x) => win.EN[x]).map((x) => [x, win.EN[x]]))], ['MORE', win.MORE[k] ? { [k]: win.MORE[k] } : {}], ['JYUT', Object.fromEntries([...names].map((z) => [z, win.JYUT[z]]))], ['NATURE', Object.fromEntries(win.ATLAS[k].features.trim().split('\n').map((l) => l.split('|')[2]).flatMap((n) => [`${k}:${n}`, n]).filter((n) => win.NATURE[n]).map((n) => [n, win.NATURE[n]]))]];
  put(`data/text-${k}.js`, parts.map(([n, v]) => `window.${n}=Object.assign(window.${n}||{},${JSON.stringify(v)});`).join('\n'));
}
for (const f of fs.readdirSync(root + 'img')) if (/^relief-\w+\.webp$/.test(f)) put(`img/${f}`, read(`img/${f}`));
let html = read('index.html').toString();
const [block] = html.match(/<!-- app -->[\s\S]*<!-- \/app -->/);
const list = [...block.matchAll(/src="([^"]+)"/g)].map((m) => m[1]).filter((f) => f !== 'js/load.js' && (!f.startsWith('data/') || f === 'data/alias.js'));
const app = put('js/app.js', list.map((f) => read(f)).join('\n;\n'));
/* 樣式及載入程式直接寫入網頁；所需地圖的數據、文字與主程式同時下載 */
const boot = `window.FILES=${JSON.stringify(FILES)};
${read('js/load.js')}
(function(){var m='cn',h=location.hash.match(/^#\\/([a-z]{2})(?=[@\\/]|$)/);try{m=JSON.parse(localStorage.getItem('yutu.v1')).set.map||m}catch(e){}
if(h)m=h[1];if(!/^(${MAPS.join('|')})$/.test(m))m='cn';
LOAD('data/geo-'+m+'.js',function(){return window.GEO&&window.GEO[m]}).catch(function(){});
LOAD('data/text-'+m+'.js',function(){return window.ATLAS&&window.ATLAS[m]&&window.EN&&window.EN[m]}).catch(function(){});
LOAD('js/app.js',function(){return window.MAP&&window.APP}).catch(function(){document.querySelector('#panel').innerHTML='<h2>未能載入</h2><p>請檢查網絡後重新載入。Please check your connection.</p><button class="btn go" onclick="location.reload()">重新載入 Reload</button>'})})();`;
if (/<\/script/i.test(boot)) throw new Error('載入程式不可含 </script');
html = html.replace(block, () => `<script>${boot}</script>`).replace('<link rel="stylesheet" href="css/style.css">', () => `<style>${read('css/style.css')}</style>\n<link rel="preload" as="script" href="${app}">`);
fs.writeFileSync(out + 'index.html', html);
fs.writeFileSync(out + '404.html', '<!DOCTYPE html><meta charset="utf-8"><title>404</title><p>找不到此頁。<a href="/">返回輿圖</a></p>');
fs.writeFileSync(out + '_headers', '/a/*\n  Cache-Control: public, max-age=31536000, immutable\n');
console.log('已生成 dist/', html.length, '字元；主程式', (fs.statSync(out + app).size / 1024).toFixed(0), 'KB');
