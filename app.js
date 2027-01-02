/* 巴福柔數獨：畫面與流程 */
{
const S = window.SDK, B = window.BANK;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, m => '&#' + m.charCodeAt(0) + ';');
const main = $('#main'), dlg = $('#dlg');
const LV = { 1: $t`入門`, 2: $t`簡單`, 3: $t`中等`, 4: $t`困難`, 5: $t`專家` };
const LVD = { 1: $t`只需要看宮裡缺什麼`, 2: $t`會用到行列摒除和唯一餘數`, 3: $t`會用到區塊摒除和數對`, 4: $t`會用到隱性數對和三數組`, 5: $t`會用到 X-Wing、摩天樓這類技巧` };
const ALPH = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const PEN = 10000;
const two = n => String(n).padStart(2, '0');
const ymd = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const clock = ms => { const s = Math.floor(ms / 1000); return (s >= 3600 ? Math.floor(s / 3600) + ':' + two(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + two(s % 60); };
const pick = a => a[Math.floor(Math.random() * a.length)];
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- 角色（圖在 art.js） ---------- */
const A = window.ART, CHN = A.CH.map(c => c.name), who = () => st.who === 'me' && st.looks?.[st.look] ? 'h' + st.looks[st.look] : A.CH[st.who] ? st.who : 0;
/* 動物的配件（gear.js）：每隻各記一套配件碼在 st.gear。這台裝置上的動物都照這套畫；名單裡的人用 lookOf，照他自己傳來的打扮畫 */
const GE = window.GEAR, gearOf = w => typeof w === 'number' ? GE.clean(w, st.gear?.[w]) : '', lookOf = p => A.wear(p.a, p.g); A.dress(gearOf);
/* 選了捏的人就不講話：三隻不閒聊，提示和訊息改用燈泡當標題，內容照樣看得到 */
const mute = () => A.man(who()), nameOf = w => A.man(w) ? $t`我捏的人` : CHN[w];
const dogHead = () => mute() ? `<span class="tip">${ic('bulb')}</span>` : A.head(who()), dogSit = m => A.sit(who(), m), dogRun = (w, on) => A.run(w, on), ic = A.ic;
const TK = window.TALK, KEYOF = { 0: 'f', 1: 'r', 4: 'd' }, turn = l => [l[0], l.slice(2)];
const whoBtns = cur => `<div class="whos" role="group" aria-label="${$t`你的角色`}">${A.SHOW.map(i => `<button type="button" data-a="who" data-w="${i}" aria-pressed="${i === cur}">${A.head(i)}<span>${CHN[i]}</span></button>`).join('')}<button type="button" data-a="who" data-w="me" class="mk" aria-pressed="${A.man(cur)}">${A.head('h' + (st.looks?.[st.look | 0] || LOOK0))}${st.looks?.length ? '' : ic('plus')}<span>${st.looks?.length ? $t`我捏的人` : $t`捏一個`}</span></button></div>`;
const LOOK0 = '1010600';
const paws = n => `<span class="paws" role="img" aria-label="${$t`${n} 個腳印，滿分 3 個`}">${[1, 2, 3].map(k => ic('paw', k <= n ? 'on' : '')).join('')}</span>`;
/* 手機和直的平板用直式版面。條件要和 skin.css 的那一段一樣 */
const PHONE = matchMedia('(max-width:1023px),(max-aspect-ratio:5/4)');
PHONE.addEventListener('change', () => { if (['home', 'learn', 'look', 'wear'].includes(route()) || route() === 'race' && !race.rm && !race.code) render(); });
const scene = (cls, html, rest = '') => `<div class="scene ${cls}"><div class="stg"><i class="bg"></i>${html}</div>${rest}</div>`;

/* ---------- 儲存：先存這台裝置，能連線時再合併到自己的雲端紀錄 ---------- */
const KEY = 'xiaohei-sudoku-v1';
const blank = () => ({ name: '', who: 0, opt: { err: true, note: true }, games: {}, daily: {}, les: {}, sprint: { best: 0, log: [] }, cur: {}, chal: {}, bot: { n: 1, k: 1 } });
let st = blank();
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && typeof o === 'object') st = { ...st, ...o }; } catch (e) { }
let cloud = null, dirty = false, busy = false, cloudT = 0;
function save(sync) {
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { }
  if (sync && cloud) { dirty = true; clearTimeout(cloudT); cloudT = setTimeout(push, 1200); }
}
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
function mergeIn(r) {
  if (!isObj(r)) return;
  if (isObj(r.games)) for (const [k, v] of Object.entries(r.games)) if (isObj(v) && !st.games[k] && LV[v.lv] && v.t > 0) st.games[k] = { ...v };
  if (isObj(r.daily)) for (const [k, v] of Object.entries(r.daily)) if (isObj(v) && !st.daily[k]) st.daily[k] = { ...v };
  if (isObj(r.les)) for (const t of S.ORDER) if (isObj(r.les[t])) { const a = les(t); for (const f of ['paw', 'ok', 'miss', 'hint']) a[f] = Math.max(a[f], +r.les[t][f] || 0); }
  if (isObj(r.sprint)) {
    st.sprint.best = Math.max(st.sprint.best, +r.sprint.best || 0);
    const m = new Map([...(Array.isArray(r.sprint.log) ? r.sprint.log : []), ...st.sprint.log].filter(isObj).map(x => [x.ts, { ...x }]));
    st.sprint.log = [...m.values()].sort((a, b) => a.ts - b.ts).slice(-60);
  }
}
const bundle = () => JSON.parse(JSON.stringify({ games: st.games, daily: st.daily, les: st.les, sprint: st.sprint }));
async function push() {
  if (busy || !cloud || !dirty) return; busy = true; dirty = false;
  try { await cloud.set(bundle()); } catch (e) { if (e && ['invalid_argument', 'revoked', 'not_granted', 'quota_exceeded'].includes(e.code)) cloud = null; else { dirty = true; cloudT = setTimeout(push, 15000); } }
  busy = false; if (dirty && cloud) { clearTimeout(cloudT); cloudT = setTimeout(push, 2000); }
}
async function connectCloud() {
  try {
    if (!window.claude?.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = db && user && await user.id(); if (!id) return;
    const ref = db.doc('data/users/' + id + '/progress');
    ref.onSnapshot(s => {
      if (s.metadata.fromCache || s.metadata.hasPendingWrites) return;
      const before = JSON.stringify(bundle()); if (s.exists) mergeIn(s.data());
      const first = !cloud; cloud = ref; const after = JSON.stringify(bundle());
      if (after !== before) { save(); if (['home', 'learn', 'stats', 'play'].includes(route())) render(); }
      if (first && (!s.exists || JSON.stringify(sortKeys(s.data())) !== JSON.stringify(sortKeys(bundle()))) && (Object.keys(st.games).length || Object.keys(st.les).length || st.sprint.best)) save(true);
    }, () => { cloud = null; });
  } catch (e) { }
}
const sortKeys = o => Array.isArray(o) ? o.map(sortKeys) : isObj(o) ? Object.fromEntries(Object.keys(o).sort().map(k => [k, sortKeys(o[k])])) : o;
const les = t => st.les[t] || (st.les[t] = { paw: 0, ok: 0, miss: 0, hint: 0 });

/* ---------- 題目 ---------- */
function makePuzzle(lv, seed) {
  const r = S.rng(S.hash(seed)), bank = B.puz[lv], base = S.parse(bank[Math.floor(r() * bank.length)]), v = S.transform(r).grid(base);
  return { p: v, sol: S.solve(v)[0] };
}
const newCode = lv => { const first = [...ALPH].filter((_, i) => i % 5 + 1 === lv); return pick(first) + [0, 0, 0, 0].map(() => pick([...ALPH])).join(''); };
const codeLv = c => ALPH.indexOf(c[0]) % 5 + 1;
const cleanCode = s => { const c = String(s).toUpperCase().replace(/[^0-9A-Z]/g, ''); return c.length === 5 && [...c].every(x => ALPH.includes(x)) ? c : null; };
const dailyLv = d => [5, 1, 2, 2, 3, 3, 4][new Date(d + 'T12:00:00').getDay()];
function position(t) {
  const r = S.rng(Math.random() * 2 ** 32 | 0), s = pick(B.pos[t]), g0 = S.parse(s.slice(0, 81)), c0 = s.length > 81 ? g0.map((_, i) => parseInt(s.substr(81 + i * 2, 2), 36)) : S.candidates(g0);
  const tf = S.transform(r), g = tf.grid(g0), c = tf.masks(c0);
  return { t, g, c, sol: S.solve(g)[0], steps: S.findAll(t, g, c) };
}
const isPlace = t => S.ORDER.indexOf(t) < 4;

/* ---------- 盤面元件 ---------- */
class Board {
  constructor(el, tap, label = $t`數獨盤面`, drag = null) {
    el.classList.add('bd'); el.innerHTML = `<div role="group" aria-label="${label}"></div>`; this.k = []; this.el = el;
    this.c = [...Array(81).keys()].map(i => {
      const b = document.createElement('button'); b.type = 'button'; b.tabIndex = i ? -1 : 0; b._i = i;
      b.base = 'c' + (i % 9 === 8 ? ' r9' : i % 3 === 2 ? ' r3' : '') + (i > 71 ? ' b9' : S.ROW(i) % 3 === 2 ? ' b3' : ''); el.firstChild.append(b); return b;
    });
    if (tap) el.addEventListener('click', e => { if (this.slid && e.detail) { this.slid = false; return; } const b = e.target.closest('.c'); if (b) tap(b._i, e); }); else this.c.forEach(b => { b.tabIndex = -1; b.disabled = true; b.style.cursor = 'default'; });
    if (drag) this.slide(drag, tap);
  }
  /* 按住滑過好幾格。要真的滑進別格才算，手抖一下仍然是點一格；滑太快時把中間的格子補上 */
  slide({ ok, start, over }, tap) {
    const el = this.el, at = e => { const r = el.firstChild.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 9, (e.clientY - r.top) / r.height * 9]; };
    const cell = (x, y) => x >= 0 && x < 9 && y >= 0 && y < 9 ? Math.floor(y) * 9 + Math.floor(x) : -1; let d = null;
    el.addEventListener('pointerdown', e => { if (!e.isPrimary) return; this.slid = false; d = e.button === 0 && ok(e) ? { p: at(e), i: -1, go: false } : null; });
    el.addEventListener('pointermove', e => {
      if (!d || !e.isPrimary) return; if (!(e.buttons & 1) || !ok(e)) { d = null; return; }
      const [a, b] = d.p, [x, y] = at(e), len = Math.hypot(x - a, y - b);
      if (!d.go) { if (len < .3 || cell(x, y) === cell(a, b)) return; d.go = this.slid = true; el.setPointerCapture(e.pointerId); start(e); }
      const n = Math.ceil(len * 4) || 1, l = []; for (let k = 0; k <= n; k++) { const i = cell(a + (x - a) * k / n, b + (y - b) * k / n); if (i >= 0 && i !== d.i) l.push(d.i = i); }
      d.p = [x, y]; if (l.length) over(l);
    });
    // 觸控滑完後，瀏覽器會吞掉緊接著的第一下 click，所以手指放開就算點到，後面若還有 click 就略過
    el.addEventListener('pointerup', e => { if (!e.isPrimary) return; const i = d && !d.go && e.pointerType !== 'mouse' ? cell(...d.p) : -1; d = null; if (i >= 0) { this.slid = true; tap(i, e); } });
    el.addEventListener('pointercancel', e => { if (e.isPrimary) d = null; });
  }
  draw({ v, p, n, cls = () => '', nc = () => '', focus = -1 }) {
    this.c.forEach((b, i) => {
      const cl = b.base + (p && p[i] ? ' g' : '') + ' ' + cls(i), key = cl + '|' + v[i] + '|' + (v[i] ? '' : n ? S.digits(n[i]).map(d => d + nc(i, d)).join() : '');
      if (this.k[i] !== key) {
        this.k[i] = key; b.className = cl;
        if (v[i]) { if (p && p[i]) b.textContent = v[i]; else b.innerHTML = `<i>${v[i]}</i>`; } else if (n && n[i]) b.innerHTML = '<span class="nt">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => n[i] & S.bit(d) ? `<b class="${nc(i, d)}">${d}</b>` : '<b></b>').join('') + '</span>'; else b.textContent = '';
        b.setAttribute('aria-label', $t`${S.cname(i)}，${v[i] ? v[i] : n && n[i] ? $t`筆記 ${S.digits(n[i]).join(' ')}` : $t`空格`}` + (/ mu\b/.test(cl) ? $t`，已選取` : ''));
      }
      if (focus >= 0) b.tabIndex = i === focus ? 0 : -1;
    });
  }
}
/* 依講解階段，決定每格的顏色 */
function stepPaint(s, stage, g, c) {
  const U = new Set(s.units.flatMap(u => S.UNITS[u])), V = new Set((s.covers || []).flatMap(u => S.UNITS[u])), K = new Set(s.cells), E = new Set(s.elim.map(e => e[0] * 10 + e[1]));
  const bl = new Set(s.t === 'hb' || s.t === 'hl' ? S.blockers(g, s.units[0], s.digits[0], s.cells[0]) : []), D = new Set([...s.digits, ...(s.pair || [])]);
  const lone = s.t === 'ns';
  return {
    cls: i => stage < 1 ? '' : stage === 1 ? (lone ? (K.has(i) ? 'hp' : '') : U.has(i) ? 'hu' : '') : K.has(i) ? 'hp' : bl.has(i) ? 'hb' : U.has(i) ? 'hu' : V.has(i) ? 'hv' : '',
    nc: (i, d) => stage < 2 ? '' : E.has(i * 10 + d) ? 'x' : K.has(i) && D.has(d) ? 'h' : ''
  };
}

