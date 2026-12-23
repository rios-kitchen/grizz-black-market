/* 熊先生黑市 — 电脑开的房间的主屏幕：大厅、棋盘、结算；规则和联网在 room.js，棋盘画面在 screen.js */
(function () {
  'use strict';
  const G = Grizz, B = Board, $ = (id) => document.getElementById(id);
  const esc = B.esc, T = G.TEXT;
  document.title = T.title + ' · 主屏幕';
  document.querySelectorAll('[data-title]').forEach(e => { e.firstChild.textContent = T.title; });
  if ($('subT')) $('subT').textContent = T.subtitle;
  const screen = Screen.create($('screen'), { quit: true });

  let netStatus = null;
  const room = Room.create({
    onReady() { renderAll(); },
    onChange() { renderAll(); },
    onError(t) { $('lWarn').textContent = t; },
    onStatus(st) { netStatus = st; renderNet(); },
  });
  const online = room.online;

  $('btnBot').onclick = room.addBot;
  $('btnBotDel').onclick = room.removeBot;
  $('btnStart').onclick = () => { screen.resetLog(); room.start(); };
  $('btnQuit').onclick = () => { if (confirm('结束本局，回到大厅？')) room.toLobby(); };
  const joinSelf = () => window.open(joinUrl(), '_blank');
  $('btnJoinSelf2').onclick = joinSelf; // 对局中加入只能当观众，所以只在大厅里放「我也要玩」

  // ---------- 渲染 ----------
  function joinUrl(page) {
    const u = new URL(page || 'play.html', location.href); u.search = ''; u.hash = '';
    u.searchParams.set('room', room.code || '');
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
    $('lCode').textContent = room.code || '····';
    $('lUrl').textContent = room.code ? joinUrl() : '正在开房间……';
    if (Net.LOCAL) $('lWarn').textContent = '本机测试模式：只能在这台电脑的同一个浏览器里开手柄页。';
    else if (location.protocol === 'file:') $('lWarn').textContent = '现在是直接打开的本地文件，朋友没法用这个链接；用 GitHub Pages 网址打开。';
    if (room.code && qrFor !== room.code && window.QRCode) { $('qr').innerHTML = ''; new QRCode($('qr'), { text: joinUrl(), width: 230, height: 230 }); qrFor = room.code; }
    if (!window.QRCode) $('qr').classList.add('hidden');
    const watchers = room.watchers();
    $('lWatch').innerHTML = room.code ? `观战屏链接：<br><a href="${esc(joinUrl('watch.html'))}" target="_blank">${esc(joinUrl('watch.html'))}</a>${watchers ? `<br>正在观战：${watchers} 个屏幕` : ''}` : '';
    if (!$('lWays').innerHTML) $('lWays').innerHTML = B.watchWays('在 Discord 等语音通话里共享这个标签页', '，链接在左下角');
    $('lCount').textContent = room.state.players.length;
    $('lPlayers').innerHTML = room.state.players.map(prowLobby).join('') || '<div class="muted">等人加入……一个人玩就点「我也要玩」，再加几个电脑玩家。</div>';
    $('btnStart').disabled = room.state.players.length < 2;
    $('btnBot').disabled = room.state.players.length >= G.MAX;
    $('btnBotDel').disabled = !room.state.players.some(p => p.bot);
    renderNet();
  }
  function renderAll() {
    $('ovLobby').classList.toggle('hidden', room.state.phase !== 'lobby');
    $('ovEnd').classList.toggle('hidden', room.state.phase !== 'end' && room.state.phase !== 'waveEnd');
    if (room.state.phase === 'lobby') { renderLobby(); return; }
    const v = G.viewFor(room.state);
    screen.render(v, { code: room.code, online });
    if (room.state.phase === 'end') renderEnd(v);
    if (room.state.phase === 'waveEnd') renderWaveEnd(v);
  }
  function renderEnd(v) {
    $('ovEndBody').innerHTML = Screen.endHtml(v) +
      '<div class="row"><button class="primary" id="btnAgain" style="font-size:22px">再开一局</button><button class="ghost" id="btnLobby">回大厅（换人）</button></div>';
    $('btnAgain').onclick = () => { screen.resetLog(); room.again(); }; // 直接用这批人开下一局，不回大厅
    $('btnLobby').onclick = room.toLobby;
  }
  // 一波结束：看累计排名，主机点按钮开下一波（先后顺序按累计分重新排）
  function renderWaveEnd(v) {
    $('ovEndBody').innerHTML = Screen.endHtml(v) +
      `<div class="row"><button class="primary" id="btnNext" style="font-size:22px">开始第 ${v.waveResult.wave + 1} 波</button></div>`;
    $('btnNext').onclick = room.nextWave;
  }
  // 刷新主屏幕会让对局消失：先确认
  Net.guardRefresh(() => room.state.phase === 'play' || room.state.phase === 'waveEnd' || (room.state.phase === 'lobby' && room.state.players.length > 0),
    () => room.state.phase !== 'lobby' ? '刷新会让当前对局消失，所有人都得重新开局。确定要刷新吗？' : '刷新会关掉这个房间，已经加入的人都要重新加入。确定要刷新吗？');
  window.GrizzHost = { get state() { return room.state; }, update: room.update }; // 调试用
  renderAll();
})();
