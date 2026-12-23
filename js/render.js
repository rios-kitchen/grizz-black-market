/* 熊先生黑市 — 画面组件（主屏幕和手机共用）：头像、鱼、装备卡、渔网、头目、回转传送带 */
(function (root) {
  'use strict';
  const G = root.Grizz;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const IMG = ((root.SKIN || {}).images) || {};
  // 鱼和头目的贴纸
  const STICKER = { small: IMG.small, bat: IMG.bat, cohock: IMG.big, steel: IMG.steelhead, egg: IMG.egg,
    scrapper: IMG.scrapper, fishstick: IMG.fishstick, maws: IMG.maws, stinger: IMG.stinger, bigshot: IMG.bigshot, flyfish: IMG.flyfish, flipper: IMG.flipper,
    eel: IMG.eelHead, lid: IMG.lid, cohozuna: IMG.cohozuna, horrorboros: IMG.horrorboros, megalodontia: IMG.megalodontia };

  // ---------- 玩家头像：鱿鱼 / 章鱼形状的边框，里面填玩家颜色和名字缩写 ----------
  // 坐标以 (0,0) 为中心，大约占 -42..36 的范围。先画一圈白色边框，再填玩家颜色，最后写字。
  // 底边的一排小圆波浪（从右往左画 4 个向下鼓的半圆）
  const SCALLOP = (w, y) => { let d = '', step = (2 * w) / 4; for (let i = 1; i <= 4; i++) d += ` A${(step * 0.7).toFixed(1)},${(step * 0.7).toFixed(1)} 0 0 1 ${(w - step * i).toFixed(1)},${y}`; return d; }; // 半径大于半宽，波浪浅一些
  const AV = {
    squid: { // 斯普拉遁鱿鱼灯：尖顶 + 两侧短鳍 + 直身 + 波浪底边
      body: 'M0,-42 Q4,-42 8,-38 L36,-13 Q39,-8 34,-7 L29,-7 L29,24' + SCALLOP(29, 24) + ' L-29,-7 L-34,-7 Q-39,-8 -36,-13 L-8,-38 Q-4,-42 0,-42Z',
      text: [0, -3], // 字放在整个图形（含尖顶）的重心上
    },
    octo: { // 斯普拉遁章鱼灯：圆顶 + 直身 + 波浪底边
      body: 'M29,24' + SCALLOP(29, 24) + ' L-29,-11 A29,29 0 0 1 29,-11Z',
      text: [0, -5], // 字放在整个图形（含圆顶）的重心上
    },
  };
  // 名字缩写：英文取单词首字母（最多 2 个），中文等取第一个字
  function abbr(name) {
    const n = String(name || '').trim().replace(/^电脑·(?=.)/, ''); // 电脑玩家取名字的首字，不取「电」
    if (!n) return '?';
    if (/^[A-Za-z0-9]/.test(n)) {
      const w = n.split(/[\s._-]+/).filter(Boolean);
      return (w.length > 1 ? w[0][0] + w[1][0] : w[0][0]).toUpperCase();
    }
    return Array.from(n)[0];
  }
  function avatarShape(kind, name) {
    const a = AV[kind] || AV.squid;
    const t = abbr(name), two = Array.from(t).length > 1;
    return `<g class="av"><path d="${a.body}" class="ol"/><path d="${a.body}" class="b"/>` +
      `<text x="${a.text[0]}" y="${a.text[1]}" class="av-t" font-size="${two ? 26 : 34}" dy=".36em">${esc(t)}</text></g>`;
  }
  // 列表和选择按钮里用的小头像
  function avatar(kind, color, size, name) {
    size = size || 34;
    return `<svg class="pl av-ic" viewBox="-44 -46 88 88" width="${size}" height="${size}" style="--pc:${esc(color)}" aria-hidden="true">${avatarShape(kind, name)}</svg>`;
  }

  // ---------- 小图标（代替 emoji，统一成贴纸风：深色粗描边 + 白色贴纸边 + 游戏配色） ----------
  const ICON = {
    // 沙漏：上下两块木框，玻璃里上半残沙、下半堆沙，中间一道细沙流
    hourglass: { box: '0 0 24 30', g:
      '<path d="M5.5 5 H18.5 V7.5 Q18.5 12 13.6 15 Q18.5 18 18.5 22.5 V25 H5.5 V22.5 Q5.5 18 10.4 15 Q5.5 12 5.5 7.5 Z" fill="#f4f0ff" stroke="var(--line)" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M8.4 9 H15.6 Q14.6 11.8 12 13.4 Q9.4 11.8 8.4 9 Z" fill="var(--yellow)"/>' +
      '<path d="M12 13.4 V19.5" stroke="var(--yellow)" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M7.6 23.6 Q8.2 19.8 12 18.6 Q15.8 19.8 16.4 23.6 Z" fill="var(--yellow)"/>' +
      '<rect x="3" y="2" width="18" height="4" rx="1.8" fill="var(--ink)" stroke="var(--line)" stroke-width="2.2"/>' +
      '<rect x="3" y="24" width="18" height="4" rx="1.8" fill="var(--ink)" stroke="var(--line)" stroke-width="2.2"/>' },
    // 王冠：三个尖，顶上小圆珠，底边一条带子
    crown: { box: '0 0 30 24', g:
      '<path d="M3.5 19 L2.5 7.5 L9.5 12.5 L15 4 L20.5 12.5 L27.5 7.5 L26.5 19 Z" fill="var(--yellow)" stroke="var(--line)" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<rect x="3.2" y="18.2" width="23.6" height="4" rx="1.6" fill="var(--ink)" stroke="var(--line)" stroke-width="2.2"/>' +
      '<circle cx="15" cy="3.6" r="2.2" fill="var(--mag)" stroke="var(--line)" stroke-width="1.8"/><circle cx="2.6" cy="7" r="1.9" fill="var(--mag)" stroke="var(--line)" stroke-width="1.6"/><circle cx="27.4" cy="7" r="1.9" fill="var(--mag)" stroke="var(--line)" stroke-width="1.6"/>' },
    // 粗箭头（向右）；向左的用 flip
    arrow: { box: '0 0 30 22', g:
      '<path d="M2.5 7.5 H15.5 V2.5 L27.5 11 L15.5 19.5 V14.5 H2.5 Z" fill="var(--lime)" stroke="var(--line)" stroke-width="2.4" stroke-linejoin="round"/>' },
  };
  function icon(name, size, cls) {
    const ic = ICON[name]; if (!ic) return '';
    const [, , w, h] = ic.box.split(' ').map(Number);
    return `<svg class="ico ico-${name}${cls ? ' ' + cls : ''}" viewBox="${ic.box}" width="${(size * w / h).toFixed(1)}" height="${size}" aria-hidden="true">${ic.g}</svg>`;
  }

  // ---------- 鱼 ----------
  function fish(f, size, extra) {
    const src = STICKER[f];
    const name = G.FISH_NAME[f] || '';
    if (src) return `<img class="fish stk-img" src="${esc(src)}" width="${size || 28}" height="${size || 28}" alt="${esc(name)}" title="${esc(name)}"${extra || ''}>`;
    return `<span class="fish dot" style="--fc:${G.FISH_COLOR[f]};width:${size || 28}px;height:${size || 28}px" title="${esc(name)}"></span>`;
  }
  // 价钱：每种鱼一个彩色圆片，里面写数量，旁边一条小鱼
  function cost(c, p) {
    const d = p && p.disc;
    return `<div class="cost">${G.FISH.filter(f => c[f]).map(f => {
      const need = d ? Math.max(0, c[f] - d[f]) : c[f];
      const cut = d && need < c[f];
      return `<span class="pc" style="--fc:${G.FISH_COLOR[f]}">${fish(f, 32)}<b${cut ? ' class="cut"' : ''}>${need}</b></span>`;
    }).join('')}</div>`;
  }
  // 视图里的玩家（有 fish 和 disc）还差几条鱼才付得起（金蛋算万能）
  function short(p, c) {
    if (!p || !p.fish || !p.disc) return 99;
    let miss = 0;
    for (const f of G.FISH) miss += Math.max(0, (c[f] || 0) - p.disc[f] - p.fish[f]);
    return Math.max(0, miss - p.fish.egg);
  }
  // 详细缺口：每种鱼还差几条（扣掉装备和手里的鱼之后），金蛋能补几条，最后还差几条
  function lack(p, c) {
    const per = [];
    for (const f of G.FISH) { const n = Math.max(0, (c[f] || 0) - p.disc[f] - p.fish[f]); if (n) per.push([f, n]); }
    const gap = per.reduce((t, x) => t + x[1], 0);
    const egg = Math.min(gap, p.fish.egg);
    return { per, gap, egg, short: gap - egg };
  }
  // 一句话说明缺口，带鱼的小图；每种缺的鱼都是按钮，手柄上点一下跳到渔网（player.js 的 data-want）
  function lackText(p, c) {
    const l = lack(p, c);
    if (!l.gap) return '<span class="ok-t">买得起，手里的鱼就够</span>';
    const list = l.per.map(([f, n]) => `<button type="button" class="lk" data-want="${f}" aria-label="缺${esc(G.FISH_NAME[f])} ${n} 条，去渔网里找">${fish(f, 30)}${esc(G.FISH_NAME[f])}×${n}</button>`).join('');
    if (!l.short) return `<span class="ok-t">买得起</span>，缺 ${list} 用 ${fish('egg', 28)}金蛋 ${l.egg} 个补上`;
    return `还缺 ${list}${l.egg ? `，${fish('egg', 28)}金蛋能补 ${l.egg} 个，还差 <b class="bad-t">${l.short}</b> 条` : ''}`;
  }
  // 开局前的等待页：怎么看主屏幕（主屏幕大厅和手机等待页共用）；share 是第 1 条的说明，extra 接在观战屏后面
  function watchWays(share, extra) {
    return `<h3>怎么看主屏幕</h3><ol class="ways"><li><b>共享屏幕</b>${share}</li>
      <li><b>观战屏</b>在电脑、平板、电视或另一台手机上打开，<span class="nw">只看不玩</span>${extra || ''}</li>
      <li><b>手机上的「全场」</b>开局后点手机右上角的「全场」</li></ol>`;
  }
  // ---------- 装备卡 ----------
  // card: {id, kind, pts, name, img, special, cost|price, sale}；p 传入时按此人的折扣显示实际要付的数
  function card(c, opts) {
    opts = opts || {};
    if (!c) return `<div class="gcard empty"><span>空托盘</span></div>`;
    const src = c.img;
    const price = c.price || c.cost;
    const afford = opts.me ? short(opts.me, price) === 0 : null;
    return `<div class="gcard${c.special ? ' special' : ''}${opts.sel ? ' sel' : ''}${afford ? ' ok' : ''}" style="--fc:${G.FISH_COLOR[c.kind]}" ${opts.attr || ''}>
      <div class="g-top">${c.pts ? `<span class="g-pts pts-num" data-n="${c.pts}">${c.pts}</span>` : '<span></span>'}<span class="g-kind" title="永久算 1 条${esc(G.FISH_NAME[c.kind])}">${fish(c.kind, 44)}</span></div>
      <div class="g-art">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : ''}</div>
      <div class="g-name">${esc(c.name)}</div>
      ${cost(price, opts.me)}
      ${c.sale ? '<span class="g-sale">清仓特价</span>' : ''}
    </div>`;
  }
  // ---------- 渔网 ----------
  function net(n, i, opts) {
    opts = opts || {};
    return `<div class="net${opts.sel ? ' sel' : ''}" ${opts.attr || ''}><div class="net-fish">${n.map((f, j) => `<span class="nf${opts.pick === j ? ' pick' : ''}" data-fish="${j}">${fish(f, opts.size || 44)}</span>`).join('') || '<span class="muted">空</span>'}</div><small>渔网 ${i + 1}</small></div>`;
  }
  // ---------- 头目 ----------
  function boss(b, opts) {
    opts = opts || {};
    const done = opts.me && b.by.includes(opts.me.id);
    return `<div class="boss-c${done ? ' done' : ''}${opts.sel ? ' sel' : ''}" ${opts.attr || ''}>
      <div class="b-art">${STICKER[b.id] ? `<img class="stk-img" src="${esc(STICKER[b.id])}" alt="">` : ''}</div>
      <div class="b-name">${esc(b.name)}</div>
      ${cost(b.cost, opts.me)}
      <div class="b-rew">${b.next != null ? `<small>这一轮打</small><span class="pts-num" data-n="+${b.next}">+${b.next}</span>${b.after != null ? `<small>下一轮 +${b.after}</small>` : ''}` : `<span class="pts-num" data-n="+${b.pts}">+${b.pts}</span>`}${b.by.length ? `<small>已被 ${b.by.length} 人打</small>` : ''}</div>
      ${done ? '<span class="g-sale">你打过了</span>' : ''}
    </div>`;
  }
  // ---------- 回转传送带 ----------
  // 两条传送带：上面一条从左往右（第 1–4 格），下面一条从右往左（第 5–8 格），退回左下角的商会。
  // 每转一格，每个托盘从上一格的位置滑过来；第 4 格的托盘换到下面那条的右端。
  function belt(el, v, opts) {
    opts = opts || {};
    const half = Math.ceil(v.belt.length / 2);
    const tick = v.beltTick;
    const moved = el._tick != null && tick === el._tick + 1;
    el._tick = tick;
    const plates = v.belt.map((c, i) => {
      const top = i < half, col = top ? i + 2 : (v.belt.length - i) + 1;
      const from = !moved ? '' : (i === 0 || i === half) ? ' from-kitchen' : i < half ? ' from-left' : ' from-right';
      return `<div class="plate${i >= G.SALE_FROM ? ' sale' : ''}${from}" style="grid-row:1;grid-column:${col}"><span class="slot-no">${i + 1}</span>${card(c, { me: opts.me, sel: opts.sel === i, attr: c ? `data-belt="${i}"` : '' })}</div>`;
    });
    const row = (cls, end, list) => `<div class="belt-row ${cls}"><div class="belt-end ${cls === 'top' ? 'in' : 'out'}" style="grid-row:1;grid-column:1">${end}</div>${list}</div>`;
    const parts = plates.map(p => p);
    el.innerHTML = `<div class="belt-loop" style="--half:${half}">${row('top', `商会<br>出货<br>${icon('arrow', 26)}`, parts.slice(0, half).join(''))}${row('bottom', `${icon('arrow', 26, 'flip')}<br>退回<br>商会`, parts.slice(half).join(''))}</div>`;
  }

  // ---------- 结算：收购清单 ----------
  // sub：清单抬头，默认「收购清单」（每波结束写「第 N 波」，三波打完写「三波合计」）
  function slip(row, rank, T, sub) {
    return `<div class="slip"><h3>${esc(T.company)} · ${esc(sub || '收购清单')}<br>第 ${rank + 1} 名 · ${esc(row.name)}</h3>` +
      row.lines.map(l => `<div class="r${l[2] ? ' ' + l[2] : ''}"><span>${esc(l[0])}</span><span>${l[1] ? '+' + l[1] : 0}</span></div>`).join('') +
      `<div class="r total"><span>合计</span><span><span class="pts-num" data-n="${row.pts}">${row.pts}</span> ${esc(T.currency)}</span></div>` +
      // 合计下面单独一组「统计」：只是件数和次数，不算分
      `<div class="slip-stats"><div class="r"><span>装备件数</span><span>${row.gear} 件</span></div>` +
      (row.kills ? `<div class="r"><span>共计打倒头目</span><span>${row.kills.bosses} 只</span></div><div class="r"><span>共计打倒${esc(T.king || '鲑鱼之王')}</span><span>${row.kills.king} 次</span></div>` : '') +
      `</div></div>`;
  }

  // 一条行动记录；有人加分时后面跟一个标签，写他现在多少分
  // 加分标签「当前 N 分」（N 是本波分数）。brief：行动通知用，不写累计；行动记录里第 2 波起还带累计
  function logLine(l, brief) {
    if (l.now == null) return esc(l.text);
    const n = (x) => `<span class="pts-num" data-n="${x}">${x}</span> 分`;
    return `${esc(l.text)} <span class="now-pts">当前 ${n(l.now)}${brief || l.total == null ? '' : ` · 累计 ${n(l.total)}`}</span>`;
  }

  // 手柄上「怎么玩」面板里的简短规则（完整规则在 README）
  function rules(G) {
    const N = G.FISH_NAME || {};
    return `<ul class="rules">
      <li><b>每回合做一件事</b>：<b>捞网</b>拿走一张网的 3 条鱼；<b>收购</b>传送带或后备箱里的装备；<b>预留</b>一件装备放进后备箱（最多 2 件），顺手拿 1 条鱼；或者付鱼<b>讨伐头目</b>。</li>
      <li><b>装备</b>永久算 1 条鱼（手柄上的 +N），装备越多买东西越便宜。装备和头目都带分数，头目越早打分越高。</li>
      <li><b>传送带</b>每次有人行动就转一格。最后 3 格是清仓特价（少付 1 条），转过头就退回商会。</li>
      <li><b>${esc(N.egg || '金蛋')}</b>能当任何一种鱼用，但 3 回合没用掉会孵化成随机一条鱼。手里最多 ${G.HAND} 条鱼。</li>
      <li><b>一波</b>：有人到 ${G.WIN} 分，或打倒${esc((G.BOSS_NAME || {}).king || '鲑鱼之王')}（横纲、辰龙、巨颚每波轮一只，有人到 ${G.KING_AT} 分才出现），打完这一轮就收工。一共 ${G.WAVES} 波，累计分最高的赢。</li>
      <li>每波的先手，第一轮只能捞网。</li>
    </ul><p class="center"><a href="https://github.com/rios-kitchen/grizz-black-market#规则" target="_blank" rel="noopener">完整规则说明</a></p>`;
  }

  root.Board = { esc, avatar, abbr, icon, fish, cost, card, net, boss, belt, short, lack, lackText, watchWays, slip, rules, logLine };
})(window);