/* ---------- 共用 ---------- */
let toastT; const toast = m => { $('#toast').textContent = m; clearTimeout(toastT); toastT = setTimeout(() => $('#toast').textContent = '', 2600); };
function openDlg(html, on = {}) {
  dlg.innerHTML = `<div class="stack">${html}</div>`; dlg.onclick = e => { const b = e.target.closest('[data-a]'); if (b) { if (on[b.dataset.a]?.(b) !== false) dlg.close(); } }; if (!dlg.open) dlg.showModal();
}
async function copy(t, b) { try { await navigator.clipboard.writeText(t); toast($t`已複製`); } catch (e) { toast($t`沒辦法自動複製，請長按文字自己複製`); const x = $('[data-copy]'); if (x) getSelection().selectAllChildren(x); } }
let afterGo = null; // 換頁後要做的事，例如交卷答對後的通知
const go = h => { if (location.hash === '#' + h) render(); else location.hash = h; };
const route = () => (location.hash.slice(1) || 'home').split('-')[0];
const on = (map) => main.onclick = e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) map[b.dataset.a]?.(b); };
function streak() { let n = 0; const d = new Date(); if (!st.daily[ymd(d)]) d.setDate(d.getDate() - 1); while (st.daily[ymd(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
const nextLesson = () => S.ORDER.find(t => !les(t).paw);
const rate = t => { const l = les(t), n = l.ok + l.miss + l.hint; return n >= 3 ? l.ok / n : null; };
const weakest = () => S.ORDER.filter(t => rate(t) !== null && rate(t) < .8).sort((a, b) => rate(a) - rate(b))[0];

/* ---------- 首頁 ---------- */
function vHome() {
  const day = ymd(), lv = dailyLv(day), d = new Date(), h = d.getHours(), done = st.daily[day], cur = st.cur.daily && st.cur.daily.date === day, nl = nextLesson(), wk = weakest(), f = st.cur.free;
  const part = done ? 'done' : h < 5 || h >= 22 ? 'night' : h < 11 ? 'morning' : h < 17 ? 'noon' : 'evening', m = done ? 'happy' : 'ok';
  const pct = f && Math.round(f.v.filter((x, i) => x && !f.p[i]).length / f.p.filter(x => !x).length * 100);
  main.innerHTML = `<h1 class="sr">${$t`三隻的家`}</h1>` + scene('home', window.SCENE.room({ tall: PHONE.matches, date: d, lv: LV[lv], done: done && clock(done.t), cur, streak: streak(), next: nl ? $t`下一課 ${S.TECH[nl].name}` : wk ? $t`加強 ${S.TECH[wk].name}` : $t`十二課都上完了`, cont: f ? $t`${LV[f.lv]}，寫到 ${pct}%` : '', say: TK.HOME[part], mood: { f: m, r: 'ok', d: m } }));
  const poke = b => { const k = b.dataset.k, e = $(`[data-b=${k}]`), o = e.textContent; let t; do t = pick(TK.POKE[k]); while (t === o); e.textContent = t; if (k !== 'd') $('.home').dataset.on = k; /* 手機放不下兩個對話框，一次只顯示一隻 */ b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); };
  on({ daily: () => done ? go('stats') : startDaily(day), play: () => f ? openGame(f) : go('play'), learn: () => go('learn'), sprint: () => go('sprint'), race: () => go('race'), stats: () => go('stats'), poke, wear: () => toWear(mute() ? 0 : who(), 'home') });
  $$('.hot', main).forEach(a => a.addEventListener('click', e => e.preventDefault()));
}

/* ---------- 選題 ---------- */
const MON = [0, [78, 87], [93, 96], [107, 113], [122, 125], [141, 149]]; // 五隻石像的圖有多大（img/k1–k5）
function vPlay() {
  const avg = lv => { const a = Object.values(st.games).filter(g => g.lv === lv); return a.length ? { n: a.length, best: Math.min(...a.map(g => g.t)) } : null; }, f = st.cur.free;
  main.innerHTML = scene('plaza', '', `<div class="in"><div class="top3"><div class="pn"><div><h1>${$t`選一隻石像來挑戰`}</h1><p class="mute">${$t`石像越大，題目越難。卡住時按「提示」。`}</p></div></div>
  ${f ? `<div class="pn"><i class="mon" style="background-image:url(img/k${f.lv}.webp)"></i><div><h2 class="h">${$t`還有一題沒解完`}</h2><p class="mute">${$t`${LV[f.lv]}，用了 ${clock(f.t)}`}</p></div><button class="btn" data-a="cont">${$t`繼續解`}</button></div>` : `<div class="pn">${dogHead()}<div><p>${$t`還沒想好的話，先從能在十分鐘內解完的難度開始。`}</p></div></div>`}
  <div class="pn"><div><h2 class="h">${$t`60 秒快眼`}</h2><p class="mute">${$t`只練找位置的速度`}</p></div><button class="btn yel" data-a="sprint">${$t`開始計時`}</button></div></div>
  <div class="foe5">${[1, 2, 3, 4, 5].map(l => { const a = avg(l); return `<button class="lv" data-a="new" data-l="${l}"><span class="mon"><i style="--w:${MON[l][0]};--h:${MON[l][1]};background-image:url(img/k${l}.webp)"></i></span><span class="cd"><span><b>${LV[l]}</b><span class="n mute">${a ? $t`${a.n} 題` : ''}</span></span><span class="ds">${LVD[l]}</span><span class="best ${a ? 'on' : ''}">${a ? $t`最快 ${clock(a.best)}` : $t`還沒解過`}</span></span></button>`; }).join('')}</div></div>`);
  const start = l => openGame(newGame('free', l, 'free:' + Math.random()));
  on({ new: b => { const l = +b.dataset.l; if (f && f.v.some((x, i) => x !== f.p[i])) openDlg(`<h2>${$t`開新的一題？`}</h2><p>${$t`進行到一半的${LV[f.lv]}題會被換掉。`}</p><div class="row"><button class="btn" data-a="y">${$t`開新的`}</button><button class="btn alt" data-a="n">${$t`先不要`}</button></div>`, { y: () => start(l), n: () => { } }); else start(l); }, cont: () => openGame(f), sprint: () => go('sprint') });
}
function newGame(kind, lv, seed, ex = {}) {
  const z = makePuzzle(lv, seed);
  return { id: kind + ':' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kind, lv, p: z.p, sol: z.sol, v: z.p.slice(), n: Array(81).fill(0), auto: false, t: 0, err: 0, hints: 0, hist: [], fut: [], ...ex };
}
function startDaily(day) { const c = st.cur.daily; openGame(c && c.date === day ? c : newGame('daily', dailyLv(day), 'daily:' + day, { date: day })); }

/* ---------- 解題畫面 ---------- */
let G = null, sel = -1, paused = false, H = null, gb = null, last = 0;
const timed = g => g.kind === 'race' || g.kind === 'chal';
/* 多選：multi 放選到的空格，sel 是最後選的那格，一定在裡面；many 是「多選」按鈕有沒有打開。選不到 2 格時和平常一樣 */
const multi = new Set(); let many = false;
const isMany = () => multi.size > 1, unpick = () => { multi.clear(); many = false; };
const seed = () => { if (!multi.size && sel >= 0 && !G.v[sel]) multi.add(sel); }; // 原本選著的那格也算進去
const pickAll = a => a.forEach(i => { if (!G.v[i]) { multi.add(i); sel = i; } });
function pickOne(i) { if (G.v[i]) { toast($t`多選只能選空格`); return; } seed(); if (multi.delete(i)) { if (sel === i) sel = [...multi].pop() ?? -1; } else { multi.add(i); sel = i; } }
function manyTip() {
  const m = matchMedia('(pointer:coarse)').matches ? $t`點格子，或用手指滑過去，選好再按數字。` : $t`在盤面上按住滑鼠滑過去，或一格一格點，選好再按數字。` + (timed(G) ? '' : $t.sp + $t`下次不開「多選」，直接按住滑過去也可以。`);
  if (H) toast(m); else say(tipMsg = m);
}
function setMany(v) { if (paused || G.done) return; many = v; if (v) manyTip(); else { multi.clear(); if (msg === tipMsg) msg = ''; } drawGame(); }
function openGame(g) { G = g; msg = ''; sel = -1; unpick(); paused = false; H = null; last = Date.now(); if (g.kind !== 'race') { st.cur[g.kind] = g; save(); } go('game'); }
const notesOn = () => st.opt.note !== false; // 筆記開關：關掉只是收起來，寫過的內容留著
const full = g => g.v.every(Boolean);
const KIND = g => g.kind === 'daily' ? $t`每日一題` : g.kind === 'race' ? $t`第 ${g.round} 局` : g.kind === 'chal' ? $t`挑戰 ${g.code}` : $t`自由練習`;
const padHTML = (cls, n) => `<div class="${cls}">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button class="key" data-a="d" data-d="${d}" aria-label="${$t`填 ${d}`}">${d}${n ? '<small></small>' : ''}</button>`).join('')}</div>`;
const npadHTML = () => `<div class="npad" id="npad" role="group" aria-label="${$t`筆記`}"><button class="many" data-a="many" id="bmany" aria-pressed="false">${$t`多選`}</button>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button data-a="n" data-d="${d}" aria-label="${$t`筆記 ${d}`}">${d}</button>`).join('')}</div>`;
/* 戰鬥畫面：左邊（手機是上面）自己打自己的石像，右邊是盤面。對手看得到大概的進度，看不到剩幾格 */
function vGame() {
  if (!G) { go('play'); return; }
  const t = timed(G), rc = G.kind === 'race', key = (a, l, x = '', c = '') => `<button class="key ${c}" data-a="${a}" ${x}>${l}</button>`, kd = $t`${KIND(G)}，${LV[G.lv]}`, box = (id, on, l) => `<label class="ck"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}>${l}</label>`;
  main.innerHTML = `<div class="fight ${t ? 'timed' : ''} ${rc ? 'vs' : ''}" id="fight"><h1 class="sr">${kd}</h1>${window.SCENE.stage(who(), G.lv)}
  <div class="hpb pn"><div class="hd"><span>${$t`${LV[G.lv]}石像`}</span><span id="lf"></span></div><div class="life"><i id="lb"></i></div><span id="er" role="status"></span></div>
  <div class="hud">${rc ? `<div class="foes" id="trk"></div><p class="nfoe" id="nf"></p>` : `<div class="kd pn ${kd.length > ($t.lang === 'en' ? 14 : 6) ? 'long' : ''}">${kd}</div>`}<div class="tm pn" id="tm" role="timer"></div>${t ? key('menu', ic('gear'), `id="bmenu" aria-expanded="false" aria-label="${$t`設定`}" title="${$t`設定`}"`, 'gear') : key('pause', $t`暫停`, 'id="bps"') + key('menu', $t`設定`, 'id="bmenu" aria-expanded="false"')}</div>
  ${npadHTML()}<div class="brd"><div id="bd"></div><div id="ps"></div></div>${padHTML('pad', !t)}
  <div class="tools">${t ? key('quit', $t`退出`) + (rc ? '<button class="key" data-v="mic" hidden></button>' : '') : ''}${key('del', $t`擦掉`)}${key('undo', $t`復原`, 'id="bundo"')}${key('redo', $t`重做`, 'id="bredo"')}${t ? key('sub', $t`交卷`, 'id="bsub"') : key('check', $t`檢查`) + key('auto', $t`一鍵筆記`, 'id="bauto"') + key('hint', '', 'id="bhint"', 'hot')}</div>
  <div class="say0"><div class="tell2" id="bub"></div><div class="acts" id="acts"></div></div>${rc ? '<div class="vpeers" data-vp></div>' : ''}
  <div class="menu pn" id="menu" hidden><p class="mute">${kd}</p>${box('onote', notesOn(), $t`使用筆記`)}${t ? '' : box('oerr', st.opt.err, $t`填錯馬上告訴我`)}${mute() ? `<p class="mute">${$t`選了捏的人，戰鬥中不會有對話。`}</p>` : box('otalk', talkOn(), $t`三隻可以講話`)}${M ? box('omus', musicOn(), $t`背景音樂`) : ''}${rc ? box('ofoe', foeBar(), $t`顯示對手進度`) : ''}
  <div class="seg" role="group" aria-label="${$t`語言`}">${Object.entries($t.names).map(([k, n]) => `<button data-a="lang" data-l="${k}" lang="${k}" aria-pressed="${k === $t.lang}">${n}</button>`).join('')}</div>${rc ? '<div class="vpeers" data-vp></div>' : ''}
  <div class="duo"><button class="btn alt sm" data-a="bye">${t ? $t`回首頁` : $t`先離開，下次再解`}</button><button class="btn sm" data-a="menu">${$t`回到盤面`}</button></div></div></div>`;
  gold = null;
  gb = new Board($('#bd'), (i, e) => { if (paused || G.done) return; act = Date.now(); if (notesOn() && (many || e.ctrlKey || e.metaKey)) pickOne(i); else { multi.clear(); sel = i; } drawGame(); }, undefined, {
    // 觸控要先打開「多選」才能滑著選，不然手指放在盤面上就捲不動頁面
    ok: e => notesOn() && !paused && !G.done && (many || e.pointerType === 'mouse'),
    start: e => { if (many || e.ctrlKey || e.metaKey) seed(); else { multi.clear(); sel = -1; } },
    over: a => { act = Date.now(); pickAll(a); drawGame(); }
  });
  const o = $('#oerr'); if (o) o.onchange = () => { st.opt.err = o.checked; save(); drawGame(); };
  if ($('#ofoe')) $('#ofoe').onchange = e => { st.opt.foe = e.target.checked; save(); drawTrack(); };
  if ($('#omus')) $('#omus').onchange = e => setMusic(e.target.checked);
  if ($('#otalk')) $('#otalk').onchange = e => { st.opt.talk = e.target.checked; save(); if (!talkOn()) hush(); };
  $('#onote').onchange = e => { st.opt.note = e.target.checked; save(); unpick(); drawGame(); };
  on({ d: b => put(+b.dataset.d), n: b => note(+b.dataset.d), many: () => setMany(!many), sub: submit, del: erase, undo: () => travel('hist', 'fut'), redo: () => travel('fut', 'hist'), hint: () => H?.stage > 1 ? doHint() : hint(), more: () => hint(), do: doHint, menu: () => showMenu(), bye: () => go(t ? 'home' : 'play'), lang: b => setLang(b.dataset.l), hx: () => { H = null; drawGame(); }, hl: b => { const x = b.dataset.t; go('learn-' + x); }, auto: () => { if (G.done || paused) return; change(() => { G.n = S.candidates(G.v); G.auto = true; }); }, check, pause: togglePause, quit: quitGame });
  if (rc) drawTrack();
  drawGame(); tick();
  if (talkFor !== G) { talkFor = G; Object.assign(tk, { gap: 0, rel: {}, mile: 0, ok: 0, rub: [], seen: {} }); act = Date.now(); nap(false); setTimeout(() => talk(timed(G || {}) ? 'start' : 'lucky', 1), 500); }
}
const showMenu = (v = $('#menu')?.hidden) => { const m = $('#menu'); if (!m || m.hidden === !v) return; m.hidden = !v; $('#bmenu').setAttribute('aria-expanded', !!v); if (v) $('input', m).focus({ preventScroll: true }); else $('#bmenu').focus({ preventScroll: true }); };
addEventListener('pointerdown', e => { if (!e.target.closest('#menu,#bmenu')) showMenu(false); });
/* 舞台上的動作：toss 丟數字、leap 撲上去擊破一宮、over 打倒石像。同一個動作要重播，得先拿掉 class 再加回來 */
let gold = null;
function strike(cls, txt = '') {
  const e = $('#stg'); if (!e || reduced) return; e.classList.remove('toss', 'leap'); void e.offsetWidth;
  if (cls === 'toss') $('.shot', e).textContent = txt; else $('.crush', e).textContent = txt; e.classList.add(...cls.split(' '));
}
/* ---------- 三隻在旁邊說話，顯示在對話框裡。比賽中只講進度，不透露對錯 ---------- */
let talkFor = null, act = Date.now(); const tk = { run: 0, gap: 0, used: {}, rel: {}, mile: 0, ok: 0, rub: [], seen: {}, nap: false };
const talkOn = () => st.opt.talk !== false;
const hush = () => { tk.run++; if (tk.line) { tk.line = null; drawSay(); } };
const nap = on => tk.nap = on;
function choose(a, key) { const u = tk.used[key] || (tk.used[key] = []), left = a.map((_, i) => i).filter(i => !u.includes(i)); if (!left.length) { u.length = 0; return choose(a, key); } const i = pick(left); u.push(i); return a[i]; }
function talk(ev, force) {
  const now = Date.now(); if (!talkOn() || mute() || !G || G.done || paused || route() !== 'game' || (!force && now < tk.gap)) return;
  const id = ++tk.run; let t = 0; if (ev !== 'idle') nap(false);
  for (const l of choose(TK.L[ev], ev)) { const [k, x] = turn(l); setTimeout(() => { if (id === tk.run) { tk.line = [k, x]; drawSay(); } }, t); t += 1400 + x.length * $t.ms; }
  setTimeout(() => { if (id === tk.run) hush(); }, t + 2600); tk.gap = now + t + 8000;
}
function watchRace() {
  const a = runners().filter(p => p.r === race.round && !p.off && ['play', 'done'].includes(p.s)), me = a.find(p => p.me); if (!me) return; const sc = p => p.s === 'done' ? 101 : p.pr, mine = sc(me);
  for (const p of a) if (!p.me) {
    const now = Math.sign(sc(p) - mine), was = tk.rel[p.id]; if (p.s === 'done' && !tk.seen[p.id]) { tk.seen[p.id] = 1; tk.rel[p.id] = 1; talk('oppdone', 1); continue; }
    if (now && was && now !== was && mine > 4) { if (now > 0) talk({ 0: 'passF', 1: 'passR', 4: 'passD', 2: 'passG', 3: 'passP' }[p.a] && Math.random() < .7 ? { 0: 'passF', 1: 'passR', 4: 'passD', 2: 'passG', 3: 'passP' }[p.a] : 'behind'); else if (a.every(q => q.me || sc(q) < mine)) talk('ahead'); }
    if (now) tk.rel[p.id] = now;
  }
}
function watch() {
  if (!G || G.done || paused || route() !== 'game') return; const quiet = Date.now() - act;
  if (G.kind === 'race') watchRace();
  if (quiet > 45000) { if (quiet < 400000 && Date.now() - (tk.idle || 0) > 55000) { tk.idle = Date.now(); talk('idle'); } if (quiet > 80000) nap(true); }
  const tot = G.p.filter(x => !x).length, m = Math.floor(G.v.filter((x, i) => x && !G.p[i]).length / tot * 4); if (m > tk.mile) { tk.mile = m; if (m < 4) talk(['', 'q25', 'half', 'q75'][m]); }
}
setInterval(watch, 1000);
function stampBox(i) {
  const b = S.BOX(i), e = $('.brd'); if (!e) return; const d = document.createElement('div'); d.className = 'stamp'; d.style.left = (b % 3) * 33.3 + 3.6 + '%'; d.style.top = Math.floor(b / 3) * 33.3 + 3.6 + '%'; d.innerHTML = ic('paw'); e.append(d); setTimeout(() => d.remove(), 1750); talk('box');
}
/* 對戰的連鎖效果：填滿一列、一行、一宮，或某個數字滿 9 個。
   只看填滿了沒，不看對錯，所以不會洩漏答案；同一項一局只演一次（記在 G.fx），擦掉重填不會再演 */
function chain(i) {
  if (full(G)) return; const e = $('.brd'); if (!e) return;
  const r = S.ROW(i), c = S.COL(i), b = S.BOX(i), d = G.v[i], all = u => S.UNITS[u].every(j => G.v[j]), ds = G.v.flatMap((x, j) => x === d ? [j] : []), fx = G.fx = G.fx || {}, hit = [];
  for (const [k, id, ok] of [['b', b, all(18 + b)], ['r', r, all(r)], ['c', c, all(9 + c)], ['d', d, ds.length === 9]]) if (ok && !fx[k + id]) { fx[k + id] = 1; hit.push(k); }
  if (!hit.length) return;
  if (reduced) { // 不要動態效果的人：只讓填滿的格子短暫變色
    const on = new Set(hit.flatMap(k => k === 'd' ? ds : S.UNITS[k === 'r' ? r : k === 'c' ? 9 + c : 18 + b])); on.forEach(j => gb.c[j].animate([{ background: 'var(--mint)' }, { background: 'var(--mint)' }], 900));
    if (hit.includes('b')) talk('box'); return;
  }
  let L = $('.fx', e); if (!L) { L = document.createElement('div'); L.className = 'fx'; L.setAttribute('aria-hidden', 'true'); e.append(L); }
  const cells = gb.c, add = (cls, css, html, ms, to = L) => { const x = document.createElement('div'); x.className = cls; x.style.cssText = css; x.innerHTML = html; to.append(x); setTimeout(() => x.remove(), ms); return x; };
  const hop = (j, t, big) => cells[j].animate([{ transform: 'none' }, { transform: `translateY(-${big ? 22 : 10}%) scale(${big ? 1.28 : 1.1})`, background: '#ffe27a', offset: .4 }, { transform: 'none' }], { duration: big ? 420 : 300, delay: t, easing: 'ease-out' });
  const dash = (row, n, t) => {
    const D = 800, W = L.clientWidth, at = x => row ? `translateX(${x * W}px)` : `translateY(${x * W}px) rotate(90deg)`;
    add('fxdog', row ? `top:${n * 11.11 - 1.2}%;left:0` : `left:${n * 11.11 - 3}%;top:0`, dogRun(who(), true) + (mute() ? '<i class="pencil"></i>' : ''), t + D).animate([{ transform: at(-.18) }, { transform: at(1.02) }], { duration: D, delay: t, fill: 'both' });
    for (let j = 0; j < 9; j++) {
      const w = t + D * (.12 + j * .095); hop(row ? n * 9 + j : j * 9 + n, w);
      add('fxpaw', row ? `left:${j * 11.11 + 3.3}%;top:${n * 11.11 + 6.2}%;rotate:90deg` : `left:${n * 11.11 + 6}%;top:${j * 11.11 + 3.3}%;rotate:180deg`, ic('paw'), w + 720).animate([{ opacity: 0 }, { opacity: .75, offset: .15 }, { opacity: 0 }], { duration: 700, delay: w });
    }
  };
  hit.forEach((k, n) => { const t = 80 + n * 130; if (k === 'b') stampBox(i); else if (k === 'd') ds.forEach(j => hop(j, t + S.ROW(j) * 35, true)); else dash(k === 'r', k === 'r' ? r : c, t); });
  if (hit.length > 1) { $('.fxtag')?.remove(); const a = 'translate(-50%,-50%) '; add('fxtag', '', [$t`二連！`, $t`三連！`, $t`四連！`][hit.length - 2], 1400, e.parentNode).animate([{ transform: a + 'scale(.3) rotate(-10deg)', opacity: 0 }, { transform: a + 'scale(1.12) rotate(-5deg)', opacity: 1, offset: .25 }, { transform: a + 'scale(1) rotate(-5deg)', opacity: 1, offset: .75 }, { transform: a + 'scale(1) rotate(-5deg)', opacity: 0 }], { duration: 900, delay: 450, fill: 'both' }); }
}
const endLines = (ev, key) => { if (mute()) return ''; if (!race.end || race.end.key !== key) race.end = { key, l: pick(TK.END[ev]) }; return `<ul class="ends">${race.end.l.map(l => { const [k, x] = turn(l); return `<li data-k="${k}">${A.bust(TK.WHO[k], ev === 'win' ? 'happy' : 'ok')}<p>${x}</p></li>`; }).join('')}</ul>`; };
const snap = () => [G.v.slice(), G.n.slice(), G.auto];
function change(f) { act = Date.now();  const s = snap(); f(); G.hist.push(s); if (G.hist.length > 120) G.hist.shift(); G.fut = []; H = null; drawGame(); persist(); }
function persist() { if (G.kind === 'race' || G.done) return; st.cur[G.kind] = G; const h = G.hist, f = G.fut; G.hist = h.slice(-25); G.fut = f.slice(-25); save(); G.hist = h; G.fut = f; }
function travel(a, b) { if (!G[a].length || paused || G.done) return; let v; do { v = G.v.join(); G[b].push(snap());[G.v, G.n, G.auto] = G[a].pop(); } while (!notesOn() && G[a].length && v === G.v.join()); H = null; drawGame(); persist(); if (G.kind === 'race') raceProgress(); }
const strict = () => st.opt.err && !timed(G); // 比賽一律不透露對錯
const boxDone = b => S.UNITS[18 + b].every(j => G.v[j] && (timed(G) || G.v[j] === G.sol[j])); // 比賽只看填滿了沒，練習時要填對才算擊破
function put(d) {
  if (isMany()) { note(d); return; } // 同一個答案不會要填進好幾格，所以當成寫筆記
  if (sel < 0) { say($t`先點一個空格，再選數字。`); return; }
  if (paused || G.done || G.p[sel]) return;
  const i = sel, t = timed(G);
  if (G.v[i] === d) { erase(); return; }
  const bad = d !== G.sol[i], was = G.v[i]; msg = '';
  if (bad && strict()) { G.err++; tk.ok = 0; if (talkOn() && !mute()) talk('wrong', 1); else msg = badMsg = $t`這格不對，再看一次同列、同行、同宮。`; } else if (!t && !bad && ++tk.ok % 7 === 0) talk('streak');
  change(() => { G.v[i] = d; G.n[i] = 0; if (!bad || !strict()) S.PEERS[i].forEach(j => G.n[j] &= ~S.bit(d)); });
  if ((t || !bad) && !reduced) { const c = gb.c[i]; c.classList.add('pop'); setTimeout(() => c.classList.remove('pop'), 240); }
  if (G.kind === 'race') raceProgress();
  const hit = !was && boxDone(S.BOX(i)); if (G.kind === 'race') chain(i); else if (hit && !full(G)) stampBox(i);
  if (!was && !(bad && strict())) strike(hit ? 'leap' : 'toss', hit ? $t`擊破！` : d);
  if (t && !was && full(G)) talk('full', 1);
  if (!t && full(G)) { if (G.v.every((x, k) => x === G.sol[k])) finish(); else say(badMsg = $t`填滿了，但有 ${G.v.filter((x, k) => x !== G.sol[k]).length} 格不對。按「檢查」看看是哪幾格。`); }
}
function note(d) {
  if (!notesOn() || paused || G.done) return;
  if (sel < 0) { say($t`先點一個空格，再選數字。`); return; }
  if (G.p[sel]) return; if (G.v[sel]) { toast($t`這格已經填了答案，先擦掉才能寫筆記`); return; }
  const b = S.bit(d), a = isMany() ? [...multi] : [sel], off = a.every(i => G.n[i] & b); // 每格都有才清掉，不然就補齊
  msg = ''; change(() => a.forEach(i => { G.n[i] = off ? G.n[i] & ~b : G.n[i] | b; }));
}
/* 交卷答對：跳回比賽頁後馬上說清楚，不是只閃一下 */
function rightDlg(t, err, wait) {
  afterGo = () => openDlg(`${dogSit('happy')}<h2>${$t`全部正確，到終點了！`}</h2><p>${$t`總時間 ${clock(t)}${err ? $t`，中間退回 ${err} 次，每次加 10 秒` : $t`，一次就交對`}。${wait ? $t`其他人還在解，等大家都完成就會公布名次和答案。` : ''}`}</p><div class="row"><button class="btn" data-a="ok">${wait ? $t`看大家的進度` : $t`看名次和答案`}</button></div>`, { ok: () => { } });
}
/* 交卷：只說有沒有錯，不說在哪裡、有幾格。盤面沒改過就不能再交一次 */
function submit() {
  if (G.done || !full(G) || G.rej === G.v.join()) return;
  if (G.v.every((x, k) => x === G.sol[k])) { finish(); return; }
  G.err++; G.rej = G.v.join(); if (G.kind === 'race') raceProgress(); persist(); drawGame(); tick();
  const rj = choose(TK.L.reject, 'reject');
  openDlg(`<h2 class="bad">${$t`有錯，再檢查看看`}</h2>${mute() ? '' : `<ul class="ends">${rj.map(l => { const [k, x] = turn(l); return `<li data-k="${k}">${A.bust(TK.WHO[k], 'think')}<p>${x}</p></li>`; }).join('')}</ul>`}<p>${$t`這次交卷加 10 秒。改好以後可以再交一次。`}</p><button class="btn" data-a="n">${$t`繼續解`}</button>`, { n: () => { } });
}
function erase() {
  if (isMany()) { const a = [...multi].filter(i => G.n[i]); if (a.length && !paused && !G.done) change(() => a.forEach(i => { G.n[i] = 0; })); return; }
  if (sel < 0 || paused || G.done || G.p[sel] || (!G.v[sel] && !(notesOn() && G.n[sel]))) return; change(() => { if (G.v[sel]) { G.v[sel] = 0; (G.sm = G.sm || {})[sel] = 1; const n = Date.now(); tk.rub = tk.rub.filter(x => n - x < 30000).concat(n); } else G.n[sel] = 0; }); if (tk.rub.length > 2) { tk.rub = []; talk('erase'); } if (G.kind === 'race') raceProgress();
}
let msg = '', tipMsg, badMsg; /* 目前這句是「多選」的說明或「填錯了」時記在這裡，換句或換表情時用來比對 */ const say = m => { if (timed(G)) { toast(m); return; } msg = m; H = null; drawGame(); };
function check() { if (G.done || paused) return; const w = wrongs(); if (!w.length) { say($t`目前填的都正確。`); return; } G.err += st.opt.err ? 0 : w.length; H = { wrong: w }; drawGame(); }
const wrongs = () => [...Array(81).keys()].filter(i => G.v[i] && G.v[i] !== G.sol[i]);
function gameCands() { const c = S.candidates(G.v); if (G.auto) for (let i = 0; i < 81; i++) if (!G.v[i] && G.n[i] & S.bit(G.sol[i])) c[i] &= G.n[i]; if (G.el) G.el.forEach((m, i) => c[i] &= ~m); return c; }
function hint() {
  if (paused || G.done) return;
  if (H && H.step) { if (H.stage < 2) H.stage = 2; drawGame(); return; }
  const w = wrongs(); G.hints++;
  if (w.length) { H = { wrong: w }; drawGame(); return; }
  let c = gameCands(), s = S.next(G.v, c); if (!s) { c = S.candidates(G.v); s = S.next(G.v, c); }
  if (!s) { const i = G.v.findIndex(x => !x); s = { t: 'ns', cells: [i], digits: [G.sol[i]], units: S.CELL_UNITS[i], place: [i, G.sol[i]], elim: [] }; }
  les(s.t).hint++; H = { step: s, stage: 1, c, e: S.explain(s, G.v, c), pre: mute() ? '' : pick(TK.HINT[who()]) }; save(true); drawGame();
}
function doHint() {
  const { step: s, c } = H;
  msg = ''; change(() => { if (s.place) { const [i, d] = s.place; G.v[i] = d; G.n[i] = 0; S.PEERS[i].forEach(j => G.n[j] &= ~S.bit(d)); multi.clear(); sel = i; } else if (!notesOn()) { G.el = G.el || Array(81).fill(0); s.elim.forEach(([i, d]) => G.el[i] |= S.bit(d)); msg = $t`刪掉的數字我記下來了。再按「提示」看下一步。`; } else { G.n = c.slice(); s.elim.forEach(([i, d]) => G.n[i] &= ~S.bit(d)); G.auto = true; } });
  if (G.v.every((x, k) => x === G.sol[k])) finish();
}
function togglePause() {
  if (G.done) return; paused = !paused; last = Date.now(); showMenu(false); $('#bps').textContent = paused ? $t`繼續##hud` : $t`暫停`;
  $('#ps').innerHTML = paused ? `<div class="pause">${A.bust(who(), 'sleep')}<p>${$t`休息一下，時間停住了。`}</p><button class="btn" data-a="pause">${$t`繼續`}</button></div>` : '';
  $('#bd').style.visibility = paused ? 'hidden' : ''; $('#fight').classList.toggle('rest', paused); persist(); music();
}
function drawGame() {
  if (!G || route() !== 'game' || !gb) return;
  multi.forEach(i => { if (G.v[i]) multi.delete(i); }); if (multi.size && !multi.has(sel)) sel = [...multi].pop(); // 復原可能讓選到的格子又有了答案
  const mu = isMany(), ns = mu ? [...multi] : sel >= 0 && !G.v[sel] ? [sel] : [];
  const s = H && H.step, showC = s && H.stage > 1 && !s.place, P = s ? stepPaint(s, H.stage, G.v, H.c) : null, W = new Set(H && H.wrong || []), tm = timed(G), dv = sel >= 0 && !tm ? G.v[sel] : 0, st8 = strict(), nOn = notesOn();
  const box = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(boxDone), fu = i => box[S.BOX(i)] ? ' fu' : '';
  const clash = i => G.v[i] && !G.p[i] && S.PEERS[i].some(j => G.v[j] === G.v[i]);
  gb.draw({
    v: G.v, p: G.p, n: showC ? H.c : nOn ? G.n : null, focus: sel < 0 ? 0 : sel,
    cls: i => { const e = W.has(i) || (G.v[i] && !tm && (st8 ? G.v[i] !== G.sol[i] : clash(i))) ? ' er' : ''; const m = mu && multi.has(i) ? ' mu' : ''; if (P) return P.cls(i) + e + m; if (mu) return (m ? 'sl' : '') + (!G.v[i] && G.sm?.[i] ? ' smg' : '') + fu(i) + e + m; return (i === sel ? 'sl' : dv && G.v[i] === dv ? 'sm' : sel >= 0 && S.SEES[sel][i] ? 'pe' : '') + (!G.v[i] && G.sm?.[i] ? ' smg' : '') + fu(i) + e; },
    nc: P ? P.nc : (i, d) => dv === d ? 'h' : ''
  });
  const left = d => 9 - G.v.filter((x, i) => x === d && (!st8 || x === G.sol[i])).length;
  if (!tm) $$('.pad .key', main).forEach(b => { const n = left(+b.dataset.d); b.classList.toggle('out', n <= 0); b.lastChild.textContent = n > 0 ? $t`剩${n}` : $t`完成`; });
  $('#npad').hidden = !nOn; $$('#npad [data-d]').forEach(b => { const k = ns.filter(i => G.n[i] & S.bit(+b.dataset.d)).length; b.setAttribute('aria-pressed', !k ? 'false' : k === ns.length ? 'true' : 'mixed'); });
  $('#bmany').setAttribute('aria-pressed', many); gb.el.classList.toggle('many', many); const ba = $('#bauto'); if (ba) ba.hidden = !nOn; $('#fight').classList.toggle('nonote', !nOn);
  const bs = $('#bsub'), fl = tm && full(G); if (bs) { bs.disabled = !fl || G.rej === G.v.join(); bs.classList.toggle('hot', !bs.disabled); }
  $('#bundo').disabled = !G.hist.length; $('#bredo').disabled = !G.fut.length;
  $('#er').textContent = tm ? (bs.disabled ? (G.err ? $t`退回 ${G.err} 次` : '') : $t`填滿了，可以交卷`) : G.err ? $t`錯 ${G.err} 次` : '';
  const lf = G.v.filter(x => !x).length; $('#lf').textContent = $t`還剩 ${lf} 格`; $('#lb').style.setProperty('--w', (G.done ? 0 : Math.max(2, lf / G.p.filter(x => !x).length * 100)) + '%');
  const bh = $('#bhint'); if (bh) bh.textContent = !s ? $t`提示` : H.stage < 2 ? $t`原因` : s.place ? $t`填入` : $t`刪掉`;
  $$('#stg .gold').forEach((e, b) => { e.classList.toggle('lit', box[b] && (e.classList.contains('lit') || !!gold && !gold[b])); e.classList.toggle('on', box[b]); }); gold = box;
  drawSay(); music();
}
/* 對話框：提示和訊息優先，其次是三隻的閒聊，都沒有時說目前的戰況 */
function drawSay() {
  if (!G || !gb || route() !== 'game') return;
  const [face, txt, btn = ''] = bubble(), b = $('#bub'), h = face + `<div class="tx">${txt}</div>`; $('#fight').classList.toggle('calm', !txt); $('#fight').classList.toggle('sys', mute()); $('#fight').classList.toggle('hint', !!H?.step); $('#fight').classList.toggle('wr', !!H?.wrong);
  if (b.dataset.k !== h) { b.dataset.k = h; b.innerHTML = h; b.classList.toggle('pet', !H && !msg && !!tk.line && TK.WHO[tk.line[0]] !== who()); } if ($('#acts').innerHTML !== btn) $('#acts').innerHTML = btn; $('#acts').hidden = !btn;
}
function bubble() {
  const me = dogHead(), x = `<button class="btn alt" data-a="hx">${$t`我自己來`}</button>`;
  if (H && H.wrong) return [me, `<p>${$t`${H.wrong.length === 1 ? $t`標紅的這格` : $t`標紅的 ${H.wrong.length} 格`}填錯了，先改掉再往下解。`}</p>`, `<button class="btn alt" data-a="hx">${$t`知道了`}</button>`];
  if (H) { const { step: s, e, stage } = H, T = S.TECH[s.t]; return stage < 2 ? [me, `<h3>${$t`${H.pre}用「${T.name}」`}</h3><p>${e.area}</p>`, `<button class="btn" data-a="more">${$t`再說清楚一點`}</button>${x}`] : [me, `<h3>${T.name}</h3><p>${e.why}${$t.sp}${e.act}</p>`, `<button class="btn" data-a="do">${s.place ? $t`幫我填` : $t`幫我刪`}</button>${x}<button class="btn alt" data-a="hl" data-t="${s.t}">${$t`練這個技巧`}</button>`]; }
  if (msg) return [me, `<p>${msg}</p>`];
  if (tk.line) return [A.head(TK.WHO[tk.line[0]]), `<p>${tk.line[1]}</p>`];
  if (mute() && !(timed(G) && G.rej === G.v.join())) return ['', '']; // 捏的人不講話，沒有訊息時整個對話框收起來
  return [me, `<p>${fightLine()}</p>`];
}
function fightLine() {
  if (timed(G) && full(G)) return G.rej === G.v.join() ? $t`有錯，改好再交一次。` : $t`按「交卷」給它最後一擊！`;
  const [n, b] = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(b => [S.UNITS[18 + b].filter(i => !G.v[i]).length, b]).filter(x => x[0]).sort((x, y) => x[0] - y[0])[0] || [9];
  return n < 3 ? $t`${S.uname(18 + b)}只剩 ${n} 格，填滿就能擊破！` : $t`從快填滿的宮下手吧！`;
}
function tick() {
  if (route() !== 'game' || !G) return; const now = Date.now();
  if (!G.done) { if (timed(G)) G.t = now - G.t0; else if (!paused && !document.hidden) G.t += Math.min(now - last, 2000); }
  last = now; const e = $('#tm'); if (e) { const s = clock(G.t + (timed(G) ? G.err * PEN : 0)); if (e.textContent !== s) e.textContent = s; }
}
setInterval(tick, 250); setInterval(() => { if (G && route() === 'game' && !G.done && !paused) persist(); }, 5000);
const usedTech = p => Object.keys(S.grade(p).used).sort((a, b) => S.ORDER.indexOf(a) - S.ORDER.indexOf(b));
function finish() {
  tick(); G.done = true; H = null; msg = ''; const t = G.t + (timed(G) ? G.err * PEN : 0);
  const prev = Object.values(st.games).filter(g => g.lv === G.lv).map(g => g.t), used = usedTech(G.p);
  st.games[G.id] = { k: G.kind, lv: G.lv, t, e: G.err, h: G.hints, ts: Date.now() };
  if (G.kind === 'daily' && !st.daily[G.date]) st.daily[G.date] = { t, e: G.err, h: G.hints, lv: G.lv };
  if (G.kind !== 'race') delete st.cur[G.kind];
  strike('leap over', $t`打倒！`); if (musicOk()) M.win();
  if (G.kind === 'chal') { addRes(G.code, { n: st.name || $t`我`, t, e: G.err, a: who(), g: gearOf(who()), v: 2, me: 1 }); save(true); drawGame(); fallen(() => { const c = G.code; rightDlg(t, G.err, false); G = null; race.code = c; go('race'); }); return; }
  save(true); drawGame();
  if (G.kind === 'race') { raceDone(t); return; }
  const avg = prev.length ? prev.reduce((a, b) => a + b, 0) / prev.length : 0, dif = avg - t, n = streak(), lv = G.lv, day = G.kind === 'daily';
  fallen(() => openDlg(`${dogSit('happy')}<h2>${$t`解完了，用了 ${clock(t)}`}</h2><p>${$t`${G.err ? $t`填錯 ${G.err} 次` : $t`一次都沒填錯`}，${G.hints ? $t`看了 ${G.hints} 次提示` : $t`沒有用提示`}。${avg ? (Math.abs(dif) < 1000 ? $t`和你平常的${LV[lv]}題一樣快。` : $t`比你平常的${LV[lv]}題${dif > 0 ? $t`快` : $t`慢`} ${clock(Math.abs(dif))}。`) : ''}${day ? $t`連續 ${n} 天了。` : ''}`}</p>${KEYOF[who()] ? `<p class="quote">${$t`「${TK.HOME.done[KEYOF[who()]]}」`}</p>` : ''}<p class="mute">${$t`這題用到：${used.map(u => S.TECH[u].name).join($t`、`)}`}</p><div class="row"><button class="btn" data-a="more">${$t`再解一題${LV[lv]}`}</button><button class="btn alt" data-a="home">${$t`回首頁`}</button></div>`, { more: () => openGame(newGame('free', lv, 'free:' + Math.random())), home: () => go('home') }));
}
/* 先看完石像倒下，再說成績。這段時間離開畫面或開了新的一局，就不跳出來打斷 */
function fallen(f) { const g = G; setTimeout(() => { if (G !== g) return; if (route() === 'game') f(); else if (g.kind === 'chal') G = null; }, reduced ? 0 : 1700); }
function quitGame() {
  const rc = G.kind === 'race';
  openDlg(`<h2>${$t`要退出這一局嗎？`}</h2><p>${rc && race.bot ? $t`退出後會直接公布答案，這一局算沒完成。` : rc ? $t`其他人會看到你退出了。你還會留在房間裡，等這一局結束就能看答案。` : $t`退出後會公布答案，這個挑戰就不能再計成績。`}</p><div class="row"><button class="btn" data-a="y">${rc ? $t`退出` : $t`退出並看答案`}</button><button class="btn alt" data-a="n">${$t`繼續解`}</button></div>`, { y: () => { if (rc) race.rm?.presence({ s: 'quit' }); else { (st.gave = st.gave || {})[G.code] = 1; delete st.cur.chal; save(); race.code = G.code; } G = null; go('race'); }, n: () => { } });
}

/* ---------- 課程 ---------- */
const LES = {
  fh: { idea: $t`一列、一行或一宮只剩一個空格時，缺的那個數字就是答案。`, how: [$t`先看哪一列、哪一行、哪一宮最滿。`, $t`從 1 數到 9，看缺誰。`, $t`填完以後，旁邊常常又會多出一個最後一格。`] },
  hb: { idea: $t`用宮外面的同一個數字，把宮裡的空格一個個擋掉，最後只剩一格能放。`, how: [$t`挑一個在盤面上已經出現很多次的數字。`, $t`找還沒有這個數字的宮，把它擋到的列和行劃掉。`, $t`宮裡只剩一個空格沒被擋到，就填進去。`] },
  hl: { idea: $t`和宮摒除一樣的想法，改成看一整列或一整行。`, how: [$t`宮摒除都找不到時，再換這一招。`, $t`先挑空格比較少的列或行。`, $t`一格一格問：這格所在的另一條線和宮，有沒有這個數字？`] },
  ns: { idea: $t`一格的同列、同行、同宮合起來已經出現八個數字，就只剩一個能填。`, how: [$t`找列、行、宮都很滿的交叉格。`, $t`從 1 數到 9，把看得到的數字劃掉。`, $t`只剩一個沒劃掉，就是答案。`] },
  pt: { idea: $t`一個數字在宮裡只能待在同一條線上，那條線的其他地方就不會有它。`, how: [$t`從這一課開始，要先把候選數寫成筆記。`, $t`看宮裡的某個數字，是不是剛好排在同一列或同一行。`, $t`反過來也成立：一條線上的數字全擠在同一宮，那一宮的其他格子就沒有它。`] },
  np: { idea: $t`同一區有兩格都只剩一樣的兩個數字，這兩個數字就被它們包走了。`, how: [$t`找只剩兩個候選數的格子。`, $t`在同列、同行或同宮裡找另一格，候選數要完全一樣。`, $t`把這兩個數字從同一區的其他格子刪掉。`] },
  hp: { idea: $t`兩個數字在同一區都只能放在同樣的兩格，這兩格就放不進別的數字。`, how: [$t`這次不看格子，改看數字：每個數字還有幾個位置？`, $t`找到兩個數字，位置剛好是同樣的兩格。`, $t`這兩格只留下這兩個數字，其他候選數刪掉。`] },
  nt: { idea: $t`同一區有三格，候選數合起來只有三個數字，這三個數字就被它們包走了。`, how: [$t`找候選數只有兩、三個的格子。`, $t`不用每格都有三個數字，像 12、23、13 也算。`, $t`把這三個數字從同一區的其他格子刪掉。`] },
  xw: { idea: $t`兩條平行線上，同一個數字都只剩兩個位置，而且互相對齊，就會形成長方形。`, how: [$t`一次只看一個數字。`, $t`找兩列（或兩行），這個數字都剛好只剩兩個位置。`, $t`位置對齊成長方形時，另外那兩條線的其他格子就可以刪掉它。`] },
  sk: { idea: $t`和 X-Wing 很像，但只有一端對齊。沒對齊的那兩格，至少有一格是答案。`, how: [$t`找兩條平行線，同一個數字都只剩兩個位置。`, $t`其中一端對齊，另一端沒有對齊。`, $t`同時看得到沒對齊那兩格的位置，就可以刪掉這個數字。`] },
  xy: { idea: $t`三個都只剩兩個候選數的格子串在一起，不管中心填什麼，兩翼都會有一格是同一個數字。`, how: [$t`先找中心：只有兩個候選數，例如 A 和 B。`, $t`再找看得到中心的兩翼：一格是 A 和 C，一格是 B 和 C。`, $t`同時看得到兩翼的格子，就可以刪掉 C。`] },
  sf: { idea: $t`X-Wing 的三條線版本：三條線上的同一個數字，全部落在同樣的三條線裡。`, how: [$t`一次只看一個數字。`, $t`找三列（或三行），這個數字都只剩兩、三個位置。`, $t`這些位置合起來只佔三行（或三列）時，那三條線的其他格子就可以刪掉它。`] }
};
const LG = { 1: $t`剛開始`, 2: $t`基本功`, 3: $t`開始寫筆記`, 4: $t`找出組合`, 5: $t`高階技巧` };
let pin = ''; // 地圖上選的那一課
function vLearn() {
  const t = location.hash.split('-')[1]; if (t && LES[t]) { pin = t; vLesson(t); return; }
  const nl = nextLesson(), at = window.SCENE.NODE[PHONE.matches ? 1 : 0], xy = x => { const [a, b] = at[S.ORDER.indexOf(x)]; return `--x:${a};--y:${b}`; }; if (!pin) pin = nl || weakest() || S.ORDER[0];
  main.innerHTML = scene('world', `<div class="title pn"><h1>${$t`十二種技巧，從簡單到難`}</h1><p>${$t`每課先看示範，再練六題。想跳著學也可以。`}</p></div>
  ${S.ORDER.map((x, i) => `<button class="nd ${les(x).paw ? 'dn' : ''} ${x === nl ? 'nx' : ''}" data-a="nd" data-t="${x}" style="${xy(x)}"><b>${i + 1}</b><span>${S.TECH[x].name}</span></button>`).join('')}<div class="me" id="me">${dogSit('ok')}</div><section class="info pn" id="info" aria-live="polite"></section>`);
  const show = () => {
    const T = S.TECH[pin], done = les(pin).paw, [k, x] = turn(TK.LEVEL[T.lv]), me = $('#me'), pw = paws(done); $$('.nd', main).forEach(b => b.setAttribute('aria-pressed', b.dataset.t === pin));
    me.style.cssText = xy(pin); me.classList.toggle('rv', at[S.ORDER.indexOf(pin)][0] > (PHONE.matches ? 300 : 800));
    $('#info').innerHTML = `<div class="hd"><span>${$t`第 ${S.ORDER.indexOf(pin) + 1} 課，${LG[T.lv]}`}</span>${pw}</div><h2 class="${T.name.length > ($t.lang === 'en' ? 12 : 6) ? 'long' : ''}">${T.name}<small>${pw}</small></h2><p class="idea">${LES[pin].idea}</p><hr class="hr"><h3>${$t`怎麼找`}</h3><ol class="num">${LES[pin].how.map(h => `<li><span>${h}</span></li>`).join('')}</ol><p class="lq">${A.head(TK.WHO[k])}<span>${x}</span></p><button class="btn" data-a="open">${done ? $t`再上一次` : $t`開始上課`}</button>`;
  };
  on({ nd: b => { pin = b.dataset.t; show(); }, open: () => go('learn-' + pin) }); show();
  if (PHONE.matches) setTimeout(() => $('.nd[aria-pressed=true]')?.scrollIntoView({ block: 'center' })); // 地圖比手機螢幕長，先捲到要上的那一課
}
let Q = null;
/* 課程：先看示範，再看「為什麼可以這樣做」（why.js）。後八課的示範會在盤面上一步步做假設 */
function vLesson(t) {
  let P = position(t), s = P.steps[0], stage = 0, board, wi = 0;
  const T = S.TECH[t], W = window.WHY?.CARD[t];
  const nth = $t`第 ${S.ORDER.indexOf(t) + 1} 課，${T.name}`;
  const whyCard = () => W ? `<div class="card why"><div class="hd"><h2 class="h">${$t`為什麼可以這樣${isPlace(t) ? $t`填` : $t`刪`}？`}</h2><button class="btn alt" data-a="wp" aria-label="${$t`上一步`}" ${wi ? '' : 'disabled'}>‹</button><span class="mute">${wi + 1} / ${W.steps.length}</span><button class="btn alt" data-a="wn" aria-label="${$t`下一步`}" ${wi < W.steps.length - 1 ? '' : 'disabled'}>›</button></div><div class="whyb">${WHY.mini(W.steps[wi].b)}<p>${W.steps[wi].t}</p></div>${wi === W.steps.length - 1 ? `<h3>${$t`容易搞錯的地方`}</h3><ul class="dot">${W.myth.map(x => `<li><span>${x}</span></li>`).join('')}</ul>` : ''}</div>` : '';
  const frame = () => {
    main.innerHTML = `<div class="study"><div class="lf"><div class="tt"><button class="btn alt" data-a="map" aria-label="${$t`回課程地圖`}" title="${$t`回課程地圖`}">${ic('back')}</button><h1 class="tag">${nth}${$t.lang !== 'en' ? ` <small>${T.en}</small>` : ''}</h1></div><div id="bd"></div></div>
    <div class="rt"><div class="card">${$t.lang === 'en' ? `<p class="mute">${T.en}</p>` : ''}<p class="idea">${LES[t].idea}</p><hr class="hr"><ol class="num">${LES[t].how.map(h => `<li><span>${h}</span></li>`).join('')}</ol></div><div id="why">${whyCard()}</div><div class="duo"><button class="btn yel" data-a="drill">${$t`開始練習`}</button><button class="btn alt" data-a="again">${$t`換一個例子`}</button></div></div><div class="tell pn" id="bub"></div></div>`;
    board = new Board($('#bd'), null, T.name + $t`示範`); draw();
  };
  const tell = (txt, btn, k, n) => $('#bub').innerHTML = `${dogHead()}<div class="tx"><p>${txt}</p></div><span class="mute">${k + 1} / ${n}</span>${btn ? `<button class="btn" data-a="st">${btn}</button>` : ''}`;
  const draw = () => {
    const ws = isPlace(t) ? null : window.WHY?.walk(s, P), e = S.explain(s, P.g, P.c), v = P.g.slice(), n = isPlace(t) ? null : P.c.slice();
    if (ws) { // 看示範 → 每個假設一步 → 刪掉
      const last = ws.length + 1, k = Math.min(stage, last), w = k >= 1 && k <= ws.length ? ws[k - 1] : null;
      if (k === last) s.elim.forEach(([i, d]) => n[i] &= ~S.bit(d));
      const pa = w ? w.p : stepPaint(s, k ? 2 : 0, P.g, P.c);
      board.draw({ v: w ? v.map((x, i) => x || pa.v(i)) : v, p: P.g, n, cls: pa.cls, nc: k === last ? (i, d) => pa.nc(i, d) === 'h' ? 'h' : '' : pa.nc });
      const txt = k === 0 ? $t`這個盤面上就有一個。想先自己找找看嗎？` : w ? w.t : e.act + $t.sp + $t`盤面又往前推進了一步。`;
      const btn = k === 0 ? $t`看示範` : k < ws.length ? $t`下一步` : k === ws.length ? $t`刪掉` : '';
      tell(txt, btn, k, last + 1);
      return;
    }
    const pa = stepPaint(s, Math.min(stage, 2), P.g, P.c);
    if (stage === 3) { if (s.place) v[s.place[0]] = s.place[1]; else s.elim.forEach(([i, d]) => n[i] &= ~S.bit(d)); }
    board.draw({ v, p: P.g, n, cls: pa.cls, nc: stage === 3 ? (i, d) => pa.nc(i, d) === 'h' ? 'h' : '' : pa.nc });
    tell([$t`這個盤面上就有一個。想先自己找找看嗎？`, e.area, e.why, e.act + $t.sp + (s.place ? $t`完成。` : $t`盤面又往前推進了一步。`)][stage], [$t`看示範`, $t`為什麼？`, $t`然後呢？`][stage], stage, 4);
  };
  on({ st: () => { stage++; draw(); }, again: () => { P = position(t); s = P.steps[0]; stage = 0; draw(); }, drill: () => drill(t), map: () => go('learn'), wp: () => { wi--; $('#why').innerHTML = whyCard(); }, wn: () => { wi++; $('#why').innerHTML = whyCard(); } });
  frame();
}
const ckey = a => a.slice().sort((x, y) => x - y).join();
function drill(t) {
  const N = 6, res = []; let k = 0, board; const T = S.TECH[t], place = isPlace(t), byNum = t === 'fh' || t === 'ns', fishy = ['xw', 'sk', 'sf', 'pt'].includes(t);
  const ask = () => {
    const P = position(t), s = pick(P.steps);
    Q = { P, s, guided: k < 3, phase: 0, picks: new Set(), miss: false, done: false, sel: byNum && k < 3 ? s.cells[0] : -1, note: '' }; draw();
  };
  const prompt = () => {
    const { s, guided } = Q, d = s.digits[0];
    if (Q.phase === 1) return t === 'np' || t === 'nt' ? $t`找對了。哪些格子的 ${S.list(Q.hit.digits)} 可以刪掉？點出所有受影響的格子。` : $t`找對了。哪些格子的 ${Q.hit.digits[0]} 可以刪掉？點出所有受影響的格子。`;
    switch (t) {
      case 'fh': return guided ? $t`${S.uname(s.units[0])}只剩這一格，缺的是哪個數字？` : $t`盤面上有一列、一行或一宮只剩一個空格。找到它，填上數字。`;
      case 'ns': return guided ? $t`橘色這一格只剩一個數字能填，是哪一個？` : $t`盤面上有一格只剩一個數字能填。找到它，填上數字。`;
      case 'hb': case 'hl': return guided ? $t`${d} 在${S.uname(s.units[0])}只能放在哪一格？` : $t`${d} 在某${t === 'hb' ? $t`個宮` : $t`一列或某一行`}裡只剩一個位置。點出那一格。`;
      case 'pt': return guided ? $t`${S.uname(s.units[0])}裡，哪幾格的 ${d} 剛好排在同一區？` : $t`找出 ${d} 的區塊：同一宮裡，${d} 只排在同一條線上的那幾格（或反過來）。`;
      case 'np': return guided ? $t`在${S.uname(s.units[0])}找出數對的兩格。` : $t`找出盤面上的一組數對。`;
      case 'hp': return guided ? $t`在${S.uname(s.units[0])}找出 ${S.list(s.digits)} 的隱性數對。` : $t`找出 ${S.list(s.digits)} 形成隱性數對的那兩格。`;
      case 'nt': return guided ? $t`在${S.uname(s.units[0])}找出三數組的三格。` : $t`找出盤面上的一組三數組。`;
      case 'xw': case 'sk': return guided ? $t`在${S.list(s.units.map(S.uname))}，點出 ${d} 的${t === 'xw' ? 'X-Wing' : $t`摩天樓`}四格。` : $t`點出 ${d} 的${t === 'xw' ? ' X-Wing' : $t`摩天樓`}四格。`;
      case 'sf': return guided ? $t`在${S.list(s.units.map(S.uname))}，點出 ${d} 的所有位置。` : $t`找出 ${d} 的劍魚，點出三條線上的所有位置。`;
      case 'xy': return guided ? $t`中心是橘色這一格。把中心和兩翼都點出來，共三格。` : $t`找出刪除 ${d} 的 XY-Wing，點出中心和兩翼，共三格。`;
    }
  };
  const frame = () => {
    main.innerHTML = `<div class="study"><div class="lf"><div class="tt"><button class="btn alt" data-a="map" aria-label="${$t`回到示範`}" title="${$t`回到示範`}">${ic('back')}</button><h1 class="tag">${T.name}${$t.sp}${$t`練習`}</h1><span class="dots" id="dots"></span></div><div id="bd"></div></div><div class="rt"><div class="tell pn" id="bub"></div>${byNum ? padHTML('pad3') : ''}<div class="duo" id="acts"></div></div></div>`;
    board = new Board($('#bd'), tap, T.name + $t`練習`);
  };
  const draw = () => {
    const { P, s, guided, picks, done, phase } = Q, d = s.digits[0], show = done || Q.peek, hs = Q.hit || s, pa = show ? stepPaint(hs, 2, P.g, P.c) : null, U = new Set(guided ? s.units.flatMap(u => S.UNITS[u]) : []), v = P.g.slice();
    if (done && s.place) v[hs.place[0]] = hs.place[1];
    board.draw({
      v, p: P.g, n: place ? null : P.c, cls: i => pa ? pa.cls(i) : picks.has(i) ? 'pk' : phase && Q.hit.cells.includes(i) ? 'hp' : i === Q.sel || (t === 'xy' && guided && !phase && i === s.cells[0]) ? 'sl' : (t === 'hb' || t === 'hl') && P.g[i] === d ? 'sm' : t !== 'ns' && U.has(i) ? 'hu' : '',
      nc: pa ? pa.nc : (i, x) => fishy && x === d ? 'h' : phase && Q.hit.digits.includes(x) ? 'h' : ''
    });
    const e = S.explain(hs, P.g, P.c);
    $('#dots').innerHTML = [...Array(N).keys()].map(i => `<i class="${res[i] === undefined ? '' : res[i] ? 'ok' : 'no'}"></i>`).join('');
    $('#bub').innerHTML = `${dogHead()}<div class="tx"><p>${done ? (Q.miss ? '' : $t`答對了！` + $t.sp) + e.why + (place ? '' : $t.sp + e.act) : Q.peek ? e.why + $t.sp + e.act : prompt()}</p>${Q.note && !done ? `<p class="bad">${Q.note}</p>` : ''}</div>`;
    $('#acts').innerHTML = done || Q.peek ? `<button class="btn" data-a="next">${k + 1 < N ? $t`下一題` : $t`看結果`}</button>` : `${place ? '' : `<button class="btn" data-a="ok" ${picks.size ? '' : 'disabled'}>${$t`確認（已點 ${picks.size} 格）`}</button>`}<button class="btn alt" data-a="peek">${$t`看講解`}</button>`;
  };
  const right = s => { Q.hit = s; Q.done = true; Q.note = ''; res[k] = !Q.miss; draw(); };
  const wrong = m => { Q.miss = true; Q.note = m; draw(); };
  const tap = i => {
    if (Q.done || Q.peek) return;
    if (byNum) { if (!Q.guided && !Q.P.g[i]) { Q.sel = i; Q.note = ''; draw(); } return; }
    if (Q.P.g[i]) return;
    if (place) { const d = Q.s.digits[0], s = Q.P.steps.find(x => x.place[0] === i && x.place[1] === d); if (s) right(s); else wrong(Q.P.sol[i] === d ? $t`位置對，但現在還不能只用${T.name}確定。再找一格。` : $t`這一格不行。看看同列、同行、同宮有沒有 ${d}，或還有沒有別的空格也能放。`); return; }
    Q.picks.has(i) ? Q.picks.delete(i) : Q.picks.add(i); Q.note = ''; draw();
  };
  const num = d => { if (Q.done || Q.peek || !byNum) return; if (Q.sel < 0) { Q.note = $t`先點一個空格。`; draw(); return; } const s = Q.P.steps.find(x => x.place[0] === Q.sel && x.place[1] === d); if (s) right(s); else wrong(Q.P.steps.some(x => x.place[0] === Q.sel) ? $t`不是 ${d}，再數一次。` : $t`這一格還沒辦法確定，換一格看看。`); };
  const ok = () => {
    const key = ckey([...Q.picks]);
    if (!Q.phase) {
      const same = Q.P.steps.filter(x => ckey(x.cells) === key && (!fishy && t !== 'xy' && t !== 'hp' || ckey(x.digits) === ckey(Q.s.digits)));
      if (!same.length) { const want = Q.s.cells.length, n = Q.picks.size; wrong(n < want && [...Q.picks].every(i => Q.s.cells.includes(i)) ? $t`方向對了，還差 ${want - n} 格。` : $t`這幾格還不成立，再看一次候選數。`); return; }
      const el = new Map(same.flatMap(x => x.elim).map(e => [e.join(), e])); Q.hit = { ...same[0], elim: [...el.values()], units: [...new Set(same.flatMap(x => x.units))], covers: [...new Set(same.flatMap(x => x.covers || []))] };
      if (t === 'hp') { right(Q.hit); return; } Q.phase = 1; Q.picks = new Set(); Q.note = ''; draw(); return;
    }
    const want = [...new Set(Q.hit.elim.map(e => e[0]))], extra = [...Q.picks].filter(i => !want.includes(i)).length, lack = want.filter(i => !Q.picks.has(i)).length;
    if (!extra && !lack) right(Q.hit); else wrong(extra ? $t`有 ${extra} 格不受影響，再檢查一次。` : $t`還有 ${lack} 格也可以刪。`);
  };
  const nextQ = () => { const l = les(t); if (res[k]) l.ok++; else { l.miss++; res[k] = false; } save(true); k++; if (k < N) { ask(); return; } const bad = res.filter(x => !x).length, p = bad === 0 ? 3 : bad <= 2 ? 2 : 1; l.paw = Math.max(l.paw, p); save(true); const nt = S.ORDER[S.ORDER.indexOf(t) + 1]; openDlg(`${dogSit(p > 1 ? 'happy' : 'ok')}<h2>${$t`六題答對 ${N - bad} 題`}</h2>${paws(p)}<p>${p === 3 ? $t`全部一次就對，這招已經是你的了。` : p === 2 ? $t`差不多抓到訣竅了，再練一輪就能拿滿腳印。` : $t`先回去看一次示範，慢慢來。`}</p><div class="row">${p > 1 && nt ? `<button class="btn" data-a="n">${$t`下一課：${S.TECH[nt].name}`}</button>` : `<button class="btn" data-a="b">${$t`再看示範`}</button>`}<button class="btn alt" data-a="r">${$t`再練六題`}</button><button class="btn alt" data-a="m">${$t`課程列表`}</button></div>`, { n: () => go('learn-' + nt), b: () => go('learn-' + t), r: () => drill(t), m: () => go('learn') }); };
  frame(); on({ d: b => num(+b.dataset.d), map: () => go('learn-' + t), ok, peek: () => { Q.miss = true; Q.peek = true; res[k] = false; draw(); }, next: nextQ }); keyNum = num; ask();
}
let keyNum = null;

/* ---------- 60 秒快眼 ---------- */
let spT = 0;
function vSprint() {
  const log = st.sprint.log.slice(-8), mx = Math.max(1, ...log.map(x => x.n));
  main.innerHTML = `<div class="wrap page"><div class="head"><button class="btn alt" data-a="back" aria-label="${$t`回到解題`}" title="${$t`回到解題`}">${ic('back')}</button><h1>${$t`60 秒快眼`}</h1></div><div class="two"><div class="card stack"><p class="big">${$t`亮起來的區域裡，指定的數字只剩一個位置。找到就點下去，馬上換下一題。點錯扣 2 秒。`}</p><div class="row"><button class="btn" data-a="go">${$t`開始 60 秒`}</button></div></div><div class="card stack"><h2 class="h">${st.sprint.best ? $t`最佳 ${st.sprint.best} 題` : $t`還沒有紀錄`}</h2>${log.length ? `<div class="bars">${log.slice().reverse().map(x => { const d = new Date(x.ts); return `<div class="bar" style="--w:${Math.round(x.n / mx * 100)}%"><span>${d.getMonth() + 1}/${d.getDate()}</span><i></i><span>${$t`${+x.n} 題`}</span></div>`; }).join('')}</div>` : `<p>${$t`玩完一次，這裡會記下你每次找對幾題。`}</p>`}</div></div></div>`;
  on({ go: runSprint, back: () => go('play') });
}
function runSprint() {
  sprinting = true; let end = Date.now() + 60000, n = 0, bad = 0, q, flash = -1, over = false;
  main.innerHTML = `<div class="study"><div class="lf"><div class="tt"><h1 class="tag" id="sq"></h1></div><div id="bd"></div></div><div class="rt"><div class="duo"><span class="tag tm" id="tm" role="timer"></span><button class="btn alt" data-a="stop">${$t`結束`}</button></div><div class="tell pn" id="bub"></div></div></div>`;
  const b = new Board($('#bd'), i => {
    if (over || q.P.g[i]) return; if (i === q.s.place[0]) { n++; flash = -1; ask(); } else { bad++; end -= 2000; flash = i; draw(); }
  }, $t`快眼盤面`);
  const ask = () => { const P = position(Math.random() < .7 ? 'hb' : 'hl'), s = pick(P.steps); q = { P, s, U: new Set(S.UNITS[s.units[0]]) }; draw(); };
  const draw = () => { $('#sq').textContent = $t`${q.s.digits[0]} 在${S.uname(q.s.units[0])}的哪裡？`; b.draw({ v: q.P.g, p: q.P.g, cls: i => i === flash ? 'hb' : q.U.has(i) ? 'sm' : '' }); $('#bub').innerHTML = `${dogHead()}<div class="tx"><p class="big">${$t`${n} 題`}</p>${bad ? `<p class="mute">${$t`點錯 ${bad} 次`}</p>` : ''}</div>`; };
  const stop = () => { if (over) return; over = true; sprinting = false; clearInterval(spT); music(); const pb = n > st.sprint.best; st.sprint.best = Math.max(n, st.sprint.best); st.sprint.log.push({ ts: Date.now(), n, bad }); st.sprint.log = st.sprint.log.slice(-60); save(true); openDlg(`${dogSit(n ? 'happy' : 'ok')}<h2>${$t`找對 ${n} 題${pb ? $t`，新紀錄！` : ''}`}</h2><p>${bad ? $t`點錯 ${bad} 次。` : $t`沒有點錯。`}${pb ? '' : $t.sp + $t`你的最佳是 ${st.sprint.best} 題。`}</p><div class="row"><button class="btn" data-a="r">${$t`再一次`}</button><button class="btn alt" data-a="b">${$t`看紀錄`}</button></div>`, { r: runSprint, b: vSprint }); };
  clearInterval(spT); spT = setInterval(() => { const e = $('#tm'); if (!e || route() !== 'sprint') { clearInterval(spT); return; } const l = end - Date.now(); e.textContent = $t`${Math.max(0, Math.ceil(l / 1000))} 秒`; if (l <= 0) stop(); }, 100);
  on({ stop }); ask(); music();
}

/* ---------- 比賽 ---------- */
const race = { code: '', rm: null, round: 0, wait: false, joined: 0, state: 'off', last: {}, me: {}, lv: 2 };
const OPEN = !!window.NET, MAX = 4, ROOMKEEP = 2 * 3600e3; // ROOMKEEP：離開房間後多久內還提供「回到房間」 // OPEN：獨立網站版，不用登入就能連線
const linkOf = c => location.href.split('#')[0] + '#race-' + c;
let room, roomP = null;
/* 語音只在獨立網站版、和真人同房時開放（voice.js） */
const syncVoice = () => window.VOICE?.sync(OPEN && !race.bot ? voiceRoom(race.rm) : null); setInterval(syncVoice, 1000);
/* 這台裝置的固定編號（和「同裝置重複」修正共用的約定：localStorage 'bfs-device'，12 個 a-z2-7）。被房主請出時用它擋住同一台裝置 */
const DEVOK = /^[a-z2-7]{12}$/, deviceId = (() => { const mk = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), x => 'abcdefghijklmnopqrstuvwxyz234567'[x % 32]).join(''); try { let d = localStorage.getItem('bfs-device'); if (!DEVOK.test(d || '')) { d = mk(); localStorage.setItem('bfs-device', d); } return d; } catch (e) { return mk(); } })();
const banKey = p => p.d || p.id, banned = p => !!race.ban && (race.ban.has(p.id) || !!p.d && race.ban.has(p.d)), BANOK = /^[\w-]{1,40}$/;
/* 語音看到的房間：請出的人不在名單裡，他傳來的連線資訊也不收 */
let vroom = null; const voiceRoom = rm => { if (!rm) return null; if (vroom?.rm !== rm) { const out = p => race.banIds?.has(p); vroom = { rm, peers: () => rm.peers().filter(p => p.isMe || !out(p.peer)), presence: q => rm.presence(q), signal: rm.signal && ((to, d) => { if (!out(to)) rm.signal(to, d); }), onSignal: h => rm.onSignal?.((f, d) => { if (!out(f)) h(f, d); }) }; } return vroom; };
const getRoom = () => roomP || (roomP = (async () => { try { room = OPEN ? window.NET : window.claude?.use ? await claude.use('room') : null; } catch (e) { room = null; } return room; })());
function addRes(code, r) { const a = st.chal[code] || (st.chal[code] = []); const i = a.findIndex(x => r.me ? x.me : !x.me && x.n === r.n); if (i < 0) a.push(r); else if (!r.me) a[i] = r; const ks = Object.keys(st.chal); if (ks.length > 40) delete st.chal[ks[0]]; }
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
const unb = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
const resCode = (code, r) => { const b = b64(JSON.stringify([code, r.n, r.t, r.e, 0, r.v || 1, r.a || 0, ...(r.g ? [r.g] : [])])); return 'XH' + b + '.' + S.hash(b).toString(36); };
function readRes(txt) { const out = []; for (const m of String(txt).matchAll(/XH([\w-]+)\.([0-9a-z]+)/g)) try { if (S.hash(m[1]).toString(36) !== m[2]) continue; const [code, n, t, e, , v, a, g] = JSON.parse(unb(m[1])); if (cleanCode(code) && t > 0 && t < 864e5 && e >= 0) out.push({ code, r: { n: String(n).slice(0, 12), t: +t, e: Math.floor(+e), a: A.CH[a] || A.man(a) ? a : 0, g: A.CH[a] ? GE.clean(+a, g) : '', v: v === 2 ? 2 : 1 } }); } catch (x) { } return out; }
const back = p => p.e ? $t`（${p.v === 1 || p.v === undefined ? $t`填錯` : $t`退回`} ${+p.e} 次）` : ''; // 舊成績記的是填錯次數

