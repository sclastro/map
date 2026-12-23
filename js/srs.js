/* 間隔重複溫習。每張卡：b 熟練級別、d 到期時間、t 最後作答時間、n 作答次數、w 答錯次數 */
(function (root) {
  const STEPS = [0, 1, 2, 4, 8, 16, 35, 80]; // 各級別相隔日數
  const KEY = 'yutu.v1';
  const S = { cards: {}, set: {}, reset: 0, STEPS };
  const listeners = [];
  const dayStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; };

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
  S.due = (map, now = Date.now()) => Object.keys(S.cards).filter((k) => (!map || k.startsWith(map + '/')) && S.cards[k].d <= now).sort((a, b) => S.cards[a].d - S.cards[b].d);
  S.valid = (c) => c && ['b', 'd', 't', 'n', 'w'].every((k) => Number.isFinite(c[k])) && c.b >= 0 && c.b < STEPS.length;
  /* 合併兩份進度：同一張卡取較新者 */
  S.merge = function (cards, reset) {
    let ch = false;
    if (reset > S.reset) { S.reset = reset; ch = true; }
    for (const k in cards || {}) if (S.valid(cards[k]) && /^(cn|by|eu|eo)\/[rcf]\/.+#(zh|en)$/.test(k) && (!S.cards[k] || S.cards[k].t < cards[k].t)) { const { b, d, t, n, w } = cards[k]; S.cards[k] = { b, d, t, n, w }; ch = true; }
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
      for (const m of ['cn', 'by', 'eu', 'eo']) ref(m).onSnapshot((snap) => {
        if (snap.exists) {
          const v = snap.data();
          try { if (S.merge(JSON.parse(v.cards), v.reset || 0)) { S.store(); onChange(); } last[m] = v.cards + (v.reset || 0); } catch (e) { /* 忽略 */ }
        }
        if (!snap.metadata || !snap.metadata.fromCache) { ready[m] = true; S.synced = true; push(m); }
      }, () => {});
      const all = () => ['cn', 'by', 'eu', 'eo'].forEach(push);
      let timer;
      S.onSave(() => { clearTimeout(timer); timer = setTimeout(all, 1500); });
      addEventListener('visibilitychange', () => { if (document.hidden) all(); });
    } catch (e) { /* 雲端不可用時只存於本機 */ }
  };
  root.SRS = S;
  if (typeof module !== 'undefined') module.exports = S;
})(typeof window === 'undefined' ? globalThis : window);
