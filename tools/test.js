/* 資料完整性及溫習演算法測試。用法：npm test */
const assert = require('assert'), fs = require('fs'), path = require('path');
globalThis.window = {};
const d = path.join(__dirname, '..', 'data');
for (const f of ['china', 'europe', 'china-en', 'europe-en', 'jyutping', 'geo-cn', 'geo-eu']) require(path.join(d, f + '.js'));
const { ATLAS, GEO, JYUT, EN } = window;
const count = {};
for (const k of ['cn', 'eu']) {
  const n = (count[k] = { 區域: 0, 城市: 0, 人物: 0, 地理事物: 0 }), ids = new Set();
  let r;
  for (const l of ATLAS[k].text.trim().split('\n')) {
    const p = l.slice(1).split('|');
    if (l[0] === '@') { r = p[0]; n.區域++; assert.equal(p.length, 9, l); assert(ATLAS[k].groups.includes(p[5]), l); assert(GEO[k].regions[r].d.length > 20, l); assert(JYUT[p[2]], l); assert(!ids.has(r)); ids.add(r); }
    else if (l[0] === '.') { n.城市++; assert.equal(p.length, k === 'cn' ? 4 : 5, l); assert(GEO[k].cities[`${r}:${p[1]}`], l); assert(JYUT[p[0]], l); }
    else if (l[0] === '*') { n.人物++; assert.equal(p.length, 6, l); assert('政文科'.includes(p[3]), l); assert(JYUT[p[0]], l); }
    else assert.fail(l);
  }
  for (const l of ATLAS[k].features.trim().split('\n')) { n.地理事物++; const p = l.split('|'); assert(GEO[k].feats[p[2]].d.length > 10, l); assert(JYUT[p[1]], l); }
  /* 英文內容須與中文逐行對應，且不含中文 */
  const zh = [...ATLAS[k].text.trim().split('\n'), ...ATLAS[k].features.trim().split('\n').map((l) => '~' + l)], en = EN[k].trim().split('\n');
  assert.equal(en.length, zh.length, k + ' 英文行數不符');
  let cs = [];
  zh.forEach((l, i) => {
    const a = l.slice(1).split('|'), e = en[i].slice(1).split('|'), m = `${l} ← ${en[i]}`;
    assert.equal(en[i][0], l[0], m); assert(!/[\u4e00-\u9fff]/.test(en[i]), m); assert(e[e.length - 1].length > 5, m);
    if (l[0] === '@') { cs = []; assert.equal(e[0], a[0], m); assert.equal(e.length, 3, m); }
    else if (l[0] === '.') { cs.push(a[0]); assert.equal(e.length, 1, m); }
    else if (l[0] === '*') { assert.equal(e.length, 2, m); assert(e[0] || cs.includes(a[4].replace('>', '')), '須填英文地點：' + m); }
    else { assert.equal(e[0], a[2], m); assert.equal(e.length, 2, m); }
  });
}
assert.equal(count.cn.區域, 34); assert.equal(count.eu.區域, 50);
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
S.merge({}, 30); assert.deepEqual(S.cards, {});
console.log('全部通過', JSON.stringify(count));
