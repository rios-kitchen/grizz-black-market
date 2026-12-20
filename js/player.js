/* 熊先生夜班 — 手机手柄：显示私人视野、选择移动和动作、提交 */
(function () {
  'use strict';
  const G = Grizz, B = Board, $ = (id) => document.getElementById(id), esc = B.esc;
  const params = new URLSearchParams(location.search);
  const store = { get(k, s) { try { return (s ? sessionStorage : localStorage).getItem(k); } catch (e) { return null; } },
                  set(k, v, s) { try { (s ? sessionStorage : localStorage).setItem(k, v); } catch (e) {} } };
  let cid = store.get('grizz-cid', true);
  if (!cid) { cid = 'c' + Math.random().toString(36).slice(2, 10); store.set('grizz-cid', cid, true); }

  const T = G.TEXT;
  const SOLO = Net.SOLO; // 单人模式：嵌在主屏幕里的操作面板
  if (SOLO) {
    document.body.classList.add('solo');
    $('codeRow').classList.add('hidden');
    $('joinHint').textContent = '单人模式：起个名字，选好鱿鱼还是章鱼，就开始上夜班。';
    $('btnJoin').textContent = '开始上夜班';
  }
  document.title = T.title + (SOLO ? ' · 单人' : ' · 手柄');
  document.querySelectorAll('[data-title]').forEach(e => { e.firstChild.textContent = T.title; });
  let conn = null, view = null, me = null, leftAt = 0, paused = false, stamp = '';
  let sel = { move: null, action: null, target: null, mode: 'move' }, submitted = false;

  $('inCode').value = (params.get('room') || store.get('grizz-room', true) || '').toUpperCase();
  $('inName').value = store.get('grizz-name') || '';
  // 选择当鱿鱼还是章鱼
  let kind = G.KINDS.includes(store.get('grizz-kind')) ? store.get('grizz-kind') : 'squid';
  const KIND_LABEL = { squid: '鱿鱼', octo: '章鱼' };
  function drawKindPick() {
    $('kindPick').innerHTML = G.KINDS.map(k => `<button type="button" class="kbtn${k === kind ? ' on' : ''}" data-kind="${k}" aria-pressed="${k === kind}">${B.avatar(k, '#c8f53d', 52, $('inName').value)}<span>${KIND_LABEL[k]}</span></button>`).join('');
  }
  $('kindPick').onclick = (ev) => { const b = ev.target.closest('[data-kind]'); if (!b || $('btnJoin').disabled) return; kind = b.dataset.kind; drawKindPick(); };
  drawKindPick();
  $('inName').addEventListener('input', drawKindPick); // 头像上跟着显示名字缩写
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
        if (m.t === 'state') { onState(m); }
        if (m.t === 'error') { $('joinMsg').textContent = m.text; }
      },
      onClose() { $('joinMsg').textContent = '连接断了，正在重连……'; },
      onStatus(t) { $('joinMsg').textContent = t; },
      onError(t) { $('joinMsg').textContent = t; $('btnJoin').disabled = false; },
    });
    // 重连后重新报到
    setInterval(() => { if (!view && conn) conn.send({ t: 'join', cid, name, kind }); }, 3000);
  }

  function onState(m) {
    const first = !view;
    view = m.view; me = m.me; paused = m.paused; leftAt = Date.now() + m.left;
    const st = `${view.phase}-${view.wave}-${view.round}`;
    if (st !== stamp) { stamp = st; sel = { move: null, action: null, target: null, mode: 'move' }; submitted = false; }
    if (first) { $('joinBox').classList.add('hidden'); $('game').classList.remove('hidden'); }
    render();
  }

  setInterval(() => {
    const el = document.getElementById('pTimer'); if (!el || !view || view.phase !== 'planning') return;
    const s = Math.max(0, Math.ceil((leftAt - Date.now()) / 1000));
    el.textContent = paused ? 'II' : s; el.classList.toggle('hurry', !paused && s <= 10);
  }, 250);
  window.addEventListener('resize', () => view && render());

  const myself = () => view && view.players.find(p => p.id === me);

  function options() { const p = myself(); return G.actionOptions(view, me, sel.move || [p.x, p.y]); }

  function onTile(x, y) {
    if (!view || view.phase !== 'planning' || !me) return;
    const p = myself(); const k = x + ',' + y;
    if (sel.mode === 'target') {
      const o = options().find(o => o.id === sel.action);
      if (o && o.targets && o.targets.some(t => t[0] === x && t[1] === y)) { sel.target = [x, y]; sel.mode = 'ready'; changed(); }
      return;
    }
    const moves = G.legalMoves(view, me);
    if (moves.some(t => t[0] === x && t[1] === y)) {
      sel.move = [x, y]; sel.action = null; sel.target = null; sel.mode = 'action'; changed();
    }
  }
  function pickAction(id) {
    const p = myself();
    let o = options().find(o => o.id === id);
    if (!o) return;
    if (o.noMove) { sel.move = [p.x, p.y]; o = options().find(x => x.id === id); }
    sel.action = id; sel.target = null;
    sel.mode = o.targets ? 'target' : 'ready';
    if (!sel.move) sel.move = [p.x, p.y];
    changed();
  }
  function changed() { if (submitted) { submitted = false; conn.send({ t: 'unready' }); } render(); }
  function submit() {
    const p = myself();
    const order = { move: sel.move || [p.x, p.y], action: { id: sel.action || 'none', target: sel.target } };
    conn.send({ t: 'order', order }); submitted = true; render();
  }
  function resetSel() { sel = { move: null, action: null, target: null, mode: 'move' }; changed(); }

  function render() {
    const root = $('game');
    if (!view) return;
    const p = myself();
    if (view.phase === 'lobby') {
      root.innerHTML = `<div class="card center"><div class="logo" style="font-size:34px">${esc(T.title)}</div><p><span class="sticker">已加入</span></p><p>等主机开始夜班……</p><div class="plist">${view.players.map(q => `<div class="prow">${B.avatar(q.kind, q.color, 40, q.name)}<span class="nm">${esc(q.name)}${q.id === me ? '（你）' : ''}</span><span></span></div>`).join('')}</div></div>`;
      return;
    }
    if (view.phase === 'nightEnd' && view.result) {
      const sl = view.result.slips.find(s => s.id === me);
      root.innerHTML = `<div class="card center"><div class="banner${view.result.ok ? '' : ' bad'}" style="font-size:34px">${view.result.ok ? '夜班完成！' : '夜班失败'}</div><p>${esc(view.result.rank)}</p></div>` +
        (sl ? `<div class="slip"><h3>${esc(T.company)} · 工资单<br>${esc(sl.name)}</h3>${sl.lines.map(l => `<div class="r"><span>${esc(l[0])}</span><span class="${l[1] < 0 ? 'neg' : ''}">${l[1] > 0 ? '+' : ''}${l[1]}</span></div>`).join('')}<div class="r total"><span>实发</span><span>${sl.total} ${esc(T.currency)}</span></div></div>` : '') +
        '<p class="muted center">看主屏幕，等主机开下一晚</p>';
      return;
    }
    if (view.phase === 'waveEnd') {
      root.innerHTML = `<div class="card center"><div class="banner" style="font-size:34px">第 ${view.wave} 波完成！</div><p>${view.nextIsKing ? '……地面在震动。' : '喘口气，等主机开下一波。'}</p></div>`;
      return;
    }
    // planning
    const hdr = `<div class="hdr"><div><span class="t">第${view.kingWave ? '隐藏' : view.wave}波 · ${view.round}/${view.roundsPerWave}回合</span><br><small class="muted">${esc(view.eventName)} · ${view.kingWave ? ('打倒' + esc(G.ENEMY.king.name)) : `${B.icon('egg', 16)} ${view.delivered}/${view.quota}`} · ${conn && conn.mode === 'relay' ? '中转·' + conn.relayName : '直连'}</small></div><div class="timer-big" id="pTimer">--</div></div>`;
    if (!p) {
      root.innerHTML = hdr + '<div class="card">本局已经开始了，你现在是观众。下一晚开局前再加入。</div><div class="board-wrap"><div class="board" id="pboard"></div></div>';
      fitAndRender(null);
      return;
    }
    const wcard = `<div class="card wcard${p.weapon.bear ? ' special' : ''}"><div>${B.weaponIcon(p.weapon.cls, p.weapon.bear, 64)}</div><div><span class="wn">${esc(p.weaponName)}</span>${p.weapon.bear ? ' <span class="sticker" style="font-size:13px">${esc(T.special)}</span>' : ''}<br><small class="muted">${esc(p.weaponDesc)}</small>
      <div class="chips">${p.downed ? '<span class="chip warn">倒地中</span>' : `<span class="chip${p.hp === 1 ? ' warn' : ''}">血量 ${p.hp}/2</span>`}${p.carrying ? `<span class="chip ok">${B.icon('egg', 14)} 拿着金蛋</span>` : ''}${p.weapon.bear ? '<span class="chip">无炸弹 · 倒地扣蛋</span>' : (p.subUsed ? '<span class="chip">炸弹已用</span>' : '<span class="chip ok">炸弹可用</span>')}<span class="chip">大招 ×${p.specialsLeft}</span>${p.charged ? '<span class="chip ok">已蓄力</span>' : ''}${p.glow ? '<span class="chip warn">萤火虫在追你！</span>' : ''}</div></div></div>`;
    let step;
    if (submitted) step = SOLO ? '已提交，结算中……' : '已提交，等其他人。想改就直接重新选。';
    else if (p.downed) step = '你倒下了！喊队友来救你（他要贴着你才能救）。可以漂 1 格。';
    else if (sel.mode === 'move') step = '1 · 点蓝点选择移动位置（点自己＝原地不动）';
    else if (sel.mode === 'action') step = '2 · 选一个动作';
    else if (sel.mode === 'target') step = '3 · 点粉色格子选择目标';
    else step = '4 · 确认提交';
    const opts = (sel.move || p.downed) ? options() : [];
    const actBtns = (sel.mode !== 'move' || p.downed) ? opts.map(o => `<button data-a="${o.id}" class="${sel.action === o.id ? 'on' : ''}">${esc(o.label)}${o.noMove ? '（不能移动）' : ''}</button>`).join('') : '';
    root.innerHTML = hdr + wcard +
      `<div class="board-wrap"><div class="board" id="pboard"></div></div>` +
      `<div class="step">${step}</div><div class="actions">${actBtns}</div>` +
      `<div class="submit-row"><button class="ghost" id="bReset">重选</button><button class="primary" id="bSubmit" ${submitted ? 'disabled' : ''}>${submitted ? '已提交' : '确认提交'}</button></div>`;
    root.querySelectorAll('[data-a]').forEach(b => b.onclick = () => pickAction(b.dataset.a));
    $('bReset').onclick = resetSel; $('bSubmit').onclick = submit;
    if (sel.mode === 'target' && !submitted) $('bSubmit').disabled = true;
    fitAndRender(p);
  }

  function fitAndRender(p) {
    const hl = new Map();
    if (p) {
      if (sel.mode === 'move' || (sel.mode === 'action' && !submitted)) for (const t of G.legalMoves(view, me)) hl.set(t[0] + ',' + t[1], 'hl-move');
      if (sel.move) hl.set(sel.move[0] + ',' + sel.move[1], 'sel-move');
      if (sel.mode === 'target') { const o = options().find(o => o.id === sel.action); if (o && o.targets) o.targets.forEach(t => hl.set(t[0] + ',' + t[1], 'hl-target')); }
      if (sel.target) hl.set(sel.target[0] + ',' + sel.target[1], 'sel-target');
    }
    B.render($('pboard'), view, { meId: me, highlights: hl, onTile, noTag: true }); // 手机屏幕小，头像只显示武器
    const t = document.getElementById('pTimer');
    if (t) { const s = Math.max(0, Math.ceil((leftAt - Date.now()) / 1000)); t.textContent = paused ? 'II' : s; }
  }
})();
