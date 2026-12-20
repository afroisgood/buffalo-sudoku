/* 免登入連線（只用在獨立網站版）。
   透過兩個免費的公開 MQTT 傳訊服務同時傳送，其中一個斷線時另一個照常運作。
   只傳暱稱、項圈顏色、進度和成績；內容不會留存在服務上。介面和 Claude 的 room 相同。
   另外有 signal/onSignal：一對一傳語音的連線資訊（voice.js 用），每個人有自己的收件 topic。
   同一個分頁的玩家編號存在 sessionStorage：重新整理或離開再回來都沿用，別人那邊只會更新原本那一格，不會多一個人。
   同一台裝置用另一個分頁進同一個房間時，舊分頁會自動離開（BroadcastChannel），onPeers 的第二個參數會收到 { code: 'other_tab' }。 */
(() => {
  const URLS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const BEAT = 5000, DEAD = 17000, LIMIT = 12, BASE = 'buffalo-sudoku/v1/';
  const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), x => 'abcdefghijklmnopqrstuvwxyz234567'[x % 32]).join('');
  // 分頁的玩家編號：瀏覽器「複製分頁」會連 sessionStorage 一起複製，所以兩個分頁可能同號，交給下面的分頁接手處理
  const tabId = () => { try { let v = sessionStorage.getItem('bfs-tab'); if (!/^[a-z2-7]{12}$/.test(v || '')) sessionStorage.setItem('bfs-tab', v = rid()); return v; } catch (e) { return rid(); } };
  let lib; const load = () => lib || (lib = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'mqtt.min.js'; s.onload = () => ok(window.mqtt); s.onerror = () => { lib = null; no({ code: 'upstream_error' }); }; document.head.append(s);
  }));

  async function join(name) {
    const mqtt = await load(), id = tabId(), sid = rid(), t0 = Date.now(), base = BASE + name + '/', inbox = base + 'v/' + id, seen = new Map(), hs = [], sh = [], gs = [], got = new Set(), me = {};
    let seq = Date.now(), left = false, sendT = 0, fireT = 0, lastSend = 0;
    const cs = URLS.map(u => mqtt.connect(u, { clientId: 'bfs' + rid(), clean: true, keepalive: 30, reconnectPeriod: 3000, connectTimeout: 8000, resubscribe: false }));
    const raw = o => { const m = JSON.stringify(o); for (const c of cs) if (c.connected) c.publish(base + id, m, { qos: 0 }); };
    const now = () => { clearTimeout(sendT); sendT = 0; if (left) return; lastSend = Date.now(); raw({ q: ++seq, p: me }); };
    const send = (wait = 0) => { if (!sendT) sendT = setTimeout(now, Math.max(wait, 120 - (Date.now() - lastSend))); };
    const peers = () => [{ peer: id, presence: { ...me }, kind: 'viewer', sameTab: true, isMe: true }, ...[...seen].map(([k, v]) => ({ peer: k, presence: v.p, kind: 'viewer', sameTab: false, isMe: false }))];
    const fire = () => { if (!fireT) fireT = setTimeout(() => { fireT = 0; if (!left) hs.forEach(h => h({ peers: peers() })); }, 20); };
    // 語音連線資訊：兩個服務會各送一次，用訊息編號去掉重複；只收房間裡看得到的人
    const sig = buf => {
      if (buf.length > 16000) return; let o; try { o = JSON.parse(buf.toString()); } catch (e) { return; }
      if (!o || typeof o.m !== 'string' || got.has(o.m) || !seen.has(o.f) || !o.d || typeof o.d !== 'object') return;
      got.add(o.m); if (got.size > 500) got.delete(got.values().next().value); sh.forEach(h => h(o.f, o.d));
    };
    const hear = (topic, buf) => {
      if (topic === inbox) { if (!left) sig(buf); return; }
      const k = topic.slice(base.length); if (left || k === id || !/^[a-z2-7]{12}$/.test(k) || buf.length > 2000) return;
      let o; try { o = JSON.parse(buf.toString()); } catch (e) { return; } if (!o || typeof o !== 'object') return;
      const old = seen.get(k);
      if (o.x) { if (old && !(o.q < old.q)) { seen.delete(k); fire(); } return; } // 同一個編號重新加入後，晚到的舊告別不算數
      if (!Number.isFinite(o.q) || !o.p || typeof o.p !== 'object') return;
      if (old) { if (o.q <= old.q) return; } else { if (seen.size >= LIMIT) return; send(Math.random() * 250); } // 有新朋友：馬上讓對方知道我在
      const s = JSON.stringify(o.p); seen.set(k, { q: o.q, p: o.p, s, at: Date.now() }); if (!old || old.s !== s) fire();
    };
    const beat = setInterval(() => {
      const t = Date.now(); let gone = false; for (const [k, v] of seen) if (t - v.at > DEAD) { seen.delete(k); gone = true; } if (gone) fire();
      if (t - lastSend > BEAT) now();
    }, 1500);
    const bye = () => raw({ x: 1, q: seq }), back = e => { if (e.persisted) now(); };
    let bc = null;
    const stop = () => { left = true; if (bc) bc.close(); clearInterval(beat); clearTimeout(sendT); clearTimeout(fireT); removeEventListener('pagehide', bye); removeEventListener('pageshow', back); cs.forEach(c => c.end()); };
    await new Promise((ok, no) => {
      const t = setTimeout(() => { stop(); no({ code: 'upstream_error' }); }, 10000);
      cs.forEach(c => { c.on('error', () => { }); c.on('message', hear); c.on('connect', () => c.subscribe([base + '+', inbox], { qos: 0 }, e => { if (e || left) return; clearTimeout(t); ok(); send(); })); });
    });
    addEventListener('pagehide', bye); addEventListener('pageshow', back);
    // 同一台裝置的另一個分頁進了同一個房間：後進的留下，先進的離開。兩邊同號時不送告別，免得把新的那個也刪掉
    try {
      bc = new BroadcastChannel(BASE + name); bc.postMessage({ s: sid, i: id, t: t0 });
      bc.onmessage = e => { const o = e.data || {}; if (left || o.s === sid || !(o.t >= t0)) return; if (o.t === t0 && o.s < sid) return; if (o.i !== id) bye(); stop(); gs.forEach(g => g({ code: 'other_tab' })); };
    } catch (e) { bc = null; }
    return { name, peers, presence: async q => { for (const [k, v] of Object.entries(q)) if (v === null) delete me[k]; else me[k] = v; send(); fire(); }, onPeers: (h, g) => { hs.push(h); if (g) gs.push(g); fire(); },
      signal: (to, d) => { if (left || !/^[a-z2-7]{12}$/.test(to)) return; const m = JSON.stringify({ f: id, m: rid(), d }); for (const c of cs) if (c.connected) c.publish(base + 'v/' + to, m, { qos: 0 }); },
      onSignal: h => { sh.push(h); }, leave: async () => { if (left) return; bye(); stop(); } };
  }
  window.NET = { join };
})();
