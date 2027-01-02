/* 資料完整性及溫習演算法測試。用法：npm test */
const assert = require('assert'), fs = require('fs'), path = require('path');
globalThis.window = {};
const d = path.join(__dirname, '..', 'data');
for (const f of ['china', 'europe', 'asia', 'russia', 'northam', 'oceania', 'southasia', 'mideast', 'japan', 'taiwan', 'soviet', 'beiyang', 'europe-old', 'china-en', 'europe-en', 'asia-en', 'russia-en', 'northam-en', 'oceania-en', 'southasia-en', 'mideast-en', 'japan-en', 'taiwan-en', 'soviet-en', 'beiyang-en', 'europe-old-en', 'more', 'nature', 'alias', 'jyutping', 'geo-cn', 'geo-by', 'geo-eu', 'geo-eo', 'geo-as', 'geo-ru', 'geo-su', 'geo-na', 'geo-oc', 'geo-sa', 'geo-me', 'geo-jp', 'geo-tw']) require(path.join(d, f + '.js'));
const { ATLAS, GEO, JYUT, EN } = window;
const count = {};
for (const k of ['cn', 'by', 'eu', 'eo', 'as', 'ru', 'su', 'na', 'oc', 'sa', 'me', 'jp', 'tw']) {
  const n = (count[k] = { 區域: 0, 城市: 0, 人物: 0, 地理事物: 0 }), ids = new Set();
  let r;
  for (const l of ATLAS[k].text.trim().split('\n')) {
    const p = l.slice(1).split('|');
    if (l[0] === '@') { r = p[0]; n.區域++; assert.equal(p.length, 9, l); assert(ATLAS[k].groups.includes(p[5]), l); assert(GEO[k].regions[r].d.length > 20, l); assert(JYUT[p[2]], l); assert(!ids.has(r)); ids.add(r); }
    else if (l[0] === '.') { n.城市++; if (p[p.length - 1] === '+') { n.進階 = (n.進階 || 0) + 1; assert.equal(p.pop(), '+', l); } assert.equal(p.length, /eu|as|ru|na|oc|jp|tw|sa|me/.test(k) ? 5 : 4, l); assert(GEO[k].cities[`${r}:${p[1]}`], l); assert(JYUT[p[0]], l); }
    else if (l[0] === '*') { n.人物++; assert.equal(p.length, 6, l); assert(/^(\?|約?前?\d+)–(\?|約?前?\d+)?(在位)?$|^約?前?\d+(世紀)?$|^(春秋|戰國|東周|西漢|北魏)$/.test(p[2]), '年份格式 ' + l); assert(({ by: '軍政革', eo: '政軍教文科', su: '政軍教文科' }[k] || '政文科').includes(p[3]), l); assert(JYUT[p[0]], l); }
    else assert.fail(l);
  }
  for (const l of ATLAS[k].features.trim().split('\n')) { n.地理事物++; const p = l.split('|'); const f = GEO[k].feats[p[2]]; assert(f.pt ? f.l.length === 2 : f.d.length > 10, l); assert(JYUT[p[1]], l); }
  /* 英文內容須與中文逐行對應，且不含中文 */
  const zh = [...ATLAS[k].text.trim().split('\n'), ...ATLAS[k].features.trim().split('\n').map((l) => '~' + l)], en = EN[k].trim().split('\n');
  assert.equal(en.length, zh.length, k + ' 英文行數不符');
  let cs = [];
  zh.forEach((l, i) => {
    const a = l.slice(1).split('|'), e = en[i].slice(1).split('|'), m = `${l} ← ${en[i]}`;
    assert.equal(en[i][0], l[0], m); assert(!/[\u4e00-\u9fff]/.test(en[i]), m); assert(e[l[0] === '@' ? 2 : e.length - 1].length > 5 && e.every((x, n) => x || n === 0), m);
    if (l[0] === '@') { cs = []; assert.equal(e[0], a[0], m); assert.equal(e.length, ATLAS[k].slices ? 4 : 3, m); }
    else if (l[0] === '.') { cs.push(a[0]); assert.equal(e.length, 1, m); }
    else if (l[0] === '*') { assert.equal(e.length, 2, m); assert(e[0] || cs.includes(a[4].replace('>', '')), '須填英文地點：' + m); }
    else { assert.equal(e[0], a[2], m); assert.equal(e.length, 2, m); }
  });
}
/* 日本地圖：每個名稱均須有日文寫法及假名，各都道府縣須有舊國名 */
{
  const A = ATLAS.jp, ja = new Map(A.ja.trim().split('\n').map((l) => { const p = l.split('|'); assert.equal(p.length, 3, l); assert(/^[ぁ-んァ-ヶー ]+$/.test(p[2]), l); return [p[0], p]; }));
  for (const l of A.text.trim().split('\n')) assert(ja.has(l.slice(1).split('|')[l[0] === '@' ? 2 : 0]), l);
  for (const l of A.features.trim().split('\n')) assert(ja.has(l.split('|')[1]), l);
  assert.deepEqual(A.old.trim().split('\n').map((l) => l.split('|')[0]).sort(), Object.keys(GEO.jp.regions).sort());
}
/* 台灣地圖：每個名稱均須有注音，字數相符；舊地名須指向現有名稱 */
{
  const A = ATLAS.tw, zy = new Map(A.zy.trim().split('\n').map((l) => l.split('|')));
  const all = [...A.text.trim().split('\n').map((l) => l.slice(1).split('|')[l[0] === '@' ? 2 : 0]), ...A.features.trim().split('\n').map((l) => l.split('|')[1])];
  for (const z of all) { assert(/^[ㄅ-ㄩˊˇˋ˙ ]+$/.test(zy.get(z)), z); assert.equal(zy.get(z).split(' ').length, [...z.replace(/（.*?）|[·\-]/g, '')].length, z); }
  for (const l of A.old.trim().split('\n')) { const p = l.split('|'); assert(p.length === 3 && all.includes(p[0]) && p[1] && p[2], l); }
}
assert.equal(count.sa.區域, 39); assert.equal(count.me.區域, 16); assert.equal(count.tw.區域, 22); assert.equal(count.jp.區域, 47); assert.equal(count.cn.區域, 34); assert.equal(count.eu.區域, 50);
/* 詳細資料：每區一行，中英各四項，中文用全形標點 */
const { MORE } = window;
assert.deepEqual(Object.keys(MORE).sort(), ['as', 'cn', 'eu', 'jp', 'me', 'na', 'oc', 'ru', 'sa', 'tw']);
for (const k in MORE) {
  const rows = MORE[k].trim().split('\n').map((l) => l.split('|'));
  assert.deepEqual(rows.map((r) => r[0]).sort(), Object.keys(GEO[k].regions).sort());
  for (const r of rows) {
    assert.equal(r.length, 12, r[0]); assert(+r[1] > 0 && +r[2] > 0 && /^20[12]\d$/.test(r[3]), r[0]);
    r.slice(4, 8).forEach((t) => assert(t.length > 5 && t.endsWith('。') && !/[,;:()](?!\d)/.test(t), k + ' ' + r[0] + ' ' + t));
    r.slice(8).forEach((t) => assert(t.length > 10 && t.endsWith('.') && !/[\u4e00-\u9fff]/.test(t), k + ' ' + r[0] + ' ' + t));
  }
}
/* 山川詳細資料：現代地圖每項均須有，數字格式正確，中英對應 */
const NT = window.NATURE, used = new Set();
for (const k in MORE) for (const l of ATLAS[k].features.trim().split('\n')) { const n = l.split('|')[2], key = NT[`${k}:${n}`] ? `${k}:${n}` : n; assert(NT[key], '欠山川資料 ' + k + ' ' + n); used.add(key); }
for (const n in NT) {
  const f = NT[n]; assert(used.has(n), '多餘山川資料 ' + n);
  for (const t of f.fig.split(';').filter(Boolean)) assert(/^(長|流域|面|深|窄|寬|高)[\d.]+$|^頂[^/]+\/.+\/\d+$/.test(t), n + ' ' + t);
  assert(f.zh.endsWith('。') && !/[,;:()](?!\d)/.test(f.zh), n); assert(f.en.endsWith('.') && !/[\u4e00-\u9fff]/.test(f.en), n);
}
/* 歷史地圖：每個地區在每個時間點均須有主政者，並有英文名 */
for (const k of ['by', 'eo', 'su']) {
  const B = ATLAS[k], rows = B.who.trim().split('\n').map((l) => l.split('|'));
  assert.deepEqual(rows.map((r) => r[0]).sort(), Object.keys(GEO[k].regions).sort()); assert.equal(EN[k + 'Slices'].length, B.slices.length);
  /* 全圖所示的勢力名稱：須中英俱備，並指向現有勢力及年份 */
  for (const l of B.powers.trim().split('\n')) { const [q, zh, en] = l.split('|'), [s, y] = q.split('@'); assert(B.sides[s] && zh && en && !/[\u4e00-\u9fff]/.test(en), l); assert(!y || B.slices.some((x) => x[0] === y), l); }
  for (const s of B.loose.split(' ')) assert(B.sides[s], s);
  for (const r of rows) { assert.equal(r.length, B.slices.length + 1, r[0]); assert.notEqual(r[1], '='); for (const c of r.slice(1)) if (c !== '=') { const [s, n] = c.split(' '); assert(B.sides[s], c); n.split('、').forEach((x) => assert(EN[k + 'Who'][x], x)); } }
}
for (const [z, j] of Object.entries(JYUT)) { const s = z.replace(/（.*?）|[·\-]/g, ''); assert.equal(j.split(' ').length, [...s].length, z + ' ' + j); }

