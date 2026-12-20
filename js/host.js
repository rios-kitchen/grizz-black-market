/* 主屏幕：运行游戏逻辑、收发消息、渲染公共画面 */
(function () {
  'use strict';
  const G = Grizz, B = Board, $ = (id) => document.getElementById(id);
  const esc = B.esc;
  let state = G.createGame();
  let netStatus = null;
  function renderNet() {
    const el = document.getElementById('lNet'); if (!el || !netStatus) return;
    const ic = (v) => v === 'ok' ? '✅' : v === '连接中' ? '⏳' : '❌';
    el.textContent = '线路：直连 ' + ic(netStatus.direct) + '　中转 ' + Object.entries(netStatus.relays).map(([k, v]) => k + ' ' + ic(v)).join('　');
  }
  let code = null, net = null;
  const clients = new Map(); // connId -> { cid, name }
  let deadline = null, paused = false, pausedLeft = 0, pendingResolve = null, reportTimer = null;
  const REPORT_MS = 3500;

  function settings() { return { timer: +$('optTimer').value, rounds: +$('optRounds').value, difficulty: $('optDiff').value }; }

  // ---------- 联网 ----------
  net = Net.host({
    onReady(c) { code = c; renderAll(); },
    onMessage(id, m) {
      if (!m || !m.t) return;
      if (m.t === 'join') {
        const name = String(m.name || '').trim().slice(0, 10) || '打工仔';
        clients.set(id, { cid: m.cid, name });
        if (state.phase === 'lobby' && !state.players.find(p => p.id === m.cid)) {
          if (state.players.length >= 12) { net.send(id, { t: 'error', text: '房间满了（最多12人）' }); }
          else G.addPlayer(state, m.cid, uniqueName(name));
        }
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
  function startPlanningClock(extra) { deadline = Date.now() + settings().timer * 1000 + (extra || 0); paused = false; }
  function checkAllReady() {
    if (state.phase !== 'planning') return;
    const need = state.players.filter(p => online(p.id));
    if (need.length && need.every(p => state.orders[p.id])) {
      clearTimeout(pendingResolve); pendingResolve = setTimeout(resolve, 900);
    }
  }
  function resolve() {
    clearTimeout(pendingResolve);
    if (state.phase !== 'planning') return;
    G.resolveRound(state);
    showReport(state.lastReport);
    if (state.phase === 'planning') startPlanningClock(REPORT_MS);
    else deadline = null;
    sendAll(); renderAll();
  }
  function showReport(lines) {
    const el = $('report');
    const imp = lines.filter(t => /击倒|击败|投进|头目|爆炸|破土|锁定|举起|萤火虫|扣/.test(t));
    const show = (imp.length ? imp : lines).slice(0, 7);
    if (!show.length) return;
    el.innerHTML = show.map(esc).join('<br>');
    el.classList.remove('hidden');
    clearTimeout(reportTimer); reportTimer = setTimeout(() => el.classList.add('hidden'), REPORT_MS);
  }

  $('btnStart').onclick = () => {
    const st = settings();
    state.roundsPerWave = st.rounds; state.difficulty = st.difficulty;
    G.startNight(state); showReport(state.log.map(l => l.text)); startPlanningClock(REPORT_MS); sendAll(); renderAll();
  };
  $('btnPause').onclick = () => {
    if (state.phase !== 'planning') return;
    if (!paused) { pausedLeft = timeLeft(); paused = true; } else { deadline = Date.now() + pausedLeft; paused = false; }
    sendAll(); renderAll();
  };
  $('btnNow').onclick = () => resolve();
  $('btnQuit').onclick = () => { if (confirm('结束本局，回到大厅？')) backToLobby(); };
  function joinSelf() {
    const u = joinUrl(); window.open(u, '_blank');
  }
  $('btnJoinSelf').onclick = joinSelf; $('btnJoinSelf2').onclick = joinSelf;

  function backToLobby() {
    const old = state.players;
    state = G.createGame();
    old.filter(p => online(p.id)).forEach(p => { G.addPlayer(state, p.id, p.name); });
    deadline = null; paused = false;
    sendAll(); renderAll();
  }

  setInterval(() => {
    if (state.phase === 'planning' && !paused && deadline && Date.now() > deadline) resolve();
    renderTimer();
  }, 250);
  window.addEventListener('resize', () => renderAll());

  // ---------- 渲染 ----------
  function joinUrl() {
    const u = new URL('play.html', location.href);
    u.searchParams.set('room', code || '');
    if (Net.LOCAL) u.searchParams.set('local', '1');
    return u.toString();
  }
  let qrFor = null;
  function renderLobby() {
    $('lCode').textContent = code || '····';
    $('lUrl').textContent = code ? joinUrl() : '正在开房间……';
    if (location.protocol === 'file:' && !Net.LOCAL) $('lWarn').textContent = '提示：现在是直接打开的本地文件，朋友没法用这个链接。放到 GitHub Pages 上用网址打开就行。';
    if (Net.LOCAL) $('lWarn').textContent = '本机测试模式：只能在这台电脑的同一个浏览器里开手柄页。';
    if (code && qrFor !== code && window.QRCode) { $('qr').innerHTML = ''; new QRCode($('qr'), { text: joinUrl(), width: 160, height: 160 }); qrFor = code; }
    if (!window.QRCode) $('qr').classList.add('hidden');
    $('lCount').textContent = state.players.length;
    $('lPlayers').innerHTML = state.players.map(p => `<div class="prow"><span class="dot" style="--c:${p.color}">${esc(p.name[0])}</span><span>${esc(p.name)}</span><span class="st">${online(p.id) ? '🟢' : '⚪'}</span></div>`).join('') || '<div class="muted">等人加入……</div>';
    $('btnStart').disabled = state.players.length < 1;
  }
  function renderTimer() {
    const el = $('sTimer');
    if (state.phase !== 'planning') { el.textContent = '--'; el.classList.remove('hurry'); return; }
    const s = Math.ceil(timeLeft() / 1000);
    el.textContent = paused ? '⏸' : s + 's';
    el.classList.toggle('hurry', !paused && s <= 10);
    $('btnPause').textContent = paused ? '▶️ 继续' : '⏸ 暂停';
  }
  function renderAll() {
    $('sCode').textContent = code || '----';
    $('ovLobby').classList.toggle('hidden', state.phase !== 'lobby');
    if (state.phase === 'lobby') { renderLobby(); return; }
    const v = G.viewFor(state, null);
    $('sWave').textContent = state.kingWave ? '隐藏' : `${v.wave}/${v.maxWaves}`;
    $('sRound').textContent = `${v.round}/${v.roundsPerWave}`;
    $('sEggs').textContent = v.kingWave ? '打倒大块头' : `🥚 ${v.delivered}/${v.quota}`;
    $('sEvent').textContent = v.eventName;
    const wrap = $('boardWrap');
    B.fitBoard($('board'), wrap.clientWidth, wrap.clientHeight, v.W, v.H);
    B.render($('board'), v, {});
    $('plist').innerHTML = v.players.map(p => {
      const st = p.downed ? '🛟' : (p.ready ? '✅' : '🤔');
      const flags = (p.carrying ? '🥚' : '') + (p.subUsed || p.weapon.bear ? '' : '💣') + '🌪️'.repeat(p.specialsLeft) + (p.charged ? '⚡' : '');
      return `<div class="prow"><span class="dot" style="--c:${p.color}">${esc(p.name[0])}</span><span>${esc(p.name)}${online(p.id) ? '' : ' <span class="muted">(掉线)</span>'}<br><small class="muted">${p.weaponIcon} ${esc(p.weaponName)} ${flags}</small></span><span class="st">${st}</span></div>`;
    }).join('');
    $('log').innerHTML = v.log.slice().reverse().map(l => `<div class="${l.big ? 'big' : ''}">${esc(l.text)}</div>`).join('');
    // 波次结束
    $('ovWave').classList.toggle('hidden', state.phase !== 'waveEnd');
    if (state.phase === 'waveEnd') {
      const w = state.waveResults[state.waveResults.length - 1];
      $('ovWaveBody').innerHTML = `<h1>✅ 第 ${w.wave} 波完成</h1><p style="font-size:24px">交了 ${w.delivered}/${w.quota} 颗金蛋</p>` +
        (state.nextIsKing ? '<h2 style="color:var(--red)">……地面在震动。好像有什么大家伙来了。</h2><p>下一波全员发放熊先生武器！</p>' : '<p class="muted">喘口气，下一波武器会重新发。</p>') +
        `<button class="primary" id="btnNext" style="font-size:22px">下一波 ▶</button>`;
      $('btnNext').onclick = () => { G.nextWave(state); showReport(state.log.map(l => l.text)); startPlanningClock(REPORT_MS); sendAll(); renderAll(); };
    }
    $('ovNight').classList.toggle('hidden', state.phase !== 'nightEnd');
    if (state.phase === 'nightEnd' && state.result) {
      const r = state.result;
      $('ovNightBody').innerHTML = `<h1>${r.ok ? '🎉 夜班完成，全员下班！' : '🚁 夜班失败……'}</h1><p style="font-size:20px">完成 ${r.cleared} 波 · ${esc(r.rank)}</p>` +
        '<div class="slips">' + r.slips.map(sl => `<div class="slip"><h3>熊先生公司 · 工资单<br>${esc(sl.name)}</h3>` +
          sl.lines.map(l => `<div class="row"><span>${esc(l[0])}</span><span class="${l[1] < 0 ? 'neg' : ''}">${l[1] > 0 ? '+' : ''}${l[1]}</span></div>`).join('') +
          `<div class="row total"><span>实发</span><span>${sl.total} 熊币</span></div></div>`).join('') + '</div>' +
        '<button class="primary" id="btnAgain" style="font-size:20px">再来一晚</button>';
      $('btnAgain').onclick = backToLobby;
    }
    renderTimer();
  }
  window.GrizzHost = { get state() { return state; }, sendAll, renderAll, resolve }; // 调试用
  renderAll();
})();
