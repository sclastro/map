/* 介面：瀏覽、學習、測驗、溫習 */
(function () {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const panel = $('#panel');
  SRS.load();
  const set = Object.assign({ map: 'cn', lang: 'both', layers: {}, auto: true, rate: 'normal', ask: 'both', how: 'pick', max: 20, tab: 'place', tabBy: 'now', slice: 4, sliceEo: 1, sliceSu: 1, ui: 'zh', big: false, wide: false, sheet: 'peek', sheet2: 'half', adv: false }, SRS.set);
  SRS.set = set;
  const st = { mode: 'browse', sel: null, group: null, ses: null, field: '', kind: 'r' };
  const M = () => DATA[set.map];
  /* ---------- 介面語言 ---------- */
  const en = () => set.ui === 'en';
  const L = (z, e) => (en() ? e : z);
  const nm = (i) => L(i.zh, i.en), sub = (i) => L(i.en, i.zh);
  const info = (i) => L(i.info, i.infoEn);
  const gn = (g, m = M()) => L(g, m.groupsEn[g]);
  const kn = (k) => L(...DATA.SETS[DATA.SETS.by.kinds[0][k] ? 'by' : 'std'].kinds)[k];
  /* 歷史地圖：by 為北洋時期，eo 為歐洲 1180、1450、1789 年，su 為蘇聯 1924、1940、1956、1989 年 */
  const isOld = () => !!DATA.NOW[set.map], sk = () => DATA.SLICE[set.map], slice = () => M().slices[set[sk()]];
  const mn = (m) => L(m.zh, m.en);
  const two = (i) => `${esc(nm(i))}<span lang="${L('en', 'zh-Hant')}">${esc(sub(i))}</span>`;
  const colon = () => L('：', ': ');
  const capital = (r) => (r.map === 'tw' || (r.map === 'me' && /^(il|ps)$/.test(r.key)) ? L('政府所在', 'Seat') : r.map === 'jp' ? L(`${{ hokkaido: '道', tokyo: '都', kyoto: '府', osaka: '府' }[r.key] || '縣'}廳所在地`, 'Capital') : r.map === 'na' ? L(r.key === 'dc' || r.key === 'mx' ? '首都' : r.group !== '加拿大' ? '州府' : /^(yt|nt|nu)$/.test(r.key) ? '首府' : '省府', 'Capital') : r.map === 'oc' ? (r.key === 'nsi' ? L('主要城市', 'Main city') : L({ act: '首都', nni: '首都', nt: '首府' }[r.key] || '州府', 'Capital')) : r.map === 'eo' ? L('首邑', 'Chief city') : en() ? (r.map === 'by' ? 'Seat' : r.map === 'su' ? 'Chief city' : r.map === 'ru' && r.group.startsWith('俄') ? 'Main city' : 'Capital') : r.map === 'by' ? '治所' : r.map === 'su' ? '首府' : r.map === 'ru' && r.group.startsWith('俄') ? '主要城市' : r.map === 'cn' ? (r.full.includes('自治區') ? '首府' : '省會') : r.key === 'xk' || (r.map === 'sa' && r.key !== 'dl' && r.group.startsWith('印度')) ? '首府' : '首都');
  const placeWord = () => ({ jp: L('都道府縣', 'Prefectures'), tw: L('縣市', 'Counties'), na: L('州省', 'States'), oc: L('州及島嶼', 'States'), eu: L('國家', 'Countries'), as: L('國家', 'Countries'), eo: L('地區', 'Lands'), ru: L('國家及地區', 'Places'), su: L('地區', 'Lands'), sa: L('邦及國家', 'States'), me: L('國家', 'Countries') })[set.map] || L('省區', 'Provinces');
  function chrome() {
    document.documentElement.lang = L('zh-Hant-HK', 'en');
    document.title = L('輿圖：中英對照地圖集', 'Atlas in Chinese and English');
    const text = { '#logo': ['輿圖', 'Atlas'], '[data-mode=browse]': ['瀏覽', 'Browse'], '[data-mode=learn]': ['學習', 'Learn'], '[data-mode=review] span': ['溫習', 'Review'], '#zoom [data-z=home]': ['全圖', 'All'], '#ui': ['EN', '中'],  '#lang [data-lang=zh]': ['中', 'Chinese'], '#lang [data-lang=both]': ['中英', 'Both'], '#lang [data-lang=en]': ['英', 'English'], '#more': ['圖層', 'Layers'], '#key': ['圖例', 'Key'] };
    for (const k in text) $((/^\[/.test(k) ? 'header ' : '') + k).textContent = L(...text[k]);
    const aria = { '#maps': ['地圖', 'Map'], '#modes': ['功能', 'Mode'], '#cfg': ['設定', 'Settings'], '#dlg': ['設定', 'Settings'], '#map': ['地圖', 'Map'], '#stage': ['互動地圖', 'Interactive map'], '[data-z=in]': ['放大', 'Zoom in'], '[data-z=out]': ['縮小', 'Zoom out'], '#zoom [data-z=home]': ['顯示全圖', 'Show the whole map'], '#lang': ['標註語言', 'Map label language'], '#layers': ['圖層', 'Layers'], '#era': ['時代', 'Period'], '#time': ['年份', 'Year'], '#q': ['搜尋地名、人物', 'Search places and people'], '#ui': ['Switch to English', '轉為中文介面'], '#wide': set.wide ? ['還原版面', 'Show the text panel'] : ['擴大地圖', 'Enlarge the map'] };
    for (const k in aria) $(k).setAttribute('aria-label', L(...aria[k]));
    $('#wide').title = L(...aria['#wide']); $('#wide').setAttribute('aria-pressed', set.wide);
    $('main').classList.toggle('wide', set.wide && !st.ses); document.documentElement.classList.toggle('bigtext', !!set.big);
    $('#q').placeholder = L(...aria['#q']); $('#ui').lang = L('en', 'zh-Hant');
  }
  const N = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

  /* ---------- 發音 ---------- */
  let tt;
  const toast = (s) => { const t = $('#toast'); t.textContent = s; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => (t.hidden = true), 4200); };
  const WARN = { none: ['此瀏覽器不支援語音，請改用 Chrome、Edge 或 Safari。', 'This browser cannot speak. Please use Chrome, Edge or Safari.'], yue: ['此裝置沒有粵語語音。安裝方法見「設定」。', 'This device has no Cantonese voice. See Settings for how to add one.'], cmn: ['此裝置沒有國語語音。安裝方法見「設定」。', 'This device has no Mandarin voice. See Settings for how to add one.'], ja: ['此裝置沒有日語語音。安裝方法見「設定」。', 'This device has no Japanese voice. See Settings for how to add one.'], en: ['此裝置沒有英式英語語音。安裝方法見「設定」。', 'This device has no British English voice. See Settings for how to add one.'] };
  const say = (...p) => SPEECH.say(p, set, (k) => toast(L(...WARN[k])));
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>';
  const btn = (k, text) => `<button class="say" data-say="${k}" data-text="${esc(text)}" aria-label="${{ yue: L('粵語讀音', 'Hear in Cantonese'), en: L('英語讀音', 'Hear in English'), ja: L('日語讀音', 'Hear in Japanese'), cmn: L('國語讀音', 'Hear in Mandarin') }[k]}${colon()}${esc(text)}">${ICON}${{ yue: L('粵', 'Canto'), en: L('英', 'EN'), ja: L('日', 'JA'), cmn: L('國', 'Mand') }[k]}</button>`;
  /* 日語以片假名讀出，以免漢字誤讀 */
  const kata = (s) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 96)).replace(/ /g, '');
  /* 第三種語言：日本地圖為日語，台灣地圖為國語 */
  const jaBtn = (i) => (i.ja ? btn('ja', kata(i.ja.y)) : i.zy ? btn('cmn', i.zh) : '');
  const jp = (z) => window.JYUT[z] || '';

  const names = (i) => `<div class="names">${en() ? `<span class="ipa">${i.ipa ? `/${esc(i.ipa)}/` : 'British English'}</span>` : `<span class="latin">${esc(i.en)}${i.ipa ? `<br><span class="ipa">/${esc(i.ipa)}/</span>` : ''}</span>`}${btn('en', i.en)}<span>${en() ? `<span class="zh" lang="zh-Hant">${esc(i.zh)}</span><br>` : ''}<span class="ipa">${L('粵拼：', 'Jyutping: ')}${esc(jp(i.zh))}</span></span>${btn('yue', i.zh)}${i.ja ? `<span class="ja"><span lang="ja">${esc(i.ja.k)}</span>${i.ja.y === i.ja.k ? '' : `<br><span class="ipa" lang="ja">${esc(i.ja.y)}</span>`}</span>${jaBtn(i)}` : i.zy ? `<span class="ja zy"><span class="ipa">${L('注音：', 'Zhuyin: ')}${esc(i.zy)}</span></span>${jaBtn(i)}` : ''}</div>`;
  const says = (i) => (en() ? btn('en', i.en) + btn('yue', i.zh) : btn('yue', i.zh) + btn('en', i.en)) + jaBtn(i);
  const jaTxt = (i) => (i.ja ? `<div class="m" lang="ja">${esc(i.ja.k)}${i.ja.k === i.ja.y ? '' : `　${esc(i.ja.y)}`}</div>` : i.zy ? `<div class="m zy">${esc(i.zy)}</div>` : '');
  const altTxt = (i) => (i.alt && i.t !== 'r' && !en() ? `<p class="note">又譯：${esc(i.alt.replace(/；/g, '、'))}</p>` : '');
  const oldTxt = (i) => (i.old ? `<div class="m">${L('舊稱：', 'Formerly ')}${esc(L(i.old, i.oldEn))}</div>` : '');
  /* 面積、人口及名次，以及歷史、地理、物產、名勝四項 */
  const count = (n) => (en() ? (n >= 1e6 ? `${+(n / 1e6).toPrecision(3)} million` : n >= 1e4 ? (Math.round(n / 1e3) * 1e3).toLocaleString('en') : n.toLocaleString('en')) : n >= 1e8 ? `${(n / 1e8).toFixed(2)} 億` : n >= 1e6 ? `${Math.round(n / 1e4).toLocaleString('en')} 萬` : n >= 1e4 ? `${+(n / 1e4).toFixed(1)} 萬` : n.toLocaleString('en'));
  /* 山川湖海的數字及說明 */
  const natural = (f) => {
    const num = (v) => (+v >= 1e6 ? L(`${+(v / 1e4).toFixed(0) >= 1e4 ? +(v / 1e8).toFixed(2) + ' 億' : (+(v / 1e4).toFixed(0)).toLocaleString('en') + ' 萬'}`, `${Math.round(v / 1e4) / 100} million`) : (+v).toLocaleString('en'));
    const km = (v) => L(`約 ${num(v)} 公里`.replace(/([萬億]) /, '$1'), `about ${num(v)} km`), k2 = (v) => L(`約 ${num(v)} 平方公里`.replace(/([萬億]) /, '$1'), `about ${num(v)} km²`), m = (v) => L(`約 ${num(v)} 米`, `about ${num(v)} m`);
    const as = { 長: [L('長度', 'Length'), km], 流域: [L('流域面積', 'Basin'), k2], 面: [L('面積', 'Area'), k2], 深: [L('最深', 'Deepest'), m], 窄: [L('最窄', 'Narrowest'), km], 寬: [L('寬度', 'Width'), km], 高: [L('高度', 'Height'), m], 頂: [L('最高點', 'Highest point'), (v) => { const p = v.split('/'), h = p.pop(), z = p.length > 2 ? [p.shift(), p.join('/')] : p; return L(`${z[0]}，${(+h).toLocaleString('en')} 米`, `${z[1]}, ${(+h).toLocaleString('en')} m`); }] };
    return f.fig.split(';').filter(Boolean).map((t) => { const [, k, v] = t.match(/^(流域|.)(.+)$/); return [as[k][0], as[k][1](v)]; }).concat([[L('資料', 'Notes'), L(f.zh, f.en)]]).map(([t, d]) => `<dt>${t}</dt><dd>${esc(d)}</dd>`).join('');
  };
  const detail = (r) => {
    if (r.facts) return natural(r.facts);
    const m = r.more; if (!m) return '';
    const rank = (n) => (m.in ? L(`（${{ cn: '全國', jp: '全國', tw: '全台', eu: '歐洲', as: '本圖各國', us: '美國五十州', ca: '加拿大', au: '澳洲', ru: '俄羅斯各區', cis: '前蘇聯各國', in: '印度各邦', me: '本圖各國' }[m.in]}第 ${n} 位）`, ` (no. ${n}${{ cn: '', jp: '', tw: '', eu: ' in Europe', as: ' on this map', us: ' of the 50 states', ca: ' in Canada', au: ' in Australia', ru: ' of 8 in Russia', cis: ' of 14 former Soviet states', in: ' in India', me: ' on this map' }[m.in]})`) : '');
    const rows = [[L('面積', 'Area'), L(`約 ${m.area.toLocaleString('en')} 平方公里`, `${m.area.toLocaleString('en')} km²`) + rank(m.areaN)], [L('人口', 'People'), L(`約 ${count(m.pop)}，${m.year} 年`, `about ${count(m.pop)}, ${m.year}`) + rank(m.popN)], ...L(['歷史', '地理', '物產', '名勝'], ['History', 'Land', 'Products', 'Sights']).map((t, n) => [t, L(m.zh, m.en)[n]])];
    return rows.map((f) => `<dt>${f[0]}</dt><dd>${esc(f[1])}</dd>`).join('');
  };
  /* plain：不附連結，用於學習卡，以免離開該組學習 */
  const person = (p, where, plain) => {
    const c = p.region.cities.find((x) => x.zh === p.place), at = L(p.place, p.placeEn);
    const place = c && !plain ? `<button class="link" data-id="${esc(c.id)}">${esc(at)}</button>` : esc(at);
    const gap = L('　', ', ');
    return `<li><div><div class="n">${two(p)}</div>${jaTxt(p)}<div class="m"><i class="tag t${p.field}" style="font-style:normal">${L(...DATA[p.map].fields)[p.field]}</i>${esc(L(p.years, DATA.yearsEn(p.years)))}${gap}${where ? `<button class="link" data-id="${p.region.id}">${esc(nm(p.region))}</button>${gap}` : ''}${p.active ? L('活動於', 'Active in ') : ''}${place}</div></div><div class="v">${says(p)}</div><div class="d">${esc(L(p.deed, p.deedEn))}</div></li>`;
  };
  const fieldChips = () => `<div class="grid">${[['', L('全部', 'All')], ...Object.entries(L(...M().fields))].map(([k, v]) => `<button class="chip" data-field="${k}" aria-pressed="${st.field === k}">${v}</button>`).join('')}</div>`;
  const chip = (i, y) => `<button class="chip" data-id="${esc(i.id)}">${esc(nm(i))}${typeof y === 'string' && y ? ` <small>${y}</small>` : ''}</button>`;

  /* ---------- 瀏覽 ---------- */
  function browse() {
    const m = M(), s = st.sel;
    if (s && s.t === 'r') return regionView(s);
    if (s) return itemView(s);
    if (st.group) return groupView(st.group);
    const tab = isOld() ? set.tabBy : set.tab;
    const tabs = `<div class="tabs">${[...(isOld() ? ['now'] : []), 'place', 'nature', 'people'].map((k) => `<button data-tab="${k}" aria-pressed="${tab === k}">${tabName(k)}</button>`).join('')}</div>`;
    let body;
    if (tab === 'now') body = situation();
    else if (tab === 'place') body = m.groups.map((g) => `<div class="gh"><h3>${gn(g)}</h3><button class="link" data-group="${g}">${L('看此區', 'Show area')}</button></div><div class="grid">${m.regions.filter((r) => r.group === g).map(chip).join('')}</div>`).join('');
    else if (tab === 'nature') body = Object.keys(m.kinds[0]).map((k) => `<h3>${kn(k)}</h3><div class="grid">${m.feats.filter((f) => f.kind === k).map((f) => chip(f, f.year)).join('')}</div>`).join('');
    else { const list = m.people.filter((p) => !st.field || p.field === st.field); body = `<p class="note">${L(`共 ${list.length} 位，按年代排列。`, `${list.length} people, in order of date.`)}</p>${fieldChips()}<ul class="rows" style="margin-top:12px">${list.map((p) => person(p, true)).join('')}</ul>`; }
    panel.innerHTML = `<h2>${mn(m)}</h2><p>${set.map === 'tw' ? L('全台 22 個縣市，分為 5 區。', 'The 22 counties and cities of Taiwan in 5 areas. ') : set.map === 'jp' ? L('全國 47 個都道府縣，分為 8 個地方。', 'The 47 prefectures of Japan in 8 regions. ') : set.map === 'na' ? L('美國五十州及首都特區、加拿大十三個省及地區，以及墨西哥。', 'The fifty American states and Washington, D.C., the thirteen provinces and territories of Canada, and Mexico. ') : set.map === 'oc' ? L('澳洲六州及兩個領地，新西蘭則分南北二島。', 'Six Australian states and two territories, with New Zealand as its two islands. ') : set.map === 'sa' ? L('印度各邦及主要中央直轄區共 32 個，另列 7 個鄰國。', 'The 32 states and main union territories of India, with 7 neighbouring countries. ') : set.map === 'ru' ? L('俄羅斯按聯邦管區分為 8 區，另列 14 個前蘇聯加盟國。', 'Russia in its 8 federal districts, with the 14 other former Soviet republics. ') : set.map === 'su' ? L(`以 ${m.regions.length} 個地區，比較蘇聯在 1924、1940、1956 及 1989 年的疆域。`, `${m.regions.length} lands, comparing the Soviet Union in 1924, 1940, 1956 and 1989. `) : set.map === 'eo' ? L(`以 ${m.regions.length} 個歷史地區，比較 1180、1450 及 1789 年的歐洲。`, `${m.regions.length} historical lands compared in 1180, 1450 and 1789. `) : set.map === 'by' ? L(`1916 至 1928 年，全圖分為 ${m.regions.length} 個省區。`, `1916 to 1928, in ${m.regions.length} regions. `) : set.map === 'cn' ? L(`全國 ${m.regions.length} 個省級行政區，分為 ${m.groups.length} 大區。`, `${m.regions.length} provincial-level regions in ${m.groups.length} areas. `) : L(`收錄 ${m.regions.length} 個國家${set.map === 'eu' ? '及地區' : ''}，分為 ${m.groups.length} 區。`, `${m.regions.length} countries${set.map === 'eu' ? ' and territories' : ''} in ${m.groups.length} areas. `)}${L('點選地圖或下列名稱，可逐層放大。', 'Select the map or a name below to zoom in.')}</p>${tabs}${body}`;
  }
  /* 同一主政者的地區合為一行 */
  const byRuler = (rs, s) => {
    const o = new Map();
    for (const r of rs) { const w = nm(s.who[r.key]); o.set(w, [...(o.get(w) || []), r]); }
    return [...o].map(([w, l]) => `<div class="by"><b>${esc(w)}</b>${colon()}${l.map((r, n) => `<span><button class="link" data-id="${r.id}">${esc(nm(r))}</button>${n < l.length - 1 ? L('、', ', ') : ''}</span>`).join(L('<wbr>', ' '))}</div>`).join('');
  };
  /* 圖例 */
  function legend() {
    const g = (d) => `<svg viewBox="-12 -10 24 20" aria-hidden="true">${d}</svg>`, old = isOld(), row = (a, b) => `<li>${a}<span>${b}</span></li>`, s = old && slice();
    const li = [
      row(g('<circle class="k-cap" r="4.8"/>'), old ? L('首邑或治所', 'Chief city or seat') : L('首都或首府', 'Capital')), row(g('<circle class="k-dot" r="3.8"/>'), L('其他城市', 'Other city')), row(g('<circle class="k-tiny" r="4.8"/>'), L('面積細小的地區', 'Very small territory')),
      ...(old ? [row(g('<path class="k-war" d="M-6 -6L6 6M6 -6L-6 6"/>'), L('戰事', 'War or battle')), row(g('<path class="k-ev" d="M0 -7L7 0L0 7L-7 0Z"/>'), L('重大事件', 'Major event')), row(g('<path class="k-pow" d="M-11 0H11"/>'), L('勢力界線', 'Border between powers')), row(g('<path class="k-reg" d="M-11 0H11"/>'), L('同一勢力內的分區', 'Division within one power')), ...(set.map === 'by' ? [row('<i class="sw s-zi"></i>', L('北京未能管治，或由外國管治', 'Outside Beijing’s control, or under foreign rule'))] : set.map === 'su' ? [row('<i class="sw s-xin"></i>', L('當時不屬蘇聯', 'Outside the Soviet Union at the time'))] : [])] : []),
    ].join('');
    return `<h4>${L('圖例', 'Key')}</h4><ul>${li}</ul><p class="note">${old ? L('戰事只顯示與所選年份相近者。', 'Only events close to the chosen year are shown.') : L('底色只為分辨相鄰地區，並無其他意思。', 'Colours only tell neighbours apart.')}${L('圖層按鈕呈淡色，表示須放大後才顯示。', ' A faint layer button means you need to zoom in to see it.')}</p>` +
      (old ? `<h4>${esc(L(s.zh, s.en)[0])}</h4><ul>${Object.keys(M().sides).filter((k) => k !== 'zi' && k !== 'wai' && M().regions.some((r) => s.who[r.key].side === k)).map((k) => row(`<i class="sw s-${k}"></i>`, esc(nm(M().sides[k])))).join('')}</ul>` : '');
  }
  const far = () => $$('#layers button').forEach((b) => { const f = MAP.far(b.dataset.layer); b.classList.toggle('far', f); b.title = f ? L('放大後顯示', 'Zoom in to see') : ''; });
  MAP.watch(far);
  const sheet = (on) => { $('#sheet').classList.toggle('open', on); $('#more').setAttribute('aria-expanded', on); };
  const key = (on) => { $('#legend').classList.toggle('open', on); $('#key').setAttribute('aria-expanded', on); };
  /* 歷史地圖：所選時間點的局勢及各派地盤 */
  function situation() {
    const s = slice(), m = M(), t = L(s.zh, s.en);
    const list = Object.keys(m.sides).map((k) => [k, m.regions.filter((r) => s.who[r.key].side === k)]).filter((x) => x[1].length);
    return `<h3>${esc(t[0])}${L('：', ': ')}${esc(t[1])}</h3><p>${esc(t[2])}</p><h3>${set.map === 'su' ? L('各共和國及鄰國', 'Republics and neighbours') : set.map === 'eo' ? L('各方勢力', 'Who held what') : L('各派地盤', 'Who held what')}</h3><ul class="rows side">${list.map(([k, rs]) => `<li><div class="n"><i class="sw s-${k}"></i>${esc(nm(m.sides[k]))}</div>${en() ? '' : `<div class="d m">${esc(m.sides[k].note)}</div>`}<div class="d">${byRuler(rs, s)}</div></li>`).join('')}</ul>`;
  }
  const rulers = (r) => `<h3>${r.map === 'su' ? L('四個年代的領導人', 'Leaders in four years') : r.map === 'eo' ? L('三個年代的統治者', 'Rulers in three ages') : L('歷年主政者', 'Who was in charge')}</h3><ul class="who">${M().slices.map((s, n) => { const w = s.who[r.key]; return `<li><button data-slice="${n}" aria-pressed="${n === set[sk()]}"><span>${esc(L(s.zh, s.en)[0])}</span><i class="sw s-${w.side}"></i><b>${esc(nm(w))}</b><small>${esc(nm(M().sides[w.side]))}</small></button></li>`; }).join('')}</ul>`;
  function groupView(g) {
    const m = M(), rs = m.regions.filter((r) => r.group === g);
    panel.innerHTML = `<h2>${gn(g)}</h2><div class="latin">${L(m.groupsEn[g], g)}</div><ul class="rows" style="margin-top:14px">${rs.map((r) => `<li><div><button class="link n" data-id="${r.id}">${two(r)}</button>${jaTxt(r)}</div><div class="v">${says(r)}</div><div class="d m">${esc(info(r))}</div></li>`).join('')}</ul><button class="btn go" style="margin-top:18px" data-unit="${set.map}|r|${g}">${L('學習此區', 'Learn this area')}</button>`;
  }
  const cityRows = (list, head) => (list.length ? `<h3>${head}</h3><ul class="rows">${list.map((c) => `<li><div><button class="link n" data-id="${esc(c.id)}">${two(c)}</button>${jaTxt(c)}${oldTxt(c)}</div><div class="v">${says(c)}</div><div class="d m">${esc(info(c))}</div></li>`).join('')}</ul>` : '');
  function regionView(r) {
    const all = M().regions, n = all.indexOf(r), pr = all[(n + all.length - 1) % all.length], nx = all[(n + 1) % all.length];
    const facts = [...(r.today ? [[L('今日範圍', 'Today'), L(r.today, r.todayEn).replace(/^今/, '')]] : []), [L('全稱', 'Full name'), L(r.full, r.fullEn)], [L('簡稱', 'Short form'), r.abbr], [capital(r), r.cities[0].same ? '' : nm(r.cities[0])], [r.map === 'tw' ? L('別稱', 'Also called') : L('其他譯名', 'Variants'), r.alt], [r.map === 'tw' ? L('舊地名', 'Old name') : L('舊國名', 'Old provinces'), r.old && L(r.old, r.oldEn)]].filter((f) => f[1] && f[1] !== nm(r));
    const ppl = r.people.filter((p) => !st.field || p.field === st.field);
    panel.innerHTML = `<h2>${esc(nm(r))}</h2>${names(r)}<p>${esc(info(r))}</p><dl>${facts.map((f) => `<dt>${f[0]}</dt><dd>${esc(f[1])}</dd>`).join('')}${detail(r)}</dl>${r.today ? rulers(r) : ''}${DATA.MORE[r.id] ? `<button class="btn" data-map="${DATA.MORE[r.id]}">${L(`開啟${DATA[DATA.MORE[r.id]].zh}專圖`, `Open the map of ${DATA[DATA.MORE[r.id]].en}`)}</button>` : ''}
      ${cityRows(r.cities.filter((c) => !c.adv), L('重點城市', 'Main cities'))}${cityRows(r.cities.filter((c) => c.adv), L('進階城市', 'More cities'))}
      <h3>${L('歷史人物', 'Notable people')}</h3>${fieldChips()}<ul class="rows" style="margin-top:8px">${ppl.map((p) => person(p)).join('') || `<li class="m">${L('此類別暫未收錄人物。', 'No one is listed in this category yet.')}</li>`}</ul>
      <div class="pn"><button class="btn" data-swap data-id="${pr.id}">${L('上一個：', 'Previous: ')}${esc(nm(pr))}</button><button class="btn" data-swap data-id="${nx.id}">${L('下一個：', 'Next: ')}${esc(nm(nx))}</button></div>${share()}`;
  }
  function itemView(i) {
    const ppl = i.t === 'c' ? i.region.people.filter((p) => p.place === i.zh) : [];
    panel.innerHTML = `<h2>${esc(nm(i))}</h2>${names(i)}<p>${esc(info(i))}</p>${altTxt(i)}${oldTxt(i)}${i.t === 'c' ? `<p>${L('所屬：', 'Located in: ')}<button class="link" data-id="${i.region.id}">${esc(nm(i.region))}</button></p>` : `<p class="note">${i.year ? `${L('年份：', 'Year: ')}${i.year}${L('　', ', ')}` : ''}${L('類別：', 'Category: ')}${kn(i.kind)}</p>${i.facts ? `<dl>${detail(i)}</dl>` : ''}`}${ppl.length ? `<h3>${L('相關人物', 'People from here')}</h3><ul class="rows">${ppl.map((p) => person(p)).join('')}</ul>` : ''}
      ${i.t === 'f' ? `<h3>${L('其他', 'Other ')}${L(kn(i.kind), kn(i.kind).toLowerCase())}</h3><div class="grid">${M().feats.filter((f) => f.kind === i.kind && f !== i).map(chip).join('')}</div>` : `<h3>${L('同區城市', 'Other cities here')}</h3><div class="grid">${i.region.cities.filter((c) => c !== i).map(chip).join('')}</div>`}${share()}`;
  }
  /* ---------- 網址 ----------
     每頁均有網址，可直接分享。格式：#/地圖[@年份]/r|c|f/代號、/g/分組、/learn/類別、/review、/set/單元 */
  const share = () => (window.claude ? '' : `<p class="share"><button class="link" data-act="share">${L('分享此頁', 'Share this page')}</button></p>`);
  function url() {
    const s = st.sel, at = `#/${set.map}${isOld() && slice() ? '@' + slice().id : ''}`, u = st.ses && st.ses.unit;
    const p = u ? '/set/' + u.id.split('|').slice(1).join('/') : st.mode === 'learn' ? '/learn/' + st.kind : st.mode === 'review' ? '/review' : s ? s.id.slice(s.map.length) : st.group ? '/g/' + st.group : '';
    return encodeURI(at + p);
  }
  function parse(h) {
    let m; try { m = decodeURI(h).match(/^#\/([a-z]{2})(?:@(\d+))?(?:\/(.*))?$/); } catch (e) { return null; }
    if (!m || !DATA.MAPS.includes(m[1])) return null;
    const p = (m[3] || '').split('/'), k = p[0], v = p.slice(1).join('/');
    return { map: m[1], year: m[2], k, v };
  }
  async function open(o) {
    await useMap(o.map);
    if (o.year && isOld()) { const n = M().slices.findIndex((x) => x.id === o.year); if (n >= 0) { set[sk()] = n; MAP.config(set); } }
    st.ses = st.sel = st.group = null; st.mode = 'browse'; st.field = '';
    if (o.k === 'learn') { st.mode = 'learn'; if (/^[rcf]$/.test(o.v)) st.kind = o.v; } else if (o.k === 'review') st.mode = 'review';
    else if (o.k === 'set') { if (o.v.includes('進階')) set.adv = true; const u = units(o.map).find((x) => x.id === `${o.map}|${o.v.replace(/\//g, '|')}`); st.mode = 'learn'; if (u) { st.kind = u.kind; st.ses = { step: 'study', unit: u, items: u.items, i: 0 }; } } else if (o.k === 'g') st.group = M().groups.includes(o.v) ? o.v : null;
    else st.sel = DATA.items[`${o.map}/${o.k}/${o.v}`] || null;
    if (st.sel && st.sel.year && !st.sel.near(set[sk()])) { set[sk()] = st.sel.slice; MAP.config(set); }
    render(); aimMap();
  }
  const aimMap = () => { if (st.ses) return st.ses.step === 'study' ? studyMap(true) : st.ses.step === 'quiz' ? MAP.context(st.ses.item) : MAP.home(); st.sel ? MAP.focus(st.sel) : st.group ? MAP.group(st.group) : MAP.home(); };
  /* 重新載入（或手機切換程式後頁面被回收）時，接續原來的學習或測驗 */
  const HERE = 'yutu.here';
  function keep() {
    const s = st.ses; let o = null;
    if (s && s.step !== 'end') o = { url: url(), step: s.step, unit: s.unit && s.unit.id, i: s.i, q: s.q, total: s.total, right: s.right, done: s.done, wrong: s.wrong && [...s.wrong], back: s.back, res: !!s.res };
    try { o ? sessionStorage.setItem(HERE, JSON.stringify(o)) : sessionStorage.removeItem(HERE); } catch (e) { /* 無法儲存時略過 */ }
  }
  async function resume(o) {
    const u = o.unit && units(o.unit.split('|')[0]).find((x) => x.id === o.unit);
    st.mode = o.unit || o.back === 'learn' ? 'learn' : 'review'; if (u) st.kind = u.kind;
    if (o.step === 'study') { if (!u || !u.items[o.i]) return false; st.ses = { step: 'study', unit: u, items: u.items, i: o.i }; render(); studyMap(true); return true; }
    if (!Array.isArray(o.q)) return false;
    await Promise.all([...new Set(o.q.map((k) => k.split('/')[0]))].map(DATA.need));
    if (o.q.some((k) => !DATA.items[k.slice(0, k.lastIndexOf('#'))])) return false;
    const i = o.i + (o.res ? 1 : 0);
    st.ses = { step: i < o.q.length ? 'quiz' : 'end', q: o.q, i, total: o.total, right: o.right, done: o.done, wrong: new Set(o.wrong), back: o.back, unit: u };
    if (i < o.q.length) await ask(); else render();
    return true;
  }
  function crumb() {
    const s = st.sel, r = s && (s.t === 'c' ? s.region : s.t === 'r' ? s : null), g = r ? r.group : st.group, out = [];
    out.push(s || st.group ? `<button data-home="1">${mn(M())}</button>` : `<span>${mn(M())}</span>`);
    if (g) out.push(s ? `<button data-group="${g}">${gn(g)}</button>` : `<span>${gn(g)}</span>`);
    if (r) out.push(s.t === 'c' ? `<button data-id="${r.id}">${esc(nm(r))}</button>` : `<span>${esc(nm(r))}</span>`);
    if (s && s.t === 'f') out.push(`<button data-home="nature">${tabName('nature')}</button>`);
    if (s && s.t !== 'r') out.push(`<span>${esc(nm(s))}</span>`);
    $('#crumb').innerHTML = out.join('<i>›</i>'); $('#crumb').classList.toggle('root', out.length === 1);
  }
  /* ---------- 返回 ----------
     每次轉頁都寫入瀏覽器的瀏覽紀錄，頁內「返回」、瀏覽器返回鍵及手機返回手勢因此一致；
     返回時還原原先的列表、分頁及捲動位置 */
  const snap = () => ({ map: set.map, mode: st.mode, id: st.sel ? st.sel.id : '', group: st.group || '', ses: !!st.ses, set: st.ses && st.ses.unit ? st.ses.unit.id : '', kind: st.kind, field: st.field, tab: set[isOld() ? 'tabBy' : 'tab'], top: panel.scrollTop, url: url() });
  const spot = (s) => [s.map, s.mode, s.id, s.group, s.ses].join('|');
  let entry = { cur: null, prev: null }, logs = true;
  const log = (how) => { try { history[how + 'State'](entry, '', entry.cur.url); } catch (e) { try { history[how + 'State'](entry, ''); } catch (x) { logs = false; } } };
  const relog = () => { entry.cur = snap(); log('replace'); };
  /* 於轉頁後呼叫：h 為轉頁前的 snap()，swap 表示取代現頁而不另記一頁 */
  function mark(h, swap) {
    const now = snap();
    if (spot(h) === spot(now)) return void (h.kind !== now.kind && relog());
    if (swap || (h.ses && now.ses)) { entry = { cur: now, prev: entry.prev }; log('replace'); }
    else { entry = { cur: h, prev: entry.prev }; log('replace'); entry = { cur: now, prev: h }; log('push'); }
    backBar();
  }
  async function restore(e) {
    const s = e.cur; entry = e;
    if (s.map !== set.map) await useMap(s.map);
    const y = s.url && (parse(s.url) || {}).year, n = y && isOld() ? M().slices.findIndex((x) => x.id === y) : -1; if (n >= 0) { set[sk()] = n; MAP.config(set); }
    st.ses = null; st.mode = s.mode; st.kind = s.kind; st.sel = s.id ? DATA.items[s.id] : null; st.group = s.group || null; st.field = s.field;
    if (s.mode === 'browse' && !s.id && !s.group) { set[isOld() ? 'tabBy' : 'tab'] = s.tab; SRS.store(); }
    render(); panel.scrollTop = s.top;
    if (st.sel) MAP.focus(st.sel); else if (st.group) MAP.group(st.group); else MAP.home();
  }
  addEventListener('popstate', async (e) => {
    if (!e.state) { const o = parse(location.hash); if (o) { const h = snap(); closeHits(); await open(o); entry = { cur: snap(), prev: h }; log('replace'); backBar(); } return; } // 直接改動網址
    if (e.state && e.state.cur) { closeHits(); if ($('#dlg').open) $('#dlg').close(); restore(e.state); }
  });
  const back = () => (logs ? history.back() : restore({ cur: entry.prev, prev: null }));
  const tabName = (k) => ({ now: L('局勢', 'Situation'), place: placeWord(), nature: isOld() ? L('戰事', 'Events') : L('山川', 'Nature'), people: L('人物', 'People') })[k];
  /* 詳情頁頂部的返回按鈕，註明返回何處 */
  function backBar() {
    const o = $('#back'), p = entry.prev; if (o) o.remove();
    if (!p || st.ses || st.mode !== 'browse' || !(st.sel || st.group)) return;
    const to = p.mode !== 'browse' ? (p.mode === 'learn' ? L('學習', 'Learn') : L('溫習', 'Review')) : p.id && DATA.items[p.id] ? nm(DATA.items[p.id]) : p.map !== set.map ? mn(DATA[p.map]) : p.group ? gn(p.group) : tabName(p.tab);
    panel.insertAdjacentHTML('afterbegin', `<button id="back" data-act="back" aria-label="${L('返回', 'Back to ')}${esc(to)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span>${L('返回', 'Back to ')}${esc(to)}</span></button>`);
  }
  async function select(i, opt = {}) {
    const h = snap();
    if (i && i.map !== set.map) await useMap(i.map);
    if (i && i.t === 'm') i = null;
    if (i && i.year && isOld() && !i.near(set[sk()])) { set[sk()] = i.slice; SRS.store(); MAP.config(set); } // 轉至該事件的年代
    if (st.mode !== 'browse') { st.mode = 'browse'; st.ses = null; }
    st.sel = i; st.group = opt.group || null; st.field = '';
    render(); panel.scrollTop = 0; mark(h, opt.swap);
    if (i) MAP.focus(i); else if (st.group) MAP.group(st.group); else MAP.home();
  }

  /* ---------- 學習單元 ---------- */
  function units(map) {
    const m = DATA[map], U = [];
    const cut = (list, kind, name, adv) => {
      if (!list.length) return;
      const n = Math.ceil(list.length / 8), size = Math.ceil(list.length / n);
      for (let i = 0; i < n; i++) U.push({ id: `${map}|${kind}|${adv ? '進階' : ''}${name}${n > 1 ? '|' + i : ''}`, kind, map, name: (adv ? L('進階：', 'More: ') : '') + L(name, kind === 'f' ? m.kinds[1][Object.keys(m.kinds[0]).find((k) => m.kinds[0][k] === name)] : m.groupsEn[name]) + (n > 1 ? L(`（${N[i]}）`, ` (${i + 1})`) : ''), items: list.slice(i * size, (i + 1) * size) });
    };
    for (const g of m.groups) cut(m.regions.filter((r) => r.group === g), 'r', g);
    for (const g of m.groups) cut(m.cities.filter((c) => c.group === g && !c.same && !c.adv), 'c', g);
    if (set.adv) for (const g of m.groups) cut(m.cities.filter((c) => c.group === g && c.adv), 'c', g, true);
    for (const k in m.kinds[0]) cut(m.feats.filter((f) => f.kind === k), 'f', m.kinds[0][k]);
    return U;
  }
  const langs = SRS.langs;
  const prog = (u) => {
    const ks = u.items.flatMap((i) => langs(u.map).map((l) => SRS.cards[`${i.id}#${l}`]));
    return { a: ks.filter((c) => c && c.b >= 1).length / ks.length, b: ks.filter((c) => c && c.b >= 4).length / ks.length };
  };
  function learn() {
    const all = units(set.map), us = all.filter((u) => u.kind === st.kind), next = us.find((u) => prog(u).a < 1);
    const lab = { r: placeWord(), c: L('城市', 'Cities'), f: isOld() ? L('戰事', 'Events') : L('山川', 'Nature') };
    panel.innerHTML = `<h2>${L('分區學習', 'Learn by area')}</h2><p>${L('每組三至八個地方。先逐一認識位置、名稱及讀音，再看圖作答；答對者自動編入溫習。', 'Each set has three to eight places. Study their positions, names and sounds, then answer from the map. What you answer is scheduled for review.')}</p>
      <div class="tabs">${Object.entries(lab).map(([k, v]) => `<button data-kind="${k}" aria-pressed="${st.kind === k}">${v}</button>`).join('')}</div>
      ${st.kind === 'c' && M().cities.some((c) => c.adv) ? `<button class="tick" data-act="adv" aria-pressed="${!!set.adv}">${L(`包括進階城市（${M().cities.filter((c) => c.adv).length} 個）`, `Include more cities (${M().cities.filter((c) => c.adv).length})`)}</button>` : ''}
      <div class="tests" role="group" aria-label="${L('考核名稱', 'Names tested')}"><span>${L('考核名稱', 'Names tested')}</span>${[['zh', L('中文', 'Chinese')], ['en', L('英文', 'English')]].map(([l, v]) => `<button class="tick" data-test="${l}" aria-pressed="${langs(set.map).includes(l)}">${v}</button>`).join('')}</div>
      ${next ? `<button class="btn go" style="margin:12px 0 16px" data-unit="${next.id}">${prog(next).a > 0 ? L('繼續', 'Continue') : L('開始', 'Start')}${colon()}${next.name}</button>` : `<p>${L('此類別已全部學過，請按時溫習。', 'You have learnt everything in this category. Keep up your reviews.')}</p>`}
      ${us.map((u) => { const p = prog(u); return `<button class="unit" data-unit="${u.id}"><b>${u.name}</b><small>${p.b === 1 ? L('已熟記', 'Mastered') : p.a === 1 ? L('已學', 'Learnt') : p.a > 0 ? L('已學 ', '') + `${Math.round(p.a * 100)}%` + L('', ' learnt') : `${u.items.length} ${L('個', 'places')}`}</small><small style="grid-column:1/-1">${u.items.map((i) => esc(nm(i).replace(/（.*）| \(.*\)/, ''))).join(L('、', ', '))}</small><span class="bar"><i style="width:${p.b * 100}%;background:var(--main)"></i><i style="width:${(p.a - p.b) * 100}%;background:color-mix(in srgb,var(--main) 45%,var(--panel2))"></i></span></button>`; }).join('')}`;
  }
  function openUnit(id) {
    const u = units(id.split('|')[0]).find((x) => x.id === id);
    /* 「學習此區」可能對應已拆分的單元 */
    const v = u || units(id.split('|')[0]).find((x) => x.id.startsWith(id));
    if (!v) return;
    const h = snap(); st.mode = 'learn'; st.kind = v.kind; st.sel = st.group = null; st.ses = { step: 'study', unit: v, items: v.items, i: 0 }; render(); studyMap(); mark(h);
  }
  function studyMap(quiet) {
    const i = st.ses.items[st.ses.i]; MAP.show({ hot: i, only: i }); i.t === 'r' ? MAP.context(i) : MAP.focus(i); panel.scrollTop = 0;
    const j = i.ja && SPEECH.voices.ja.length ? [[kata(i.ja.y), 'ja']] : i.zy && SPEECH.voices.cmn.length ? [[i.zh, 'cmn']] : [];
    const e = langs(i.map).includes('en') ? [[i.en, 'en']] : []; // 不考英文時，不自動讀英文
    if (set.auto && !quiet) en() ? say(...e, [i.zh, 'yue'], ...j) : say([i.zh, 'yue'], ...e, ...j);
  }
  function study() {
    const s = st.ses, i = s.items[s.i], last = s.i === s.items.length - 1;
    const ppl = i.t === 'r' ? i.people : i.t === 'c' ? i.region.people.filter((p) => p.place === i.zh) : [], who = ppl[s.who];
    const people = ppl.length ? `<h3>${L('代表人物', 'Notable people')}</h3><p class="note">${L('按人名可看生平事跡。', 'Press a name to read about the person.')}</p><div class="grid">${ppl.map((p, n) => `<button class="chip" data-who="${n}" aria-pressed="${p === who}">${esc(nm(p))}</button>`).join('')}</div>${who ? `<ul class="rows" id="who">${person(who, false, true)}</ul>` : ''}` : '';
    panel.innerHTML = `<div class="prog"><span>${s.unit.name}${L('　', ': ')}${s.i + 1}${L('／', '/')}${s.items.length}</span><span class="bar"><i style="width:${(s.i + 1) / s.items.length * 100}%"></i></span><button class="link" data-act="quit">${L('離開', 'Leave')}</button></div>
      <h2>${esc(nm(i))}</h2>${names(i)}<p>${esc(info(i))}</p>
      ${i.t === 'r' && !i.cities[0].same ? `<p>${capital(i)}${colon()}${esc(nm(i.cities[0]))} ${esc(sub(i.cities[0]))}</p>` : ''}
      ${i.t === 'c' ? `<p>${L('所屬：', 'Located in: ')}${esc(nm(i.region))}</p>` : ''}
      <div class="pn"><button class="btn" data-act="prev" ${s.i ? '' : 'disabled'}>${L('上一個', 'Previous')}</button><button class="btn go" data-act="${last ? 'quiz' : 'next'}">${last ? L('開始測驗', 'Start quiz') : L('下一個', 'Next')}</button></div>
      ${last ? '' : `<p style="text-align:center"><button class="link" data-act="quiz">${L('略過，直接測驗', 'Skip to the quiz')}</button></p>`}${people}${i.more || i.facts ? `<h3>${L('詳細資料', 'In detail')}</h3><dl>${detail(i)}</dl>` : ''}${share()}`;
  }

  /* ---------- 測驗 ---------- */
  const mix = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function startQuiz(keys, back) {
    const h = snap(); st.ses = { step: 'quiz', q: keys, i: 0, total: keys.length, right: 0, done: 0, wrong: new Set(), back, unit: st.ses && st.ses.unit };
    mark(h); ask();
  }
  function options(i, l) {
    const m = DATA[i.map], pool = (i.t === 'r' ? m.regions : i.t === 'c' ? m.cities.filter((c) => !c.same && (!c.adv || i.adv)) : m.feats).filter((x) => x !== i && x[l] !== i[l]);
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
  function quiz() {
    const s = st.ses, i = s.item, l = s.l, what = i.t === 'f' ? L({ 山: '山脈', 河: '河流', 湖: '湖泊', 海: '海域', 地: '地形區', 戰: '戰爭或戰役', 事: '事件' }, { 戰: 'war or battle', 事: 'event', 山: 'mountain range', 河: 'river', 湖: 'lake', 海: 'sea area', 地: 'landform' })[i.kind] : i.t === 'c' ? L('城市', 'city') : ({ eo: L('歷史地區', 'historical land'), su: L('歷史地區', 'historical land'), ru: L('國家或地區', 'country or region'), jp: L('都道府縣', 'prefecture'), tw: L('縣市', 'county or city'), na: L('州或省', 'state or province'), oc: L('州或島嶼', 'state or island'), eu: L('國家', 'country'), as: L('國家', 'country'), sa: L('邦或國家', 'state or country'), me: L('國家', 'country') }[i.map] || L('省區', 'provincial region'));
    const bar = `<div class="prog"><span>${s.done}${L('／', '/')}${s.total}</span><span class="bar"><i style="width:${s.done / s.total * 100}%"></i></span><button class="link" data-act="quit">${L('離開', 'Leave')}</button></div>`;
    const body = s.opts ? `<div class="opts">${s.opts.map((o, n) => `<button class="opt ${l === 'en' ? 'l' : ''} ${s.res ? (o === i ? 'ok' : s.res.pick === n ? 'no' : '') : ''}" data-opt="${n}" ${s.res ? 'disabled' : ''}><kbd>${n + 1}</kbd>${esc(o[l])}</button>`).join('')}</div>`
      : `<form id="typed" class="opts" style="grid-template-columns:minmax(0,1fr)"><input id="ans" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${l === 'en' ? L('輸入英文名稱', 'Type the English name') : L('輸入中文名稱', 'Type the Chinese name')}" value="${esc(s.res ? s.res.text : '')}" ${s.res ? 'disabled' : ''}>${s.res ? '' : `<div class="pn" style="margin:0"><button type="button" class="btn" data-act="skip">${L('不知道', 'I don’t know')}</button><button class="btn go">${L('確定', 'Check')}</button></div>`}</form>`;
    const ans = s.res ? `<div class="ans ${s.res.ok ? 'y' : 'x'}"><strong>${s.res.ok ? L('答對', 'Correct') : L('答錯', 'Incorrect')}${colon()}${esc(nm(i))}</strong>${names(i)}<p>${esc(info(i))}</p><button class="btn go" data-act="more">${s.i + 1 < s.q.length ? L('下一題', 'Next question') : L('查看結果', 'See results')}</button></div>` : '';
    panel.innerHTML = `${bar}<p class="ask">${L(`紅色標示的${what}，${l === 'en' ? '英文' : '中文'}名稱是甚麼？`, `What is the ${l === 'en' ? 'English' : 'Chinese'} name of the ${what} marked in red?`)}</p>${body}${ans}`;
  }
  const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/&/g, 'and').replace(/[’‘'.\-–·\s（）()，]/g, '');
  function match(i, l, text) {
    const t = norm(text); if (!t) return false;
    const base = i[l], ok = new Set([base, base.replace(/[（(].*?[）)]/g, ''), ...(base.match(/[（(](.*?)[）)]/) || []).slice(1)].map(norm));
    if (l === 'en') for (const v of [...ok]) ok.add(v.replace(/^(lake|the|gulfof|bayof)/, '')).add(v.replace(/(river|sea|lake|mountains|ocean|plateau|basin|city|county)$/, ''));
    else { if (i.full) ok.add(norm(i.full.replace(/（.*）/, ''))); if (i.alt) i.alt.split('；').forEach((a) => ok.add(norm(a.replace(/（.*）/, '')))); for (const v of [...ok]) ok.add(v.replace(/(山脈|河|江|湖|市)$/, '')); }
    if (l === 'zh' && i.ja) { ok.add(norm(i.ja.k)).add(norm(i.ja.y)); if (i.t === 'r') for (const v of [...ok]) ok.add(v.replace(/[縣県府都]$/, '')); }
    if (l === 'zh' && i.zy && i.t === 'r') ok.add(norm(i.zh.slice(0, -1)));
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
    panel.innerHTML = `<h2>${L('完成', 'Finished')}</h2><p><span class="num">${s.right}</span> ${L(`／ ${s.total} 題首次答對`, `of ${s.total} right first time`)}</p>
      ${bad.length ? `<h3>${L('須多加留意', 'Needs more practice')}</h3><ul class="rows">${bad.map((i) => `<li><div class="n">${two(i)}</div><div class="v">${says(i)}</div></li>`).join('')}</ul>` : `<p>${L('全部首次答對。', 'Every answer was right first time.')}</p>`}
      <div style="display:grid;gap:10px;margin-top:22px">${next ? `<button class="btn go" data-unit="${next.id}">${L('下一組：', 'Next set: ')}${next.name}</button>` : ''}<button class="btn" data-act="quit">${L('返回', 'Back')}</button></div>`;
  }

  /* ---------- 溫習 ---------- */
  const dueBy = (s) => DATA.MAPS.map((k) => [k, SRS.due(k).length]).filter((x) => x[1]).map(([k, n]) => `${mn(DATA[k])} ${n}`).join(s);
  function review() {
    const due = SRS.due(), ks = Object.keys(SRS.cards).filter(SRS.live), n = SRS.STEPS.map(() => 0);
    ks.forEach((k) => n[SRS.cards[k].b]++);
    const lab = L(['須重溫', '一日', '兩日', '四日', '八日', '十六日', '三十五日', '八十日'], ['Relearn', '1 day', '2 days', '4 days', '8 days', '16 days', '35 days', '80 days']), top = Math.max(1, ...n);
    const nx = ks.length && !due.length ? new Date(Math.min(...ks.map((k) => SRS.cards[k].d))) : null;
    const weak = [...new Set(ks.filter((k) => SRS.cards[k].w > 1 && SRS.cards[k].b < 4).sort((a, b) => SRS.cards[b].w - SRS.cards[a].w).map((k) => DATA.items[k.slice(0, k.lastIndexOf('#'))]).filter(Boolean))].slice(0, 12);
    panel.innerHTML = `<h2>${L('溫習', 'Review')}</h2>` + (!ks.length ? `<p>${L('尚未有溫習項目。先完成一組學習，答過的地方便會按時在此出現。', 'Nothing to review yet. Finish a set first, and the places you answered will come back here on schedule.')}</p><button class="btn go" data-mode="learn">${L('開始學習', 'Start learning')}</button>`
      : `${due.length ? `<p><span class="num">${due.length}</span> ${L(`題到期（${dueBy('，')}）`, `due (${dueBy(', ')})`)}</p><button class="btn go" data-act="review">${L('溫習', 'Review')} ${Math.min(due.length, set.max)}${L(' 題', '')}</button>` : `<p>${L(`今日已無到期題目。下次溫習：${nx.getMonth() + 1} 月 ${nx.getDate()} 日。`, `Nothing more is due today. Next review: ${nx.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}.`)}</p><button class="btn go" data-mode="learn">${L('學習新一組', 'Learn a new set')}</button>`}
      <h3>${L('記憶情況', 'Memory')}</h3><p class="note">${L(`答對則延長下次溫習的相隔日數，答錯則重新開始。共 ${ks.length} 題。`, `A right answer lengthens the gap before the next review; a wrong one starts it again. ${ks.length} questions in all.`)}</p>
      ${n.map((v, i) => `<div class="box"><span style="all:unset">${lab[i]}</span><span style="width:${v / top * 100}%"></span><b>${v}</b></div>`).join('')}
      ${weak.length ? `<h3>${L('較易混淆', 'Often missed')}</h3><div class="grid">${weak.map(chip).join('')}</div>` : ''}`);
  }
  function dueBadge() { const n = SRS.due().length, b = $('#due'); b.textContent = n; b.hidden = !n; }

  /* ---------- 共用 ---------- */
  function render() {
    const base = DATA.NOW[set.map] || set.map;
    $('#mapsel').textContent = mn(DATA[base]);
    $('#maps').innerHTML = DATA.MAPS.filter((k) => !DATA.NOW[k]).map((k) => `<button data-map="${k}" aria-pressed="${k === base}"><b>${mn(DATA[k])}</b>${DATA.PAST[k] ? `<small>${pastName(k)}</small>` : ''}</button>`).join('');
    $('#era').hidden = !DATA.PAST[base];
    $('#era').innerHTML = !DATA.PAST[base] ? '' : [[base, L('現代', 'Today')], { cn: ['by', L('北洋', '1916–28')], eu: ['eo', L('歷史', '1180–1789')], ru: ['su', L('蘇聯', '1924–89')] }[base]].map(([k, v]) => `<button data-era="${k}" aria-pressed="${k === set.map}">${v}</button>`).join('');
    $('#time').hidden = !isOld(); if (isOld()) $('#time').innerHTML = M().slices.map((s, n) => `<button data-slice="${n}" aria-pressed="${n === set[sk()]}" aria-label="${esc(L(s.zh, s.en).slice(0, 2).join(L('：', ': ')))}">${s.id}</button>`).join('');
    $$('#modes button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === st.mode));
    $$('#lang button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === set.lang));
    $('#layers').innerHTML = (isOld() ? [['主', set.map === 'su' ? L('領導人', 'Leaders') : set.map === 'eo' ? L('統治者', 'Rulers') : L('主政者', 'Rulers')], ['戰', L('戰事', 'Events')], ['城', L('城市', 'Cities')], ['河', L('河流', 'Rivers')]] : [['城', L('城市', 'Cities')], ['山', L('山脈', 'Mountains')], ['河', L('河流', 'Rivers')], ['海', L('湖海', 'Water')], ['地', L('地形', 'Landforms')]]).map(([k, v]) => `<button data-layer="${k}" aria-pressed="${set.layers[k] !== false}">${v}</button>`).join('');
    $('#legend').innerHTML = legend();
    chrome(); crumb(); dueBadge(); far(); hold(); keep();
    const s = st.ses;
    if (s) return { study, quiz, end }[s.step]();
    if (st.mode === 'browse') { MAP.show({ sel: st.sel, group: st.group, nature: !isOld() && set.tab === 'nature' && !st.sel && !st.group }); browse(); backBar(); } else { MAP.show({}); st.mode === 'learn' ? learn() : review(); }
  }
  const pastName = (k) => ({ cn: L('附北洋時期', 'with the Warlord Era'), eu: L('附 1180、1450、1789 年', 'with 1180, 1450 and 1789'), ru: L('附蘇聯 1924 至 1989 年', 'with the Soviet Union, 1924 to 1989') })[k];
  const menu = (on) => { $('#maps').classList.toggle('open', on); $('#mapsel').setAttribute('aria-expanded', on); };
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.pick')) menu(false); });
  let asked = 0;
  async function useMap(k) {
    set.map = k; SRS.store();
    const n = ++asked, late = () => { if (n === asked) toast(L('網絡較慢，仍在載入地圖……', 'The network is slow. Still loading the map…')); };
    MAP.slow(late);
    try { await MAP.load(k); } catch (e) { if (n === asked) panel.innerHTML = `<h2>${L('地圖未能載入', 'The map did not load')}</h2><p>${L('已重試數次仍未成功，請檢查網絡。', 'Several tries failed. Please check your connection.')}</p><button class="btn go" data-act="retry">${L('再試一次', 'Try again')}</button>`; throw e; }
    if (n !== asked) return new Promise(() => {}); // 載入期間已改選其他地圖
    if (isOld() && !M().slices[set[sk()]]) set[sk()] = k === 'by' ? 4 : 1;
  }
  async function go(mode) { const h = snap(); if (mode !== 'browse') set.wide = false; st.mode = mode; st.ses = null; st.sel = st.group = null; render(); MAP.home(); panel.scrollTop = 0; mark(h); }

  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.say) return say([d.text, d.say]);
    if (b.id === 'mapsel') return menu(!$('#maps').classList.contains('open'));
    if (d.map) menu(false);
    if (d.id) { closeHits(); return select(DATA.items[d.id], { swap: 'swap' in d }); }
    if (d.era) { if (d.era === set.map) return; const h = snap(); await useMap(d.era); if (st.ses || st.mode !== 'browse') st.ses = null; st.sel = st.group = null; st.field = ''; render(); MAP.refit(); panel.scrollTop = 0; mark(h); return; }
    if (d.slice) { set[sk()] = +d.slice; SRS.store(); MAP.config(set); const y = panel.scrollTop; render(); panel.scrollTop = y; return relog(); }
    if (d.map) { if (d.map === (DATA.NOW[set.map] || set.map) && st.mode === 'browse') return select(null); const h = snap(); await useMap(d.map); st.sel = st.group = st.ses = null; st.field = ''; render(); MAP.refit(); mark(h); return MAP.home(); }
    if (d.mode) return go(d.mode);
    if (d.who) { // 學習卡：展開或收起人物事跡
      const y = panel.scrollTop; st.ses.who = st.ses.who === +d.who ? null : +d.who; study(); panel.scrollTop = y;
      $(`[data-who="${d.who}"]`).focus({ preventScroll: true }); const w = $('#who'); if (w) w.scrollIntoView({ block: 'nearest' }); return;
    }
    if (d.test) { // 考核語言：至少保留一種
      const now = langs(set.map), on = ['zh', 'en'].filter((l) => (l === d.test) !== now.includes(l));
      if (!on.length) return toast(L('中文及英文須至少選擇一種。', 'Please keep at least one language.'));
      set.test = { ...set.test, [set.map]: on }; SRS.store(); const y = panel.scrollTop; render(); panel.scrollTop = y; const f = $(`[data-test=${d.test}]`); if (f) f.focus({ preventScroll: true }); return;
    }
    if (d.group) return select(null, { group: d.group });
    if (d.home) { if (d.home !== '1') set[isOld() ? 'tabBy' : 'tab'] = d.home; return select(null); }
    if (d.tab) { set[isOld() ? 'tabBy' : 'tab'] = d.tab; SRS.store(); return render(); }
    if (d.kind) { st.kind = d.kind; render(); return relog(); }
    if (d.field !== undefined) { st.field = d.field; const y = panel.scrollTop; render(); panel.scrollTop = y; return; }
    if (d.unit) return openUnit(d.unit);
    if (d.opt) { const s = st.ses, o = s.opts[+d.opt]; return answer(o === s.item, { pick: +d.opt }); }
    if (d.lang) { set.lang = d.lang; SRS.store(); MAP.config(set); return render(); }
    if (d.layer) {
      const on = (set.layers[d.layer] = set.layers[d.layer] === false); SRS.store(); MAP.config(set);
      if (MAP.far(d.layer)) toast(on ? L(`已開啟「${b.textContent}」，放大地圖後便會顯示。`, `${b.textContent} switched on. Zoom in to see them.`) : L(`已關閉「${b.textContent}」。`, `${b.textContent} switched off.`));
      return render();
    }
    if (d.z) return d.z === 'home' ? MAP.home() : MAP.zoomBy(d.z === 'in' ? 1.7 : 1 / 1.7, undefined, undefined, true);
    if (d.act) acts[d.act](b);
    if (b.id === 'cfg') settings();
    if (b.id === 'more') sheet(!$('#sheet').classList.contains('open'));
    if (b.id === 'key') key(!$('#legend').classList.contains('open'));
    if (b.id === 'wide') { set.wide = !set.wide; SRS.store(); chrome(); }
    if (b.id === 'ui') { set.ui = L('en', 'zh'); SRS.store(); const u = st.ses && st.ses.unit; if (u) st.ses.unit = units(u.map).find((x) => x.id === u.id); const y = panel.scrollTop; MAP.config(set); render(); panel.scrollTop = y; MAP.refit(!st.ses && !st.sel && !st.group); }
  });
  const start = () => useMap(set.map).then(() => { render(); MAP.home(); });
  const acts = {
    retry() { start(); },
    next() { st.ses.i++; st.ses.who = null; render(); studyMap(); }, prev() { st.ses.i--; st.ses.who = null; render(); studyMap(); },
    quiz() { startQuiz(mix(st.ses.items.flatMap((i) => langs(i.map).map((l) => `${i.id}#${l}`))), 'learn'); },
    async review() { await DATA.all(); startQuiz(SRS.due().filter((k) => DATA.items[k.slice(0, k.lastIndexOf('#'))]).slice(0, set.max), 'review'); },
    more, skip() { answer(false, { text: '' }); },
    back,
    async share() { const u = location.href.split('#')[0] + url(), t = document.title; if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: t, url: u }); } catch (e) { /* 使用者取消 */ } return; } try { await navigator.clipboard.writeText(u); toast(L('已複製此頁連結。', 'Link copied.')); } catch (e) { toast(u); } },
    quit() { const p = entry.prev; if (entry.cur && entry.cur.ses && p && !p.ses && p.mode === st.mode) back(); else go(st.mode); },
    adv() { set.adv = !set.adv; SRS.store(); render(); },
    close() { $('#dlg').close(); },
    async copy() { const t = $('#io'); t.value = JSON.stringify({ cards: SRS.cards, reset: SRS.reset }); t.select(); try { await navigator.clipboard.writeText(t.value); toast(L('已複製。', 'Copied.')); } catch (e) { toast(L('請自行複製文字框內的文字。', 'Please copy the text in the box yourself.')); } },
    paste() { try { const o = JSON.parse($('#io').value); if (!o || !o.cards) throw 0; SRS.merge(o.cards, 0); SRS.save(); toast(L(`已匯入，現有 ${Object.keys(SRS.cards).length} 題。`, `Imported. You now have ${Object.keys(SRS.cards).length} questions.`)); if (!st.ses) render(); } catch (e) { toast(L('內容格式不符，未有匯入。', 'That text is not a valid record, so nothing was imported.')); } },
    wipe(b) { if (b.dataset.sure) { SRS.clear(); toast(L('學習紀錄已清除。', 'Your record has been cleared.')); $('#dlg').close(); go(st.mode); } else { b.dataset.sure = 1; b.textContent = L('再按一次，確定清除', 'Press again to clear'); } },
  };
  document.addEventListener('submit', (e) => { e.preventDefault(); if (e.target.id === 'typed') { const v = $('#ans').value.trim(); if (v) answer(match(st.ses.item, st.ses.l, v), { text: v }); } });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('#maps').classList.contains('open')) { menu(false); return $('#mapsel').focus(); }
    const s = st.ses; if ($('#dlg').open || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,textarea,select')) return;
    if (!s) { if (e.key === 'Escape' && st.mode === 'browse' && (st.sel || st.group)) { const r = st.sel; select(r && r.t === 'c' ? r.region : null, r && r.t === 'r' ? { group: r.group } : {}); } return; }
    if (s.step === 'quiz' && s.opts && !s.res && /^[1-4]$/.test(e.key) && s.opts[e.key - 1]) return answer(s.opts[e.key - 1] === s.item, { pick: e.key - 1 });
    if (s.step === 'quiz' && s.res && e.key === 'Enter' && !e.target.closest('button')) return more();
    if (s.step === 'study' && e.key === 'ArrowRight') return s.i < s.items.length - 1 ? acts.next() : acts.quiz();
    if (s.step === 'study' && e.key === 'ArrowLeft' && s.i) acts.prev();
  });
  MAP.pick((i) => { if (st.ses) return; if (i) { if (i !== st.sel) select(i); } else if (st.sel || st.group) select(null); });

  /* ---------- 手機、摺機及平板：可上下拉動的資料欄 ---------- */
  const main = $('main'), grip = $('#grip'), slim = matchMedia('(max-width:900px)'), kindOf = () => (st.mode === 'browse' ? 'sheet' : 'sheet2');
  function hold() {
    const s = st.ses && st.ses.step !== 'study' ? 'fit' : set[kindOf()];
    main.dataset.sheet = s; main.style.gridTemplateRows = '';
    grip.setAttribute('aria-expanded', s !== 'peek'); grip.lastElementChild.textContent = s === 'peek' ? L('展開資料', 'Show details') : L('收起，放大地圖', 'Hide, enlarge map');
  }
  const pull = (s) => { set[kindOf()] = s; SRS.store(); hold(); };
  let drag = null, dragged = false;
  main.addEventListener('pointerdown', (e) => {
    dragged = false;
    if (!slim.matches || main.dataset.sheet === 'fit' || !(e.target.closest('#grip') || (main.dataset.sheet === 'peek' && e.target.closest('#panel')))) return;
    drag = { id: e.pointerId, y: e.clientY, h: panel.offsetHeight, t: e.timeStamp };
  });
  addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag.y - e.clientY; if (!dragged && Math.abs(d) < 8) return;
    dragged = true; main.classList.add('pulling');
    main.style.gridTemplateRows = `minmax(0,1fr) auto ${Math.max(60, Math.min(main.offsetHeight * 0.86, drag.h + d))}px`;
  });
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag.y - e.clientY, fast = Math.abs(d) / Math.max(1, e.timeStamp - drag.t) > 0.5 && Math.abs(d) < 150, all = ['peek', 'half', 'full'], at = all.indexOf(main.dataset.sheet), f = panel.offsetHeight / main.offsetHeight;
    drag = null; main.classList.remove('pulling'); if (!dragged) return;
    pull(e.type === 'pointercancel' ? all[at] : fast ? all[Math.max(0, Math.min(2, at + Math.sign(d)))] : f < 0.32 ? 'peek' : f < 0.65 ? 'half' : 'full');
  };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  /* 拖動後不當作點按；收起時按空白處或分頁即展開 */
  main.addEventListener('click', (e) => {
    if (dragged) { dragged = false; if (e.target.closest('#grip,#panel')) { e.stopPropagation(); e.preventDefault(); } return; }
    if (!slim.matches || main.dataset.sheet === 'fit') return;
    if (e.target.closest('#grip')) return pull(main.dataset.sheet === 'peek' ? 'half' : 'peek');
    if (main.dataset.sheet === 'peek' && e.target.closest('#panel') && (!e.target.closest('button') || e.target.closest('.tabs'))) pull('half');
  }, true);

  /* ---------- 搜尋 ---------- */
  const q = $('#q'), hits = $('#hits'), closeHits = () => { hits.hidden = true; q.value = ''; };
  /* 名稱以外，亦搜尋簡介、事跡及詳細資料，並摘錄相關文字 */
  const within = (i, t) => {
    const all = [i.info, i.infoEn, i.deed, i.deedEn, ...(i.more ? [...i.more.zh, ...i.more.en] : []), ...(i.facts ? [i.facts.zh, i.facts.en] : [])], low = t.toLowerCase();
    for (const s of all) { const n = s ? s.toLowerCase().indexOf(low) : -1; if (n < 0) continue; const w = /[\u4e00-\u9fff]/.test(s) ? 14 : 36, a = Math.max(0, n - w), b = Math.min(s.length, n + t.length + w); return `${a ? '…' : ''}${esc(s.slice(a, n))}<mark>${esc(s.slice(n, n + t.length))}</mark>${esc(s.slice(n + t.length, b))}${b < s.length ? '…' : ''}`; }
    return '';
  };
  q.addEventListener('focus', () => DATA.all().catch(() => {}));
  q.addEventListener('input', () => {
    const t = norm(q.value.replace(/臺/g, '台')); if (!t) { hits.hidden = true; return; }
    const raw = q.value.trim().replace(/臺/g, '台'), pool = DATA.MAPS.filter((k) => DATA[k].ok).flatMap((k) => [...DATA[k].regions, ...DATA[k].cities.filter((c) => !c.same), ...DATA[k].feats, ...DATA[k].people]);
    const score = (i) => { const z = norm(i.zh), e = norm(i.en), a = (i.alt ? norm(i.alt) : '') + (i.ja ? ' ' + norm(i.ja.k) + ' ' + norm(i.ja.y) : '') + (i.old ? ' ' + norm(i.old) : ''); return z === t || e === t ? 0 : z.startsWith(t) || e.startsWith(t) ? 1 : z.includes(t) || e.includes(t) || a.includes(t) ? 2 : raw.length > 1 && (i.hit = within(i, raw)) ? 4 : 9; };
    const r = pool.map((i) => [score(i) + (DATA.MORE[(i.region || i).id] && i.t !== 'r' ? 0.5 : 0) + (DATA.NOW[i.map] ? 0.6 : 0), i]).filter((x) => x[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 14);
    hits.innerHTML = r.map(([n, i]) => `<button data-id="${esc(i.id || i.region.id)}"><b>${esc(nm(i))}</b><span class="latin" style="font-size:16px" lang="${L('en', 'zh-Hant')}">${esc(sub(i))}</span><small>${i.t === 'p' ? L('人物・', 'Person, ') + esc(nm(i.region)) : i.t === 'c' ? esc(nm(i.region)) : i.t === 'f' ? kn(i.kind) : mn(DATA[i.map])}${i.t !== 'r' && DATA.NOW[i.map] ? ({ by: L('（北洋）', ' (Warlord Era)'), su: L('（蘇聯）', ' (Soviet era)') }[i.map] || L('（歷史）', ' (historical)')) : ''}</small>${n >= 4 ? `<em>${i.hit}</em>` : ''}</button>`).join('') || `<p>${L('找不到相符的地方或人物。', 'No matching place or person.')}</p>`;
    hits.hidden = false;
  });
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const b = hits.querySelector('button'); if (b && !hits.hidden) b.click(); } if (e.key === 'Escape') closeHits(); });
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.find')) hits.hidden = true; if (!e.target.closest('#sheet,#more,#key')) { sheet(false); key(false); } });

  /* ---------- 設定 ---------- */
  function settings() {
    const sel = (id, name, o) => `<div class="fld"><label for="s-${id}">${name}</label><select id="s-${id}" data-set="${id}">${o.map(([v, n]) => `<option value="${esc(v)}" ${String(set[id]) === String(v) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`;
    const vs = (k) => (SPEECH.voices[k].length ? SPEECH.voices[k].map((v) => [v.name, v.name]) : [['', L('此裝置未有安裝', 'Not installed')]]);
    $('#dlg').innerHTML = `<h2>${L('設定', 'Settings')}</h2>
      <h3>${L('顯示', 'Display')}</h3>${sel('big', L('文字大小', 'Text size'), [[false, L('標準', 'Standard')], [true, L('大字（適合投影）', 'Large (for projecting)')]])}
      <h3>${L('測驗', 'Quiz')}</h3>${sel('how', L('作答方式', 'Answer by'), [['pick', L('四選一', 'Multiple choice')], ['type', L('輸入名稱', 'Typing')]])}${sel('max', L('每次溫習', 'Each review'), [10, 20, 40].map((n) => [n, `${n} ${L('題', 'questions')}`]))}<p class="note">${L('考核中文或英文名稱，可在各地圖的「學習」頁分別選擇。', 'Choose whether to test Chinese or English names on the Learn page of each map.')}</p>
      <h3>${L('發音', 'Pronunciation')}</h3>${sel('auto', L('自動讀出', 'Read aloud'), [[true, L('開啟', 'On')], [false, L('關閉', 'Off')]])}${sel('rate', L('語速', 'Speed'), [['normal', L('正常', 'Normal')], ['slow', L('慢速', 'Slow')]])}${sel('yueVoice', L('粵語', 'Cantonese'), vs('yue'))}${sel('enVoice', L('英式英語', 'British English'), vs('en'))}${sel('jaVoice', L('日語', 'Japanese'), vs('ja'))}${sel('cmnVoice', L('國語', 'Mandarin'), vs('cmn'))}
      <p class="note">${L('語音由裝置提供。如欠粵語，Windows 可於「設定 › 時間與語言 › 語音」新增「中文（香港特別行政區）」；iPhone 可於「設定 › 輔助使用 › 語音內容 › 聲音」下載。日語及國語語音的安裝方法相同，分別選「日本語」及「中文（台灣）」即可。Edge 瀏覽器內置的語音音質較佳。', 'Voices come from your device. If Cantonese is missing, on Windows add Chinese (Hong Kong SAR) under Settings › Time & language › Speech; on iPhone download it under Settings › Accessibility › Spoken Content › Voices. Add Japanese or Chinese (Taiwan) in the same way. The Edge browser has good built-in voices.')}</p>
      <h3>${L('學習紀錄', 'Learning record')}</h3><p class="note">${SRS.synced ? L('紀錄已與您的 Claude 帳戶同步，各裝置共用。', 'Your record is synced with your Claude account and shared by your devices.') : L('紀錄存於此瀏覽器。如要轉移至另一裝置，請複製下列文字，再於該裝置匯入。', 'Your record is kept in this browser. To move it to another device, copy the text below and import it there.')}</p>
      <textarea id="io" rows="3" aria-label="${L('學習紀錄文字', 'Learning record text')}"></textarea><div class="two"><button class="btn" data-act="copy">${L('複製紀錄', 'Copy record')}</button><button class="btn" data-act="paste">${L('由文字匯入', 'Import from text')}</button><button class="btn" data-act="wipe">${L('清除紀錄', 'Clear record')}</button></div>
      <h3>${L('資料說明', 'About the data')}</h3><p class="note">${L('歐洲及自然地理：Natural Earth（公有領域）。中國省界：阿里雲 DataV.GeoAtlas。日本部分河流及湖泊、台灣河流及湖泊：© OpenStreetMap contributors（ODbL）。台灣縣市界線：內政部（政府資料開放授權條款）；台灣地勢：SRTM 高程資料。地圖只供學習名稱及位置，界線經簡化，並不代表對任何領土爭議的立場。中國地圖按香港學校地圖慣例繪製；克里米亞按聯合國大會第 68/262 號決議繪入烏克蘭；科索沃地位未獲普遍承認，單獨列出以便學習。古代人物生卒年多有異說，僅列通行者。北洋時期地圖以今日縣界拼合約 1920 年代的省界，為約略範圍；各省主政者主要依據 rulers.org，同一省內常有多股勢力並存，圖上只標示其中主要者；十段線為其後所定，故不繪入。歐洲歷史地圖以今日行政區拼合（Natural Earth；NUTS 2021 © EuroGeographics），德意志、意大利等地小邦林立，合併標示，疆界只屬約略。', 'Europe and physical geography: Natural Earth (public domain). Chinese provincial boundaries: Alibaba Cloud DataV.GeoAtlas. Rivers and lakes of Taiwan and some of Japan: © OpenStreetMap contributors (ODbL). County boundaries of Taiwan: Ministry of the Interior (Open Government Data License); relief of Taiwan: SRTM. The maps are for learning names and positions only. Boundaries are simplified and take no position on any territorial dispute. China is drawn as in Hong Kong school atlases; Crimea is shown in Ukraine, following UN General Assembly resolution 68/262; Kosovo, whose status is not universally recognised, is listed separately for study. Dates of ancient figures are often disputed; the usual ones are given. On the Warlord Era map, provinces of about the 1920s are assembled from modern county boundaries and are approximate. Rulers mainly follow rulers.org; several forces often shared one province and only the main one is shown. The dashed line in the South China Sea dates from later and is left out. The historical map of Europe is assembled from modern administrative units (Natural Earth; NUTS 2021 © EuroGeographics). The many small states of Germany and Italy are grouped together, and borders are approximate.')}</p>
      <button class="btn go" data-act="close" style="margin-top:12px">${L('完成', 'Done')}</button>`;
    $('#dlg').showModal();
  }
  $('#dlg').addEventListener('change', (e) => {
    const k = e.target.dataset.set; if (!k) return;
    const v = e.target.value; set[k] = v === 'true' ? true : v === 'false' ? false : k === 'max' ? +v : v; SRS.store();
    if (k === 'yueVoice') say(['香港', 'yue']); if (k === 'enVoice') say(['Edinburgh', 'en']); if (k === 'jaVoice') say(['トウキョウ', 'ja']); if (k === 'cmnVoice') say(['台灣', 'cmn']);
    MAP.config(set); if (!st.ses) render(); else chrome();
  });
  $('#dlg').addEventListener('click', (e) => { if (e.target.id === 'dlg') e.target.close(); });

  /* ---------- 啟動 ---------- */
  window.APP = true;
  MAP.config(set);
  if (!DATA.MAPS.includes(set.map)) set.map = 'cn';
  const old = history.state, o = parse(location.hash);
  if (o) set.map = o.map;
  /* 其餘地圖的文字於畫面顯示後才下載，供搜尋、溫習及轉換地圖之用 */
  (async () => {
    let here = null; try { here = JSON.parse(sessionStorage.getItem(HERE)); } catch (e) { /* 忽略 */ }
    await useMap(set.map);
    if (old && old.cur) { entry = old; if (here && here.url === location.hash && await resume(here)) { /* 已接續 */ } else if (o) await open(o); else await restore(old); }
    else { if (o) await open(o); else { render(); MAP.home(); } entry = { cur: snap(), prev: null }; log('replace'); }
    await DATA.all().catch(() => {}); MAP.redraw(); if (!st.ses && st.mode !== 'browse') render(); else if (!st.ses) backBar();
    if (!q.hidden && q.value) q.dispatchEvent(new Event('input'));
    SRS.cloud(() => { dueBadge(); if (!st.ses && st.mode !== 'browse') render(); });
  })();
})();
