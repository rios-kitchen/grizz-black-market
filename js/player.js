/* 熊先生黑市 — 手机手柄：看自己的鱼和装备，轮到自己时选一件事做。
 * 加 ?host=1 时这台手机自己开房间（规则在 room.js 里跑），房主直接用它当手柄，不用开主屏幕。 */
(function () {
  'use strict';
  const G = Grizz, B = Board, $ = (id) => document.getElementById(id), esc = B.esc;
  const params = new URLSearchParams(location.search);
  const store = { get(k, s) { try { return (s ? sessionStorage : localStorage).getItem(k); } catch (e) { return null; } },
                  set(k, v, s) { try { (s ? sessionStorage : localStorage).setItem(k, v); } catch (e) {} } };
  let cid = store.get('grizz-cid', true);
  if (!cid) { cid = 'c' + Math.random().toString(36).slice(2, 10); store.set('grizz-cid', cid, true); }

  const T = G.TEXT;
  document.title = T.title + ' · 手柄';
  document.querySelectorAll('[data-title]').forEach(e => { e.firstChild.textContent = T.title; });
  let conn = null, view = null, me = null, sel = null, lastTurn = null, give = {}, msg = '', tab = 'belt', want = null; // want：从「还缺」点过来要找的鱼
  let online = new Set(), sheetOpen = false, watchers = 0, roomCode = '';
  // ---------- 手机开房间 ----------
  const HOST = params.get('host') === '1';
  let room = null;
  if (HOST) {
    room = Room.create({
      onReady(c) { $('inCode').value = c; $('joinMsg').textContent = ''; $('btnJoin').disabled = false; },
      onError(t) { $('joinMsg').textContent = t; msg = t; if (view) render(); },
    });
    $('codeRow').classList.add('hidden');
    $('joinHint').innerHTML = '用这台手机开房间：它就是房间，也是你的手柄，不用开主屏幕。<br>开好以后点「分享房间」把链接或二维码发给朋友。';
    $('btnJoin').textContent = '开房间';
    $('btnJoin').disabled = true;
    $('joinMsg').textContent = '正在开房间……';
    $('hostAlt').classList.remove('hidden');
    $('hostAlt').querySelector('a').href = 'host.html?screen=1' + (Net.LOCAL ? '&local=1' : '');
  }
  const ctl = (op) => conn && conn.send({ t: 'ctl', op });
  if (HOST) window.GrizzRoom = room; // 调试用

  if (!HOST) $('inCode').value = (params.get('room') || store.get('grizz-room', true) || '').toUpperCase();
  $('inName').value = store.get('grizz-name') || '';
  let kind = G.KINDS.includes(store.get('grizz-kind')) ? store.get('grizz-kind') : 'squid';
  const KIND_LABEL = { squid: '鱿鱼', octo: '章鱼' };
  function drawKindPick() {
    $('kindPick').innerHTML = G.KINDS.map(k => `<button type="button" class="kbtn${k === kind ? ' on' : ''}" data-kind="${k}" aria-pressed="${k === kind}">${B.avatar(k, '#c8f53d', 52, $('inName').value)}<span>${KIND_LABEL[k]}</span></button>`).join('');
  }
  $('kindPick').onclick = (ev) => { const b = ev.target.closest('[data-kind]'); if (!b || $('btnJoin').disabled) return; kind = b.dataset.kind; drawKindPick(); };
  drawKindPick();
  $('inName').addEventListener('input', drawKindPick);
  $('btnJoin').onclick = doJoin;
  // 刷新后自动重新连回本局（同一个标签页记得房间码和身份）
  const rejoin = !HOST && store.get('grizz-joined', true) === $('inCode').value && $('inName').value;
  if (!HOST && (params.get('auto') === '1' || rejoin) && $('inCode').value && $('inName').value) doJoin();

  function doJoin() {
    const code = $('inCode').value.trim().toUpperCase(), name = $('inName').value.trim();
    if (code.length !== 4) { $('joinMsg').textContent = HOST ? '房间还没开好，稍等一下' : '房间码是 4 个字母'; return; }
    if (!name) { $('joinMsg').textContent = '起个名字吧'; return; }
    store.set('grizz-name', name); store.set('grizz-kind', kind);
    if (HOST) { hostJoin(name); return; }
    store.set('grizz-room', code, true); store.set('grizz-joined', code, true);
    $('joinMsg').textContent = '连接中……';
    $('btnJoin').disabled = true;
    conn = Net.join(code, {
      onOpen() { conn.send({ t: 'join', cid, name, kind }); $('joinMsg').textContent = '已连上，等待主机回应……'; },
      onMessage(m) {
        if (m.t === 'state') onState(m);
        if (m.t === 'error') { msg = m.text; if (view) render(); else $('joinMsg').textContent = m.text; }
      },
      onClose() { $('joinMsg').textContent = '连接断了，正在重连……'; },
      onStatus(t) { $('joinMsg').textContent = t; },
      onError(t) { $('joinMsg').textContent = t; $('btnJoin').disabled = false; },
    });
    setInterval(() => { if (!view && conn) conn.send({ t: 'join', cid, name, kind }); }, 3000);
  }

  // 房主：本机手柄直接接到房间上，不走网络
  function hostJoin(name) {
    conn = room.local((m) => { if (m.t === 'state') onState(m); if (m.t === 'error') { msg = m.text; render(); } });
    conn.send({ t: 'join', cid, name, kind });
    keepAwake();
  }
  // 房主的手机就是房间：尽量别让屏幕自己熄灭（锁屏或切到别的应用，朋友们可能会断线）
  let wakeLock = null;
  function keepAwake() {
    if (!('wakeLock' in navigator)) return;
    navigator.wakeLock.request('screen').then(l => { wakeLock = l; }).catch(() => {});
  }
  document.addEventListener('visibilitychange', () => { if (HOST && !document.hidden && view) keepAwake(); });

  function onState(m) {
    const first = !view;
    view = m.view; me = m.me; online = new Set(m.online || []); watchers = m.watchers || 0; if (m.code) roomCode = m.code;
    if (view.turn !== lastTurn) {
      if (view.turn === me || (sel && sel.reserve)) sel = null; // 轮到自己时重新选；别人行动时保留预览
      give = {}; msg = '';
      if (view.turn === me && lastTurn !== null && navigator.vibrate) navigator.vibrate(120); // 轮到我了
      if (view.turn === me && view.firstMove) tab = 'net'; // 先手第一轮只能捞网：直接打开渔网页
      // 回合开始的音效：轮到自己是更亮的三连音，别人的回合是轻的两声
      if (!first && view.phase === 'play' && view.turn) { if (view.turn === me) Sfx.mine(); else Sfx.turn(); }
      lastTurn = view.turn;
    }
    if (view.must && view.turn === me) sel = null;
    if (first) { $('joinBox').classList.add('hidden'); $('game').classList.remove('hidden'); }
    // 有新的行动记录：顶部短暂叠加显示最新的那一条（刚连上时不弹旧记录）
    const n = view.logCount || 0;
    // 只在对局中弹：波次结束、整场结束时页面上已经有大标题了
    if (!first && n !== lastLogCount && view.log.length && view.phase === 'play') {
      // 加分的那一条后面可能还跟着「金蛋孵化」「到 16 分了」：两条都显示，别把分数漏掉
      const last = view.log[view.log.length - 1], scored = view.log.slice(-Math.max(1, n - lastLogCount)).reverse().find(l => l.now != null);
      showAct(scored && scored !== last ? [scored, last] : [last]);
    }
    lastLogCount = n;
    render();
  }
  let lastLogCount = 0, actTimer = null;
  const ACT_MS = 3000;
  function showAct(list) {
    const el = $('actToast');
    el.innerHTML = list.map(l => `<div>${B.logLine(l, true)}</div>`).join('');
    el.classList.toggle('big', list.some(l => l.big));
    el.classList.remove('hidden', 'out');
    placeAct();
    void el.offsetWidth; el.classList.add('in'); // 重新触发滑入动画
    clearTimeout(actTimer);
    actTimer = setTimeout(() => { el.classList.remove('in'); el.classList.add('out'); actTimer = setTimeout(() => el.classList.add('hidden'), 250); }, ACT_MS);
  }
  $('actToast').onclick = () => { clearTimeout(actTimer); $('actToast').classList.add('hidden'); }; // 点一下就收起
  // 行动提示叠在底部操作条（「还没轮到你……」那一栏）上面，不挡顶部的鱼数；点一下就收起，露出下面的按钮
  function placeAct() {
    requestAnimationFrame(() => {
      const bar = document.querySelector('#game .actbar'), el = $('actToast');
      if (!bar) { el.style.bottom = '12px'; el.style.minHeight = ''; return; }
      const r = bar.getBoundingClientRect();
      // 离屏幕底边至少留 12px：贴底的话，iPhone 的 Safari 会把整条工具栏染成提示的颜色
      const gap = Math.max(0, window.innerHeight - r.bottom), lift = Math.max(0, 12 - gap);
      el.style.bottom = gap + lift + 'px';
      el.style.minHeight = Math.max(0, r.height - lift) + 'px'; // 顶边和操作条齐平，正好盖住里面的字和按钮
    });
  }

  // ---------- 房主（手机开的房间） ----------
  function hostLobby() {
    const v = view, n = v.players.length;
    const tag = (q) => q.bot ? '<span class="tag wait">电脑</span>' : q.id === me ? '<span class="tag">房主</span>' : online.has(q.id) ? '<span class="tag">在线</span>' : '<span class="tag wait">掉线</span>';
    return `<div class="card host-lobby"><div class="logo" style="font-size:30px">${esc(T.title)}</div>
      <p class="center"><span class="sticker">你是房主</span></p>
      <div class="center"><small class="muted">房间码</small><div class="code">${esc(roomCode)}</div></div>
      <button class="primary share-btn" data-share>分享房间</button>
      <h3>已加入 <span class="num">${n}</span>/${G.MAX} 人</h3>
      <div class="plist">${v.players.map(q => `<div class="prow">${B.avatar(q.kind, q.color, 40, q.name)}<span class="nm">${esc(q.name)}${q.id === me ? '（你）' : ''}</span>${tag(q)}</div>`).join('')}</div>
      <div class="row"><button class="ghost" data-ctl="addBot" ${n >= G.MAX ? 'disabled' : ''}>加电脑玩家</button><button class="ghost" data-ctl="removeBot" ${v.players.some(q => q.bot) ? '' : 'disabled'}>减电脑玩家</button></div>
      <button class="primary" data-ctl="start" ${n >= 2 ? '' : 'disabled'} style="width:100%;font-size:22px">开张收鱼</button>
      <button class="ghost" data-rules style="width:100%">怎么玩</button>
      ${phoneWays()}
      <p class="muted tip">2–8 人开局，建议 2–4 人。人不够可以加电脑玩家。${watchers ? `正在观战：${watchers} 个屏幕。` : ''}<br>你的手机就是房间：对局中别锁屏，也别切到别的应用太久，不然大家可能会断线。</p>
      ${msg ? `<p class="muted">${esc(msg)}</p>` : ''}</div>`;
  }
  function bindHost(el) {
    el.querySelectorAll('[data-ctl]').forEach(b => b.onclick = () => { b.disabled = true; ctl(b.dataset.ctl); });
    el.querySelectorAll('[data-share]').forEach(b => b.onclick = openShare);
    el.querySelectorAll('[data-quit]').forEach(b => b.onclick = () => { if (confirm('结束本局，回到大厅？')) { closeSheet(); ctl('toLobby'); } });
  }
  // 加入链接：朋友打开就能直接填好房间码
  function pageUrl(page) {
    const u = new URL(page, location.href); u.search = ''; u.hash = '';
    u.searchParams.set('room', roomCode);
    if (Net.LOCAL) u.searchParams.set('local', '1');
    return u.toString();
  }
  function openShare() {
    closeSheet(); // 从「全场」面板里点进来时先收起它，不然二维码会被挡在下面
    const join = pageUrl('play.html'), watch = pageUrl('watch.html');
    const text = `来玩${T.title}！房间码 ${roomCode}，点链接加入：${join}`;
    $('shareBody').innerHTML = `<div class="center"><small class="muted">房间码</small><div class="code">${esc(roomCode)}</div></div>
      <div class="qr share-qr" id="shareQr"></div>
      <p class="muted center tip">朋友用手机扫二维码，或者打开下面的链接，就能直接加入。</p>
      <div class="share-link"><input readonly value="${esc(join)}" id="shareJoin"><button class="ghost" data-copy="${esc(text)}">复制</button></div>
      ${navigator.share ? '<button class="primary" id="shareNative" style="width:100%">发给朋友（微信、QQ、Discord…）</button>' : ''}
      <h3>观战屏</h3>
      <p class="muted tip">想在电脑、平板、电视或另一台手机上看主屏幕的画面，打开这个链接（只看不玩）：</p>
      <div class="share-link"><input readonly value="${esc(watch)}"><button class="ghost" data-copy="${esc(watch)}">复制</button></div>`;
    if (window.QRCode) { new QRCode($('shareQr'), { text: join, width: 200, height: 200 }); } else $('shareQr').classList.add('hidden');
    bindCopy($('shareBody'));
    if ($('shareNative')) $('shareNative').onclick = () => navigator.share({ title: T.title, text: `来玩${T.title}！房间码 ${roomCode}`, url: join }).catch(() => {});
    $('shareJoin').onclick = (e) => e.target.select();
    $('share').classList.remove('hidden');
  }
  // 等待页里的「怎么看主屏幕」。观战屏只给复制：在这台手机上打开会离开手柄
  function phoneWays() {
    const url = roomCode ? pageUrl('watch.html') : '';
    return `<div class="phone-ways">${B.watchWays('主机用电脑开房间时，可以在 Discord 等语音通话里共享主屏幕', url ? `<span class="share-link"><input readonly aria-label="观战屏链接" value="${esc(url)}"><button class="ghost" data-copy="${esc(url)}">复制</button></span>` : '')}</div>`;
  }
  function bindCopy(el) { el.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => copy(b.dataset.copy, b)); }
  function copy(text, btn) {
    const done = () => { btn.textContent = '已复制'; setTimeout(() => { btn.textContent = '复制'; }, 1500); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => fallback());
    else fallback();
    function fallback() { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} t.remove(); }
  }
  $('shareClose').onclick = () => $('share').classList.add('hidden');
  $('share').onclick = (e) => { if (e.target === $('share')) $('share').classList.add('hidden'); };

  // ---------- 全场面板 ----------
  // 「怎么玩」：扫码进来的朋友不会经过首页，手柄上随时能看规则
  function openRules() { closeSheet(); $('rulesBody').innerHTML = B.rules(G); $('rules').classList.remove('hidden'); }
  $('rulesClose').onclick = () => $('rules').classList.add('hidden');
  $('rules').onclick = (e) => { if (e.target === $('rules')) $('rules').classList.add('hidden'); };
  document.addEventListener('click', (e) => { if (e.target.closest('[data-rules]')) openRules(); });
  // 键盘：在列表行上按回车或空格＝点一下
  $('game').addEventListener('keydown', (e) => {
    const el = e.target.closest('[role="button"]');
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); const id = [...el.attributes].find(a => a.name.startsWith('data-'));
    el.click();
    if (id) { const again = $('game').querySelector(`[${id.name}="${id.value}"]`); if (again) again.focus(); } // 重画后焦点留在同一行
  });
  function openSheet() { sheetOpen = true; renderSheet(); }
  function closeSheet() { sheetOpen = false; $('sheet').classList.add('hidden'); }
  $('sheetClose').onclick = closeSheet;
  $('sheet').onclick = (e) => { if (e.target === $('sheet')) closeSheet(); }; // 点面板外面的暗处也能关
  function renderSheet() {
    if (!sheetOpen || !view) return;
    const v = view;
    let body = '';
    if (v.phase === 'play') {
      $('sheetTitle').textContent = `全场 · 第 ${v.wave}/${v.waves} 波 · ${v.lastRound ? '最后一轮' : `第 ${v.round} 轮`}`;
      body = `<p class="muted tip">${Screen.legend()}</p><div class="plist">${v.players.map(p => Screen.scoreRow(p, v, (id) => online.has(id))).join('')}</div>` +
        `<h3>行动记录</h3><div class="logbox">${Screen.logHtml(v)}</div>` +
        `${HOST ? '<div class="row host-tools"><button class="ghost" data-share>分享房间</button><button class="ghost" data-quit>结束本局</button></div>' : ''}<div class="row host-tools"><button class="ghost" data-rules>怎么玩</button></div>`;
    } else if (v.phase === 'waveEnd' || v.phase === 'end') {
      $('sheetTitle').textContent = '所有人的小票';
      body = `<div class="sheet-end">${Screen.endHtml(v)}</div>`;
    } else { closeSheet(); return; }
    $('sheetBody').innerHTML = body;
    bindHost($('sheetBody'));
    $('sheet').classList.remove('hidden');
  }
  const myself = () => view && view.players.find(p => p.id === me);
  // 金蛋角标：最旧的那个还能用几回合（包括正在进行的这回合），只剩 1 回合时变红
  function eggBadge(p) {
    if (!p.eggLeft || !p.eggLeft.length) return '';
    const n = Math.max(1, Math.min(...p.eggLeft));
    return `<small class="hatch${n <= 1 ? ' hatch-last' : ''}" title="金蛋放 ${G.HATCH} 回合会孵化成随机一条鱼">${B.icon('hourglass', 15)}${n}</small>`;
  }
  // 刷新确认：手柄刷新后会自动连回来
  if (HOST) Net.guardRefresh(() => !!view, () => '你的手机就是房间：刷新会关掉房间，所有人都要重新加入。确定要刷新吗？');
  else Net.guardRefresh(() => !!view && view.phase !== 'end',
    () => '刷新会断开连接，几秒后自动重新连回本局（对局不会丢，但刷新期间轮到你会卡住大家）。确定要刷新吗？');
  function send(a) { conn.send({ t: 'act', a }); sel = null; give = {}; msg = '已提交……'; render(); }

  // ---------- 画面 ----------
  function render() {
    const root = $('game');
    if (!view) return;
    renderSheet();
    const p = myself();
    if (view.phase === 'lobby' && HOST) { root.innerHTML = hostLobby(); bindHost(root); bindCopy(root); return; }
    if (view.phase === 'lobby') {
      root.innerHTML = `<div class="card center"><div class="logo" style="font-size:30px">${esc(T.title)}</div><p><span class="sticker">已会合</span></p><p>等主机开张……</p><p><button class="ghost" data-rules>先看看怎么玩</button></p>
        <div class="plist">${view.players.map(q => `<div class="prow">${B.avatar(q.kind, q.color, 40, q.name)}<span class="nm">${esc(q.name)}${q.id === me ? '（你）' : ''}</span>${q.bot ? '<span class="tag wait">电脑</span>' : ''}</div>`).join('')}</div>${phoneWays()}</div>`;
      bindCopy(root); return;
    }
    if (view.phase === 'waveEnd') {
      const r = view.waveResult, row = r.rows.findIndex(x => x.id === me);
      root.innerHTML = `<div class="end-phone"><div class="banner" style="font-size:36px">第 ${r.wave} 波收工</div>
        ${row >= 0 ? B.slip(r.rows[row], row, T, `第 ${r.wave} 波`) : ''}<button class="ghost" data-all>看所有人的小票</button>${HOST ? `<button class="primary" data-ctl="nextWave">开始第 ${r.wave + 1} 波</button><p class="muted center">累计分低的先行动</p>` : `<p class="muted center">等主机开第 ${r.wave + 1} 波（累计分低的先行动）</p>`}</div>`;
      root.querySelector('[data-all]').onclick = openSheet; bindHost(root);
      return;
    }
    if (view.phase === 'end') {
      const r = view.result, row = r.rows.findIndex(x => x.id === me);
      const won = r.winners.includes(me);
      const winNames = r.winners.map(id => (view.players.find(q => q.id === id) || {}).name).filter(Boolean).join('、');
      root.innerHTML = `<div class="end-phone"><div class="banner${won ? '' : ' bad'}" style="font-size:36px">${won ? '你赢了！' : '收工'}</div>
        ${row >= 0 ? `<div class="end-rank"><span class="sticker">第 ${row + 1} 名</span>${won ? (r.winners.length > 1 ? `和 ${esc(r.winners.filter(id => id !== me).map(id => (view.players.find(q => q.id === id) || {}).name).join('、'))} 并列第一` : '') : `${esc(winNames)} 赢了`}</div>` : ''}
        ${row >= 0 ? B.slip(r.rows[row], row, T, '三波合计') : ''}<button class="ghost" data-all>看所有人的小票</button>${HOST ? '<button class="primary" data-ctl="again">再开一局</button><button class="ghost" data-ctl="toLobby">回大厅（换人）</button>' : '<p class="muted center">等主机点「再开一局」</p>'}</div>`;
      root.querySelector('[data-all]').onclick = openSheet; bindHost(root);
      return;
    }
    if (!p) { const w = new URL('watch.html', location.href); w.search = ''; w.searchParams.set('room', $('inCode').value.trim().toUpperCase()); if (Net.LOCAL) w.searchParams.set('local', '1');
      root.innerHTML = `<div class="card">本局已经开始了，你现在是观众。下一局开张前再加入。<p><a href="${esc(w.toString())}"><button class="ghost" style="width:100%">打开观战屏看全场</button></a></p></div>`; return; }
    const myTurn = view.turn === me;
    const tp = view.players.find(q => q.id === view.turn);
    const held = G.FISH.reduce((t, f) => t + p.fish[f], 0) + p.fish.egg;
    // 顶部钱包：一直固定在屏幕上方，随时看得到自己有几条鱼
    const wallet = `<div class="wallet${myTurn ? ' now' : ''}">
      <div class="w-fish">${G.FISH.map(f => `<div class="wf" style="--fc:${G.FISH_COLOR[f]}">${B.fish(f, 56)}<b>${p.fish[f]}</b>${p.disc[f] ? `<small title="装备永久折扣">+${p.disc[f]}</small>` : ''}</div>`).join('')}
        <div class="wf egg" style="--fc:${G.FISH_COLOR.egg}">${B.fish('egg', 56)}<b>${p.fish.egg}</b>${eggBadge(p)}</div></div>
      <div class="w-status"><span class="w-st">${myTurn ? '轮到你了！' : `等 ${esc(tp ? tp.name : '')} 行动……`}${view.lastRound ? ' · 最后一轮' : ''}</span><small class="w-wave">第 ${view.wave}/${view.waves} 波${view.wave > 1 ? ` · 累计 ${p.total} 分` : ''}</small></div>
      <div class="w-line"><span class="w-held${held >= G.HAND - 2 ? ' warn' : ''}">手里 ${held}/${G.HAND}</span><span class="w-pts"><small class="w-cap">本波</small><span class="pts-num" data-n="${p.pts}">${p.pts}</span><small>/${view.win} 分</small></span><button class="w-snd snd-btn" data-snd></button><button class="w-all" data-all title="看所有人的鱼、分数和行动记录">全场</button></div>
    </div>`;
    if (myTurn && view.must && view.must.type === 'discard') { root.innerHTML = wallet + discardUI(p); bindDiscard(p); return; }
    // 传送带每次都会转：按装备 id 找回它现在在第几格，转走了就取消选择
    if (sel && sel.type === 'belt' && sel.id) { const i = view.belt.findIndex(c => c && c.id === sel.id); if (i < 0) sel = null; else sel.i = i; }
    const o = myTurn ? view.opts : null;
    const kingOpen = view.king.active && !view.king.by;
    const TABS = [['belt', '传送带'], ['net', '渔网'], ['cooler', `后备箱 ${p.cooler.length}/${G.COOLER}`], ['boss', kingOpen ? `头目 ${B.icon('crown', 16)}` : '头目']];
    if (sel && sel.type === 'belt' && sel.reserve) tab = 'net'; // 预留时顺手拿鱼：去渔网里点一条
    // 轮到自己时，标签上的绿色数字＝这一页现在能做的事（先手第一轮只能捞网）
    const can = o ? { belt: view.firstMove ? 0 : o.buyBelt.length, net: o.nets.length, cooler: view.firstMove ? 0 : o.buyCooler.length,
      boss: view.firstMove ? 0 : o.bosses.length + (o.king ? 1 : 0) } : {};
    const tabs = `<div class="tabs" role="tablist">${TABS.map(([k, t]) => `<button class="tab${tab === k ? ' on' : ''}" role="tab" aria-selected="${tab === k}" data-tab="${k}">${t}${can[k] ? `<span class="tab-can" title="现在能做 ${can[k]} 件事">${can[k]}</span>` : ''}</button>`).join('')}</div>`;
    const status = (cost) => { const n = B.short(p, cost); return n ? `<span class="st bad">差 ${n}</span>` : '<span class="st ok">买得起</span>'; };
    const thumb = (c) => c.img ? `<img class="li-art" src="${esc(c.img)}" alt="" loading="lazy">` : '';
    const btn = (isSel) => `role="button" tabindex="0" aria-pressed="${!!isSel}"`; // 列表行可以用键盘和读屏软件操作
    const gearRow = (c, attr, isSel, extra) => `<div class="li${isSel ? ' sel' : ''}${B.short(p, c.price || c.cost) ? '' : ' ok'}" ${attr} ${btn(isSel)}>
      ${thumb(c)}<div class="li-main"><div class="li-name">${esc(c.name)}${c.pts ? `<span class="li-pts"><span class="pts-num" data-n="${c.pts}">${c.pts}</span>分</span>` : ''}${c.sale ? '<span class="li-sale">特价</span>' : ''}</div>
      <div class="li-sub"><span class="nw">算 1 条 ${B.fish(c.kind, 28)}${esc(G.FISH_NAME[c.kind])}</span> ${B.cost(c.price || c.cost, p)}</div></div>${extra || ''}${status(c.price || c.cost)}</div>`;
    if (tab !== 'net' || (sel && sel.reserve)) want = null;
    let list = '';
    if (tab === 'belt') {
      list = view.belt.map((c, i) => c ? gearRow(c, `data-belt="${i}"`, sel && sel.type === 'belt' && sel.i === i, `<span class="li-no">${i + 1}</span>`)
        : `<div class="li empty"><span class="li-no">${i + 1}</span>空托盘</div>`).join('');
      list = `<p class="muted tip">从上到下是传送带<span class="nw">第 1–8 格</span>，第 8 格下一次就转走了。</p>` + list;
    } else if (tab === 'net') {
      const picking = sel && sel.type === 'belt' && sel.reserve;
      list = (picking ? '<p class="tip pick-tip">预留时可以顺手拿 1 条鱼：点一条（也可以不拿）</p>' : '') + (want ? wantTip() : '') + view.nets.map((n, i) => `<div class="li net-li${sel && sel.type === 'net' && sel.i === i ? ' sel' : ''}" data-net="${i}" ${btn(sel && sel.type === 'net' && sel.i === i)} aria-label="渔网 ${i + 1}：${n.map(f => esc(G.FISH_NAME[f])).join('、')}">
        <span class="li-no">${i + 1}</span><div class="net-fish">${n.map((f, j) => `<span class="nf${picking && sel.net === i && sel.fish === j ? ' pick' : ''}${want && f !== want ? ' dim' : ''}" data-fish="${j}" style="--fc:${G.FISH_COLOR[f]}">${B.fish(f, 58)}</span>`).join('')}</div></div>`).join('');
    } else if (tab === 'cooler') {
      list = p.cooler.length ? p.cooler.map((c, i) => gearRow(c, `data-cooler="${i}"`, sel && sel.type === 'cooler' && sel.i === i)).join('') : '<p class="muted">后备箱是空的。在传送带上选一件装备点「预留」就能留着以后买。</p>';
    } else {
      const bossRow = (b, attr, isSel, done) => `<div class="li${isSel ? ' sel' : ''}${done ? ' done' : B.short(p, b.cost) ? '' : ' ok'}" ${attr} ${btn(isSel)}>
        ${B.fish(b.id, 44)}<div class="li-main"><div class="li-name">${esc(b.name)}<span class="li-pts"><span class="pts-num" data-n="+${b.next}">+${b.next}</span>分</span></div><div class="li-sub">${B.cost(b.cost, p)}</div></div>${done ? '<span class="st">打过了</span>' : status(b.cost)}</div>`;
      list = view.bosses.map((b, i) => bossRow(b, `data-boss="${i}"`, sel && sel.type === 'boss' && sel.i === i, b.by.includes(me))).join('') +
        (kingOpen ? bossRow({ id: view.king.id, name: view.king.name, cost: view.king.cost, next: view.king.pts }, 'data-king="1"', sel && sel.type === 'king', false)
          : `<p class="muted tip">${esc(view.king.name)}：${view.king.by ? '已经被打倒了' : `有人到 ${G.KING_AT} 分才出现`}</p>`);
    }
    root.innerHTML = wallet + tabs + `<div class="card list">${list}</div>` + actionBar(p, o);
    root.querySelectorAll('[data-all]').forEach(el => el.onclick = openSheet);
    root.querySelectorAll('[data-snd]').forEach(el => Sfx.button(el));
    root.querySelectorAll('[data-tab]').forEach(el => el.onclick = () => { tab = el.dataset.tab; want = null; if (sel && sel.reserve && tab !== 'net') sel.reserve = false; render(); });
    root.querySelectorAll('[data-belt]').forEach(el => el.onclick = () => { const i = +el.dataset.belt; sel = { type: 'belt', i, id: view.belt[i].id }; msg = ''; render(); });
    root.querySelectorAll('[data-net]').forEach(el => el.onclick = (ev) => {
      const i = +el.dataset.net;
      if (sel && sel.type === 'belt' && sel.reserve) { const f = ev.target.closest('[data-fish]'); if (f) { sel.net = i; sel.fish = +f.dataset.fish; render(); } return; }
      sel = { type: 'net', i }; msg = ''; render();
    });
    root.querySelectorAll('[data-cooler]').forEach(el => el.onclick = () => { sel = { type: 'cooler', i: +el.dataset.cooler }; msg = ''; render(); });
    root.querySelectorAll('[data-boss]').forEach(el => el.onclick = () => { sel = { type: 'boss', i: +el.dataset.boss }; msg = ''; render(); });
    root.querySelectorAll('[data-king]').forEach(el => el.onclick = () => { sel = { type: 'king' }; msg = ''; render(); });
    bindBar(p, o);
    if (!$('actToast').classList.contains('hidden')) placeAct();
  }

  // 底部固定的操作条：预览选中的东西、缺哪种鱼；轮到自己时才能执行（没轮到也能先预览）
  // 没选东西时的说明只在第 1 波第 1 轮显示，之后收起，把地方让给列表（「怎么玩」在「全场」里也有）
  function actionBar(p, o) {
    if (!sel && !msg && !(view.wave === 1 && view.round === 1)) return '';
    const wait = !o;
    const dis = (ok) => (ok && !wait ? '' : 'disabled');
    let head = wait ? '还没轮到你，可以先点东西看看缺什么' : view.firstMove ? '你是这一波的先手：第一轮只能捞网' : '<span class="nw">点一件装备、</span><span class="nw">一张渔网</span><span class="nw">或一只头目</span>', detail = '', btns = '';
    if (sel) {
      if (sel.type === 'net') { const n = view.nets[sel.i]; head = `渔网 ${sel.i + 1}`; detail = `拿走 ${n.map(f => B.fish(f, 30) + esc(G.FISH_NAME[f])).join('、')}`; btns = `<button class="primary" data-go="net" ${dis(true)}>捞网</button>`; }
      if (sel.type === 'belt') {
        const c = view.belt[sel.i];
        if (!c) { sel = null; return actionBar(p, o); }
        if (sel.reserve) {
          head = `预留 ${esc(c.name)}`;
          detail = sel.net != null ? `顺手拿 ${B.fish(view.nets[sel.net][sel.fish], 30)}${esc(G.FISH_NAME[view.nets[sel.net][sel.fish]])}` : '在上面的渔网里点 1 条鱼顺手拿走（可以不拿）';
          btns = `<button class="ghost" data-go="back">返回</button><button class="primary" data-go="reserve" ${dis(true)}>确认预留</button>`;
        } else {
          const buy = o && o.buyBelt.includes(sel.i), res = o && o.reserve.includes(sel.i);
          head = `${esc(c.name)}${c.pts ? ` · <span class="pts-num" data-n="${c.pts}">${c.pts}</span> 分` : ''}${c.sale ? ' · 清仓特价' : ''}`; detail = B.lackText(p, c.price) + (o && view.firstMove ? '<br><small class="muted">先手第一轮不能预留，只能捞网</small>' : '');
          btns = `<button class="ghost" data-go="toReserve" ${dis(res)}>预留</button><button class="primary" data-go="buyBelt" ${dis(buy)}>收购</button>`;
        }
      }
      if (sel.type === 'cooler') { const c = p.cooler[sel.i]; if (!c) { sel = null; return actionBar(p, o); } head = `${esc(c.name)}（后备箱）`; detail = B.lackText(p, c.cost); btns = `<button class="primary" data-go="buyCooler" ${dis(o && o.buyCooler.includes(sel.i))}>收购</button>`; }
      if (sel.type === 'boss') { const b = view.bosses[sel.i]; head = `${esc(b.name)} · <span class="pts-num" data-n="+${b.next}">+${b.next}</span> 分`; detail = b.by.includes(me) ? '你已经打过这只了' : B.lackText(p, b.cost) + (b.after != null ? `<br><small class="muted">这一轮已经有人打过，这一轮打还是 +${b.next}，下一轮降到 +${b.after}</small>` : ''); btns = `<button class="primary" data-go="boss" ${dis(o && o.bosses.includes(sel.i))}>讨伐</button>`; }
      if (sel.type === 'king') { head = `${esc(view.king.name)} · <span class="pts-num" data-n="+${view.king.pts}">+${view.king.pts}</span> 分`; detail = B.lackText(p, view.king.cost) + '<br><small class="muted">打倒后这一轮打完，这一波就结束</small>'; btns = `<button class="primary" data-go="king" ${dis(o && o.king)}>讨伐</button>`; }
    }
    return `<div class="actbar"><div class="ab-head"><span class="ab-txt">${msg ? esc(msg) : head}</span>${!sel && !msg ? '<button class="ab-rules" data-rules>怎么玩</button>' : ''}</div>${detail ? `<div class="ab-detail">${detail}</div>` : ''}${btns ? `<div class="row">${btns}</div>` : ''}</div>`;
  }
  // 从「还缺」跳到渔网时的提示：哪几张网里有这种鱼
  function wantTip() {
    const at = view.nets.map((n, i) => n.includes(want) ? i + 1 : 0).filter(Boolean), nm = esc(G.FISH_NAME[want]);
    return `<p class="tip pick-tip">${at.length ? `渔网 ${at.join('、')} 里有${nm}` : `现在渔网里没有${nm}`}</p>`;
  }
  function bindBar() {
    document.querySelectorAll('[data-want]').forEach(b => b.onclick = () => { want = b.dataset.want; tab = 'net'; render(); window.scrollTo(0, 0); });
    document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
      const g = b.dataset.go;
      if (g === 'net') want = null, send({ type: 'net', i: sel.i });
      if (g === 'buyBelt') send({ type: 'buy', from: 'belt', i: sel.i });
      if (g === 'buyCooler') send({ type: 'buy', from: 'cooler', i: sel.i });
      if (g === 'toReserve') { sel.reserve = true; sel.net = null; sel.fish = null; render(); }
      if (g === 'back') { sel.reserve = false; tab = 'belt'; render(); }
      if (g === 'reserve') send({ type: 'reserve', i: sel.i, net: sel.net, fish: sel.fish });
      if (g === 'boss') send({ type: 'boss', i: sel.i });
      if (g === 'king') send({ type: 'king' });
    });
  }

  // 鱼太多：选要放回鱼袋的
  function discardUI(p) {
    const over = G.FISH.reduce((t, f) => t + p.fish[f], 0) + p.fish.egg - G.HAND;
    const n = Object.values(give).reduce((a, b) => a + b, 0);
    return `<div class="card"><h3>鱼太多了</h3><p>手里最多 ${G.HAND} 条，要放回 <b class="num">${over}</b> 条（已选 ${n}）。</p>
      <div class="give">${G.FISH.concat('egg').map(f => `<div class="give-f">${B.fish(f, 52)}<span>${p.fish[f] - (give[f] || 0)}</span>
        <div class="row"><button class="ghost" data-dec="${f}" ${give[f] ? '' : 'disabled'}>－</button><b>${give[f] || 0}</b><button class="ghost" data-inc="${f}" ${(give[f] || 0) < p.fish[f] && n < over ? '' : 'disabled'}>＋</button></div></div>`).join('')}</div>
      <button class="primary" id="bGive" style="width:100%" ${n === over ? '' : 'disabled'}>放回鱼袋</button></div>`;
  }
  function bindDiscard() {
    document.querySelectorAll('[data-inc]').forEach(b => b.onclick = () => { const f = b.dataset.inc; give[f] = (give[f] || 0) + 1; render(); });
    document.querySelectorAll('[data-dec]').forEach(b => b.onclick = () => { const f = b.dataset.dec; give[f] = Math.max(0, (give[f] || 0) - 1); render(); });
    $('bGive').onclick = () => send({ type: 'discard', fish: give });
  }
})();