/* ---------- 電腦對手：程式照邏輯一步步解題，難的步驟想比較久。介面和真人房間相同，所以賽道、結果、答案都共用 ---------- */
const BOTK = [$t`悠閒`, $t`普通`, $t`厲害`], BOTX = [1.35, 1, .72], BOTE = [.35, .2, .08], BOTT = [0, 5, 8, 13, 20, 28];
/* 這個難度平常要花多久：解過三題以上就參考你自己的中位數，不然用預設值 */
function usualTime(lv) {
  const d = BOTT[lv] * 60000, a = Object.values(st.games).filter(g => g.lv === lv).map(g => g.t).sort((x, y) => x - y);
  return a.length < 3 ? d : Math.min(d * 2, Math.max(d * .35, a[a.length >> 1]));
}
function botPlan(lv, seed, k) {
  const z = makePuzzle(lv, seed), g = z.p.slice(), c = S.candidates(g), W = { fh: 1, hb: 1.3, hl: 1.8, ns: 2.2 }, at = []; let sum = 0;
  for (;;) { const s = S.next(g, c); if (!s) break; sum += (W[s.t] || 4 + S.TECH[s.t].lv) * (.5 + Math.random() * 1.1); if (s.place) at.push(sum); S.apply(g, c, s); }
  const T = usualTime(lv) * BOTX[k] * (.88 + Math.random() * .24), miss = Math.random() < BOTE[k];
  // 一半照邏輯難度、一半平均前進：會卡一下，但不會停著不動
  return { at: at.map((x, i) => (x / sum + (i + 1) / at.length) / 2 * T), end: T + (miss ? 15000 + Math.random() * 25000 : 1500), e: miss ? 1 : 0 };
}
function botRoom(n, k) {
  const me = {}, hs = []; let tm = 0, t0 = 0;
  const bots = S.shuffle(A.CH.map((_, i) => i).filter(i => i !== who()), Math.random).slice(0, n).map(i => ({ id: 'bot' + i, p: { n: CHN[i], a: i, g: gearOf(i), s: 'ready', pr: 0, e: 0, t: 0, r: 0, go: 0 } }));
  const fire = () => hs.forEach(h => h()), stop = () => { clearInterval(tm); tm = 0; };
  const step = skip => {
    const t = Date.now() - t0; let chg = false;
    for (const b of bots) if (b.p.s === 'play') {
      const pl = b.plan, pr = Math.max(0, Math.floor(pl.at.filter(x => x <= t).length / pl.at.length * 100));
      if (skip || t >= pl.end) { Object.assign(b.p, { s: 'done', pr: 100, e: pl.e, t: pl.end + pl.e * PEN }); chg = true; } else if (pr !== b.p.pr) { b.p.pr = pr; chg = true; }
    }
    if (bots.every(b => b.p.s !== 'play')) stop(); if (chg) fire();
  };
  return {
    peers: () => [{ peer: 'me', presence: me, kind: 'viewer', sameTab: true }, ...bots.map(b => ({ peer: b.id, presence: b.p, kind: 'bot', sameTab: false }))],
    onPeers: h => hs.push(h), leave: async () => stop(),
    presence: async q => {
      Object.assign(me, q);
      if (q.go) { t0 = Date.now() + 3000; for (const b of bots) { b.plan = botPlan(codeLv(race.code), race.code + ':' + q.go, k); Object.assign(b.p, { s: 'play', r: q.go, pr: 0, e: 0, t: 0 }); } stop(); tm = setInterval(step, 400); fire(); }
      else if (q.s === 'done' || q.s === 'quit') setTimeout(step, 0, true); // 你結束後不用等，直接算出電腦的成績
      else if ('pr' in q) setTimeout(fire); // 自己填了一格就更新賽道，不用等電腦前進
    }
  };
}
function startBots() {
  const b = st.bot; Object.assign(race, { code: newCode(race.lv), rm: botRoom(b.n, b.k), bot: true, round: 0, wait: false, state: 'on', last: {}, nw: 0, joined: 0 });
  race.rm.presence({ n: st.name || $t`我`, a: who(), g: gearOf(who()), s: 'ready', pr: 0, e: 0, t: 0, r: 0 }); race.rm.onPeers(peersChanged); startCount(1);
}

