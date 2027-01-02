/* 動物的配件：用程式把配件畫在小格子上，疊在 img/ 的動物圖前後（前面一層、後面一層），自動加深色外框。
   每隻動物四格：頭上、臉上、脖子、背上，各戴一件，合起來是四個字的配件碼，例如 'd03a'；0 是沒戴，其他是那一格清單裡的第幾件（36 進位）。
   配件碼會存起來，也會傳給一起比賽的人，所以新配件只能加在同一格清單的最後面，不能刪掉或調換順序。
   同一件只畫一次，靠下面的 F（正面）和 R（側面）兩張座標表對準六隻不同的頭和身體 */
(() => {
  const PAD = 9, LINE = '#1a1216';
  const C = { r: '#e04a36', R: '#a92d1c', o: '#f5943a', O: '#c9651c', y: '#ffd548', Y: '#d9981a', g: '#6cc455', G: '#33893f', b: '#4f86e6', B: '#2f57a8', p: '#ff9fc4', P: '#e0608f', v: '#9f7be0', V: '#6743a3', w: '#ffffff', W: '#cdd7ea', s: '#a9b4cc', S: '#6a7694', n: '#9a6238', N: '#643d22', t: '#f0cd8e', T: '#c6964f', c: '#a8ecf8', C: '#4fb8dc', k: '#221823', K: '#4a4056', i: '#fff0d2', I: '#e2c69a', '#': LINE };
  /* 正面（坐姿 48×65）：cx 頭的中線、top 頭頂、e1 e2 ey 兩眼、hw 臉的半寬、ny 鼻子、my 嘴、nk 脖子、xl xr 身體左右 */
  const F = [
    { cx: 25, top: 13, e1: 17, e2: 30, ey: 24, hw: 13, fx: 24, ny: 29, my: 33, nk: 39, xl: 14, xr: 34 },
    { cx: 24, top: 13, e1: 17, e2: 31, ey: 25, hw: 15, fx: 24, ny: 30, my: 33, nk: 40, xl: 13, xr: 35 },
    { cx: 24, top: 12, e1: 16, e2: 32, ey: 25, hw: 17, fx: 24, ny: 30, my: 33, nk: 37, xl: 13, xr: 35 },
    { cx: 24, top: 13, e1: 16, e2: 31, ey: 23, hw: 14, fx: 24, ny: 30, my: 34, nk: 38, xl: 14, xr: 34 },
    { cx: 24, top: 13, e1: 17, e2: 30, ey: 25, hw: 13, fx: 24, ny: 31, my: 34, nk: 41, xl: 15, xr: 33 },
    { cx: 24, top: 11, e1: 17, e2: 30, ey: 26, hw: 12, fx: 24, ny: 30, my: 33, nk: 39, xl: 5, xr: 43 }
  ];
  /* 側面（奔跑 62×46，頭朝右）：hx hy 頭頂、ex ey 眼睛、nx ny 鼻尖、mx my 嘴、a 後頸到 z 喉嚨、bx by 背上、ux uy 耳罩 */
  const R = [
    { hx: 47, hy: 13, ex: 48, ey: 17, nx: 57, ny: 20, mx: 54, my: 24, a: [37, 20], z: [45, 28], bx: 24, by: 21, ux: 43, uy: 18 },
    { hx: 46, hy: 13, ex: 50, ey: 20, nx: 54, ny: 23, mx: 53, my: 26, a: [38, 20], z: [43, 30], bx: 24, by: 20, ux: 43, uy: 20 },
    { hx: 44, hy: 17, ex: 48, ey: 23, nx: 55, ny: 27, mx: 53, my: 31, a: [37, 17], z: [43, 35], bx: 24, by: 17, ux: 42, uy: 23 },
    { hx: 45, hy: 13, ex: 48, ey: 20, nx: 56, ny: 22, mx: 52, my: 27, a: [37, 19], z: [42, 32], bx: 24, by: 19, ux: 42, uy: 21 },
    { hx: 46, hy: 13, ex: 49, ey: 18, nx: 53, ny: 23, mx: 52, my: 26, a: [39, 21], z: [43, 30], bx: 25, by: 22, ux: 43, uy: 19 },
    { hx: 52, hy: 9, ex: 52, ey: 18, nx: 55, ny: 20, mx: 52, my: 23, a: [38, 20], z: [38, 32], bx: 23, by: 20, ux: 49, uy: 18 }
  ];

  class Layer {
    constructor() { this.m = new Map(); this.raw = new Map(); }
    dot(x, y, c) { if (c && c !== '.') this.m.set(Math.round(x) * 1000 + Math.round(y), c); }
    dim(x, y, c) { this.raw.set(Math.round(x) * 1000 + Math.round(y), c); } // 不加外框的點
    /* 一張小圖：(x, y) 是最下面一列、第 ax 欄的位置 */
    map(M, x, y, o = {}) { const w = Math.max(...M.map(r => r.length)), ax = o.ax ?? (w - 1) / 2, h = M.length; M.forEach((r, j) => [...r].forEach((c, i) => this.dot(x + (o.flip ? ax - i : i - ax), y - (o.mid ? (h - 1) / 2 : h - 1) + j, c))); return this; }
    line(x0, y0, x1, y1, c, w = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let k = 0; k <= n; k++) for (let i = 0; i < w; i++) this.dot(x0 + (x1 - x0) * k / n + i, y0 + (y1 - y0) * k / n, typeof c === 'function' ? c(k, i) : c); return this; }
    paint(ctx, ox, oy, line = true) {
      const put = (k, c) => { const y = ((k % 1000) + 1000) % 1000, yy = y > 500 ? y - 1000 : y, x = (k - yy) / 1000; ctx.fillStyle = C[c] || c; ctx.fillRect(x + ox, yy + oy, 1, 1); };
      if (line) for (const k of this.m.keys()) for (const d of [1, -1, 1000, -1000]) if (!this.m.has(k + d)) put(k + d, '#');
      for (const [k, c] of this.m) put(k, c); for (const [k, c] of this.raw) put(k, c);
    }
  }
  const rows = s => s.trim().split('\n').map(r => r.trim());

  /* ---------- 共用的畫法 ---------- */
  const hat = (M, sink = 2, o = {}) => ({ f: (L, g) => L.map(rows(M), g.cx, g.top + sink, { ax: o.ax }), s: (L, g) => L.map(rows(o.side || M), g.hx, g.hy + (o.ssink ?? sink), { ax: o.sax ?? (o.side ? undefined : o.ax), flip: o.sflip }) });
  const lens = (M, bar, strap) => { const E = rows(M), w = E[0].length, hf = (w - 1) / 2; return {
    f: (L, g) => { if (strap) { L.line(g.cx - g.hw + 1, g.ey, g.e1, g.ey, strap).line(g.e2, g.ey, g.cx + g.hw - 1, g.ey, strap); L.line(g.cx - g.hw + 1, g.ey + 1, g.e1, g.ey + 1, strap).line(g.e2, g.ey + 1, g.cx + g.hw - 1, g.ey + 1, strap); } L.line(g.e1 + hf, g.ey - 1, g.e2 - hf, g.ey - 1, bar).map(E, g.e1, g.ey, { mid: 1 }).map(E, g.e2, g.ey, { mid: 1, flip: 1 }); },
    s: (L, g) => { const b = g.ex - (strap ? 11 : 8); L.line(b, g.ey - 1, g.ex, g.ey - 1, strap || bar); if (strap) L.line(b, g.ey, g.ex, g.ey, strap); L.map(E.map(r => r.slice(0, w - 2)), g.ex, g.ey, { mid: 1 }); } }; };
  /* 脖子上的一圈：正面是往下彎的帶子，側面是從後頸斜到喉嚨。fin 畫掛在下面的東西 */
  const band = (h, sag, col, fin, sfin, sh) => ({
    f: (L, g) => { const half = (g.xr - g.xl) / 2, m = (g.xl + g.xr) / 2; for (let x = g.xl; x <= g.xr; x++) { const t = (x - m) / half, y = g.nk + Math.round(sag * (1 - t * t)); for (let j = 0; j < h; j++) L.dot(x, y + j, col(x - g.xl, j, h)); } fin?.(L, Math.round(m), g.nk + sag + h - 1, g); },
    s: (L, g) => { const [x0, y0] = g.a, [x1, y1] = g.z, n = y1 - y0, w = sh || Math.max(2, h); for (let k = 0; k <= n; k++) for (let i = 0; i < w; i++) L.dot(Math.round(x0 + (x1 - x0) * k / n) + i, y0 + k, col(k, i, w)); (sfin || fin)?.(L, x1 + 1, y1, g, 1); }
  });
  const wing = M => { const W = rows(M); return { b: (L, g) => { const d = g.xr - g.xl > 30 ? 3 : 2; L.map(W, g.xl + d, g.nk + 13, { ax: W[0].length - 1 }).map(W, g.xr - d, g.nk + 13, { ax: W[0].length - 1, flip: 1 }); }, s: (L, g) => L.map(W, g.bx + 5, g.by + 4, { ax: W[0].length - 1 }) }; };
  const straps = (L, g, c) => { for (const x of [g.xl + 4, g.xr - 5]) L.line(x, g.nk + 3, x, g.nk + 13, c, 2); };

  /* ---------- 配件 ---------- */
  const SLOT = ['head', 'face', 'neck', 'back'], LIST = { head: [], face: [], neck: [], back: [] };
  const add = (slot, n, d, x = {}) => LIST[slot].push({ n, ...d, ...x });

  /* 頭上 */
  add('head', $t`棒球帽`, hat(`
.....bbbbbbb.....
...bbbbwwwbbbb...
..bbbbwwwwwbbbb..
..bbbbbwwwbbbbb..
.bbbbbbbbbbbbbbb.
.BBBBBBBBBBBBBBB.
bbbbbbbbbbbbbbbbb
.BBBBBBBBBBBBBBB.`, 3, { side: `
...bbbbbbb.......
..bbbbbbbbb......
.bbbbbbbwwbb.....
.bbbbbbbwwbb.....
.bbbbbbbbbbb.....
.BBBBBBBBBBBbbbbb
............BBBBB`, sax: 6 }));
  add('head', $t`毛線帽`, hat(`
......www......
.....wwwWw.....
......wWw......
....ooooooo....
..oooOooOoooo..
.ooOooOooOoooo.
.oOooOooOoooOo.
iIiIiIiIiIiIiIi
iIiIiIiIiIiIiIi`, 3));
  add('head', $t`草帽`, hat(`
.......ttttttt.......
.....tttTttTttTt.....
.....tTttTttTttt.....
.....rrrrrrrrrrr.....
.....RRRRRRRRRRR.....
..ttTttTttTttTttTtt..
tTttTttTttTttTttTttTt
..TTTTTTTTTTTTTTTTT..`, 3));
  add('head', $t`派對帽`, hat(`
.....y.....
....yyy....
.....y.....
....ppp....
....bbb....
...bbppp...
...ppppb...
..pppbbbp..
..pbbbppp..
.bbbppppbb.
.bppppbbbp.
wwwwwwwwwww`, 2));
  add('head', $t`廚師帽`, hat(`
...wwww.www.www..
..wwwwwwwwwwwwww.
.wwwwwwwwwwwwwwww
.wwwWwwwwWwwwwWww
..wwWwwwwWwwwwWw.
...wwWwwwWwwwWw..
....WwwwwWwwwW...
....wwwwwwwwww...
....wwwwwwwwww...
....WWWWWWWWWW...`, 2, { ax: 8.5 }));
  add('head', $t`貝雷帽`, hat(`
..........R..........
.......rrrRrrr.......
....rrrrrrrrrrrrr....
..rrrrrrrrrrrrrrrrr..
.rrrpprrrrrrrrrrrrrr.
.rrpprrrrrrrrrrrrrRr.
.rrrrrrrrrrrrrrrrRRR.
..RRRrrrrrrrrrrRRRR..
.....RRRRRRRRRRR.....`, 3));
  add('head', $t`魔法帽`, hat(`
...........vvv.......
.........vvvvvv......
.........vvvv.v......
........vvvvv........
........vvyvv........
.......vvyyyvv.......
.......vvvyvvvv......
......vvvvvvvvv......
......vvvvvvvyv......
.....yyyyyyyyyyy.....
.....YYYYYYYYYYY.....
.vvvvvvvvvvvvvvvvvvv.
vvvvvvvvvvvvvvvvvvvvv
..VVVVVVVVVVVVVVVVV..`, 3, { sflip: 1 }));
  add('head', $t`紳士高帽`, hat(`
...KKKKKKKKKKK...
...KSKKKKKKKKK...
...KSKKKKKKKKK...
...KSKKKKKKKKK...
...KSKKKKKKKKK...
...KKKKKKKKKKK...
...rrrrrrrrrrr...
...RRRRRRRRRRR...
KKKKKKKKKKKKKKKKK
.KKKKKKKKKKKKKKK.`, 2));
  add('head', $t`牛仔帽`, hat(`
.......nnnn.nnnn.......
......nnnnnnnnnnn......
......nnnnNnNnnnn......
......nnnnnnnnnnn......
......RRRRRyRRRRR......
nn...nnnnnnnnnnnnn...nn
nnnnnnnnnnnnnnnnnnnnnnn
..nnnnnnnnnnnnnnnnnnn..
....NNNNNNNNNNNNNNN....`, 3));
  add('head', $t`海盜帽`, hat(`
........KKKKK........
.....KKKKKKKKKKK.....
...KKKKKwwwwwKKKKK...
..KKKKKKwkwkwKKKKKK..
.KKKKKKKwwwwwKKKKKKK.
KKKKKKKKKwkwKKKKKKKKK
KKyyyyyyyyyyyyyyyyyKK
.KKKKKKKKKKKKKKKKKKK.`, 3));
  add('head', $t`耳機`, {
    f: (L, g) => { const a = g.hw - 1, h = g.ey - 2 - (g.top - 2); for (let k = 0; k <= 60; k++) { const u = Math.PI * k / 60, x = g.cx - Math.cos(u) * a, y = g.ey - 2 - Math.sin(u) * h; L.dot(x, y, 'w'); L.dot(x, y + 1, 'W'); } const M = rows(`.rrr\nrrrr\nrwrr\nrwrr\nrrrr\nrrrR\nrrRR\n.RRR`); L.map(M, g.cx - a, g.ey + 4, { ax: 2 }).map(M, g.cx + a, g.ey + 4, { ax: 2, flip: 1 }); },
    s: (L, g) => { L.line(g.hx - 1, g.hy - 1, g.ux, g.uy - 3, 'w', 2); L.map(rows(`..rrr..\n.rrrrr.\nrrwrrrr\nrrwrrRr\nrrrrrRr\n.rrRRr.\n..rrr..`), g.ux, g.uy + 1, { mid: 1 }); }
  });
  add('head', $t`大蝴蝶結`, hat(`
.ppp.........ppp.
pppppp.....pppppp
ppPpppp...ppppPpp
ppPPpppPPPpppPPpp
pppPPppPpPppPPppp
ppPPpppPPPpppPPpp
ppPpppp...ppppPpp
pppppp.....pppppp
.ppp.........ppp.`, 2));
  add('head', $t`小雞`, hat(`
.....y.y.....
....yyyy.....
...yyyyyyy...
..yyyyyyyyy..
..yykyyykyy..
..yyyoooyyy..
.yyypyoyypyy.
YyyyyyyyyyyyY
YYyyyyyyyyyYY
.yyyyyyyyyyy.
..YYYYYYYYY..
...oo...oo...`, 1));
  add('head', $t`天使光環`, hat(`
....yyyyyyyyy....
..yyy.......yyy..
.yy...........yy.
..yyY.......Yyy..
....YYYYYYYYY....`, -4));
  add('head', $t`聖誕帽`, hat(`
.......rrrrr......
.....rrrrrrrrr....
....rrrrrrrrrrr...
...rrrrrrrrrRrrr..
...rrrrrrrrrrRrr..
..rrrrrrrrrrr.www.
..rrrrrrrrrrr.wwWw
wwwwwwwwwwwwwwwwWw
wWwwWwwWwwWwwW.ww.`, 2, { ax: 7, sflip: 1 }));

  /* 臉上 */
  add('face', $t`圓框眼鏡`, lens(`
..rrrrr..
.r.....r.
r.......r
r.......r
r.......r
.r.....r.
..rrrrr..`, 'r'), { thin: 1 });
  add('face', $t`墨鏡`, lens(`
rrrrrrrrr
rKwKKKKKr
rKKwKKKKr
rKKKKKKKr
.rKKKKKr.
..rrrrr..`, 'r'));
  add('face', $t`愛心眼鏡`, lens(`
.PP...PP.
PppP.PppP
PpwppppPP
PppppppPP
.PpppppP.
..PpppP..
...PpP...
....P....`, 'P'));
  add('face', $t`星星眼鏡`, lens(`
....y....
...yyy...
...yyy...
yyyywyyyy
.yyywyyy.
..yyyyy..
.yyyyyyy.
.yyy.yyy.
.y.....y.`, 'Y'));
  add('face', $t`蛙鏡`, lens(`
.oooooooo.
occccccCCo
ocwccccCCo
ocwcccCCCo
occcccCCCo
.oooooooo.`.replace(/(.)(.)$/gm, '$2'), 'o', 'B'));
  add('face', $t`翹鬍子`, { f: (L, g) => L.map(rows(`
n....nn.nn....n
nn.nnnnnnnnn.nn
.nnnnnnnnnnnnn.
..nnnn...nnnn..`), g.fx, g.my), s: (L, g) => L.map(rows(`
n....nn
nn.nnnn
.nnnnnn
..nnnn.`), g.mx + 1, g.my + 1, { ax: 4 }) });
  add('face', $t`OK 繃`, { f: (L, g) => L.map(rows(`
tt...tt
ttt.ttt
.ttTtt.
..TiT..
.ttTtt.
ttt.ttt
tt...tt`), g.e2 + 3, g.ey + 8, { mid: 1 }), s: (L, g) => L.map(rows(`
t...t
tt.tt
.tit.
tt.tt
t...t`), g.ex - 4, g.ey + 5, { mid: 1 }) });
  add('face', $t`紅鼻子`, { f: (L, g) => L.map(rows(`
..rrr..
.rrrrr.
rrwwrrr
rrwrrrr
rrrrrRr
.rrrRR.
..RRR..`), g.fx, g.ny, { mid: 1 }), s: (L, g) => L.map(rows(`
.rrr.
rrwrr
rrrrr
rrrRR
.RRR.`), g.nx, g.ny, { mid: 1 }) });

  /* 脖子 */
  add('neck', $t`圍巾`, band(5, 2, (x, j, h) => j === h - 1 ? 'R' : Math.floor(x / 4) % 3 === 2 ? 'y' : 'r', (L, x, y, g, s) => s ? L.map(rows(`rrrrr\nrrrrr\nyyyyy\nrrrrr\nrrrrR\ny.y.y`), x - 1, y + 5) : L.map(rows(`rrrrr\nrrrrR\nyyyyy\nyyyyY\nrrrrr\nrrrrR\nrrrrR\ny.y.y`), x - 5, y + 7), null, 5));
  const only = M => ({ f: (L, g) => L.map(rows(M), (g.xl + g.xr) / 2, g.nk + 4, { mid: 1 }), s: (L, g) => L.map(rows(M).map(r => r.slice(Math.floor(r.length / 2) - 2)), g.z[0] + 1, g.z[1] - 1, { mid: 1, ax: 2 }) });
  add('neck', $t`領結`, only(`
vv.........vv
vvvv.....vvvv
vvVvvvVvvvVvv
vvvVvVwVvVvvv
vvVvvvVvvvVvv
vvvv.....vvvv
vv.........vv`));
  add('neck', $t`三角領巾`, band(3, 1, (x, j) => j === 2 ? 'G' : 'g', (L, x, y, g, s) => L.map(rows(s ? `gggggg\ngwgggg\n.gggwG\n..ggG.\n...G..` : `ggggggggggggggg\n.ggwgggggggwgG.\n..ggggwggggggG.\n...ggggggwggG..\n....gwgggggG...\n.....gggggG....\n......gggG.....\n.......gG......`), x, y + (s ? 4 : 7)), null, 3));
  add('neck', $t`鈴鐺項圈`, band(3, 1, (x, j) => j === 2 ? 'R' : 'r', (L, x, y) => L.map(rows(`..yyy..\n.yywyy.\nyywyyyy\nyyyyyyY\nYkkkkkY\n.YykyY.\n..YYY..`), x, y + 5)));
  add('neck', $t`夏威夷花圈`, band(4, 4, (x, j) => { const k = Math.floor(x / 4), c = ['p', 'y', 'w', 'o'][k % 4], m = x % 4; return m === 3 && (j === 0 || j === 3) ? 'g' : m === 1 && j === 1 ? (c === 'y' ? 'O' : 'Y') : c; }, null, null, 4));
  add('neck', $t`領帶`, { f: (L, g) => L.map(rows(`
RrrrR
rrrrr
.rrr.
.rrR.
rryrr
ryrrR
yrrrr
rrryr
rryrR
ryrrr
.rrR.
..r..`), (g.xl + g.xr) / 2, g.nk + 14), s: (L, g) => L.map(rows(`rrr\nrrR\n.r.\nryr\nyrr\nrrr\nrry\n.r.`), g.z[0] + 2, g.z[1] + 6) });
  add('neck', $t`冠軍金牌`, { f: (L, g) => { const m = (g.xl + g.xr) / 2, y = g.nk; for (let k = 0; k < 9; k++) { const d = Math.round(9 - k); L.dot(m - d, y + k, 'b'); L.dot(m - d + 1, y + k, 'w'); L.dot(m - d + 2, y + k, 'r'); L.dot(m + d, y + k, 'b'); L.dot(m + d - 1, y + k, 'w'); L.dot(m + d - 2, y + k, 'r'); } L.map(rows(`..yyyyy..\n.yyyyyyy.\nyyyyrryyy\nyyyrrryyY\nyyyyrryyY\nyyyyrryyY\nyyyrrrryY\n.yyyyyYY.\n..YYYYY..`), m, y + 16); }, s: (L, g) => { const [x0, y0] = g.a, [x1, y1] = g.z; L.line(x0, y0, x1, y1, (k, i) => 'bwr'[i], 3); L.map(rows(`.yyyy.\nyywyyy\nywyyyY\nyyyyyY\n.YYYY.`), x1 + 2, y1 + 4); } });
  add('neck', $t`珍珠項鍊`, { f: (L, g) => { const half = (g.xr - g.xl) / 2 - 1, m = (g.xl + g.xr) / 2; for (let x = -half; x <= half; x += 3) { const y = g.nk + 1 + Math.round(5 * (1 - (x / half) ** 2)); L.dot(m + x, y, 'w'); L.dot(m + x + 1, y, 'w'); L.dot(m + x, y + 1, 'w'); L.dot(m + x + 1, y + 1, 'W'); } }, s: (L, g) => { const [x0, y0] = g.a, [x1, y1] = g.z, n = Math.floor((y1 - y0) / 3); for (let k = 0; k <= n; k++) { const x = Math.round(x0 + (x1 - x0) * k / n), y = y0 + k * 3; for (const [i, j, c] of [[0, 0, 'w'], [1, 0, 'w'], [0, 1, 'w'], [1, 1, 'W']]) L.dot(x + i, y + j, c); } } });

  /* 背上 */
  const cape = (a, d) => ({
    b: (L, g) => { const y1 = 60; for (let y = g.nk + 2; y <= y1; y++) { const t = (y - g.nk) / (y1 - g.nk), e = Math.round(2 + t * 5); for (let x = g.xl - e; x <= g.xr + e; x++) L.dot(x, y + (y === y1 && x % 4 === 0 ? -1 : 0), y > y1 - 3 ? 'y' : Math.abs(x - g.cx) > (g.xr - g.xl) / 2 + e - 2 ? d : a); } },
    f: (L, g) => { const m = Math.round((g.xl + g.xr) / 2); for (let x = g.xl; x <= g.xr; x++) { const t = (x - m) / ((g.xr - g.xl) / 2); for (let j = 0; j < 3; j++) L.dot(x, g.nk + Math.round(1 - t * t) + j, j === 2 ? d : a); } L.map(rows(`.yyy.\nyywyy\nyyyyY\n.YYY.`), m, g.nk + 4); },
    s: (L, g) => { const [x0, y0] = g.a; for (let x = x0 + 2; x >= 8; x--) { const t = (x0 + 2 - x) / (x0 - 6), top = y0 - 1 - t * t * 5 + (g.by - y0) * Math.min(1, t * 2), bot = top + 8 + t * 6 + Math.sin(x * .7) * .8; for (let y = Math.round(top); y <= bot; y++) L.dot(x, y, y > bot - 2 ? 'y' : (x % 9 === 0 && t > .2) ? d : a); } L.map(rows(`yyy\nyyY\nYYY`), x0 + 3, y0 + 3); }
  });
  add('back', $t`英雄披風`, cape('r', 'R'));
  add('back', $t`天使翅膀`, wing(`
.ww..............
wwww.............
wwwwwww..........
wwwwwwwwww.......
.WwwwwwwwwwwW....
.wwWwwwwwwwwwww..
..wwwWwwwwwwwwwww
..WwwwwWwwwwwwwww
...wwWwwwwWwwwwww
....wwwWwwwwWwwww
.....WwwwWwwwwWww
.......wwwwWwwwww
.........Wwwwwwww
............wwwww`));
  add('back', $t`蝙蝠翅膀`, wing(`
.V...............
.VV......V.......
.VvV....VvV......
VVvvV..VVvvVV....
VvvvVVVvVvvvvVV..
VvvvvVvvvVvvvvvVV
VvvvvVvvvvVvvvvvv
VvvvvvVvvvvVvvvvv
.VvvvvVvvvvvVvvvv
.VvV.VvVvvvvvVvvv
..V...V..VvvV.Vvv
..........VV...VV
..........V......`));
  add('back', $t`蝴蝶翅膀`, wing(`
..KKKKKK.........
.KoooooKKKK......
KowwooooooKKK....
KowwoooKoooooKK..
KoooooKKooooooooK
.KooooooKKooooooo
.KKoooooooKKooooo
..KKKoooooooKKooo
....KKKKooooooKoo
...KyyyyKKoooooKo
..KyyoyyyyKKoooKK
..KyoooyyyyyKKK..
..KyyoyyyyyKK....
...KyyyyyKK......
....KKKKK........`));
  add('back', $t`小書包`, {
    b: (L, g) => { for (let y = g.nk + 3; y < g.nk + 18; y++) for (let x = g.xl - 4; x <= g.xr + 4; x++) L.dot(x, y, y > g.nk + 15 ? 'R' : 'r'); },
    f: (L, g) => straps(L, g, 'R'),
    s: (L, g) => L.map(rows(`..rrrrrrrrr..\n.rrrrrrrrrrr.\nrrrrrrrrrrrrr\nrrRRRRRRRRRrr\nrrrrryyyrrrrr\nrrrrryYyrrrrr\nrrrrrrrrrrrrr\nrrrrrrrrrrrrr\n.RRRRRRRRRRR.`), g.bx, g.by + 2)
  });
  const ball = `\n...rrrrr...\n..rrrrrrr..\n.rrwwrrrrr.\n.rwwrrrrrr.\nrrwrrrrrrrr\nrrrrrrrrrrr\nrrrrrrrrrRr\n.rrrrrrrRr.\n.rrrrrrRRr.\n..rrrrRRr..\n...rrrrr...\n.....r.....`;
  add('back', $t`紅氣球`, {
    b: (L, g) => { const x = Math.min(g.xr + 11, 50); for (let y = 13; y < g.nk + 12; y++) { const t = (y - 13) / (g.nk - 1); L.dim(Math.round(x - t * t * 8), y, '#ffffff'); } L.map(rows(ball), x, 12); },
    s: (L, g) => { for (let y = 3; y <= g.by; y++) L.dim(g.bx - 6 + Math.round((y - 3) / (g.by - 3) * 5), y, '#ffffff'); L.map(rows(ball), g.bx - 6, 3); }
  });

  /* 五種石像頭上的東西 */
  add('head', $t`粉紅小花`, hat(`
...ppp.ppp...
..pppp.pppp..
..pppPyPppp..
...ppyyypp...
..pppPyPppp..
..pppp.pppp..
...ppp.ppp...
......g......
......G......`, 1));
  add('head', $t`嫩芽`, hat(`
.ggg.....ggg.
ggggg...ggggg
gGgggg.ggggGg
.gGGgg.ggGGg.
..gggGgGggg..
.....gGg.....
......G......
......G......`, 1));
  add('head', $t`冰冠`, hat(`
........c........
.......cwc.......
...c...cwc...c...
c..cc..cwc..cc..c
cc.cwc.cwc.cwc.cc
cwccwcccwcccwccwc
cwwcwwcwwwcwwcwwc
CcccCccccccCcccCC
.CCCCCCCCCCCCCCC.`, 2));
  add('head', $t`牛角`, hat(`
i.................i
ii...............ii
iii.............iii
iiii...........iiii
.iiii.........iiii.
.iiiiI.......Iiiii.
..iiiII.....IIiii..
...RRRRRRRRRRRRR...
...RrRrRrRrRrRrR...`, 2));
  add('head', $t`金皇冠`, hat(`
y......y......y
yy....yyy....yy
yyy..yyyyy..yyy
yyyyyyyyyyyyyyy
ywyyyyrrryyyyyy
ywyyyyrrryyyyyy
yyyyyyyyyyyyyyY
YYYYYYYYYYYYYYY`, 2));

  /* 專屬：只有 who 那一隻能戴 */
  add('head', $t`白飯碗`, hat(`
.....wwwwwww.....
...wwwwWwwwwww...
..wwWwwwwwwWwww..
.wwwwwwWwwwwwwww.
rrrrrrrrrrrrrrrrr
RrrrrrrrrrrrrrrrR
.wrrwwrrwwrrwwrr.
.rwwrrwwrrwwrrww.
..rrrrrrrrrrrrr..
...RRRRRRRRRRR...
.....RRRRRRR.....`, 2), { who: 0 });
  add('neck', $t`散步牽繩`, band(3, 1, (x, j) => j === 2 ? 'O' : 'o', (L, x, y, g, s) => { if (s) { for (let k = 0; k <= 16; k++) L.dot(x + 1 + k * .75, y + Math.round(Math.sin(k / 16 * Math.PI) * 7 - k * .1), 'o'); L.map(rows(`.ooo.\no...o\no...o\n.ooo.`), x + 15, y + 1, { mid: 1 }); return; } L.map(rows(`yyy\nyyY`), x, y + 2); for (let k = 0; k <= 30; k++) { const t = k / 30; L.dot(x + 1 + t * 19, y + 2 + Math.sin(t * Math.PI * .55) * 17, 'o'); L.dot(x + 1 + t * 19, y + 3 + Math.sin(t * Math.PI * .55) * 17, 'O'); } L.map(rows(`.ooooo.\nooOOOoo\noO...Oo\noO...Oo\nooOOOoo\n.ooooo.`), x + 22, y + 18, { mid: 1 }); }), { who: 0 });
  add('face', $t`大哥墨鏡`, lens(`
yyyyyyyyyyyyy
ykkwwkkkkkkky
ykwwkkkkkkkky
.ykkkkkkkkky.
..ykkkkkkky..
...yyyyyyy...`, 'y'), { who: 1 });
  add('neck', $t`大金鍊`, band(4, 5, (x, j) => (x % 4 < 2 ? j < 3 : j > 0) ? (x % 4 === 1 || j === 3 ? 'Y' : 'y') : '.', (L, x, y) => L.map(rows(`yy.....yy\nyyy...yyy\nyyyyyyyyy\n.ywyyyyY.\nyyyyyyyyy\nyyY...yyY\nYY.....YY`), x, y + 5), (L, x, y) => L.map(rows(`yy.yy\nyyyyy\n.ywY.\nyyyyY\nYY.YY`), x, y + 4), 3), { who: 1 });
  add('head', $t`草莓帽`, hat(`
........G........
.....g.gGg.g.....
....ggggGgggg....
...rrGgrrrgGrr...
..rrrrrrrrrrrrr..
.rryrrrryrrrryrr.
.rrrrrrrrrrrrrrr.
rrrryrrrrryrrrrrr
rrrrrrryrrrrrryrr
RrrrrrrrrrrrrrrrR
.RRRRRRRRRRRRRRR.`, 3), { who: 2 });
  add('back', $t`紅蘿蔔背包`, {
    b: (L, g) => L.map(rows(`
...........g..g.
.........g.gg.gg
..........ggGgg.
.........gGGgg..
........ooGggg..
......oooooo....
.....oOooooo....
....oooooOoo....
...ooooooooo....
..oooOoooOo.....
..oooooooo......
.ooooooo........`), g.xr + 3, g.nk + 14, { ax: 4 }),
    f: (L, g) => { const n = g.xr - g.xl; for (let k = 1; k < n; k++) { L.dot(g.xl + k, g.nk + 14 - Math.round(k / n * 12), 'N'); L.dot(g.xl + k, g.nk + 15 - Math.round(k / n * 12), 'n'); } },
    s: (L, g) => L.map(rows(`
g.g....................
.ggg..ooooooo..........
ggGGooooOoooooooo......
.gGGooooooooOoooooooo..
ggGGooOoooooooooOooooo.
.ggg.oooooOooooooooo...
g.g...OOOOOOOOOO.......`), g.bx, g.by + 1) }, { who: 2 });
  add('head', $t`飛行帽`, hat(`
.....nnnnnnnnn.....
...nnnnnnnnnnnnn...
..nnnnnnnnnnnnnnn..
.nSSSSSSSnSSSSSSSn.
.nSccwccSSSccwccSn.
.nScwccCSnScwccCSn.
.nSSSSSSSnSSSSSSSn.
.nnnnnnnnnnnnnnnnn.
iiIiiIiiIiiIiiIiiIi
IiiIiiIiiIiiIiiIiiI`, 3, { side: `
....nnnnnn....
..nnnnnnnnnn..
.nnnnnnnnnnnn.
nnnnnnnSSSSSSS
NNNNNNNSccwccS
nnnnnnnScwccCS
nnnnnnnSSSSSSS
nnnnnnnnnnnnn.
iiIiiIiiIiiIi.`, sax: 6 }), { who: 3 });
  add('back', $t`噴射背包`, {
    b: (L, g) => { const M = rows(`..ww..\n.wwwW.\nwwwwwW\nwwwwwW\nrrrrrR\nrrrrrR\nwwwwwW\nwwwwwW\nwwwwwW\nSSSSSS\n.SSSS.\n.yyyy.\noyyyyo\n.oyyo.\n..oo..`); L.map(M, g.xl - 6, g.nk + 17, { ax: 3 }).map(M, g.xr + 6, g.nk + 20, { ax: 3, flip: 1 }); },
    f: (L, g) => straps(L, g, 'S'),
    s: (L, g) => L.map(rows(`
.........rrrrrrrrr....
..o..oSSwwwwrrwwwwww..
.ooyyySSwwwwrrwwwwwwr.
oyyyyySSwwwwrrwwwwwwrr
.ooyyySSWWWWRRWWWWWWR.
..o..oSSWWWWRRWWWWWW..`), g.bx - 4, g.by + 1) }, { who: 3 });
  add('head', $t`公主頭冠`, hat(`
.......p.......
......ppp......
..c...pwp...c..
.ccc...p...ccc.
..c...yyy...c..
y.y..yyyyy..y.y
yyyyyyyPyyyyyyy
.yyyyyPPPyyyyy.
...YYYYYYYYY...`, 2), { who: 4 });
  add('neck', $t`寶石項圈`, band(3, 1, (x, j) => x % 4 === 1 && j === 1 ? 'w' : j === 2 ? 'P' : 'p', (L, x, y) => L.map(rows(`..yyyyy..\n.ycccccy.\nycwwccCCy\nyccwcCCCy\n.yccCCCy.\n..ycCCy..\n...yCy...\n....y....`), x, y + 6), (L, x, y) => L.map(rows(`.yyy.\nycwcy\nyccCy\n.yCy.\n..y..`), x, y + 4)), { who: 4 });
  add('head', $t`睡帽`, hat(`
......bbbbbb........
....bbbbbbbbbbb.....
...bbbybbbbbbbbbb...
..bbbbbbbbbybbbBbb..
..bbbbbbbbbbbb.Bbbb.
.bbbbybbbbbbbb..bbb.
.bbbbbbbbybbbb..www.
iiiiiiiiiiiiiii.wwwW
iIiIiIiIiIiIiIi.wwWW
.................WW.`, 3, { ax: 7, sflip: 1 }), { who: 5 });
  add('face', $t`眼罩`, { f: (L, g) => { L.line(g.cx - g.hw + 1, g.ey, g.cx + g.hw - 1, g.ey, 'V'); L.map(rows(`
..vvvvvvvvvvvvvvvvvvv..
.vvvvvvvvvvvvvvvvvvvvv.
vvvvvvvvvvvvvvvvvvvvvvv
vvwvvvvvwvvvvvwvvvvvwvv
vvvwvvvwvvvvvvvwvvvwvvv
vvvvwwwvvvvvvvvvwwwvvvv
vvvwvwvwvvvvvvvwvwvwvvv
.VvvvvvvvvVVVvvvvvvvvV.
..VVVVVVV.....VVVVVVV..`), (g.e1 + g.e2) / 2 + .5, g.ey + 1, { mid: 1 }); }, s: (L, g) => L.map(rows(`
vvvvvvvv
vwvvvwvv
vvwwwvvv
vwvwvwvV
.VVVVVV.`), g.ex, g.ey, { mid: 1 }) }, { who: 5 });

  /* ---------- 畫 ---------- */
  /* 各種圖的格數、用正面還是側面的座標、和坐姿差幾格、下面要不要留邊。頭像沒有身體，只畫頭上和臉上 */
  const VIEW = { sit: [48, 65, 'f', 0, PAD], bust: [46, 50, 'f', 1, 0], face: [46, 41, 'f', 1, 0], run: [62, 46, 's', 0, PAD] }, cache = new Map();
  const at = (a, code) => SLOT.map((s, i) => LIST[s][parseInt(code[i], 36) - 1]).map(x => x && (x.who === undefined || x.who === a) ? x : null);
  /* 整理配件碼：看不懂的、別隻專屬的都當作沒戴；什麼都沒戴就是空字串 */
  const clean = (a, code) => { if (typeof code !== 'string' || !/^[0-9a-z]{4}$/.test(code)) return ''; const c = at(a, code).map((x, i) => x ? code[i] : '0').join(''); return c === '0000' ? '' : c; };
  /* 一層配件的圖：back 是動物後面那一層。沒有東西就回傳空字串 */
  function url(view, a, code, back) {
    const key = view + a + code + !!back; let u = cache.get(key); if (u !== undefined) return u;
    const [w, h, side, d, low] = VIEW[view], g = (side === 's' ? R : F)[a], k = back ? 'b' : side, W = at(a, code), v = document.createElement('canvas'); let n = 0;
    v.width = w + PAD * 2; v.height = h + PAD + low; const ctx = v.getContext('2d');
    if (!(back && side === 's')) for (const i of view === 'face' ? [1, 0] : [3, 2, 1, 0]) if (W[i]?.[k]) { const L = new Layer(); W[i][k](L, g); L.paint(ctx, PAD - d, PAD - d, !W[i].thin); n++; }
    u = n ? v.toDataURL() : ''; if (cache.size > 600) cache.clear(); cache.set(key, u); return u;
  }
  /* 這一隻在某一格能戴的：專屬的排最前面。i 是清單裡的第幾件 */
  const list = (slot, a) => LIST[slot].map((x, i) => ({ n: x.n, i: i + 1, own: x.who !== undefined, who: x.who })).filter(x => !x.own || x.who === a).sort((x, y) => y.own - x.own);
  const set = (a, code, slot, i) => { const c = [...(clean(a, code) || '0000')]; c[SLOT.indexOf(slot)] = i.toString(36); return clean(a, c.join('')); };
  /* 隨機換一套：頭上一定有，其他三格有時候空著 */
  const rnd = a => SLOT.map((s, k) => { const l = list(s, a); return k && Math.random() < .35 ? '0' : l[Math.floor(Math.random() * l.length)].i.toString(36); }).join('');
  window.GEAR = { SLOT, clean, url, list, set, rnd };
})();
