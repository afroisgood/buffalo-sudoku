/* 選遊戲的首頁（預覽）。角色和小圖示用網站原本的 art.js */
{
  const A = window.ART, $ = s => document.querySelector(s);
  /* 四種顏色各配一個圖案，分不出顏色的人也看得懂 */
  const SY = {
    k: '..##..##..|..##..##..|##.####.##|##.####.##|...####...|..######..|.########.|.########.|..##..##..',
    b: '.##......##.|####....####|.##########.|.##########.|####....####|.##......##.',
    r: '...#####...#|.########.##|##.#########|#########.##|...#####...#',
    o: '....##....|....##....|...####...|##########|.########.|..######..|..######..|.###..###.|.##....##.'
  };
  const sym = k => { const r = SY[k].split('|'), w = r[0].length; return `<svg class="px" viewBox="0 0 ${w} ${r.length}" style="--w:${w};--h:${r.length}" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="${r.map((l, y) => [...l.matchAll(/#+/g)].map(m => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`).join('')).join('')}"/></svg>`; };
  const tile = t => t === 'J' ? `<span class="tl k">${A.head(0)}</span>` : `<span class="tl ${t[0]}${t[2] ? ' drop' : ''}">${+t.slice(1, 3) || t[1]}${sym(t[0])}</span>`;
  const set = a => `<div class="set1">${a.map(tile).join('')}</div>`;
  const P = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79', MINE = { 2: 4, 10: 7, 40: 5 };
  const paper = [...P].map((c, i) => `<b${MINE[i] ? ' class="me1"' : ''}>${MINE[i] || (c === '.' ? '' : c)}</b>`).join('');
  $('#brand').insertAdjacentHTML('afterbegin', A.head(0)); $('#globe').innerHTML = A.ic('globe');
  $('#main').innerHTML = `<div class="hub"><h1 class="ask">今天想玩什麼？</h1><div class="games">
    <section class="game"><div class="pic" aria-hidden="true"><i class="room"></i><div class="paper">${paper}</div><i class="dsh"></i><div class="dog">${A.sit(0, 'happy')}</div></div>
      <div class="txt"><h2><a href="#" data-go="到數獨的首頁，就是現在三隻的家">數獨</a></h2><p>把九宮格填滿，有課程和提示陪你練。</p>
      <div class="acts1"><button class="btn" data-go="直接開始今天的題目">今天的題目</button><button class="btn alt" data-go="到數獨的首頁，就是現在三隻的家">進入數獨</button></div></div></section>
    <section class="game"><div class="pic" aria-hidden="true"><i class="park"></i><div class="cat c1">${A.sit(1, 'ok')}</div><div class="cat c4">${A.sit(4, 'happy')}</div><div class="table"></div>
      <div class="tiles">${set(['r5', 'r6', 'r7'])}${set(['k9', 'b9', 'o9'])}</div><div class="tiles hand">${set(['b3', 'b4', 'o8', 'J', 'k2', 'r1'])}</div></div>
      <div class="txt"><h2><a href="#" data-go="到拉密的首頁">拉密</a></h2><p>把數字牌湊成組，最先出完的人贏。</p>
      <div class="acts1"><button class="btn" data-go="馬上和電腦開一局">和電腦玩</button><button class="btn alt" data-go="開房間，把連結傳給朋友，最多四人">找朋友玩</button></div></div></section></div></div>`;
  let t = 0; const T = $('#toast');
  document.addEventListener('click', e => { const b = e.target.closest('[data-go],#brand'); if (!b) return; e.preventDefault(); if (!b.dataset.go) return; T.textContent = '正式版會' + b.dataset.go; clearTimeout(t); t = setTimeout(() => T.textContent = '', 2600); });
}
