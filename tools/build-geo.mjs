/* 由公開地圖數據生成 data/geo-cn.js、data/geo-by.js（北洋時期）、data/geo-eu.js、data/geo-eo.js（歐洲歷史地圖）及 data/jyutping.js。
   來源：Natural Earth（公有領域）；中國省界：阿里雲 DataV.GeoAtlas。
   用法：npm install && npm run geo */
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import { geoPath, geoArea, geoContains, geoDistance, geoConicEqualArea, geoAzimuthalEqualArea } from 'd3-geo';
import { topology } from 'topojson-server';
import { feature, neighbors, merge } from 'topojson-client';
import { presimplify, simplify, sphericalTriangleArea, filter, filterWeight, sphericalRingArea } from 'topojson-simplify';
import polylabelMod from 'polylabel';
const require = createRequire(import.meta.url);
const polylabel = polylabelMod.default || polylabelMod;
const { getJyutpingText } = require('to-jyutping');
const root = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const RAW = root + '/tools/raw/';
fs.mkdirSync(RAW, { recursive: true });
const NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/';
function load(name, url = NE + name + '.geojson') {
  const f = RAW + name + '.json';
  if (!fs.existsSync(f)) { console.log('下載', name); execFileSync('curl', ['-sf', '-m', '300', '-o', f, url]); }
  return JSON.parse(fs.readFileSync(f, 'utf8'));
}
globalThis.window = {};
require('../data/china.js'); require('../data/europe.js'); require('../data/beiyang.js'); require('../data/europe-old.js'); require('../data/asia.js'); require('../data/russia.js'); require('../data/soviet.js'); require('../data/northam.js'); require('../data/oceania.js'); require('../data/japan.js'); require('../data/taiwan.js'); require('../data/southasia.js'); require('../data/mideast.js');
const ATLAS = window.ATLAS;

/* d3 以順時針為外環；逐個多邊形修正方向 */
const polys = (g) => (!g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : g.type === 'GeometryCollection' ? g.geometries.flatMap(polys) : []);
/* 沿緯線劃定的長邊界（如北緯 49 度、60 度）只有兩端有點，d3 會以大圓線連接而偏離緯線，故每 0.5 度補一點。
   兩側均由西向東計算，令相鄰地區的共同邊界完全一致 */
const dense = (ring) => ring.flatMap((a, i) => {
  const b = ring[i + 1]; if (!b) return [a];
  const n = Math.ceil(Math.abs(b[0] - a[0]) / 0.5); if (n < 2 || n > 200 || Math.abs(a[1]) > 89 || Math.abs(b[1]) > 89) return [a];
  const [w, e] = a[0] < b[0] ? [a, b] : [b, a], mid = Array.from({ length: n - 1 }, (_, j) => { const t = (j + 1) / n; return [w[0] + (e[0] - w[0]) * t, w[1] + (e[1] - w[1]) * t]; });
  return [a, ...(w === a ? mid : mid.reverse())];
});
const fixWind = (g) => ({ type: 'MultiPolygon', coordinates: polys(g).filter((p) => p[0].length > 3).map((p) => p.map(dense).map((ring, i) => {
  const big = geoArea({ type: 'Polygon', coordinates: [ring] }) > 2 * Math.PI;
  return big === (i === 0) ? ring.slice().reverse() : ring;
})) });
const lines = (g) => (!g ? [] : g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []);
const parse = (k) => {
  const R = []; let r;
  for (const l of ATLAS[k].text.trim().split('\n')) {
    const p = l.slice(1).split('|');
    if (l[0] === '@') R.push((r = { id: p[0], code: p[1], zh: p[2], en: p[3], cities: [], people: [] }));
    else if (l[0] === '.') r.cities.push({ zh: p[0], en: p[1], ll: p[2].split(',').map(Number) });
    else r.people.push(p[0]);
  }
  return R;
};

