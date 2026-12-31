/* 比賽房間的即時語音（只用在獨立網站版）。
   聲音在玩家之間直接傳（WebRTC），不經過伺服器；連線前要交換的資訊走 net.js 的 signal。
   一間最多四人，每兩人一條連線。進房間時預設不開，要自己按「麥克風」才會要麥克風、開始聽到大家。
   app.js 每秒呼叫 VOICE.sync(房間)，換房間或離開房間時就把語音收掉。 */
(() => {
  const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
  const MAXP = 3, WAIT = 20000, TALK = .035;
  const rid = () => Math.random().toString(36).slice(2, 10);
  const esc = s => String(s).replace(/[&<>"']/g, m => '&#' + m.charCodeAt(0) + ';');
  const say = m => typeof toast === 'function' && toast(m);
  let rm = null, on = false, mic = null, muted = false, ctx = null, lvT = 0;
  const GUM = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } };
  let micBad = 0, micBadAt = 0, fixing = 0, lastFix = 0;
  const pool = []; // 按「開啟麥克風」時先準備好的播放元件：在按下去的當下先播一次，之後才不會被瀏覽器擋住自動播放
  const pcs = new Map(), pend = new Map(), fails = new Map(), retry = new Map(), hush = new Set(), talk = new Set();

  const meId = () => rm?.peers().find(p => p.isMe)?.peer || '';
  const inVoice = () => rm ? rm.peers().filter(p => !p.isMe && p.presence?.vc).sort((a, b) => a.peer < b.peer ? -1 : 1).slice(0, MAXP) : [];
  const nameOf = k => { const p = rm?.peers().find(x => x.peer === k)?.presence; return typeof p?.n === 'string' && p.n.trim() ? p.n.trim().slice(0, 12) : $t`朋友`; };

  /* ---------- 連線 ---------- */
  function mk(k, s) {
    const pc = new RTCPeerConnection({ iceServers: ICE }), c = { pc, s, q: pend.get(s) || [], el: null, at: Date.now() };
    pend.delete(s);
    pc.onicecandidate = e => { if (e.candidate && pcs.get(k) === c) rm?.signal(k, { t: 'c', s, c: e.candidate.toJSON() }); };
    pc.ontrack = e => hearTo(k, c, e.streams[0] || new MediaStream([e.track]));
    pc.onconnectionstatechange = () => {
      if (pcs.get(k) !== c) return; const st = pc.connectionState;
      if (st === 'connected') fails.delete(k);
      if (st === 'failed') { drop(k, true); }
      draw();
    };
    pcs.set(k, c); return c;
  }
  async function addMine(pc, tr) { const t = mic?.getAudioTracks()[0]; if (t) await tr.sender.replaceTrack(t); }
  async function call(k) {
    const c = mk(k, rid());
    try {
      const tr = c.pc.addTransceiver('audio', { direction: 'sendrecv' }); await addMine(c.pc, tr);
      await c.pc.setLocalDescription(await c.pc.createOffer());
      if (pcs.get(k) === c) rm.signal(k, { t: 'o', s: c.s, sdp: c.pc.localDescription.sdp });
    } catch (e) { drop(k, true); }
  }
  async function flush(c) { for (const x of c.q.splice(0)) try { await c.pc.addIceCandidate(x); } catch (e) { } }
  async function hearSig(r, f, d) {
    if (r !== rm || !on || typeof d.s !== 'string') return;
    const me = meId(), c = pcs.get(f);
    try {
      if (d.t === 'o' && typeof d.sdp === 'string' && f < me) { // 編號小的人負責打過來
        if (!inVoice().some(p => p.peer === f)) return;
        if (c) close(f); const n = mk(f, d.s);
        await n.pc.setRemoteDescription({ type: 'offer', sdp: d.sdp });
        const tr = n.pc.getTransceivers()[0]; if (tr) { tr.direction = 'sendrecv'; await addMine(n.pc, tr); }
        await n.pc.setLocalDescription(await n.pc.createAnswer());
        if (pcs.get(f) === n) { rm.signal(f, { t: 'a', s: n.s, sdp: n.pc.localDescription.sdp }); await flush(n); }
      } else if (d.t === 'a' && typeof d.sdp === 'string' && c && c.s === d.s && !c.pc.remoteDescription) {
        await c.pc.setRemoteDescription({ type: 'answer', sdp: d.sdp }); await flush(c);
      } else if (d.t === 'c' && d.c && typeof d.c === 'object') {
        if (c && c.s === d.s) { if (c.pc.remoteDescription) await c.pc.addIceCandidate(d.c); else c.q.push(d.c); }
        else { const a = pend.get(d.s) || []; if (a.length < 30) a.push(d.c); pend.set(d.s, a); if (pend.size > 20) pend.delete(pend.keys().next().value); }
      }
    } catch (e) { if (pcs.get(f)) drop(f, true); }
  }
  function close(k) {
    const c = pcs.get(k); if (!c) return; pcs.delete(k); talk.delete(k);
    try { c.pc.close(); } catch (e) { }
    if (c.el) { c.el.pause(); c.el.srcObject = null; c.el.remove(); }
  }
  // 連不上：稍等再試，連續失敗越多等越久
  function drop(k, bad) {
    close(k); if (!bad) return; const n = (fails.get(k) || 0) + 1; fails.set(k, n);
    retry.set(k, Date.now() + Math.min(30000, 3000 * n));
  }

  /* ---------- 聲音 ---------- */
  function hearTo(k, c, stream) {
    if (pcs.get(k) !== c) return;
    if (!c.el) c.el = pool.pop() || newEl();
    c.el.srcObject = stream; c.el.muted = hush.has(k); // 預先解鎖的元件是靜音的，這裡依照有沒有把他靜音來設定
    playEl(c);
  }
  function newEl() { const el = document.createElement('audio'); el.autoplay = true; el.setAttribute('playsinline', ''); el.hidden = true; document.body.append(el); return el; }
  function playEl(c) { c.el.play().then(() => { c.blocked = false; draw(); }, () => { if (c.el?.srcObject) { c.blocked = true; draw(); } }); }
  // 任何一次點擊都順便把被擋住的聲音播起來
  function unblock() { for (const c of pcs.values()) if (c.el?.srcObject && (c.blocked || c.el.paused)) playEl(c); }
  function meter(stream) {
    if (!ctx) return null;
    try { const src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser(); an.fftSize = 512; src.connect(an); return { src, an, buf: new Float32Array(an.fftSize) }; } catch (e) { return null; }
  }
  const loud = m => { if (!m) return 0; m.an.getFloatTimeDomainData(m.buf); let s = 0; for (const x of m.buf) s += x * x; return Math.sqrt(s / m.buf.length); };
  let myMeter = null;
  const remoteLevel = c => { try { const r = c.pc.getReceivers()[0]?.getSynchronizationSources?.()[0]; return r && (r.timestamp > 1e12 ? Date.now() : performance.now()) - r.timestamp < 500 ? r.audioLevel || 0 : 0; /* Chrome 給的是實際時間，Safari 給的是頁面時間 */ } catch (e) { return 0; } };
  function levels() {
    const now = new Set();
    if (myMeter && !muted && loud(myMeter) > TALK) now.add('me');
    for (const [k, c] of pcs) if (!hush.has(k) && remoteLevel(c) > .02) now.add(k);
    const a = [...now].sort().join(); if (a !== [...talk].sort().join()) { talk.clear(); now.forEach(x => talk.add(x)); draw(); }
  }

  /* ---------- 加入、離開 ---------- */
  async function join() {
    if (on || !rm) return; const r = rm;
    const gum = navigator.mediaDevices.getUserMedia(GUM); // 先要麥克風
    try { const C = window.AudioContext || window.webkitAudioContext; ctx = C ? new C() : null; ctx?.resume(); } catch (e) { ctx = null; }
    while (pool.length < MAXP) { const el = newEl(); el.muted = true; el.srcObject = new MediaStream(); el.play().catch(() => { }); pool.push(el); } // 在按下去的當下解鎖；先靜音，不影響錄音
    try { mic = await gum; watchMic(); } catch (e) { mic = null; say($t`沒拿到麥克風，你聽得到大家，但大家聽不到你`); }
    if (r !== rm) { mic?.getTracks().forEach(t => t.stop()); return; }
    on = true; muted = !mic; myMeter = mic ? meter(mic) : null;
    rm.presence({ vc: 1, mu: muted ? 1 : 0 }); lvT = setInterval(levels, 150); sync(rm);
  }
  function off(tell) {
    if (!on) return; on = false;
    for (const k of [...pcs.keys()]) close(k);
    mic?.getTracks().forEach(t => t.stop()); mic = null; myMeter = null; muted = false; micBad = 0; micBadAt = 0;
    clearInterval(lvT); talk.clear(); pend.clear(); fails.clear(); retry.clear();
    try { ctx?.close(); } catch (e) { } ctx = null;
    pool.splice(0).forEach(el => el.remove());
    if (tell) rm?.presence({ vc: null, mu: null, mx: null });
  }
  /* ---------- 自己的麥克風停掉了（iPhone 切 App、鎖屏、來電，或被別的程式佔用）：先自動接回，不行就請玩家點一下 ---------- */
  const micTrack = () => mic?.getAudioTracks()[0];
  const micOk = () => { const t = micTrack(); return !!t && t.readyState === 'live' && !t.muted; };
  function watchMic() { const t = micTrack(); if (!t) return; t.onended = () => checkMic(true); t.onmute = () => setTimeout(checkMic, 3000); t.onunmute = () => checkMic(); }
  function setBad(v) { if (!!micBad === v) return; micBad = v ? 1 : 0; rm?.presence({ mx: v ? 1 : null }); draw(); }
  async function fixMic(byTap) {
    if (fixing || !on || (!byTap && Date.now() - lastFix < 10000)) return; fixing = 1; lastFix = Date.now();
    try {
      const m = await navigator.mediaDevices.getUserMedia(GUM), t = m.getAudioTracks()[0];
      if (!on) { m.getTracks().forEach(x => x.stop()); return; }
      if (!mic) { muted = false; rm?.presence({ mu: 0 }); } // 原本沒有麥克風，這次拿到了就直接打開
      t.enabled = !muted; for (const c of pcs.values()) { const sd = c.pc.getSenders().find(x => !x.track || x.track.kind === 'audio'); try { await sd?.replaceTrack(t); } catch (e) { } }
      mic?.getTracks().forEach(x => x.stop()); mic = m; myMeter = meter(mic); watchMic(); micBadAt = 0; setBad(false);
    } catch (e) { if (byTap) say($t`還是拿不到麥克風。看看有沒有別的 App 正在用麥克風，或到瀏覽器設定裡允許`); }
    finally { fixing = 0; }
  }
  function checkMic(now) {
    if (!on || !mic) return;
    if (micOk()) { micBadAt = 0; setBad(false); return; }
    if (!micBadAt) micBadAt = Date.now();
    if (now || Date.now() - micBadAt > 3000) { setBad(true); fixMic(); }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && on && mic && !micOk()) fixMic(); }); // 從別的 App 或鎖屏回來
  function toggleMic() {
    if (!mic) { fixMic(true); return; } // 沒有麥克風：再要一次
    muted = !muted; mic.getAudioTracks().forEach(t => t.enabled = !muted); rm?.presence({ mu: muted ? 1 : 0 }); draw();
  }

  /* ---------- 介面：麥克風按鈕和名單由 app.js 放在房間頁、比賽盤面的工具列裡（data-v="mic"、data-vp），這裡只負責填內容 ---------- */
  const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const MIC = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/>', IC = { mic: svg(MIC), micoff: svg(MIC + '<path d="M4 4l16 16"/>') };
  const icon = k => IC[k];
  // 按鈕文字寫按下去會做的事；目前狀態看圖示（關著時有斜線）和顏色
  function draw() {
    const live = on && !muted, lab = live ? $t`關閉<wbr>麥克風` : $t`開啟<wbr>麥克風`, ps = rm ? inVoice() : [];
    for (const b of document.querySelectorAll('[data-v=mic]')) {
      b.hidden = !rm; if (!rm) continue;
      const h = icon(live ? 'mic' : 'micoff') + `<span>${lab}</span>`;
      if (b.dataset.k !== h) { b.dataset.k = h; b.innerHTML = h; }
      b.classList.toggle('live', live); b.classList.toggle('talking', talk.has('me'));
      b.title = live ? $t`點一下關掉麥克風` : on ? $t`點一下打開麥克風` : $t`打開麥克風，和房間裡的人說話`;
      if (b.classList.contains('btn')) b.classList.toggle('alt', live);
    }
    const chip = p => { const k = p.peer, c = pcs.get(k), st = c?.pc.connectionState, bad = !c && (fails.get(k) || 0) >= 3, sil = p.presence?.mu;
      const tip = hush.has(k) ? $t`你把他靜音了` : !on ? '' : bad ? $t`連不上` : st !== 'connected' ? $t`連線中` : c.blocked ? $t`點一下開始聽` : sil ? $t`麥克風關著` : p.presence?.mx ? $t`他的麥克風停了` : c.noRx ? $t`收不到聲音` : '';
      return `<button class="vp${talk.has(k) ? ' on' : ''}${on && (hush.has(k) || bad || st !== 'connected') ? ' dim' : ''}" data-v="hush" data-k="${k}" aria-pressed="${hush.has(k)}" title="${$t`點一下把${esc(nameOf(k))}靜音或取消`}">${icon(hush.has(k) || sil ? 'micoff' : 'mic')}<span>${esc(nameOf(k))}</span>${tip ? `<small>${tip}</small>` : ''}</button>`; };
    const blocked = [...pcs.values()].some(c => c.blocked), mine = on && micBad ? `<button class="btn sm" data-v="remic">${$t`你的麥克風停了，點這裡重新開啟`}</button>` : '';
    const h = !rm ? '' : mine + (ps.length ? `${on ? '' : `<span class="vn">${$t`打開麥克風就能聽到他們：`}</span>`}${ps.map(chip).join('')}${blocked ? `<button class="btn sm" data-v="play">${$t`聽不到？點這裡開始播放`}</button>` : ''}` : on ? `<span class="vn">${$t`等朋友也打開麥克風`}</span>` : '');
    for (const el of document.querySelectorAll('[data-vp]')) if (el.dataset.k !== h) { el.dataset.k = h; el.innerHTML = h; }
  }
  // 第一次按：要麥克風、加入語音；之後按：只開關麥克風，還是聽得到大家
  document.addEventListener('click', e => {
    if (on) unblock(); const b = e.target.closest('[data-v]'); if (!b || !rm) return; const v = b.dataset.v;
    if (v === 'mic') { if (!on) join(); else toggleMic(); }
    else if (v === 'remic') fixMic(true);
    else if (v === 'hush') { const k = b.dataset.k; if (hush.has(k)) hush.delete(k); else hush.add(k); const c = pcs.get(k); if (c?.el) c.el.muted = hush.has(k); talk.delete(k); draw(); }
  });

  /* 連上了卻一直收不到聲音資料：多半是對方那邊的問題（麥克風被別的程式佔用、權限被收回） */
  function checkRx(c, t) {
    if (c.chk || t - (c.lastChk || 0) < 2000) return; c.chk = 1; c.lastChk = t;
    c.pc.getStats().then(st => {
      let b = 0; st.forEach(x => { if (x.type === 'inbound-rtp' && (x.kind || x.mediaType) === 'audio') b = x.bytesReceived || 0; });
      if (b > (c.rx || 0)) { c.rx = b; c.rxAt = t; } else if (!c.rxAt) c.rxAt = t;
      const no = t - c.rxAt > 6000; if (no !== !!c.noRx) { c.noRx = no; draw(); }
    }).catch(() => { }).finally(() => { c.chk = 0; });
  }

  /* app.js 傳進目前的房間（沒有房間、和電腦對戰、Claude 版都傳 null） */
  function sync(r) {
    if (r && (!r.signal || !window.VOICE.ok)) r = null;
    if (r !== rm) { off(false); hush.clear(); rm = r; if (rm) { const at = rm; rm.onSignal((f, d) => hearSig(at, f, d)); } }
    if (rm && on) {
      checkMic();
      const me = meId(), ps = inVoice(), t = Date.now();
      for (const k of [...pcs.keys()]) if (!ps.some(p => p.peer === k)) { close(k); fails.delete(k); retry.delete(k); }
      for (const p of ps) {
        const c = pcs.get(p.peer);
        if (c && c.pc.connectionState !== 'connected' && t - c.at > WAIT) drop(p.peer, true); // 卡在連線中太久
        else if (c && c.pc.connectionState === 'disconnected' && t - (c.dc || (c.dc = t)) > 8000) drop(p.peer, true);
        else if (c && c.pc.connectionState === 'connected') { c.at = t; c.dc = 0; checkRx(c, t); }
        if (!pcs.has(p.peer) && me && me < p.peer && t >= (retry.get(p.peer) || 0)) call(p.peer);
      }
    }
    draw();
  }
  window.VOICE = { sync, ok: !!(window.RTCPeerConnection && navigator.mediaDevices?.getUserMedia) };
})();
