/* 解析內容資料，並負責地圖繪製、縮放及標註 */
(function () {
  const D = (window.DATA = { items: {} });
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
  D.MAPS = ['cn', 'by', 'eu', 'eo'];
  D.NOW = { by: 'cn', eo: 'eu' }; // 歷史地圖所對應的現代地圖，兩者投影及地勢陰影相同
  /* 年份的英文寫法 */
  const ERA = { 春秋: 'Spring and Autumn period', 戰國: 'Warring States period', 東周: 'Eastern Zhou', 西漢: 'Western Han', 北魏: 'Northern Wei' };
  const nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  D.yearsEn = (s) => {
    if (ERA[s]) return ERA[s];
    const c = s.match(/^(約?)(前?)(\d+)世紀$/);
    if (c) return `${c[1] && 'c. '}${nth(+c[3])} century${c[2] && ' BC'}`;
    const [a, b] = s.split('–').map((x) => ({ c: x.includes('約') ? 'c. ' : '', bc: x.includes('前'), n: x.replace(/[約前]/g, '') }));
    if (!b.n) return `born ${a.c}${a.n}`;
    if (a.n === '?') return `died ${b.c}${b.n}${b.bc ? ' BC' : ''}`;
    if (b.n === '?') return `born ${a.c}${a.n}`;
    if (a.bc && !b.bc) return `${a.c}${a.n} BC – ${b.c}AD ${b.n}`;
    return `${a.c}${a.n}–${b.c}${b.n}${b.bc ? ' BC' : ''}`;
  };
  for (const k of D.MAPS) {
    const A = window.ATLAS[k], M = (D[k] = { k, zh: A.zh, en: A.en, groups: A.groups, groupsEn: A.groupsEn, ...D.SETS[D.NOW[k] ? k : 'std'], regions: [], cities: [], feats: [], people: [] });
    const E = window.EN[k].trim().split('\n'); // 英文內容，與中文逐行對應
    let r, n = 0;
    const eng = () => E[n++].slice(1).split('|');
    for (const l of A.text.trim().split('\n')) {
      const p = l.slice(1).split('|'), e = eng();
      if (l[0] === '@') {
        r = { t: 'r', map: k, key: p[0], id: `${k}/r/${p[0]}`, zh: p[2], en: p[3], ipa: p[4], group: p[5], full: p[7], info: p[8], fullEn: e[1], infoEn: e[2], cities: [], people: [] };
        if (k[0] === 'e') r.alt = p[6]; else r.abbr = p[6];
        if (A.slices) { r.today = p[1]; r.todayEn = e[3]; }
        M.regions.push(r);
      } else if (l[0] === '.') {
        const c = { t: 'c', map: k, key: `${r.key}:${p[1]}`, id: `${k}/c/${r.key}:${p[1]}`, zh: p[0], en: p[1].replace(' (Jilin)', ''), info: p[3], infoEn: e[0], ipa: p[4], region: r, group: r.group, cap: !r.cities.length };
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
    M.people.sort((a, b) => a.y - b.y);
    for (const i of [...M.regions, ...M.cities, ...M.feats]) D.items[i.id] = i;
  }

  const $ = (s) => document.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const stage = $('#stage'), world = $('#world'), marks = $('#marks'), labels = $('#labels');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const V = { k: 1, x: 0, y: 0 };
  let G, M, W = 800, H = 600, home = 1, opt = {}, set = { lang: 'both', layers: {} }, onPick = () => {}, dirty = true, shown = [];
  const MAP = (window.MAP = { get zoom() { return V.k / home; } });

  const loading = {};
  const need = (k) => window.GEO && window.GEO[k] ? Promise.resolve() : (loading[k] = loading[k] || new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = `data/geo-${k}.js`; s.onload = ok; s.onerror = () => { delete loading[k]; no(new Error('geo')); }; document.body.append(s);
  }));

  MAP.load = async function (k) {
    if (M && M.k === k) return;
    await need(k);
    const root = (n) => D.NOW[n] || n, keep = G && root(M.k) === root(k); // 現代與歷史地圖切換時保留視角
    G = window.GEO[k]; M = D[k];
    const e = G.ext;
    const big = (G.big || M.feats.filter((f) => f.kind === '河').map((f) => G.feats[f.key].d)).map((d) => `<path class="big" d="${d}"/>`).join('');
    world.innerHTML = `<path class="base" d="${G.base}"/>` + M.regions.map((r) => `<path class="reg c${G.regions[r.key].c}" data-id="${r.id}" d="${G.regions[r.key].d}"><title>${esc(r.zh)} ${esc(r.en)}</title></path>`).join('') +
      (M.slices ? `<defs><pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V9"/></pattern></defs>` + M.regions.filter((r) => M.slices.some((s) => /zi|wai/.test(s.who[r.key].side))).map((r) => `<path class="hatch" data-of="${r.key}" d="${G.regions[r.key].d}"/>`).join('') : '') +
      `<image class="relief" href="img/relief-${root(k)}.webp" x="${e[0]}" y="${e[1]}" width="${e[2] - e[0]}" height="${e[3] - e[1]}" preserveAspectRatio="none"/>` +
      `<path class="lakes" d="${G.lakes}"/><path class="rivers" d="${G.rivers}"/>${big}` + (G.dash ? `<path class="dash" d="${G.dash}"/>` : '') + '<g id="fx"></g>';
    aim = null; paint(); size(); jump(keep ? { ...V } : whole());
  };
  /* 歷史地圖：按所選時間點的勢力着色 */
  const now = () => M.slices && M.slices[M.k === 'by' ? set.slice : set.sliceEo];
  function paint() {
    const s = now(); if (!s) return;
    world.querySelectorAll('.reg').forEach((p) => { p.setAttribute('class', p.getAttribute('class').replace(/\b(c\d|s-\w+)\b/, 's-' + s.who[D.items[p.dataset.id].key].side)); });
    world.querySelectorAll('.hatch').forEach((p) => { p.style.display = /zi|wai/.test(s.who[p.dataset.of].side) ? '' : 'none'; });
  }

  let foot = 78; // 底部工具列所佔高度，英文版於手機會分為兩行
  MAP.refit = (all) => { size(); if (all) MAP.home(); };
  function size() { foot = Math.max(78, $('#tools').offsetHeight + 36); const b = stage.getBoundingClientRect(); W = b.width || W; H = b.height || H; if (G) home = Math.min((W - 16) / G.w, (H - foot) / G.h); }
  /* 全圖：預留底部工具列的位置 */
  const whole = () => ({ k: home, x: (W - G.w * home) / 2, y: 14 + (H - foot - G.h * home) / 2 });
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
  function jump(t) { cancelAnimationFrame(anim); Object.assign(V, t); clamp(); dirty = true; draw(); }
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let aim = null, instant = false; // aim：重做最近一次對焦，供畫面尺寸改變時使用
  function fly(t) {
    if (instant || calm.matches || document.hidden) return jump(t);
    cancelAnimationFrame(anim);
    const a = { ...V }, t0 = performance.now(), ms = 550;
    /* 以畫面中心及縮放倍數的對數作插值，移動較自然 */
    const ca = [(W / 2 - a.x) / a.k, (H / 2 - a.y) / a.k], cb = [(W / 2 - t.x) / t.k, (H / 2 - t.y) / t.k];
    const step = (now) => {
      const u = Math.min(1, (now - t0) / ms), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      const k = Math.exp(Math.log(a.k) + (Math.log(t.k) - Math.log(a.k)) * e);
      const f = Math.abs(t.k - a.k) < 1e-6 ? e : (1 / a.k - 1 / k) / (1 / a.k - 1 / t.k);
      V.k = k; V.x = W / 2 - k * (ca[0] + (cb[0] - ca[0]) * f); V.y = H / 2 - k * (ca[1] + (cb[1] - ca[1]) * f);
      if (u === 1) clamp();
      dirty = u === 1; draw();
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
    fly(fitBox(b, 0.98, 9));
  };
  MAP.zoomBy = (f, cx = W / 2, cy = H / 2, soft) => { aim = null; const k = Math.max(home * 0.7, Math.min(home * 28, V.k * f)), g = k / V.k, t = { k, x: cx - (cx - V.x) * g, y: cy - (cy - V.y) * g }; soft ? fly(t) : jump(t); };

  /* o: { sel, group, hot, quiz, only } */
  MAP.show = function (o) {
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
    set = s;
    world.classList.toggle('noriver', s.layers.河 === false);
    world.classList.toggle('norelief', s.layers.山 === false);
    dirty = true; if (G) { paint(); draw(); }
  };
  MAP.pick = (f) => { onPick = f; };

  const wide = (s, px) => [...s].reduce((a, c) => a + (c.charCodeAt(0) > 0x2e00 ? 1.06 : 0.53), 0) * px;
  function choose() {
    const z = V.k / home, list = [], sel = opt.sel || opt.hot, L = set.layers, reg = sel && (sel.t === 'c' ? sel.region : sel.t === 'r' ? sel : null);
    const add = (i, p, pr, px, dy) => list.push({ i, p, pr, px, dy: dy || 0 });
    if (opt.quiz) return [];
    if (opt.only) { const i = opt.only; add(i, i.t === 'c' ? G.cities[i.key] : i.t === 'r' ? G.regions[i.key].l : G.feats[i.key].l, 1e9, 20, i.t === 'c' || i.year ? -18 : 0); return list; }
    for (const r of M.regions) {
      const g = G.regions[r.key], sz = Math.sqrt((g.b[2] - g.b[0]) * (g.b[3] - g.b[1])) * V.k;
      if (r === sel && z > 3 && r.cities.length > 1 && L.城 !== false) continue;
      if (z < 9 || r !== reg) if (sz > 34 || z > 2.2 || r === sel) add(r, g.l, (r === sel ? 1e8 : 1000) + sz, Math.max(13, Math.min(21, 11 + sz / 30)));
    }
    if (L.城 !== false) for (const c of M.cities) {
      const mine = c.region === reg;
      if (c.same && c !== sel) continue;
      if (c === sel || mine || (c.cap && z > 1.9) || z > 3.4) add(c, G.cities[c.key], c === sel ? 1e9 : (mine ? 5e5 : 900) + (c.cap ? 300 : 0), c === sel ? 17 : 14, c === sel ? -16 : -13);
    }
    const minZ = { 海: 0.7, 山: 1.15, 河: 1.35, 湖: 1.7, 地: 1.25, 戰: 1.5, 事: 1.5 }, lay = { 戰: '戰', 事: '戰', 海: '海', 湖: '海', 河: '河', 山: '山', 地: '地' };
    for (const f of M.feats) {
      if (f !== sel && (L[lay[f.kind]] === false || z < minZ[f.kind] || (z > 9 && !f.year))) continue;
      add(f, G.feats[f.key].l, f === sel ? 1e9 : { 戰: 890, 事: 880, 海: 960, 山: 950, 河: 800, 湖: 700, 地: 600 }[f.kind], f === sel ? 19 : 14, f.year ? (f === sel ? 21 : 17) : 0);
    }
    return list.sort((a, b) => b.pr - a.pr);
  }
  function draw() {
    world.setAttribute('transform', `translate(${V.x.toFixed(2)},${V.y.toFixed(2)}) scale(${V.k.toFixed(5)})`);
    if (dirty) {
      const used = [], hit = (b) => used.some((u) => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]);
      shown = [];
      const dots = [];
      for (const q of choose()) {
        const x = q.p[0] * V.k + V.x, y = q.p[1] * V.k + V.y;
        if (x < -60 || y < -30 || x > W + 60 || y > H + 30) continue;
        const i = q.i, zh = i.zh.replace(/（.*）/, ''), en = i.en.replace(/ \(.*\)/, ''), lang = opt.only ? 'both' : set.lang;
        const w0 = now() && i.t === 'r' && !opt.only && set.layers.主 !== false && now().who[i.key]; // 歷史地圖：地名下列出主政者
        const a = lang === 'en' ? en : zh, wEn = lang === 'en' || (lang === 'both' && set.ui === 'en'), b = w0 ? (wEn ? w0.en.replace(/ \(.*?\)/, '') : w0.zh.replace(/（.*?）/g, '')) : lang === 'both' ? en : '';
        const e = Math.max(12.5, q.px * 0.8), w = Math.max(wide(a, q.px * (lang === 'en' ? 1.05 : i.kind === '地' ? 1.22 : 1.06)), b ? wide(b, e) : 0) / 2 + 3, h = q.px * 0.62, h2 = b ? e : 0;
        const up = q.dy < 0, cy = y + q.dy - (up ? h2 : 0), box = [x - w, cy - h, x + w, cy + h + h2 * 1.05];
        if (i.t === 'c') { dots.push(q); if (hit(box)) continue; used.push([x - 5, y - 5, x + 5, y + 5]); } else if (i.year && !opt.only) { dots.push(q); if (hit(box)) continue; used.push([x - 6, y - 6, x + 6, y + 6]); } else if (hit(box)) continue;
        used.push(box);
        q.svg = `<g class="${i.t === 'f' ? 'f' + i.kind : ''} ${i === opt.sel || opt.only ? 'on' : ''}"><text class="${i.t} ${lang === 'en' ? 'en' : ''}" y="${(q.dy - (up ? h2 : 0) + q.px * 0.36).toFixed(1)}" style="font-size:${(q.px * (lang === 'en' ? 1.05 : 1)).toFixed(1)}px">${esc(a)}</text>${b ? `<text class="${w0 ? 'who' : ''} ${w0 && !wEn ? '' : 'en'}" y="${(q.dy + q.px * 0.36 + (up ? 0 : e)).toFixed(1)}" style="font-size:${e.toFixed(1)}px">${esc(b)}</text>` : ''}</g>`;
        shown.push(q);
      }
      labels.innerHTML = shown.map((q) => q.svg).join('');
      shown.forEach((q, n) => { q.el = labels.children[n]; });
      /* 城市圓點、細小國家的標記，以及測驗目標的圓圈 */
      const mk = [], t = opt.hot, z = V.k / home;
      const put = (p, s) => mk.push({ p, s });
      if (!opt.quiz) for (const r of M.regions) { const b = G.regions[r.key].b; if ((b[2] - b[0]) * V.k < 9 && r !== opt.sel) put(G.regions[r.key].l, `<g data-id="${r.id}"><circle class="hit" r="15"/><circle class="tiny" r="4.5"/></g>`); }
      if (opt.quiz && t && t.t === 'c') for (const c of M.cities) if (c !== t && z > 1.5) put(G.cities[c.key], '<g><circle class="dot" r="3"/></g>');
      dots.forEach((q) => put(q.p, q.i.year ? `<g data-id="${esc(q.i.id)}"><circle class="hit" r="15"/><path class="war ${q.i.kind === '事' ? 'ev' : ''} ${q.i === opt.sel ? 'on' : ''}" d="${q.i.kind === '事' ? 'M0 -7L7 0L0 7L-7 0Z' : 'M-6 -6L6 6M6 -6L-6 6'}"/></g>` : `<g data-id="${q.i.id}"><circle class="hit" r="15"/><circle class="dot ${q.i.cap ? 'cap' : ''} ${q.i === opt.sel || opt.only ? 'on' : ''}" r="${q.i === opt.sel || opt.only ? 7 : q.i.cap ? 4.6 : 3.6}"/></g>`));
      if (t) {
        const b = boxOf(t);
        if (t.t === 'c') put(G.cities[t.key], '<g><circle class="ring" r="14"/><circle class="dot on" r="8"/></g>');
        else if (t.year) put([b[0], b[1]], '<g><circle class="ring" r="20"/><circle class="dot on" r="10"/><path class="aim" d="M-4 -4L4 4M4 -4L-4 4"/></g>');
        else if (Math.max(b[2] - b[0], b[3] - b[1]) * V.k < 34) put([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], '<g><circle class="ring" r="20"/></g>');
      }
      marks.innerHTML = mk.map((m) => m.s).join('');
      marks.list = mk; mk.forEach((m, n) => { m.el = marks.children[n]; });
      dirty = false;
    }
    const at = (p) => `translate(${(p[0] * V.k + V.x).toFixed(1)},${(p[1] * V.k + V.y).toFixed(1)})`;
    for (const q of shown) q.el.setAttribute('transform', at(q.p));
    for (const m of marks.list || []) m.el.setAttribute('transform', at(m.p));
  }

  /* 拖動、雙指縮放、滾輪及點選 */
  const P = new Map(); let moved = 0, idle;
  const settle = () => { clearTimeout(idle); idle = setTimeout(() => { dirty = true; draw(); }, 90); };
  const pos = (e) => { const b = stage.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  let frame = 0;
  const later = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); }); };
  stage.addEventListener('pointerdown', (e) => { if (!G || (e.button && e.pointerType === 'mouse')) return; cancelAnimationFrame(anim); if (!P.size) moved = 0; P.set(e.pointerId, pos(e)); if (P.size > 1) moved = 99; });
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
  stage.addEventListener('wheel', (e) => { e.preventDefault(); if (!G) return; aim = null; const [x, y] = pos(e); cancelAnimationFrame(anim); const k = Math.max(home * 0.7, Math.min(home * 28, V.k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : e.deltaMode ? 0.05 : 0.0016)))), g = k / V.k; V.x = x - (x - V.x) * g; V.y = y - (y - V.y) * g; V.k = k; clamp(); later(); settle(); }, { passive: false });
  const sizeWatch = new ResizeObserver(() => {
    if (!G) return size();
    const c = [(W / 2 - V.x) / V.k, (H / 2 - V.y) / V.k], z = V.k / home; size();
    if (aim) { instant = true; aim(); instant = false; return; }
    const k = z * home; jump({ k, x: W / 2 - c[0] * k, y: H / 2 - c[1] * k });
  });
  sizeWatch.observe(stage);
})();
