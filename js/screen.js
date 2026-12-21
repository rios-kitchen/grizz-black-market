/* 熊先生黑市 — 主屏幕画面（主机页和观战页共用）：棋盘、记分板、行动记录、动态提示框、结算小票 */
(function (root) {
  'use strict';
  const G = root.Grizz, B = root.Board, esc = B.esc, T = G.TEXT;
  const REPORT_MS = 5000; // 动态提示框停留时间

  // 棋盘和右侧栏的骨架；quit = 主机才有的「结束本局」按钮
  function boardHtml(quit) {
    return `<div class="host market">
  <div class="stage">
   <div class="stage-fit" data-k="fit">
    <div class="topbar">
      <div class="logo small-logo">${esc(T.title)}</div>
      <div class="stat event"><small>波次</small><b data-k="wave">-</b></div>
      <div class="stat"><small>第几轮</small><b data-k="round">-</b></div>
      <div class="stat eggs"><small>目标</small><b><span class="pts-num" data-n="${G.WIN}">${G.WIN}</span> 分</b></div>
      <div class="stat"><small>鱼袋</small><b data-k="bag">-</b></div>
      <div class="stat"><small>房间码</small><b data-k="code">----</b></div>
      <div class="turn-now" data-k="turn"></div>
      ${quit ? '<button class="quit-btn" id="btnQuit" title="结束本局" aria-label="结束本局"><svg class="ico" viewBox="0 0 22 20" width="20" height="18" aria-hidden="true"><path d="M9 2 H3 V18 H9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 10 H19 M15 6 L19 10 L15 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' : ''}
    </div>
    <div data-k="belt"></div>
    <div class="market-row">
      <div class="card nets-card"><h3>渔网</h3><div class="nets" data-k="nets"></div></div>
      <div class="card bosses-card"><h3>讨伐头目</h3><div class="bosses" data-k="bosses"></div></div>
    </div>
   </div>
    <div class="report hidden" data-k="report"></div>
  </div>
  <div class="side">
    <div class="card side-players"><div class="side-head"><h3>打工仔</h3><button class="ghost snd-btn side-snd" data-k="snd"></button></div><p class="muted tip">${legend()}</p><div class="plist" data-k="plist"></div></div>
    <div class="card logbox" data-k="log"></div>
  </div>
</div>`;
  }
  const legend = () => `彩色框中的数字＝持有的鱼，+N＝装备抵扣（永久少付几条），${B.icon('hourglass', 14)}N＝金蛋还能用几回合`;

  // 记分板的一行；online(pid) 说这个人现在连着没有（电脑玩家不看）
  function scoreRow(p, v, online) {
    const turn = v.turn === p.id;
    const disc = G.FISH.map(f => `<span class="dc" style="--fc:${G.FISH_COLOR[f]}" title="${esc(G.FISH_NAME[f])}：手里 ${p.fish[f]} 条，装备抵扣 ${p.disc[f]}">${B.fish(f, 24)}<b>${p.fish[f]}</b>${p.disc[f] ? `<i>+${p.disc[f]}</i>` : ''}</span>`).join('');
    return `<div class="srow${turn ? ' now' : ''}">
      <div class="s-head">${B.avatar(p.kind, p.color, 38, p.name)}<span class="nm">${esc(p.name)}${p.bot ? ' <small>电脑</small>' : online(p.id) ? '' : ' <small>掉线</small>'}<span class="s-tot">${[v.wave > 1 ? `累计 <b>${p.total}</b>` : '', p.cooler.length ? `后备箱 ${p.cooler.length}` : ''].filter(Boolean).join(' · ')}</span></span><span class="s-ptsw" title="本波 ${p.pts} 分" aria-label="本波 ${p.pts} 分"><span class="s-pts pts-num" aria-hidden="true" data-n="${p.pts}">${p.pts}</span></span></div>
      <div class="s-disc">${disc}<span class="dc egg" title="金蛋：再过几回合孵化">${B.fish('egg', 24)}<b>${p.fish.egg}</b>${p.eggLeft && p.eggLeft.length ? ((n) => `<i class="hatch${n <= 1 ? ' last' : ''}">${B.icon('hourglass', 12)}${n}</i>`)(Math.max(1, Math.min(...p.eggLeft))) : ''}</span></div>
    </div>`;
  }
  const logHtml = (v) => v.log.slice().reverse().map(l => `<div class="${l.big ? 'big' : ''}">${esc(l.text)}</div>`).join('');

  // 一波或整场结束：标题 + 每个人的小票
  function endHtml(v) {
    if (v.phase === 'end') {
      const r = v.result, win = r.winners.map(id => v.players.find(p => p.id === id).name).join('、');
      return `<div class="banner">${v.waves} 波全部收工！${esc(win)} 赢了</div>` +
        (r.kills ? `<p class="center muted">全场共计打倒头目 ${r.kills.bosses} 只，${esc(v.king ? v.king.name : '鲑鱼之王')} ${r.kills.king} 次</p>` : '') +
        '<div class="slips">' + r.rows.map((row, i) => B.slip(row, i, T, '三波合计')).join('') + '</div>';
    }
    const r = v.waveResult;
    return `<div class="banner">第 ${r.wave} 波收工！</div>` +
      `<p class="center muted">下一波：还没当过先手的人里累计分最低的先手，其余按累计分从低到高排。</p>` +
      '<div class="slips">' + r.rows.map((row, i) => B.slip(row, i, T, `第 ${r.wave} 波`)).join('') + '</div>';
  }

  // 在 el 里画一块主屏幕，返回 { render(v, info), fit(), resetLog() }
  // info: { code, online(pid) }
  function create(el, opts) {
    opts = opts || {};
    el.innerHTML = boardHtml(opts.quit);
    const q = (k) => el.querySelector(`[data-k="${k}"]`);
    let lastLog = null, reportTimer = null, shown = false, lastTurn;
    if (root.Sfx) Sfx.button(q('snd'));

    function showReport(v) {
      const recent = v.log.slice(-3).map(l => l.text);
      if (!recent.length) return;
      const r = q('report');
      r.innerHTML = recent.map((t, i) => `<div class="${i === recent.length - 1 ? 'new' : 'old'}">${esc(t)}</div>`).join('');
      r.classList.remove('hidden');
      clearTimeout(reportTimer); reportTimer = setTimeout(() => r.classList.add('hidden'), REPORT_MS);
    }
    function render(v, info) {
      shown = true;
      q('code').textContent = info.code || '----';
      q('wave').textContent = `${v.wave}/${v.waves}`;
      q('round').textContent = v.lastRound ? '最后一轮' : v.round;
      q('bag').textContent = v.bag;
      const tp = v.players.find(p => p.id === v.turn);
      q('turn').innerHTML = tp ? `${B.avatar(tp.kind, tp.color, 54, tp.name)}<span><small>轮到</small><b>${esc(tp.name)}</b></span>` : '';
      B.belt(q('belt'), v);
      q('nets').innerHTML = v.nets.map((n, i) => B.net(n, i, { size: v.nets.length > 3 ? 68 : 80 })).join('');
      q('bosses').innerHTML = v.bosses.map(b => B.boss(b)).join('') +
        (v.king.active ? B.boss({ id: 'king', name: v.king.name, cost: v.king.cost, by: v.king.by ? [v.king.by] : [], pts: v.king.pts, next: v.king.by ? null : v.king.pts })
          : `<div class="boss-c locked"><div class="b-name">${esc(v.king.name)}</div><small>有人到 ${G.KING_AT} 分才出现</small></div>`);
      q('plist').innerHTML = v.players.map(p => scoreRow(p, v, info.online)).join('');
      q('log').innerHTML = logHtml(v);
      // 有新的行动记录就弹提示框；中途打开的观战屏不把旧记录再弹一遍
      // 换人行动时响一声（刚打开时不响）
      if (root.Sfx && lastTurn !== undefined && v.phase === 'play' && v.turn && v.turn !== lastTurn) Sfx.turn();
      lastTurn = v.phase === 'play' ? v.turn : null;
      const n = v.logCount || 0;
      if (lastLog !== null && (n !== lastLog || v.phase !== 'play')) showReport(v);
      lastLog = n;
      fit();
    }
    // 主屏幕内容先按固定的设计宽度排版，再整体缩放到刚好放进窗口（像电视画面），不用滚动就能看到渔网和头目
    // 排版宽度跟着窗口的宽高比走：窗口偏窄偏高时排得窄一些再放大，让棋盘尽量占满屏幕
    const DESIGN_MIN = 760, DESIGN_MAX = 1100;
    // 竖屏（平板竖放、手机竖放）：棋盘在上面按宽度放大，记分板和行动记录排在下面（和 style.css 里的竖屏规则对应）
    const PORTRAIT = window.matchMedia ? matchMedia('(max-aspect-ratio: 1/1)') : null;
    if (PORTRAIT && PORTRAIT.addEventListener) PORTRAIT.addEventListener('change', () => fit());
    function fit() {
      const f = q('fit'), box = f.parentElement;
      const W = box.clientWidth, H = box.clientHeight;
      if (PORTRAIT && PORTRAIT.matches) {
        if (!shown || W < 50) return;
        f.style.width = DESIGN_MIN + 'px'; f.style.zoom = 1;
        // 按宽度铺满；棋盘最多占屏幕高度的六成，留地方给记分板
        const z = Math.min(1.6, W / DESIGN_MIN, window.innerHeight * 0.6 / f.scrollHeight);
        f.style.zoom = (Math.floor(z * 100) / 100).toString();
        return;
      }
      if (!shown || W < 50 || H < 50) return; // 标签页在后台时量不准，等回到前台再算
      let D = 1000, z = 1;
      for (let k = 0; k < 3; k++) { // 量一下这个宽度下内容多高，按宽高比调整宽度，重复几次就稳定了
        f.style.width = D + 'px'; f.style.zoom = 1;
        const h = f.scrollHeight;
        z = Math.min(1.6, W / D, H / h);
        const next = Math.round(Math.max(DESIGN_MIN, Math.min(DESIGN_MAX, W * h / H)));
        if (Math.abs(next - D) < 10) break;
        D = next;
      }
      f.style.width = D + 'px'; f.style.zoom = 1;
      z = Math.min(1.6, W / D, H / f.scrollHeight);
      f.style.zoom = (Math.floor(z * 100) / 100).toString();
    }
    window.addEventListener('resize', fit);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) fit(); });
    return { render, fit, resetLog() { lastLog = 0; } };
  }

  root.Screen = { create, scoreRow, logHtml, endHtml, legend };
})(window);
