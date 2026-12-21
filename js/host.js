/* 熊先生黑市 — 主屏幕：运行规则、收发消息、替电脑玩家行动；棋盘画面在 screen.js */
(function () {
  'use strict';
  const G = Grizz, B = Board, $ = (id) => document.getElementById(id);
  const esc = B.esc, T = G.TEXT;
  document.title = T.title + ' · 主屏幕';
  document.querySelectorAll('[data-title]').forEach(e => { e.firstChild.textContent = T.title; });
  if ($('subT')) $('subT').textContent = T.subtitle;
  const screen = Screen.create($('screen'), { quit: true });

  let state = G.createGame();
  let code = null, netStatus = null, botTimer = null;
  const clients = new Map(); // connId -> { cid, name }；观战屏是 { cid: null, watch: true }
  const BOT_NAMES = ['小姬', '一号', '二号', '三号', '曼曼', '鬼福'];
  const BOT_DELAY = 2600; // 电脑玩家想一会儿再动，大家来得及看清上一步

  // ---------- 联网 ----------
  const net = Net.host({
    onReady(c) { code = c; renderAll(); },
    onMessage(id, m) {
      if (!m || !m.t) return;
      if (m.t === 'join') {
        const name = String(m.name || '').trim().slice(0, 10) || '打工仔';
        const kind = G.KINDS.includes(m.kind) ? m.kind : 'squid';
        clients.set(id, { cid: m.cid, name });
        const known = state.players.find(p => p.id === m.cid);
        if (known && state.phase === 'lobby') known.kind = kind;
        if (state.phase === 'lobby' && !known) {
          if (state.players.length >= 6) net.send(id, { t: 'error', text: '人满了（最多 6 人）' });
          else G.addPlayer(state, m.cid, uniqueName(name), kind);
        }
        update();
      } else if (m.t === 'watch') { // 观战屏：只收画面，不报名
        clients.set(id, { cid: null, watch: true });
        update();
      } else if (m.t === 'act') {
        const c = clients.get(id); if (!c) return;
        if (G.act(state, c.cid, m.a)) update();
        else net.send(id, { t: 'error', text: '这一步不行，换一个试试' });
      }
    },
    onLeave(id) {
      const c = clients.get(id); clients.delete(id);
      if (c && state.phase === 'lobby' && ![...clients.values()].some(x => x.cid === c.cid)) G.removePlayer(state, c.cid);
      update();
    },
    onError(t) { $('lWarn').textContent = t; },
    onStatus(st) { netStatus = st; renderNet(); },
  });

  function uniqueName(n) { let name = n, i = 2; while (state.players.some(p => p.name === name)) name = n + i++; return name; }
  const online = (pid) => [...clients.values()].some(c => c.cid === pid);

  function sendAll() {
    const on = state.players.filter(p => online(p.id)).map(p => p.id); // 谁连着：观战屏和手机上的记分板要标「掉线」
    for (const [id, c] of clients) {
      const isPlayer = state.players.some(p => p.id === c.cid);
      net.send(id, { t: 'state', me: isPlayer ? c.cid : null, view: G.viewFor(state, isPlayer ? c.cid : null), code, online: on });
    }
  }
  function update() { sendAll(); renderAll(); scheduleBot(); }

  // ---------- 电脑玩家 ----------
  function scheduleBot() {
    clearTimeout(botTimer);
    if (state.phase !== 'play') return;
    const p = state.players.find(q => q.id === G.viewFor(state).turn);
    if (!p || !p.bot) return;
    botTimer = setTimeout(() => { const a = G.botMove(state); if (a) G.act(state, p.id, a); update(); }, BOT_DELAY);
  }
  $('btnBot').onclick = () => {
    if (state.players.length >= 6) return;
    const used = new Set(state.players.map(p => p.name));
    const name = '电脑·' + (BOT_NAMES.find(n => !used.has('电脑·' + n)) || state.players.length);
    G.addPlayer(state, 'bot' + Math.random().toString(36).slice(2, 7), name, Math.random() < 0.5 ? 'squid' : 'octo', null, true);
    update();
  };
  $('btnBotDel').onclick = () => { const b = state.players.filter(p => p.bot).pop(); if (b) { G.removePlayer(state, b.id); update(); } };

  // ---------- 流程 ----------
  $('btnStart').onclick = () => { if (G.startGame(state)) { screen.resetLog(); update(); } };
  // keepAll：再开一局时连暂时掉线的人（比如手机锁屏了）也留着，他们重新连上会自动回到这一局；回大厅时只留在线的人
  function freshGame(keepAll) {
    const old = state.players;
    state = G.createGame();
    old.filter(p => keepAll || p.bot || online(p.id)).forEach(p => G.addPlayer(state, p.id, p.name, p.kind, p.color, p.bot));
  }
  $('btnQuit').onclick = () => { if (confirm('结束本局，回到大厅？')) { freshGame(); update(); } };
  const joinSelf = () => window.open(joinUrl(), '_blank');
  $('btnJoinSelf2').onclick = joinSelf; // 对局中加入只能当观众，所以只在大厅里放「我也要玩」

  // ---------- 渲染 ----------
  function joinUrl(page) {
    const u = new URL(page || 'play.html', location.href); u.search = ''; u.hash = '';
    u.searchParams.set('room', code || '');
    if (Net.LOCAL) u.searchParams.set('local', '1');
    return u.toString();
  }
  function renderNet() {
    const el = $('lNet'); if (!el || !netStatus) return;
    // 绿点＝通，红点＝断开或出错，黄点＝连接中等其他情况
    const ic = (v) => { const c = v === 'ok' ? 'ok' : (v === '断开' || v === '出错') ? 'bad' : 'warn'; return `<span class="ndot ${c}" title="${esc(v)}"></span>`; };
    el.innerHTML = '线路：直连 ' + ic(netStatus.direct) + '　中转 ' + Object.entries(netStatus.relays).map(([k, v]) => esc(k) + ' ' + ic(v)).join('　');
  }
  let qrFor = null;
  function prowLobby(p) {
    const tag = p.bot ? '<span class="tag wait">电脑</span>' : online(p.id) ? '<span class="tag">在线</span>' : '<span class="tag wait">掉线</span>';
    return `<div class="prow">${B.avatar(p.kind, p.color, 40, p.name)}<span class="nm">${esc(p.name)}</span>${tag}</div>`;
  }
  function renderLobby() {
    $('lCode').textContent = code || '····';
    $('lUrl').textContent = code ? joinUrl() : '正在开房间……';
    if (Net.LOCAL) $('lWarn').textContent = '本机测试模式：只能在这台电脑的同一个浏览器里开手柄页。';
    else if (location.protocol === 'file:') $('lWarn').textContent = '现在是直接打开的本地文件，朋友没法用这个链接；用 GitHub Pages 网址打开。';
    if (code && qrFor !== code && window.QRCode) { $('qr').innerHTML = ''; new QRCode($('qr'), { text: joinUrl(), width: 170, height: 170 }); qrFor = code; }
    if (!window.QRCode) $('qr').classList.add('hidden');
    const watchers = [...clients.values()].filter(c => c.watch).length;
    $('lWatch').innerHTML = code ? `不方便共享屏幕？其他人在电脑或平板上打开观战屏，就能看到这块主屏幕：<br><a href="${esc(joinUrl('watch.html'))}" target="_blank">${esc(joinUrl('watch.html'))}</a>${watchers ? `<br>正在观战：${watchers} 个屏幕` : ''}` : '';
    $('lCount').textContent = state.players.length;
    $('lPlayers').innerHTML = state.players.map(prowLobby).join('') || '<div class="muted">等人加入……一个人玩就点「我也要玩」，再加几个电脑玩家。</div>';
    $('btnStart').disabled = state.players.length < 2;
    $('btnBot').disabled = state.players.length >= 6;
    $('btnBotDel').disabled = !state.players.some(p => p.bot);
    renderNet();
  }
  function renderAll() {
    $('ovLobby').classList.toggle('hidden', state.phase !== 'lobby');
    $('ovEnd').classList.toggle('hidden', state.phase !== 'end' && state.phase !== 'waveEnd');
    if (state.phase === 'lobby') { renderLobby(); return; }
    const v = G.viewFor(state);
    screen.render(v, { code, online });
    if (state.phase === 'end') renderEnd(v);
    if (state.phase === 'waveEnd') renderWaveEnd(v);
  }
  function renderEnd(v) {
    $('ovEndBody').innerHTML = Screen.endHtml(v) +
      '<div class="row"><button class="primary" id="btnAgain" style="font-size:22px">再开一局</button><button class="ghost" id="btnLobby">回大厅（换人）</button></div>';
    $('btnAgain').onclick = () => { freshGame(true); G.startGame(state); screen.resetLog(); update(); }; // 直接用这批人开下一局，不回大厅
    $('btnLobby').onclick = () => { freshGame(); update(); };
  }
  // 一波结束：看累计排名，主机点按钮开下一波（先后顺序按累计分重新排）
  function renderWaveEnd(v) {
    $('ovEndBody').innerHTML = Screen.endHtml(v) +
      `<div class="row"><button class="primary" id="btnNext" style="font-size:22px">开始第 ${v.waveResult.wave + 1} 波</button></div>`;
    $('btnNext').onclick = () => { if (G.nextWave(state)) update(); };
  }
  // 刷新主屏幕会让对局消失：先确认
  Net.guardRefresh(() => state.phase === 'play' || state.phase === 'waveEnd' || (state.phase === 'lobby' && state.players.length > 0),
    () => state.phase !== 'lobby' ? '刷新会让当前对局消失，所有人都得重新开局。确定要刷新吗？' : '刷新会关掉这个房间，已经加入的人都要重新加入。确定要刷新吗？');
  window.GrizzHost = { get state() { return state; }, update }; // 调试用
  renderAll();
})();
