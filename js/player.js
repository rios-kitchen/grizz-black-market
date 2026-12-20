/* 熊先生收购站 — 手机手柄：看自己的鱼和装备，轮到自己时选一件事做 */
(function () {
  'use strict';
  const G = Grizz, B = Board, $ = (id) => document.getElementById(id), esc = B.esc;
  const params = new URLSearchParams(location.search);
  const store = { get(k, s) { try { return (s ? sessionStorage : localStorage).getItem(k); } catch (e) { return null; } },
                  set(k, v, s) { try { (s ? sessionStorage : localStorage).setItem(k, v); } catch (e) {} } };
  let cid = store.get('grizz-cid', true);
  if (!cid) { cid = 'c' + Math.random().toString(36).slice(2, 10); store.set('grizz-cid', cid, true); }

  const T = G.TEXT;
  const SOLO = Net.SOLO;
  if (SOLO) {
    document.body.classList.add('solo');
    $('codeRow').classList.add('hidden');
    $('joinHint').textContent = '单人模式：起个名字，选好鱿鱼还是章鱼，报名后在右边加电脑玩家，再点「开张收鱼」。';
    $('btnJoin').textContent = '报名';
  }
  document.title = T.title + (SOLO ? ' · 单人' : ' · 手柄');
  document.querySelectorAll('[data-title]').forEach(e => { e.firstChild.textContent = T.title; });
  let conn = null, view = null, me = null, sel = null, lastTurn = null, give = {}, msg = '';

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
  if (params.get('auto') === '1' && $('inCode').value && $('inName').value) doJoin();

  function doJoin() {
    const code = $('inCode').value.trim().toUpperCase(), name = $('inName').value.trim();
    if (code.length !== 4) { $('joinMsg').textContent = '房间码是 4 个字母'; return; }
    if (!name) { $('joinMsg').textContent = '起个名字吧'; return; }
    store.set('grizz-name', name); store.set('grizz-kind', kind); store.set('grizz-room', code, true);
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
    view = m.view; me = m.me;
    if (view.turn !== lastTurn) {
      sel = null; give = {}; msg = '';
      if (view.turn === me && lastTurn !== null && navigator.vibrate) navigator.vibrate(120); // 轮到我了
      lastTurn = view.turn;
    }
    if (view.must && view.turn === me) sel = null;
    if (first) { $('joinBox').classList.add('hidden'); $('game').classList.remove('hidden'); }
    render();
  }
  const myself = () => view && view.players.find(p => p.id === me);
  function send(a) { conn.send({ t: 'act', a }); sel = null; give = {}; msg = '已提交……'; render(); }

  // ---------- 画面 ----------
  function render() {
    const root = $('game');
    if (!view) return;
    const p = myself();
    if (view.phase === 'lobby') {
      root.innerHTML = `<div class="card center"><div class="logo" style="font-size:30px">${esc(T.title)}</div><p><span class="sticker">已报名</span></p><p>${SOLO ? '在右边加电脑玩家，然后点「开张收鱼」。' : '等主机开张……'}</p>
        <div class="plist">${view.players.map(q => `<div class="prow">${B.avatar(q.kind, q.color, 40, q.name)}<span class="nm">${esc(q.name)}${q.id === me ? '（你）' : ''}</span>${q.bot ? '<span class="tag wait">电脑</span>' : ''}</div>`).join('')}</div></div>`;
      return;
    }
    if (view.phase === 'end') {
      const r = view.result, row = r.rows.findIndex(x => x.id === me);
      const won = r.winners.includes(me);
      root.innerHTML = `<div class="card center"><div class="banner${won ? '' : ' bad'}" style="font-size:34px">${won ? '你赢了！' : '收工'}</div>
        ${row >= 0 ? `<p style="font-size:20px">第 ${row + 1} 名 · ${r.rows[row].pts} 分</p>` : ''}<p class="muted">${SOLO ? '看左边的结算' : '看主屏幕，等主机开下一局'}</p></div>`;
      return;
    }
    if (!p) { root.innerHTML = '<div class="card">本局已经开始了，你现在是观众。下一局开张前再加入。</div>'; return; }
    const myTurn = view.turn === me;
    const tp = view.players.find(q => q.id === view.turn);
    const head = `<div class="card me-card${myTurn ? ' now' : ''}">
      <div class="s-head">${B.avatar(p.kind, p.color, 46, p.name)}<span class="nm">${esc(p.name)}<br><small class="muted">${myTurn ? '轮到你了！' : `等 ${esc(tp ? tp.name : '')} 行动……`}</small></span><span class="s-pts">${p.pts}<small>/${view.win}</small></span></div>
      <div class="inv">${G.FISH.map(f => `<div class="inv-f" style="--fc:${G.FISH_COLOR[f]}">${B.fish(f, 34)}<b>${p.fish[f]}</b><small>装备 +${p.disc[f]}</small></div>`).join('')}
        <div class="inv-f egg">${B.fish('egg', 34)}<b>${p.fish.egg}</b><small>万能</small></div></div>
      <small class="muted">手里 ${G.FISH.reduce((t, f) => t + p.fish[f], 0) + p.fish.egg}/${G.HAND} 条${view.lastRound ? ' · <b style="color:var(--yellow)">最后一轮！</b>' : ''}</small>
    </div>`;
    if (myTurn && view.must && view.must.type === 'discard') { root.innerHTML = head + discardUI(p); bindDiscard(p); return; }
    const o = myTurn ? view.opts : null;
    const can = (list, i) => o && list.includes(i);
    let html = head;
    html += `<div class="card"><h3>回转传送带</h3><p class="muted tip">最后 3 格是临期特价（少 1 条鱼）。绿边 = 买得起。</p><div class="hscroll">${view.belt.map((c, i) =>
      `<div class="plate${i >= G.SALE_FROM ? ' sale' : ''}">${B.card(c, { me: p, sel: sel && sel.type === 'belt' && sel.i === i, attr: c ? `data-belt="${i}"` : '' })}</div>`).join('')}</div></div>`;
    html += `<div class="card"><h3>渔网</h3><div class="nets small">${view.nets.map((n, i) => B.net(n, i, { size: 34, sel: sel && sel.type === 'net' && sel.i === i, pick: sel && sel.type === 'belt' && sel.reserve && sel.net === i ? sel.fish : null, attr: `data-net="${i}"` })).join('')}</div></div>`;
    if (p.cooler.length) html += `<div class="card"><h3>我的冷藏箱</h3><div class="hscroll">${p.cooler.map((c, i) => `<div class="plate">${B.card(c, { me: p, sel: sel && sel.type === 'cooler' && sel.i === i, attr: `data-cooler="${i}"` })}</div>`).join('')}</div></div>`;
    const bosses = view.bosses.slice();
    html += `<div class="card"><h3>讨伐头目</h3><div class="bosses small">${bosses.map((b, i) => B.boss(b, { me: p, sel: sel && sel.type === 'boss' && sel.i === i, attr: `data-boss="${i}"` })).join('')}${
      view.king.active && !view.king.by ? B.boss({ id: 'king', name: view.king.name, cost: view.king.cost, by: [], pts: view.king.pts, next: view.king.pts }, { me: p, sel: sel && sel.type === 'king', attr: 'data-king="1"' }) : ''}</div></div>`;
    root.innerHTML = html + actionBar(p, o);
    root.querySelectorAll('[data-belt]').forEach(el => el.onclick = () => { if (!o) return; const i = +el.dataset.belt; sel = { type: 'belt', i, reserve: sel && sel.type === 'belt' && sel.i === i ? sel.reserve : false }; msg = ''; render(); });
    root.querySelectorAll('[data-net]').forEach(el => el.onclick = (ev) => {
      if (!o) return; const i = +el.dataset.net;
      if (sel && sel.type === 'belt' && sel.reserve) { const f = ev.target.closest('[data-fish]'); if (f) { sel.net = i; sel.fish = +f.dataset.fish; render(); } return; }
      sel = { type: 'net', i }; msg = ''; render();
    });
    root.querySelectorAll('[data-cooler]').forEach(el => el.onclick = () => { if (!o) return; sel = { type: 'cooler', i: +el.dataset.cooler }; msg = ''; render(); });
    root.querySelectorAll('[data-boss]').forEach(el => el.onclick = () => { if (!o) return; sel = { type: 'boss', i: +el.dataset.boss }; msg = ''; render(); });
    root.querySelectorAll('[data-king]').forEach(el => el.onclick = () => { if (!o) return; sel = { type: 'king' }; msg = ''; render(); });
    bindBar(p, o);
  }

  // 底部固定的操作条：说明选中了什么、能不能做
  function actionBar(p, o) {
    if (!o) return `<div class="actbar"><span class="muted">${msg || '还没轮到你，可以先看看想要什么。'}</span></div>`;
    let text = '先点一张渔网、传送带上的装备、冷藏箱或头目', btns = '';
    if (sel) {
      if (sel.type === 'net') { text = `捞走渔网 ${sel.i + 1}（${view.nets[sel.i].map(f => G.FISH_NAME[f]).join('、')}）`; btns = `<button class="primary" data-go="net">捞网</button>`; }
      if (sel.type === 'belt') {
        const c = view.belt[sel.i];
        if (sel.reserve) {
          text = `冷藏 ${c.name}${sel.net != null ? `，顺手拿 ${G.FISH_NAME[view.nets[sel.net][sel.fish]]}` : '。可以再点渔网里的 1 条鱼顺手拿走'}`;
          btns = `<button class="ghost" data-go="back">返回</button><button class="primary" data-go="reserve">确认冷藏</button>`;
        } else {
          const buy = o.buyBelt.includes(sel.i), res = o.reserve.includes(sel.i);
          text = `${c.name}：${buy ? '买得起' : `还差 ${B.short(p, c.price)} 条鱼`}`;
          btns = `${res ? '<button class="ghost" data-go="toReserve">冷藏</button>' : ''}<button class="primary" data-go="buyBelt" ${buy ? '' : 'disabled'}>收购</button>`;
        }
      }
      if (sel.type === 'cooler') { const c = p.cooler[sel.i], ok = o.buyCooler.includes(sel.i); text = `${c.name}：${ok ? '买得起' : `还差 ${B.short(p, c.cost)} 条鱼`}`; btns = `<button class="primary" data-go="buyCooler" ${ok ? '' : 'disabled'}>收购</button>`; }
      if (sel.type === 'boss') { const b = view.bosses[sel.i], ok = o.bosses.includes(sel.i); text = b.by.includes(me) ? `${b.name}：你已经打过了` : `${b.name}：${ok ? `能打，+${b.next} 分` : `还差 ${B.short(p, b.cost)} 条鱼`}`; btns = `<button class="primary" data-go="boss" ${ok ? '' : 'disabled'}>讨伐</button>`; }
      if (sel.type === 'king') { text = `${view.king.name}：${o.king ? `能打，+${view.king.pts} 分，打完这一轮就结算` : `还差 ${B.short(p, view.king.cost)} 条鱼`}`; btns = `<button class="primary" data-go="king" ${o.king ? '' : 'disabled'}>讨伐</button>`; }
    }
    return `<div class="actbar"><span>${esc(msg || text)}</span><div class="row">${btns}</div></div>`;
  }
  function bindBar(p, o) {
    document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
      const g = b.dataset.go;
      if (g === 'net') send({ type: 'net', i: sel.i });
      if (g === 'buyBelt') send({ type: 'buy', from: 'belt', i: sel.i });
      if (g === 'buyCooler') send({ type: 'buy', from: 'cooler', i: sel.i });
      if (g === 'toReserve') { sel.reserve = true; sel.net = null; sel.fish = null; render(); }
      if (g === 'back') { sel.reserve = false; render(); }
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
      <div class="give">${G.FISH.concat('egg').map(f => `<div class="give-f">${B.fish(f, 40)}<span>${p.fish[f] - (give[f] || 0)}</span>
        <div class="row"><button class="ghost" data-dec="${f}" ${give[f] ? '' : 'disabled'}>－</button><b>${give[f] || 0}</b><button class="ghost" data-inc="${f}" ${(give[f] || 0) < p.fish[f] && n < over ? '' : 'disabled'}>＋</button></div></div>`).join('')}</div>
      <button class="primary" id="bGive" style="width:100%" ${n === over ? '' : 'disabled'}>放回鱼袋</button></div>`;
  }
  function bindDiscard() {
    document.querySelectorAll('[data-inc]').forEach(b => b.onclick = () => { const f = b.dataset.inc; give[f] = (give[f] || 0) + 1; render(); });
    document.querySelectorAll('[data-dec]').forEach(b => b.onclick = () => { const f = b.dataset.dec; give[f] = Math.max(0, (give[f] || 0) - 1); render(); });
    $('bGive').onclick = () => send({ type: 'discard', fish: give });
  }
})();
