/* 熊先生黑市 — 房间：运行规则、收发消息、替电脑玩家行动。
 * 电脑开的房间由主屏幕（host.js）用它；手机开的房间由手柄（player.js）用它，房主自己当本机手柄（local）。 */
(function (root) {
  'use strict';
  const G = root.Grizz;
  const BOT_NAMES = ['小姬', '一号', '二号', '三号', '四号', '五号', '曼曼', '鬼福'];
  const BOT_DELAY = 2600; // 电脑玩家想一会儿再动，大家来得及看清上一步
  const WATCH_DELAY = 5600; // 全是电脑、真人只在看：等黄色提示框显示满 5 秒（screen.js 的 REPORT_MS）收起后再动
  const SELF = 'self';    // 房主本机手柄的连接 id

  // hooks: onReady(code), onChange(), onStatus(netStatus), onError(text)
  function create(hooks) {
    hooks = hooks || {};
    let state = G.createGame();
    let code = null, botTimer = null, lastCount = -1, actedAt = 0, localOnMessage = null;
    const clients = new Map(); // connId -> { cid, name }；观战屏是 { cid: null, watch: true }

    const net = Net.host({
      onReady(c) { code = c; hooks.onReady && hooks.onReady(c); update(); },
      onMessage: handle,
      onLeave(id) {
        const c = clients.get(id); clients.delete(id);
        if (c && state.phase === 'lobby' && ![...clients.values()].some(x => x.cid === c.cid)) G.removePlayer(state, c.cid);
        update();
      },
      onError(t) { hooks.onError && hooks.onError(t); },
      onStatus(st) { hooks.onStatus && hooks.onStatus(st); },
    });
    function send(id, msg) {
      if (id === SELF) { if (localOnMessage) { const m = JSON.parse(JSON.stringify(msg)); setTimeout(() => localOnMessage(m), 0); } return; }
      net.send(id, msg);
    }

    function handle(id, m) {
      if (!m || !m.t) return;
      if (m.t === 'join') {
        const name = String(m.name || '').trim().slice(0, 10) || '打工仔';
        const kind = G.KINDS.includes(m.kind) ? m.kind : 'squid';
        clients.set(id, { cid: m.cid, name });
        const known = state.players.find(p => p.id === m.cid);
        if (known && state.phase === 'lobby') known.kind = kind;
        if (state.phase === 'lobby' && !known) {
          if (state.players.length >= G.MAX) send(id, { t: 'error', text: `人满了（最多 ${G.MAX} 人）` });
          else G.addPlayer(state, m.cid, uniqueName(name), kind);
        }
        update();
      } else if (m.t === 'watch') { // 观战屏：只收画面，不报名
        clients.set(id, { cid: null, watch: true });
        update();
      } else if (m.t === 'act') {
        const c = clients.get(id); if (!c) return;
        if (G.act(state, c.cid, m.a)) update();
        else send(id, { t: 'error', text: '这一步不行，换一个试试' });
      } else if (m.t === 'ctl' && id === SELF) { // 手机房主的房间操作
        const op = { addBot, removeBot, start, nextWave, again, toLobby }[m.op];
        if (op) op();
      }
    }

    function uniqueName(n) { let name = n, i = 2; while (state.players.some(p => p.name === name)) name = n + i++; return name; }
    const online = (pid) => [...clients.values()].some(c => c.cid === pid);
    const watchers = () => [...clients.values()].filter(c => c.watch).length;

    function sendAll() {
      const on = state.players.filter(p => online(p.id)).map(p => p.id); // 谁连着：观战屏和手机上的记分板要标「掉线」
      for (const [id, c] of clients) {
        const isPlayer = state.players.some(p => p.id === c.cid);
        send(id, { t: 'state', me: isPlayer ? c.cid : null, view: G.viewFor(state, isPlayer ? c.cid : null), code, online: on, watchers: watchers() });
      }
    }
    function update() { sendAll(); hooks.onChange && hooks.onChange(); scheduleBot(); }

    function scheduleBot() {
      clearTimeout(botTimer);
      if (state.logCount !== lastCount) { lastCount = state.logCount; actedAt = Date.now(); } // 从上一步行动算起，中途有人进来观战不重新计时
      if (state.phase !== 'play') return;
      const p = state.players.find(q => q.id === G.viewFor(state).turn);
      if (!p || !p.bot) return;
      const delay = state.players.every(q => q.bot) ? WATCH_DELAY : BOT_DELAY;
      botTimer = setTimeout(() => { const a = G.botMove(state); if (a) G.act(state, p.id, a); update(); }, Math.max(0, delay - (Date.now() - actedAt)));
    }

    // ---------- 房间操作 ----------
    function addBot() {
      if (state.phase !== 'lobby' || state.players.length >= G.MAX) return;
      const used = new Set(state.players.map(p => p.name));
      const free = BOT_NAMES.filter(n => !used.has('电脑·' + n)); // 还没上场的名字里随机挑一个，每次来的顺序都不一样
      const name = '电脑·' + (free[Math.floor(Math.random() * free.length)] || state.players.length);
      G.addPlayer(state, 'bot' + Math.random().toString(36).slice(2, 7), name, Math.random() < 0.5 ? 'squid' : 'octo', null, true);
      update();
    }
    function removeBot() { const b = state.players.filter(p => p.bot).pop(); if (b && state.phase === 'lobby') { G.removePlayer(state, b.id); update(); } }
    function start() { if (G.startGame(state)) { update(); return true; } return false; }
    function nextWave() { if (G.nextWave(state)) update(); }
    // keepAll：再开一局时连暂时掉线的人（比如手机锁屏了）也留着，他们重新连上会自动回到这一局；回大厅时只留在线的人
    function freshGame(keepAll) {
      const old = state.players;
      state = G.createGame();
      old.filter(p => keepAll || p.bot || online(p.id)).forEach(p => G.addPlayer(state, p.id, p.name, p.kind, p.color, p.bot));
    }
    function again() { freshGame(true); G.startGame(state); update(); } // 直接用这批人开下一局，不回大厅
    function toLobby() { freshGame(); update(); }

    // 本机手柄：像网络连接一样收发消息，只是不走网络
    function local(onMessage) {
      localOnMessage = onMessage;
      return { send(msg) { setTimeout(() => handle(SELF, msg), 0); } };
    }

    return {
      get state() { return state; }, get code() { return code; }, get local() { return !!net.local; },
      online, watchers, update, addBot, removeBot, start, nextWave, again, toLobby, local,
    };
  }

  root.Room = { create, SELF };
})(window);
