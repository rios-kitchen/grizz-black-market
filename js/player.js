/* 熊先生黑市 — 手机手柄：看自己的鱼和装备，轮到自己时选一件事做 */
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
  let conn = null, view = null, me = null, sel = null, lastTurn = null, give = {}, msg = '', tab = 'belt';
  let online = new Set(), sheetOpen = false;

  $('inCode').value = (params.get('room') || store.get('grizz-room', true) || '').toUpperCase();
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
  const rejoin = store.get('grizz-joined', true) === $('inCode').value && $('inName').value;
  if ((params.get('auto') === '1' || rejoin) && $('inCode').value && $('inName').value) doJoin();

  function doJoin() {
    const code = $('inCode').value.trim().toUpperCase(), name = $('inName').value.trim();
    if (code.length !== 4) { $('joinMsg').textContent = '房间码是 4 个字母'; return; }
    if (!name) { $('joinMsg').textContent = '起个名字吧'; return; }
    store.set('grizz-name', name); store.set('grizz-kind', kind); store.set('grizz-room', code, true); store.set('grizz-joined', code, true);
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

  function onState(m) {
    const first = !view;
    view = m.view; me = m.me; online = new Set(m.online || []);
    if (view.turn !== lastTurn) {
      if (view.turn === me || (sel && sel.reserve)) sel = null; // 轮到自己时重新选；别人行动时保留预览
      give = {}; msg = '';
      if (view.turn === me && lastTurn !== null && navigator.vibrate) navigator.vibrate(120); // 轮到我了
      lastTurn = view.turn;
    }
    if (view.must && view.turn === me) sel = null;
    if (first) { $('joinBox').classList.add('hidden'); $('game').classList.remove('hidden'); }
    render();
  }

  // ---------- 全场面板 ----------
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
        `<h3>行动记录</h3><div class="logbox">${Screen.logHtml(v)}</div>`;
    } else if (v.phase === 'waveEnd' || v.phase === 'end') {
      $('sheetTitle').textContent = '所有人的小票';
      body = `<div class="sheet-end">${Screen.endHtml(v)}</div>`;
    } else { closeSheet(); return; }
    $('sheetBody').innerHTML = body;
    $('sheet').classList.remove('hidden');
  }
  const myself = () => view && view.players.find(p => p.id === me);
  // 金蛋角标：最旧的那个还能用几回合（包括正在进行的这回合），只剩 1 回合时变红
  function eggBadge(p) {
    if (!p.eggLeft || !p.eggLeft.length) return '';
    const n = Math.max(1, Math.min(...p.eggLeft));
    return `<small class="hatch${n <= 1 ? ' hatch-last' : ''}" title="金蛋放 ${G.HATCH} 回合会孵化成随机一条鲑鱼">${B.icon('hourglass', 15)}${n}</small>`;
  }
  // 刷新确认：手柄刷新后会自动连回来
  Net.guardRefresh(() => !!view && view.phase !== 'end',
    () => '刷新会断开连接，几秒后自动重新连回本局（对局不会丢，但刷新期间轮到你会卡住大家）。确定要刷新吗？');
  function send(a) { conn.send({ t: 'act', a }); sel = null; give = {}; msg = '已提交……'; render(); }

  // ---------- 画面 ----------
  function render() {
    const root = $('game');
    if (!view) return;
    renderSheet();
    const p = myself();
    if (view.phase === 'lobby') {
      root.innerHTML = `<div class="card center"><div class="logo" style="font-size:30px">${esc(T.title)}</div><p><span class="sticker">已报名</span></p><p>等主机开张……</p>
        <div class="plist">${view.players.map(q => `<div class="prow">${B.avatar(q.kind, q.color, 40, q.name)}<span class="nm">${esc(q.name)}${q.id === me ? '（你）' : ''}</span>${q.bot ? '<span class="tag wait">电脑</span>' : ''}</div>`).join('')}</div></div>`;
      return;
    }
    if (view.phase === 'waveEnd') {
      const r = view.waveResult, row = r.rows.findIndex(x => x.id === me);
      root.innerHTML = `<div class="end-phone"><div class="banner" style="font-size:34px">第 ${r.wave} 波收工</div>
        ${row >= 0 ? B.slip(r.rows[row], row, T, `第 ${r.wave} 波`) : ''}<button class="ghost" data-all>看所有人的小票</button><p class="muted center">等主机开第 ${r.wave + 1} 波（累计分低的先行动）</p></div>`;
      root.querySelector('[data-all]').onclick = openSheet;
      return;
    }
    if (view.phase === 'end') {
      const r = view.result, row = r.rows.findIndex(x => x.id === me);
      const won = r.winners.includes(me);
      root.innerHTML = `<div class="end-phone"><div class="banner${won ? '' : ' bad'}" style="font-size:34px">${won ? '你赢了！' : '收工'}</div>
        ${row >= 0 ? B.slip(r.rows[row], row, T, '三波合计') : ''}<button class="ghost" data-all>看所有人的小票</button><p class="muted center">等主机点「再开一局」</p></div>`;
      root.querySelector('[data-all]').onclick = openSheet;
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
      <div class="w-line"><span class="w-st">${myTurn ? '轮到你了！' : `等 ${esc(tp ? tp.name : '')} 行动……`}${view.lastRound ? ' · 最后一轮' : ''}<small class="w-wave">第 ${view.wave}/${view.waves} 波 · 累计 ${p.total} 分</small></span>
        <span class="w-held${held >= G.HAND - 2 ? ' warn' : ''}">手里 ${held}/${G.HAND}</span><span class="w-pts"><span class="pts-num" data-n="${p.pts}">${p.pts}</span><small>/${view.win} 分</small></span><button class="w-all" data-all title="看所有人的鱼、分数和行动记录">全场</button></div>
    </div>`;
    if (myTurn && view.must && view.must.type === 'discard') { root.innerHTML = wallet + discardUI(p); bindDiscard(p); return; }
    // 传送带每次都会转：按装备 id 找回它现在在第几格，转走了就取消选择
    if (sel && sel.type === 'belt' && sel.id) { const i = view.belt.findIndex(c => c && c.id === sel.id); if (i < 0) sel = null; else sel.i = i; }
    const o = myTurn ? view.opts : null;
    const kingOpen = view.king.active && !view.king.by;
    const TABS = [['belt', '传送带'], ['net', '渔网'], ['cooler', `后备箱 ${p.cooler.length}/${G.COOLER}`], ['boss', kingOpen ? `头目 ${B.icon('crown', 16)}` : '头目']];
    if (sel && sel.type === 'belt' && sel.reserve) tab = 'net'; // 预留时顺手拿鱼：去渔网里点一条
    const tabs = `<div class="tabs">${TABS.map(([k, t]) => `<button class="tab${tab === k ? ' on' : ''}" data-tab="${k}">${t}</button>`).join('')}</div>`;
    const status = (cost) => { const n = B.short(p, cost); return n ? `<span class="st bad">差 ${n}</span>` : '<span class="st ok">买得起</span>'; };
    const thumb = (c) => c.img ? `<img class="li-art" src="${esc(c.img)}" alt="" loading="lazy">` : '';
    const gearRow = (c, attr, isSel, extra) => `<div class="li${isSel ? ' sel' : ''}${B.short(p, c.price || c.cost) ? '' : ' ok'}" ${attr}>
      ${thumb(c)}<div class="li-main"><div class="li-name">${esc(c.name)}${c.pts ? `<span class="li-pts"><span class="pts-num" data-n="${c.pts}">${c.pts}</span>分</span>` : ''}${c.sale ? '<span class="li-sale">特价</span>' : ''}</div>
      <div class="li-sub">算 1 条 ${B.fish(c.kind, 28)}${esc(G.FISH_NAME[c.kind])} · ${B.cost(c.price || c.cost, p)}</div></div>${extra || ''}${status(c.price || c.cost)}</div>`;
    let list = '';
    if (tab === 'belt') {
      list = view.belt.map((c, i) => c ? gearRow(c, `data-belt="${i}"`, sel && sel.type === 'belt' && sel.i === i, `<span class="li-no">${i + 1}</span>`)
        : `<div class="li empty"><span class="li-no">${i + 1}</span>空托盘</div>`).join('');
      list = `<p class="muted tip">从上到下是传送带第 1–8 格，第 8 格下一次就转走了。</p>` + list;
    } else if (tab === 'net') {
      const picking = sel && sel.type === 'belt' && sel.reserve;
      list = (picking ? '<p class="tip pick-tip">预留时可以顺手拿 1 条鱼：点一条（也可以不拿）</p>' : '') + view.nets.map((n, i) => `<div class="li net-li${sel && sel.type === 'net' && sel.i === i ? ' sel' : ''}" data-net="${i}">
        <span class="li-no">${i + 1}</span><div class="net-fish">${n.map((f, j) => `<span class="nf${picking && sel.net === i && sel.fish === j ? ' pick' : ''}" data-fish="${j}">${B.fish(f, 58)}</span>`).join('')}</div></div>`).join('');
    } else if (tab === 'cooler') {
      list = p.cooler.length ? p.cooler.map((c, i) => gearRow(c, `data-cooler="${i}"`, sel && sel.type === 'cooler' && sel.i === i)).join('') : '<p class="muted">后备箱是空的。在传送带上选一件装备点「预留」就能留着以后买。</p>';
    } else {
      const bossRow = (b, attr, isSel, done) => `<div class="li${isSel ? ' sel' : ''}${done ? ' done' : B.short(p, b.cost) ? '' : ' ok'}" ${attr}>
        ${B.fish(b.id, 44)}<div class="li-main"><div class="li-name">${esc(b.name)}<span class="li-pts"><span class="pts-num" data-n="+${b.next}">+${b.next}</span>分</span></div><div class="li-sub">${B.cost(b.cost, p)}</div></div>${done ? '<span class="st">打过了</span>' : status(b.cost)}</div>`;
      list = view.bosses.map((b, i) => bossRow(b, `data-boss="${i}"`, sel && sel.type === 'boss' && sel.i === i, b.by.includes(me))).join('') +
        (kingOpen ? bossRow({ id: 'king', name: view.king.name, cost: view.king.cost, next: view.king.pts }, 'data-king="1"', sel && sel.type === 'king', false)
          : `<p class="muted tip">${esc(view.king.name)}：${view.king.by ? '已经被打倒了' : `有人到 ${G.KING_AT} 分才出现`}</p>`);
    }
    root.innerHTML = wallet + tabs + `<div class="card list">${list}</div>` + actionBar(p, o);
    root.querySelectorAll('[data-all]').forEach(el => el.onclick = openSheet);
    root.querySelectorAll('[data-tab]').forEach(el => el.onclick = () => { tab = el.dataset.tab; if (sel && sel.reserve && tab !== 'net') sel.reserve = false; render(); });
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
  }

  // 底部固定的操作条：预览选中的东西、缺哪种鱼；轮到自己时才能执行（没轮到也能先预览）
  function actionBar(p, o) {
    const wait = !o;
    const dis = (ok) => (ok && !wait ? '' : 'disabled');
    let head = wait ? '还没轮到你，可以先点东西看看缺什么' : view.firstMove ? '你是这一波的先手：第一轮只能捞网' : '点一件装备、一张渔网或一只头目', detail = '', btns = '';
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
    return `<div class="actbar"><div class="ab-head">${msg ? esc(msg) : head}</div>${detail ? `<div class="ab-detail">${detail}</div>` : ''}<div class="row">${btns}</div></div>`;
  }
  function bindBar() {
    document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
      const g = b.dataset.go;
      if (g === 'net') send({ type: 'net', i: sel.i });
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
