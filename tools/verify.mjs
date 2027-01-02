// 以 Wikidata 核對人物生卒年。用法：node tools/verify.mjs [資料檔名…]，如 node tools/verify.mjs northam oceania
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
const require = createRequire(import.meta.url);
globalThis.window = {};
for (const f of process.argv[2] ? process.argv.slice(2) : ['china', 'europe', 'asia', 'russia', 'northam', 'oceania', 'japan', 'taiwan', 'southasia', 'mideast']) require(`../data/${f}.js`);
const people = [];
for (const k in window.ATLAS) for (const l of window.ATLAS[k].text.split('\n')) if (l[0] === '*') { const [zh, en, yr] = l.slice(1).split('|'); people.push({ zh, en, yr }); }
const q = async (names) => {
  const v = names.map((n) => JSON.stringify(n) + '@en').join(' ');
  const s = `SELECT ?n ?i (SAMPLE(?zl) AS ?z) (GROUP_CONCAT(DISTINCT STR(YEAR(?b));separator=",") AS ?bs) (GROUP_CONCAT(DISTINCT STR(YEAR(?d));separator=",") AS ?ds) WHERE { VALUES ?n {${v}} {?i rdfs:label ?n} UNION {?i skos:altLabel ?n} ?i wdt:P31 wd:Q5. OPTIONAL{?i wdt:P569 ?b} OPTIONAL{?i wdt:P570 ?d} OPTIONAL{?i rdfs:label ?zl FILTER(LANG(?zl)="zh")} } GROUP BY ?n ?i`;
  for (let t = 0; t < 4; t++) {
    try {
      const out = execFileSync('curl', ['-s', '-m', '70', '-H', 'Accept: application/sparql-results+json', '-A', 'atlas-data-check/1.0', '--data-urlencode', 'query=' + s, 'https://query.wikidata.org/sparql'], { maxBuffer: 5e7 }).toString();
      return JSON.parse(out).results.bindings;
    } catch { await new Promise((r) => setTimeout(r, 8000)); }
  }
  console.error('查詢失敗', names[0]); return [];
};
const nums = (s) => (s || '').split(',').filter(Boolean).map(Number);
const yr = (s) => { const m = s.match(/(前?)(\d+)/); return m ? (m[1] ? -1 : 1) * +m[2] : null; };
let ok = 0;
for (let i = 0; i < people.length; i += 25) {
  const part = people.slice(i, i + 25), rows = await q(part.map((p) => p.en));
  for (const p of part) {
    const c = rows.filter((r) => r.n.value === p.en).map((r) => ({ z: r.z?.value, b: nums(r.bs?.value), d: nums(r.ds?.value) }));
    const [B, D] = p.yr.split('–').map((x) => x && [yr(x), /約/.test(x) ? 12 : p.yr.includes('前') ? 1 : 0]);
    const hit = (y, a) => !y || y[0] === null || !a.length || a.some((n) => Math.abs(n - y[0]) <= y[1]);
    if (c.some((x) => hit(B, x.b) && hit(D, x.d) && (x.b.length || x.d.length))) ok++;
    else console.log(c.length ? '不符' : '無資料', p.zh, p.en, p.yr, JSON.stringify(c.slice(0, 4)));
  }
}
console.log('相符', ok, '/', people.length);
