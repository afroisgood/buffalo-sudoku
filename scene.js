/* 場景：首頁的房間、課程地圖、戰鬥舞台。背景是算好的圖（img/），這裡放上去的都是可以按、會動的東西。
   座標照設計稿：電腦版 1280×800，手機版 390×844；一格多大由 skin.css 的 --k 決定，所以整個場景會跟著畫面一起放大縮小 */
(() => {
  const A = window.ART, at = (x, y, w, h) => `--x:${x};--y:${y};--w:${w}${h === undefined ? '' : `;--h:${h}`}`;
  const lab = (t, s = '', y = 0, big = '', dx = 0) => `<span class="lab ${big}" style="--y:${y};--dx:${dx}">${t}${s ? `<em>${s}</em>` : ''}</span>`;
  const hot = (act, p, label, l, x = '') => `<a class="hot" href="#" data-a="${act}" aria-label="${label}" style="${at(...p)}">${l}${x}</a>`;
  const pet = (k, w, pic, p, cls = '') => `<button type="button" class="pet ${cls}" data-a="poke" data-k="${k}" aria-label="${$t`摸摸${A.CH[w].name}`}" style="${at(...p)}">${pic}</button>`;
  const say = (k, t, p, tail) => `<p class="bb ${tail}" data-b="${k}" aria-live="polite" style="${at(...p)}">${t}</p>`;
  /* o：tall 直式版面、date、lv 今天的難度、done 今天用的時間、cur 今天寫到一半、streak 連續天數、next 下一課、cont 還有一題沒解完、say 三隻的話、mood 三隻的表情 */
  function room(o) {
    const d = o.date, wk = $t.wk[d.getDay()], T = o.tall, m = o.mood;
    const day = o.done ? [$t`今天寫完了`, o.done] : [o.cur ? $t`繼續今天的題目` : $t`今天的題目`, o.lv + (o.streak ? $t`，連續 ${o.streak} 天` : '')];
    const dayL = $t`今天的題目，${o.lv}${o.done ? $t`，已完成` : ''}`, desk = o.cont ? $t`繼續上次的題目` : $t`解題`, deskT = o.cont ? $t`繼續上次那題` : $t`自己選一題`;
    const cal = p => `<div class="cal0" aria-hidden="true" style="${at(...p)}"><span>${$t`${d.getMonth() + 1} 月　星期${wk}`.replace('　', ' ')}</span><b>${d.getDate()}</b></div>`, arrow = o.done ? '' : A.ic('down', 'ptr');
    if (T) return `${pet('d', 4, A.sit(4, m.d), [12, 176, 96, 130])}${pet('r', 1, A.bust(1, m.r), [6, 486, 92, 80], 'sofa')}${cal([139, 176, 110, 140])}
      ${hot('daily', [136, 160, 116, 158], dayL, lab(...day, 142), arrow)}${hot('stats', [276, 180, 92, 112], $t`紀錄`, lab($t`紀錄`, '', 116))}
      ${hot('learn', [24, 384, 220, 108], $t`課程，十二種技巧`, lab($t`課程：十二種技巧`, o.next, 50))}${hot('race', [256, 386, 130, 240], $t`比賽`, lab($t`出門比賽`, '', -14))}
      ${hot('play', [2, 688, 200, 84], desk, lab(deskT, o.cont, 24, '', -4))}${hot('sprint', [168, 622, 60, 68], $t`60 秒快眼`, lab($t`60 秒快眼`, '', -32, '', -28))}
      <i class="shade" style="${at(258, 752, 118, 15)}"></i>${hot('wear', [168, 706, 92, 40], $t`換配件`, lab($t`換配件`))}${pet('f', 0, A.sit(0, m.f), [250, 606, 120, 162])}
      ${say('d', o.say.d, [12, 146, 158], 'up t1')}${say('r', o.say.r, [102, 506, 146], 'lf')}${say('f', o.say.f, [220, 588, 160], 'up t2')}`;
    return `${pet('d', 4, A.sit(4, m.d), [128, 268, 96, 130])}${pet('r', 1, A.bust(1, m.r), [196, 388, 115, 99], 'sofa')}${cal([316, 210, 158, 186])}
      ${hot('daily', [312, 190, 166, 212], dayL, lab(...day, 192), arrow)}${hot('learn', [498, 228, 290, 150], $t`課程，十二種技巧`, lab($t`課程：十二種技巧`, o.next, 150))}
      ${hot('stats', [820, 220, 118, 150], $t`紀錄`, lab($t`紀錄`, '', 158))}${hot('race', [964, 226, 220, 396], $t`比賽`, lab($t`出門比賽`, '', -14, 'big'))}
      ${hot('play', [424, 580, 250, 144], desk, lab(deskT, o.cont, 56, 'big'))}${hot('sprint', [674, 508, 74, 90], $t`60 秒快眼`, lab($t`60 秒快眼`, '', -32))}
      <i class="shade" style="${at(896, 756, 150, 20)}"></i>${hot('wear', [1046, 712, 112, 44], $t`換配件`, lab($t`換配件`))}${pet('f', 0, A.sit(0, m.f), [890, 574, 144, 195])}
      ${say('d', o.say.d, [84, 158, 190], 'up t1')}${say('r', o.say.r, [60, 612, 190], 'dn')}${say('f', o.say.f, [852, 556, 224], 'up t2')}`;
  }

  /* 課程地圖上十二課的位置 */
  const NODE = [[[132, 672], [300, 706], [474, 660], [656, 704], [806, 580], [628, 512], [446, 540], [262, 486], [126, 372], [300, 312], [480, 350], [640, 300]], [[134, 534], [290, 538], [330, 464], [162, 468], [62, 396], [232, 394], [326, 324], [160, 326], [62, 258], [214, 262], [328, 196], [172, 186]]];

  /* 戰鬥舞台。石像胸前的九塊石頭就是九宮：填滿（練習時要填對）會亮成金色。動作用 class 開關：toss 丟數字、leap 撲上去、over 倒下 */
  const stage = (w, lv) => `<div class="stage" id="stg" data-lv="${lv}" aria-hidden="true"><i class="bg"></i>${[0, 1, 2, 3, 4, 5].map(i => `<i class="petal p${i}"></i>`).join('')}<div class="art"><i class="shade gs"></i><div class="mob"><div class="body"><i class="g"></i><i class="g blink"></i><i class="g hurt"></i>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(b => `<i class="g gold" style="--f:${b + 1}"></i>`).join('')}</div></div><i class="g pile"></i>
    <div class="hero"><i class="shade"></i><div class="turn">${A.run(w)}<i class="pencil"></i></div></div><i class="cut"></i><i class="spark"></i><b class="shot"></b><b class="minus">-1</b><b class="crush"></b></div></div>`;
  window.SCENE = { room, NODE, stage };
})();
