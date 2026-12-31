/* 三隻的家：首頁的房間。東西就是入口。線稿和色塊故意對不準，像手工印的 */
(() => {
  const DAY = { wall: '#ffd460', wall2: '#f7c348', floor: '#dba06a', tile: '#b97c49', ink: '#33231d', sky: '#bfe3ea', cloud: '#fff', wood: '#b9743f', wood2: '#96572c', paper: '#fffaf0', sofa: '#d8c3a0', sofa2: '#bda47d', navy: '#3a4a70', curtain: '#f2a594', plaid: '#d9705f', door: '#5f9a8f', green: '#86b673', red: '#cf3f35', shade: 'rgba(90,45,20,.16)' };
  const NIGHT = { wall: '#6a5484', wall2: '#58446f', floor: '#80564f', tile: '#5c3b3b', ink: '#1d1422', sky: '#1f2a52', cloud: '#44548a', wood: '#8a5436', wood2: '#683c27', paper: '#fff1d2', sofa: '#a58f84', sofa2: '#85706b', navy: '#2b3760', curtain: '#b06a72', plaid: '#86454f', door: '#3f6d6b', green: '#628c5d', red: '#c9443d', shade: 'rgba(20,8,35,.28)' };
  let P = DAY;
  const line = (d, w = 3.4) => `<path d="${d}" fill="none" stroke="${P.ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const K = (d, fill, w, ox = 5, oy = 4) => `<path d="${d}" fill="${fill}" transform="translate(${ox} ${oy})"/>` + line(d, w);
  const R = (x, y, w, h, fill, lw, ox, oy) => K(`M${x} ${y}L${x + w} ${y - 1}L${x + w - 1} ${y + h}L${x + 1} ${y + h + 1}Z`, fill, lw, ox, oy);
  const hatch = (x, y, w, h, n = 8, c = P.shade) => { let s = ''; for (let i = 0; i < n; i++) { const a = x + w * i / n; s += `M${a} ${y + h}L${a + h * .5} ${y}`; } return `<path d="${s}" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`; };
  const T = (x, y, s, size, o = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${P.ink}" ${o}>${s}</text>`;
  const g = (x, y, k, s) => `<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`;
  const paw = (x, y, k, c, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})" fill="${c}"><path d="M0 0C9 0 16 8 16 15C16 20 12 23 8 23C5 23 3 21 0 21S-5 23 -8 23C-12 23 -16 20 -16 15C-16 8 -9 0 0 0Z"/><ellipse cx="-19" cy="-3" rx="5.500" ry="7.500" transform="rotate(-20 -19 -3)"/><ellipse cx="-7" cy="-14" rx="5.800" ry="8.500"/><ellipse cx="7" cy="-14" rx="5.800" ry="8.500"/><ellipse cx="19" cy="-3" rx="5.500" ry="7.500" transform="rotate(20 19 -3)"/></g>`;
  /* 紙標籤：跟著東西走，不會被手繪抖動影響 */
  const tag = (x, y, s, size = 23, r = -2, sub = '') => { const w = Math.max(...[s, sub].map(t => [...t].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 1 : .56), 0))) * size + 26, h = size * (sub ? 2.35 : 1.5); return `<g class="tag" transform="translate(${x} ${y}) rotate(${r})"><path d="M${-w / 2} 2L${w / 2 - 3} 0L${w / 2} ${h}L${-w / 2 + 2} ${h + 2}Z" class="tagp" fill="${P.paper}" stroke="${P.ink}" stroke-width="2.600" stroke-linejoin="round"/><text y="${size * 1.12}" font-size="${size}" text-anchor="middle" fill="#33231d">${s}</text>${sub ? `<text y="${size * 2}" font-size="${size * .78}" text-anchor="middle" fill="#8a4a2c">${sub}</text>` : ''}</g>`; };
  const link = (act, label, art, tg) => `<a class="obj" href="#" data-a="${act}" aria-label="${label}"><g filter="url(#rough)">${art}</g>${tg}</a>`;

  const win = night => { // 190×230
    let s = R(0, 0, 190, 210, P.sky) + (night ? `<path d="M128 40A26 26 0 1 0 150 78A22 22 0 1 1 128 40Z" fill="#ffe9a8"/><g fill="#ffe9a8"><circle cx="50" cy="48" r="3"/><circle cx="82" cy="30" r="2.500"/><circle cx="66" cy="96" r="2.500"/></g>` : `<path d="M60 62C62 46 84 44 90 56C102 50 114 60 110 72H56C48 72 50 62 60 62Z" fill="${P.cloud}"/><circle cx="142" cy="40" r="15" fill="#fff1a8"/>`);
    s += line('M95 2V208M2 104H188', 5);
    for (const f of [0, 1]) { const m = f ? 'translate(190 0) scale(-1 1)' : ''; s += `<g transform="${m}">${K('M-22 -14H44C40 40 46 70 14 112C22 150 12 190 18 222H-24C-18 150 -26 70 -22 -14Z', P.curtain)}<path d="M-8 -8C-10 70 -6 150 -10 216M14 -8C12 40 8 80 2 110M-18 30H38M-18 66H36M-18 112H12M-18 154H14M-18 194H16" stroke="${P.plaid}" stroke-width="4" fill="none" opacity=".75"/></g>`; }
    return s + line('M-36 -18H226', 7) + R(-20, 214, 230, 18, P.wood);
  };
  const cal = (d, done) => { // 200×250
    const wk = $t.wk[d.getDay()];
    return R(0, 0, 200, 240, P.paper, 3.6, 6, 6) + `<path d="M6 4L198 3L198 52L6 53Z" fill="${P.red}"/>` + [34, 76, 118, 160].map(x => line(`M${x} -12V14`, 5)).join('') + line('M100 -50L60 -8M100 -50L140 -8', 2.4) + `<circle cx="100" cy="-52" r="5" fill="${P.ink}"/><text x="100" y="38" font-size="27" text-anchor="middle" fill="#fff6e0">${$t`${d.getMonth() + 1} 月　星期${wk}`}</text><text x="100" y="158" font-size="112" text-anchor="middle" fill="#33231d" class="num">${d.getDate()}</text>` + (done ? `<g opacity=".88">${paw(150, 138, 1.5, P.red, 14)}</g>` : '');
  };
  const shelf = n => { // 300×170
    const c = ['#cf3f35', '#3f7f86', '#f0a13a', '#6f5a94', '#86a95a', '#d9705f', '#3a4a70', '#e6bd4a', '#8a4a2c', '#5f9a8f', '#b85a7d', '#43536b'], H = [118, 104, 124, 96, 112, 122, 100, 116, 108, 126, 98, 114]; let s = '', x = 12;
    for (let i = 0; i < 12; i++) { const w = 20 + (i * 7) % 5, h = H[i], lean = i === 11 ? 9 : 0; s += `<g transform="rotate(${lean} ${x} 140)">${R(x, 140 - h, w, h, c[i], 2.8, 2, 2)}<path d="M${x + 5} ${154 - h}H${x + w - 5}M${x + 5} ${160 - h}H${x + w - 5}" stroke="#fff6e0" stroke-width="2.400"/>${n[i] ? paw(x + w / 2 + 1, 112, .42, '#fff6e0') : ''}</g>`; x += w + 1.5; }
    return s + R(-6, 142, 318, 16, P.wood) + line('M20 160L34 186M286 160L272 186', 4);
  };
  const chart = bars => R(0, 0, 130, 170, P.paper, 3.2, 5, 5) + `<path d="M48 -10H84V10H48Z" fill="#f0d9a0" opacity=".9" transform="rotate(-4 66 0)"/>` + line('M18 142H114', 2.6) + bars.map((h, i) => `<path d="M${24 + i * 18} 141V${141 - 14 - h * 88}" stroke="${['#3f7f86', '#cf3f35', '#f0a13a', '#3f7f86', '#6f5a94'][i]}" stroke-width="11"/>`).join('');
  const door = () => R(0, 0, 190, 400, P.door, 4) + line('M22 24H168V168H22ZM22 200H168V372H22Z', 2.6) + hatch(26, 210, 110, 150, 7) + `<circle cx="164" cy="214" r="9" fill="#e6bd4a"/>` + line('M155 214A9 9 0 1 1 173 214A9 9 0 1 1 155 214', 2.6)
    + line('M95 40V60', 6) + `<path d="M95 62C60 100 70 190 100 208C128 222 138 180 112 166C84 154 74 214 96 262" fill="none" stroke="${P.red}" stroke-width="8" stroke-linecap="round"/>` + line('M95 62C60 100 70 190 100 208C128 222 138 180 112 166', 1.6) + K('M84 262C84 250 108 250 108 262V282C108 292 84 292 84 282Z', '#c9c4cf', 2.6, 2, 2);
  const sofa = () => { // 430×300，被抓花的扶手
    let fr = ''; for (let i = 0; i < 17; i++) { const y = 96 + i * 11; fr += `M${402 + (i % 3) * 3} ${y}l${16 + (i * 5) % 12} ${(i % 2 ? 7 : -4)}`; }
    return K('M6 290C0 200 -2 90 20 40C60 22 300 18 344 34C366 90 360 200 356 290Z', P.sofa2) + K('M-10 176C60 160 280 160 350 176L352 250H-10Z', P.sofa) + K('M330 92C350 70 396 72 406 96C414 150 412 230 404 296H334C326 230 324 150 330 92Z', P.sofa) + line(fr, 2) + line('M372 120L362 170M384 124L372 184M394 130L386 178M358 200L350 236M370 204L360 244', 2.6) + hatch(20, 190, 280, 46, 11) + K('M40 54C90 44 150 46 190 52C198 100 206 150 190 196C140 204 80 206 30 190C26 150 30 100 40 54Z', P.navy) + `<path d="M62 60C58 110 66 150 60 194M100 56C108 110 96 150 106 198M146 56C140 100 154 150 148 198" stroke="#fff" stroke-opacity=".16" stroke-width="5" fill="none"/>`;
  };
  const table = cont => { // 340×170
    return line('M44 96L30 168M300 96L314 168M70 104V150M276 104V150', 9) + K('M-4 62L46 8H296L346 62V92H-4Z', P.wood) + line('M-2 62H344', 3) + `<path d="M40 40H150M190 28H280M220 50H318" stroke="${P.wood2}" stroke-width="3" opacity=".6"/>`
      + K('M96 50L118 4L172 8L228 2L254 46L176 54Z', P.paper, 3, 3, 3) + line('M172 8L176 54', 2.4) + `<path d="M124 14L160 16M118 24L162 26M113 34L164 36M134 10L126 44M148 11L143 46M190 14L226 11M192 24L232 21M194 35L238 32M204 9L209 46M217 8L224 44" stroke="#3f5a78" stroke-width="1.800"/>` + (cont ? `<path d="M128 22l5 8M146 32q6 -6 4 6M200 18q7 2 0 9M214 30v9" stroke="#33231d" stroke-width="2.200" fill="none"/>` : '') + K('M244 40L292 18L297 24L250 47L240 49Z', '#f0a13a', 2.4, 1, 1) + `<path d="M292 18L297 24L303 20L299 14Z" fill="#e58f8b"/>`;
  };
  const timer = () => K('M0 44A38 38 0 1 1 76 44A38 38 0 1 1 0 44Z', P.red, 3.4, 3, 3) + `<circle cx="38" cy="44" r="26" fill="${P.paper}"/>` + line('M12 44A26 26 0 1 1 64 44A26 26 0 1 1 12 44M38 44V26M38 44L50 50', 2.8) + line('M12 14C2 12 -2 20 4 28M64 14C74 12 78 20 72 28M14 76L6 88M62 76L70 88M38 4V-6', 5);
  const fan = () => { // 160×330 綠框電風扇
    let w = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; w += `M${80 + 14 * Math.cos(a)} ${80 + 14 * Math.sin(a)}Q${80 + 44 * Math.cos(a + .25)} ${80 + 44 * Math.sin(a + .25)} ${80 + 72 * Math.cos(a + .1)} ${80 + 72 * Math.sin(a + .1)}`; }
    const bl = [0, 120, 240].map(r => `<path d="M80 80C60 60 60 24 84 16C108 24 104 58 80 80Z" fill="#cfe6e2" opacity=".85" transform="rotate(${r} 80 80)"/>`).join('');
    return line('M80 160V296', 11) + `<path d="M80 160V296" stroke="#f3efe2" stroke-width="5"/>` + K('M20 300C20 284 140 284 140 300C142 320 18 320 20 300Z', '#f3efe2') + `<circle cx="80" cy="80" r="74" fill="#fff" opacity=".35"/><g class="blades">${bl}</g>` + `<circle cx="80" cy="80" r="76" fill="none" stroke="${P.green}" stroke-width="10"/>` + line(w, 1.6) + line('M-2 80A82 82 0 1 1 162 80A82 82 0 1 1 -2 80', 3) + `<circle cx="80" cy="80" r="13" fill="${P.green}"/>` + line('M67 80A13 13 0 1 1 93 80A13 13 0 1 1 67 80', 2.6);
  };
  const floor = (w, h, y) => { let s = ''; for (let i = -14; i < 26; i++) s += `M${i * 130} ${h}L${w * .5 + (i * 130 - w * .5) * .42} ${y}`; for (const k of [.12, .32, .62]) s += `M-900 ${y + (h - y) * k}H${w + 900}`; return `<path d="M-900 ${y}H${w + 900}V${h + 600}H-900Z" fill="${P.floor}"/><path d="${s}" stroke="${P.tile}" stroke-width="3" fill="none" opacity=".8"/>` + `<path d="M-900 ${y - 14}H${w + 900}V${y}H-900Z" fill="${P.wood}"/>` + line(`M-900 ${y - 14}H${w + 900}M-900 ${y}H${w + 900}`, 3); };
  const wallTex = (w, y) => { let s = ''; for (let i = 0; i < 90; i++) { const a = (i * 197) % (w + 1200) - 600, b = (i * 83) % (y - 40) + 10; s += `M${a} ${b}l${14 + i % 9} ${-9 - i % 5}`; } return `<path d="${s}" stroke="${P.wall2}" stroke-width="5" stroke-linecap="round" fill="none"/>`; };
  const pet = (k, name, svg, x, y, w, h) => `<g class="pet" data-a="poke" data-k="${k}" role="button" tabindex="0" aria-label="${$t`摸摸${name}`}"><g filter="url(#rough2)">${svg.replace(/<svg class="[^"]*"/, `<svg x="${x}" y="${y}" width="${w}" height="${h}"`)}</g></g>`;

  /* tall：手機直式構圖 */
  window.SCENE = (o) => {
    P = o.night ? NIGHT : DAY; const A = window.ART, m = o.night ? { f: 'ok', r: 'sleep', d: 'ok' } : { f: o.done ? 'happy' : 'ok', r: 'ok', d: o.done ? 'happy' : 'ok' };
    const defs = `<defs><filter id="rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" xChannelSelector="R" yChannelSelector="G" scale="7"/></filter><filter id="rough2" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" xChannelSelector="R" yChannelSelector="G" scale="3.500"/></filter></defs>`;
    const L = {
      cal: (x, y, k, t) => link('daily', $t`今天的題目，${o.lv}${o.done ? $t`，已完成` : ''}`, g(x, y, k, cal(o.date, o.done)), tag(x + 100 * k, y + 196 * k, o.done ? $t`今天寫完了` : o.cur ? $t`繼續今天的題目` : $t`今天的題目`, t, -3, o.done ? o.done : o.lv + (o.streak ? $t`，連續 ${o.streak} 天` : ''))),
      shelf: (x, y, k, t) => link('learn', $t`課程，十二種技巧`, g(x, y, k, shelf(o.books)), tag(x + 150 * k, y + 166 * k, $t`課程：十二種技巧`, t, 1.5, o.next)),
      chart: (x, y, k, t) => link('stats', $t`紀錄`, g(x, y, k, `<g transform="rotate(3)">${chart(o.bars)}</g>`), tag(x + 62 * k, y + 176 * k, $t`紀錄`, t, 3)),
      door: (x, y, k, t, ty = 300) => link('race', $t`比賽`, g(x, y, k, door()), tag(x + 95 * k, y + ty * k, $t`出門比賽`, t, -4)),
      table: (x, y, k, t) => link('play', o.cont ? $t`繼續上次的題目` : $t`解題`, g(x, y, k, table(o.cont)), tag(x + 160 * k, y + 108 * k, o.cont ? $t`繼續上次那題` : $t`自己選一題`, t, -1.5, o.cont || '')),
      timer: (x, y, k, t) => link('sprint', $t`60 秒快眼`, g(x, y, k, timer()), tag(x + 38 * k, y - 46 * k, $t`60 秒快眼`, t, 4))
    };
    const bg = (w, h, y) => `<rect x="-900" y="-600" width="${w + 1800}" height="${h + 600}" fill="${P.wall}"/>${wallTex(w, y)}${floor(w, h, y)}`, glow = (x, y, r) => o.night ? `<defs><radialGradient id="lg"><stop offset="0" stop-color="#ffdf8a" stop-opacity=".55"/><stop offset="1" stop-color="#ffdf8a" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${r}" fill="url(#lg)"/>` : '';
    if (!o.tall) return `<svg viewBox="0 0 1280 720" role="group" aria-label="${$t`三隻的家`}">${defs}${bg(1280, 720, 486)}${glow(620, 250, 420)}<g filter="url(#rough)">${g(64, 66, 1, win(o.night))}</g>
      ${L.cal(336, 92, 1, 25)}${L.shelf(590, 84, .98, 23)}${L.chart(930, 96, .9, 22)}${L.door(1058, 92, .98, 26, 6)}
      ${pet('d', 'didi', A.sit(4, m.d), 108, 108, 128, 175)}
      <g filter="url(#rough)"><path d="M10 700H420L440 640H0Z" fill="${P.shade}"/></g>${pet('r', 'rayray', A.peek(1, m.r), 216, 311, 134, 155)}<g filter="url(#rough)">${g(-14, 420, 1, sofa())}</g>
      
      <ellipse cx="650" cy="668" rx="200" ry="16" fill="${P.shade}"/>${L.table(474, 496, 1, 24)}${L.timer(760, 474, .8, 21)}
      <g filter="url(#rough)"><ellipse cx="1176" cy="704" rx="80" ry="12" fill="${P.shade}"/>${g(1098, 384, .98, fan())}</g>
      <ellipse cx="974" cy="652" rx="140" ry="18" fill="${P.shade}"/>${pet('f', $t`巴福柔`, A.sit(0, m.f), 838, 292, 269, 368)}</svg>`;
    return `<svg viewBox="0 0 640 1010" role="group" aria-label="${$t`三隻的家`}">${defs}${bg(640, 1010, 640)}${glow(340, 340, 360)}<g filter="url(#rough)">${g(44, 52, .84, win(o.night))}</g>
      ${L.cal(262, 72, .98, 27)}${L.chart(494, 60, .86, 26)}${pet('d', 'didi', A.sit(4, m.d), 72, 72, 120, 164)}
      ${L.shelf(206, 330, .74, 25)}${L.door(466, 286, .86, 28, 6)}
      ${pet('r', 'rayray', A.peek(1, m.r), 38, 466, 134, 155)}<g filter="url(#rough)">${g(-120, 580, .8, sofa())}</g>
      
      <ellipse cx="196" cy="972" rx="186" ry="15" fill="${P.shade}"/>${L.table(34, 806, .98, 27)}${L.timer(284, 776, .74, 25)}
      <ellipse cx="514" cy="984" rx="128" ry="16" fill="${P.shade}"/>${pet('f', $t`巴福柔`, A.sit(0, m.f), 388, 648, 250, 342)}</svg>`;
  };
})();
