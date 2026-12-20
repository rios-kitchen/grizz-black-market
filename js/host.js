/* 熊先生收购站 — 主屏幕：运行规则、收发消息、画公共画面、替电脑玩家行动 */
(function () {
  'use strict';
  const G = Grizz, B = Board, $ = (id) => document.getElementById(id);
  const esc = B.esc, T = G.TEXT;
  const SOLO = Net.SOLO; // 单人模式：你 + 电脑玩家，操作面板嵌在主屏幕里
  if (SOLO) document.body.classList.add('solo');
  document.title = T.title + (SOLO ? ' · 单人' : ' · 主屏幕');
  document.querySelectorAll('[data-title]').forEach(e => { e.firstChild.textContent = T.title; });
  if ($('subT')) $('subT').textContent = T.subtitle;
  $('sGoal').textContent = G.WIN + ' 分';

  let state = G.createGame();
  let code = null, netStatus = null, botTimer = null, reportTimer = null, lastLogLen = 0;
  const clients = new Map(); // connId -> { cid, name }
  const BOT_NAMES = ['小姬', '一号', '二号', '三号', '曼曼', '鬼福'];
  const BOT_DELAY = 1400;

  // ---------- 联网 ----------
  const net = Net.host({
    onReady(c) { code = c; if (SOLO) mountSolo(); renderAll(); },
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
    for (const [id, c] of clients) {
      const isPlayer = state.players.some(p => p.id === c.cid);
      net.send(id, { t: 'state', me: isPlayer ? c.cid : null, view: G.viewFor(state, isPlayer ? c.cid : null), code });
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
  $('btnStart').onclick = () => { if (G.startGame(state)) { lastLogLen = 0; update(); } };
  function freshGame() {
    const old = state.players;
    state = G.createGame();
    old.filter(p => p.bot || online(p.id)).forEach(p => G.addPlayer(state, p.id, p.name, p.kind, p.color, p.bot));
  }
  $('btnQuit').onclick = () => { if (confirm('结束本局，回到大厅？')) { freshGame(); update(); } };
  const joinSelf = () => window.open(joinUrl(), '_blank');
  $('btnJoinSelf').onclick = joinSelf; $('btnJoinSelf2').onclick = joinSelf;

  // ---------- 单人模式：嵌入的操作面板 ----------
  function mountSolo() {
    const f = $('soloPad');
    const u = new URL('play.html', location.href); u.search = ''; u.hash = '';
    u.searchParams.set('room', code); u.searchParams.set('solo', '1');
    f.src = u.toString(); f.classList.remove('hidden');
    placeSolo();
  }
  // 面板只挪位置不挪 DOM（挪 DOM 会让 iframe 重新加载）
  function placeSolo() {
    if (!SOLO) return;
    const slot = $(state.phase === 'lobby' ? 'soloJoinSlot' : 'soloPadSlot');
    const r = slot.getBoundingClientRect(), f = $('soloPad');
    Object.assign(f.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    f.classList.toggle('over', state.phase === 'lobby');
  }
  window.addEventListener('resize', placeSolo);

  // ---------- 渲染 ----------
  function joinUrl() {
    const u = new URL('play.html', location.href); u.search = ''; u.hash = '';
    u.searchParams.set('room', code || '');
    if (Net.LOCAL) u.searchParams.set('local', '1');
    return u.toString();
  }
  function renderNet() {
    const el = $('lNet'); if (!el || !netStatus) return;
    const ic = (v) => v === 'ok' ? '通' : v === '连接中' ? '…' : '×';
    el.textContent = '线路：直连 ' + ic(netStatus.direct) + '　中转 ' + Object.entries(netStatus.relays).map(([k, v]) => k + ' ' + ic(v)).join('　');
  }
  let qrFor = null;
  function prowLobby(p) {
    const tag = p.bot ? '<span class="tag wait">电脑</span>' : online(p.id) ? '<span class="tag">在线</span>' : '<span class="tag wait">掉线</span>';
    return `<div class="prow">${B.avatar(p.kind, p.color, 40, p.name)}<span class="nm">${esc(p.name)}</span>${tag}</div>`;
  }
  function renderLobby() {
    $('lCode').textContent = code || '····';
    $('lUrl').textContent = code ? joinUrl() : '正在开房间……';
    if (Net.LOCAL && !SOLO) $('lWarn').textContent = '本机测试模式：只能在这台电脑的同一个浏览器里开手柄页。';
    else if (location.protocol === 'file:') $('lWarn').textContent = '现在是直接打开的本地文件，朋友没法用这个链接；用 GitHub Pages 网址打开。';
    if (code && qrFor !== code && window.QRCode && !SOLO) { $('qr').innerHTML = ''; new QRCode($('qr'), { text: joinUrl(), width: 170, height: 170 }); qrFor = code; }
    if (!window.QRCode) $('qr').classList.add('hidden');
    $('lCount').textContent = state.players.length;
    $('lPlayers').innerHTML = state.players.map(prowLobby).join('') || `<div class="muted">${SOLO ? '先在左边报名，再加几个电脑玩家' : '等人加入……'}</div>`;
    $('btnStart').disabled = state.players.length < 2;
    $('btnBot').disabled = state.players.length >= 6;
    $('btnBotDel').disabled = !state.players.some(p => p.bot);
    renderNet();
  }
  function scoreRow(p, v) {
    const turn = v.turn === p.id;
    const disc = G.FISH.map(f => `<span class="dc" style="--fc:${G.FISH_COLOR[f]}" title="${esc(G.FISH_NAME[f])}：装备 ${p.disc[f]}，手里 ${p.fish[f]}">${B.fish(f, 22)}<b>${p.disc[f]}</b><i>${p.fish[f]}</i></span>`).join('');
    return `<div class="srow${turn ? ' now' : ''}">
      <div class="s-head">${B.avatar(p.kind, p.color, 38, p.name)}<span class="nm">${esc(p.name)}${p.bot ? ' <small>电脑</small>' : online(p.id) ? '' : ' <small>掉线</small>'}</span><span class="s-pts">${p.pts}</span></div>
      <div class="s-disc">${disc}<span class="dc egg">${B.fish('egg', 22)}<i>${p.fish.egg}</i></span>${p.cooler.length ? `<span class="tag wait">冷藏 ${p.cooler.length}</span>` : ''}</div>
    </div>`;
  }
  function showReport(lines) {
    if (!lines.length) return;
    const el = $('report');
    el.innerHTML = lines.slice(-3).map(esc).join('<br>');
    el.classList.remove('hidden');
    clearTimeout(reportTimer); reportTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }
  function renderAll() {
    $('sCode').textContent = code || '----';
    $('ovLobby').classList.toggle('hidden', state.phase !== 'lobby');
    $('ovEnd').classList.toggle('hidden', state.phase !== 'end');
    if (state.phase === 'lobby') { renderLobby(); placeSolo(); return; }
    const v = G.viewFor(state);
    $('sRound').textContent = v.lastRound ? '最后一轮' : v.round;
    $('sBag').textContent = v.bag;
    const tp = v.players.find(p => p.id === v.turn);
    $('sTurn').innerHTML = tp ? `${B.avatar(tp.kind, tp.color, 54, tp.name)}<span><small>轮到</small><b>${esc(tp.name)}</b></span>` : '';
    B.belt($('belt'), v);
    $('nets').innerHTML = v.nets.map((n, i) => B.net(n, i)).join('');
    $('bosses').innerHTML = v.bosses.map(b => B.boss(b)).join('') +
      (v.king.active ? B.boss({ id: 'king', name: v.king.name, cost: v.king.cost, by: v.king.by ? [v.king.by] : [], pts: v.king.pts, next: v.king.by ? null : v.king.pts })
        : `<div class="boss-c locked"><div class="b-name">${esc(v.king.name)}</div><small>有人到 ${G.KING_AT} 分才出现</small></div>`);
    $('plist').innerHTML = v.players.map(p => scoreRow(p, v)).join('');
    if (SOLO) $('pstrip').innerHTML = v.players.map(p => scoreRow(p, v)).join('');
    $('log').innerHTML = v.log.slice().reverse().map(l => `<div class="${l.big ? 'big' : ''}">${esc(l.text)}</div>`).join('');
    // 新日志弹出来
    const all = state.log.map(l => l.text);
    if (all.length > lastLogLen || state.phase === 'end') showReport(all.slice(lastLogLen));
    lastLogLen = all.length;
    if (state.phase === 'end') renderEnd(v);
    placeSolo();
  }
  function renderEnd(v) {
    const r = v.result;
    const win = r.winners.map(id => v.players.find(p => p.id === id).name).join('、');
    $('ovEndBody').innerHTML = `<div class="banner">收工！${esc(win)} 赢了</div>` +
      '<div class="slips">' + r.rows.map((row, i) => `<div class="slip"><h3>${esc(T.company)} · 收购清单<br>第 ${i + 1} 名 · ${esc(row.name)}</h3>` +
        row.lines.map(l => `<div class="r"><span>${esc(l[0])}</span><span>${l[1] ? '+' + l[1] : 0}</span></div>`).join('') +
        `<div class="r"><span>装备件数</span><span>${row.gear}</span></div><div class="r total"><span>合计</span><span>${row.pts} ${esc(T.currency)}</span></div></div>`).join('') + '</div>' +
      '<div class="row"><button class="primary" id="btnAgain" style="font-size:22px">再开一局</button><button class="ghost" id="btnLobby">回大厅（换人）</button></div>';
    $('btnAgain').onclick = () => { freshGame(); G.startGame(state); lastLogLen = 0; update(); };
    $('btnLobby').onclick = () => { freshGame(); update(); };
  }
  window.GrizzHost = { get state() { return state; }, update }; // 调试用
  renderAll();
})();
