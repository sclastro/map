/* 介面：瀏覽、學習、測驗、溫習 */
(function () {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const panel = $('#panel');
  SRS.load();
  const set = Object.assign({ map: 'cn', lang: 'both', layers: {}, auto: true, rate: 'normal', ask: 'both', how: 'pick', max: 20, tab: 'place' }, SRS.set);
  SRS.set = set;
  const st = { mode: 'browse', sel: null, group: null, ses: null, field: '', kind: 'r' };
  const M = () => DATA[set.map];
  const N = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

  /* ---------- 發音 ---------- */
  let tt;
  const toast = (s) => { const t = $('#toast'); t.textContent = s; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => (t.hidden = true), 4200); };
  const say = (...p) => SPEECH.say(p, set, toast);
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>';
  const btn = (k, text) => `<button class="say" data-say="${k}" data-text="${esc(text)}" aria-label="${k === 'yue' ? '粵語' : '英語'}讀音：${esc(text)}">${ICON}${k === 'yue' ? '粵' : '英'}</button>`;
  const jp = (z) => window.JYUT[z] || '';

  const names = (i) => `<div class="names"><span class="latin">${esc(i.en)}${i.ipa ? `<br><span class="ipa">/${esc(i.ipa)}/</span>` : ''}</span>${btn('en', i.en)}<span class="ipa">粵拼：${esc(jp(i.zh))}</span>${btn('yue', i.zh)}</div>`;
  const person = (p, where) => {
    const c = p.region.cities.find((x) => x.zh === p.place);
    const place = c ? `<button class="link" data-id="${c.id}">${esc(p.place)}</button>` : esc(p.place);
    return `<li><div><div class="n">${esc(p.zh)}<span>${esc(p.en)}</span></div><div class="m"><i class="tag t${p.field}" style="font-style:normal">${DATA.FIELDS[p.field]}</i>${esc(p.years)}　${where ? `<button class="link" data-id="${p.region.id}">${esc(p.region.zh)}</button>　` : ''}${p.active ? '活動於' : ''}${place}</div></div><div class="v">${btn('yue', p.zh)}${btn('en', p.en)}</div><div class="d">${esc(p.deed)}</div></li>`;
  };
  const fieldChips = () => `<div class="grid">${[['', '全部'], ...Object.entries(DATA.FIELDS)].map(([k, v]) => `<button class="chip" data-field="${k}" aria-pressed="${st.field === k}">${v}</button>`).join('')}</div>`;
  const chip = (i) => `<button class="chip" data-id="${esc(i.id)}">${esc(i.zh)}</button>`;

  /* ---------- 瀏覽 ---------- */
  function browse() {
    const m = M(), s = st.sel;
    if (s && s.t === 'r') return regionView(s);
    if (s) return itemView(s);
    if (st.group) return groupView(st.group);
    const tab = set.tab;
    const tabs = `<div class="tabs">${[['place', set.map === 'cn' ? '省區' : '國家'], ['nature', '山川'], ['people', '人物']].map(([k, v]) => `<button data-tab="${k}" aria-pressed="${tab === k}">${v}</button>`).join('')}</div>`;
    let body;
    if (tab === 'place') body = m.groups.map((g) => `<div class="gh"><h3>${g}</h3><button class="link" data-group="${g}">看此區</button></div><div class="grid">${m.regions.filter((r) => r.group === g).map(chip).join('')}</div>`).join('');
    else if (tab === 'nature') body = Object.entries(DATA.KINDS).map(([k, v]) => `<h3>${v}</h3><div class="grid">${m.feats.filter((f) => f.kind === k).map(chip).join('')}</div>`).join('');
    else { const list = m.people.filter((p) => !st.field || p.field === st.field); body = `<p class="note">共 ${list.length} 位，按年代排列。</p>${fieldChips()}<ul class="rows" style="margin-top:12px">${list.map((p) => person(p, true)).join('')}</ul>`; }
    panel.innerHTML = `<h2>${m.zh}</h2><p>${set.map === 'cn' ? `全國 ${m.regions.length} 個省級行政區，分為 ${m.groups.length} 大區。` : `收錄 ${m.regions.length} 個國家及地區，分為 ${m.groups.length} 區。`}點選地圖或下列名稱，可逐層放大。</p>${tabs}${body}`;
  }
  function groupView(g) {
    const m = M(), rs = m.regions.filter((r) => r.group === g);
    panel.innerHTML = `<h2>${g}</h2><div class="latin">${m.groupsEn[g]}</div><ul class="rows" style="margin-top:14px">${rs.map((r) => `<li><div><button class="link n" data-id="${r.id}">${esc(r.zh)}<span>${esc(r.en)}</span></button></div><div class="v">${btn('yue', r.zh)}${btn('en', r.en)}</div><div class="d m">${esc(r.info)}</div></li>`).join('')}</ul><button class="btn go" style="margin-top:18px" data-unit="${set.map}|r|${g}">學習此區</button>`;
  }
  function regionView(r) {
    const all = M().regions, n = all.indexOf(r), pr = all[(n + all.length - 1) % all.length], nx = all[(n + 1) % all.length];
    const facts = [['全稱', r.full], ['簡稱', r.abbr], [set.map === 'cn' ? (r.full.includes('自治區') ? '首府' : '省會') : r.key === 'xk' ? '首府' : '首都', r.cities[0].same ? '' : r.cities[0].zh], ['其他譯名', r.alt]].filter((f) => f[1] && f[1] !== r.zh);
    const ppl = r.people.filter((p) => !st.field || p.field === st.field);
    panel.innerHTML = `<h2>${esc(r.zh)}</h2>${names(r)}<p>${esc(r.info)}</p><dl>${facts.map((f) => `<dt>${f[0]}</dt><dd>${esc(f[1])}</dd>`).join('')}</dl>
      <h3>重點城市</h3><ul class="rows">${r.cities.map((c) => `<li><div><button class="link n" data-id="${esc(c.id)}">${esc(c.zh)}<span>${esc(c.en)}</span></button></div><div class="v">${btn('yue', c.zh)}${btn('en', c.en)}</div><div class="d m">${esc(c.info)}</div></li>`).join('')}</ul>
      <h3>歷史人物</h3>${fieldChips()}<ul class="rows" style="margin-top:8px">${ppl.map((p) => person(p)).join('') || '<li class="m">此類別暫未收錄人物。</li>'}</ul>
      <div class="pn"><button class="btn" data-id="${pr.id}">上一個：${esc(pr.zh)}</button><button class="btn" data-id="${nx.id}">下一個：${esc(nx.zh)}</button></div>`;
  }
  function itemView(i) {
    const ppl = i.t === 'c' ? i.region.people.filter((p) => p.place === i.zh) : [];
    panel.innerHTML = `<h2>${esc(i.zh)}</h2>${names(i)}<p>${esc(i.info)}</p>${i.t === 'c' ? `<p>所屬：<button class="link" data-id="${i.region.id}">${esc(i.region.zh)}</button></p>` : `<p class="note">類別：${DATA.KINDS[i.kind]}</p>`}${ppl.length ? `<h3>相關人物</h3><ul class="rows">${ppl.map((p) => person(p)).join('')}</ul>` : ''}
      ${i.t === 'f' ? `<h3>其他${DATA.KINDS[i.kind]}</h3><div class="grid">${M().feats.filter((f) => f.kind === i.kind && f !== i).map(chip).join('')}</div>` : `<h3>同區城市</h3><div class="grid">${i.region.cities.filter((c) => c !== i).map(chip).join('')}</div>`}`;
  }
  function crumb() {
    const s = st.sel, r = s && (s.t === 'c' ? s.region : s.t === 'r' ? s : null), g = r ? r.group : st.group, out = [];
    out.push(s || st.group ? `<button data-home="1">${M().zh}</button>` : `<span>${M().zh}</span>`);
    if (g) out.push(s ? `<button data-group="${g}">${g}</button>` : `<span>${g}</span>`);
    if (r) out.push(s.t === 'c' ? `<button data-id="${r.id}">${esc(r.zh)}</button>` : `<span>${esc(r.zh)}</span>`);
    if (s && s.t !== 'r') out.push(`<span>${esc(s.zh)}</span>`);
    $('#crumb').innerHTML = out.join('<i>›</i>');
  }
  async function select(i, opt = {}) {
    if (i && i.map !== set.map) await useMap(i.map);
    if (st.mode !== 'browse') { st.mode = 'browse'; st.ses = null; }
    st.sel = i; st.group = opt.group || null; st.field = '';
    render(); panel.scrollTop = 0;
    if (i) MAP.focus(i); else if (st.group) MAP.group(st.group); else MAP.home();
  }

  /* ---------- 學習單元 ---------- */
  function units(map) {
    const m = DATA[map], U = [];
    const cut = (list, kind, name) => {
      const n = Math.ceil(list.length / 8), size = Math.ceil(list.length / n);
      for (let i = 0; i < n; i++) U.push({ id: `${map}|${kind}|${name}${n > 1 ? '|' + i : ''}`, kind, map, name: name + (n > 1 ? `（${N[i]}）` : ''), items: list.slice(i * size, (i + 1) * size) });
    };
    for (const g of m.groups) cut(m.regions.filter((r) => r.group === g), 'r', g);
    for (const g of m.groups) cut(m.cities.filter((c) => c.group === g && !c.same), 'c', g);
    for (const k in DATA.KINDS) cut(m.feats.filter((f) => f.kind === k), 'f', DATA.KINDS[k]);
    return U;
  }
  const langs = () => (set.ask === 'both' ? ['zh', 'en'] : [set.ask]);
  const prog = (u) => {
    const ks = u.items.flatMap((i) => langs().map((l) => SRS.cards[`${i.id}#${l}`]));
    return { a: ks.filter((c) => c && c.b >= 1).length / ks.length, b: ks.filter((c) => c && c.b >= 4).length / ks.length };
  };
  function learn() {
    const all = units(set.map), us = all.filter((u) => u.kind === st.kind), next = us.find((u) => prog(u).a < 1);
    const lab = { r: set.map === 'cn' ? '省區' : '國家', c: '城市', f: '山川' };
    panel.innerHTML = `<h2>分區學習</h2><p>每組三至八個地方。先逐一認識位置、名稱及讀音，再看圖作答；答對者自動編入溫習。</p>
      <div class="tabs">${Object.entries(lab).map(([k, v]) => `<button data-kind="${k}" aria-pressed="${st.kind === k}">${v}</button>`).join('')}</div>
      ${next ? `<button class="btn go" style="margin:12px 0 16px" data-unit="${next.id}">${prog(next).a > 0 ? '繼續' : '開始'}：${next.name}</button>` : '<p>此類別已全部學過，請按時溫習。</p>'}
      ${us.map((u) => { const p = prog(u); return `<button class="unit" data-unit="${u.id}"><b>${u.name}</b><small>${p.b === 1 ? '已熟記' : p.a === 1 ? '已學' : p.a > 0 ? `已學 ${Math.round(p.a * 100)}%` : `${u.items.length} 個`}</small><small style="grid-column:1/-1">${u.items.map((i) => esc(i.zh.replace(/（.*）/, ''))).join('、')}</small><span class="bar"><i style="width:${p.b * 100}%;background:var(--main)"></i><i style="width:${(p.a - p.b) * 100}%;background:color-mix(in srgb,var(--main) 45%,var(--panel2))"></i></span></button>`; }).join('')}`;
  }
  function openUnit(id) {
    const u = units(id.split('|')[0]).find((x) => x.id === id);
    /* 「學習此區」可能對應已拆分的單元 */
    const v = u || units(id.split('|')[0]).find((x) => x.id.startsWith(id));
    if (!v) return;
    st.mode = 'learn'; st.kind = v.kind; st.sel = st.group = null; st.ses = { step: 'study', unit: v, items: v.items, i: 0 }; render(); studyMap();
  }
  function studyMap() {
    const i = st.ses.items[st.ses.i]; MAP.show({ hot: i, only: i }); i.t === 'r' ? MAP.context(i) : MAP.focus(i); panel.scrollTop = 0;
    if (set.auto) say([i.zh, 'yue'], [i.en, 'en']);
  }
  function study() {
    const s = st.ses, i = s.items[s.i], last = s.i === s.items.length - 1;
    panel.innerHTML = `<div class="prog"><span>${s.unit.name}　${s.i + 1}／${s.items.length}</span><span class="bar"><i style="width:${(s.i + 1) / s.items.length * 100}%"></i></span><button class="link" data-act="quit">離開</button></div>
      <h2>${esc(i.zh)}</h2>${names(i)}<p>${esc(i.info)}</p>
      ${i.t === 'r' && !i.cities[0].same ? `<p>${set.map === 'cn' ? (i.full.includes('自治區') ? '首府' : '省會') : i.key === 'xk' ? '首府' : '首都'}：${esc(i.cities[0].zh)} ${esc(i.cities[0].en)}</p>` : ''}
      ${i.t === 'r' ? `<p>代表人物：${i.people.slice(0, 3).map((p) => esc(p.zh)).join('、')}</p>` : i.t === 'c' ? `<p>所屬：${esc(i.region.zh)}</p>` : ''}
      <div class="pn"><button class="btn" data-act="prev" ${s.i ? '' : 'disabled'}>上一個</button><button class="btn go" data-act="${last ? 'quiz' : 'next'}">${last ? '開始測驗' : '下一個'}</button></div>
      ${last ? '' : '<p style="text-align:center"><button class="link" data-act="quiz">略過，直接測驗</button></p>'}`;
  }

  /* ---------- 測驗 ---------- */
  const mix = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function startQuiz(keys, back) {
    st.ses = { step: 'quiz', q: keys, i: 0, total: keys.length, right: 0, done: 0, wrong: new Set(), back, unit: st.ses && st.ses.unit };
    ask();
  }
  function options(i, l) {
    const m = DATA[i.map], pool = (i.t === 'r' ? m.regions : i.t === 'c' ? m.cities.filter((c) => !c.same) : m.feats).filter((x) => x !== i && x[l] !== i[l]);
    const near = mix(pool.filter((x) => x.group === i.group)), far = mix(pool.filter((x) => x.group !== i.group)), out = [i], seen = new Set([i[l]]);
    for (const x of [...near, ...far]) if (out.length < 4 && !seen.has(x[l])) { seen.add(x[l]); out.push(x); }
    return mix(out);
  }
  async function ask() {
    const s = st.ses, key = s.q[s.i], h = key.lastIndexOf('#');
    s.item = DATA.items[key.slice(0, h)]; s.l = key.slice(h + 1); s.key = key; s.res = null;
    if (s.item.map !== set.map) { await useMap(s.item.map); if (st.ses !== s) return; }
    s.opts = set.how === 'pick' ? options(s.item, s.l) : null;
    render(); MAP.show({ quiz: true, hot: s.item }); MAP.context(s.item); panel.scrollTop = 0;
    const t = $('#ans'); if (t) t.focus({ preventScroll: true });
  }
  const WHAT = { r: { cn: '省區', eu: '國家' }, c: { cn: '城市', eu: '城市' } };
  function quiz() {
    const s = st.ses, i = s.item, l = s.l, what = i.t === 'f' ? { 山: '山脈', 河: '河流', 湖: '湖泊', 海: '海域', 地: '地形區' }[i.kind] : WHAT[i.t][i.map];
    const bar = `<div class="prog"><span>${s.done}／${s.total}</span><span class="bar"><i style="width:${s.done / s.total * 100}%"></i></span><button class="link" data-act="quit">離開</button></div>`;
    const body = s.opts ? `<div class="opts">${s.opts.map((o, n) => `<button class="opt ${l === 'en' ? 'l' : ''} ${s.res ? (o === i ? 'ok' : s.res.pick === n ? 'no' : '') : ''}" data-opt="${n}" ${s.res ? 'disabled' : ''}><kbd>${n + 1}</kbd>${esc(o[l])}</button>`).join('')}</div>`
      : `<form id="typed" class="opts" style="grid-template-columns:minmax(0,1fr)"><input id="ans" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${l === 'en' ? '輸入英文名稱' : '輸入中文名稱'}" value="${esc(s.res ? s.res.text : '')}" ${s.res ? 'disabled' : ''}>${s.res ? '' : '<div class="pn" style="margin:0"><button type="button" class="btn" data-act="skip">不知道</button><button class="btn go">確定</button></div>'}</form>`;
    const ans = s.res ? `<div class="ans ${s.res.ok ? 'y' : 'x'}"><strong>${s.res.ok ? '答對' : '答錯'}：${esc(i.zh)}</strong>${names(i)}<p>${esc(i.info)}</p><button class="btn go" data-act="more">${s.i + 1 < s.q.length ? '下一題' : '查看結果'}</button></div>` : '';
    panel.innerHTML = `${bar}<p class="ask">紅色標示的${what}，${l === 'en' ? '英文名稱是甚麼？' : '中文名稱是甚麼？'}</p>${body}${ans}`;
  }
  const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/&/g, 'and').replace(/[’‘'.\-–·\s（）()，]/g, '');
  function match(i, l, text) {
    const t = norm(text); if (!t) return false;
    const base = i[l], ok = new Set([base, base.replace(/[（(].*?[）)]/g, ''), ...(base.match(/[（(](.*?)[）)]/) || []).slice(1)].map(norm));
    if (l === 'en') for (const v of [...ok]) ok.add(v.replace(/^(lake|the|gulfof|bayof)/, '')).add(v.replace(/(river|sea|lake|mountains|ocean|plateau|basin|city)$/, ''));
    else { if (i.full) ok.add(norm(i.full.replace(/（.*）/, ''))); if (i.alt) i.alt.split('；').forEach((a) => ok.add(norm(a.replace(/（.*）/, '')))); for (const v of [...ok]) ok.add(v.replace(/(山脈|河|江|湖|市)$/, '')); }
    ok.delete('');
    return ok.has(t) || ok.has(t.replace(/(省|市|自治區|山脈|山)$/, '')) || (l === 'zh' && ok.has(t.replace(/臺/g, '台').replace(/里海/, '裏海')));
  }
  function answer(ok, extra) {
    const s = st.ses; if (!s || s.res) return;
    s.res = { ok, ...extra };
    SRS.answer(s.key, ok);
    if (ok) { s.done++; if (!s.wrong.has(s.key)) s.right++; } else { s.wrong.add(s.key); s.q.splice(Math.min(s.i + 4, s.q.length), 0, s.key); }
    render(); dueBadge();
    const b = $('.ans'); if (b) b.scrollIntoView({ block: 'nearest' });
    const g = $('.ans .go'); if (g) g.focus({ preventScroll: true });
    if (set.auto) s.l === 'en' ? say([s.item.en, 'en']) : say([s.item.zh, 'yue']);
  }
  function more() { const s = st.ses; if (++s.i < s.q.length) ask(); else { s.step = 'end'; render(); MAP.show({}); MAP.home(); panel.scrollTop = 0; } }
  function end() {
    const s = st.ses, bad = [...new Set([...s.wrong].map((k) => DATA.items[k.slice(0, k.lastIndexOf('#'))]))];
    const us = s.back === 'learn' ? units(set.map).filter((u) => u.kind === st.kind) : [], next = us.find((u) => prog(u).a < 1);
    panel.innerHTML = `<h2>完成</h2><p><span class="num">${s.right}</span> ／ ${s.total} 題首次答對</p>
      ${bad.length ? `<h3>須多加留意</h3><ul class="rows">${bad.map((i) => `<li><div class="n">${esc(i.zh)}<span>${esc(i.en)}</span></div><div class="v">${btn('yue', i.zh)}${btn('en', i.en)}</div></li>`).join('')}</ul>` : '<p>全部首次答對。</p>'}
      <div style="display:grid;gap:10px;margin-top:22px">${next ? `<button class="btn go" data-unit="${next.id}">下一組：${next.name}</button>` : ''}<button class="btn" data-act="quit">返回</button></div>`;
  }

  /* ---------- 溫習 ---------- */
  function review() {
    const due = SRS.due(), ks = Object.keys(SRS.cards), n = SRS.STEPS.map(() => 0);
    ks.forEach((k) => n[SRS.cards[k].b]++);
    const lab = ['須重溫', '一日', '兩日', '四日', '八日', '十六日', '三十五日', '八十日'], top = Math.max(1, ...n);
    const nx = ks.length && !due.length ? new Date(Math.min(...ks.map((k) => SRS.cards[k].d))) : null;
    const weak = [...new Set(ks.filter((k) => SRS.cards[k].w > 1 && SRS.cards[k].b < 4).sort((a, b) => SRS.cards[b].w - SRS.cards[a].w).map((k) => DATA.items[k.slice(0, k.lastIndexOf('#'))]).filter(Boolean))].slice(0, 12);
    panel.innerHTML = `<h2>溫習</h2>` + (!ks.length ? '<p>尚未有溫習項目。先完成一組學習，答過的地方便會按時在此出現。</p><button class="btn go" data-mode="learn">開始學習</button>'
      : `${due.length ? `<p><span class="num">${due.length}</span> 題到期（中國 ${SRS.due('cn').length}，歐洲 ${SRS.due('eu').length}）</p><button class="btn go" data-act="review">溫習 ${Math.min(due.length, set.max)} 題</button>` : `<p>今日已無到期題目。下次溫習：${nx.getMonth() + 1} 月 ${nx.getDate()} 日。</p><button class="btn go" data-mode="learn">學習新一組</button>`}
      <h3>記憶情況</h3><p class="note">答對則延長下次溫習的相隔日數，答錯則重新開始。共 ${ks.length} 題。</p>
      ${n.map((v, i) => `<div class="box"><span style="all:unset">${lab[i]}</span><span style="width:${v / top * 100}%"></span><b>${v}</b></div>`).join('')}
      ${weak.length ? `<h3>較易混淆</h3><div class="grid">${weak.map(chip).join('')}</div>` : ''}`);
  }
  function dueBadge() { const n = SRS.due().length, b = $('#due'); b.textContent = n; b.hidden = !n; }

  /* ---------- 共用 ---------- */
  function render() {
    $$('#maps button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.map === set.map));
    $$('#modes button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === st.mode));
    $$('#lang button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === set.lang));
    $('#layers').innerHTML = [['城', '城市'], ['山', '山脈'], ['河', '河流'], ['海', '湖海'], ['地', '地形']].map(([k, v]) => `<button data-layer="${k}" aria-pressed="${set.layers[k] !== false}">${v}</button>`).join('');
    crumb(); dueBadge();
    const s = st.ses;
    if (s) return { study, quiz, end }[s.step]();
    if (st.mode === 'browse') { MAP.show({ sel: st.sel, group: st.group }); browse(); } else { MAP.show({}); st.mode === 'learn' ? learn() : review(); }
  }
  async function useMap(k) {
    set.map = k; SRS.store();
    try { await MAP.load(k); } catch (e) { panel.innerHTML = `<p>${esc(e.message)}。請檢查網絡後重新載入。</p>`; throw e; }
  }
  async function go(mode) { st.mode = mode; st.ses = null; st.sel = st.group = null; render(); MAP.home(); panel.scrollTop = 0; }

  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.say) return say([d.text, d.say]);
    if (d.id) { closeHits(); return select(DATA.items[d.id]); }
    if (d.map) { if (d.map === set.map && st.mode === 'browse') return select(null); await useMap(d.map); st.sel = st.group = st.ses = null; render(); return MAP.home(); }
    if (d.mode) return go(d.mode);
    if (d.group) return select(null, { group: d.group });
    if (d.home) return select(null);
    if (d.tab) { set.tab = d.tab; SRS.store(); return render(); }
    if (d.kind) { st.kind = d.kind; return render(); }
    if (d.field !== undefined) { st.field = d.field; const y = panel.scrollTop; render(); panel.scrollTop = y; return; }
    if (d.unit) return openUnit(d.unit);
    if (d.opt) { const s = st.ses, o = s.opts[+d.opt]; return answer(o === s.item, { pick: +d.opt }); }
    if (d.lang) { set.lang = d.lang; SRS.store(); MAP.config(set); return render(); }
    if (d.layer) { set.layers[d.layer] = set.layers[d.layer] === false; SRS.store(); MAP.config(set); return render(); }
    if (d.z) return d.z === 'home' ? MAP.home() : MAP.zoomBy(d.z === 'in' ? 1.7 : 1 / 1.7, undefined, undefined, true);
    if (d.act) acts[d.act](b);
    if (b.id === 'cfg') settings();
  });
  const acts = {
    next() { st.ses.i++; render(); studyMap(); }, prev() { st.ses.i--; render(); studyMap(); },
    quiz() { startQuiz(mix(st.ses.items.flatMap((i) => langs().map((l) => `${i.id}#${l}`))), 'learn'); },
    review() { startQuiz(SRS.due().filter((k) => DATA.items[k.slice(0, k.lastIndexOf('#'))]).slice(0, set.max), 'review'); },
    more, skip() { answer(false, { text: '' }); },
    quit() { go(st.mode); },
    close() { $('#dlg').close(); },
    async copy() { const t = $('#io'); t.value = JSON.stringify({ cards: SRS.cards, reset: SRS.reset }); t.select(); try { await navigator.clipboard.writeText(t.value); toast('已複製。'); } catch (e) { toast('請自行複製文字框內的文字。'); } },
    paste() { try { const o = JSON.parse($('#io').value); if (!o || !o.cards) throw 0; SRS.merge(o.cards, 0); SRS.save(); toast(`已匯入，現有 ${Object.keys(SRS.cards).length} 題。`); if (!st.ses) render(); } catch (e) { toast('內容格式不符，未有匯入。'); } },
    wipe(b) { if (b.dataset.sure) { SRS.clear(); toast('學習紀錄已清除。'); $('#dlg').close(); go(st.mode); } else { b.dataset.sure = 1; b.textContent = '再按一次，確定清除'; } },
  };
  document.addEventListener('submit', (e) => { e.preventDefault(); if (e.target.id === 'typed') { const v = $('#ans').value.trim(); if (v) answer(match(st.ses.item, st.ses.l, v), { text: v }); } });
  addEventListener('keydown', (e) => {
    const s = st.ses; if ($('#dlg').open || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,textarea,select')) return;
    if (!s) { if (e.key === 'Escape' && st.mode === 'browse' && (st.sel || st.group)) { const r = st.sel; select(r && r.t === 'c' ? r.region : null, r && r.t === 'r' ? { group: r.group } : {}); } return; }
    if (s.step === 'quiz' && s.opts && !s.res && /^[1-4]$/.test(e.key) && s.opts[e.key - 1]) return answer(s.opts[e.key - 1] === s.item, { pick: e.key - 1 });
    if (s.step === 'quiz' && s.res && e.key === 'Enter' && !e.target.closest('button')) return more();
    if (s.step === 'study' && e.key === 'ArrowRight') return s.i < s.items.length - 1 ? acts.next() : acts.quiz();
    if (s.step === 'study' && e.key === 'ArrowLeft' && s.i) acts.prev();
  });
  MAP.pick((i) => { if (st.ses) return; if (i) { if (i !== st.sel) select(i); } else if (st.sel || st.group) select(null); });

  /* ---------- 搜尋 ---------- */
  const q = $('#q'), hits = $('#hits'), closeHits = () => { hits.hidden = true; q.value = ''; };
  q.addEventListener('input', () => {
    const t = norm(q.value.replace(/臺/g, '台')); if (!t) { hits.hidden = true; return; }
    const pool = ['cn', 'eu'].flatMap((k) => [...DATA[k].regions, ...DATA[k].cities.filter((c) => !c.same), ...DATA[k].feats, ...DATA[k].people]);
    const score = (i) => { const z = norm(i.zh), e = norm(i.en), a = i.alt ? norm(i.alt) : ''; return z === t || e === t ? 0 : z.startsWith(t) || e.startsWith(t) ? 1 : z.includes(t) || e.includes(t) || a.includes(t) ? 2 : 9; };
    const r = pool.map((i) => [score(i), i]).filter((x) => x[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 12);
    hits.innerHTML = r.map(([, i]) => `<button data-id="${esc(i.id || i.region.id)}"><b>${esc(i.zh)}</b><span class="latin" style="font-size:16px">${esc(i.en)}</span><small>${i.t === 'p' ? '人物・' + esc(i.region.zh) : i.t === 'c' ? esc(i.region.zh) : i.t === 'f' ? DATA.KINDS[i.kind] : DATA[i.map].zh}</small></button>`).join('') || '<p>找不到相符的地方或人物。</p>';
    hits.hidden = false;
  });
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const b = hits.querySelector('button'); if (b && !hits.hidden) b.click(); } if (e.key === 'Escape') closeHits(); });
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.find')) hits.hidden = true; });

  /* ---------- 設定 ---------- */
  function settings() {
    const sel = (id, name, o) => `<div class="fld"><label for="s-${id}">${name}</label><select id="s-${id}" data-set="${id}">${o.map(([v, n]) => `<option value="${esc(v)}" ${String(set[id]) === String(v) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`;
    const vs = (k) => (SPEECH.voices[k].length ? SPEECH.voices[k].map((v) => [v.name, v.name]) : [['', '此裝置未有安裝']]);
    $('#dlg').innerHTML = `<h2>設定</h2>
      <h3>測驗</h3>${sel('ask', '考核名稱', [['both', '中文及英文'], ['zh', '只考中文'], ['en', '只考英文']])}${sel('how', '作答方式', [['pick', '四選一'], ['type', '輸入名稱']])}${sel('max', '每次溫習', [[10, '10 題'], [20, '20 題'], [40, '40 題']])}
      <h3>發音</h3>${sel('auto', '自動讀出', [[true, '開啟'], [false, '關閉']])}${sel('rate', '語速', [['normal', '正常'], ['slow', '慢速']])}${sel('yueVoice', '粵語', vs('yue'))}${sel('enVoice', '英式英語', vs('en'))}
      <p class="note">語音由裝置提供。如欠粵語，Windows 可於「設定 › 時間與語言 › 語音」新增「中文（香港特別行政區）」；iPhone 可於「設定 › 輔助使用 › 語音內容 › 聲音」下載。Edge 瀏覽器內置的粵語及英式英語音質較佳。</p>
      <h3>學習紀錄</h3><p class="note">${SRS.synced ? '紀錄已與您的 Claude 帳戶同步，各裝置共用。' : '紀錄存於此瀏覽器。如要轉移至另一裝置，請複製下列文字，再於該裝置匯入。'}</p>
      <textarea id="io" rows="3" aria-label="學習紀錄文字"></textarea><div class="two"><button class="btn" data-act="copy">複製紀錄</button><button class="btn" data-act="paste">由文字匯入</button><button class="btn" data-act="wipe">清除紀錄</button></div>
      <h3>資料說明</h3><p class="note">歐洲及自然地理：Natural Earth（公有領域）。中國省界：阿里雲 DataV.GeoAtlas。地圖只供學習名稱及位置，界線經簡化，並不代表對任何領土爭議的立場。中國地圖按香港學校地圖慣例繪製；克里米亞按聯合國大會第 68/262 號決議繪入烏克蘭；科索沃地位未獲普遍承認，單獨列出以便學習。古代人物生卒年多有異說，僅列通行者。</p>
      <button class="btn go" data-act="close" style="margin-top:12px">完成</button>`;
    $('#dlg').showModal();
  }
  $('#dlg').addEventListener('change', (e) => {
    const k = e.target.dataset.set; if (!k) return;
    const v = e.target.value; set[k] = v === 'true' ? true : v === 'false' ? false : k === 'max' ? +v : v; SRS.store();
    if (k === 'yueVoice') say(['香港', 'yue']); if (k === 'enVoice') say(['Edinburgh', 'en']);
    if (!st.ses) render();
  });
  $('#dlg').addEventListener('click', (e) => { if (e.target.id === 'dlg') e.target.close(); });

  /* ---------- 啟動 ---------- */
  MAP.config(set);
  if (!DATA[set.map]) set.map = 'cn';
  useMap(set.map).then(() => { render(); MAP.home(); SRS.cloud(() => { dueBadge(); if (!st.ses && st.mode !== 'browse') render(); }); });
})();
