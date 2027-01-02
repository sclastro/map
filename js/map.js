/* 解析內容資料，並負責地圖繪製、縮放及標註 */
(function () {
  const D = (window.DATA = { items: {} });
  let onSlow = () => {};
  const FIELDS = { 政: '政治', 文: '文化', 科: '科學' };
  const KINDS = { 山: '山脈', 河: '河流', 湖: '湖泊', 海: '海域', 地: '地形' };
  /* 北洋時期地圖另有人物類別及戰事 */
  const FIELDS_BY = { 軍: '軍人', 政: '政界及社會', 革: '革命人物' }, KINDS_BY = { 戰: '戰爭及戰役', 事: '重大事件' };
  const FIELDS_EO = { 政: '君主及政治', 軍: '軍事', 教: '宗教', 文: '文化', 科: '科學及探險' };
  D.FIELDS = FIELDS; D.KINDS = KINDS;
  D.FIELDS_EN = { 政: 'Politics', 文: 'Culture', 科: 'Science' };
  D.KINDS_EN = { 山: 'Mountains', 河: 'Rivers', 湖: 'Lakes', 海: 'Seas', 地: 'Landforms' };
  D.SETS = {
    std: { fields: [FIELDS, D.FIELDS_EN], kinds: [KINDS, D.KINDS_EN] },
    by: { fields: [FIELDS_BY, { 軍: 'Soldiers', 政: 'Politics and society', 革: 'Revolutionaries' }], kinds: [KINDS_BY, { 戰: 'Wars and battles', 事: 'Major events' }] },
  };
  D.SETS.eo = { fields: [FIELDS_EO, { 政: 'Rulers and politics', 軍: 'War', 教: 'Religion', 文: 'Culture', 科: 'Science and exploration' }], kinds: D.SETS.by.kinds };
  D.SETS.su = D.SETS.eo;
  D.MAPS = ['cn', 'by', 'eu', 'eo', 'as', 'jp', 'tw', 'ru', 'su', 'sa', 'me', 'na', 'oc'];
  D.MORE = { 'as/r/jp': 'jp', 'cn/r/tw': 'tw' }; // 另有專圖的地區
  D.PAST = { cn: 'by', eu: 'eo', ru: 'su' };
  D.SLICE = { by: 'slice', eo: 'sliceEo', su: 'sliceSu' }; // 各歷史地圖所選年份的設定名稱
  D.NOW = { by: 'cn', eo: 'eu', su: 'ru' }; // 歷史地圖所對應的現代地圖，兩者投影及地勢陰影相同
  /* 年份的英文寫法 */
  const ERA = { 春秋: 'Spring and Autumn period', 戰國: 'Warring States period', 東周: 'Eastern Zhou', 西漢: 'Western Han', 北魏: 'Northern Wei' };
  const nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  D.yearsEn = (s) => {
    if (ERA[s]) return ERA[s];
    const c = s.match(/^(約?)(前?)(\d+)世紀$/);
    if (c) return `${c[1] && 'c. '}${nth(+c[3])} century${c[2] && ' BC'}`;
    if (/在位$/.test(s)) return 'reigned ' + D.yearsEn(s.slice(0, -2));
    if (!s.includes('–')) return s.replace(/^(約?)(前?)(\d+)$/, (_, q, p, n) => `${q && 'c. '}${n}${p && ' BC'}`);
    const [a, b] = s.split('–').map((x) => ({ c: x.includes('約') ? 'c. ' : '', bc: x.includes('前'), n: x.replace(/[約前]/g, '') }));
    if (!b.n) return `born ${a.c}${a.n}`;
    if (a.n === '?') return `died ${b.c}${b.n}${b.bc ? ' BC' : ''}`;
    if (b.n === '?') return `born ${a.c}${a.n}`;
    if (a.bc && !b.bc) return `${a.c}${a.n} BC – ${b.c}AD ${b.n}`;
    return `${a.c}${a.n}–${b.c}${b.n}${b.bc ? ' BC' : ''}`;
  };
  /* 各地圖的文字資料分檔載入。未載入前只有名稱；載入後由 D.add 解析，D[k].ok 為真 */
  const NAMES = { cn: ['中國', 'China'], by: ['北洋時期', 'Warlord Era China'], eu: ['歐洲', 'Europe'], eo: ['歷史上的歐洲', 'Historical Europe'], as: ['東亞及東南亞', 'East and Southeast Asia'], sa: ['南亞', 'South Asia'], me: ['中東', 'The Middle East'], jp: ['日本', 'Japan'], tw: ['台灣', 'Taiwan'], ru: ['俄羅斯及前蘇聯各國', 'Russia and the Former Soviet States'], su: ['蘇聯', 'The Soviet Union'], na: ['北美洲', 'North America'], oc: ['澳洲及新西蘭', 'Australia and New Zealand'] };
  for (const k of D.MAPS) { D[k] = { k, zh: NAMES[k][0], en: NAMES[k][1] }; if (!D.NOW[k]) D.items['@' + k] = { t: 'm', map: k, id: '@' + k, zh: D[k].zh, en: D[k].en }; }
  D.need = (k) => LOAD(`data/text-${k}.js`, () => window.ATLAS && window.ATLAS[k] && window.EN && window.EN[k], (n) => onSlow(n)).then(() => D.add(k));
  D.all = () => Promise.all(D.MAPS.map(D.need));
  D.add = (k) => {
    if (D[k].ok) return;
    const A = window.ATLAS[k], M = Object.assign(D[k], { ok: true, zh: A.zh, en: A.en, groups: A.groups, groupsEn: A.groupsEn, ...D.SETS[D.NOW[k] ? k : 'std'], regions: [], cities: [], feats: [], people: [] });
    const E = window.EN[k].trim().split('\n'); // 英文內容，與中文逐行對應
    let r, n = 0;
    const eng = () => E[n++].slice(1).split('|');
    for (const l of A.text.trim().split('\n')) {
      const p = l.slice(1).split('|'), e = eng();
      if (l[0] === '@') {
        r = { t: 'r', map: k, key: p[0], id: `${k}/r/${p[0]}`, zh: p[2], en: p[3], ipa: p[4], group: p[5], full: p[7], info: p[8], fullEn: e[1], infoEn: e[2], cities: [], people: [] };
        if (k === 'cn' || k === 'by') r.abbr = p[6]; else r.alt = p[6];
        if (A.slices) { r.today = p[1]; r.todayEn = e[3]; }
        M.regions.push(r);
      } else if (l[0] === '.') {
        const c = { t: 'c', map: k, key: `${r.key}:${p[1]}`, id: `${k}/c/${r.key}:${p[1]}`, zh: p[0], en: k === 'cn' ? p[1].replace(/ \(.*\)$/, '') : p[1], info: p[3], infoEn: e[0], ipa: p[4] === '+' ? '' : p[4], adv: p[p.length - 1] === '+', region: r, group: r.group, cap: !r.cities.length };
        c.same = c.zh === r.zh; // 直轄市及城邦：城市與區域同名，不另出題
        r.cities.push(c); M.cities.push(c);
      } else {
        const o = { t: 'p', map: k, zh: p[0], en: p[1], years: p[2], field: p[3], active: p[4][0] === '>', place: p[4].replace('>', ''), deed: p[5], deedEn: e[1], region: r };
        o.placeEn = e[0] || r.cities.find((c) => c.zh === o.place).en;
        const y = o.years.match(/(前?)(\d+)/);
        o.y = !y ? { 春秋: -550, 戰國: -300, 東周: -400, 西漢: -50, 北魏: 500 }[o.years] : /世紀/.test(o.years) ? (y[1] ? -y[2] * 100 + 50 : y[2] * 100 - 50) : (y[1] ? -1 : 1) * y[2];
        if (o.years[0] === '?' && y) o.y -= 50;
        r.people.push(o); M.people.push(o);
      }
    }
    for (const l of A.features.trim().split('\n')) {
      const p = l.split('|'), e = eng();
      M.feats.push({ t: 'f', map: k, kind: p[0], key: p[2], id: `${k}/f/${p[2]}`, zh: p[1], en: p[2], ipa: p[3], info: p[p.length - 1], infoEn: e[1], group: M.kinds[0][p[0]], year: A.slices ? p[5] : '' });
    }
    if (A.slices) { // 各時間點的主政者
      M.sides = Object.fromEntries(Object.entries(A.sides).map(([s, v]) => { const p = v.split('|'); return [s, { zh: p[0], en: p[1], note: p[2] }]; }));
      M.slices = A.slices.map((s, i) => ({ id: s[0], zh: s.slice(1), en: window.EN[k + 'Slices'][i], who: {} }));
      for (const l of A.who.trim().split('\n')) {
        const [id, ...w] = l.split('|'); let last;
        w.forEach((v, i) => { if (v !== '=') { const [side, zh] = v.split(' '); last = { side, zh, en: zh.split('、').map((n) => window.EN[k + 'Who'][n]).join(', ') }; } M.slices[i].who[id] = last; });
      }
    }
    if (window.MORE && window.MORE[k]) { // 詳細資料：面積、人口、歷史、地理、物產、名勝
      for (const l of window.MORE[k].trim().split('\n')) { const p = l.split('|'), x = M.regions.find((q) => q.key === p[0]); x.more = { area: +p[1], pop: +p[2], year: p[3], zh: p.slice(4, 8), en: p.slice(8, 12) }; }
      /* 名次只與同類比較：美國五十州、加拿大各省、俄羅斯各區等分別排列；首都特區、墨西哥及新西蘭兩島不排 */
      const who = (r) => (k === 'na' ? (/^(dc|mx)$/.test(r.key) ? '' : r.group === '加拿大' ? 'ca' : 'us') : k === 'oc' ? (r.group === '新西蘭' ? '' : 'au') : k === 'ru' ? (r.group.startsWith('俄') ? 'ru' : 'cis') : k === 'sa' ? (r.group.startsWith('印度') ? 'in' : '') : k);
      for (const f of ['area', 'pop']) { const n = {}; for (const r of [...M.regions].sort((a, b) => b.more[f] - a.more[f])) { const w = (r.more.in = who(r)); r.more[f + 'N'] = n[w] = (n[w] || 0) + 1; } }
    }
    M.people.sort((a, b) => a.y - b.y);
    const all = [...M.regions, ...M.cities, ...M.feats, ...M.people];
    if (A.zy) { // 台灣地圖：國語注音
      const zy = Object.fromEntries(A.zy.trim().split('\n').map((l) => l.split('|')));
      for (const i of all) i.zy = zy[i.zh];
    }
    if (A.ja) { // 日本地圖：日文寫法及讀音
      const ja = Object.fromEntries(A.ja.trim().split('\n').map((l) => { const [z, k, y] = l.split('|'); return [z, { k, y }]; }));
      for (const i of all) i.ja = ja[i.zh];
    }
    /* 舊國名（日本，按區域代號）或舊地名（台灣，按名稱） */
    if (A.old) for (const l of A.old.trim().split('\n')) { const [id, z, e] = l.split('|'), x = all.find((q) => (q.t === 'r' && q.key === id) || q.zh === id); x.old = z; x.oldEn = e; }
    if (A.slices) {
      M.loose = new Set(A.loose.split(' ')); // 各自為政的類別：全圖時仍按地區標示
      M.power = {}; for (const l of A.powers.trim().split('\n')) { const [q, zh, en] = l.split('|'); M.power[q] = { zh, en }; }
      /* 每件大事所屬的時間點：取年份最接近者 */
      for (const f of M.feats) { const y = f.year.match(/\d+/g).map(Number).pop(); f.slice = M.slices.reduce((b, x, i) => (Math.abs(x.id - y) < Math.abs(M.slices[b].id - y) ? i : b), 0); f.near = (i) => (k === 'by' ? Math.abs(M.slices[i].id - y) <= 1 : i === f.slice); }
    }
    const NT = window.NATURE || {}; for (const i of M.feats) i.facts = NT[`${k}:${i.en}`] || NT[i.en];
    for (const i of all) if (window.ALIAS[i.zh] && i.t !== 'r') i.alt = window.ALIAS[i.zh];
    for (const i of [...M.regions, ...M.cities, ...M.feats]) D.items[i.id] = i;
  };

  const $ = (s) => document.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const stage = $('#stage'), world = $('#world'), marks = $('#marks'), labels = $('#labels');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const V = { k: 1, x: 0, y: 0 };
  let G, M, W = 800, H = 600, home = 1, opt = {}, set = { lang: 'both', layers: {} }, onPick = () => {}, dirty = true, shown = [];
  const MAP = (window.MAP = { get zoom() { return V.k / home; } });

  MAP.slow = (f) => { onSlow = f; };
  const need = (k) => LOAD(`data/geo-${k}.js`, () => window.GEO && window.GEO[k], (n) => onSlow(n));

  /* 地圖數據有範圍，外緣以漸變淡入海色，避免陸地突然截斷 */
  const edges = ([a, b, c, d]) => {
    const n = 110, o = 40, r = (id, x1, y1, x2, y2, x, y, w, h) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop class="fade" offset=".3"/><stop class="fade" offset="1" stop-opacity="0"/></linearGradient><rect class="veil" x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id})"/>`;
    const w = c - a + 2 * o, h = d - b + 2 * o, m = n + o;
    return r('e1', 0, 0, 0, 1, a - o, b - o, w, m) + r('e2', 0, 1, 0, 0, a - o, d - n, w, m) + r('e3', 0, 0, 1, 0, a - o, b - o, m, h) + r('e4', 1, 0, 0, 0, c - n, b - o, m, h);
  };
  MAP.load = async function (k) {
    if (M && M.k === k) return;
    await Promise.all([need(k), D.need(k)]);
    const root = (n) => D.NOW[n] || n, keep = G && root(M.k) === root(k); // 現代與歷史地圖切換時保留視角
    G = window.GEO[k]; M = D[k];
    const e = G.ext;
    const big = (G.big || M.feats.filter((f) => f.kind === '河').map((f) => G.feats[f.key].d)).map((d) => `<path class="big" d="${d}"/>`).join('');
    world.innerHTML = `<path class="base" d="${G.base}"/>` + M.regions.map((r) => `<path class="reg c${G.regions[r.key].c}" data-id="${r.id}" d="${G.regions[r.key].d}"><title>${esc(r.zh)} ${esc(r.en)}</title></path>`).join('') +
      (M.slices ? `<defs><pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V9"/></pattern></defs>` + M.regions.filter((r) => M.slices.some((s) => /^(zi|wai|x)/.test(s.who[r.key].side))).map((r) => `<path class="hatch" data-of="${r.key}" d="${G.regions[r.key].d}"/>`).join('') : '') +
      `<image class="relief" href="${FILE(`img/relief-${root(k)}.webp`)}" x="${e[0]}" y="${e[1]}" width="${e[2] - e[0]}" height="${e[3] - e[1]}" preserveAspectRatio="none"/>` + (M.slices ? '<path class="pow"/>' : '') +
      `<path class="lakes" d="${G.lakes}"/><path class="rivers" d="${G.rivers}"/>${big}` + (G.dash ? `<path class="dash" d="${G.dash}"/>` : '') + edges(e) + '<g id="fx"></g>';
    world.classList.toggle('old', !!M.slices);
    const all = !keep || aim === MAP.home; aim = all ? MAP.home : null; paint(); size(); jump(all ? whole() : { ...V });
  };
  /* 歷史地圖：按所選時間點的勢力着色 */
  const at = () => set[D.SLICE[M.k]], now = () => M.slices && M.slices[at()];
  /* 由各區圖形找出相鄰地區的共同邊界。兩區共用的線段，座標完全相同 */
  function borders() {
    if (G.arcs) return G.arcs;
    const ks = Object.keys(G.regions), own = new Map(), rings = [], arcs = new Map();
    ks.forEach((id, i) => { for (const r of G.regions[id].d.split('Z')) if (r) { const p = r.slice(1).split('L'), x = p.map((v) => parseFloat(v)); if (Math.max(...x) - Math.min(...x) > 10) rings.push([i, p]); } }); // 略去細小的飛地
    const key = (a, b) => (a < b ? a + ' ' + b : b + ' ' + a);
    for (const [i, r] of rings) r.forEach((a, n) => { const q = key(a, r[(n + 1) % r.length]), o = own.get(q); if (o === undefined) own.set(q, [i, -1]); else if (o[0] !== i) o[1] = i; });
    for (const [i, r] of rings) {
      let last = '';
      r.forEach((a, n) => {
        const b = r[(n + 1) % r.length], o = own.get(key(a, b));
        if (o[0] !== i || o[1] < 0) { last = ''; return; }
        const w = o.join(); arcs.set(w, (arcs.get(w) || '') + (w === last ? 'L' + b : `M${a}L${b}`)); last = w;
      });
    }
    return (G.arcs = [...arcs].map(([w, d]) => { const [a, b] = w.split(',').map((n) => ks[n]); return { a, b, d }; }));
  }
  const apart = (s, a, b) => s.who[a].side !== s.who[b].side || M.loose.has(s.who[a].side);
  /* 每個勢力的連續範圍，以及可容納最大名稱的位置 */
  function powers() {
    const s = now(), lang = `${set.lang}${set.ui}`, id = at() + lang;
    G.pw = G.pw || {}; if (G.pw[id]) return G.pw[id];
    const ks = Object.keys(G.regions), left = new Set(ks), out = [], S = 2, w = Math.ceil(G.w / S), h = Math.ceil(G.h / S);
    if (!G.grid) { // 把各區以不同顏色畫於小畫布，以便查知每點屬於何區
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d', { willReadFrequently: true }); x.scale(1 / S, 1 / S);
      ks.forEach((k, i) => { x.fillStyle = `rgb(${i + 1},${(i * 37 + 11) % 256},${255 - i})`; x.fill(new Path2D(G.regions[k].d)); });
      const p = x.getImageData(0, 0, w, h).data; G.grid = new Uint8Array(w * h);
      for (let n = 0; n < w * h; n++) { const i = p[n * 4] - 1; if (i >= 0 && p[n * 4 + 1] === (i * 37 + 11) % 256 && p[n * 4 + 2] === 255 - i) G.grid[n] = i + 1; }
      for (let n = w + 1; n < w * h - w - 1; n++) if (!G.grid[n]) { const v = [n - 1, n + 1, n - w, n + w].map((m) => G.grid[m]).filter(Boolean); if (v.length > 2) G.grid[n] = v[0]; } // 補回邊界上因反鋸齒而遺漏的點
    }
    const most = {};
    for (const k of ks) {
      if (!left.delete(k) || M.loose.has(s.who[k].side)) continue;
      const side = s.who[k].side, comp = [k];
      for (const c of comp) for (const e of borders()) { const o = e.a === c ? e.b : e.b === c ? e.a : ''; if (o && left.has(o) && s.who[o].side === side) { left.delete(o); comp.push(o); } }
      const b = comp.map((c) => G.regions[c].b), x0 = Math.max(0, Math.min(...b.map((v) => v[0])) / S | 0), y0 = Math.max(0, Math.min(...b.map((v) => v[1])) / S | 0), W1 = Math.min(w, Math.ceil(Math.max(...b.map((v) => v[2])) / S)) - x0, H1 = Math.min(h, Math.ceil(Math.max(...b.map((v) => v[3])) / S)) - y0;
      const own = new Uint8Array(256), T = new Uint32Array((W1 + 1) * (H1 + 1)); comp.forEach((c) => { own[ks.indexOf(c) + 1] = 1; });
      for (let y = 0; y < H1; y++) for (let x = 0, r = 0; x < W1; x++) { r += own[G.grid[(y + y0) * w + x + x0]]; T[(y + 1) * (W1 + 1) + x + 1] = T[y * (W1 + 1) + x + 1] + r; }
      const nm = M.power[side + '@' + s.id] || M.power[side] || M.sides[side], area = T[T.length - 1];
      const l = tags({ t: 'w', zh: nm.zh, en: nm.en }, 1, 0), ratio = Math.max(...l.map((q) => q.w)) / l.reduce((a, q) => a + q.h, 0);
      /* 以逐步放大的方框掃描全範圍，找出大致在領土內的最大方框 */
      let best = 1.2, c = G.regions[k].l.map((v) => v / S);
      const fits = (x, y, z) => { const a = Math.round(x - z * ratio / 2), d = Math.round(x + z * ratio / 2), e = Math.round(y - z / 2), f = Math.round(y + z / 2); if (a < 0 || e < 0 || d > W1 || f > H1) return false; const n = W1 + 1; return T[f * n + d] - T[e * n + d] - T[f * n + a] + T[e * n + a] >= (d - a) * (f - e) * 0.93; };
      for (let y = 1; y < H1; y += 2) for (let x = 1; x < W1; x += 2) if (fits(x, y, best * 1.04)) { do best *= 1.04; while (fits(x, y, best * 1.04)); c = [x + x0, y + y0]; }
      const q = { i: { t: 'w', id: 'w/' + side, zh: nm.zh, en: nm.en }, p: [c[0] * S, c[1] * S], room: best * S / l.reduce((a, v) => a + v.h, 0), area, side };
      out.push(q); if (!most[side] || most[side].area < area) most[side] = q;
    }
    out.forEach((q) => { q.main = most[q.side] === q; });
    return (G.pw[id] = out);
  }
  function paint() {
    const s = now(); if (!s) return;
    world.querySelectorAll('.reg').forEach((p) => { p.setAttribute('class', p.getAttribute('class').replace(/\b(c\d|s-\w+)\b/, 's-' + s.who[D.items[p.dataset.id].key].side)); });
    world.querySelector('.pow').setAttribute('d', borders().filter((e) => apart(s, e.a, e.b)).map((e) => e.d).join(''));
    world.querySelectorAll('.hatch').forEach((p) => { p.style.display = /^(zi|wai|x)/.test(s.who[p.dataset.of].side) ? '' : 'none'; });
  }

  const slim = matchMedia('(max-width:900px)'); // 手機、摺機及平板
  let foot = 78, head = 0; // 底部及頂部控制項所佔高度
  MAP.refit = (all) => { size(); if (all) MAP.home(); else if (aim === MAP.home) jump(whole()); };
  function size() {
    cv = null;
    const b = stage.getBoundingClientRect(), t = Math.max($('#tools').offsetHeight, $('#time').offsetHeight); W = b.width || W; H = b.height || H;
    foot = t ? Math.max(slim.matches ? 0 : 78, t + (slim.matches ? 22 : 36)) : 14; head = !slim.matches || !M ? 0 : /^e/.test(M.k) ? (W > 600 ? 14 : 52) : W > 600 ? 0 : 34;
    if (G) home = Math.max(0.06, Math.min((W - 16) / G.w, (H - foot - head) / G.h));
  }
  /* 全圖：預留底部工具列的位置 */
  const whole = () => ({ k: home, x: (W - G.w * home) / 2, y: head + (slim.matches ? 4 : 14) + (H - foot - head - G.h * home) / 2 });
  function fitBox(b, pad, maxZ = 16) {
    const w = Math.max(b[2] - b[0], 1), h = Math.max(b[3] - b[1], 1);
    const k = Math.min(maxZ * home, Math.max(home * 0.9, Math.min(W / w, H / h) * pad));
    return { k, x: W / 2 - k * (b[0] + b[2]) / 2, y: H / 2 - k * (b[1] + b[3]) / 2 };
  }
  function clamp() {
    V.k = Math.max(home * 0.7, Math.min(home * 28, V.k));
    const e = G.ext, m = 0.5; // 令地圖不致完全移出畫面
    V.x = Math.min(W * m - e[0] * V.k, Math.max(W * (1 - m) - e[2] * V.k, V.x));
    V.y = Math.min(H * m - e[1] * V.k, Math.max(H * (1 - m) - e[3] * V.k, V.y));
  }
  let anim = 0;
  const halt = () => { cancelAnimationFrame(anim); labels.classList.remove('dim'); };
  function jump(t) { halt(); Object.assign(V, t); clamp(); dirty = true; draw(); }
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let aim = null, instant = false; // aim：重做最近一次對焦，供畫面尺寸改變時使用
  function fly(t) {
    if (instant || calm.matches || document.hidden) return jump(t);
    cancelAnimationFrame(anim);
    const out = t.k < V.k * 0.8; labels.classList.toggle('dim', out); // 縮小時名稱會擠在一起，移動期間先隱去
    const a = { ...V }, t0 = performance.now(), ms = 550;
    /* 以畫面中心及縮放倍數的對數作插值，移動較自然 */
    const ca = [(W / 2 - a.x) / a.k, (H / 2 - a.y) / a.k], cb = [(W / 2 - t.x) / t.k, (H / 2 - t.y) / t.k];
    const step = (now) => {
      const u = Math.min(1, (now - t0) / ms), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      const k = Math.exp(Math.log(a.k) + (Math.log(t.k) - Math.log(a.k)) * e);
      const f = Math.abs(t.k - a.k) < 1e-6 ? e : (1 / a.k - 1 / k) / (1 / a.k - 1 / t.k);
      V.k = k; V.x = W / 2 - k * (ca[0] + (cb[0] - ca[0]) * f); V.y = H / 2 - k * (ca[1] + (cb[1] - ca[1]) * f);
      if (u === 1) clamp();
      dirty = u === 1; if (dirty) labels.classList.remove('dim'); draw();
      if (u < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  const boxOf = (i) => {
    if (i.t === 'r') return G.regions[i.key].b;
    if (i.t === 'c') { const p = G.cities[i.key]; return [p[0], p[1], p[0], p[1]]; }
    const f = G.feats[i.key]; return f.b || [f.l[0], f.l[1], f.l[0], f.l[1]];
  };
  const grow = (b, n) => { const w = b[2] - b[0], h = b[3] - b[1], s = Math.max(n, 0); return [b[0] - w * s, b[1] - h * s, b[2] + w * s, b[3] + h * s]; };
  const minBox = (b, s) => { const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, w = Math.max(s, b[2] - b[0]) / 2, h = Math.max(s, b[3] - b[1]) / 2; return [cx - w, cy - h, cx + w, cy + h]; };
  MAP.home = () => { aim = MAP.home; fly(whole()); };
  MAP.group = (name) => { aim = () => MAP.group(name); const bs = M.regions.filter((r) => r.group === name).map(boxOf); fly(fitBox([Math.min(...bs.map((b) => b[0])), Math.min(...bs.map((b) => b[1])), Math.max(...bs.map((b) => b[2])), Math.max(...bs.map((b) => b[3]))], 0.92)); };
  MAP.focus = (i) => {
    aim = () => MAP.focus(i);
    if (i.t === 'r') fly(fitBox(minBox(boxOf(i), 14), 0.8));
    else if (i.t === 'c') { const r = minBox(boxOf(i.region), 26), c = G.cities[i.key], w = Math.min(90, (r[2] - r[0]) * 0.75), h = Math.min(90, (r[3] - r[1]) * 0.75); fly(fitBox([c[0] - w / 2, c[1] - h / 2, c[0] + w / 2, c[1] + h / 2], 0.95)); }
    else fly(fitBox(minBox(boxOf(i), 60), 0.72));
  };
  /* 測驗時顯示周邊環境，以免失去方位 */
  MAP.context = (i) => {
    aim = () => MAP.context(i);
    const e = [-30, -30, G.w + 30, G.h + 30];
    let b = i.t === 'c' ? minBox(grow(boxOf(i.region), 0.25), 150) : minBox(grow(boxOf(i), 0.6), i.t === 'f' && i.kind === '湖' ? 220 : i.year ? 260 : 330);
    b = [Math.max(b[0], e[0]), Math.max(b[1], e[1]), Math.min(b[2], e[2]), Math.min(b[3], e[3])];
    if (i.t === 'c') { const [x, y] = G.cities[i.key], m = 20; b = [Math.min(b[0], x - m), Math.min(b[1], y - m), Math.max(b[2], x + m), Math.max(b[3], y + m)]; } // 離島城市可在區域主體以外
    fly(fitBox(b, 0.98, 9));
  };
  MAP.zoomBy = (f, cx = W / 2, cy = H / 2, soft) => { aim = null; const k = Math.max(home * 0.7, Math.min(home * 28, V.k * f)), g = k / V.k, t = { k, x: cx - (cx - V.x) * g, y: cy - (cy - V.y) * g }; soft ? fly(t) : jump(t); };

  /* o: { sel, group, hot, quiz, only, nature }；nature：正在看「山川」列表，山川湖海的名稱優先顯示 */
  MAP.show = function (o) {
    cv = null;
    opt = o || {};
    const sel = opt.sel, reg = sel && (sel.t === 'c' ? sel.region : sel.t === 'r' ? sel : null);
    world.classList.toggle('focus', !!(reg || opt.group) && !opt.quiz);
    world.querySelectorAll('.reg').forEach((p) => {
      const r = D.items[p.dataset.id];
      p.classList.toggle('sel', r === reg && !opt.quiz);
      p.classList.toggle('in', reg ? r === reg : r.group === opt.group);
      p.classList.toggle('hot', opt.hot === r);
      const t = p.querySelector('title'); t.textContent = opt.quiz ? '' : `${r.zh} ${r.en}`;
    });
    const f = (opt.hot && opt.hot.t === 'f' && opt.hot) || (sel && sel.t === 'f' && sel);
    $('#fx').innerHTML = f && !G.feats[f.key].pt ? `<path class="fe ${G.feats[f.key].line ? 'ln' : ''} ${f.kind === '山' ? 'mt' : ''} ${opt.hot ? 'hot' : ''}" d="${G.feats[f.key].d}"/>` : '';
    $('main').classList.toggle('quiz', !!opt.quiz);
    document.body.classList.toggle('quiz', !!opt.quiz);
    dirty = true; draw();
  };
  MAP.config = function (s) {
    cv = null;
    set = s;
    world.classList.toggle('noriver', s.layers.河 === false);
    world.classList.toggle('norelief', s.layers.山 === false);
    dirty = true; if (G) { paint(); draw(); }
  };
  MAP.pick = (f) => { onPick = f; };
  MAP.redraw = () => { dirty = true; if (G) draw(); };
  /* 各圖層在目前比例是否尚未顯示，供圖層按鈕註明「放大後顯示」 */
  const FROM = { 城: 1.9, 山: 1.15, 地: 1.25, 戰: 1.2 }, SPLIT = 1.4; // SPLIT：歷史地圖由勢力改為標示地區的比例
  let onFar = () => {}, farNow = '';
  MAP.far = (k) => !!G && !opt.sel && !opt.group && !(opt.nature && k !== '城') && V.k / home < (FROM[k] || 0);
  MAP.watch = (f) => { onFar = f; };

  const wide = (s, px) => [...s].reduce((a, c) => a + (c.charCodeAt(0) > 0x2e00 ? 1.08 : 0.53), 0) * px;
  /* 一個標籤的各行文字：名稱、另一語言的名稱、歷史地圖的主政者 */
  function tags(i, px, z, on, short) {
    const go = i.t === 'm' || (i.t === 'r' && i.map !== M.k) ? ' ›' : '', zh = i.zh.replace(/（.*）/, ''), en = i.en.replace(/ \(.*\)/, ''), lang = opt.only ? 'both' : short && set.lang === 'both' ? (set.ui === 'en' ? 'en' : 'zh') : set.lang, F = opt.only ? 1 : big(), out = [];
    const w = M.slices && i.t === 'r' && !opt.only && set.layers.主 !== false && now().who[i.key], min = px > 5 ? 12.5 * F : 0;
    const put = (t, p, c, sp = 0) => out.push({ t, px: p, c, w: wide(t, p) * (/^[rw] en/.test(c) ? 1.12 : 1) + [...t].length * sp * p, h: p * (out.length ? 1.05 : 1.24) });
    const ls = i.t === 'w' ? 0.14 : i.t === 'r' || i.t === 'm' ? 0.06 : i.kind === '地' ? 0.22 : 0;
    if (lang === 'en') put(en + go, px * 1.05, `${i.t} en`, i.t === 'w' ? 0.14 : 0); else put(zh + go, px, i.t, ls);
    const e = Math.max(min, px * (i.t === 'w' ? 0.7 : 0.8));
    if (lang === 'both' && (!w || z > 2.2 || on) && !(i.t === 'w' && W < 700 && px > 1)) put(en, e, 'en');
    if (w) { const wEn = lang === 'en' || (lang === 'both' && set.ui === 'en'); put(wEn ? w.en.replace(/ \(.*?\)/, '') : w.zh.replace(/（.*?）/g, ''), e, wEn ? 'who en' : 'who'); }
    return out;
  }
  const big = () => (set.big ? 1.3 : 1);
  /* 山川湖海可標示名稱的各點：線狀者沿線均分，面狀者取範圍之內的格點；近原標示點者優先 */
  function spotsOf(f) {
    if (f.at) return f.at;
    const [lx, ly] = f.l, parts = f.d.split('M').slice(1).map((t) => t.split(/[LQZ ]+/).map((v) => v.split(',').map(Number)).filter((v) => v.length === 2 && v.every(Number.isFinite))), out = [];
    if (f.line) for (const p of parts) {
      const at = [0]; for (let n = 1; n < p.length; n++) at.push(at[n - 1] + Math.hypot(p[n][0] - p[n - 1][0], p[n][1] - p[n - 1][1]));
      const all = at[at.length - 1]; for (let q = 1, n = 0; q < 24; q++) { while (at[n] < all * q / 24) n++; if (n && p[n]) { const u = (all * q / 24 - at[n - 1]) / (at[n] - at[n - 1]); out.push([p[n - 1][0] + (p[n][0] - p[n - 1][0]) * u, p[n - 1][1] + (p[n][1] - p[n - 1][1]) * u]); } }
    } else {
      const [x0, y0, x1, y1] = f.b, N = 13;
      for (let a = 1; a < N; a++) for (let c = 1; c < N; c++) {
        const x = x0 + (x1 - x0) * a / N, y = y0 + (y1 - y0) * c / N; let hit = false;
        for (const p of parts) for (let n = 0, m = p.length - 1; n < p.length; m = n++) if ((p[n][1] > y) !== (p[m][1] > y) && x < (p[m][0] - p[n][0]) * (y - p[n][1]) / (p[m][1] - p[n][1]) + p[n][0]) hit = !hit;
        if (hit) out.push([x, y]);
      }
    }
    return (f.at = [f.l, ...out.sort((a, b) => Math.hypot(a[0] - lx, a[1] - ly) - Math.hypot(b[0] - lx, b[1] - ly))]);
  }
  const LAY = { 戰: '戰', 事: '戰', 海: '海', 湖: '海', 河: '河', 山: '山', 地: '地' };
  function choose() {
    const z = V.k / home, list = [], sel = opt.sel || opt.hot, L = set.layers, reg = sel && (sel.t === 'c' ? sel.region : sel.t === 'r' ? sel : null), F = big();
    /* r：由標記至文字的距離；0 表示文字置於該點之上 */
    const add = (i, p, pr, px, r) => list.push({ i, p, pr, px: opt.only ? px : px * F, r: r || 0 });
    if (opt.quiz) return [];
    if (opt.only) { const i = opt.only; add(i, i.t === 'c' ? G.cities[i.key] : i.t === 'r' ? G.regions[i.key].l : G.feats[i.key].l, 1e9, 20, i.t === 'c' || i.year ? 9 : 0); return list; }
    if (opt.nature) return M.feats.filter((f) => L[LAY[f.kind]] !== false).map((f, n) => ({ i: f, p: G.feats[f.key].l, pr: -M.feats.filter((x) => x.kind === f.kind).indexOf(f) - (f.kind === '湖' || f.kind === '地' ? 1.5 : 0) + (f.kind === '海' ? 100 : 0), px: 14 * F, r: 0 })).sort((a, b) => b.pr - a.pr);
    /* 歷史地圖的全圖只標示勢力，放大或選取後才列出地區 */
    const whose = M.slices && z < SPLIT && !sel && !opt.group;
    /* 蘇聯圖幅員太廣，細小的共和國待放大後才標示，以免名稱落在鄰國之上 */
    if (whose) for (const q of powers()) { const px = q.room * V.k; if (px > 12.5 * F || (q.main && (M.k !== 'su' || px > 4.6))) list.push({ i: q.i, p: q.p, pr: 5000 + q.area, px: Math.max(13.5 * F, Math.min(27 * F, px)), r: 0 }); }
    for (const r of M.regions) {
      if (whose && !M.loose.has(now().who[r.key].side)) continue;
      const g = G.regions[r.key], sz = Math.sqrt((g.b[2] - g.b[0]) * (g.b[3] - g.b[1])) * V.k;
      if (r === sel && z > 3 && r.cities.length > 1 && L.城 !== false) continue;
      if (z < 9 || r !== reg) if (sz > 34 || z > 2.2 || r === sel) add(r, g.l, (r === sel ? 1e8 : 1000) + sz, Math.max(13.5, Math.min(22, 11 + sz / 28)));
    }
    /* 鄰近地區的名稱，點選後轉至該地圖 */
    for (const [id, p] of G.links || []) if (D.items[id]) add(D.items[id], p, id[0] === '@' ? 990 : 890, id[0] === '@' ? 20 : 14);
    if (L.城 !== false) for (const c of M.cities) {
      const mine = c.region === reg;
      if (c.same && c !== sel) continue;
      if (c === sel || mine || (c.cap && z > FROM.城) || z > (c.adv ? 6 : 3.4)) add(c, G.cities[c.key], c === sel ? 1e9 : (mine ? 5e5 : 900) + (c.cap ? 300 : c.adv ? -100 : 0), c === sel ? 17 : 14, c === sel ? 8 : c.cap ? 5 : 4);
    }
    const minZ = { 海: 0.7, 山: FROM.山, 河: 1.35, 湖: 1.7, 地: FROM.地, 戰: FROM.戰, 事: FROM.戰 };
    for (const f of M.feats) {
      if (f !== sel && (L[LAY[f.kind]] === false || z < minZ[f.kind] || (f.year && !f.near(at())))) continue;
      add(f, G.feats[f.key].l, f === sel ? 1e9 : { 戰: 1190, 事: 1180, 海: 3000, 山: 950, 河: 940, 湖: 930, 地: 920 }[f.kind], f === sel ? 19 : 14, f.year ? (f === sel ? 11 : 8) : 0);
    }
    return list.sort((a, b) => b.pr - a.pr);
  }
  /* 地圖上的控制項所佔範圍，文字不應置於其下 */
  let cv = null; // 量度一次後暫存，版面或內容改變時重新量度
  function covers() {
    if (cv) return cv.slice();
    const s = stage.getBoundingClientRect();
    cv = ['#era', '#crumb', '#more', '#zoom', '#time', '#lang', '#layers'].map((q) => $(q).getBoundingClientRect()).filter((b) => b.width).map((b) => [b.left - s.left - 2, b.top - s.top - 2, b.right - s.left + 2, b.bottom - s.top + 2]);
    return cv.slice();
  }
  function draw() {
    world.setAttribute('transform', `translate(${V.x.toFixed(2)},${V.y.toFixed(2)}) scale(${V.k.toFixed(5)})`);
    if (dirty) {
      const z = V.k / home, used = opt.quiz ? [] : covers(), over = (l, b) => l.some((u) => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]);
      world.style.setProperty('--rl', Math.max(0.3, Math.min(1, 1.25 - z / 10)).toFixed(2)); // 放大後地勢陰影較粗糙，逐步調淡
      shown = [];
      const dots = [], miss = [], place = (q, p) => ({ ...q, p, x: p[0] * V.k + V.x, y: p[1] * V.k + V.y }), inside = (q) => q.x > -60 && q.y > -30 && q.x < W + 60 && q.y < H + 30;
      const all = choose().map((q) => {
        if (q.i.t !== 'f' || q.r || opt.only) return place(q, q.p);
        const at = spotsOf(G.feats[q.i.key]).map((p) => place(q, p)).filter(inside);
        return at.length ? { ...at[0], at } : place(q, q.p);
      }).filter(inside);
      const mine = (i) => { const s = opt.sel; return s && (i === s || (i.t === 'c' && i.region === (s.t === 'c' ? s.region : s))); };
      const spots = all.filter((q) => q.r && (q.i.year || q.i.cap || mine(q.i))).map((q) => ({ i: q.i, b: [q.x - 5, q.y - 5, q.x + 5, q.y + 5] }));
      for (const q of all) {
        const { i, r } = q, on = i === opt.sel || !!opt.only;
        let { x, y } = q, l, w, h, first, p, box;
        const fit = (px, short) => {
        l = tags(i, px, z, on, short); w = Math.max(...l.map((v) => v.w)) / 2 + 3; h = l.reduce((a, v) => a + v.h, 0); first = i.t === 'w' ? h / 2 : l[0].h / 2;
        /* 候選位置：標記的上、右、下、左；地區名稱則可在本區範圍內稍為移動 */
        let c;
        if (r) c = [[0, -r - h + 1, 0], [r + 1 + w, -h / 2, 1], [0, r, 0], [-r - 1 - w, -h / 2, -1]];
        else {
          c = [[0, -first, 0]];
          const b = i.t === 'r' && i.map === M.k && G.regions[i.key].b;
          if (b) { const mx = (b[2] - b[0]) * V.k * 0.22, my = (b[3] - b[1]) * V.k * 0.24; for (const [dx, dy] of [[0, -0.6], [0, 0.6], [0.5, 0], [-0.5, 0], [0, -1], [0, 1], [0.5, -1], [-0.5, -1], [0.5, 1], [-0.5, 1]]) if (Math.abs(dx * w) <= mx && Math.abs(dy * h) <= my) c.push([dx * w, dy * h - first, 0]); }
          if (q.at) for (const dy of [-0.75, 0.75]) c.push([0, dy * h - first, 0]); // 緊貼標示點的上方或下方
          if (i.t === 'w') for (const [dx, dy] of [[0, -0.5], [0, 0.5], [0.3, 0], [-0.3, 0], [0, -0.9], [0, 0.9], [0.6, 0], [-0.6, 0], [0.5, 0.6], [-0.5, 0.6], [0.5, -0.6], [-0.5, -0.6]]) c.push([dx * w, dy * h - first, 0]);
          c = c.map(([dx, dy, a]) => { const X = x + dx, m = Math.max(w + 2, Math.min(W - w - 2, X)); return [Math.abs(m - X) < 46 ? dx + m - X : dx, dy, a]; }); // 避免被畫面邊緣裁去
        }
        box = ([dx, dy]) => [x + dx - w, y + dy, x + dx + w, y + dy + h];
        const rest = spots.filter((s) => s.i !== i).map((s) => s.b);
        p = c.find((v) => { const b = box(v); return !over(used, b) && !over(rest, b) && b[0] > -1 && b[2] < W + 1 && b[1] > -1 && b[3] < H + 1; });
        if (!p && on && !q.at) p = c[0];
        };
        fit(q.px);
        /* 原標示點沒有空位：沿河流、山脈或在水域範圍內另覓位置，再不行則只寫一種語言 */
        if (!p && q.at) find: for (const short of [false, true]) for (const a of q.at) { x = a.x; y = a.y; fit(q.px * (short ? 0.93 : 1), short); if (p) { q.p = a.p; break find; } }
        if (!p && on) { ({ x, y } = q); fit(q.px); p = p || [0, -first, 0]; }
        if (!p && opt.nature) miss.push(q);
        if (!p && i.t === 'w') for (const f of [0.8, 0.65, 0.5]) if (!p && q.px * f > 13) fit(q.px * f);
        if (!p && i.t === 'w' && q.px > 13.5) fit(13.5 * big());
        const dot = [x - r + 1, y - r + 1, x + r - 1, y + r - 1];
        if (r && (p || i.year || mine(i)) && (on || !over(used, dot))) { dots.push(q); used.push(dot); } else if (r) p = null;
        if (!p) continue;
        used.push(box(p));
        let v = p[1];
        const tx = (p[2] ? p[0] - p[2] * (w - 3) : p[0]).toFixed(1), an = p[2] ? `text-anchor:${p[2] > 0 ? 'start' : 'end'};` : '';
        q.svg = `<g class="${i.t === 'f' ? 'f' + i.kind : ''} ${on ? 'on' : ''}">${l.map((t, n) => { const Y = v + (n ? t.px * 0.78 : t.px * 0.98); v += t.h; return `<text class="${t.c}" x="${tx}" y="${Y.toFixed(1)}" style="${an}font-size:${t.px.toFixed(1)}px">${esc(t.t)}</text>`; }).join('')}</g>`;
        shown.push(q);
      }
      labels.innerHTML = shown.map((q) => q.svg).join('');
      shown.forEach((q, n) => { q.el = labels.children[n]; });
      /* 城市圓點、細小國家的標記，以及測驗目標的圓圈 */
      const mk = [], t = opt.hot;
      const put = (p, s) => mk.push({ p, s });
      if (!opt.quiz) for (const r of M.regions) { const b = G.regions[r.key].b; if ((b[2] - b[0]) * V.k < 9 && r !== opt.sel) put(G.regions[r.key].l, `<g data-id="${r.id}"><circle class="hit" r="15"/><circle class="tiny" r="4.5"/></g>`); }
      if (opt.quiz && t && t.t === 'c') for (const c of M.cities) if (c !== t && z > 1.5 && (!c.adv || t.adv)) put(G.cities[c.key], '<g><circle class="dot" r="3"/></g>');
      miss.forEach((q) => put(q.p, `<g data-id="${esc(q.i.id)}"><title>${esc(q.i.zh)} ${esc(q.i.en)}</title><circle class="hit" r="12"/><circle class="tiny n" r="4"/></g>`)); // 太密而未能寫上名稱者，仍以小點標示
      dots.forEach((q) => put(q.p, q.i.year ? `<g data-id="${esc(q.i.id)}"><circle class="hit" r="15"/><path class="war ${q.i.kind === '事' ? 'ev' : ''} ${q.i === opt.sel ? 'on' : ''}" d="${q.i.kind === '事' ? 'M0 -7L7 0L0 7L-7 0Z' : 'M-6 -6L6 6M6 -6L-6 6'}"/></g>` : `<g data-id="${esc(q.i.id)}"><circle class="hit" r="15"/><circle class="dot ${q.i.cap ? 'cap' : ''} ${q.i === opt.sel || opt.only ? 'on' : ''}" r="${q.i === opt.sel || opt.only ? 7 : q.i.cap ? 4.6 : 3.6}"/></g>`));
      if (t) {
        const b = boxOf(t);
        if (t.t === 'c') put(G.cities[t.key], '<g><circle class="ring" r="14"/><circle class="dot on" r="8"/></g>');
        else if (t.year) put([b[0], b[1]], '<g><circle class="ring" r="20"/><circle class="dot on" r="10"/><path class="aim" d="M-4 -4L4 4M4 -4L-4 4"/></g>');
        else if (Math.max(b[2] - b[0], b[3] - b[1]) * V.k < 34) put([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], '<g><circle class="ring" r="20"/></g>');
      }
      marks.innerHTML = mk.map((m) => m.s).join('');
      marks.list = mk; mk.forEach((m, n) => { m.el = marks.children[n]; });
      dirty = false;
      const f = M.k + Object.keys(FROM).filter(MAP.far).join(''); if (f !== farNow) { farNow = f; onFar(); }
    }
    const to = (p) => `translate(${(p[0] * V.k + V.x).toFixed(1)},${(p[1] * V.k + V.y).toFixed(1)})`;
    for (const q of shown) q.el.setAttribute('transform', to(q.p));
    for (const m of marks.list || []) m.el.setAttribute('transform', to(m.p));
  }

  /* 拖動、雙指縮放、滾輪及點選 */
  const P = new Map(); let moved = 0, idle;
  const settle = () => { clearTimeout(idle); idle = setTimeout(() => { dirty = true; draw(); }, 90); };
  const pos = (e) => { const b = stage.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  let frame = 0;
  const later = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); }); };
  stage.addEventListener('pointerdown', (e) => { if (!G || (e.button && e.pointerType === 'mouse')) return; halt(); if (!P.size) moved = 0; P.set(e.pointerId, pos(e)); if (P.size > 1) moved = 99; });
  addEventListener('pointermove', (e) => {
    if (!P.has(e.pointerId)) return;
    const a = P.get(e.pointerId), b = pos(e);
    if (P.size === 1) { moved += Math.hypot(b[0] - a[0], b[1] - a[1]); if (moved > 5) { aim = null; stage.classList.add('drag'); V.x += b[0] - a[0]; V.y += b[1] - a[1]; } } else {
      aim = null;
      const o = [...P].find(([id]) => id !== e.pointerId)[1];
      const f = Math.hypot(b[0] - o[0], b[1] - o[1]) / Math.max(1, Math.hypot(a[0] - o[0], a[1] - o[1]));
      const ma = [(a[0] + o[0]) / 2, (a[1] + o[1]) / 2], mb = [(b[0] + o[0]) / 2, (b[1] + o[1]) / 2], k = Math.max(home * 0.7, Math.min(home * 28, V.k * f)), g = k / V.k;
      V.x = mb[0] - (ma[0] - V.x) * g; V.y = mb[1] - (ma[1] - V.y) * g; V.k = k;
    }
    P.set(e.pointerId, b); clamp(); later(); settle();
  });
  const up = (e) => {
    if (!P.delete(e.pointerId)) return;
    if (!P.size) stage.classList.remove('drag');
    if (e.type === 'pointerup' && moved <= 5 && !P.size) { const el = document.elementFromPoint(e.clientX, e.clientY), h = el && el.closest('#stage [data-id]'); onPick(h ? D.items[h.dataset.id] : null); }
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  stage.addEventListener('wheel', (e) => { e.preventDefault(); if (!G) return; aim = null; const [x, y] = pos(e); halt(); const k = Math.max(home * 0.7, Math.min(home * 28, V.k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : e.deltaMode ? 0.05 : 0.0016)))), g = k / V.k; V.x = x - (x - V.x) * g; V.y = y - (y - V.y) * g; V.k = k; clamp(); later(); settle(); }, { passive: false });
  const sizeWatch = new ResizeObserver(() => {
    if (!G) return size();
    const c = [(W / 2 - V.x) / V.k, (H / 2 - V.y) / V.k], z = V.k / home; size();
    if (aim) { instant = true; aim(); instant = false; return; }
    const k = z * home; jump({ k, x: W / 2 - c[0] * k, y: H / 2 - c[1] * k });
  });
  sizeWatch.observe(stage);
})();
