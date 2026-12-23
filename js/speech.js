/* 發音：粵語及英式英語，使用瀏覽器內置語音 */
(function () {
  const synth = window.speechSynthesis;
  const T = (window.SPEECH = { voices: { yue: [], en: [] }, ok: !!synth });
  const like = { yue: ['HiuGaai', 'HiuMaan', 'Google', 'Sinji', 'Sin-ji'], en: ['Sonia', 'Libby', 'Google UK English Female', 'Serena', 'Kate', 'Daniel'] };
  const rank = (v, k) => { const i = like[k].findIndex((n) => v.name.includes(n)); return i < 0 ? 99 : i; };
  function refresh() {
    const all = synth.getVoices();
    T.loaded = all.length > 0;
    T.voices.yue = all.filter((v) => /^(zh[-_]HK|yue|zh[-_]Hant[-_]HK)/i.test(v.lang)).sort((a, b) => rank(a, 'yue') - rank(b, 'yue'));
    T.voices.en = all.filter((v) => /^en[-_]GB/i.test(v.lang)).sort((a, b) => rank(a, 'en') - rank(b, 'en'));
  }
  if (synth) { refresh(); if (synth.addEventListener) synth.addEventListener('voiceschanged', refresh); }
  const clean = (s) => s.replace(/（.*?）|\(.*?\)/g, '').replace(/[–·]/g, ' ');
  /* parts: [[文字, 'yue'|'en'], …] */
  T.say = function (parts, set, warn) {
    if (!synth) return warn('此瀏覽器不支援語音，請改用 Chrome、Edge 或 Safari。');
    refresh();
    synth.cancel();
    for (const [text, k] of parts) {
      const list = T.voices[k], u = new SpeechSynthesisUtterance(clean(text));
      const v = list.find((x) => x.name === set[k + 'Voice']) || list[0];
      if (T.loaded && !v) { warn(k === 'yue' ? '此裝置沒有粵語語音。安裝方法見「設定」。' : '此裝置沒有英式英語語音。安裝方法見「設定」。'); continue; }
      if (v) u.voice = v;
      u.lang = v ? v.lang.replace('_', '-') : k === 'yue' ? 'zh-HK' : 'en-GB';
      u.rate = set.rate === 'slow' ? 0.65 : 0.92;
      synth.speak(u);
      T.last = u; // 保留參照，避免 Chrome 過早回收
    }
  };
})();
