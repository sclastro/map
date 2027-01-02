/* 間隔重複溫習。每張卡：b 熟練級別、d 到期時間、t 最後作答時間、n 作答次數、w 答錯次數 */
(function (root) {
  const STEPS = [0, 1, 2, 4, 8, 16, 35, 80]; // 各級別相隔日數
  const KEY = 'yutu.v1';
  const S = { cards: {}, set: {}, reset: 0, STEPS };
  const listeners = [];
  /* 改用英文名稱的城市：舊卡鍵 → 新卡鍵，令原有溫習紀錄得以保留 */
  const RENAMED = {
    "eo/c/bra:'s-Hertogenbosch": "eo/c/bra:Den Bosch ('s-Hertogenbosch)",
    "eo/c/swa:Konstanz": "eo/c/swa:Constance",
    "eo/c/sty:Laibach (Ljubljana)": "eo/c/sty:Ljubljana (Laibach)",
    "eo/c/tyr:Bozen": "eo/c/tyr:Bolzano (Bozen)",
    "eo/c/swi:Zürich": "eo/c/swi:Zurich",
    "eo/c/boh:Brünn (Brno)": "eo/c/boh:Brno (Brünn)",
    "eo/c/boh:Kuttenberg (Kutná Hora)": "eo/c/boh:Kutná Hora (Kuttenberg)",
    "eo/c/sil:Liegnitz (Legnica)": "eo/c/sil:Legnica (Liegnitz)",
    "eo/c/brb:Brandenburg an der Havel": "eo/c/brb:Brandenburg (town)",
    "eo/c/den:Helsingør": "eo/c/den:Elsinore (Helsingør)",
    "eo/c/nwy:Nidaros (Trondheim)": "eo/c/nwy:Trondheim (Nidaros)",
    "eo/c/ice:Þingvellir": "eo/c/ice:Thingvellir",
    "eo/c/fin:Åbo (Turku)": "eo/c/fin:Turku (Åbo)",
    "eo/c/fin:Helsingfors (Helsinki)": "eo/c/fin:Helsinki (Helsingfors)",
    "eo/c/liv:Reval (Tallinn)": "eo/c/liv:Tallinn (Reval)",
    "eo/c/liv:Dorpat (Tartu)": "eo/c/liv:Tartu (Dorpat)",
    "eo/c/kur:Mitau (Jelgava)": "eo/c/kur:Jelgava (Mitau)",
    "eo/c/kur:Goldingen (Kuldīga)": "eo/c/kur:Kuldīga (Goldingen)",
    "eo/c/kur:Windau (Ventspils)": "eo/c/kur:Ventspils (Windau)",
    "eo/c/pru:Marienburg (Malbork)": "eo/c/pru:Malbork (Marienburg)",
    "eo/c/gal:Lemberg (Lviv)": "eo/c/gal:Lviv (Lemberg)",
    "eo/c/hun:Neusatz (Novi Sad)": "eo/c/hun:Novi Sad (Neusatz)",
    "eo/c/tra:Hermannstadt (Sibiu)": "eo/c/tra:Sibiu (Hermannstadt)",
    "eo/c/tra:Klausenburg (Cluj)": "eo/c/tra:Cluj (Klausenburg)",
    "eo/c/tra:Kronstadt (Brașov)": "eo/c/tra:Brașov (Kronstadt)",
    "eo/c/tra:Temeswar (Timișoara)": "eo/c/tra:Timișoara (Temeswar)",
    "eo/c/cro:Agram (Zagreb)": "eo/c/cro:Zagreb (Agram)",
    "eo/c/dal:Spalato (Split)": "eo/c/dal:Split (Spalato)",
    "eo/c/rum:Angora (Ankara)": "eo/c/rum:Ankara (Angora)",
    "eu/c/ch:Zürich": "eu/c/ch:Zurich",
  };
  const moved = (k) => { const [id, l] = k.split('#'); return RENAMED[id] ? `${RENAMED[id]}#${l}` : k; };
  const dayStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; };

  const MAPS = ['cn', 'by', 'eu', 'eo', 'as', 'jp', 'tw', 'ru', 'su', 'sa', 'me', 'na', 'oc'];
  /* 卡鍵格式：地圖/類別/名稱#語言。地圖清單只在 MAPS 一處，增加地圖時不致遺漏 */
  const KEYS = new RegExp(`^(${MAPS.join('|')})/[rcf]/.+#(zh|en)$`);
  S.MAPS = MAPS;
  /* 考核語言按地圖選擇，存於 set.test。未選擇者沿用舊設定 ask；東亞、日本及台灣的英文名稱多為當地語言的拼音，預設只考中文。
     取消考核的語言，其溫習卡保留但不列入溫習，重新選用即恢復 */
  const ZH = ['as', 'jp', 'tw'];
  S.langs = (map) => {
    const own = ((S.set.test || {})[map] || []).filter((l) => l === 'zh' || l === 'en');
    return own.length ? own : ZH.includes(map) || S.set.ask === 'zh' ? ['zh'] : S.set.ask === 'en' ? ['en'] : ['zh', 'en'];
  };
  S.live = (k) => S.langs(k.split('/')[0]).includes(k.slice(k.lastIndexOf('#') + 1));
  S.next = function (card, ok, now) {
    const c = card || { b: 0, d: 0, n: 0, w: 0 };
    const due = !card || c.d <= now;
    let b = c.b;
    if (!ok) b = 0;
    else if (due || b === 0) b = Math.min(b + 1, STEPS.length - 1);
    let d = c.d;
    if (!ok) d = now;
    else if (due || c.b === 0) { const x = dayStart(now); x.setDate(x.getDate() + STEPS[b]); d = x.getTime(); }
    return { b, d, t: now, n: c.n + 1, w: c.w + (ok ? 0 : 1) };
  };
  S.answer = function (key, ok) { S.cards[key] = S.next(S.cards[key], ok, Date.now()); S.save(); };
  S.due = (map, now = Date.now()) => Object.keys(S.cards).filter((k) => (!map || k.startsWith(map + '/')) && S.live(k) && S.cards[k].d <= now).sort((a, b) => S.cards[a].d - S.cards[b].d);
  S.valid = (c) => c && ['b', 'd', 't', 'n', 'w'].every((k) => Number.isFinite(c[k])) && c.b >= 0 && c.b < STEPS.length;
  /* 合併兩份進度：同一張卡取較新者 */
  S.merge = function (cards, reset) {
    let ch = false;
    if (reset > S.reset) { S.reset = reset; ch = true; }
    for (const old in cards || {}) { const k = moved(old); if (S.valid(cards[old]) && KEYS.test(k) && (!S.cards[k] || S.cards[k].t < cards[old].t)) { const { b, d, t, n, w } = cards[old]; S.cards[k] = { b, d, t, n, w }; ch = true; } }
    for (const k in S.cards) if (S.cards[k].t < S.reset) { delete S.cards[k]; ch = true; }
    return ch;
  };
  S.clear = function () { S.cards = {}; S.reset = Date.now(); S.save(); };
  S.onSave = (f) => listeners.push(f);
  S.store = function () { try { localStorage.setItem(KEY, JSON.stringify({ cards: S.cards, set: S.set, reset: S.reset })); } catch (e) { /* 私密瀏覽時無法儲存 */ } };
  S.save = function () { S.store(); listeners.forEach((f) => f()); };
  S.load = function () { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); S.set = o.set || {}; S.merge(o.cards, o.reset || 0); } catch (e) { /* 忽略損壞資料 */ } };

  /* 在 claude.ai 開啟時，另把進度存於雲端，供各裝置共用 */
  S.cloud = async function (onChange) {
    if (!root.claude || !root.claude.use) return;
    try {
      const [db, user] = await Promise.all([root.claude.use('db'), root.claude.use('user')]);
      if (!db || !user) return;
      const id = await user.id();
      if (!id) return;
      const ref = (m) => db.doc('data/users/' + id + '/cards-' + m);
      const last = {}; const ready = {}; const busy = {};
      const pack = (m) => JSON.stringify(Object.fromEntries(Object.entries(S.cards).filter(([k]) => k.startsWith(m + '/')).sort()));
      const push = async (m) => {
        if (!ready[m] || busy[m]) return;
        const s = pack(m), sig = s + S.reset;
        if (last[m] === sig) return;
        busy[m] = true;
        try { await ref(m).set({ cards: s, reset: S.reset }); last[m] = sig; } catch (e) { busy[m] = false; return; }
        busy[m] = false;
        if (pack(m) + S.reset !== last[m]) push(m);
      };
      for (const m of MAPS) ref(m).onSnapshot((snap) => {
        if (snap.exists) {
          const v = snap.data();
          try { if (S.merge(JSON.parse(v.cards), v.reset || 0)) { S.store(); onChange(); } last[m] = v.cards + (v.reset || 0); } catch (e) { /* 忽略 */ }
        }
        if (!snap.metadata || !snap.metadata.fromCache) { ready[m] = true; S.synced = true; push(m); }
      }, () => {});
      const all = () => MAPS.forEach(push);
      let timer;
      S.onSave(() => { clearTimeout(timer); timer = setTimeout(all, 1500); });
      addEventListener('visibilitychange', () => { if (document.hidden) all(); });
    } catch (e) { /* 雲端不可用時只存於本機 */ }
  };
  root.SRS = S;
  if (typeof module !== 'undefined') module.exports = S;
})(typeof window === 'undefined' ? globalThis : window);
