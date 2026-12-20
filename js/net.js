/* 联网层：默认用 PeerJS（浏览器点对点），加 ?local=1 时改用同一浏览器内的 BroadcastChannel，方便单机测试 */
(function (root) {
  'use strict';
  const PREFIX = 'grizznight-v1-';
  const params = new URLSearchParams(location.search);
  const LOCAL = params.get('local') === '1';

  function makeCode() {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    let c = ''; for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)];
    return c;
  }

  // ---------- 主机 ----------
  function host(handlers) {
    // handlers: onReady(code), onMessage(connId, msg), onLeave(connId), onError(text)
    if (LOCAL) {
      const code = params.get('room') || makeCode();
      const bc = new BroadcastChannel(PREFIX + code);
      bc.onmessage = (ev) => { const m = ev.data; if (m && m.from) { if (m.msg && m.msg.t === 'bye') handlers.onLeave(m.from); else handlers.onMessage(m.from, m.msg); } };
      setTimeout(() => handlers.onReady(code), 0);
      return { send(id, msg) { bc.postMessage({ to: id, msg }); }, local: true };
    }
    const conns = new Map();
    let peer, code;
    function open() {
      code = makeCode();
      peer = new Peer(PREFIX + code.toLowerCase());
      peer.on('open', () => handlers.onReady(code));
      peer.on('connection', (conn) => {
        conn.on('open', () => { conns.set(conn.connectionId, conn); });
        conn.on('data', (d) => { conns.set(conn.connectionId, conn); handlers.onMessage(conn.connectionId, typeof d === 'string' ? JSON.parse(d) : d); });
        conn.on('close', () => { conns.delete(conn.connectionId); handlers.onLeave(conn.connectionId); });
        conn.on('error', () => { conns.delete(conn.connectionId); handlers.onLeave(conn.connectionId); });
      });
      peer.on('error', (err) => {
        if (err.type === 'unavailable-id') { peer.destroy(); open(); return; }
        handlers.onError && handlers.onError('联网出错：' + (err.type || err.message));
      });
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
    }
    open();
    return { send(id, msg) { const c = conns.get(id); if (c && c.open) c.send(msg); }, local: false };
  }

  // ---------- 玩家 ----------
  function join(code, handlers) {
    // handlers: onOpen(), onMessage(msg), onClose(), onError(text)
    code = code.toUpperCase();
    if (LOCAL) {
      const me = 'L' + Math.random().toString(36).slice(2, 9);
      const bc = new BroadcastChannel(PREFIX + code);
      bc.onmessage = (ev) => { const m = ev.data; if (m && m.to === me) handlers.onMessage(m.msg); };
      window.addEventListener('beforeunload', () => bc.postMessage({ from: me, msg: { t: 'bye' } }));
      setTimeout(() => handlers.onOpen(), 0);
      return { send(msg) { bc.postMessage({ from: me, msg }); } };
    }
    let conn = null, closed = false;
    const peer = new Peer();
    function connect() {
      conn = peer.connect(PREFIX + code.toLowerCase(), { reliable: true, serialization: 'json' });
      conn.on('open', () => handlers.onOpen());
      conn.on('data', (d) => handlers.onMessage(typeof d === 'string' ? JSON.parse(d) : d));
      conn.on('close', () => { handlers.onClose && handlers.onClose(); if (!closed) setTimeout(connect, 2500); });
    }
    peer.on('open', connect);
    peer.on('error', (err) => {
      if (err.type === 'peer-unavailable') { handlers.onError && handlers.onError('找不到房间 ' + code + '，检查一下房间码，或者主机还没开房'); setTimeout(connect, 3000); return; }
      handlers.onError && handlers.onError('联网出错：' + (err.type || err.message));
    });
    return { send(msg) { if (conn && conn.open) conn.send(msg); } };
  }

  root.Net = { host, join, LOCAL, makeCode };
})(window);
