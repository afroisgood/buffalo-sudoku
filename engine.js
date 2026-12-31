/* 數獨引擎：邏輯解題、提示講解、等價變換。瀏覽器與 Node 共用。 */
(function (root) {
  const $t = root.$t || ((s, ...v) => String.raw({ raw: s }, ...v)); // Node 沒有 lang.js，直接用中文原文
  const ROW = i => (i / 9) | 0, COL = i => i % 9, BOX = i => ((i / 27) | 0) * 3 + (((i % 9) / 3) | 0);
  const UNITS = [];
  for (let k = 0; k < 9; k++) UNITS.push([...Array(81).keys()].filter(i => ROW(i) === k));
  for (let k = 0; k < 9; k++) UNITS.push([...Array(81).keys()].filter(i => COL(i) === k));
  for (let k = 0; k < 9; k++) UNITS.push([...Array(81).keys()].filter(i => BOX(i) === k));
  const CELL_UNITS = [...Array(81).keys()].map(i => [ROW(i), 9 + COL(i), 18 + BOX(i)]);
  const PEERS = CELL_UNITS.map((us, i) => [...new Set(us.flatMap(u => UNITS[u]))].filter(j => j !== i));
  const SEES = PEERS.map(p => { const a = new Uint8Array(81); p.forEach(j => a[j] = 1); return a; });
  const bit = d => 1 << (d - 1);
  const POP = new Uint8Array(512); for (let i = 1; i < 512; i++) POP[i] = POP[i >> 1] + (i & 1);
  const digits = m => { const r = []; for (let d = 1; d < 10; d++) if (m & bit(d)) r.push(d); return r; };

  const parse = s => Array.from(s, ch => (ch >= '1' && ch <= '9') ? +ch : 0);
  function candidates(g) {
    const c = new Array(81).fill(0);
    for (let i = 0; i < 81; i++) if (!g[i]) { let m = 511; for (const j of PEERS[i]) if (g[j]) m &= ~bit(g[j]); c[i] = m; }
    return c;
  }

  /* 暴力解，回傳最多 limit 個解 */
  function solve(g0, limit = 1, rnd) {
    const g = g0.slice(), R = new Array(9).fill(511), C = new Array(9).fill(511), B = new Array(9).fill(511), out = [];
    for (let i = 0; i < 81; i++) if (g[i]) {
      const b = bit(g[i]);
      if (!(R[ROW(i)] & C[COL(i)] & B[BOX(i)] & b)) return out;
      R[ROW(i)] &= ~b; C[COL(i)] &= ~b; B[BOX(i)] &= ~b;
    }
    (function go() {
      let best = -1, bm = 0, bc = 10;
      for (let i = 0; i < 81; i++) if (!g[i]) {
        const m = R[ROW(i)] & C[COL(i)] & B[BOX(i)], n = POP[m];
        if (n < bc) { bc = n; best = i; bm = m; if (n < 2) break; }
      }
      if (best < 0) { out.push(g.slice()); return; }
      const ds = digits(bm);
      if (rnd) for (let k = ds.length - 1; k > 0; k--) { const j = (rnd() * (k + 1)) | 0;[ds[k], ds[j]] = [ds[j], ds[k]]; }
      for (const d of ds) {
        const b = bit(d), r = ROW(best), c = COL(best), x = BOX(best);
        g[best] = d; R[r] &= ~b; C[c] &= ~b; B[x] &= ~b;
        go();
        g[best] = 0; R[r] |= b; C[c] |= b; B[x] |= b;
        if (out.length >= limit) return;
      }
    })();
    return out;
  }

  /* ---------- 技巧 ---------- */
  const elimOf = (c, cells, mask) => { const e = []; for (const i of cells) for (const d of digits(c[i] & mask)) e.push([i, d]); return e; };
  const combos = (arr, k) => {
    const out = []; (function go(s, cur) { if (cur.length === k) { out.push(cur.slice()); return; } for (let i = s; i < arr.length; i++) { cur.push(arr[i]); go(i + 1, cur); cur.pop(); } })(0, []); return out;
  };
  const places = (c, u, d) => UNITS[u].filter(i => c[i] & bit(d));

  function hidden(g, c, from, to, t) {
    const out = [];
    for (let u = from; u < to; u++) for (let d = 1; d < 10; d++) {
      const p = places(c, u, d);
      if (p.length === 1 && !UNITS[u].some(i => g[i] === d)) out.push({ t, cells: p, digits: [d], units: [u], place: [p[0], d], elim: [] });
    }
    return out;
  }
  function fish(g, c, n, t) {
    const out = [];
    for (let d = 1; d < 10; d++) for (const byRow of [true, false]) {
      const base = [], off = byRow ? 0 : 9, cov = byRow ? 9 : 0, pos = byRow ? COL : ROW;
      for (let k = 0; k < 9; k++) { const p = places(c, off + k, d); if (p.length >= 2 && p.length <= n) base.push([off + k, p]); }
      for (const cb of combos(base, n)) {
        const cols = new Set(cb.flatMap(x => x[1].map(pos)));
        if (cols.size !== n) continue;
        const cells = cb.flatMap(x => x[1]), covers = [...cols].sort((a, b) => a - b).map(k => cov + k);
        const e = elimOf(c, [...new Set(covers.flatMap(u => UNITS[u]))].filter(i => !cells.includes(i)), bit(d));
        if (e.length) out.push({ t, cells, digits: [d], units: cb.map(x => x[0]), covers, elim: e });
      }
    }
    return out;
  }
  const FIND = {
    fh(g) {
      const out = [];
      UNITS.forEach((u, k) => {
        const e = u.filter(i => !g[i]); if (e.length !== 1) return;
        let m = 511; u.forEach(i => { if (g[i]) m &= ~bit(g[i]); });
        const d = digits(m)[0]; if (d) out.push({ t: 'fh', cells: e, digits: [d], units: [k], place: [e[0], d], elim: [] });
      });
      return out;
    },
    hb: (g, c) => hidden(g, c, 18, 27, 'hb'),
    hl: (g, c) => hidden(g, c, 0, 18, 'hl'),
    ns(g, c) {
      const out = [];
      for (let i = 0; i < 81; i++) if (!g[i] && POP[c[i]] === 1) { const d = digits(c[i])[0]; out.push({ t: 'ns', cells: [i], digits: [d], units: CELL_UNITS[i], place: [i, d], elim: [] }); }
      return out;
    },
    pt(g, c) {
      const out = [];
      for (let u = 0; u < 27; u++) for (let d = 1; d < 10; d++) {
        const p = places(c, u, d); if (p.length < 2 || p.length > 3) continue;
        const targets = u >= 18 ? [ROW(p[0]), 9 + COL(p[0])] : [18 + BOX(p[0])];
        for (const v of targets) if (p.every(i => UNITS[v].includes(i))) {
          const e = elimOf(c, UNITS[v].filter(i => !p.includes(i)), bit(d));
          if (e.length) out.push({ t: 'pt', cells: p, digits: [d], units: [u], covers: [v], elim: e });
        }
      }
      return out;
    },
    np: (g, c) => naked(c, 2, 'np'),
    nt: (g, c) => naked(c, 3, 'nt'),
    hp(g, c) {
      const out = [], seen = new Set();
      for (let u = 0; u < 27; u++) {
        const two = []; for (let d = 1; d < 10; d++) { const p = places(c, u, d); if (p.length === 2) two.push([d, p]); }
        for (const [a, b] of combos(two, 2)) if (a[1][0] === b[1][0] && a[1][1] === b[1][1]) {
          const m = bit(a[0]) | bit(b[0]), e = elimOf(c, a[1], ~m & 511), key = a[1] + '/' + m;
          if (e.length && !seen.has(key)) { seen.add(key); out.push({ t: 'hp', cells: a[1], digits: [a[0], b[0]], units: [u], elim: e }); }
        }
      }
      return out;
    },
    xw: (g, c) => fish(g, c, 2, 'xw'),
    sf: (g, c) => fish(g, c, 3, 'sf'),
    sk(g, c) {
      const out = [];
      for (let d = 1; d < 10; d++) for (const byRow of [true, false]) {
        const off = byRow ? 0 : 9, pos = byRow ? COL : ROW, L = [];
        for (let k = 0; k < 9; k++) { const p = places(c, off + k, d); if (p.length === 2) L.push([off + k, p]); }
        for (const [A, B] of combos(L, 2)) for (const x of [0, 1]) for (const y of [0, 1]) {
          const a = A[1][x], b = B[1][y], ta = A[1][1 - x], tb = B[1][1 - y];
          if (pos(a) !== pos(b) || pos(ta) === pos(tb)) continue;
          const e = elimOf(c, PEERS[ta].filter(i => SEES[tb][i] && ![a, b, ta, tb].includes(i)), bit(d));
          if (e.length) out.push({ t: 'sk', cells: [a, b, ta, tb], digits: [d], units: [A[0], B[0]], covers: [(byRow ? 9 : 0) + pos(a)], roofs: [ta, tb], elim: e });
        }
      }
      return out;
    },
    xy(g, c) {
      const out = [], bi = [];
      for (let i = 0; i < 81; i++) if (POP[c[i]] === 2) bi.push(i);
      for (const p of bi) {
        const near = bi.filter(i => SEES[p][i] && POP[c[i] & c[p]] === 1);
        for (const [a, b] of combos(near, 2)) {
          const za = c[a] & ~c[p], zb = c[b] & ~c[p];
          if (za !== zb || (c[a] & c[p]) === (c[b] & c[p])) continue;
          const e = elimOf(c, PEERS[a].filter(i => SEES[b][i] && i !== p), za);
          if (e.length) out.push({ t: 'xy', cells: [p, a, b], digits: [digits(za)[0]], units: [], elim: e, pair: digits(c[p]) });
        }
      }
      return out;
    }
  };
  function naked(c, n, t) {
    const out = [], seen = new Set();
    for (let u = 0; u < 27; u++) {
      const cs = UNITS[u].filter(i => POP[c[i]] >= 2 && POP[c[i]] <= n);
      for (const k of combos(cs, n)) {
        const m = k.reduce((a, i) => a | c[i], 0); if (POP[m] !== n) continue;
        const key = k.join(); if (seen.has(key)) continue; seen.add(key);
        const us = CELL_UNITS[k[0]].filter(v => k.every(i => UNITS[v].includes(i)));
        const e = elimOf(c, [...new Set(us.flatMap(v => UNITS[v]))].filter(i => !k.includes(i)), m);
        if (e.length) out.push({ t, cells: k, digits: digits(m), units: us, elim: e });
      }
    }
    return out;
  }
  const ORDER = ['fh', 'hb', 'hl', 'ns', 'pt', 'np', 'hp', 'nt', 'xw', 'sk', 'xy', 'sf'];
  const findAll = (t, g, c) => FIND[t](g, c);
  function next(g, c) { for (const t of ORDER) { const s = FIND[t](g, c); if (s.length) return s[0]; } return null; }
  function apply(g, c, s) {
    if (s.place) { const [i, d] = s.place; g[i] = d; c[i] = 0; for (const j of PEERS[i]) c[j] &= ~bit(d); }
    for (const [i, d] of s.elim) c[i] &= ~bit(d);
  }
  function grade(g0) {
    const g = g0.slice(), c = candidates(g), used = {};
    for (;;) { const s = next(g, c); if (!s) break; used[s.t] = (used[s.t] || 0) + 1; apply(g, c, s); }
    const max = Math.max(...Object.keys(used).map(t => ORDER.indexOf(t)), 0);
    return { ok: g.every(Boolean), used, lv: max <= 1 ? 1 : max <= 3 ? 2 : max <= 5 ? 3 : max <= 7 ? 4 : 5 };
  }

  /* ---------- 文字 ---------- */
  const BOXN = [$t`左上宮`, $t`中上宮`, $t`右上宮`, $t`左中宮`, $t`中央宮`, $t`右中宮`, $t`左下宮`, $t`中下宮`, $t`右下宮`];
  const uname = u => u < 9 ? $t`第 ${u + 1} 列` : u < 18 ? $t`第 ${u - 8} 行` : BOXN[u - 18];
  const cname = i => $t`第 ${ROW(i) + 1} 列第 ${COL(i) + 1} 行`;
  const list = a => a.length < 2 ? a.join('') : [a.slice(0, -1).join($t`、`), a[a.length - 1]].reduce((x, y) => typeof y === 'number' ? $t`${x} 和 ${y}` : $t`${x}和${y}`);
  const TECH = {
    fh: { name: $t`最後一格`, en: $t`Full house`, lv: 1 }, hb: { name: $t`宮摒除`, en: $t`Hidden single（宮）`, lv: 1 },
    hl: { name: $t`行列摒除`, en: $t`Hidden single（行列）`, lv: 2 }, ns: { name: $t`唯一餘數`, en: $t`Naked single`, lv: 2 },
    pt: { name: $t`區塊摒除`, en: $t`Locked candidates`, lv: 3 }, np: { name: $t`數對`, en: $t`Naked pair`, lv: 3 },
    hp: { name: $t`隱性數對`, en: $t`Hidden pair`, lv: 4 }, nt: { name: $t`三數組`, en: $t`Naked triple`, lv: 4 },
    xw: { name: 'X-Wing', en: $t`矩形摒除`, lv: 5 }, sk: { name: $t`摩天樓`, en: $t`Skyscraper`, lv: 5 },
    xy: { name: 'XY-Wing', en: $t`XY 翼`, lv: 5 }, sf: { name: $t`劍魚`, en: $t`Swordfish`, lv: 5 }
  };
  /* 哪些已填的格子擋住了 unit 裡的 d */
  function blockers(g, u, d, keep) {
    const out = new Set();
    for (const i of UNITS[u]) if (!g[i] && i !== keep) { const b = PEERS[i].find(j => g[j] === d); if (b !== undefined) out.add(b); }
    return [...out];
  }
  /* 回傳 {area, why, act}：先講看哪裡，再講為什麼，最後講怎麼做 */
  function explain(s, g, c) {
    const d = s.digits[0], T = TECH[s.t].name, U = s.units.map(uname), V = (s.covers || []).map(uname);
    switch (s.t) {
      case 'fh': return { area: $t`${U[0]}快填滿了。`, why: $t`${U[0]}只剩一個空格，1 到 9 只缺 ${d}。`, act: $t`把 ${d} 填進亮起來的那一格。` };
      case 'hb': case 'hl': {
        const clean = UNITS[s.units[0]].every(i => g[i] || i === s.cells[0] || PEERS[i].some(j => g[j] === d));
        return { area: $t`想想 ${d} 在${U[0]}能放哪裡。`, why: $t`${U[0]}還缺 ${d}。其他空格${clean ? $t`都被同列、同行或同宮的 ${d} 擋住了` : $t`不是被別的 ${d} 擋住，就是前面已經排除過 ${d}`}，只剩亮起來的這一格能放。`, act: $t`把 ${d} 填進亮起來的那一格。` };
      }
      case 'ns': {
        const seen = [...new Set(PEERS[s.cells[0]].map(j => g[j]).filter(Boolean))].sort();
        return { area: $t`數一數${cname(s.cells[0])}還能放哪些數字。`, why: seen.length === 8 ? $t`這一格的同列、同行、同宮已經出現 ${list(seen)}，只剩 ${d} 能放。` : $t`這一格的候選數刪到最後只剩 ${d}。`, act: $t`把 ${d} 填進這一格。` };
      }
      case 'pt': return { area: $t`看${U[0]}裡的 ${d}。`, why: $t`${U[0]}的 ${d} 只可能在亮起來的 ${s.cells.length} 格，而這幾格剛好都在${V[0]}。所以${V[0]}的 ${d} 一定在這裡面，其他位置不會是 ${d}。`, act: $t`刪掉${V[0]}其他格子的候選數 ${d}。` };
      case 'np': return { area: $t`${U[0]}裡有兩格的候選數一模一樣。`, why: $t`亮起來的兩格都只剩 ${list(s.digits)}。不管誰是誰，這兩個數字一定被它們用掉，${U.join($t`、##units`)}的其他格子就不能再放。`, act: $t`刪掉${U.join($t`、##units`)}其他格子的 ${list(s.digits)}。` };
      case 'nt': return { area: $t`${U[0]}裡有三格，合起來只用到三個數字。`, why: $t`亮起來的三格合起來只有 ${list(s.digits)}。三格剛好分掉三個數字，${U.join($t`、##units`)}的其他格子就不能再放。`, act: $t`刪掉${U.join($t`、##units`)}其他格子的 ${list(s.digits)}。` };
      case 'hp': return { area: $t`在${U[0]}找 ${list(s.digits)} 能放的位置。`, why: $t`在${U[0]}裡，${s.digits[0]} 和 ${s.digits[1]} 都只能放在亮起來的這兩格。這兩格就被它們包下來了，放不進別的數字。`, act: $t`這兩格只留下 ${list(s.digits)}，其他候選數刪掉。` };
      case 'xw': return { area: $t`看${list(U)}裡的 ${d}。`, why: $t`${list(U)}的 ${d} 都只剩兩個位置，而且剛好對齊在${list(V)}，形成一個長方形。${d} 一定落在對角的兩格，所以${list(V)}都已經有 ${d} 了。`, act: $t`刪掉${list(V)}其他格子的候選數 ${d}。` };
      case 'sf': return { area: $t`看${list(U)}裡的 ${d}。`, why: $t`${list(U)}的 ${d}，位置全部落在${list(V)}。三條線要放三個 ${d}，剛好把${list(V)}各用掉一個。`, act: $t`刪掉${list(V)}其他格子的候選數 ${d}。` };
      case 'sk': return { area: $t`看${list(U)}裡的 ${d}。`, why: $t`${list(U)}的 ${d} 都只剩兩個位置，其中一端在${V[0]}對齊。對齊的那端最多只有一格是 ${d}，所以另一端的兩格至少有一格是 ${d}。`, act: $t`同時看得到另一端那兩格的位置，刪掉候選數 ${d}。` };
      case 'xy': return { area: $t`找一格只有 ${list(s.pair)} 的格子當中心。`, why: $t`中心那格只能是 ${list(s.pair)}。它填 ${s.pair[0]} 或 ${s.pair[1]}，兩翼就會有其中一格變成 ${d}。不管哪一種情況，兩翼至少有一格是 ${d}。`, act: $t`同時看得到兩翼的格子，刪掉候選數 ${d}。` };
    }
    return { area: T, why: '', act: '' };
  }

  /* ---------- 亂數與等價變換 ---------- */
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; };
  const rng = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = (r() * (k + 1)) | 0;[a[k], a[j]] = [a[j], a[k]]; } return a; };
  function transform(r) {
    const line = () => shuffle([0, 1, 2], r).flatMap(b => shuffle([0, 1, 2], r).map(x => b * 3 + x));
    const rs = line(), cs = line(), dg = [0, ...shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], r)], tp = r() < .5;
    const src = i => { const a = rs[ROW(i)], b = cs[COL(i)]; return tp ? b * 9 + a : a * 9 + b; };
    return {
      grid: g => g.map((_, i) => dg[g[src(i)]]),
      masks: c => c.map((_, i) => digits(c[src(i)]).reduce((m, d) => m | bit(dg[d]), 0))
    };
  }
  root.SDK = { ROW, COL, BOX, UNITS, CELL_UNITS, PEERS, SEES, POP, bit, digits, parse, candidates, solve, findAll, next, apply, grade, explain, blockers, uname, cname, list, TECH, ORDER, hash, rng, shuffle, transform };
  if (typeof module !== 'undefined') module.exports = root.SDK;
})(typeof window !== 'undefined' ? window : globalThis);
