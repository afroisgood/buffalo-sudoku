/* 背景音樂：不用音檔，用瀏覽器內建的 Web Audio 當場合成：8-bit 的波形，輕快搖擺爵士的編曲。
   曲子寫在下面的 SONG，一小節四拍，用 | 分開；「A4:.5」是 A4 彈半拍，「r」是休息。
   每個聲部屬於 0–3 其中一層，播放時打開 0 到 level 層，戰鬥時跟著石像的血量加樂器。
   這裡只管怎麼出聲；預設靜音、什麼畫面播哪一首、跟語音怎麼錯開，都在 app.js 的「背景音樂」那一段 */
(() => {
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = s => { const [, n, a, o] = /^([A-G])([#b]?)(\d)$/.exec(s); return PC[n] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + 12 * (+o + 1); };
  const hz = m => 440 * 2 ** ((m - 69) / 12);

  /* ---------- 曲子 ---------- */
  /* 首頁：F 大調中板搖擺，AABA 三十二小節 */
  const HA = `r:.5 C5:.5 D5:.5 F5:.5 A5:1 F5:.5 D5:.5|F#5:1.5 Eb5:.5 C5:.5 A4:.5 r:1|r:.5 Bb4:.5 C5:.5 D5:.5 F5:1 D5:.5 Bb4:.5|E5:1.5 D5:.5 Bb4:.5 G4:.5 r:1|r:.5 C5:.5 E5:.5 G5:.5 F#5:1 Eb5:.5 C5:.5|D5:.5 Bb4:.5 G4:.5 Bb4:.5 E5:.5 D5:.5 C5:.5 Bb4:.5|`;
  const HOME = {
    bpm: 122, swing: .66, lp: 3000,
    chords: 'F6|D7b|Gm7|C7|Am7 D7b|Gm7 C7|F6 D7b|Gm7 C7|F6|D7b|Gm7|C7|Am7 D7b|Gm7 C7|F6|Cm7 F7|BbM7|Bbm6|Am7|D7b|Gm7|G7|Gm7|C7|F6|D7b|Gm7|C7|Am7 D7b|Gm7 C7|F6|Gm7 C7',
    lead: [['vibe', HA + `A4:.5 C5:.5 r:.5 F5:.5 r:.5 Eb5:.5 C5:1|Bb4:.5 D5:.5 r:3`],
    ['reed', `r:.5 C5:.5 D5:.5 F5:.5 A5:1 F5:.5 D5:.5|F#5:.5 A5:.5 C6:1 A5:.5 F#5:.5 r:1|r:.5 Bb4:.5 C5:.5 D5:.5 F5:1 D5:.5 Bb4:.5|E5:1.5 D5:.5 Bb4:.5 G4:.5 r:1|E5:.5 G5:.5 E5:.5 C5:.5 F#5:1 A5:1|G5:1 D5:.5 Bb4:.5 E5:1 G4:1|F5:1.5 D5:.5 C5:.5 A4:.5 F4:1|r:.5 Eb5:.5 G5:.5 Eb5:.5 F5:.5 Eb5:.5 C5:.5 A4:.5`],
    ['lead', `D5:1.5 F5:.5 A5:2|G5:1.5 F5:.5 Db5:2|C5:1.5 E5:.5 G5:2|F#5:1 Eb5:.5 C5:.5 A4:1.5 r:.5|Bb4:.5 D5:.5 F5:.5 A5:.5 G5:2|F5:1 D5:.5 B4:.5 G4:1.5 r:.5|A5:1 G5:1/3 F5:1/3 D5:1/3 Bb4:1 r:1|C5:.5 E5:.5 G5:.5 Bb5:1 G5:.5 E5:1`],
    ['vibe', HA + `F4:.5 A4:.5 C5:.5 D5:.5 F5:1.5 r:.5|r:4`]],
  };
  /* 打石像：D 大調快搖擺，AABA 再加八小節只有伴奏。一盤要解十幾分鐘，一直有旋律會膩 */
  const FA = `D5:.5 F#5:.5 A5:.5 F#5:.5 r:.5 D#5:.5 F#5:1|E5:.5 G5:.5 B5:.5 G5:.5 r:.5 E5:.5 C#5:1|F#5:.5 A5:.5 C#6:.5 A5:.5 r:.5 F#5:.5 D#5:1|`, FE = `F#5:1 D5:1/3 E5:1/3 F#5:1/3 A5:1.5 F#5:.5|G5:.5 B5:.5 D6:1 Bb5:1 G5:1|F#5:.5 G5:.5 E5:.5 B4:.5 C#5:.5 E5:.5 G5:.5 F#5:.5+1|r:1 D5:.5 r:2.5`;
  const FC = 'D6 B7|Em7 A7|F#m7 B7|Em7 A7|D6 D7|G6 Gm6|', F1 = FC + 'F#m7 B7|Em7 A7|', F2 = FC + 'Em7 A7|D6|';
  const FIGHT = {
    bpm: 148, swing: .63, lp: 3400, grow: true,
    chords: F1 + F2 + 'F#7|F#7|B7|B7|E7|E7|A7|A7|' + F2 + F1.slice(0, -1),
    lead: [['lead', FA + `E5:1 G5:.5 F#5:.5 E5:.5 C#5:.5 A4:1|r:.5 A4:.5 D5:.5 F#5:.5 E5:.5 D5:.5 C5:1|B4:.5 D5:.5 G5:1 Bb5:1 G5:.5 E5:.5|F#5:1.5 E5:.5 D#5:.5 F#5:.5 A5:1|G5:.5 E5:.5 r:1 C#5:.5 E5:.5 r:1`],
    ['lead', FA + `E5:.5 G5:.5 B5:.5 D6:.5 C#6:.5 A5:.5 G5:.5 E5:.5|` + FE],
    ['reed', `A#4:.5 C#5:.5 E5:1.5 C#5:.5 A#4:1|E5:.5 F#5:.5 G#5:1.5 F#5:.5 E5:1|D#5:.5 F#5:.5 A5:1.5 F#5:.5 D#5:1|C#5:.5 D#5:.5 F#5:1 r:.5 A5:.5 B5:1|G#5:1.5 F#5:.5 E5:.5 D5:.5 B4:1|D5:.5 E5:.5 G#5:.5 B5:1 G#5:.5 E5:1|G5:1.5 F#5:.5 E5:.5 C#5:.5 A4:1|C#5:1/3 E5:1/3 G5:1/3 B5:1 A5:.5 G5:.5 E5:.5 C#5:.5`],
    ['lead', FA + `E5:1 G5:.5 F#5:.5 E5:.5 C#5:.5 A4:1|` + FE],
    ['vibe', `r:4|r:4|r:4|r:2 E5:1/3 G5:1/3 B5:1/3 A5:1|r:4|r:4|r:4|r:2 C#5:1/3 E5:1/3 G5:1/3 r:1`]]
  };
  /* 和弦名稱 → 根音、走路低音用的和弦音、鋼琴伴奏用的音（不含根音，爵士的習慣） */
  const KIND = { 6: [[0, 4, 7, 9], [4, 7, 9, 14]], M7: [[0, 4, 7, 11], [4, 11, 14]], m7: [[0, 3, 7, 10], [3, 7, 10]], 7: [[0, 4, 7, 10], [4, 10, 14]], '7b': [[0, 4, 7, 10], [4, 10, 13]], m6: [[0, 3, 7, 9], [3, 7, 9]] };
  const chord = s => { const [, n, k] = /^([A-G][#b]?)(.+)$/.exec(s), r = midi(n + '2') % 12, [arp, v] = KIND[k]; return { r, arp, v: v.map(x => 55 + ((r + x - 55) % 12 + 12) % 12).sort((a, b) => a - b) }; };
  const len = d => d.split('/').map(Number).reduce((a, b) => a / b);

  /* 旋律字串 → [[第幾拍, 音, 幾拍]…]；「:.5+1」是佔半拍、但多響一拍。少一拍多一拍會直接報錯 */
  function notes(str, bar0) {
    const out = []; str.split('|').map(s => s.trim()).filter(Boolean).forEach((bar, i) => {
      let b = 0; for (const x of bar.split(/\s+/)) { const [n, d] = x.split(':'), [a, more] = d.split('+'); if (n !== 'r') out.push([(bar0 + i) * 4 + b, midi(n), len(a) + (+more || 0)]); b += len(a); }
      if (!(Math.abs(b - 4) < 1e-6)) throw new Error(`第 ${bar0 + i + 1} 小節是 ${b} 拍`);
    });
    return out;
  }
  /* 一首曲子 → 依時間排好的事件 {b 第幾拍, l 哪一層, i 樂器, m 音, d 幾拍, v 力度} */
  function compile(S) {
    const sw = b => { const f = b - Math.floor(b + 1e-6); return Math.abs(f - .5) < 1e-6 ? b - .5 + S.swing : b; }; // 搖擺：後半拍往後挪，三連音不動
    const ev = [], put = (l, i, b, m, d, v) => ev.push({ b: sw(b), l, i, m, d: d ? sw(b + d) - sw(b) : 0, v }), G = S.grow, L = n => G ? n : 0;
    const ch = S.chords.split('|').map(x => x.split(' ').map(chord)), bars = ch.length, at2 = (k, e) => { const c = ch[(k + Math.floor(e / 4)) % bars]; return c[c.length > 1 && e % 4 >= 2 ? 1 : 0]; };
    let bar = 0; for (const [inst, str] of S.lead) { const n = notes(str, bar); n.forEach(([b, m, d]) => { put(0, inst, b, m, d, b % 1 ? 1 : .88); if (G && inst !== 'vibe') put(3, 'horn', b, m - 12, d * .9, .9); }); bar += str.split('|').filter(s => s.trim()).length; }
    if (bar !== bars) throw new Error(`旋律 ${bar} 小節，和弦 ${bars} 小節`);
    /* 走路低音：第一拍根音，最後一拍用半音靠近下一個根音。打石像一開始只彈一、三拍，第二層才把四拍補滿 */
    let p = 45; const near = (pc, q) => { let m = pc + 36; while (m < 40) m += 12; for (; m + 12 <= 54 && Math.abs(m + 12 - q) < Math.abs(m - q);) m += 12; return m; };
    for (let k = 0; k < bars; k++) for (let c = 0; c < ch[k].length; c++) {
      const C = ch[k][c], n = 4 / ch[k].length, nx = ch[k][c + 1] || ch[(k + 1) % bars][0], r = near(C.r, p), w = [r];
      if (n === 4) w.push(...[[C.arp[1], C.arp[2]], [C.arp[2], C.arp[3]], [2, C.arp[1]]][k % 3].map(x => r + x > 57 ? r + x - 12 : r + x));
      const last = w.at(-1), t = near(nx.r, last); w.push(last < t ? t - 1 : last > t ? t + 1 : t + (k % 2 ? 1 : -1) * 5); p = w.at(-1);
      w.forEach((m, q) => { const e = c * n + q; put(L(e % 2 ? 2 : 0), 'bass', k * 4 + e, m, 1, e % 2 ? .85 : 1); });
    }
    /* 鋼琴伴奏的節奏，四小節一輪；第四拍後半的和弦會提早換成下一小節的 */
    const COMP = [[[0, .9], [1.5, .4]], [[1, .4], [2.5, .8]], [[0, .4], [1.5, .9], [3.5, .9]], [[1.5, .4], [3, .5]]], HITS = [[[1.5, .4]], [[0, .4], [1.5, .7]], [[1.5, .4], [2.5, .4]], [[2.5, .4], [3.5, .8]]];
    for (let k = 0; k < bars; k++) {
      const at = k * 4, two = ch[k].length > 1, pick = h => at2(k, h % 1 && (two || h > 3) ? h + .5 : h); // 後半拍先搶下一個和弦
      for (const [h, d] of COMP[k % 4]) pick(h).v.forEach(m => put(0, 'keys', at + h, m, d, h % 1 ? 1 : .8));
      for (const [b, v] of [[0, .75], [1, 1], [1.5, .55], [2, .75], [3, 1], [3.5, .55]]) put(L(1), 'ride', at + b, 0, 0, v);
      put(L(1), 'snap', at + 1, 0, 0, 1); put(L(1), 'snap', at + 3, 0, 0, 1);
      if (!G) { put(0, 'brush', at, 0, 0, .8); put(0, 'brush', at + 2, 0, 0, .8); continue; }
      ch[k].forEach((C, c) => [C.v[0], C.v.at(-1)].forEach(m => put(2, 'horn', at + c * 2, m, two ? 1.7 : 3.5, .8)));
      put(2, 'brush', at, 0, 0, .8); put(2, 'brush', at + 2, 0, 0, .8); for (let e = 0; e < 4; e++) put(3, 'kick', at + e, 0, 0, .45);
      for (const [h, d] of HITS[k % 4]) { pick(h).v.forEach(m => put(3, 'brass', at + h, m + 12, d, 1)); put(3, 'snare', at + h, 0, 0, .9); put(3, 'kick', at + h, 0, 0, .8); }
      if (k % 8 === 0) put(3, 'crash', at, 0, 0, .8); if (k % 8 === 7) [2, 2 + 1 / 3, 2 + 2 / 3, 3, 3 + 1 / 3, 3 + 2 / 3].forEach((b, i) => put(3, 'snare', at + b, 0, 0, .4 + i * .1));
    }
    return { ev: ev.sort((a, b) => a.b - b.b), len: bars * 4, S };
  }
  const SONG = { home: compile(HOME), fight: compile(FIGHT) };

  /* ---------- 樂器 ---------- */
  const HIT = new Set(['ride', 'snap', 'brush', 'kick', 'snare', 'crash']);
  function band(ctx, out) {
    const pulse = d => { const N = 48, re = new Float32Array(N), im = new Float32Array(N); for (let n = 1; n < N; n++) { re[n] = 2 / (n * Math.PI) * Math.sin(2 * Math.PI * n * d); im[n] = 2 / (n * Math.PI) * (1 - Math.cos(2 * Math.PI * n * d)); } return ctx.createPeriodicWave(re, im); };
    const W = { p12: pulse(.125), p25: pulse(.25), p50: pulse(.5) };
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), nd = noise.getChannelData(0); for (let i = 0, v = 0; i < nd.length; i++) { if (i % 2 === 0) v = Math.random() * 2 - 1; nd[i] = v; } // 每兩點換一次值，沙沙聲才像紅白機
    const vib = ctx.createOscillator(), vibG = ctx.createGain(); vib.frequency.value = 5.2; vibG.gain.value = 11; vib.connect(vibG); vib.start();
    /* 小酒館的殘響：一段往下掉的雜訊 */
    const room = ctx.createConvolver(), ir = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .8), ctx.sampleRate), id = ir.getChannelData(0); for (let i = 0, y = 0; i < id.length; i++) { y += ((Math.random() * 2 - 1) - y) * .45; id[i] = y * Math.exp(-i / ctx.sampleRate / .17); } room.buffer = ir; room.connect(out);
    const osc = (w, f, t, end, to, det) => { const o = ctx.createOscillator(); if (W[w]) o.setPeriodicWave(W[w]); else o.type = w; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det; o.connect(to); o.start(t); o.stop(end); return o; };
    const env = (to, t, a, peak, dec, sus, hold, rel) => { const g = ctx.createGain(), p = g.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + a); p.setTargetAtTime(peak * sus, t + a, dec); p.setTargetAtTime(0, t + Math.max(a, hold), rel); g.connect(to); return g; };
    const hiss = (to, t, type, f, q, peak, dec, a = .002) => { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0, t + a, dec); s.connect(fl).connect(g).connect(to); s.start(t, Math.random() * .4); s.stop(t + Math.min(.58, a + dec * 7)); };
    const drop = (to, t, type, f0, f1, dur, peak) => { const g = ctx.createGain(); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); g.connect(to); const o = osc(type, f0, t, t + dur, g); o.frequency.exponentialRampToValueAtTime(f1, t + dur * .6); };
    /* 管樂：音頭從低一點點滑上來，長音帶一點抖音 */
    const blow = (to, ec, t, f, d, w, peak, a, scoop) => { const g = env(to, t, a, peak, .16, .7, d * .88, .045); g.connect(ec); const o = osc(w, f * scoop, t, t + d + .3, g); o.frequency.setTargetAtTime(f, t, .018); if (d > .45) vibG.connect(o.detune); };
    /* to 是乾聲、ec 送到殘響 */
    const I = {
      lead: (to, ec, t, f, d, v) => blow(to, ec, t, f, d, 'p25', .19 * v, .012, .965),
      reed: (to, ec, t, f, d, v) => blow(to, ec, t, f, d, 'p50', .125 * v, .025, .98),
      vibe: (to, ec, t, f, d, v) => { const g = env(to, t, .003, .15 * v, .45, 0, Math.max(.35, d), .12), h = env(to, t, .002, .05 * v, .05, 0, 9, .1); g.connect(ec); osc('triangle', f, t, t + d + 1, g, -5); osc('triangle', f, t, t + d + 1, g, 5); osc('sine', f * 4, t, t + .4, h); }, // 兩個差一點點的音疊在一起，就有顫音琴的晃動
      keys: (to, ec, t, f, d, v) => { const g = env(to, t, .004, .115 * v, .3, .25, d, .06), c = osc('sine', f, t, t + d + .4, g), mg = ctx.createGain(), m = osc('sine', f * 2, t, t + d + .4, mg); g.connect(ec); mg.gain.setValueAtTime(f * 3.2, t); mg.gain.setTargetAtTime(f * .9, t, .09); mg.connect(c.frequency); }, // 電鋼琴
      bass: (to, ec, t, f, d, v) => { const g = env(to, t, .006, .22 * v, .22, .45, d * .9, .04), h = env(to, t, .004, .16 * v, .1, .3, d * .85, .04); osc('triangle', f, t, t + d + .25, g); osc('p50', f, t, t + d + .25, h); drop(to, t, 'triangle', 420, 160, .025, .09 * v); },
      horn: (to, ec, t, f, d, v) => blow(to, ec, t, f, d, 'p25', .095 * v, .04, .985),
      brass: (to, ec, t, f, d, v) => blow(to, ec, t, f, d, 'p25', .075 * v, .008, .95),
      ride: (to, ec, t, f, d, v) => { hiss(to, t, 'highpass', 6500, .5, .25 * v, .055); drop(to, t, 'triangle', 5150, 5100, .12, .02 * v); },
      snap: (to, ec, t, f, d, v) => { hiss(to, t, 'bandpass', 1900, 2.2, 1.1 * v, .016); hiss(ec, t, 'bandpass', 1900, 2.2, .5 * v, .016); },
      brush: (to, ec, t, f, d, v) => hiss(to, t, 'bandpass', 3600, .5, .15 * v, .07, .09),
      kick: (to, ec, t, f, d, v) => { drop(to, t, 'sine', 130, 50, .16, .5 * v); drop(to, t, 'triangle', 800, 200, .02, .1 * v); },
      snare: (to, ec, t, f, d, v) => { hiss(to, t, 'bandpass', 2400, .6, .42 * v, .045); drop(to, t, 'triangle', 210, 140, .08, .2 * v); },
      crash: (to, ec, t, f, d, v) => hiss(to, t, 'highpass', 3800, .4, .2 * v, .2)
    };
    /* 一首曲子自己的混音台：四層 → 濾掉刺耳的高音 → 淡入淡出；鼓走另一個濾波，不然鈸會整個被濾掉 */
    function desk(S, lv) {
      const fade = ctx.createGain(), wet = ctx.createGain(), lp = ctx.createBiquadFilter(), lp2 = ctx.createBiquadFilter(); lp.type = lp2.type = 'lowpass'; lp.Q.value = lp2.Q.value = .4; lp.frequency.value = S.lp; lp2.frequency.value = 9000; lp.connect(fade); lp2.connect(fade); fade.connect(out); wet.connect(room);
      const ly = [0, 1, 2, 3].map(l => { const [g, e, p] = [0, 0, 0].map(() => { const x = ctx.createGain(); x.gain.value = l <= lv ? 1 : 0; return x; }); g.connect(lp); p.connect(lp2); e.connect(wet); return { g, e, p }; });
      const vol = (v, t, k) => [fade, wet].forEach(x => { x.gain.cancelScheduledValues(t); x.gain.setTargetAtTime(v, t, k); });
      return { ly, vol, off: () => [fade, wet].forEach(x => x.disconnect()), play: (e, t, s) => I[e.i](HIT.has(e.i) ? ly[e.l].p : ly[e.l].g, ly[e.l].e, t, e.m && hz(e.m), e.d * s, e.v) };
    }
    return { desk, I };
  }

  /* 石像倒下：往上跑一串，全團一個重音，最後鋼琴輕輕三下（老派搖擺樂團的收尾） */
  const WIN = [['lead', 'A4:1/3 C#5:1/3 E5:1/3 G5:.5 C#6:.5 D6:1.2'], ['horn', 'r:1 E5:.5 G5:.5 A5:1.2'], ['brass', 'r:2 F#5:1'], ['brass', 'r:2 B4:1'], ['bass', 'A2:1 A2:1 D3:1 r:1 D3:1 G2:1 D2:3'],
  ['vibe', 'r:4 A5:.5 r:.5 Bb5:.5 r:.5 B5:3'], ['vibe', 'r:4 F#5:.5 r:.5 G5:.5 r:.5 E5:3'], ['keys', 'r:4 D5:.5 r:.5 E5:.5 r:.5 F#4:3'], ['keys', 'r:4 B4:.5 r:.5 D5:.5 r:.5 A4:3']];
  function win(d, t, s) {
    const go = (i, b, m, n, v) => d.play({ l: 0, i, m, d: n, v }, t + b * s, s);
    for (const [i, str] of WIN) { let b = 0; for (const x of str.split(' ')) { const [n, q] = x.split(':'); if (n !== 'r') go(i, b, midi(n), len(q), i === 'brass' || i === 'keys' ? 1.5 : 1); b += len(q); } }
    [[0, .5], [1 / 3, .5], [2 / 3, .6], [1, .7], [1.5, .8], [2, 1]].forEach(([b, v]) => go('snare', b, 0, 0, v)); [0, 1, 2].forEach(b => go('kick', b, 0, 0, 1)); go('crash', 2, 0, 0, 1); [4, 5].forEach(b => go('ride', b, 0, 0, .8)); go('ride', 6, 0, 0, 1.2); go('brush', 6, 0, 0, 1);
  }

  /* ---------- 播放 ---------- */
  const AHEAD = .3, LOUD = .51, WS = 60 / 140; // 一次先排好 0.3 秒；總音量；收尾一拍幾秒
  let ctx = null, bd, now = null, tail = null, timer = 0, restT = 0;
  const spb = () => 60 / (now.S.bpm * now.speed);
  function wake() { // 第一次要在使用者按下去的當下呼叫，瀏覽器才准出聲
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return false; ctx = new C();
      const g = ctx.createGain(), lim = ctx.createDynamicsCompressor(); lim.threshold.value = -6; lim.knee.value = 4; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .12; g.gain.value = LOUD; g.connect(lim).connect(ctx.destination); bd = band(ctx, g); // 最後一關限幅，全團一起上也不破音
    }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => { });
    return true;
  }
  const rest = ms => { clearTimeout(restT); restT = setTimeout(() => { if (!now) ctx.suspend().catch(() => { }); }, ms); }; // 沒在播就讓聲音裝置休息，省電
  function pump() { // 每 60 毫秒把接下來 0.3 秒的音排好，畫面忙的時候也不會掉拍
    if (!now || ctx.state !== 'running') return; const { ev, len, desk } = now, s = spb(), nb = ev[now.k].b + now.lap * len;
    if (now.t0 + nb * s < ctx.currentTime - .1) now.t0 = ctx.currentTime + .05 - nb * s; // 停太久就從這裡接著彈，不要一次補一大串
    for (; ;) { const e = ev[now.k], t = now.t0 + (e.b + now.lap * len) * s; if (t > ctx.currentTime + AHEAD) break; desk.play(e, Math.max(t, ctx.currentTime), s); if (++now.k === ev.length) { now.k = 0; now.lap++; } }
  }
  const fade = (d, sec) => { d.vol(0, ctx.currentTime, sec / 4); setTimeout(d.off, sec * 1000 + 700); };
  const endTail = () => { if (tail) { clearTimeout(tail.T); fade(tail, .3); tail = null; } };
  function stop(all, sec = .5) { // all：連石像倒下的收尾也一起停
    if (all) endTail(); if (!now) return;
    clearInterval(timer); fade(now.desk, sec); now = null; if (!tail) rest(sec * 1000 + 800);
  }
  /* 已經在播同一首就接著播，只換層數 */
  function play(name, speed = 1, level = 0) {
    if (!wake()) return;
    if (now?.name === name && now.speed === speed) { if (now.level !== level) { now.level = level; now.desk.ly.forEach((x, i) => [x.g, x.e, x.p].forEach(g => g.gain.setTargetAtTime(i <= level ? 1 : 0, ctx.currentTime, .3))); } return; }
    stop(true); clearTimeout(restT); const so = SONG[name];
    now = { name, speed, level, S: so.S, ev: so.ev, len: so.len, k: 0, lap: 0, t0: ctx.currentTime + .12, desk: bd.desk(so.S, level) }; timer = setInterval(pump, 60); pump();
  }
  function end() { // 石像倒下的收尾，全團那一下剛好落在石像落地的時候
    if (!wake()) return; stop(true, .12); const d = tail = bd.desk(FIGHT, 0); win(d, ctx.currentTime + .1, WS); d.T = setTimeout(() => { d.off(); if (tail === d) { tail = null; dispatchEvent(new Event('bfs-tail')); } }, 4600); rest(6000);
  }
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => { }); else if (now) wake(); });
  window.BGM = { wake, play, stop, win: end, get ending() { return !!tail; } };
})();
