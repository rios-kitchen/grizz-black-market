/* 熊先生黑市 — 观战屏：连上主机的房间，只接收画面，显示和主屏幕一样的棋盘、记分板和行动记录 */
(function () {
  'use strict';
  const G = Grizz, B = Board, $ = (id) => document.getElementById(id), esc = B.esc, T = G.TEXT;
  document.title = T.title + ' · 观战屏';
  document.querySelectorAll('[data-title]').forEach(e => { e.firstChild.textContent = T.title; });
  const params = new URLSearchParams(location.search);
  const screen = Screen.create($('screen'));
  let view = null, code = null, online = new Set(), conn = null;

  $('inCode').value = (params.get('room') || '').toUpperCase();
  $('btnWatch').onclick = start;
  $('inCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') start(); });
  if ($('inCode').value.length === 4) start();

  function start() {
    const c = $('inCode').value.trim().toUpperCase();
    if (c.length !== 4) { $('joinMsg').textContent = '房间码是 4 个字母'; return; }
    if (conn) return;
    $('btnWatch').disabled = true;
    $('joinMsg').textContent = '连接中……';
    // 地址栏带上房间码，刷新或收藏后能直接回来
    const u = new URL(location.href); u.searchParams.set('room', c); history.replaceState(null, '', u);
    conn = Net.join(c, {
      onOpen() { conn.send({ t: 'watch' }); $('joinMsg').textContent = '已连上，等待主机回应……'; },
      onMessage(m) { if (m.t === 'state') onState(m); },
      onClose() { $('joinMsg').textContent = '连接断了，正在重连……'; },
      onStatus(t) { $('joinMsg').textContent = t; },
      onError(t) { $('joinMsg').textContent = t; $('btnWatch').disabled = false; conn = null; },
    });
    setInterval(() => { if (!view && conn) conn.send({ t: 'watch' }); }, 3000);
  }

  function onState(m) {
    view = m.view; code = m.code; online = new Set(m.online || []);
    $('ovJoin').classList.add('hidden');
    render();
  }
  function render() {
    const v = view;
    $('ovWait').classList.toggle('hidden', v.phase !== 'lobby');
    $('ovEnd').classList.toggle('hidden', v.phase !== 'end' && v.phase !== 'waveEnd');
    if (v.phase === 'lobby') {
      $('ovWaitBody').innerHTML = `<div class="logo">${esc(T.title)}<small>观战屏 · 房间 ${esc(code || '')}</small></div>
        <p><span class="sticker">等主机开张</span></p>
        <div class="plist">${v.players.map(p => `<div class="prow">${B.avatar(p.kind, p.color, 40, p.name)}<span class="nm">${esc(p.name)}</span>${p.bot ? '<span class="tag wait">电脑</span>' : ''}</div>`).join('') || '<div class="muted">还没有人加入</div>'}</div>`;
      return;
    }
    screen.render(v, { code, online: (id) => online.has(id) });
    if (v.phase === 'waveEnd') $('ovEndBody').innerHTML = Screen.endHtml(v) + `<p class="center muted">等主机开第 ${v.waveResult.wave + 1} 波……</p>`;
    if (v.phase === 'end') $('ovEndBody').innerHTML = Screen.endHtml(v) + '<p class="center muted">等主机点「再开一局」……</p>';
  }
})();
