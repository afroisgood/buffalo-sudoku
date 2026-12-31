/* 捏人：用程式把膚色、髮型、眼睛、衣服、配件一層一層畫在小格子上，自動加深色外框，不用另外下載圖。
   HUMAN.url(造型碼, 'face'|'bust'|'stand'|'hero', 表情) 回傳一張圖的網址，尺寸和 img/ 裡的動物圖一樣 */
(() => {
  const LINE = '#241a26';
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), str = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const x = hex(a), y = hex(b); return str(x.map((v, i) => v + (y[i] - v) * t)); };
  const ramp = c => ({ b: c, d: mix(mix(c, '#3a1a4a', .34), '#000000', .06), l: mix(c, '#fff3d0', .42), k: mix(c, '#1a0e22', .66) });
  const SKIN = ['#ffe2cc', '#f9cda6', '#e8b081', '#c78858', '#99603d', '#6c4431'].map(ramp);
  const HAIRC = ['#352c3a', '#5f3c2b', '#93603a', '#e9ba50', '#dd6a32', '#f08aac', '#a06fd6', '#4b82d6', '#46a37c', '#c3cad8'].map(ramp);
  const TOPC = ['#dc4a34', '#ef8f35', '#f6ca45', '#4caf62', '#3bb0b4', '#3f7ddb', '#8b62cc', '#f18fb4', '#f2f5fb', '#3a466e'].map(ramp);
  TOPC[8] = { b: '#f2f5fb', d: '#c3cce4', l: '#ffffff', k: '#8b96b8' };
  const DENIM = ramp('#3e5a9a'), SHOE = ramp('#f2f5fb'), BOOT = ramp('#7a4a2c'), GOLD = ramp('#f4c23c'), STEEL = { b: '#b9c4d8', d: '#8592b2', l: '#e8eef8', k: '#56618a' };

  /* ---- 畫布：路徑只有 M L C Q Z，座標中心落在路徑裡的格子就上色 ---- */
  const flat = {};
  const parse = d => {
    if (flat[d]) return flat[d]; const P = [], t = d.match(/[MLCQZ]|-?[\d.]+/g); let c, i = 0, x = 0, y = 0, cur; const n = () => +t[i++];
    while (i < t.length) {
      if (/[A-Z]/.test(t[i])) c = t[i++]; if (c === 'Z') { continue; }
      if (c === 'M') { cur = [[x = n(), y = n()]]; P.push(cur); c = 'L'; } else if (c === 'L') cur.push([x = n(), y = n()]);
      else if (c === 'Q' || c === 'C') { const p = [[x, y], [n(), n()], [n(), n()]]; if (c === 'C') p.push([n(), n()]); for (let k = 1; k <= 14; k++) { let q = p; const u = k / 14; while (q.length > 1) q = q.slice(1).map((b, j) => [q[j][0] + (b[0] - q[j][0]) * u, q[j][1] + (b[1] - q[j][1]) * u]); cur.push(q[0]); }[x, y] = p[p.length - 1]; }
    }
    return flat[d] = P;
  };
  class Pad {
    constructor(w, h, ox, oy) { Object.assign(this, { w, h, ox, oy, c: new Array(w * h).fill(''), tag: new Array(w * h).fill('') }); this.dx = this.dy = 0; }
    at(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : y * this.w + x; }
    dot(x, y, col, tag = '', on) { const i = this.at(x + this.ox + this.dx, y + this.oy + this.dy); if (i >= 0 && (!on || on.includes(this.tag[i]) && this.c[i])) { this.c[i] = col; if (!on) this.tag[i] = tag; } }
    box(x, y, w, h, col, tag, on) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, col, tag, on); }
    fill(d, col, tag, on) {
      const P = parse(d); let y0 = 1e9, y1 = -1e9; for (const s of P) for (const p of s) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      for (let y = Math.floor(y0); y <= y1; y++) { const X = [], v = y + .5; for (const s of P) for (let k = 0; k < s.length; k++) { const [ax, ay] = s[k], [bx, by] = s[(k + 1) % s.length]; if (ay <= v !== by <= v) X.push(ax + (v - ay) / (by - ay) * (bx - ax)); } X.sort((a, b) => a - b); for (let k = 0; k + 1 < X.length; k += 2) for (let x = Math.ceil(X[k] - .5); x + .5 < X[k + 1]; x++) this.dot(x, y, col, tag, on); }
    }
    oval(cx, cy, rx, ry, col, tag, on) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) this.dot(x, y, col, tag, on); }
    /* 同一種零件的左上緣加亮、右下緣加暗 */
    edge(tag, col) { const c = this.c.slice(); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const i = y * this.w + x; if (this.tag[i] !== tag && this.c[i] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const j = this.at(x + a, y + b); return j >= 0 && this.tag[j] === tag; })) c[i] = col; } this.c = c; }
    rim(tag, r, skip) { const c = this.c.slice(), is = (x, y) => { const i = this.at(x, y); return i >= 0 && this.c[i] && (this.tag[i] === tag || y < 17 && this.tag[i] === skip); }; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.tag[y * this.w + x] === tag && this.c[y * this.w + x] === r.b) { if (!is(x + 1, y) || !is(x, y + 1)) c[y * this.w + x] = r.d; } this.c = c; }
    under(tag, on, col) { for (let y = this.h - 2; y >= 0; y--) for (let x = 0; x < this.w; x++) { const i = y * this.w + x, j = i + this.w; if (this.c[i] && this.tag[i] === tag && this.c[j] && this.tag[j] === on) this.c[j] = col; } }
    line(col = LINE) { const c = this.c.slice(); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.c[y * this.w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const i = this.at(x + a, y + b); return i >= 0 && this.c[i]; })) c[y * this.w + x] = col; this.c = c; }
  }

  /* ---- 髮型：b 在頭後面，f 在臉前面，h 是反光 ---- */
  const circ = (a, r) => a.map(([x, y, q]) => [x, y, q || r]);
  const HAIR = [
    { n: $t`清爽短髮`, f: 'M10 22C8 9 15 4 24 4C34 4 40 9 38 22L36 22L35 16C33 15 31 13 30 11C27 14 20 15 14 14L12 22Z', h: 'M15 8C18 6 22 6 25 6L24 8C21 8 18 9 16 11Z' },
    { n: $t`刺蝟頭`, f: 'M10 22L7 17L10 15L6 9L13 9L12 3L19 6L23 0L27 6L34 2L34 8L41 8L37 14L41 17L38 22L35 16L32 19L29 13L25 18L22 13L19 18L16 14L13 19L12 16Z', h: 'M15 8L20 8L23 4L24 9L18 11Z' },
    { n: $t`中分`, f: 'M10 24C7 9 15 3 24 3C33 3 41 9 38 24L36 26L36 19C34 17 28 14 24 9C20 14 14 17 12 19L12 26Z', h: 'M14 10C16 7 19 6 21 6L18 11L14 14ZM28 6L31 7L33 11L30 10Z' },
    { n: $t`西瓜皮`, f: 'M9 26C6 8 14 3 24 3C34 3 42 8 39 26L36 27L36 18L12 18L12 27Z', h: 'M13 10C16 7 21 6 26 6L26 8C21 8 16 10 14 13Z', cut: 1 },
    { n: $t`鮑伯頭`, b: 'M8 18C6 6 14 2 24 2C34 2 42 6 40 18L42 32C38 35 34 35 32 34L16 34C14 35 10 35 6 32Z', f: 'M9 24C7 8 15 3 24 3C33 3 41 8 39 24L40 32L36 32L35 18C32 18 29 16 27 13C23 17 17 18 13 18L12 32L8 32Z', h: 'M14 9C17 6 21 5 25 6L24 8C20 8 17 9 15 12Z' },
    { n: $t`長直髮`, b: 'M8 18C6 6 14 2 24 2C34 2 42 6 40 18L43 46C39 49 34 48 32 46L16 46C14 48 9 49 5 46Z', f: 'M9 26C7 8 15 3 24 3C33 3 41 8 39 26L40 38L36 40L36 19C33 17 30 15 29 12C25 16 18 18 13 18L12 40L8 38Z', h: 'M14 9C17 6 21 5 25 6L24 8C20 8 17 9 15 12Z' },
    { n: $t`雙馬尾`, b: 'M9 12C2 12 0 20 1 28C2 36 5 40 8 42C9 36 11 32 11 24ZM39 12C46 12 48 20 47 28C46 36 43 40 40 42C39 36 37 32 37 24Z', f: 'M10 22C8 8 15 3 24 3C33 3 40 8 38 22L36 22L35 17L31 18L28 13L24 18L20 13L17 18L13 17L12 22Z', h: 'M15 8C18 6 21 6 24 6L23 8C20 8 18 9 16 11Z', tie: [[9, 13], [38, 13]] },
    { n: $t`高馬尾`, b: 'M26 6C30 -4 42 -5 46 4C49 12 47 22 42 30C41 24 40 18 36 12Z', f: 'M10 22C8 8 15 3 24 3C33 3 40 8 38 22L36 22L35 16C31 15 28 13 26 10C23 14 18 16 13 17L12 22Z', h: 'M15 8C18 6 21 6 24 6L23 8C20 8 18 9 16 11Z', tie: [[31, 3]] },
    { n: $t`丸子頭`, b: '', bun: [24, 2, 5.8], f: 'M10 22C8 8 15 4 24 4C33 4 40 8 38 22L36 23L35 16C31 16 27 14 24 11C21 14 17 16 13 16L12 23Z', h: 'M15 9C18 7 21 7 23 7L22 9C20 9 18 10 16 12Z', tie: [[23, 5]] },
    { n: $t`捲髮`, o: circ([[24, 5, 6.5], [16, 6, 6], [32, 6, 6], [10, 12, 5.5], [38, 12, 5.5], [8, 20, 5], [40, 20, 5], [9, 27, 4.6], [39, 27, 4.6]]), f: 'M11 20C10 8 16 5 24 5C32 5 38 8 37 20L35 18L33 15L29 16L26 13L22 16L18 14L15 17L13 16Z', h: 'M13 6L17 4L18 6L15 8ZM22 2L26 1L26 3L23 4ZM8 12L10 10L11 12L9 14Z' },
    { n: $t`麻花辮`, f: 'M10 24C7 8 15 3 24 3C33 3 41 8 38 24L36 25L36 18C32 17 27 14 24 9C21 14 16 17 12 18L12 25Z', h: 'M14 10C16 7 19 6 21 6L18 10L14 13Z', braid: 1 },
    { n: $t`平頭`, f: 'M11 18C10 10 16 6 24 6C32 6 38 10 37 18L36 18L34 13L14 13L12 18Z', h: 'M16 9L22 8L22 9L17 11Z', short: 1 }
  ];
  const EYES = [$t`圓眼`, $t`亮晶晶`, $t`豆豆眼`, $t`貓眼`, $t`愛睏`, $t`笑咪咪`], TOPS = [$t`T 恤`, $t`帽 T`, $t`條紋衫`, $t`吊帶褲`, $t`洋裝`, $t`運動外套`, $t`冒險披風`, $t`盔甲`];
  const ACC = [$t`不戴`, $t`眼鏡`, $t`墨鏡`, $t`棒球帽`, $t`毛帽`, $t`皇冠`, $t`貓耳`, $t`耳機`, $t`小花`, $t`蝴蝶結`, $t`圍巾`, $t`OK 繃`];
  const HAT = { 3: 12, 4: 13 };
  const NEED = { skin: SKIN.length, hair: HAIR.length, hc: HAIRC.length, eye: EYES.length, top: TOPS.length, tc: TOPC.length, acc: ACC.length };
  const KEYS = Object.keys(NEED), clean = s => Object.fromEntries(KEYS.map(k => [k, Number.isInteger(s?.[k]) && s[k] >= 0 && s[k] < NEED[k] ? s[k] : 0]));

  /* ---- 頭：t=1 是朝右的四分之三側面，五官往右移 ---- */
  function headBack(p, s, t) {
    const H = HAIR[s.hair], c = HAIRC[s.hc], hat = HAT[s.acc]; p.dx -= t * 2;
    if (H.b) { p.fill(H.b, c.d, 'hb'); }
    if (H.bun && !hat) { p.oval(...H.bun.slice(0, 2), H.bun[2], H.bun[2] - .6, c.b, 'bun'); p.rim('bun', c); p.oval(H.bun[0] - 2, H.bun[1] - 2, 1.6, 1.2, c.l, 'bun', ['bun']); }
    if (H.o) for (const [x, y, r] of H.o) if (!hat || y > 9) p.oval(x, y, r, r, c.b, 'hb');
    if (H.o) p.rim('hb', c); else if (H.b) { p.dx += 1; p.dy += 0; p.fill(H.b, c.b, 'hb', ['hb']); p.dx -= 1; p.rim('hb', { b: c.b, d: c.d }); }
    p.dx += t * 2;
  }
  function eyes(p, s, mood, t) {
    const sk = SKIN[s.skin], k = '#2b2030', y = 20, L = t ? 21 : 17, R = t ? 32 : 28, both = f => { f(L, 0); f(R, 1); }, b = p.box.bind(p);
    const arc = up => both(x => { b(x - 1, y + (up ? 3 : 2), 1, 1, k); b(x, y + (up ? 2 : 3), 3, 1, k); b(x + 3, y + (up ? 3 : 2), 1, 1, k); });
    if (mood === 'happy') arc(1); else if (mood === 'sleep') arc(0);
    else {
      const q = mood === 'think' ? 1 : 0;
      [() => both(x => { b(x, y, 3, 5, k); b(x, y, 1, 2, '#ffffff'); }),
      () => both(x => { b(x - 1, y - 1, 5, 6, k); b(x - 1, y - 1, 1, 1, sk.b); b(x + 3, y - 1, 1, 1, sk.b); b(x, y, 2, 2, '#ffffff'); b(x + 2, y + 3, 1, 1, '#ffffff'); b(x, y + 4, 2, 1, '#5a78c8'); }),
      () => both(x => b(x, y + 2, 2, 2, k)),
      () => both((x, r) => { b(x, y, 3, 5, '#3f8f5a'); b(x + 1, y, 1, 5, k); b(x, y, 1, 1, '#ffffff'); b(x - 1, y - 1, 5, 1, k); b(r ? x + 4 : x - 2, y - 2, 1, 1, k); }),
      () => both(x => { b(x - 1, y + 1, 5, 1, k); b(x, y + 2, 3, 2, k); b(x, y + 2, 1, 1, '#ffffff'); }),
      () => arc(1)][s.eye]();
      if (q) { b(L - 1, y - 3, 4, 1, sk.k); b(R, y - 4, 4, 1, sk.k); }
    }
    const ck = mix(sk.b, '#ff6f6f', .38); b(L - 3, 25, 3, 2, ck, '', ['sk']); b(R + 3, 25, 3, 2, ck, '', ['sk']);
    const mx = t ? 27 : 23, m = mix(sk.k, '#8a2430', .5);
    if (mood === 'happy') { b(mx - 1, 27, 4, 1, m); b(mx, 28, 2, 1, '#e8685e'); } else if (mood === 'think') b(mx, 28, 3, 1, m); else if (mood === 'sleep') b(mx, 28, 2, 1, m); else { b(mx - 1, 27, 1, 1, m); b(mx, 28, 2, 1, m); b(mx + 2, 27, 1, 1, m); }
  }
  function head(p, s, mood, t) {
    const sk = SKIN[s.skin], H = HAIR[s.hair], c = HAIRC[s.hc], hat = HAT[s.acc];
    if (!t) p.oval(37, 22.5, 2.4, 3.2, sk.b, 'sk'); p.oval(t ? 14 : 11, 22.5, 2.4, 3.2, sk.b, 'sk'); if (!t) p.box(37, 22, 1, 2, sk.d); p.box(t ? 13 : 10, 22, 1, 2, sk.d);
    p.dx += t; p.fill('M12 19C12 10 17 8 24 8C31 8 36 10 36 19C36 27 31 32 24 32C17 32 12 27 12 19Z', sk.b, 'sk'); p.rim('sk', { b: sk.b, d: sk.d }); p.dx -= t;
    eyes(p, s, mood, t);
    p.dx += t; const top = p.c.slice(), tg = p.tag.slice();
    p.fill(H.f, c.b, 'hf'); p.rim('hf', c, 'hb'); p.fill(H.h, c.l, 'hf', ['hf']); if (H.short) for (let y = 7; y < 18; y += 2) for (let x = 11 + (y % 4 > 1 ? 1 : 0); x < 38; x += 3) p.dot(x, y, c.d, 'hf', ['hf']);
    if (H.cut) p.box(12, 17, 24, 1, c.d, 'hf', ['hf']);
    p.under('hf', 'sk', sk.d);
    if (H.tie && !(hat && H.tie[0][1] < 8)) for (const [x, y] of H.tie) p.box(x - (t && x > 24 ? 1 : 0), y, 3, 3, '#e4553f', 'tie');
    if (hat) for (let i = 0; i < p.c.length; i++) if (p.tag[i] === 'hf' && Math.floor(i / p.w) - p.oy - p.dy < hat) { p.c[i] = top[i]; p.tag[i] = tg[i]; }
    acc(p, s, t); p.dx -= t;
  }
  function acc(p, s, t) {
    const b = p.box.bind(p), k = '#2b3a67', L = 16 + t * 3, R = 27 + t * 3;
    const ring = (x, col) => { b(x, 19, 5, 1, col); b(x, 25, 5, 1, col); b(x - 1, 20, 1, 5, col); b(x + 5, 20, 1, 5, col); };
    ({
      1: () => { ring(L, '#c9402c'); ring(R, '#c9402c'); b(L + 6, 21, R - L - 7, 1, '#c9402c'); },
      2: () => { for (const x of [L, R]) { b(x - 1, 19, 7, 5, '#20283f'); b(x, 24, 5, 1, '#20283f'); b(x, 20, 2, 1, '#7fa3e8'); b(x + 1, 21, 1, 1, '#7fa3e8'); } b(L + 5, 20, R - L - 5, 1, '#20283f'); },
      3: () => { const c = TOPC[5]; p.fill('M9 14C8 5 15 2 24 2C33 2 40 5 39 14Z', c.b, 'hat'); p.rim('hat', c); p.fill('M14 8C17 5 21 4 24 4L23 6C20 6 17 8 16 11Z', c.l, 'hat', ['hat']); p.fill(t ? 'M20 12L46 13C47 16 44 17 40 16L20 15Z' : 'M8 13L40 13C42 17 36 18 24 17C12 18 6 17 8 13Z', c.d, 'brim'); b(22 + t * 2, 6, 4, 5, '#ffffff'); b(23 + t * 2, 7, 2, 3, c.b); },
      4: () => { const c = TOPC[0]; p.fill('M9 13C8 3 15 0 24 0C33 0 40 3 39 13Z', c.b, 'hat'); for (let x = 12; x < 38; x += 4) b(x, 1, 1, 10, c.d, 'hat', ['hat']); b(8, 11, 32, 5, '#ffffff', 'brim'); b(8, 15, 32, 1, '#c3cce4', 'brim'); for (let x = 10; x < 40; x += 3) b(x, 12, 1, 3, '#c3cce4', 'brim'); p.oval(24, -1, 3.6, 3.2, '#ffffff', 'pom'); b(24, 0, 3, 2, '#c3cce4', 'pom', ['pom']); },
      5: () => { p.fill('M14 7L13 -2L18 2L24 -4L30 2L35 -2L34 7Z', GOLD.b, 'cr'); b(14, 5, 20, 2, GOLD.d, 'cr'); b(23, 1, 2, 3, '#e4553f'); b(17, 3, 2, 2, '#4b82d6'); b(29, 3, 2, 2, '#4b82d6'); b(14, 0, 1, 4, GOLD.l, 'cr', ['cr']); },
      6: () => { const c = HAIRC[s.hc]; for (const f of ['M9 10L10 -4L20 5Z', 'M39 10L38 -4L28 5Z']) p.fill(f, c.b, 'ear'); p.rim('ear', c); p.fill('M12 6L12.5 0L17 5Z', '#f3a0b0', 'ear', ['ear']); p.fill('M36 6L35.5 0L31 5Z', '#f3a0b0', 'ear', ['ear']); },
      7: () => { const c = '#3a466e'; p.fill('M8 18C6 3 14 0 24 0C34 0 42 3 40 18L38 18C39 5 33 2 24 2C15 2 9 5 10 18Z', c, 'hp1'); for (const x of t ? [9] : [7, 36]) { p.oval(x + 2.5, 22, 3.4, 5, '#dc4a34', 'hp1'); b(x + 1, 19, 1, 4, '#f08a78'); } },
      8: () => { const f = '#f18fb4'; for (const [x, y] of [[0, -3], [3, 0], [0, 3], [-3, 0]]) p.oval(13 + x, 11 + y, 2.2, 2.2, f, 'fl'); b(12, 10, 3, 3, '#f6ca45', 'fl'); p.edge('fl', '#8c3a5e'); },
      9: () => { const c = TOPC[7]; p.fill('M24 6L15 1L15 10ZM24 6L33 1L33 10Z', c.b, 'bow'); p.rim('bow', c); b(22, 4, 4, 4, c.d, 'bow'); b(17, 4, 2, 1, c.l); b(29, 4, 2, 1, c.l); p.edge('bow', '#8c3a5e'); },
      10: () => { },
      11: () => { const x = R + 2; b(x - 1, 25, 6, 3, '#7cc4f5', 'pl'); b(x + 1, 25, 2, 3, '#ffffff', 'pl'); }
    })[s.acc]?.();
  }
  const scarf = (p, y = 31, tail = 1) => { p.fill(`M14 ${y}C18 ${y + 2} 30 ${y + 2} 34 ${y}L35 ${y + 4}C30 ${y + 7} 18 ${y + 7} 13 ${y + 4}Z`, '#dc4a34', 'sc'); p.rim('sc', TOPC[0]); for (const x of [17, 23, 29]) p.box(x, y + 1, 2, 5, '#f6ca45', 'sc', ['sc']); if (tail) { p.box(27, y + 5, 5, 9, '#dc4a34', 'sc'); p.box(27, y + 8, 5, 2, '#f6ca45', 'sc'); p.box(31, y + 5, 1, 9, '#a92d1c', 'sc'); } };
  function braids(p, s) { const c = HAIRC[s.hc]; for (const x of [11, 37]) { for (let i = 0; i < 4; i++) { p.oval(x + (x < 24 ? -i * .3 : i * .3), 28 + i * 4, 3.1 - i * .15, 2.6, c.b, 'br' + i); p.box(Math.round(x) - 2, 29 + i * 4, 4, 1, c.d, 'br', ['br' + i]); p.dot(x - 2, 26 + i * 4, c.l, 'br', ['br' + i]); } p.box(x - 2, 42, 4, 2, '#e4553f', 'tie'); p.oval(x, 45.4, 2, 2.4, c.b, 'br9'); } }

  /* ---- 身體：正面站著 ---- */
  function bodyFront(p, s) {
    const sk = SKIN[s.skin], c = TOPC[s.top === 7 ? 5 : s.tc], c0 = TOPC[s.tc], k = s.top, b = p.box.bind(p);
    const long = k === 1 || k === 5 || k === 7 || k === 6, skirt = k === 4, pants = k === 3 ? c0 : k === 7 ? STEEL : k === 0 ? DENIM : DENIM, sleeve = k === 3 ? TOPC[8] : k === 7 ? STEEL : k === 6 ? TOPC[8] : c0, shoe = k === 6 || k === 7 ? BOOT : k === 4 ? c0 : SHOE;
    if (k === 6) { p.fill('M14 33L34 33L40 56L8 56Z', c0.d, 'cp'); }
    // 腿和鞋
    for (const x of [17, 25]) { b(x, 45, 6, 11, k === 0 || skirt ? sk.b : pants.b, 'lg' + x); if (k === 0) b(x, 45, 6, 5, pants.b, 'lg' + x); b(x + 5, 45, 1, 11, k === 0 ? sk.d : skirt ? sk.d : pants.d, 'lg' + x); if (k === 0) b(x + 5, 45, 1, 5, pants.d); if (skirt) b(x, 52, 6, 3, '#ffffff'); b(x - (x < 24 ? 1 : 0), 55, 7, 4, shoe.b, 'sh' + x); b(x - (x < 24 ? 1 : 0), 58, 7, 1, shoe.d, 'sh' + x); if (shoe === SHOE) b(x + 1, 55, 4, 1, '#dc4a34'); }
    // 手臂
    for (const l of [1, 0]) { const d = l ? 'M16 34C12 34 10 39 10 46L15 46L17 39Z' : 'M32 34C36 34 38 39 38 46L33 46L31 39Z', x = l ? 10 : 33; p.fill(d, long || k === 2 ? sleeve.b : sk.b, 'ar' + l); if (!long && k !== 2) p.fill(l ? 'M16 34C12 34 11 37 10.5 40.5L16 41L17 37Z' : 'M32 34C36 34 37 37 37.5 40.5L32 41L31 37Z', sleeve.b, 'ar' + l); if (k === 2) for (const y of [36, 39, 42]) b(x - 1, y, 8, 1, '#ffffff', '', ['ar' + l]); p.oval(l ? 12.4 : 35.6, 47, 2.6, 2.4, k === 7 ? STEEL.d : sk.b, 'hn' + l); if (l) b(14, 38, 1, 7, long || k === 2 ? sleeve.d : sk.d, '', ['ar1']); else b(37, 38, 1, 7, long || k === 2 ? sleeve.d : sk.d, '', ['ar0']); if (k === 5) b(l ? 11 : 36, 36, 1, 10, '#ffffff', '', ['ar' + l]); }
    b(21, 31, 6, 3, sk.d, 'nk');
    const T = 'M17 33L31 33C33 34 33 37 33 40L33 47L15 47L15 40C15 37 15 34 17 33Z';
    if (skirt) { p.fill('M17 33L31 33L33 40L37 51L11 51L15 40Z', c0.b, 'tp'); p.rim('tp', c0); for (const x of [16, 22, 28]) b(x, 45, 1, 6, c0.d, '', ['tp']); b(15, 41, 18, 2, '#ffffff', '', ['tp']); p.fill('M19 33L24 37L29 33L29 35L24 39L19 35Z', '#ffffff', 'cl'); }
    else if (k === 3) { p.fill(T, TOPC[8].b, 'tp'); p.rim('tp', TOPC[8]); p.fill('M18 38L30 38L33 41L33 47L15 47L15 41Z', c0.b, 'ov'); b(17, 33, 2, 6, c0.b, 'ov'); b(29, 33, 2, 6, c0.b, 'ov'); p.rim('ov', c0); b(17, 38, 2, 2, GOLD.b); b(29, 38, 2, 2, GOLD.b); b(21, 41, 6, 4, c0.d); b(21, 41, 6, 1, c0.l); }
    else if (k === 7) { p.fill(T, STEEL.b, 'tp'); p.rim('tp', STEEL); b(16, 34, 2, 9, STEEL.l, '', ['tp']); b(23, 34, 2, 10, STEEL.d); b(15, 43, 18, 3, c0.b, '', ['tp']); b(22, 43, 4, 3, GOLD.b); p.oval(14.5, 35.5, 4.2, 3.4, STEEL.b, 'pd1'); p.oval(33.5, 35.5, 4.2, 3.4, STEEL.b, 'pd0'); p.rim('pd1', STEEL); p.rim('pd0', STEEL); b(12, 34, 3, 1, STEEL.l); b(32, 34, 3, 1, STEEL.l); }
    else {
      const m = k === 6 ? TOPC[8] : c0; p.fill(T, m.b, 'tp'); p.rim('tp', m); b(17, 35, 1, 7, m.l, '', ['tp']);
      if (k === 0) { b(20, 33, 8, 1, m.d); p.fill('M24 37L25.6 40L29 40L26.4 42L27.4 45L24 43L20.6 45L21.6 42L19 40L22.4 40Z', s.tc === 2 ? '#dc4a34' : '#ffe27a', 'pr'); }
      if (k === 1) { p.fill('M15 32C18 30 30 30 33 32L31 37C28 35 20 35 17 37Z', m.d, 'hd'); b(18, 42, 12, 4, m.d); b(18, 42, 12, 1, m.k); b(21, 36, 1, 4, '#ffffff'); b(26, 36, 1, 4, '#ffffff'); }
      if (k === 2) for (const y of [36, 39, 42, 45]) b(15, y, 18, 1, '#ffffff', '', ['tp']);
      if (k === 5) { b(23, 33, 2, 14, '#ffffff'); p.fill('M17 32L24 36L31 32L31 35L24 39L17 35Z', m.d, 'cl'); b(15, 45, 18, 2, '#ffffff', '', ['tp']); }
      if (k === 6) { b(15, 42, 18, 3, BOOT.b, '', ['tp']); b(22, 42, 4, 3, GOLD.b); p.fill('M15 32L33 32L36 38L30 37L24 35L18 37L12 38Z', c0.b, 'cp2'); p.rim('cp2', c0); b(22, 34, 4, 3, GOLD.b, 'cp3'); }
    }
    if (s.acc === 10) scarf(p);
  }
  /* ---- 戰鬥：朝右，雙手往前握鉛筆。step 0、1 是兩格踏步 ---- */
  function bodyHero(p, s, step) {
    const sk = SKIN[s.skin], c0 = TOPC[s.tc], k = s.top, b = p.box.bind(p);
    const long = k === 1 || k === 5 || k === 7 || k === 6 || k === 2, skirt = k === 4, pants = k === 3 ? c0 : k === 7 ? STEEL : DENIM, sl = k === 3 || k === 6 ? TOPC[8] : k === 7 ? STEEL : c0, shoe = k === 6 || k === 7 ? BOOT : k === 4 ? c0 : SHOE, m = k === 3 || k === 6 ? TOPC[8] : k === 7 ? STEEL : c0;
    const leg = (hip, foot, y, far) => { const c = skirt || k === 0 ? sk : pants, q = far ? c.d : c.b; p.fill(`M${hip} 45L${hip + 6} 45L${foot + 6} ${y - 3}L${foot} ${y - 3}Z`, q, 'lg' + far); if (k === 0) p.fill(`M${hip} 45L${hip + 6} 45L${(hip + foot) / 2 + 6} 50L${(hip + foot) / 2} 50Z`, far ? pants.d : pants.b, 'lg' + far); b(Math.round(foot) - 1, y - 4, 9, 4, far ? shoe.d : shoe.b, 'sh' + far); b(Math.round(foot) - 1, y - 1, 9, 1, far ? shoe.k : shoe.d, 'sh' + far); };
    if (k === 6) { const w = step ? 0 : 3; p.fill(`M18 33L30 33L26 48L${6 - w} ${54 - w}L${9 - w} 44Z`, c0.b, 'cp'); p.rim('cp', c0); p.fill(`M22 36L26 36L22 47L${14 - w} 51Z`, c0.d, 'cp', ['cp']); }
    if (step) { leg(25, 26, 57, 1); leg(19, 18, 59, 0); } else { leg(25, 31, 58, 1); leg(19, 12, 59, 0); }
    // 後面那隻手
    p.fill('M30 35L42 37L42 41L30 41Z', long ? sl.d : sk.d, 'a1'); p.oval(43, 38.5, 2.6, 2.6, k === 7 ? STEEL.d : sk.d, 'h1');
    b(23, 31, 6, 3, sk.d, 'nk');
    const T = 'M19 33L31 33C34 35 34 39 33 47L17 47C16 40 16 35 19 33Z';
    if (skirt) { p.fill(`M19 33L31 33L33 40L${step ? 36 : 38} 51L${step ? 12 : 10} 51L17 40Z`, c0.b, 'tp'); p.rim('tp', c0); for (const x of [17, 23, 29]) b(x, 45, 1, 6, c0.d, '', ['tp']); b(16, 41, 18, 2, '#ffffff', '', ['tp']); }
    else { p.fill(T, m.b, 'tp'); p.rim('tp', m); }
    if (k === 0) p.oval(28, 41, 3, 3, s.tc === 2 ? '#dc4a34' : '#ffe27a', 'pr', ['tp']);
    if (k === 1) { p.fill('M15 32C18 30 28 30 32 32L30 37C26 36 20 37 15 38Z', m.d, 'hd'); b(24, 42, 9, 4, m.d, '', ['tp']); }
    if (k === 2) for (const y of [36, 39, 42, 45]) b(15, y, 20, 1, '#ffffff', '', ['tp']);
    if (k === 3) { p.fill('M20 38L33 38L34 47L17 47L17 41Z', c0.b, 'ov'); b(20, 33, 2, 6, c0.b, 'ov'); b(29, 33, 2, 6, c0.b, 'ov'); p.rim('ov', c0); b(29, 38, 2, 2, GOLD.b); }
    if (k === 5) { b(28, 34, 2, 13, '#ffffff', '', ['tp']); b(16, 45, 18, 2, '#ffffff', '', ['tp']); }
    if (k === 6) { b(16, 42, 18, 3, BOOT.b, '', ['tp']); b(28, 42, 4, 3, GOLD.b); p.fill('M17 32L32 32L34 37L25 36L15 38Z', c0.b, 'cp2'); p.rim('cp2', c0); b(29, 34, 3, 3, GOLD.b); }
    if (k === 7) { b(18, 34, 2, 9, STEEL.l, '', ['tp']); b(16, 43, 18, 3, c0.b, '', ['tp']); b(28, 43, 4, 3, GOLD.b); }
    // 前面那隻手，往前伸
    p.fill('M18 35C22 34 25 36 27 38L38 41L37 46L24 44C20 43 17 40 18 35Z', long ? sl.b : sk.b, 'a0'); p.rim('a0', long ? sl : sk); if (!long) { p.fill('M18 35C22 34 25 36 27 38L28 38.5L26 44L24 44C20 43 17 40 18 35Z', sl.b, 'a0s'); p.rim('a0s', sl); } if (k === 2) for (const x of [23, 27, 31, 35]) b(x, 34, 1, 13, '#ffffff', '', ['a0']); if (k === 7) { p.oval(20.5, 36.5, 4.6, 3.8, STEEL.b, 'pd'); p.rim('pd', STEEL); b(18, 34, 3, 1, STEEL.l); }
    p.oval(39.5, 43, 3, 3, k === 7 ? STEEL.d : sk.b, 'h0'); if (k !== 7) b(40, 44, 2, 1, sk.d);
    if (s.acc === 10) { p.fill('M16 31C20 33 30 33 34 31L34 35C30 38 20 38 16 35Z', '#dc4a34', 'sc'); p.rim('sc', TOPC[0]); for (const x of [20, 26]) b(x, 32, 2, 5, '#f6ca45', '', ['sc']); const w = step ? 1 : 0; p.fill(`M18 32L18 36L${5} ${41 - w * 3}L${4} ${36 - w * 3}Z`, '#dc4a34', 'sc2'); b(8, 34 - w * 2, 2, 8, '#f6ca45', '', ['sc2']); }
  }
  /* 四種裁切：跟動物圖一樣大，直接換進原本的位置 */
  const VIEW = { face: [46, 41, -1, 5], bust: [46, 50, -1, 5], stand: [48, 65, 0, 5], hero: [58, 65, 4, 5] };
  function draw(spec, view, o = {}) {
    const s = clean(spec), [w, h, ox, oy] = VIEW[view], p = new Pad(w, h, ox, oy), t = view === 'hero' ? 1 : 0, st = o.step ? 1 : 0; p.oy = oy;
    if (t) { p.dy = st ? -1 : 0; headBack(p, s, 1); p.dy = 0; bodyHero(p, s, st); p.dy = st ? -1 : 0; head(p, s, o.mood, 1); if (HAIR[s.hair].braid) braids(p, s); p.dy = 0; }
    else { headBack(p, s, 0); if (view !== 'face') bodyFront(p, s); head(p, s, o.mood, 0); if (HAIR[s.hair].braid && view !== 'face') braids(p, s); if (view === 'face' && s.acc === 10) scarf(p, 31, 0); }
    if (view === 'face') { /* 頭像只留頭 */ } p.line(); return p;
  }
  /* 造型碼：七個零件各一個字，朋友那邊收到這幾個字就能拼出同一個人 */
  const code = s => { const c = clean(s); return KEYS.map(k => c[k].toString(36)).join(''); }, read = t => clean(Object.fromEntries(KEYS.map((k, i) => [k, parseInt(String(t)[i], 36)])));
  const rnd = () => Object.fromEntries(KEYS.map(k => [k, Math.floor(Math.random() * NEED[k])]));
  const cache = new Map();
  /* hero 是兩格直的排在一起：上面踏步、下面站穩，跟動物的 run 圖一樣 */
  function url(c, view, mood = '') {
    const key = c + view + mood; let u = cache.get(key); if (u) return u;
    const s = read(c), f = (view === 'hero' ? [1, 0] : [0]).map(step => draw(s, view, { mood, step })), { w, h } = f[0], v = document.createElement('canvas'); v.width = w; v.height = h * f.length; const g = v.getContext('2d');
    f.forEach((p, n) => p.c.forEach((col, i) => { if (col) { g.fillStyle = col; g.fillRect(i % w, Math.floor(i / w) + n * h, 1, 1); } }));
    u = v.toDataURL(); if (cache.size > 900) cache.clear(); cache.set(key, u); return u;
  }
  const NAMES = {
    hair: HAIR.map(x => x.n), eye: EYES, top: TOPS, acc: ACC, skin: [1, 2, 3, 4, 5, 6].map(n => $t`膚色 ${n}`),
    hc: [$t`黑色`, $t`深棕色`, $t`棕色`, $t`金色`, $t`橘色`, $t`粉紅色`, $t`紫色`, $t`藍色`, $t`綠色`, $t`銀色`], tc: [$t`紅色`, $t`橘色`, $t`黃色`, $t`綠色`, $t`湖水綠`, $t`藍色`, $t`紫色`, $t`粉紅色`, $t`白色`, $t`深藍色`]
  };
  window.HUMAN = { draw, url, rnd, code, read, KEYS, NEED, NAMES, SWATCH: TOPC.map(c => c.b) };
})();