const nm = (f) => [f.properties.name, f.properties.NAME, f.properties.name_en, f.properties.NAME_EN, f.properties.namealt].filter(Boolean);
const rivers = load('ne_10m_rivers_lake_centerlines').features;
const lakes = load('ne_10m_lakes').features;
const regs = load('ne_10m_geography_regions_polys').features;
const seas = load('ne_10m_geography_marine_polys').features;
const places = load('ne_10m_populated_places_simple').features;
const admin = load('ne_10m_admin_0_countries').features;

const LABEL = { he: [115.4, 38.35], nm: [111.6, 42.3], gs: [103.9, 35.9], gd: [113.6, 23.55], hi: [109.75, 19.2], tj: [117.35, 39.35], sn: [108.9, 35.6], tw: [120.95, 23.8], hk: [114.17, 22.38], mo: [113.55, 22.16],
  no: [9.2, 61.2], hr: [16.0, 45.45], ru: [44, 57.5], gb: [-1.6, 52.7], gr: [21.9, 39.4], se: [15.2, 61.5], fr: [2.6, 46.8], it: [12.4, 42.95], az: [47.7, 40.5], dk: [9.3, 56.05], nl: [5.6, 52.3], at: [14.4, 47.5] };

const bigRivers = {};
function build(k) {
  const cfg = k === 'tw'
    ? { proj: geoAzimuthalEqualArea().rotate([-120.5, -24]).clipAngle(12), box: [[118.1, 24.4], [122.2, 24.4], [120.8, 21.8], [120.5, 26.45]], ext: [-420, -140, 1420, 1420], sm: 0.02 }
    : k === 'jp'
    ? { proj: geoAzimuthalEqualArea().rotate([-137, -36]).clipAngle(40), box: [[127.6, 26], [145.9, 43.3], [141.9, 45.6]], ext: [-460, -160, 1420, 1560], sm: 0.15 }
    : k === 'na'
    ? { proj: geoAzimuthalEqualArea().rotate([100, -47]).clipAngle(75), box: [[-160.3, 21.8], [-155.5, 18.9], [-178, 51.6], [-168, 65.6], [-156, 71.4], [-92.2, 14.5], [-80.5, 25], [-52.6, 47.5], [-86.7, 21], [-70, 83.1], [-95, 81.4]], ext: [-360, -120, 1360, 1160], sm: 3 }
    : k === 'oc'
    ? { proj: geoAzimuthalEqualArea().rotate([-145, 28]).clipAngle(60), box: [[112.9, -26], [115, -34.6], [131, -11], [142.5, -10.4], [147, -43.8], [167.4, -47.4], [178.6, -37.7], [173, -34.3]], ext: [-420, -220, 1420, 1000], sm: 3 }
    : k === 'sa'
    ? { proj: geoAzimuthalEqualArea().rotate([-79, -20]).clipAngle(50), box: [[60.5, 29.5], [97.4, 28.2], [74.9, 38.5], [73.2, -0.7], [94, 6.7]], ext: [-420, -140, 1420, 1360], sm: 1.4 }
    : k === 'me'
    ? { proj: geoAzimuthalEqualArea().rotate([-44, -28]).clipAngle(50), box: [[25.6, 40], [63.4, 27.2], [34.9, 42.2], [54.5, 12.1], [24.7, 31.6]], ext: [-420, -140, 1420, 1100], sm: 1.4 }
    : k === 'ru' || k === 'su'
    ? { proj: geoAzimuthalEqualArea().rotate([-96, -58]).clipAngle(70), box: [[20, 54.5], [23, 48.5], [34, 44.4], [45, 38.5], [62.4, 35.2], [132, 42.4], [146, 43.4], [160, 51], [-170, 66], [180, 71], [104, 78], [60, 80.5], [95, 81.3], [28, 70]], ext: [-420, -140, 1420, 1100], sm: 4 }
    : k === 'as'
    ? { proj: geoAzimuthalEqualArea().rotate([-117, -21]).clipAngle(60), box: [[92, -10.6], [146, 43.5], [87.7, 49], [120, 52.3], [94.8, 5.8], [141.2, -9.2], [106, -8.6]], ext: [-420, -120, 1420, 1320] }
    : k !== 'eu' && k !== 'eo'
    ? { proj: geoConicEqualArea().parallels([25, 47]).rotate([-104.5, 0]).center([0, 36]), box: [[73, 39], [135, 48], [104, 18.1], [122, 53.6], [112, 16.8]], ext: [-520, -160, 1520, 1080], sea: 1.2e-7 }
    : { proj: geoAzimuthalEqualArea().rotate([-19, -53]).clipAngle(55), box: [[-24.5, 65], [60, 56], [33, 34.6], [26, 71.2], [50, 40], [-9.6, 38], [24, 34.4]], ext: [-520, -120, 1520, 1010] };
  const sm = cfg.sm || 1; // 比例較小的地圖可用較粗的線條
  cfg.proj.fitExtent([[0, 0], [1000, 1e6]], { type: 'MultiPoint', coordinates: cfg.box });
  /* fitExtent 會垂直置中；重設令最北點為 y=0 */
  const [tx, ty] = cfg.proj.translate();
  const top = Math.min(...cfg.box.map((c) => cfg.proj(c)[1]));
  cfg.proj.translate([tx, ty - top]);
  const P = cfg.proj, full = (c) => P(c).map((n) => +n.toFixed(2));
  const height = Math.max(...cfg.box.map((c) => P(c)[1]));
  P.clipExtent([[cfg.ext[0], cfg.ext[1]], [cfg.ext[2], cfg.ext[3]]]);
  const gp = geoPath(P).digits(2);
  const R = parse(k);

  /* 區域幾何 */
  const src = {};
  let base, dash;
  if (k === 'cn') {
    const cn = load('cn', 'https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json').features;
    for (const r of R) src[r.id] = fixWind(cn.find((f) => String(f.properties.adcode) === r.code).geometry);
    dash = cn.find((f) => f.properties.adcode === '100000_JD').geometry;
    base = admin.filter((f) => !['CHN', 'TWN', 'HKG', 'MAC'].includes(f.properties.ADM0_A3));
  } else if (k === 'by') {
    const by = JSON.parse(fs.readFileSync(root + '/tools/by-regions.json', 'utf8')).features; // 由 build-by-regions.py 生成
    for (const r of R) src[r.id] = fixWind(by.find((f) => f.properties.id === r.id).geometry);
    base = admin.filter((f) => !['CHN', 'TWN', 'HKG', 'MAC', 'MNG'].includes(f.properties.ADM0_A3));
  } else if (k === 'eo') {
    const eo = JSON.parse(fs.readFileSync(root + '/tools/eo-regions.json', 'utf8')).features; // 由 build-eo-regions.py 生成
    for (const r of R) src[r.id] = fixWind(eo.find((f) => f.properties.id === r.id).geometry);
    /* 俄羅斯及土耳其只有部分列為歷史地區，須保留底圖；其餘已完全覆蓋的國家不繪底圖 */
    const all = 'FRA MCO GBR IRL IMN GGY JEY CHE LIE SVN ESP AND PRT ITA SMR VAT HRV DNK FRO SWE NOR ISL FIN ALD EST LVA LTU UKR BLR GEO HUN SVK SRB AUT ROU MDA BIH KOS MNE BGR ALB MKD GRC CYP CYN CNM ESB WSB DEU NLD BEL LUX CZE POL'.split(' ').filter((c) => !['IMN', 'GGY', 'JEY', 'CNM'].includes(c));
    base = admin.filter((f) => !all.includes(f.properties.ADM0_A3));
  } else if (k === 'ru' || k === 'su') {
    /* 聯邦管區及蘇聯歷史地區由 build-su-regions.py 生成；克里米亞繪入烏克蘭（見下） */
    const ukr = load('ne_10m_admin_0_countries_ukr').features;
    const own = JSON.parse(fs.readFileSync(`${root}/tools/${k}-regions.json`, 'utf8')).features;
    for (const r of R) {
      const f = own.find((x) => x.properties.id === r.id);
      src[r.id] = fixWind(f ? f.geometry : { type: 'GeometryCollection', geometries: ukr.filter((x) => (r.code === 'KAZ' ? ['KAZ', 'KAB'] : [r.code]).includes(x.properties.ADM0_A3)).map((x) => x.geometry) });
    }
    const all = 'RUS UKR BLR MDA EST LVA LTU GEO ARM AZE KAZ KAB UZB TKM KGZ TJK'.split(' ');
    base = admin.filter((f) => !all.includes(f.properties.ADM0_A3));
  } else if (['na', 'oc', 'jp', 'tw', 'sa', 'me'].includes(k)) {
    /* 州、省、邦、都道府縣及南北二島由 build-state-regions.py 生成，台灣縣市由 build-tw-regions.mjs 生成 */
    const own = JSON.parse(fs.readFileSync(`${root}/tools/${k}-regions.json`, 'utf8')).features;
    for (const r of R) src[r.id] = fixWind((own.find((x) => x.properties.id === r.id) || admin.find((x) => x.properties.ADM0_A3 === r.code)).geometry);
    base = admin.filter((f) => !({ na: ['USA', 'CAN', 'MEX'], oc: ['AUS', 'NZL'], jp: ['JPN'], tw: ['TWN'], sa: ['IND', 'KAS', 'PAK', 'AFG', 'BGD', 'NPL', 'BTN', 'LKA', 'MDV'], me: R.map((r) => r.code) }[k]).includes(f.properties.ADM0_A3));
  } else if (k === 'as') {
    const get = (c) => ({ type: 'GeometryCollection', geometries: admin.filter((f) => c.includes(f.properties.ADM0_A3)).map((f) => f.geometry) });
    for (const r of R) src[r.id] = fixWind(get([r.code]));
    const mine = new Set(R.map((r) => r.code));
    base = admin.filter((f) => !mine.has(f.properties.ADM0_A3));
  } else {
    /* 克里米亞按聯合國大會第 68/262 號決議繪入烏克蘭 */
    const ukr = load('ne_10m_admin_0_countries_ukr').features;
    const get = (set, codes) => ({ type: 'GeometryCollection', geometries: set.filter((f) => codes.includes(f.properties.ADM0_A3)).map((f) => f.geometry) });
    for (const r of R) src[r.id] = fixWind(['UKR', 'RUS'].includes(r.code) ? get(ukr, [r.code]) : r.code === 'XKX' ? get(admin, ['KOS']) : r.code === 'CYP' ? get(admin, ['CYP', 'CYN', 'CNM', 'ESB', 'WSB']) : get(admin, [r.code]));
    const mine = new Set(R.map((r) => r.code).concat(['KOS', 'CYN', 'CNM', 'ESB', 'WSB']));
    base = admin.filter((f) => !mine.has(f.properties.ADM0_A3));
  }
  /* 只保留視窗附近的外圍國家 */
  base = base.map((f) => ({ type: 'Feature', geometry: fixWind(f.geometry) })).filter((f) => gp(f));
  const obj = { base: { type: 'FeatureCollection', features: base } };
  for (const r of R) obj['r_' + r.id] = { type: 'Feature', properties: {}, geometry: src[r.id] };
  let topo = topology(obj, 1e6);
  topo = presimplify(topo, sphericalTriangleArea);
  topo = simplify(topo, 4e-8 * sm);
  topo = filter(topo, filterWeight(topo, 6e-8 * sm, sphericalRingArea));

  const nb = neighbors(R.map((r) => topo.objects['r_' + r.id]));
  const col = [];
  R.map((_, i) => i).sort((a, b) => nb[b].length - nb[a].length).forEach((i) => {
    const used = nb[i].map((j) => col[j]), n = [0, 0, 0, 0, 0];
    col.forEach((c) => c !== undefined && n[c]++);
    col[i] = [0, 1, 2, 3, 4].filter((c) => !used.includes(c)).sort((a, b) => n[a] - n[b])[0] ?? 0;
  });

  const out = { w: 1000, h: Math.round(height), ext: cfg.ext, base: gp(feature(topo, topo.objects.base)), regions: {}, cities: {}, feats: {} };
  if (dash) { // 原圖形環繞方向相反，裁切後會多出整個圖框，須移除
    const [a, b, c, d] = cfg.ext; out.dash = gp(dash).replaceAll(`M${a},${b}L${c},${b}L${c},${d}L${a},${d}Z`, '');
  }
  R.forEach((r, i) => {
    let f = feature(topo, topo.objects['r_' + r.id]), d = gp(f);
    if (!d || d.length < 40) { f = { type: 'Feature', geometry: src[r.id] }; d = gp(f); }
    /* 投影後的多邊形，用以求主體範圍及標籤位置 */
    const pp = polys(f.geometry).map((p) => {
      const one = { type: 'Polygon', coordinates: p };
      return { a: gp.area(one), b: gp.bounds(one), p };
    }).filter((x) => x.a > 0).sort((a, b) => b.a - a.a);
    const main = pp.filter((x) => x.a > pp[0].a * 0.12);
    let b = [Math.min(...main.map((x) => x.b[0][0])), Math.min(...main.map((x) => x.b[0][1])), Math.max(...main.map((x) => x.b[1][0])), Math.max(...main.map((x) => x.b[1][1]))];
    const LABEL2 = { tw: { newtaipei: [121.68, 24.93], taipei: [121.55, 25.1], penghu: [119.6, 23.58], taitung: [121.02, 22.75], lienchiang: [119.95, 26.16], kinmen: [118.38, 24.45] }, jp: { tokyo: [139.35, 35.71], hokkaido: [142.9, 43.45], nagasaki: [129.85, 32.95], okinawa: [128.05, 26.6], kagoshima: [130.55, 31.75] }, na: { fl: [-81.7, 28.3], la: [-92.4, 31], mi: [-84.8, 43.6], ak: [-152.5, 65.6], hi: [-155.5, 19.6], id: [-114.5, 43.9], md: [-76.8, 39.45], bc: [-124.8, 54.6], nu: [-97.5, 64.6], nt: [-119.5, 64], nl: [-61.8, 53.6], ns: [-63.6, 45], on: [-86, 50.2], ma: [-71.9, 42.35], nj: [-74.5, 40.1], tx: [-99.2, 31.4] } }[k];
    const l = LABEL2 && LABEL2[r.id] ? full(LABEL2[r.id]) : LABEL[r.id] && !['ru', 'na', 'oc', 'jp', 'tw', 'sa', 'me'].includes(k) ? full(LABEL[r.id]) : polylabel([pp[0].p[0].map((c) => P(c)).filter(Boolean)], 0.5).slice(0, 2);
    out.regions[r.id] = { d, b: b.map((n) => +n.toFixed(1)), l: l.map((n) => +n.toFixed(1)), c: col[i] };
    for (const c of r.cities) {
      out.cities[r.id + ':' + c.en] = full(c.ll);
      const near = Math.min(...polys(src[r.id]).flatMap((p) => p[0]).map((q) => geoDistance(q, c.ll))) * 6371;
      if (!geoContains({ type: 'Feature', geometry: src[r.id] }, c.ll) && near > 4) console.log('城市不在區域內', r.zh, c.zh, near.toFixed(0) + 'km');
      const m = places.filter((q) => [q.properties.name, q.properties.nameascii, q.properties.namealt].includes(c.en)).map((q) => geoDistance(q.geometry.coordinates, c.ll) * 6371);
      if (m.length && Math.min(...m) > 25) console.log('城市座標存疑', c.zh, c.en, Math.min(...m).toFixed(0) + 'km');
    }
  });

  if (ATLAS[k].links) out.links = ATLAS[k].links.map(([id, x, y]) => [id, full([x, y])]);
  /* 湖泊、河流底圖 */
  const inView = (g) => { const d = gp(g); return d && d.length > 10 ? d : ''; };
  const simp = (g, w) => {
    let t = presimplify(topology({ x: g }, 1e6), sphericalTriangleArea);
    return feature(simplify(t, w * sm), t.objects.x);
  };
  /* Natural Earth 未收錄的日本及台灣河流及湖泊，取自 OpenStreetMap（ODbL） */
  const more = k === 'jp' || k === 'tw' ? JSON.parse(fs.readFileSync(`${root}/tools/${k}-water.json`, 'utf8')).features : [], isLake = (f) => /Polygon/.test(f.geometry.type);
  const lakesAll = [...lakes, ...more.filter(isLake)], riversAll = [...rivers, ...more.filter((f) => !isLake(f))];
  const LK = lakesAll.filter((f) => f.geometry && (f.properties.scalerank ?? 9) <= (k === 'cn' || k === 'by' ? 6 : 5));
  out.lakes = inView(simp({ type: 'GeometryCollection', geometries: LK.map((f) => fixWind(f.geometry)) }, 2e-8));
  const RV = riversAll.filter((f) => f.geometry && (f.properties.scalerank ?? 9) <= 6);
  out.rivers = inView(simp({ type: 'MultiLineString', coordinates: RV.flatMap((f) => lines(f.geometry)) }, 3e-8));

  ATLAS[k].features.trim().split('\n').forEach((l) => {
    const p = l.split('|'), kind = p[0], id = p[2], key = p[4];
    if (kind === '戰' || kind === '事') { out.feats[id] = { l: full(key.split(',').map(Number)), pt: 1 }; return; }
    const want = key.split('+');
    const o = {};
    const pts = (s) => s.trim().split(' ').map((q) => q.split(',').map(Number));
    if (kind === '山') {
      const L = pts(key).map(full);
      /* 以各段中點為接點，畫成平滑曲線 */
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2].map((v) => +v.toFixed(1)).join(',');
      o.d = 'M' + L[0].join(',') + 'L' + mid(L[0], L[1]) + L.slice(1, -1).map((q, i) => 'Q' + q.join(',') + ' ' + mid(q, L[i + 2])).join('') + 'L' + L[L.length - 1].join(','); o.line = 1;
      o.l = L[Math.floor(L.length / 2)];
      if (L.length % 2 === 0) { const a = L[L.length / 2 - 1]; o.l = [(a[0] + o.l[0]) / 2, (a[1] + o.l[1]) / 2]; }
    } else {
      o.l = full(p[5].split(',').map(Number));
      if (/^-?\d/.test(key)) {
        const L = pts(key).map(full), n = L.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2].map((v) => +v.toFixed(1)).join(',');
        o.d = 'M' + mid(L[n - 1], L[0]) + L.map((q, i) => 'Q' + q.join(',') + ' ' + mid(q, L[(i + 1) % n])).join('') + 'Z';
      } else if (kind === '河') {
        const box = k === 'as' ? { 'Han River': [126, 36, 129.6, 39] }[id] : { 'Han River': [105, 29.5, 114.6, 34.5], 'Po': [6, 44, 13, 46] }[id];
        const fs2 = riversAll.filter((f) => f.geometry && nm(f).some((n) => want.includes(n)));
        const L = fs2.flatMap((f) => lines(f.geometry)).filter((c) => !box || (c[0][0] > box[0] && c[0][0] < box[2] && c[0][1] > box[1] && c[0][1] < box[3]));
        want.forEach((w) => fs2.some((f) => nm(f).includes(w)) || console.log('缺河段', id, w));
        o.d = inView(simp({ type: 'MultiLineString', coordinates: L }, 2e-8)); o.line = 1;
      } else {
        const set = kind === '湖' ? lakesAll : kind === '海' ? seas : regs;
        const hit = set.filter((f) => f.geometry && nm(f).some((n) => want.includes(n) || (kind === '湖' && want.includes(n.replace(/ Hu$|^Lake /, '')))));
        if (!hit.length) console.log('缺圖形', id, key);
        o.d = inView(simp({ type: 'GeometryCollection', geometries: hit.map((f) => fixWind(f.geometry)) }, kind === '湖' ? 1e-8 : 6e-7));
      }
      if (!o.d) console.log('無路徑', id);
    }
    const n = (o.d.match(/[MLQ]?-?[\d.]+,-?[\d.]+/g) || []).map((s) => s.replace(/^[A-Z]/, '').split(',').map(Number)).filter((q) => q[0] > cfg.ext[0] + 1 && q[0] < cfg.ext[2] - 1);
    if (n.length) o.b = [Math.min(...n.map((q) => q[0])), Math.min(...n.map((q) => q[1])), Math.max(...n.map((q) => q[0])), Math.max(...n.map((q) => q[1]))].map((v) => +v.toFixed(1));
    out.feats[id] = o;
  });
  const past = { cn: 'by', eu: 'eo', ru: 'su' }[k];
  if (past) bigRivers[past] = ATLAS[k].features.trim().split('\n').filter((l) => l[0] === '河').map((l) => out.feats[l.split('|')[2]].d);
  if (bigRivers[k]) out.big = bigRivers[k];
  fs.writeFileSync(`${root}/data/geo-${k}.js`, `/* 由 tools/build-geo.mjs 生成，請勿手動修改 */\n(window.GEO = window.GEO || {}).${k} = ${JSON.stringify(out).replace(/"(regions|cities|feats|lakes|rivers|base|dash)":/g, '\n"$1":').replace(/},"/g, '},\n"')};\n`);
  console.log(k, 'h', out.h, (fs.statSync(`${root}/data/geo-${k}.js`).size / 1024).toFixed(0) + 'KB', 'base', out.base.length, 'rivers', out.rivers.length, 'lakes', out.lakes.length, 'regions', Object.values(out.regions).reduce((a, r) => a + r.d.length, 0), 'feats', Object.values(out.feats).reduce((a, r) => a + (r.d || '').length, 0));
  if (ATLAS[k].slices) return; // 與現代地圖共用陰影

  /* 地勢陰影：輸出反投影座標表，交由 build-relief.py 取樣 */
  P.clipExtent(null);
  const S = 2, [x0, y0, x1, y1] = cfg.ext, W = (x1 - x0) * S / 1.6 | 0, H = (y1 - y0) * S / 1.6 | 0;
  const buf = new Float32Array(W * H * 2);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = P.invert([x0 + (i + 0.5) * (x1 - x0) / W, y0 + (j + 0.5) * (y1 - y0) / H]) || [0, -89]; buf[(j * W + i) * 2] = q[0]; buf[(j * W + i) * 2 + 1] = q[1]; }
  fs.writeFileSync(`${RAW}inv-${k}-${W}x${H}.f32`, Buffer.from(buf.buffer));
}
for (const k of process.argv[2] ? process.argv[2].split(',') : ['cn', 'by', 'eu', 'eo', 'as', 'ru', 'su', 'na', 'oc', 'jp', 'tw', 'sa', 'me']) build(k);

