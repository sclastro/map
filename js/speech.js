/* 發音：粵語、英式英語及日語（只用於日本地圖）、國語（只用於台灣地圖），使用瀏覽器內置語音 */
(function () {
  const synth = window.speechSynthesis;
  const T = (window.SPEECH = { voices: { yue: [], en: [], ja: [], cmn: [] }, ok: !!synth });
  const like = { yue: ['HiuGaai', 'HiuMaan', 'Google', 'Sinji', 'Sin-ji'], en: ['Sonia', 'Libby', 'Google UK English Female', 'Serena', 'Kate', 'Daniel'], ja: ['Nanami', 'Google', 'Kyoko', 'O-ren', 'Haruka'], cmn: ['HsiaoChen', 'HsiaoYu', 'Google 國語', 'Meijia', 'Mei-Jia', 'Hanhan'] };
  const rank = (v, k) => { const i = like[k].findIndex((n) => v.name.includes(n)); return i < 0 ? 99 : i; };
  function refresh() {
    const all = synth.getVoices();
    T.loaded = all.length > 0;
    T.voices.yue = all.filter((v) => /^(zh[-_]HK|yue|zh[-_]Hant[-_]HK)/i.test(v.lang)).sort((a, b) => rank(a, 'yue') - rank(b, 'yue'));
    T.voices.en = all.filter((v) => /^en[-_]GB/i.test(v.lang)).sort((a, b) => rank(a, 'en') - rank(b, 'en'));
    T.voices.ja = all.filter((v) => /^ja/i.test(v.lang)).sort((a, b) => rank(a, 'ja') - rank(b, 'ja'));
    /* 國語先用台灣語音，沒有才用普通話語音 */
    const tw = (v) => (/TW/i.test(v.lang) ? 0 : 1);
    T.voices.cmn = all.filter((v) => /^(zh|cmn)/i.test(v.lang) && !/HK|MO|yue/i.test(v.lang)).sort((a, b) => tw(a) - tw(b) || rank(a, 'cmn') - rank(b, 'cmn'));
  }
  if (synth) { refresh(); if (synth.addEventListener) synth.addEventListener('voiceschanged', refresh); }
  const clean = (s) => s.replace(/（.*?）|\(.*?\)/g, '').replace(/[–·]/g, ' ');
  /* 英語語音未必認得波蘭文、冰島文等字母，讀前轉為普通字母；法文、德文常見的附加符號則保留 */
  const LET = { ł: 'l', Ł: 'L', đ: 'd', Đ: 'D', ð: 'd', þ: 'th', Þ: 'Th', ø: 'o', Ø: 'O', æ: 'ae', Æ: 'Ae', ı: 'i' };
  const plain = (s) => s.normalize('NFC').replace(/[^\x00-\x7fàâäçéèêëîïôöûùüñÀÂÄÇÉÈÊËÎÏÔÖÛÙÜÑ]/g, (c) => LET[c] || c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
  T.plain = plain;
  /* parts: [[文字, 'yue'|'en'|'ja'|'cmn'], …] */
  T.say = function (parts, set, warn) {
    if (!synth) return warn('none');
    refresh();
    synth.cancel();
    for (const [text, k] of parts) {
      const list = T.voices[k], u = new SpeechSynthesisUtterance(k === 'en' ? plain(clean(text)) : clean(text));
      const v = list.find((x) => x.name === set[k + 'Voice']) || list[0];
      if (T.loaded && !v) { warn(k); continue; }
      if (v) u.voice = v;
      u.lang = v ? v.lang.replace('_', '-') : { yue: 'zh-HK', en: 'en-GB', ja: 'ja-JP', cmn: 'zh-TW' }[k];
      u.rate = set.rate === 'slow' ? 0.65 : 0.92;
      synth.speak(u);
      T.last = u; // 保留參照，避免 Chrome 過早回收
    }
  };
})();
