/* 多語言（繁中、日、英、韓）。程式裡一律寫中文原文 $t`第 ${n} 局`，原文就是查翻譯的鑰匙（'第 {0} 局'）；查不到就照原文顯示。
   翻譯檔 lang-en.js、lang-ja.js、lang-ko.js 只在用到那個語言時才下載。翻譯裡可以寫：
     {0}               代入第 1 個值，順序可以換、可以不用
     {0^}              代入後把第一個字母變大寫
     {0#cell|cells}    依數量選單數或複數
     {0@Jan|Feb|Mar}   依編號選字，從 1 開始
     [은/는]            韓文助詞，看前一個字有沒有尾音
   同樣的中文要翻成不同意思時，原文後面加 ##說明 來區分，說明不會顯示出來。 */
(() => {
  const NAMES = { 'zh-Hant': '繁體中文', ja: '日本語', en: 'English', ko: '한국어' }, KEY = 'bfs-lang';
  let D = null; const keys = new WeakMap(), bare = s => s.replace(/##.*$/, '');
  const keyOf = s => { let k = keys.get(s); if (!k) keys.set(s, k = s.reduce((a, x, i) => `${a}{${i - 1}}${x}`)); return k; };
  const tail = s => { // 韓文：最後一個字有沒有尾音。數字和英文照韓文的唸法，最後的括號不算
    const c = s.replace(/<[^>]*>/g, '').replace(/\([^()]*\)$/, '').replace(/[\s"'”’)]+$/, '').slice(-1), n = c.charCodeAt(0);
    return n >= 0xac00 && n <= 0xd7a3 ? (n - 0xac00) % 28 > 0 : /[013678LMNRlmng]/.test(c);
  };
  const fill = (p, v) => {
    let out = '', at = 0;
    for (const m of p.matchAll(/\{(\d+)([\^#@]?)([^{}]*)\}|\[([^\][/]+)\/([^\][/]+)\]/g)) {
      out += p.slice(at, m.index); at = m.index + m[0].length; const x = v[m[1]], o = m[3]?.split('|');
      out += m[4] ? m[tail(out) ? 4 : 5] : m[2] === '^' ? String(x).charAt(0).toUpperCase() + String(x).slice(1) : m[2] === '#' ? o[+x === 1 ? 0 : 1] : m[2] === '@' ? o[x - 1] : x;
    }
    return out + p.slice(at);
  };
  const $t = window.$t = (s, ...v) => { const p = D && D[keyOf(s)]; return typeof p === 'string' ? fill(p, v) : s.reduce((a, x, i) => a + (i ? v[i - 1] : '') + bare(x), ''); };
  $t.s = k => D?.[k] ?? bare(k); // 整句已經放在變數裡的時候用
  Object.assign($t, {
    names: NAMES, lang: 'zh-Hant', sp: '', ms: 105, wk: [...'日一二三四五六'], // sp：兩句話中間要不要空格；ms：寵物講話時每個字停多久；wk：星期
    set(info, dict) { D = dict; Object.assign($t, info, { lang: want }); document.documentElement.lang = want; },
    page() { document.title = $t`巴福柔數獨`; document.querySelector('meta[name=description]').content = $t`十二種技巧的數獨課程、會講解的提示、每日一題，還能和朋友最多四人同時開賽，不用登入。`; for (const e of document.querySelectorAll('[data-t]')) e.textContent = $t.s(e.textContent); },
    change(l) { try { localStorage.setItem(KEY, l); } catch (e) { } location.reload(); }
  });
  /* 選過就照選的；沒選過、但以前來玩過的人維持中文；第一次來的人看瀏覽器的語言，有中文就用中文，都沒有就用英文 */
  let want = null; try { want = localStorage.getItem(KEY); if (!want && localStorage.getItem('xiaohei-sudoku-v1')) want = 'zh-Hant'; } catch (e) { }
  if (!NAMES[want]) { const a = (navigator.languages || []).map(l => l.slice(0, 2).toLowerCase()); want = a.includes('zh') ? 'zh-Hant' : a.find(l => NAMES[l]) || 'en'; }
  if (want !== 'zh-Hant') document.write(`<script src="lang-${want}.js"><\/script>`);
  const font = { en: 'Nunito:wght@500;700;800', ja: 'Zen+Maru+Gothic:wght@500;700', ko: 'Nanum+Gothic:wght@400;700' }[want];
  if (font) document.write(`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${font}&display=swap" media="print" onload="this.media='all'">`);
})();