let raceAt = '';
function vRace() {
  const w = race.rm ? 'room' : race.code; if (w !== raceAt) { raceAt = w; scrollTo(0, 0); } // 進房間、開挑戰時網址不變，要自己回到頁面最上面
  if (race.rm) { vRoom(); return; } if (race.code) { vChal(race.code); return; }
  const hc = cleanCode(location.hash.split('-')[1] || ''); if (hc && race.hc !== hc) { race.hc = hc; race.mode = 'code'; } /* 朋友的連結：第一次進來先選好挑戰碼 */ const m = race.mode || 'bot';
  const lvSeg = `<div class="seg five">${[1, 2, 3, 4, 5].map(l => `<button data-a="lv" data-l="${l}" aria-pressed="${l === race.lv}">${LV[l]}</button>`).join('')}</div>`;
  const MODES = [['bot', $t`和電腦對戰`, $t`隨時都能比，電腦會參考你平常的速度`], ['room', $t`和朋友開房間`, $t`最多四人同時開賽，傳連結給朋友就能加入`], ['code', $t`用挑戰碼加入`, $t`輸入朋友給你的 5 碼，進同一個房間`]];
  const set = {
    bot: `<span>${$t`題目`}</span>${lvSeg}<span>${$t`對手`}</span><div class="seg">${[1, 2, 3].map(n => `<button data-a="bn" data-n="${n}" aria-pressed="${n === st.bot.n}">${$t`${n} 位`}</button>`).join('')}</div><span>${$t`程度`}</span><div class="seg">${BOTK.map((x, k) => `<button data-a="bk" data-n="${k}" aria-pressed="${k === st.bot.k}">${x}</button>`).join('')}</div><p class="mute">${$t`「普通」和你平常差不多快。`}</p>`,
    room: `<span>${$t`題目`}</span>${lvSeg}<p class="mute">${$t`開好房間後，會給你一個連結和挑戰碼，傳給朋友就能一起比。`}</p>`,
    code: `<label class="f" for="cd">${$t`朋友給你的 5 碼`}<input type="text" class="code" id="cd" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><p class="mute">${$t`難度跟著挑戰碼，不用另外選。`}</p>`
  }[m];
  const goLab = { bot: $t`開始對戰`, room: $t`開房間`, code: $t`加入房間` }[m];
  const lr = st.room && Date.now() - st.room.at < ROOMKEEP && cleanCode(st.room.code || '');
  const ph = PHONE.matches, name = `<label class="f" for="nm">${$t`你的名字`}<input type="text" id="nm" maxlength="12" autocomplete="nickname" placeholder="${$t`比賽時大家會看到`}"></label>`, old = Object.keys(st.chal).slice(-8).reverse();
  main.innerHTML = scene(`plaza race ${lr ? 'has' : ''}`, '', `<div class="in">${lr ? `<div class="rejoin pn"><span>${$t`剛才在房間 ${`<b>${esc(lr)}</b>`}（${LV[codeLv(lr)]}）`}</span><button class="btn sm" data-a="rejoin">${$t`回到房間`}</button></div>` : ''}
  <div class="lft"><div class="intro pn"><h1>${hc ? $t`加入挑戰 ${hc}` : $t`比賽`}</h1><p>${$t`沒有提示，也不會告訴你哪裡填錯。填滿後交卷，有錯一次加 10 秒，最後比總時間。`}</p></div><div class="modes" role="group" aria-label="${$t`比法`}">${MODES.map(([k, t, d]) => `<button data-a="mode" data-m="${k}" aria-pressed="${k === m}"><b>${t}</b><span>${d}</span></button>`).join('')}</div><p class="md1 pn">${MODES.find(x => x[0] === m)[2]}</p></div>
  <div class="mine"><p class="nmb pn">${nameOf(who())}</p><i class="shade"></i>${dogSit('ok')}<button class="btn yel sm edit" data-a="${mute() ? 'look' : 'wear'}">${mute() ? $t`改造型` : $t`換配件`}</button>${ph ? `<div class="who2">${name}${whoBtns(who())}</div>` : ''}</div>${ph ? '' : whoBtns(who())}
  <div class="set pn">${ph ? '' : name + '<hr class="hr">'}${set}</div><button class="btn go0" data-a="go">${goLab}</button>
  ${old.length ? `<div class="old pn"><h2 class="h">${$t`玩過的挑戰`}</h2><div class="row">${old.map(c => `<button class="btn alt sm" data-a="old" data-c="${esc(c)}">${$t`${esc(c)}，${LV[codeLv(c)]}`}</button>`).join('')}</div></div>` : ''}</div>`);
  const nm = $('#nm'); nm.value = st.name; if (hc && $('#cd')) $('#cd').value = hc; $('#cd')?.addEventListener('keydown', e => { if (e.key === 'Enter') join(); }); nm.oninput = () => { st.name = nm.value.trim().slice(0, 12); save(); };
  const need = () => { if (st.name) return true; nm.focus(); toast($t`先填一個名字，朋友才認得出你`); return false; };
  const join = () => { const c = cleanCode($('#cd').value); if (!c) { toast($t`挑戰碼是 5 個英文字母或數字，再核對一次`); $('#cd').focus(); return; } if (need()) enter(c); };
  on({ rejoin: () => { if (need()) { race.retry = ''; enter(lr); } }, mode: b => { race.mode = b.dataset.m; vRace(); }, who: b => { const w = b.dataset.w; if (w === 'me' && (mute() || !st.looks?.length)) { go('look'); return; } st.who = w === 'me' ? w : +w; save(); vRace(); }, look: () => go('look'), wear: () => toWear(who(), 'race'), lv: b => { race.lv = +b.dataset.l; $$('[data-a=lv]', main).forEach(x => x.setAttribute('aria-pressed', +x.dataset.l === race.lv)); }, bn: b => { st.bot.n = +b.dataset.n; save(); $$('[data-a=bn]', main).forEach(x => x.setAttribute('aria-pressed', +x.dataset.n === st.bot.n)); }, bk: b => { st.bot.k = +b.dataset.n; save(); $$('[data-a=bk]', main).forEach(x => x.setAttribute('aria-pressed', +x.dataset.n === st.bot.k)); },
    go: () => m === 'bot' ? startBots() : m === 'room' ? need() && enter(newCode(race.lv)) : join(), old: b => { race.code = b.dataset.c; race.state = 'off'; render(); } });
  getRoom();
}
/* ---------- 捏人。三個造型的造型碼存在 st.looks，正在用的是第 st.look 個；一改就存 ---------- */
const HU = window.HUMAN, PART = [['skin', $t`膚色`], ['hair', $t`髮型`], ['hc', $t`髮色`], ['eye', $t`眼睛`], ['top', $t`衣服`], ['acc', $t`配件`]];
let part = 'hair', lookWas = [];
function vLook() {
  const L = st.looks || (st.looks = []); if (!L[st.look]) st.look = 0; if (!L[0]) { L[0] = LOOK0; save(); } lookWas = [];
  main.innerHTML = scene('plaza dress', '', `<div class="in"><div class="fit"><h1 class="pn">${$t`捏一個人`}</h1><div class="big0" id="lkb"></div><div class="peek pn"><div class="win">${window.SCENE.stage('h' + L[st.look], race.lv || 1)}</div><span>${$t`戰鬥中的樣子`}</span></div></div>
  <div class="slots" id="lks" role="group" aria-label="${$t`存起來的造型`}"></div>
  <div class="set pn"><div class="seg parts" role="group" aria-label="${$t`要換哪裡`}">${PART.map(([k, n]) => `<button data-a="part" data-k="${k}">${n}</button>`).join('')}</div><div id="lko"></div></div>
  <div class="acts0"><button class="btn alt" data-a="dice">${ic('dice')}${$t`隨機`}</button><button class="btn alt" data-a="lback" id="lkz">${ic('back')}${$t`上一個`}</button><button class="btn" data-a="use">${$t`就用這個人`}</button></div></div>`);
  const put = (c, keep) => { if (!keep) lookWas.push(L[st.look]); L[st.look] = c; save(); draw(); strike('toss', 1 + Math.floor(Math.random() * 9)); };
  const draw = () => {
    const me = L[st.look], s = HU.read(me), w = 'h' + me, as = o => 'h' + HU.code({ ...s, ...o });
    $('#lkb').innerHTML = `<i class="shade"></i>${A.sit(w, 'ok')}`; $('#stg .run').outerHTML = A.run(w);
    $('#lks').innerHTML = [0, 1, 2].map(i => `<button data-a="slot" data-n="${i}" aria-pressed="${i === st.look}">${L[i] ? A.head('h' + L[i]) : ic('plus')}<span>${L[i] ? $t`造型 ${i + 1}` : $t`再捏一個`}</span></button>`).join('');
    $$('.parts button', main).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === part));
    $('#lko').innerHTML = `<div class="opts" data-p="${part}">${HU.NAMES[part].map((n, i) => `<button data-a="opt" data-k="${part}" data-n="${i}" aria-pressed="${s[part] === i}" aria-label="${n}">${part === 'top' ? A.sit(as({ top: i })) : part === 'eye' ? A.head(as({ eye: i, acc: 0 })) : A.bust(as({ [part]: i }))}<span>${n}</span></button>`).join('')}</div>${part === 'top' ? `<div class="sws" role="group" aria-label="${$t`衣服的顏色`}">${HU.SWATCH.map((c, i) => `<button data-a="opt" data-k="tc" data-n="${i}" aria-pressed="${s.tc === i}" aria-label="${HU.NAMES.tc[i]}" style="--sw:${c}"></button>`).join('')}</div>` : ''}`;
    $('#lkz').disabled = !lookWas.length;
  };
  const again = (sel, f) => { f(); $(sel, main)?.focus({ preventScroll: true }); };
  on({
    part: b => { part = b.dataset.k; draw(); }, opt: b => { const { k, n } = b.dataset; again(`[data-a=opt][data-k=${k}][data-n="${n}"]`, () => put(HU.code({ ...HU.read(L[st.look]), [k]: +n }))); },
    dice: () => put(HU.code(HU.rnd())), lback: () => { if (lookWas.length) put(lookWas.pop(), 1); },
    slot: b => { const n = +b.dataset.n; if (n > L.length) return; st.look = n; lookWas = []; if (!L[n]) L[n] = HU.code(HU.rnd()); save(); again(`[data-a=slot][data-n="${n}"]`, draw); strike('toss', 5); },
    use: () => { st.who = 'me'; save(); go('race'); }
  });
  draw();
}
/* ---------- 動物的配件：六隻各有一套，一改就存。從首頁或比賽頁進來，按完回到原來那一頁 ---------- */
const GPART = [['head', $t`頭上`], ['face', $t`臉上`], ['neck', $t`脖子`], ['back', $t`背上`]];
let gpart = 'head', wearer = null, wearFrom = '', wearWas = [];
function toWear(w, from) { wearer = w; wearFrom = from; go('wear'); }
function vWear() {
  if (wearer === null) wearer = mute() ? 0 : who(); wearWas = [];
  main.innerHTML = scene('plaza dress wear', '', `<div class="in"><div class="fit"><h1 class="pn" id="wrn"></h1><div class="big0" id="lkb"></div><div class="peek pn"><div class="win">${window.SCENE.stage(wearer, race.lv || 1)}</div><span>${$t`戰鬥中的樣子`}</span></div></div>
  <div class="slots" id="lks" role="group" aria-label="${$t`選一隻動物`}"></div>
  <div class="set pn"><div class="seg parts" role="group" aria-label="${$t`要換哪裡`}">${GPART.map(([k, n]) => `<button data-a="part" data-k="${k}">${n}</button>`).join('')}</div><div id="lko"></div></div>
  <div class="acts0"><button class="btn alt" data-a="dice">${ic('dice')}${$t`隨機`}</button><button class="btn alt" data-a="lback" id="lkz">${ic('back')}${$t`上一個`}</button><button class="btn" data-a="use">${$t`就這樣`}</button></div></div>`);
  const draw = () => {
    const c = gearOf(wearer), now = parseInt(c[GE.SLOT.indexOf(gpart)] || 0, 36), pic = i => { const w = A.wear(wearer, GE.set(wearer, '', gpart, i)); return gpart === 'back' ? A.sit(w) : A.bust(w); };
    $('#wrn').textContent = $t`${CHN[wearer]}的配件`; $('#lkb').innerHTML = `<i class="shade"></i>${A.sit(wearer, 'ok')}`; $('#stg .run').outerHTML = A.run(wearer);
    $('#lks').innerHTML = A.SHOW.map(i => `<button data-a="slot" data-n="${i}" aria-pressed="${i === wearer}" aria-label="${CHN[i]}">${A.head(i)}</button>`).join('');
    $$('.parts button', main).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === gpart));
    $('#lko').innerHTML = `<div class="opts" data-p="${gpart}">${[{ n: $t`不戴`, i: 0 }, ...GE.list(gpart, wearer)].map(x => `<button data-a="opt" data-n="${x.i}" aria-pressed="${now === x.i}">${pic(x.i)}<span>${x.n}</span>${x.own ? `<em>${$t`專屬`}</em>` : ''}</button>`).join('')}</div>`;
    $('#lkz').disabled = !wearWas.length;
  };
  const put = (c, keep) => { if (!keep) wearWas.push(gearOf(wearer)); if (!isObj(st.gear)) st.gear = {}; st.gear[wearer] = c; save(); if (race.rm && who() === wearer) race.rm.presence({ g: c }); draw(); strike('toss', 1 + Math.floor(Math.random() * 9)); };
  const again = (sel, f) => { f(); $(sel, main)?.focus({ preventScroll: true }); };
  on({
    part: b => { gpart = b.dataset.k; draw(); }, opt: b => again(`[data-a=opt][data-n="${b.dataset.n}"]`, () => put(GE.set(wearer, gearOf(wearer), gpart, +b.dataset.n))),
    dice: () => put(GE.rnd(wearer)), lback: () => { if (wearWas.length) put(wearWas.pop(), 1); },
    slot: b => { wearer = +b.dataset.n; wearWas = []; again(`[data-a=slot][data-n="${wearer}"]`, draw); strike('toss', 5); },
    use: () => { if (wearFrom === 'race') { st.who = wearer; save(); } go(wearFrom || 'race'); } // 從比賽頁來的，打扮好的這一隻就是等一下要出場的
  });
  draw();
}
let entering = 0;
async function enter(code) {
  if (race.state === 'wait' && race.code === code) return; // 已經在連這一間：連線要幾秒，重複按不再多開一條，免得房裡多一個自己
  race.rm?.leave(); const tok = ++entering;
  Object.assign(race, { code, rm: null, bot: false, round: 0, wait: false, state: 'wait', last: {}, ban: new Set(), banIds: new Set() }); render();
  const live = () => tok === entering && race.code === code && race.state === 'wait'; // 中途按了回比賽、先自己解或換了房間，這次連線就作廢
  const r = await getRoom(); if (!live()) return;
  if (!r) { race.state = 'none'; if (route() === 'race' && !race.rm) render(); return; }
  try {
    const rm = await r.join('xh-' + code.toLowerCase()); if (!live()) { rm.leave(); return; }
    race.rm = rm; race.state = 'on'; race.joined = Date.now();
    race.nw = 1; rm.presence({ n: st.name, a: who(), g: gearOf(who()), s: 'lobby', pr: 0, e: 0, t: 0, r: 0, go: 0, nw: 1, j: race.joined, sn: knows(code), d: deviceId }); rm.onPeers(peersChanged, e => lost(rm, e)); render(); setTimeout(settle, 1500, rm); setTimeout(settle, 4100, rm);
  } catch (e) { if (!live()) return; race.state = e && (e.code === 'limit_reached' || e.code === 'upstream_error') ? 'fail' : 'none'; if (route() === 'race') render(); }
}
/* 第 1 局和挑戰碼是同一題：有人解過或看過答案，就從第 2 局的新題目開始 */
const knows = c => (st.chal[c] || []).some(x => x.me) || st.gave?.[c] || st.cur.chal?.code === c ? 1 : 0;
/* 一間最多四人：剛進來的人自己算順位，排在第四名之後就退出，不影響已經在裡面的人 */
function settle(rm) {
  if (!race.rm || race.rm !== rm || !race.nw) return;
  const a = runners().filter(p => !p.off).sort((x, y) => x.nw - y.nw || x.j - y.j || (x.id < y.id ? -1 : 1));
  if (a.findIndex(p => p.me) >= MAX) {
    rm.leave(); Object.assign(race, { rm: null, state: 'full', last: {} });
    // 可能是剛離開的人（或重新整理前的自己）還沒消失，最多 17 秒就會讓出位置：自動再試一次
    const code = race.code; if (race.retry !== code) { race.retry = code; setTimeout(() => { if (race.code === code && race.state === 'full' && !race.rm) enter(code); }, 18000); }
    if (route() === 'race') render(); return;
  }
  if (Date.now() - race.joined > 4000) { race.nw = 0; race.retry = ''; rm.presence({ nw: 0 }); } // 確定進得來才重置，之後再遇到「已滿」還能自動再試
}
function lost(rm, e) {
  if (race.rm !== rm) return; race.rm = null; syncVoice();
  if (e && e.code === 'other_tab') { Object.assign(race, { code: '', state: 'off', last: {} }); counting++; G = G && G.kind === 'race' ? null : G; toast($t`你在另一個分頁進了這個房間，這裡先離開`); if (['race', 'game'].includes(route())) go('race'); return; }
  race.state = 'fail'; toast($t`和房間的連線斷了`); if (route() === 'race') render();
}
function leaveRoom() { counting++; race.rm?.leave(); Object.assign(race, { rm: null, bot: false, code: '', state: 'off', last: {} }); syncVoice(); G = G && G.kind === 'race' ? null : G; go('race'); }
const num = (x, a, b) => Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : a;
/* 房主：還在房間、沒被請出的人裡最早進來的（排法和 settle 相同，剛進來的人排最後）。
   房主把請出名單放在自己的狀態裡隨心跳重送；大家都記住這份名單，房主離開後由下一位接手繼續送 */
