/* 联网层
 * 1. 先试 PeerJS（浏览器点对点直连）
 * 2. 直连几秒没成功（比如手机流量），自动改用公共 MQTT 中转服务器（WebSocket，任何网络都能通）
 * 主机同时监听这两条路。加 ?local=1 时改用同一浏览器内的 BroadcastChannel，方便单机测试。 */
(function (root) {
  'use strict';
  const PREFIX = 'grizznight-v1-';
  const TOPIC = 'grizznight/v1/';
  const BROKERS = [
    { name: 'shiftr', url: 'wss://public.cloud.shiftr.io', username: 'public', password: 'public' }, // 标准 443 端口，最不容易被挡
    { name: 'EMQX', url: 'wss://broker.emqx.io:8084/mqtt' },
    { name: 'HiveMQ', url: 'wss://broker.hivemq.com:8884/mqtt' },
  ];
  const brokerOpts = (b, extra) => Object.assign({ clientId: 'gn_' + rid(), clean: true, keepalive: 30, reconnectPeriod: 3000 }, b.username ? { username: b.username, password: b.password } : {}, extra);
  const DIRECT_TIMEOUT = 6000;
  const params = new URLSearchParams(location.search);
  const SOLO = params.get('solo') === '1'; // 单人模式：主屏幕和手柄在同一个页面里，走本机通道，不联网
  const LOCAL = params.get('local') === '1' || SOLO;
  const FORCE_RELAY = params.get('relay') === '1';

  function makeCode() {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    let c = ''; for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)];
    return c;
  }
  const rid = () => Math.random().toString(36).slice(2, 10);
  const enc = (o) => JSON.stringify(o);
  const dec = (b) => { try { return JSON.parse(typeof b === 'string' ? b : new TextDecoder().decode(b)); } catch (e) { return null; } };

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
    let code = makeCode(), readyFired = false, relayStarted = false;
    const fireReady = () => { if (!readyFired) { readyFired = true; handlers.onReady(code); } };

    // 直连
    const conns = new Map();
    let peer = null, peerOk = '连接中';
    function openPeer() {
      if (!window.Peer) return;
      peer = new Peer(PREFIX + code.toLowerCase());
      peer.on('open', () => { peerOk = 'ok'; report(); fireReady(); startRelay(); });
      peer.on('connection', (conn) => {
        const id = 'p:' + conn.connectionId;
        conn.on('open', () => conns.set(id, conn));
        conn.on('data', (d) => { conns.set(id, conn); const m = typeof d === 'string' ? dec(d) : d; if (m) handlers.onMessage(id, m); });
        const gone = () => { if (conns.delete(id)) handlers.onLeave(id); };
        conn.on('close', gone); conn.on('error', gone);
      });
      peer.on('error', (err) => {
        if (err.type === 'unavailable-id' && !relayStarted) { peer.destroy(); code = makeCode(); openPeer(); return; }
        if (err.type === 'peer-unavailable') return;
        if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) { peerOk = '出错'; report(); }
        console.warn('PeerJS', err);
      });
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
    }

    // 中转
    const relays = [];
    const relayState = {};
    const report = () => handlers.onStatus && handlers.onStatus({ direct: peerOk, relays: Object.assign({}, relayState), players: relayClients.size + conns.size });
    const relayClients = new Map(); // id -> { broker, last }
    function startRelay() {
      if (relayStarted || !window.mqtt) return;
      relayStarted = true;
      BROKERS.forEach((b, bi) => {
        const client = mqtt.connect(b.url, brokerOpts(b, { connectTimeout: 8000 }));
        relays[bi] = client;
        relayState[b.name] = '连接中';
        report();
        client.on('connect', () => { client.subscribe(TOPIC + code + '/h', { qos: 1 }); relayState[b.name] = 'ok'; report(); fireReady(); });
        client.on('offline', () => { relayState[b.name] = '断开'; report(); });
        client.on('message', (topic, payload) => {
          const m = dec(payload); if (!m || !m.from || !m.msg) return;
          const id = 'm:' + m.from;
          if (m.msg.t === 'bye') { if (relayClients.delete(id)) handlers.onLeave(id); return; }
          relayClients.set(id, { broker: bi, last: Date.now() });
          if (m.msg.t !== 'ping') handlers.onMessage(id, m.msg);
        });
        client.on('error', (e) => { relayState[b.name] = '出错'; report(); console.warn('MQTT', b.url, e && e.message); });
      });
      // 30 秒没心跳当作离开
      setInterval(() => {
        const now = Date.now();
        for (const [id, c] of relayClients) if (now - c.last > 30000) { relayClients.delete(id); handlers.onLeave(id); }
      }, 5000);
    }

    if (FORCE_RELAY || !window.Peer) startRelay();
    else { openPeer(); setTimeout(startRelay, 5000); }
    if (!window.Peer && !window.mqtt) setTimeout(() => handlers.onError && handlers.onError('联网组件没加载出来，检查一下网络后刷新'), 3000);

    return {
      send(id, msg) {
        if (id.startsWith('p:')) { const c = conns.get(id); if (c && c.open) c.send(msg); return; }
        const rc = relayClients.get(id); if (!rc) return;
        const client = relays[rc.broker]; if (client && client.connected) client.publish(TOPIC + code + '/c/' + id.slice(2), enc(msg), { qos: 0 });
      },
      local: false,
    };
  }

  // ---------- 玩家 ----------
  function join(code, handlers) {
    // handlers: onOpen(), onMessage(msg), onClose(), onError(text), onStatus(text)
    code = code.toUpperCase();
    const status = (t) => handlers.onStatus && handlers.onStatus(t);
    if (LOCAL) {
      const me = 'L' + rid();
      const bc = new BroadcastChannel(PREFIX + code);
      bc.onmessage = (ev) => { const m = ev.data; if (m && m.to === me) handlers.onMessage(m.msg); };
      window.addEventListener('beforeunload', () => bc.postMessage({ from: me, msg: { t: 'bye' } }));
      setTimeout(() => handlers.onOpen(), 0);
      return { send(msg) { bc.postMessage({ from: me, msg }); } };
    }
    let mode = null; // 'direct' | 'relay'
    let conn = null, peer = null, relay = null;
    const me = rid();

    function tryDirect() {
      if (!window.Peer) return useRelay();
      status('正在直连主机……');
      peer = new Peer();
      const timer = setTimeout(() => { if (!mode) { try { peer.destroy(); } catch (e) {} useRelay(); } }, DIRECT_TIMEOUT);
      peer.on('open', () => {
        conn = peer.connect(PREFIX + code.toLowerCase(), { reliable: true, serialization: 'json' });
        conn.on('open', () => { if (mode) return; mode = 'direct'; clearTimeout(timer); handlers.onOpen(); });
        conn.on('data', (d) => { const m = typeof d === 'string' ? dec(d) : d; if (m) handlers.onMessage(m); });
        conn.on('close', () => { if (mode === 'direct') { handlers.onClose && handlers.onClose(); mode = null; useRelay(); } });
      });
      peer.on('error', (err) => { if (!mode) { clearTimeout(timer); try { peer.destroy(); } catch (e) {} useRelay(); } });
    }

    function useRelay(bi) {
      if (mode === 'relay' || !window.mqtt) { if (!window.mqtt) handlers.onError && handlers.onError('连不上：联网组件没加载出来，刷新试试'); return; }
      bi = bi || 0;
      if (bi >= BROKERS.length) { handlers.onError && handlers.onError('中转服务器也连不上，稍后刷新再试'); return; }
      status('直连不通，改用中转服务器……');
      const hostTopic = TOPIC + code + '/h';
      status(`直连不通，改用中转服务器（${BROKERS[bi].name}）……`);
      const client = mqtt.connect(BROKERS[bi].url, brokerOpts(BROKERS[bi], { connectTimeout: 7000,
        will: { topic: hostTopic, payload: enc({ from: me, msg: { t: 'bye' } }), qos: 0, retain: false } }));
      let opened = false;
      const fail = setTimeout(() => { if (!opened) { client.end(true); useRelay(bi + 1); } }, 9000);
      client.on('connect', () => {
        client.subscribe(TOPIC + code + '/c/' + me, { qos: 0 }, () => {
          if (opened) return;
          opened = true; clearTimeout(fail); mode = 'relay'; relay = { client, hostTopic, name: BROKERS[bi].name };
          handlers.onOpen();
          setInterval(() => { if (client.connected) client.publish(hostTopic, enc({ from: me, msg: { t: 'ping' } })); }, 10000);
        });
      });
      client.on('message', (t, payload) => { const m = dec(payload); if (m) handlers.onMessage(m); });
      client.on('offline', () => { if (opened) handlers.onClose && handlers.onClose(); });
      client.on('reconnect', () => { if (opened) status('正在重连中转服务器……'); });
    }

    if (FORCE_RELAY) useRelay(); else tryDirect();
    return {
      send(msg) {
        if (mode === 'direct' && conn && conn.open) conn.send(msg);
        else if (mode === 'relay' && relay && relay.client.connected) relay.client.publish(relay.hostTopic, enc({ from: me, msg }), { qos: 1 });
      },
      get mode() { return mode; },
      get relayName() { return relay ? relay.name : ''; },
    };
  }

  // 刷新保护：按 F5 / Ctrl+R / Cmd+R 时先弹窗说明后果；点浏览器的刷新按钮或关标签页时，浏览器会弹它自己的确认框
  // active() 返回 true 时才拦；message 是弹窗里的说明
  function guardRefresh(active, message, keysOnly) {
    let ok = false;
    window.addEventListener('keydown', (e) => {
      const k = e.key && e.key.toLowerCase();
      if (!(e.key === 'F5' || ((e.ctrlKey || e.metaKey) && k === 'r'))) return;
      if (!active()) return;
      e.preventDefault();
      if (confirm(message())) { ok = true; (window.top || window).location.reload(); }
    }, true);
    if (!keysOnly) window.addEventListener('beforeunload', (e) => { if (ok || !active()) return; e.preventDefault(); e.returnValue = ''; });
  }

  root.Net = { host, join, LOCAL, SOLO, makeCode, guardRefresh };
})(window);
