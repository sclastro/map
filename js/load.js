/* 載入數據檔。網絡有時會令個別請求停住而不報錯，故須限時，並以另一途徑重試；最先完成者勝出 */
(function () {
  const jobs = {}, FILES = window.FILES || {}; // FILES：網站版的檔名對照表，由 tools/build-site.mjs 填入
  window.FILE = (u) => FILES[u] || u;
  window.LOAD = (u, ready, onSlow) => {
    if (ready && ready()) return Promise.resolve();
    if (jobs[u]) return jobs[u];
    return (jobs[u] = new Promise((ok, no) => {
      const src = FILE(u), web = /^http/.test(location.protocol), WAIT = [5000, 7000, 9000, 12000];
      let n = 0, timer, over = false;
      const end = (f, v) => { if (over) return; over = true; clearTimeout(timer); f(v); };
      const good = () => { if (!ready || ready()) end(ok); else next(); };
      const tag = (url) => { const s = document.createElement('script'); s.src = url; s.onload = good; s.onerror = () => { if (s.n === n) next(); }; s.n = n; document.head.append(s); };
      function next() {
        if (over) return;
        clearTimeout(timer);
        if (n >= WAIT.length) { delete jobs[u]; return end(no, new Error('load ' + u)); }
        const i = n++, again = `${src}?r=${Date.now()}`; // 網址不同，才不會排在停住的請求之後
        timer = setTimeout(next, WAIT[i]);
        if (i && onSlow) onSlow(i);
        if (i % 2 && web && window.fetch) { // 不附憑證的請求會使用另一條連線
          fetch(again, { credentials: 'omit', cache: 'no-store' }).then((r) => { if (!r.ok) throw 0; return r.text(); }).then((t) => { if (over || (ready && ready())) return good(); const s = document.createElement('script'); s.text = t; document.head.append(s); good(); }).catch(() => { if (n === i + 1) tag(again); });
        } else tag(i ? again : src);
      }
      next();
    }));
  };
})();