/* 粵拼：先用個別修正，再以 to-jyutping 標註 */
const FIX = require('./jyutping-fix.js');
const J = {};
for (const k in ATLAS) {
  const add = (z) => { const s = z.replace(/（.*?）/g, ''); J[z] = FIX[z] || getJyutpingText(s).replace(/[^a-z0-9 ]/g, ' ').replace(/ +/g, ' ').trim();
    /* 譯名中的「塞」讀 sak1，「平」一律讀 ping4 */
    const ch = [...s.replace(/[·\-]/g, '')], jp = J[z].split(' ');
    if (ch.length === jp.length) J[z] = jp.map((v, i) => (ch[i] === '塞' ? 'sak1' : ch[i] === '平' ? 'ping4' : ch[i] === '克' ? 'hak1' : ch[i] === '汗' && ch[i - 1] !== '富' ? 'hon4' : v)).join(' ');
  };
  for (const r of parse(k)) { add(r.zh); r.cities.forEach((c) => add(c.zh)); r.people.forEach(add); }
  ATLAS[k].features.trim().split('\n').forEach((l) => add(l.split('|')[1]));
}
fs.writeFileSync(root + '/data/jyutping.js', '/* 由 tools/build-geo.mjs 生成 */\nwindow.JYUT = ' + JSON.stringify(J).replace(/","/g, '",\n"') + ';\n');
