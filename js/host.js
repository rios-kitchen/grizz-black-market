/* 熊先生夜班 — 主屏幕：运行游戏逻辑、收发消息、渲染公共画面 */
(function () {
  'use strict';
  const G = Grizz, B = Board, $ = (id) => document.getElementById(id);
  const esc = B.esc;
  const T = G.TEXT;
  document.title = T.title + ' · 主屏幕';
  document.querySelectorAll('[data-title]').forEach(e => { e.firstChild.textContent = T.title; });
  if ($('subT')) $('subT').textContent = T.subtitle;
  let state = G.createGame();
  let code = null, net = null, netStatus = null;
  const clients = new Map(); // connId -> { cid, name }
  let deadline = null, paused = false, pausedLeft = 0, pendingResolve = null, reportTimer = null;
  const REPORT_MS = 3500;
  const SOLO = Net.SOLO; // 单人模式：手柄嵌在主屏幕里，不限时，提交就结算
  if (SOLO) document.body.classList.add('solo');

  function settings() { return { timer: +$('optTimer').value, rounds: +$('optRounds').value }; }

  // ---------- 联网 ----------
  net = Net.host({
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
          if (state.players.length >= 12) net.send(id, { t: 'error', text: '房间满了（最多12人）' });
          else G.addPlayer(state, m.cid, uniqueName(name), kind);
        }
        if (SOLO && state.phase === 'lobby' && state.players.length) { startNight(); return; } // 单人：报到就开工
        sendAll(); renderAll();
      } else if (m.t === 'order') {
        const c = clients.get(id); if (!c) return;
        if (G.submitOrder(state, c.cid, m.order)) { checkAllReady(); sendAll(); renderAll(); }
      } else if (m.t === 'unready') {
        const c = clients.get(id); if (!c) return;
        if (state.orders) delete state.orders[c.cid];
        sendAll(); renderAll();
      }
    },
    onLeave(id) {
      const c = clients.get(id); clients.delete(id);
      if (c && state.phase === 'lobby' && ![...clients.values()].some(x => x.cid === c.cid)) G.removePlayer(state, c.cid);
      sendAll(); renderAll();
    },
    onError(t) { $('lWarn').textContent = t; },
    onStatus(st) { netStatus = st; renderNet(); },
  });

  // 单人模式：把手柄页嵌进棋盘区域
  function mountSolo() {
    const u = new URL('play.html', location.href);
    u.search = ''; u.hash = '';
    u.searchParams.set('room', code); u.searchParams.set('solo', '1');
    const f = document.createElement('iframe');
    f.className = 'solo-pad'; f.title = '操作面板'; f.src = u.toString();
    $('boardWrap').appendChild(f);
  }
  function uniqueName(n) { let name = n, i = 2; while (state.players.some(p => p.name === name)) name = n + i++; return name; }
  function online(pid) { return [...clients.values()].some(c => c.cid === pid); }
  function timeLeft() { return paused ? pausedLeft : deadline ? Math.max(0, deadline - Date.now()) : 0; }

  function sendAll() {
    for (const [id, c] of clients) {
      const isPlayer = state.players.some(p => p.id === c.cid);
      net.send(id, { t: 'state', me: isPlayer ? c.cid : null, view: G.viewFor(state, isPlayer ? c.cid : null), left: timeLeft(), paused, code });
    }
  }

  // ---------- 流程 ----------
  function startPlanningClock(extra) { deadline = SOLO ? null : Date.now() + settings().timer * 1000 + (extra || 0); paused = false; }
  function checkAllReady() {
    if (state.phase !== 'planning') return;
    const need = state.players.filter(p => online(p.id));
    if (need.length && need.every(p => state.orders[p.id])) { clearTimeout(pendingResolve); pendingResolve = setTimeout(resolve, SOLO ? 300 : 900); }
  }
  function resolve() {
    clearTimeout(pendingResolve);
    if (state.phase !== 'planning') return;
    G.resolveRound(state);
    showReport(state.lastReport);
    if (state.phase === 'planning') startPlanningClock(REPORT_MS); else deadline = null;
    sendAll(); renderAll();
  }
  function showReport(lines) {
    const el = $('report');
    const imp = lines.filter(t => /击倒|击败|投进|头目|爆炸|破土|锁定|举起|萤火虫|扣|波/.test(t));
    const show = (imp.length ? imp : lines).slice(0, 6);
    if (!show.length) return;
    el.innerHTML = show.map(esc).join('<br>');
    el.classList.remove('hidden');
    clearTimeout(reportTimer); reportTimer = setTimeout(() => el.classList.add('hidden'), REPORT_MS);
  }
  function startNight() {
    state.roundsPerWave = settings().rounds;
    G.startNight(state); showReport(state.log.map(l => l.text)); startPlanningClock(REPORT_MS); sendAll(); renderAll();
  }
  function freshGame() {
    const old = state.players;
    state = G.createGame();
    old.filter(p => online(p.id)).forEach(p => G.addPlayer(state, p.id, p.name, p.kind, p.color));
    deadline = null; paused = false;
  }
  function backToLobby() { freshGame(); sendAll(); renderAll(); }
  function playAgain() { freshGame(); if (state.players.length) startNight(); else { sendAll(); renderAll(); } }

  $('btnStart').onclick = startNight;
  $('btnPause').onclick = () => {
    if (state.phase !== 'planning') return;
    if (!paused) { pausedLeft = timeLeft(); paused = true; } else { deadline = Date.now() + pausedLeft; paused = false; }
    sendAll(); renderAll();
  };
  $('btnNow').onclick = () => resolve();
  $('btnQuit').onclick = () => { if (confirm(SOLO ? '结束本局，重新开始？' : '结束本局，回到大厅？')) { if (SOLO) location.reload(); else backToLobby(); } };
  const joinSelf = () => window.open(joinUrl(), '_blank');
  $('btnJoinSelf').onclick = joinSelf; $('btnJoinSelf2').onclick = joinSelf;

  setInterval(() => {
    if (state.phase === 'planning' && !paused && deadline && Date.now() > deadline) resolve();
    renderTimer();
  }, 250);

  // ---------- 渲染 ----------
  function joinUrl() {
    const u = new URL('play.html', location.href);
    u.search = ''; u.hash = '';
    u.searchParams.set('room', code || '');
    if (Net.LOCAL) u.searchParams.set('local', '1');
    return u.toString();
  }
  function renderNet() {
    const el = $('lNet'); if (!el || !netStatus) return;
    const ic = (v) => v === 'ok' ? '通' : v === '连接中' ? '…' : '×';
    el.textContent = '线路：直连 ' + ic(netStatus.direct) + '　中转 ' + Object.entries(netStatus.relays).map(([k, v]) => k + ' ' + ic(v)).join('　');
  }
  const N = (k) => G.ENEMY[k].name;
  const LEGEND = [['small', N('small')], ['medium', N('medium')], ['big', N('big') + '：打相邻所有人'], ['steelhead', N('steelhead') + '：举起炸弹时同回合打 3 点引爆'],
    ['scrapper', N('scrapper') + '：白色弧线是正面，打侧面背后'], ['eelTail', N('eel') + '：只能打尾巴靶心'], ['mawsMark', N('maws') + '：在红圈上扔炸弹'],
    ['flyfish', N('flyfish') + '：用炸弹炸掉红色导弹舱'], ['basket', '蛋篮：投蛋射程 3']];
  $('legend').innerHTML = LEGEND.map(([id, t]) => `<span>${B.icon(id, 22)}${esc(t)}</span>`).join('') + '<span><b style="color:var(--mag)">!</b>＝下回合会攻击贴着它的人</span><span><b style="color:var(--mag)">●●</b>＝血量，回蛋篮旁边补满</span>';

  let qrFor = null;
  function prow(p, right) {
    return `<div class="prow">${B.avatar(p.kind, p.color, 40, p.name)}<span class="nm">${esc(p.name)}${right.sub ? `<br><small>${right.sub}</small>` : ''}</span>${right.tag || ''}</div>`;
  }
  function renderLobby() {
    $('lCode').textContent = code || '····';
    $('lUrl').textContent = code ? joinUrl() : '正在开房间……';
    if (Net.LOCAL) $('lWarn').textContent = '本机测试模式：只能在这台电脑的同一个浏览器里开手柄页。';
    else if (location.protocol === 'file:') $('lWarn').textContent = '现在是直接打开的本地文件，朋友没法用这个链接；用 GitHub Pages 网址打开。';
    if (code && qrFor !== code && window.QRCode) { $('qr').innerHTML = ''; new QRCode($('qr'), { text: joinUrl(), width: 170, height: 170 }); qrFor = code; }
    if (!window.QRCode) $('qr').classList.add('hidden');
    $('lCount').textContent = state.players.length;
    $('lPlayers').innerHTML = state.players.map(p => prow(p, { tag: online(p.id) ? '<span class="tag">在线</span>' : '<span class="tag wait">掉线</span>' })).join('') || '<div class="muted">等人加入……</div>';
    const sc = G.scaling(state.players.length || 1, 1);
    $('lScale').innerHTML = `<div><b>${sc.quota}</b><small>首波配额</small></div><div><b>${sc.bosses}</b><small>头目/波</small></div><div><b>${sc.bossCap}</b><small>同时头目</small></div><div><b>${sc.small}</b><small>${esc(T.mob)}/回合</small></div>`;
    $('btnStart').disabled = state.players.length < 1;
    renderNet();
  }
  function renderTimer() {
    const el = $('sTimer');
    if (state.phase !== 'planning') { el.textContent = '--'; el.classList.remove('hurry'); return; }
    const s = Math.ceil(timeLeft() / 1000);
    el.textContent = paused ? 'II' : s;
    el.classList.toggle('hurry', !paused && s <= 10);
    $('btnPause').textContent = paused ? '继续' : '暂停';
  }
  function slipHtml(sl) {
    return `<div class="slip"><h3>${esc(T.company)} · 工资单<br>${esc(sl.name)}</h3>` +
      sl.lines.map(l => `<div class="r"><span>${esc(l[0])}</span><span class="${l[1] < 0 ? 'neg' : ''}">${l[1] > 0 ? '+' : ''}${l[1]}</span></div>`).join('') +
      `<div class="r total"><span>实发</span><span>${sl.total} ${esc(T.currency)}</span></div></div>`;
  }
  function renderAll() {
    $('sCode').textContent = code || '----';
    $('ovLobby').classList.toggle('hidden', SOLO || state.phase !== 'lobby');
    $('ovWave').classList.toggle('hidden', state.phase !== 'waveEnd');
    $('ovNight').classList.toggle('hidden', state.phase !== 'nightEnd');
    if (state.phase === 'lobby') { renderLobby(); return; }
    const v = G.viewFor(state, null);
    $('sWave').textContent = state.kingWave ? 'EX' : `${v.wave}/${v.maxWaves}`;
    $('sRound').textContent = `${v.round}/${v.roundsPerWave}`;
    $('sEggs').innerHTML = v.kingWave ? `<span style="font-family:var(--title)">打倒${esc(N('king'))}</span>` : `${B.icon('egg', 26)} ${v.delivered}/${v.quota}`;
    $('sEvent').textContent = v.eventName;
    B.render($('board'), v, {});
    $('plist').innerHTML = v.players.map(p => {
      const tag = p.downed ? '<span class="tag down">倒地</span>' : p.hp === 1 && !p.ready ? '<span class="tag hurt">受伤</span>' : p.ready ? '<span class="tag">已提交</span>' : '<span class="tag wait">思考中</span>';
      const flags = [p.carrying ? '拿着蛋' : '', p.weapon.bear ? '' : (p.subUsed ? '' : '炸弹'), p.specialsLeft ? `大招×${p.specialsLeft}` : '', p.charged ? '已蓄力' : ''].filter(Boolean).join(' · ');
      return `<div class="prow"><span>${B.weaponIcon(p.weapon.cls, p.weapon.bear, 40)}</span><span class="nm" style="color:${p.color}">${esc(p.name)}${online(p.id) ? '' : '（掉线）'}<br><small>${esc(p.weaponName)} · ${flags}</small></span>${tag}</div>`;
    }).join('');
    $('log').innerHTML = v.log.slice().reverse().map(l => `<div class="${l.big ? 'big' : ''}">${esc(l.text)}</div>`).join('');
    if (state.phase === 'waveEnd') {
      const w = state.waveResults[state.waveResults.length - 1];
      $('ovWaveBody').innerHTML = `<div class="banner">第 ${w.wave} 波 完成！</div><p style="font-size:24px">交了 <span class="num">${w.delivered}/${w.quota}</span> 颗金蛋</p>` +
        (state.nextIsKing ? '<h2 style="color:var(--mag)">……地面在震动。好像有什么大家伙来了。</h2><p>下一波全员发放${esc(T.special)}武器！</p>' : '<p class="muted">喘口气，下一波武器会重新发。</p>') +
        `<button class="primary" id="btnNext" style="font-size:24px">下一波</button>`;
      $('btnNext').onclick = () => { G.nextWave(state); showReport(state.log.map(l => l.text)); startPlanningClock(REPORT_MS); sendAll(); renderAll(); };
    }
    if (state.phase === 'nightEnd' && state.result) {
      const r = state.result;
      $('ovNightBody').innerHTML = `<div class="banner${r.ok ? '' : ' bad'}">${r.ok ? '夜班完成，全员下班！' : '夜班失败……'}</div><p style="font-size:20px">完成 <span class="num">${r.cleared}</span> 波 · ${esc(r.rank)}</p>` +
        '<div class="slips">' + r.slips.map(slipHtml).join('') + '</div>' +
        '<div class="row"><button class="primary" id="btnAgain" style="font-size:22px">再来一晚</button>' + (SOLO ? '<button class="ghost" id="btnLobby">换个名字 / 角色</button>' : '<button class="ghost" id="btnLobby">回大厅（换人）</button>') + '</div>';
      $('btnAgain').onclick = playAgain;
      $('btnLobby').onclick = SOLO ? () => location.reload() : backToLobby;
    }
    renderTimer();
  }
  window.GrizzHost = { get state() { return state; }, sendAll, renderAll, resolve }; // 调试用
  renderAll();
})();
