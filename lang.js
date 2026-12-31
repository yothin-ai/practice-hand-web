// Page language, picked in the gear menu. tr('ไทย', 'English') gives the text for the language in use now.
// Thai is written in the code; the English of each text sits next to it.
(function (G) {
  const L = { now: 'th', set: v => { L.now = v === 'en' ? 'en' : 'th'; }, tr: (th, en) => L.now === 'en' && en != null ? en : th };
  G.Lang = L;
})(typeof window !== 'undefined' ? window : globalThis);
