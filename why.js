/* 課程的「原理」：每課一張小示意圖，一步步講為什麼這招成立；
   後八課另外在示範盤面上一步步做假設（walk）。app.js 的 vLesson 會用到。 */
(() => {
  const S = window.SDK, at = (r, c) => r * 9 + c;
  const ALL = [...Array(81).keys()], R = r => ALL.filter(i => (i / 9 | 0) === r), C = c => ALL.filter(i => i % 9 === c);
  const BX = b => ALL.filter(i => ((i / 27) | 0) * 3 + (((i % 9) / 3) | 0) === b);

  /* 小圖：9×9 示意盤面。
     rows/cols/boxes：淡淡標出的線或宮；g：題目給的數字；c：筆記（小字）；mark：標上字母的格子；
     yes：假設是答案的格子（陣列就用 o.d，物件就寫各自的數字）；no：不是答案的格子；x：刪掉候選數的格子；del：候選數被刪過的格子 */
  function mini(o) {
    const z = 22, W = z * 9, xy = i => [i % 9 * z, Math.floor(i / 9) * z], yes = Array.isArray(o.yes) ? Object.fromEntries(o.yes.map(i => [i, o.d])) : o.yes || {};
    let h = `<svg class="mini" viewBox="-1 -1 ${W + 2} ${W + 2}" role="img" aria-label="${$t`示意圖`}">`;
    for (const r of o.rows || []) h += `<rect x="0" y="${r * z}" width="${W}" height="${z}" class="mr"/>`;
    for (const c of o.cols || []) h += `<rect x="${c * z}" y="0" width="${z}" height="${W}" class="mc"/>`;
    for (const b of o.boxes || []) h += `<rect x="${b % 3 * 3 * z}" y="${(b / 3 | 0) * 3 * z}" width="${3 * z}" height="${3 * z}" class="mr"/>`;
    for (const i of o.del || []) { const [x, y] = xy(i); h += `<rect x="${x}" y="${y}" width="${z}" height="${z}" class="md"/>`; }
    for (let k = 0; k <= 9; k++) h += `<path d="M${k * z} 0V${W}M0 ${k * z}H${W}" stroke-width="${k % 3 ? .6 : 1.8}" class="ml"/>`;
    for (const [i, d] of Object.entries(o.g || {})) { const [x, y] = xy(+i); h += `<text x="${x + z / 2}" y="${y + z / 2 + 5.5}" class="mg">${d}</text>`; }
    for (const [i, t] of Object.entries(o.c || {})) { if (yes[i] !== undefined) continue; const [x, y] = xy(+i); h += `<text x="${x + z / 2}" y="${y + z / 2 + 3.5}" class="mcn${String(t).length > 3 ? ' sm' : ''}">${t}</text>`; }
    for (const i of new Set([...Object.keys(o.mark || {}), ...Object.keys(yes)].map(Number))) {
      const [x, y] = xy(i), no = (o.no || []).includes(i), v = yes[i];
      h += `<rect x="${x + 2}" y="${y + 2}" width="${z - 4}" height="${z - 4}" rx="5" class="${v !== undefined ? 'my' : no ? 'mn' : 'mk'}"/>`;
      if (v !== undefined || o.mark?.[i]) h += `<text x="${x + z / 2}" y="${y + z / 2 + 5}" class="mt">${v !== undefined ? v : o.mark[i]}</text>`;
    }
    for (const i of o.no || []) if (!(o.mark || {})[i] && yes[i] === undefined) { const [x, y] = xy(i); h += `<rect x="${x + 2}" y="${y + 2}" width="${z - 4}" height="${z - 4}" rx="5" class="mn"/>`; }
    for (const i of [...(o.no || []), ...(o.x || [])]) { const [x, y] = xy(i), s = (o.no || []).includes(i) ? 5 : 6; h += `<path d="M${x + s} ${y + s}L${x + z - s} ${y + z - s}${(o.x || []).includes(i) ? `M${x + z - s} ${y + s}L${x + s} ${y + z - s}` : ''}" class="mx"/>`; }
    return h + '</svg>';
  }

  /* ---------- 原理卡：每課的示意圖和步驟 ---------- */
  const CARD = {
    fh: (() => {
      const g = { [at(4, 0)]: 3, [at(4, 1)]: 8, [at(4, 2)]: 1, [at(4, 3)]: 9, [at(4, 5)]: 2, [at(4, 6)]: 7, [at(4, 7)]: 4, [at(4, 8)]: 5 }, e = at(4, 4);
      return {
        steps: [
          { t: $t`第 5 列已經有 8 個數字，只剩一個空格。`, b: { rows: [4], g, mark: { [e]: '?' } } },
          { t: $t`每一列都要剛好有 1 到 9。數一數：1、2、3、4、5、7、8、9 都有了，只缺 6，所以空格一定是 6。`, b: { rows: [4], g, yes: { [e]: 6 } } }
        ],
        myth: [$t`列、行、宮都可以用，看哪裡最滿就先看哪裡。`, $t`填完一格以後，同一行或同一宮常常也會變成只剩一格。`]
      };
    })(),
    hb: (() => {
      const d = 5, g = { [at(0, 6)]: 5, [at(2, 4)]: 5, [at(7, 0)]: 5, [at(1, 1)]: 8, [at(0, 2)]: 4, [at(2, 0)]: 9 }, box = BX(0).filter(i => !g[i]), t = at(1, 2);
      return {
        steps: [
          { t: $t`看左上宮：這一宮還沒有 ${d}，${d} 會在哪一格？`, b: { boxes: [0], g } },
          { t: $t`第 1 列已經有 ${d}，所以這一列在宮裡的空格都不能放 ${d}；第 3 列也一樣。`, b: { rows: [0, 2], g, no: box.filter(i => (i / 9 | 0) !== 1) } },
          { t: $t`第 1 行也有 ${d}，又擋掉一格。整個宮只剩一格沒被擋到，${d} 就放這裡。`, b: { cols: [0], g, no: box.filter(i => i !== t), yes: { [t]: d } } }
        ],
        myth: [$t`擋住空格的是宮外面、同一列或同一行上的同一個數字。`, $t`一個數字會擋掉一整條線，不只一格。`, $t`宮裡已經有這個數字，就不用再找了。`]
      };
    })(),
    hl: (() => {
      const d = 3, g = { [at(4, 0)]: 6, [at(4, 2)]: 1, [at(4, 3)]: 9, [at(4, 5)]: 8, [at(4, 6)]: 2, [at(4, 8)]: 5, [at(1, 1)]: 3, [at(3, 3)]: 3 };
      return {
        steps: [
          { t: $t`看第 5 列：還有三個空格，${d} 要放哪一格？`, b: { rows: [4], g } },
          { t: $t`第 2 行已經有 ${d}，擋掉左邊的空格；中間宮也已經有 ${d}，擋掉中間的空格。`, b: { rows: [4], cols: [1], boxes: [4], g, no: [at(4, 1), at(4, 4)] } },
          { t: $t`第 5 列只剩一格能放 ${d}。`, b: { rows: [4], g, no: [at(4, 1), at(4, 4)], yes: { [at(4, 7)]: d } } }
        ],
        myth: [$t`每個空格要檢查兩件事：它所在的另一條線，和它所在的宮。`, $t`宮摒除找不到時，再換成看整列或整行。`]
      };
    })(),
    ns: (() => {
      const e = at(4, 4), row = { [at(4, 0)]: 1, [at(4, 2)]: 2, [at(4, 7)]: 4 }, col = { [at(0, 4)]: 5, [at(2, 4)]: 7, [at(8, 4)]: 9 }, box = { [at(3, 3)]: 3, [at(5, 5)]: 8 };
      return {
        steps: [
          { t: $t`看中間這一格。它的同一列有 1、2、4。`, b: { rows: [4], g: row, mark: { [e]: '?' } } },
          { t: $t`同一行有 5、7、9，同一宮有 3、8。`, b: { rows: [4], cols: [4], boxes: [4], g: { ...row, ...col, ...box }, mark: { [e]: '?' } } },
          { t: $t`1 到 9 裡，除了 6 以外都已經出現在它看得到的地方，所以這一格只能是 6。`, b: { g: { ...row, ...col, ...box }, yes: { [e]: 6 } } }
        ],
        myth: [$t`要同時看列、行、宮三個地方，少看一個就會數錯。`, $t`寫筆記時，候選數只剩一個的格子就是這一招。`]
      };
    })(),
    pt: (() => {
      const d = 4, two = { [at(4, 3)]: d, [at(4, 5)]: d }, rest = R(4).filter(i => i % 9 < 3 || i % 9 > 5);
      return {
        steps: [
          { t: $t`中間宮的 ${d}，筆記上只剩這兩格可以放。`, b: { boxes: [4], c: two, mark: { [at(4, 3)]: 'A', [at(4, 5)]: 'B' } } },
          { t: $t`中間宮一定要有一個 ${d}，所以 ${d} 一定是 A 或 B。A、B 剛好都在第 5 列。`, b: { rows: [4], c: two, mark: { [at(4, 3)]: 'A', [at(4, 5)]: 'B' } } },
          { t: $t`不管是 A 還是 B，第 5 列的 ${d} 都已經在中間宮用掉了。所以第 5 列宮外面的格子都不能是 ${d}，可以刪掉。`, b: { rows: [4], mark: { [at(4, 3)]: 'A', [at(4, 5)]: 'B' }, x: rest } }
        ],
        myth: [$t`反過來也成立：一列（或一行）的某個數字全部擠在同一宮，那一宮的其他格子就可以刪掉它。`, $t`這一招是刪筆記，不是直接填數字。`, $t`如果宮裡只剩一格，那就是宮摒除，可以直接填。`]
      };
    })(),
    np: (() => {
      const a = at(0, 1), b = at(0, 5), o1 = at(0, 3), o2 = at(0, 7), mark = { [a]: 'A', [b]: 'B' }, c = { [a]: 27, [b]: 27, [o1]: 257, [o2]: 279 };
      return {
        steps: [
          { t: $t`第 1 列有兩格，筆記都只剩 2 和 7。`, b: { rows: [0], c, mark } },
          { t: $t`情況一：A 是 2。那 B 只剩 7。`, b: { rows: [0], c, yes: { [a]: 2, [b]: 7 } } },
          { t: $t`情況二：A 是 7。那 B 只剩 2。`, b: { rows: [0], c, yes: { [a]: 7, [b]: 2 } } },
          { t: $t`不管哪一種，2 和 7 都被 A、B 用掉了，第 1 列其他格子就不能再放 2 或 7，刪掉後只剩 5 和 9。`, b: { rows: [0], c: { ...c, [o1]: 5, [o2]: 9 }, mark, del: [o1, o2] } }
        ],
        myth: [$t`兩格的筆記要完全一樣，而且只有這兩個數字。`, $t`兩格要在同一列、同一行或同一宮；如果也在同一宮，宮裡其他格子也可以刪。`, $t`這時還不知道誰是 2、誰是 7，所以 A、B 先不填。`]
      };
    })(),
    hp: (() => {
      const a = at(0, 0), b = at(2, 1), mark = { [a]: 'A', [b]: 'B' }, c = { [a]: 1368, [b]: 3589, [at(0, 2)]: 16, [at(1, 1)]: 159, [at(2, 2)]: 69 };
      return {
        steps: [
          { t: $t`看左上宮的 3 和 8：整個宮裡，3 只能放在 A、B；8 也只能放在 A、B。`, b: { boxes: [0], c, mark } },
          { t: $t`3 和 8 都一定要在這一宮出現一次，只有 A、B 兩格可以放，所以一定是一格放 3、一格放 8。`, b: { boxes: [0], c, yes: { [a]: 3, [b]: 8 } } },
          { t: $t`A、B 已經被 3 和 8 佔走，不可能再放別的數字。A、B 筆記裡的其他數字（1、6、5、9）都可以刪掉。`, b: { boxes: [0], c: { ...c, [a]: 38, [b]: 38 }, mark, del: [a, b] } }
        ],
        myth: [$t`隱性數對要看「數字能放在哪裡」，不是看格子的筆記。`, $t`刪的是這兩格裡的其他數字，同一區的其他格子不受影響。`, $t`刪完以後，這兩格就變成一般的數對。`]
      };
    })(),
    nt: (() => {
      const a = at(6, 0), b = at(6, 3), e = at(6, 6), o = at(6, 8), o2 = at(6, 4), mark = { [a]: 'A', [b]: 'B', [e]: 'C' }, c = { [a]: 12, [b]: 23, [e]: 13, [o]: 1349, [o2]: 25 };
      return {
        steps: [
          { t: $t`第 7 列有三格，筆記分別是 12、23、13。合起來只有 1、2、3 三個數字。`, b: { rows: [6], c, mark } },
          { t: $t`三格要填三個不同的數字，又只能從 1、2、3 裡選，所以 1、2、3 剛好各用掉一格。例如 A=1、B=2、C=3，或 A=2、B=3、C=1。`, b: { rows: [6], c, yes: { [a]: 1, [b]: 2, [e]: 3 } } },
          { t: $t`不管怎麼分，1、2、3 都被這三格用掉了。第 7 列其他格子的 1、2、3 可以刪掉。`, b: { rows: [6], c: { ...c, [o]: 49, [o2]: 5 }, mark, del: [o, o2] } }
        ],
        myth: [$t`不用每格都有三個數字，12、23、13 這種也算。`, $t`三格合起來必須剛好三個數字，多一個就不成立。`, $t`四格合起來四個數字也是同樣的道理（四數組）。`]
      };
    })(),
    xw: (() => {
      const A = at(1, 2), B = at(1, 6), C2 = at(7, 2), D = at(7, 6), mark = { [A]: 'A', [B]: 'B', [C2]: 'C', [D]: 'D' }, d = 7;
      const rest = [...C(2), ...C(6)].filter(i => !mark[i]);
      return {
        steps: [
          { t: $t`先看數字 ${d}。第 2 列的 ${d} 只剩兩個位置：A、B。第 8 列也只剩兩個：C、D。而且 A 和 C 在同一行，B 和 D 在同一行，四格剛好排成長方形。`, b: { rows: [1, 7], mark, d } },
          { t: $t`情況一：假設 A 是 ${d}。第 2 列已經有 ${d}，B 就不能再是 ${d}。第 3 行也已經有 ${d}（就是 A），所以 C 不能是 ${d}。第 8 列的 ${d} 只剩 D。`, b: { rows: [1, 7], mark, d, yes: [A, D], no: [B, C2] } },
          { t: $t`情況二：假設 B 是 ${d}。同樣的推理：A 不是、D 不是，第 8 列的 ${d} 只能在 C。`, b: { rows: [1, 7], mark, d, yes: [B, C2], no: [A, D] } },
          { t: $t`比較兩種情況：不管是哪一種，第 3 行都有一個 ${d}（A 或 C），第 7 行也都有一個 ${d}（B 或 D），而且都在這四格裡。`, b: { cols: [2, 6], mark, d } },
          { t: $t`所以第 3 行、第 7 行的其他格子，都不可能再是 ${d}，可以把候選數 ${d} 刪掉。我們還不知道是哪一種情況，所以 A～D 先不填，只刪別的格子。`, b: { cols: [2, 6], mark, d, x: rest } }
        ],
        myth: [$t`X-Wing 只能刪候選數，不能直接填答案，因為還不知道是 A、D 還是 B、C。`, $t`兩列都要「只剩兩個位置」。有一列多出第三個位置，推理就不成立了（三條線的版本是劍魚）。`, $t`也可以反過來看兩行：兩行的數字都只剩兩個位置並對齊時，刪的是那兩列的其他格子。`]
      };
    })(),
    sk: (() => {
      const d = 4, A = at(1, 1), B = at(1, 6), C2 = at(7, 1), D = at(7, 7), mark = { [A]: 'A', [B]: 'B', [C2]: 'C', [D]: 'D' };
      const both = [at(0, 7), at(1, 7), at(2, 7), at(6, 6), at(7, 6), at(8, 6)];
      return {
        steps: [
          { t: $t`看數字 ${d}。第 2 列的 ${d} 只剩 A、B；第 8 列的 ${d} 只剩 C、D。A 和 C 在同一行對齊，B 和 D 沒有對齊。`, b: { rows: [1, 7], mark, d } },
          { t: $t`情況一：A 是 ${d}。C 和 A 同一行，C 就不是 ${d}，第 8 列的 ${d} 只能在 D。`, b: { rows: [1, 7], mark, d, yes: [A, D], no: [B, C2] } },
          { t: $t`情況二：A 不是 ${d}。第 2 列的 ${d} 就只能在 B。`, b: { rows: [1, 7], mark, d, yes: [B], no: [A] } },
          { t: $t`不管哪一種，B 和 D 至少有一格是 ${d}。同時看得到 B 和 D 的格子（打叉），一定會跟其中一格撞到，所以不能是 ${d}。`, b: { mark, d, x: both } }
        ],
        myth: [$t`B 和 D 不一定只有一格是答案，也可能兩格都是。`, $t`要刪的是「同時看得到 B 和 D」的格子，只看得到其中一格的不能刪。`, $t`A、C 對齊的那一端最多只有一格是答案。`]
      };
    })(),
    xy: (() => {
      const P = at(4, 4), A = at(4, 7), B = at(1, 4), T = at(1, 7), mark = { [P]: 'P', [A]: 'A', [B]: 'B' }, c = { [P]: 12, [A]: 13, [B]: 23, [T]: 349 };
      return {
        steps: [
          { t: $t`中心 P 只能是 1 或 2。翼 A 是 1 或 3，和 P 同一列；翼 B 是 2 或 3，和 P 同一行。`, b: { rows: [4], cols: [4], c, mark } },
          { t: $t`情況一：P 是 1。A 和 P 同一列，不能也是 1，所以 A 是 3。`, b: { c, yes: { [P]: 1, [A]: 3 }, mark } },
          { t: $t`情況二：P 是 2。B 和 P 同一行，不能也是 2，所以 B 是 3。`, b: { c, yes: { [P]: 2, [B]: 3 }, mark } },
          { t: $t`不管 P 是哪一個，A 或 B 一定有一格是 3。同時看得到 A 和 B 的格子，就不能是 3，可以刪掉。`, b: { rows: [1], cols: [7], c: { ...c, [T]: 49 }, mark, del: [T] } }
        ],
        myth: [$t`三格都只能剛好有兩個候選數。`, $t`兩翼只要都看得到中心，兩翼之間不用互相看得到。`, $t`要刪的數字是兩翼共有、中心沒有的那一個。`]
      };
    })(),
    sf: (() => {
      const d = 6, cells = [at(1, 1), at(1, 4), at(4, 4), at(4, 7), at(7, 1), at(7, 7)], mark = Object.fromEntries(cells.map(i => [i, '·']));
      const rest = [...C(1), ...C(4), ...C(7)].filter(i => !cells.includes(i));
      return {
        steps: [
          { t: $t`看數字 ${d}。第 2、5、8 列的 ${d} 都只剩兩個位置，而且全部落在第 2、5、8 行上。`, b: { rows: [1, 4, 7], mark, d } },
          { t: $t`三列各要放一個 ${d}，而且同一行不能有兩個 ${d}。所以這三個 ${d} 會把第 2、5、8 行各用掉一個，例如這樣。`, b: { cols: [1, 4, 7], mark, d, yes: [at(1, 1), at(4, 4), at(7, 7)] } },
          { t: $t`換一種放法也一樣，三行都會各用掉一個 ${d}。所以第 2、5、8 行的其他格子都不能是 ${d}。`, b: { cols: [1, 4, 7], mark, d, x: rest } }
        ],
        myth: [$t`每條線可以只有兩個位置，不一定要三個。`, $t`三條線的位置合起來要剛好落在三條線上。`, $t`兩條線的版本就是 X-Wing。`]
      };
    })()
  };

  /* ---------- 示範盤面上的逐步假設（後八課） ---------- */
  const has = (c, i, d) => !!(c[i] & S.bit(d));
  function walk(s, P) {
    const c = P.c, N = i => S.cname(i), L = a => S.list(a), d = s.digits[0];
    const E = new Set(s.elim.map(e => e[0] * 10 + e[1]));
    /* o：put 假設填的數字 {格子: 數字}；bad 不能放的格子；hi 主角格子；area 範圍；cov 要刪的範圍；cross 打叉的候選數；mark 圈起來的候選數 */
    const paint = o => {
      const put = o.put || {}, bad = new Set(o.bad || []), hi = new Set(o.hi || s.cells), area = new Set((o.area || []).flatMap(u => S.UNITS[u])), cov = new Set((o.cov || []).flatMap(u => S.UNITS[u]));
      const ds = new Set(o.ds || s.digits);
      return {
        v: i => put[i] || 0,
        cls: i => put[i] ? 'pk' : bad.has(i) ? 'hb' : hi.has(i) ? 'hp' : cov.has(i) ? 'hv' : area.has(i) ? 'hu' : '',
        nc: (i, x) => o.cross === 'elim' && E.has(i * 10 + x) ? 'x' : (o.crossD || []).some(([j, y]) => j === i && y === x) ? 'x' : hi.has(i) && ds.has(x) ? 'h' : ''
      };
    };
    const end = cov => ({ cov, cross: 'elim' });
    switch (s.t) {
      case 'pt': {
        const U = S.uname(s.units[0]), V = S.uname(s.covers[0]), [a, b] = s.cells;
        return [
          { t: $t`看${U}的 ${d}：筆記上只剩綠色這 ${s.cells.length} 格，而且它們都在${V}${s.covers[0] >= 18 ? $t`裡` : $t`上`}。`, p: paint({ area: s.units }) },
          { t: $t`${U}一定要有一個 ${d}。假設是${N(a)}：${V}的 ${d} 就用掉了，其他格子不能再是 ${d}。`, p: paint({ put: { [a]: d }, bad: s.cells.filter(i => i !== a), cov: s.covers, cross: 'elim' }) },
          { t: $t`假設是${N(b)}${s.cells.length > 2 ? $t`（或第三格）` : ''}，也一樣：${V}的 ${d} 還是落在這幾格裡。`, p: paint({ put: { [b]: d }, bad: s.cells.filter(i => i !== b), cov: s.covers, cross: 'elim' }) },
          { t: $t`不管 ${d} 在哪一格，${V}的其他格子都不能是 ${d}，打叉的候選數可以刪掉。`, p: paint(end(s.covers)) }
        ];
      }
      case 'np': {
        const [a, b] = s.cells, [x, y] = s.digits, U = L(s.units.map(S.uname));
        return [
          { t: $t`${N(a)}和${N(b)}的筆記都只剩 ${x}、${y}，而且都在${U}裡。`, p: paint({ area: s.units }) },
          { t: $t`假設${N(a)}是 ${x}，${N(b)}就只能是 ${y}。`, p: paint({ put: { [a]: x, [b]: y }, area: s.units }) },
          { t: $t`反過來，${N(a)}是 ${y}，${N(b)}就是 ${x}。`, p: paint({ put: { [a]: y, [b]: x }, area: s.units }) },
          { t: $t`兩種情況下，${x} 和 ${y} 都被這兩格用掉，${U}其他格子的 ${x}、${y}（打叉）可以刪掉。`, p: paint(end(s.units)) }
        ];
      }
      case 'nt': {
        const U = L(s.units.map(S.uname)), ds = s.digits, perms = [];
        (function go(k, used, cur) { if (k === 3) { perms.push(cur.slice()); return; } for (const x of ds) if (!used.has(x) && has(c, s.cells[k], x)) { used.add(x); cur.push(x); go(k + 1, used, cur); cur.pop(); used.delete(x); } })(0, new Set(), []);
        const put = p => Object.fromEntries(s.cells.map((i, k) => [i, p[k]]));
        return [
          { t: $t`${s.cells.map(N).join($t`、`)}三格的筆記合起來只有 ${L(ds)}。`, p: paint({ area: s.units }) },
          { t: $t`三格要填三個不同的數字，只能從 ${L(ds)} 選，所以這三個數字剛好各用掉一格，例如這樣。`, p: paint({ put: put(perms[0]), area: s.units }) },
          ...(perms[1] ? [{ t: $t`也可能是這樣分。不管怎麼分，三個數字都被這三格用掉了。`, p: paint({ put: put(perms[1]), area: s.units }) }] : []),
          { t: $t`所以${U}其他格子的 ${L(ds)}（打叉）可以刪掉。`, p: paint(end(s.units)) }
        ];
      }
      case 'hp': {
        const [a, b] = s.cells, [x, y] = s.digits, U = S.uname(s.units[0]);
        return [
          { t: $t`看${U}的 ${x} 和 ${y}：整個${U}裡，這兩個數字都只能放在${N(a)}和${N(b)}。`, p: paint({ area: s.units }) },
          { t: $t`${x} 和 ${y} 都一定要出現，只有這兩格能放，所以一格是 ${x}、一格是 ${y}。例如${N(a)}是 ${x}、${N(b)}是 ${y}。`, p: paint({ put: { [a]: x, [b]: y }, area: s.units }) },
          { t: $t`這兩格被 ${x}、${y} 佔走了，筆記裡的其他數字（打叉）都可以刪掉。`, p: paint({ cross: 'elim', area: s.units }) }
        ];
      }
      case 'xw': {
        const [a1, a2, b1, b2] = s.cells, U = s.units.map(S.uname), V = s.covers.map(S.uname), cv = i => S.uname(s.covers.find(u => S.UNITS[u].includes(i)));
        return [
          { t: $t`看${L(U)}裡的 ${d}：兩條線的 ${d} 都只剩兩個位置，而且對齊成長方形（綠色四格）。`, p: paint({ area: s.units }) },
          { t: $t`假設${N(a1)}是 ${d}：${N(a2)}就不是（同在${U[0]}），${N(b1)}也不是（同在${cv(a1)}）。${U[1]}的 ${d} 只剩${N(b2)}。`, p: paint({ put: { [a1]: d, [b2]: d }, bad: [a2, b1], area: s.units }) },
          { t: $t`換個假設，${N(a2)}是 ${d}：${N(a1)}就不是（同在${U[0]}），${N(b2)}也不是（同在${cv(a2)}）。${U[1]}的 ${d} 只剩${N(b1)}。`, p: paint({ put: { [a2]: d, [b1]: d }, bad: [a1, b2], area: s.units }) },
          { t: $t`兩種情況下，${L(V)}的 ${d} 都落在綠色四格裡。所以${L(V)}其他格子的 ${d}（打叉）可以刪掉。`, p: paint(end(s.covers)) }
        ];
      }
      case 'sk': {
        const [a, b, ta, tb] = s.cells, U = s.units.map(S.uname), V = S.uname(s.covers[0]);
        return [
          { t: $t`看${L(U)}裡的 ${d}：兩條線都只剩兩個位置。${N(a)}和${N(b)}在${V}對齊，${N(ta)}和${N(tb)}沒有對齊。`, p: paint({ area: s.units }) },
          { t: $t`假設${N(a)}是 ${d}：同在${V}的${N(b)}就不是，${U[1]}的 ${d} 只能在${N(tb)}。`, p: paint({ put: { [a]: d, [tb]: d }, bad: [b, ta], area: s.units }) },
          { t: $t`假設${N(a)}不是 ${d}：${U[0]}的 ${d} 就只能在${N(ta)}。`, p: paint({ put: { [ta]: d }, bad: [a], area: s.units }) },
          { t: $t`不管哪一種，${N(ta)}和${N(tb)}至少有一格是 ${d}。同時看得到這兩格的格子，${d}（打叉）可以刪掉。`, p: paint({ hi: [ta, tb], cross: 'elim' }) }
        ];
      }
      case 'xy': {
        const [p, a, b] = s.cells, [x, y] = s.pair, xa = S.digits(c[a] & c[p])[0], xb = S.digits(c[b] & c[p])[0];
        return [
          { t: $t`中心${N(p)}只能是 ${x} 或 ${y}。兩翼都看得到中心：${N(a)}是 ${L(S.digits(c[a]))}，${N(b)}是 ${L(S.digits(c[b]))}。`, p: paint({ ds: [x, y, d] }) },
          { t: $t`假設中心是 ${xa}：${N(a)}看得到中心，不能也是 ${xa}，所以${N(a)}是 ${d}。`, p: paint({ put: { [p]: xa, [a]: d }, ds: [x, y, d] }) },
          { t: $t`假設中心是 ${xb}：${N(b)}就不能是 ${xb}，所以${N(b)}是 ${d}。`, p: paint({ put: { [p]: xb, [b]: d }, ds: [x, y, d] }) },
          { t: $t`不管中心是哪一個，兩翼一定有一格是 ${d}。同時看得到${N(a)}和${N(b)}的格子，${d}（打叉）可以刪掉。`, p: paint({ hi: [a, b], cross: 'elim', ds: [d] }) }
        ];
      }
      case 'sf': {
        const U = s.units.map(S.uname), V = s.covers.map(S.uname), lines = s.units.map(u => s.cells.filter(i => S.UNITS[u].includes(i)));
        let pick = null; (function go(k, used, cur) { if (pick) return; if (k === 3) { pick = cur.slice(); return; } for (const i of lines[k]) { const cv = s.covers.find(u => S.UNITS[u].includes(i)); if (!used.has(cv)) { used.add(cv); cur.push(i); go(k + 1, used, cur); cur.pop(); used.delete(cv); } } })(0, new Set(), []);
        return [
          { t: $t`看${L(U)}裡的 ${d}：三條線的 ${d} 都只剩兩、三個位置，全部落在${L(V)}上。`, p: paint({ area: s.units }) },
          { t: $t`三條線各要放一個 ${d}，而且${s.covers[0] < 9 ? $t`同一列` : $t`同一行`}不能有兩個 ${d}。所以這三個 ${d} 會把${L(V)}各用掉一個，例如這樣。`, p: paint({ put: Object.fromEntries((pick || []).map(i => [i, d])), cov: s.covers }) },
          { t: $t`換一種放法也一樣。所以${L(V)}其他格子的 ${d}（打叉）可以刪掉。`, p: paint(end(s.covers)) }
        ];
      }
    }
    return null;
  }
  window.WHY = { mini, CARD, walk };
})();