const S = require('../js/srs.js');
const t0 = new Date(2026, 0, 5, 15, 0).getTime(), day = 864e5;
let c = S.next(null, true, t0);
assert.deepEqual([c.b, c.d], [1, new Date(2026, 0, 6).getTime()]);
assert.equal(S.next(c, true, t0 + 60e3).b, 1, '未到期重答不應升級');
c = S.next(c, true, t0 + day); assert.deepEqual([c.b, c.d], [2, new Date(2026, 0, 8).getTime()]);
c = S.next(c, false, t0 + 2 * day); assert.deepEqual([c.b, c.w, c.d], [0, 1, t0 + 2 * day]);
S.cards = { 'cn/r/gd#zh': { b: 1, d: 0, t: 10, n: 1, w: 0 } };
assert(S.merge({ 'cn/r/gd#zh': { b: 3, d: 9, t: 20, n: 2, w: 0 }, 'bad': { b: 1 } }, 0)); assert.equal(S.cards['cn/r/gd#zh'].b, 3); assert(!S.cards.bad);
assert(!S.merge({ 'cn/r/gd#zh': { b: 1, d: 0, t: 10, n: 1, w: 0 } }, 0));
/* 每幅地圖的紀錄均須能存能讀 */
for (const k of S.MAPS) { const z = `${k}/r/x#zh`; assert(S.merge({ [z]: { b: 1, d: 0, t: 25, n: 1, w: 0 } }, 0) && S.cards[z], k + ' 的溫習紀錄未能讀取'); }
assert.deepEqual([...S.MAPS].sort(), Object.keys(ATLAS).sort());
/* 考核語言按地圖選擇；東亞、日本及台灣預設只考中文。未選用的卡保留，但不列入溫習 */
const old = { b: 1, d: 0, t: 25, n: 1, w: 0 }, L = () => ['as', 'jp', 'tw', 'eu', 'cn'].map((k) => S.langs(k).join('+')).join(' ');
S.merge({ 'as/r/th#en': old, 'cn/r/gd#en': old }, 0);
S.set = {}; assert.equal(L(), 'zh zh zh zh+en zh+en'); assert(S.cards['as/r/th#en']); assert.deepEqual(S.due('as', 1), ['as/r/x#zh']); assert(S.due('cn', 1).includes('cn/r/gd#en'));
S.set = { ask: 'both', test: { as: ['zh', 'en'], cn: ['zh'] } }; assert.equal(L(), 'zh+en zh zh zh+en zh'); assert(S.due('as', 1).includes('as/r/th#en') && !S.due('cn', 1).includes('cn/r/gd#en'));
S.set = { ask: 'zh', test: { eu: ['en'], jp: [] } }; assert.equal(L(), 'zh zh zh en zh');
S.set = {}; S.merge({}, 30); assert.deepEqual(S.cards, {});
console.log('全部通過', JSON.stringify(count));