const hostOf = a => a.filter(p => !p.off && !banned(p)).sort((x, y) => x.nw - y.nw || x.j - y.j || (x.id < y.id ? -1 : 1))[0];
function banFrom(a) { if (!race.ban) return; for (let i = 0; i < 5; i++) { const h = hostOf(a); if (!h || h.me) return; const n = race.ban.size; h.k.forEach(x => race.ban.add(x)); if (race.ban.size === n) return; } }
const amHost = () => !race.bot && !!race.rm && !!hostOf(runners())?.me;
function kick(p) {
  openDlg(`<h2>${$t`要把${esc(p.n)}請出房間嗎？`}</h2><p>${$t`他會馬上離開這個房間，之後也不能再進來。${p.s === 'play' ? $t`他這一局的成績不會列入。` : ''}`}</p><div class="row"><button class="btn" data-a="y">${$t`請出房間`}</button><button class="btn alt" data-a="n">${$t`取消`}</button></div>`, { y: () => { if (!race.rm || !amHost()) return; race.ban.add(p.d === deviceId ? p.id : banKey(p)); race.banIds.add(p.id); /* 同一台裝置的另一個分頁只擋那個分頁，不然會連自己一起擋掉 */ race.rm.presence({ k: [...race.ban] }); peersChanged(); }, n: () => { } });
}
function kickedOut() { counting++; race.rm?.leave(); Object.assign(race, { rm: null, state: 'kicked', last: {} }); syncVoice(); if (G && G.kind === 'race') G = null; if (dlg.open) dlg.close(); toast($t`你被房主請出房間了`); go('race'); }
function runners() {
  const now = {};
  for (const p of race.rm ? race.rm.peers() : []) if (p.kind !== 'agent') { const q = p.presence || {}, a = A.man(q.a) ? q.a : Math.floor(num(q.a, 0, A.CH.length - 1)); now[p.peer] = { id: p.peer, n: typeof q.n === 'string' && q.n.trim() ? q.n.trim().slice(0, 12) : $t`剛加入的人`, a, g: A.man(a) ? '' : GE.clean(a, q.g), s: String(q.s || ''), pr: num(q.pr, 0, 100), e: Math.floor(num(q.e, 0, 999)), v: 2, t: num(q.t, 0, 864e5), r: num(q.r, 0, 1e6), go: Math.floor(num(q.go, 0, 1e6)), nw: q.nw ? 1 : 0, sn: q.sn ? 1 : 0, j: num(q.j, 0, 1e14), me: p.sameTab, d: typeof q.d === 'string' && DEVOK.test(q.d) ? q.d : '', k: Array.isArray(q.k) ? q.k.slice(0, 40).filter(x => typeof x === 'string' && BANOK.test(x)) : [] }; }
  if (!race.bot) banFrom(Object.values(now));
  for (const p of Object.values(now)) if (!p.me && banned(p)) { race.banIds.add(p.id); delete now[p.id]; }
  for (const [k, v] of Object.entries(race.last)) if (!now[k] && v.r === race.round && (['play', 'done'].includes(v.s) || v.kk)) now[k] = { ...v, off: true, ...(race.banIds?.has(k) ? { kk: true, s: 'quit' } : {}) }; // 被請出的人這一局不列名次
  race.last = now; return Object.values(now);
}
const rank = a => a.slice().sort((x, y) => (y.s === 'done') - (x.s === 'done') || (x.s === 'done' ? x.t - y.t : 0)); // 還在打的人不排先後，免得看出誰比較快
let counting = 0;
function peersChanged() {
  if (!race.rm) return; if (race.nw && Date.now() - race.joined > 1500) { settle(race.rm); if (!race.rm) return; } const a = runners();
  if (!race.bot && race.ban) { const m = a.find(p => p.me); if (m && banned(m)) { kickedOut(); return; } if (hostOf(a)?.me && race.ban.size && m && m.k.length !== race.ban.size) race.rm.presence({ k: [...race.ban] }); }
  const go1 = Math.max(0, ...a.filter(p => !p.me && !p.off).map(p => p.go));
  if (go1 > race.round && go1 <= race.round + 1000) {
    // 剛起跑的人進度是 0；已經跑到一半的局，晚到的人先旁觀
    if (a.some(p => !p.me && p.go === go1 && p.s === 'play' && p.pr === 0) && Date.now() - race.joined > 1500) startCount(go1);
    else { race.round = go1; race.wait = a.some(p => !p.me && p.s === 'play' && p.r === go1); }
  }
  if (route() === 'race') drawRoom(); else if (route() === 'game' && G?.kind === 'race') drawTrack();
  syncVoice();
}
function startCount(r) {
  race.round = r; race.wait = false; const tok = ++counting; race.last = {}; if (dlg.open) dlg.close();
  race.rm.presence({ go: r, r, s: 'play', pr: 0, e: 0, t: 0 });
  const z = newGame('race', codeLv(race.code), race.code + ':' + r, { code: race.code, round: r });
  let n = 3; const el = document.createElement('div'); el.className = 'count'; el.setAttribute('role', 'status'); document.body.append(el);
  (function step() { if (tok !== counting) { el.remove(); return; } if (n) { el.innerHTML = `${dogSit(n === 1 ? 'happy' : 'ok')}<span>${n}</span>`; n--; setTimeout(step, 1000); } else { el.remove(); if (!race.rm) return; z.t0 = Date.now(); openGame(z); } })();
}
function raceProgress() { if (!G || G.kind !== 'race' || !race.rm) return; const tot = G.p.filter(x => !x).length, n = G.v.filter((x, i) => !G.p[i] && x).length; /* 只算填了幾格，不透露對錯 */ race.rm.presence({ pr: Math.round(n / tot * 100), e: G.err }); }
function raceDone(t) {
  if (race.rm) race.rm.presence({ s: 'done', t, e: G.err, pr: 100, r: G.round }); if (G.round === 1 && !race.bot) { addRes(G.code, { n: st.name || $t`我`, t, e: G.err, a: who(), g: gearOf(who()), v: 2, me: 1 }); save(); } 
  fallen(() => { const wait = !race.bot && runners().some(p => !p.me && !p.off && p.s === 'play' && p.r === race.round); rightDlg(t, G.err, wait); G = null; go('race'); });
}
/* 對手的卡片：他那隻石像的血條，分成十小段，看得出快慢但不會寫剩幾格；只算填了幾格，不管對錯。填滿了還沒交卷就寫「準備交卷」。設定裡可以關掉，關掉就只說還在打 */
const foeBar = () => st.opt.foe !== false, left = p => p.pr >= 100 ? 0 : Math.max(1, Math.ceil((100 - p.pr) / 10)), seen = {};
const stOf = p => p.kk ? $t`請出##st` : p.off ? $t`離線` : p.s === 'quit' ? $t`退出##st` : p.s === 'done' ? (p.t < 36e5 ? clock(p.t) : `<small>${clock(p.t)}</small>`) : !foeBar() ? $t`戰鬥中` : !left(p) ? `<span class="rdy">${$t`準備交卷`}</span>` : `<span class="gbar" role="img" aria-label="${$t`石像的血剩 ${left(p) * 10}%`}"><b style="--n:${left(p)}"></b>${A.gol(codeLv(race.code))}</span>`;
const foe = p => `<div data-p="${esc(p.id)}" class="foe pn ${p.off || p.s === 'quit' ? 'off' : p.s === 'done' ? 'fin' : ''}">${A.head(lookOf(p))}<div><span>${esc(p.n)}</span><span class="s">${stOf(p)}</span></div></div>`;
function drawTrack(el = $('#trk')) {
  if (!el) return; const mine = route() === 'game', a = runners().filter(p => !(mine && p.me) && p.r === race.round && ['play', 'done', 'quit'].includes(p.s)), h = a.map(foe).join(''), n = a.filter(p => p.s === 'play' && !p.off).length, nf = $('#nf');
  if (el.dataset.k !== h) { el.dataset.k = h; el.innerHTML = mine ? h : `<div class="foes">${h}</div>`; el.classList.toggle('foeb', foeBar()); for (const p of a) { const k = race.code + race.round + p.id, n = left(p); if (n < (seen[k] ?? 10) && p.s === 'play') el.querySelector(`[data-p="${CSS.escape(p.id)}"]`)?.classList.add('hit'); seen[k] = n; } } if (nf) nf.textContent = !n ? $t`只剩你了` : !foeBar() ? $t`${n} 人戰鬥中` : $t`對手的石像`;
}
function vRoom() {
  if (!race.bot && location.hash !== '#race-' + race.code) { history.replaceState(null, '', '#race-' + race.code); race.hc = race.code; } // 重新整理或按上一頁還能回到這一間
  if (!race.bot && (st.room?.code !== race.code || Date.now() - st.room.at > 60000)) { st.room = { code: race.code, at: Date.now() }; save(); } // 記住最後待過的房間，離開後還能回來
  if (race.bot) {
    main.innerHTML = `<div class="wrap page"><div class="head"><h1>${$t`和電腦對戰`}</h1><span class="tag">${$t`${LV[codeLv(race.code)]}，對手${BOTK[st.bot.k]}`}</span></div><div class="two"><div class="stack" id="rl"></div><div class="stack"><div id="ans"></div></div></div></div>`;
    on({ leave: leaveRoom, back: () => openGame(G), start: () => startCount(race.round + 1) }); drawRoom(); return;
  }
  main.innerHTML = `<div class="wrap page"><div class="head"><h1>${$t`房間 ${race.code}`}</h1><span class="tag">${LV[codeLv(race.code)]}</span><button class="btn alt sm" data-a="leave">${$t`離開房間`}</button></div><div class="two"><div class="stack" id="rl"></div><div class="stack"><div id="ans"></div>${OPEN && window.VOICE?.ok ? `<div class="card stack"><h2>${$t`語音聊天`}</h2><p>${$t`打開麥克風就能和房間裡的人說話，比賽中也能從盤面下方的工具列開關。`}</p><div class="row"><button class="btn" data-v="mic"></button></div><div class="vpeers" data-vp></div><p class="mute">${$t`語音是玩家之間直接連線，同房的人會知道你的網路位址。不認識的人進來時，點他的名字就能把他靜音。`}</p></div>` : ''}<div class="card stack">${OPEN ? `<h2>${$t`找朋友進來`}</h2><p>${$t`把連結傳給朋友，打開、填名字就能加入，不用登入。也可以請他們輸入挑戰碼 ${`<b class="big">${race.code}</b>`}。`}</p><p data-copy class="brk">${esc(linkOf(race.code))}</p><div class="row"><button class="btn" data-a="cl">${$t`複製連結`}</button></div><p class="mute">${$t`連線會經過公開的免費傳訊服務，名字請用暱稱。`}</p>` : `<h2>${$t`找朋友進來`}</h2><p>${$t`請朋友打開這個網站，到「比賽」輸入挑戰碼 ${`<b class="big" data-copy>${race.code}</b>`}。`}</p><div class="row"><button class="btn alt sm" data-a="cp">${$t`複製挑戰碼`}</button><claude-share hidden><button class="btn alt sm">${$t`邀請朋友開啟網站`}</button></claude-share></div><p class="mute">${$t`要同時開賽，朋友必須是你邀請、並登入 Claude 的人。其他人可以用同一個碼自己計時，再交換成績碼。`}</p>`}</div><div id="trk"></div></div></div></div>`;
  on({ leave: leaveRoom, back: () => openGame(G), cp: () => copy(race.code), cl: () => copy(linkOf(race.code)), ready: () => { const m = runners().find(p => p.me); race.rm.presence({ s: m && m.s === 'ready' ? 'lobby' : 'ready' }); drawRoom(); }, start: () => { const a = runners().filter(p => !p.off); startCount(Math.max(race.round, ...a.map(p => p.go), ...a.map(p => p.sn)) + 1); }, solo: () => vChal(race.code, true), kick: b => { const p = runners().find(x => x.id === b.dataset.p && !x.off); if (p && !p.me) kick(p); } });
  drawRoom();
}
function drawRoom() {
  const el = $('#rl'); if (!el || !race.rm) return; const all = runners(), here = all.filter(p => !p.off), me = here.find(p => p.me) || { s: 'lobby' }, playing = here.some(p => p.s === 'play' && p.r === race.round), fin = all.filter(p => p.r === race.round && race.round && ['play', 'done', 'quit'].includes(p.s)), ready = here.filter(p => p.s === 'ready').length, host = !race.bot && hostOf(all)?.me, can = here.length > 1 && ready === here.length;
  const ST = { lobby: $t`還沒準備`, ready: $t`準備好了`, play: $t`解題中`, done: $t`跑完了`, quit: $t`已退出` };
  const board = G && G.kind === 'race' && !G.done ? `<button class="btn" data-a="back">${$t`回到盤面`}</button>` : '';
  const html = `${fin.length ? `${!playing ? endLines(me.s === 'quit' ? 'quit' : !fin.some(p => p.me) ? 'watch' : rank(fin)[0].me ? 'win' : 'lose', race.code + race.round) : ''}<h2>${playing ? $t`第 ${race.round} 局進行中` : $t`第 ${race.round} 局結果`}</h2><ul class="who">${rank(fin).map((p, i) => `<li>${p.s === 'done' ? `<span class="no">${i + 1}</span>` : ''}${A.mini(lookOf(p))}<span class="n">${esc(p.n)}${p.me && !race.bot ? $t`（你）` : ''}</span><span class="r">${p.kk ? $t`請出##st` : p.s === 'done' ? `${clock(p.t)}${back(p)}` : p.off ? $t`離線` : p.s === 'quit' ? $t`退出##st` : stOf(p)}</span></li>`).join('')}</ul>` : ''}
  ${race.bot ? `<div class="row">${board || (playing ? '' : `<button class="btn" data-a="start">${$t`再來一局`}</button><button class="btn alt" data-a="leave">${$t`換對手或難度`}</button>`)}</div>` : `<h2>${fin.length ? $t`下一局` : $t`房間裡有 ${here.length} 人，最多 ${MAX} 人`}</h2><ul class="who">${here.map(p => `<li>${A.mini(lookOf(p))}<span class="n">${esc(p.n)}${p.me ? $t`（你）` : ''}</span><span class="r">${playing || p.s === 'ready' ? ST[p.s] || $t`剛加入` : ST.lobby}</span>${host && !p.me ? `<button class="btn alt sm" data-a="kick" data-p="${esc(p.id)}" aria-label="${$t`把${esc(p.n)}請出房間`}">${$t`請出`}</button>` : ''}</li>`).join('')}</ul>${host && here.length > 1 ? `<p class="mute">${$t`你是房主，可以把不認識的人請出房間。`}</p>` : ''}
  ${race.wait && playing ? `<p>${$t`這一局已經開始了，先看大家跑，下一局一起。`}</p>` : here.length < 2 ? `<p>${$t`至少要兩個人才能同時開賽。等朋友的時候，可以先自己解這一題。`}</p>` : ''}
  <div class="row">${board}${playing ? '' : `<button class="btn ${me.s === 'ready' ? 'alt' : ''}" data-a="ready">${me.s === 'ready' ? $t`取消準備` : fin.length ? $t`再來一局` : $t`準備好了`}</button>`}${can && !playing ? `<button class="btn" data-a="start">${$t`全員到齊，開始`}</button>` : ''}${here.length < 2 ? `<button class="btn alt" data-a="solo">${$t`自己先挑戰`}</button>` : ''}</div>${here.length > 1 && !can && !playing ? `<p class="mute">${$t`每個人都按「準備好了」，就可以開始。目前 ${ready}/${here.length}。`}</p>` : ''}`}`;
  if (el.dataset.k !== html) { el.dataset.k = html; el.innerHTML = html; }
  showAns(!playing && fin.length ? race.code + ':' + race.round : '', $t`第 ${race.round} 局的答案`);
  if (race.wait && playing) drawTrack(); else { const t = $('#trk'); if (t) { t.innerHTML = ''; delete t.dataset.k; } }
}
/* 答案等大家都完成或退出才公布 */
function showAns(seed, title) {
  const el = $('#ans'); if (!el || el.dataset.k === seed) return; el.dataset.k = seed; el.innerHTML = ''; if (!seed) return;
  const z = makePuzzle(codeLv(seed), seed); el.innerHTML = `<div class="card stack"><h2>${title}</h2><div id="ab"></div></div>`; new Board($('#ab'), null, title).draw({ v: z.sol, p: z.p });
}
function vChal(code, solo) {
  if (solo && race.rm) { race.rm.leave(); race.rm = null; race.state = 'off'; }
  const a = (st.chal[code] || []).slice().sort((x, y) => x.t - y.t), mine = a.find(x => x.me), seen = mine || st.gave?.[code], cur = st.cur.chal && st.cur.chal.code === code ? st.cur.chal : null;
  const share = mine && $t`我用 ${clock(mine.t)} 解完巴福柔數獨挑戰 ${code}（${LV[codeLv(code)]}）。${OPEN ? $t`打開 ${linkOf(code)} 來比比看` : $t`輸入同一個挑戰碼來比比看`}。成績碼：${resCode(code, mine)}`;
  main.innerHTML = `<div class="wrap page"><div class="head"><h1>${$t`挑戰 ${code}`}</h1><span class="tag">${LV[codeLv(code)]}</span><button class="btn alt sm" data-a="back">${$t`回比賽`}</button></div>
  ${race.state === 'wait' ? `<p class="note" role="status">${$t`正在連到房間…不想等的話，可以先自己解。`}</p>` : race.state === 'none' ? `<p class="note">${$t`這裡沒辦法同時開賽，因為你還沒登入 Claude，或不是受邀的人。你可以自己計時解同一題，再和朋友交換成績碼。`}</p>` : race.state === 'full' ? `<p class="note">${$t`這個房間已經有 ${MAX} 個人了。剛離開的人過幾秒才會讓出位置，等一下會自動再試一次。你也可以先自己計時解同一題，或回比賽開一間新的。`}</p>` : race.state === 'kicked' ? `<p class="note">${$t`你已被房主請出這個房間，不能再進去。你還是可以自己計時解同一題。`}</p>` : race.state === 'fail' ? `<p class="note">${$t`連不上房間。再試一次，或先自己計時解同一題。${OPEN ? $t`公司或學校的網路有時會擋連線，可以改用手機網路試試。` : ''}`}</p>` : ''}
  <div class="two"><div class="stack">${a.length ? `<ul class="who">${a.map((p, i) => `<li><span class="no">${i + 1}</span>${A.mini(lookOf(p))}<span class="n">${esc(p.n)}${p.me ? $t`（你）` : ''}</span><span class="r">${clock(p.t)}${back(p)}</span></li>`).join('')}</ul>` : `<div class="tell pn">${dogHead()}<div class="tx"><p>${$t`按下開始就計時，中途不能暫停。沒有提示，也不會告訴你哪裡填錯。填滿後交卷，有錯一次加 10 秒。`}</p></div></div>`}
  <div class="row"><button class="btn ${seen ? 'alt' : ''}" data-a="go">${cur ? $t`繼續挑戰` : seen ? $t`再解一次（不計成績）` : $t`開始挑戰`}</button>${race.state === 'kicked' ? '' : `<button class="btn alt" data-a="room" ${race.state === 'wait' ? 'disabled' : ''}>${race.state === 'fail' ? $t`再連一次房間` : $t`進房間同時開賽`}</button>`}</div><div id="ans"></div></div>
  <div class="card stack">${mine ? `<h2>${$t`傳給朋友`}</h2><p data-copy class="brk">${esc(share)}</p><div class="row"><button class="btn" data-a="cp">${$t`複製`}</button></div>` : `<h2>${$t`傳給朋友`}</h2><p>${$t`挑戰碼 ${`<b class="big" data-copy>${code}</b>`}`}</p><div class="row"><button class="btn alt sm" data-a="cp">${$t`複製挑戰碼`}</button></div>`}<label class="f" for="rc">${$t`貼上朋友的成績碼`}<textarea id="rc" rows="2"></textarea></label><div class="row"><button class="btn alt" data-a="add">${$t`加入排名`}</button></div></div></div></div>`;
  if (seen && !cur) showAns(code + ':1', $t`答案`);
  on({ back: () => { race.code = ''; race.state = 'off'; go('race'); }, go: () => { if (cur) { openGame(cur); return; } if (seen) { openGame(newGame('free', codeLv(code), code + ':1')); return; } openGame(newGame('chal', codeLv(code), code + ':1', { code, t0: Date.now() })); }, room: () => { if (!st.name) { race.code = ''; render(); toast($t`先填一個名字，朋友才認得出你`); $('#nm').focus(); return; } if (race.state === 'none') roomP = null; enter(code); }, cp: () => copy(share || code), add: () => { const r = readRes($('#rc').value), ok = r.filter(x => x.code === code); if (!ok.length) { toast(r.length ? $t`這是挑戰 ${r[0].code} 的成績，不是這一題` : $t`讀不到成績碼，請把整段訊息貼上`); return; } ok.forEach(x => addRes(code, x.r)); save(); vChal(code); } });
}

/* ---------- 紀錄 ---------- */
let calM = 0, sLv = 0;
function vStats() {
  const gs = Object.values(st.games).sort((a, b) => a.ts - b.ts), now = new Date(), m = new Date(now.getFullYear(), now.getMonth() + calM, 1), days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), today = ymd();
  const lvs = [1, 2, 3, 4, 5].filter(l => gs.some(g => g.lv === l)); if (!lvs.includes(sLv)) sLv = lvs.length ? gs[gs.length - 1].lv : 0;
  const lg = gs.filter(g => g.lv === sLv), rec = lg.slice(-10).reverse(), mx = Math.max(1, ...rec.map(g => g.t)), av = a => a.reduce((x, g) => x + g.t, 0) / a.length;
  const tech = S.ORDER.map(t => ({ t, r: rate(t), n: les(t).ok + les(t).miss + les(t).hint })).filter(x => x.n), wk = weakest();
  const fig = (k, n, l) => `<div class="pn">${ic(k)}<div><b>${n}</b><span>${l}</span></div></div>`, lv = p => p === null ? '' : p < .6 ? 'low' : p < .8 ? 'md' : 'hi';
  main.innerHTML = `<div class="wrap page stats"><div class="figs"><h1 class="pn">${$t`練習紀錄`}</h1>${fig('play', gs.length, $t`解完的題目`)}${fig('race', streak(), $t`連續每日天數`)}${fig('paw', S.ORDER.reduce((a, t) => a + les(t).paw, 0) + '/36', $t`課程腳印`)}${fig('star', st.sprint.best, $t`快眼最佳題數`)}</div>
  <div class="two"><div class="card stack"><div class="mth"><button class="btn alt" data-a="pm" aria-label="${$t`上個月`}">‹</button><h2>${$t`${m.getFullYear()} 年 ${m.getMonth() + 1} 月`}</h2><button class="btn alt" data-a="nm" aria-label="${$t`下個月`}" ${calM >= 0 ? 'disabled' : ''}>›</button></div><div class="cal">${[...$t.wk].map(d => `<span class="hd">${d}</span>`).join('')}${'<span></span>'.repeat(m.getDay())}${[...Array(days).keys()].map(k => { const d = `${m.getFullYear()}-${two(m.getMonth() + 1)}-${two(k + 1)}`, ok = st.daily[d]; return `<button data-a="day" data-d="${d}" class="${ok ? 'ok' : ''} ${d === today ? 'td' : ''}" ${d > today ? 'disabled' : ''} aria-label="${$t`${k + 1} 日${ok ? $t`，已完成 ${clock(ok.t)}` : ''}`}">${ok ? ic('paw') : k + 1}</button>`; }).join('')}</div><p class="mute">${$t`腳印是解完的每日一題。點過去的日期可以補解。`}</p></div>
  <div class="stack gap"><div class="card stack"><h2 class="h">${$t`解題時間`}</h2>${sLv ? `<div class="seg">${lvs.map(l => `<button data-a="sl" data-l="${l}" aria-pressed="${l === sLv}">${LV[l]}</button>`).join('')}</div><p>${$t`最快 ${clock(Math.min(...lg.map(g => g.t)))}，平均 ${clock(av(lg))}。${lg.length >= 6 ? (() => { const a = av(lg.slice(-3)), b = av(lg.slice(0, 3)); return Math.abs(a - b) < 1000 ? '' : $t`最近三題比最早三題平均${a < b ? $t`快` : $t`慢`}了 ${clock(Math.abs(a - b))}。`; })() : ''}`}</p><div class="bars">${rec.map(g => { const d = new Date(g.ts); return `<div class="bar" style="--w:${Math.max(3, Math.round(g.t / mx * 100))}%"><span>${d.getMonth() + 1}/${d.getDate()}</span><i></i><span>${clock(g.t)}${g.h ? $t`，提示 ${+g.h}` : ''}</span></div>`; }).join('')}</div>` : `<p>${$t`解完第一題後，這裡會列出你每次花的時間，看得到自己有沒有變快。`}</p><div class="row"><button class="btn" data-a="play">${$t`去解一題`}</button></div>`}</div>
  <div class="card stack"><div class="mth"><h2 class="h">${wk ? $t`最需要加強的是「${S.TECH[wk].name}」` : $t`各技巧的掌握程度`}</h2>${tech.length && wk ? `<button class="btn sm" data-a="wk">${$t`練「${S.TECH[wk].name}」`}</button>` : ''}</div>${tech.length ? `<p class="mute">${$t`答對的練習，占練習和看提示次數的比例。累積三次以上才計算。`}</p><div class="bars">${tech.map(x => `<div class="bar ${lv(x.r)}" style="--w:${x.r === null ? 0 : Math.round(x.r * 100)}%"><span>${S.TECH[x.t].name}</span><i></i><span>${x.r === null ? $t`次數還少` : Math.round(x.r * 100) + '%'}</span></div>`).join('')}</div>` : `<p>${$t`做過課程練習或用過提示後，這裡會告訴你哪一招最該再練。`}</p><div class="row"><button class="btn" data-a="learn">${$t`去上課`}</button></div>`}</div></div></div>
  <p class="note mute">${cloud ? $t`紀錄已存到你的帳號，換裝置登入也看得到。` : $t`紀錄存在這台裝置的瀏覽器裡，清除瀏覽資料就會消失。`}</p></div>`;
  on({ pm: () => { calM--; vStats(); }, nm: () => { calM++; vStats(); }, day: b => { const d = b.dataset.d; if (st.daily[d]) toast($t`${+d.slice(8)} 日用了 ${clock(st.daily[d].t)}，錯 ${st.daily[d].e} 次`); else startDaily(d); }, sl: b => { sLv = +b.dataset.l; vStats(); }, play: () => go('play'), learn: () => go('learn'), wk: () => go('learn-' + wk) });
}

/* ---------- 背景音樂（曲子和聲音在 music.js） ----------
   預設靜音，要自己按上方的喇叭，或戰鬥中在「設定」裡打開才有聲音；選擇只記在這台裝置。
   畫面有變化就呼叫 music()，由它決定現在該播什麼。開著語音時一律不播，不然會被麥克風收進去 */
const M = window.BGM, musicOn = () => st.opt.music === true, musicOk = () => !!M && musicOn() && !window.VOICE?.on;
let sprinting = false, awake = false;
function music() {
  if (!M) return; if (!musicOk()) { M.stop(true); return; } if (!awake) return;
  const r = route(), t = sprinting || r === 'game' && G && timed(G);
  if (r === 'game' && G) {
    if (paused || G.done) { M.stop(); return; }
    const k = G.v.filter(x => !x).length / G.p.filter(x => !x).length, l = k > .75 ? 0 : k > .5 ? 1 : k > .25 ? 2 : 3; // 只看自己填了幾格，所以聽不出對錯，也聽不出對手的進度
    M.play('fight', t ? 1.12 : 1, t ? Math.max(1, l) : l);
  } else if (sprinting) M.play('fight', 1.12, 1); else if (!M.ending) M.play('home'); // 石像倒下的收尾先播完
}
const drawSnd = () => { const b = $('#snd'); b.hidden = !M; b.innerHTML = ic(musicOn() ? 'sound' : 'quiet'); b.setAttribute('aria-pressed', musicOn()); b.title = $t`背景音樂`; b.setAttribute('aria-label', b.title); if ($('#omus')) $('#omus').checked = musicOn(); };
function setMusic(v) { st.opt.music = v; save(); drawSnd(); if (v) { awake = true; M.wake(); if (window.VOICE?.on) toast($t`開著語音時不會放音樂`); } music(); }
$('#snd').onclick = () => setMusic(!musicOn()); drawSnd();
/* 上次打開過的人再進來：瀏覽器要等他按一下才准出聲。iPhone 切出去再回來也靠這裡接回 */
for (const k of ['click', 'keydown']) addEventListener(k, () => { if (!musicOk()) return; M.wake(); if (!awake) { awake = true; setTimeout(music, 60); } });
addEventListener('bfs-voice', music); addEventListener('bfs-tail', music);

/* ---------- 導覽與鍵盤 ---------- */
const NAV = [['home', $t`首頁`], ['learn', $t`課程`], ['play', $t`解題`], ['race', $t`比賽`], ['stats', $t`紀錄`]];
$('#nav').setAttribute('aria-label', $t`主選單`); $('#nav').innerHTML = NAV.map(([k, n]) => `<a href="#${k}" data-k="${k}">${ic(k)}<span>${n}</span></a>`).join('');
$('#brand').insertAdjacentHTML('afterbegin', A.head(A.wear(0))); $('#globe').innerHTML = ic('globe');
/* 換語言：平常按網站名稱旁邊的地球，戰鬥中在「設定」裡。換的時候整頁重新載入，解到一半的題目會先存好再接回來；多人同時比賽時不能中途離開，所以先擋下來 */
function setLang(l) {
  if (!l || l === $t.lang) return;
  if (G && !G.done && G.kind === 'race') { toast($t`比完這一局再換語言，不然這一局會中斷`); return; }
  const change = () => { if (G && !G.done) { persist(); if (route() === 'game') history.replaceState({ g: G.kind }, ''); } $t.change(l); };
  if (race.rm && !race.bot) openDlg(`<h2>${$t`換語言要先離開房間`}</h2><p>${$t`換好以後，按「回到房間」就能再進來。`}</p><div class="row"><button class="btn" data-a="y">${$t`換語言`}</button><button class="btn alt" data-a="n">${$t`先不要`}</button></div>`, { y: change, n: () => { } }); else change();
}
{
  const gl = $('#globe'), ls = $('#langs'), show = v => { ls.hidden = !v; gl.setAttribute('aria-expanded', v); if (v) $('[aria-checked=true]', ls).focus(); };
  gl.title = $t`語言` + ($t.lang === 'en' ? '' : ' / Language'); gl.setAttribute('aria-label', gl.title);
  ls.innerHTML = Object.entries($t.names).map(([k, n]) => `<button type="button" role="menuitemradio" lang="${k}" aria-checked="${k === $t.lang}">${n}${ic('ok')}</button>`).join('');
  gl.onclick = () => show(ls.hidden);
  ls.onclick = e => { const l = e.target.closest('button')?.lang; if (!l) return; show(false); gl.focus(); setLang(l); };
  ls.onkeydown = e => {
    const a = $$('button', ls), i = a.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; e.stopPropagation(); // 不讓方向鍵同時移動盤面
    if (d) { e.preventDefault(); a[(i + d + a.length) % a.length].focus(); } else if (e.key === 'Escape') { show(false); gl.focus(); } else if (e.key === 'Tab') show(false);
  };
  addEventListener('pointerdown', e => { if (!ls.hidden && !e.target.closest('.lang')) show(false); });
}
function render() {
  const r = route(), V = { home: vHome, learn: vLearn, play: vPlay, game: vGame, sprint: vSprint, race: vRace, look: vLook, wear: vWear, stats: vStats }; keyNum = null; Q = null; clearInterval(spT); gb = null; sprinting = false;
  const k = r === 'game' ? (G && timed(G) ? 'race' : 'play') : r === 'sprint' ? 'play' : r === 'look' ? 'race' : r === 'wear' ? wearFrom || 'race' : r; document.body.classList.toggle('ingame', r === 'game' && !!G); document.body.classList.toggle('racing', r === 'game' && !!G && timed(G)); $$('#nav a').forEach(a => a.dataset.k === k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  (V[r] || vHome)(); syncVoice(); music();
  if (afterGo) { const f = afterGo; afterGo = null; f(); }
}
addEventListener('hashchange', () => { if (dlg.open) dlg.close(); render(); scrollTo(0, 0); });
addEventListener('keydown', e => {
  if (dlg.open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'checkbox' || e.altKey) return;
  const d = /^(Digit|Numpad)[1-9]$/.test(e.code) ? +e.code.slice(-1) : 0;
  if (keyNum && d) { keyNum(d); return; }
  if (route() !== 'game' || !G || paused || G.done) return;
  const z = e.key.toLowerCase();
  if ($('#menu')?.hidden === false) { if (e.key === 'Escape') showMenu(false); return; }
  if ((e.ctrlKey || e.metaKey) && z === 'z') { e.preventDefault(); e.shiftKey ? travel('fut', 'hist') : travel('hist', 'fut'); return; } if (e.ctrlKey || e.metaKey) return;
  const mv = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (mv && (e.shiftKey || many) && notesOn()) { // 往那個方向找下一個空格，加進選取
    e.preventDefault(); seed(); let r = sel < 0 ? 4 : S.ROW(sel), c = sel < 0 ? 4 : S.COL(sel); const dr = Math.trunc(mv / 9), dc = mv % 9;
    if (sel >= 0) { r += dr; c += dc; } while (r >= 0 && r < 9 && c >= 0 && c < 9 && G.v[r * 9 + c]) { r += dr; c += dc; }
    if (r >= 0 && r < 9 && c >= 0 && c < 9) pickAll([r * 9 + c]); drawGame(); if (sel >= 0) gb.c[sel].focus();
  }
  else if (mv) { e.preventDefault(); multi.clear(); const i = sel < 0 ? 40 : sel, r = S.ROW(i), c = S.COL(i); sel = Math.abs(mv) === 9 ? ((r + mv / 9 + 9) % 9) * 9 + c : r * 9 + (c + mv + 9) % 9; drawGame(); gb.c[sel].focus(); }
  else if (d) { if (e.shiftKey) note(d); else put(d); }
  else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { e.preventDefault(); erase(); }
  else if (e.key === 'Escape' && (many || multi.size)) setMany(false);
  else if (z === 'h' && !timed(G)) hint();
});
document.addEventListener('visibilitychange', () => { last = Date.now(); if (document.hidden && G && !G.done) persist(); });

function start(d) {
  if (d && d.g && d.g.p && d.g.kind !== 'race') { G = d.g; st.cur[G.kind] = G; }
  else if (route() === 'game') { const a = Object.values(st.cur).filter(Boolean); G = st.cur[history.state?.g] || a.sort((x, y) => (y.t || 0) - (x.t || 0))[0] || null; if (history.state) history.replaceState(null, ''); }
  last = Date.now(); render(); connectCloud();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ g: G && !G.done && G.kind !== 'race' ? JSON.parse(JSON.stringify({ ...G, hist: [], fut: [] })) : null }));
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}
