/* 熊先生黑市 — 画面组件（主屏幕和手机共用）：头像、鱼、装备卡、渔网、头目、回转传送带 */
(function (root) {
  'use strict';
  const G = root.Grizz;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hexPts = (r) => { const p = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i - 30); p.push((r * Math.cos(a)).toFixed(1) + ',' + (r * Math.sin(a)).toFixed(1)); } return p.join(' '); };
  const IMG = ((root.SKIN || {}).images) || {};
  // 鱼和头目的贴纸
  const STICKER = { small: IMG.small, chum: IMG.medium, cohock: IMG.big, steel: IMG.steelhead, egg: IMG.egg,
    scrapper: IMG.scrapper, maws: IMG.maws, flyfish: IMG.flyfish, eel: IMG.eelHead, king: IMG.king, basket: IMG.basket };

  // ---------- 玩家头像：鱿鱼 / 章鱼形状的边框，里面填玩家颜色和名字缩写 ----------
  // 坐标以 (0,0) 为中心，大约占 -42..36 的范围。先画一圈白色边框，再填玩家颜色，最后写字。
  // 底边的一排小圆波浪（从右往左画 4 个向下鼓的半圆）
  const SCALLOP = (w, y) => { let d = '', step = (2 * w) / 4; for (let i = 1; i <= 4; i++) d += ` A${(step * 0.7).toFixed(1)},${(step * 0.7).toFixed(1)} 0 0 1 ${(w - step * i).toFixed(1)},${y}`; return d; }; // 半径大于半宽，波浪浅一些
  const AV = {
    squid: { // 斯普拉遁鱿鱼灯：尖顶 + 两侧短鳍 + 直身 + 波浪底边
      body: 'M0,-42 Q4,-42 8,-38 L36,-13 Q39,-8 34,-7 L29,-7 L29,24' + SCALLOP(29, 24) + ' L-29,-7 L-34,-7 Q-39,-8 -36,-13 L-8,-38 Q-4,-42 0,-42Z',
      text: [0, 8], icon: [-1, 66], // 武器图标中心 y 和边长，和对局 HUD 的鱿鱼灯差不多的占比
    },
    octo: { // 斯普拉遁章鱼灯：圆顶 + 直身 + 波浪底边
      body: 'M29,24' + SCALLOP(29, 24) + ' L-29,-11 A29,29 0 0 1 29,-11Z',
      text: [0, 1], icon: [-4, 64],
    },
  };
  // 名字缩写：英文取单词首字母（最多 2 个），中文等取第一个字
  function abbr(name) {
    const n = String(name || '').trim();
    if (!n) return '?';
    if (/^[A-Za-z0-9]/.test(n)) {
      const w = n.split(/[\s._-]+/).filter(Boolean);
      return (w.length > 1 ? w[0][0] + w[1][0] : w[0][0]).toUpperCase();
    }
    return Array.from(n)[0];
  }
  // weapon 有值时（对局中）：中间画武器图标，名字缩写挪到右下角的小圆标签里；noTag = 不画标签（手机上用）
  function avatarShape(kind, name, weapon, noTag) {
    const a = AV[kind] || AV.squid;
    const t = abbr(name), two = Array.from(t).length > 1;
    let g = `<g class="av"><path d="${a.body}" class="ol"/><path d="${a.body}" class="b"/>`;
    if (weapon && weapon.cls) {
      const src = (weapon.bear && (IMG.specialWeapons || {})[weapon.cls]) || (IMG.weapons || {})[weapon.cls];
      const [cy, sz] = a.icon;
      g += src ? `<image href="${esc(src)}" x="${-sz / 2}" y="${cy - sz / 2}" width="${sz}" height="${sz}" preserveAspectRatio="xMidYMid meet"/>`
               : `<g class="av-w" transform="translate(0,${cy}) scale(${(sz / 80).toFixed(2)})">${WICON[weapon.cls] || ''}</g>`;
      if (!noTag) g += `<g transform="translate(25,24)"><circle r="16" class="av-tag"/><text class="av-t" font-size="${two ? 15 : 20}" dy=".36em">${esc(t)}</text></g>`;
    } else {
      g += `<text x="${a.text[0]}" y="${a.text[1]}" class="av-t" font-size="${two ? 26 : 34}" dy=".36em">${esc(t)}</text>`;
    }
    return g + '</g>';
  }
  // 列表和选择按钮里用的小头像
  function avatar(kind, color, size, name) {
    size = size || 34;
    return `<svg class="pl av-ic" viewBox="-44 -46 88 88" width="${size}" height="${size}" style="--pc:${esc(color)}" aria-hidden="true">${avatarShape(kind, name)}</svg>`;
  }

  // ---------- 武器图标 ----------
  const WICON = {
    shooter: '<path d="M-30,-8 L18,-8 L18,-18 L30,-18 L30,4 L4,4 L-2,28 L-16,28 L-12,4 L-30,4Z"/>',
    roller: '<rect x="-34" y="-30" width="68" height="22" rx="8"/><rect x="-5" y="-8" width="10" height="38"/>',
    charger: '<path d="M-38,-4 L30,-4 L30,6 L-38,6Z"/><circle cx="-6" cy="-16" r="10"/><path d="M14,6 L10,26 L0,26 L4,6Z"/>',
    slosher: '<path d="M-26,-22 L26,-22 L18,28 L-18,28Z"/><path d="M-30,-28 Q0,-44 30,-28" fill="none" stroke="currentColor" stroke-width="6"/>',
    splatling: '<rect x="-34" y="-14" width="60" height="28" rx="10"/><path d="M26,-8 L40,-8 M26,0 L40,0 M26,8 L40,8" stroke="currentColor" stroke-width="5"/>',
    dualies: '<path d="M-38,-18 L-6,-18 L-6,-6 L-18,-6 L-22,14 L-32,14 L-30,-6 L-38,-6Z"/><path d="M4,2 L36,2 L36,14 L24,14 L20,34 L10,34 L12,14 L4,14Z"/>',
    brella: '<path d="M-36,4 Q0,-46 36,4Z"/><path d="M0,4 L0,30 Q0,36 -8,34" fill="none" stroke="currentColor" stroke-width="6"/>',
    blaster: '<path d="M0,-36 L8,-12 L32,-20 L16,0 L34,16 L8,12 L0,36 L-8,12 L-34,16 L-16,0 L-32,-20 L-8,-12Z"/>',
    brush: '<path d="M-6,-40 L6,-40 L6,0 L-6,0Z"/><path d="M-18,0 L18,0 L22,34 L-22,34Z"/>',
    stringer: '<path d="M-10,-38 Q30,0 -10,38" fill="none" stroke="currentColor" stroke-width="7"/><path d="M-10,-38 L-10,38" stroke="currentColor" stroke-width="2"/><path d="M-30,0 L30,0 M22,-8 L30,0 L22,8" stroke="currentColor" stroke-width="5" fill="none"/>',
    splatana: '<path d="M-6,40 L-6,14 L-14,14 L-14,6 L14,6 L14,14 L6,14 L6,40Z"/><path d="M-6,6 L-4,-38 L6,-30 L6,6Z"/>',
  };
  function weaponIcon(cls, special, size) {
    size = size || 56;
    const w = IMG.weapons || {}, sw = IMG.specialWeapons || {};
    const src = (special && sw[cls]) || w[cls];
    if (src) return `<span class="wimg${special ? ' special' : ''}" style="width:${size}px;height:${size}px"><img src="${esc(src)}" alt=""></span>`;
    return `<svg class="wicon${special ? ' special' : ''}" viewBox="-50 -50 100 100" width="${size}" height="${size}"><polygon points="${hexPts(46)}" class="wbg"/><g class="wfg" fill="currentColor" transform="scale(.8)">${WICON[cls] || ''}</g></svg>`;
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
  // 一句话说明缺口，带鱼的小图
  function lackText(p, c) {
    const l = lack(p, c);
    if (!l.gap) return '<span class="ok-t">买得起，手里的鱼就够</span>';
    const list = l.per.map(([f, n]) => `<span class="lk">${fish(f, 30)}${esc(G.FISH_NAME[f])}×${n}</span>`).join('');
    if (!l.short) return `<span class="ok-t">买得起</span>，缺 ${list} 用 ${fish('egg', 28)}金蛋 ${l.egg} 个补上`;
    return `还缺 ${list}${l.egg ? `，${fish('egg', 28)}金蛋能补 ${l.egg} 个，还差 <b class="bad-t">${l.short}</b> 条` : ''}`;
  }
  // ---------- 装备卡 ----------
  // card: {id, kind, pts, name, weapon, special, cost|price, sale}；p 传入时按此人的折扣显示实际要付的数
  function card(c, opts) {
    opts = opts || {};
    if (!c) return `<div class="gcard empty"><span>空盘</span></div>`;
    const src = c.img;
    const price = c.price || c.cost;
    const afford = opts.me ? short(opts.me, price) === 0 : null;
    return `<div class="gcard${c.special ? ' special' : ''}${opts.sel ? ' sel' : ''}${afford ? ' ok' : ''}" style="--fc:${G.FISH_COLOR[c.kind]}" ${opts.attr || ''}>
      <div class="g-top">${c.pts ? `<span class="g-pts pts-num" data-n="${c.pts}">${c.pts}</span>` : '<span></span>'}<span class="g-kind" title="永久算 1 条${esc(G.FISH_NAME[c.kind])}">${fish(c.kind, 44)}</span></div>
      <div class="g-art">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : ''}</div>
      <div class="g-name">${esc(c.name)}</div>
      ${cost(price, opts.me)}
      ${c.sale ? '<span class="g-sale">临期特价</span>' : ''}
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
  // 两条传送带：上面一条从左往右（第 1–4 格），下面一条从右往左（第 5–8 格），转回左下角的后厨。
  // 每转一格，每个盘子从上一格的位置滑过来；第 4 格的盘子换到下面那条的右端。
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
    el.innerHTML = `<div class="belt-loop" style="--half:${half}">${row('top', '后厨<br>出餐 ➜', parts.slice(0, half).join(''))}${row('bottom', '⬅ 转回<br>后厨', parts.slice(half).join(''))}</div>`;
  }

  // ---------- 结算：收购清单 ----------
  // sub：清单抬头，默认「收购清单」（每波结束写「第 N 波」，三波打完写「三波合计」）
  function slip(row, rank, T, sub) {
    return `<div class="slip"><h3>${esc(T.company)} · ${esc(sub || '收购清单')}<br>第 ${rank + 1} 名 · ${esc(row.name)}</h3>` +
      row.lines.map(l => `<div class="r"><span>${esc(l[0])}</span><span>${l[1] ? '+' + l[1] : 0}</span></div>`).join('') +
      `<div class="r"><span>装备件数</span><span>${row.gear}</span></div><div class="r total"><span>合计</span><span><span class="pts-num" data-n="${row.pts}">${row.pts}</span> ${esc(T.currency)}</span></div></div>`;
  }

  root.Board = { esc, avatar, abbr, weaponIcon, fish, cost, card, net, boss, belt, short, lack, lackText, slip };
})(window);
