/* 熊先生夜班 — 六边形棋盘 SVG 渲染（主屏幕和手机共用；贴纸涂鸦风） */
(function (root) {
  'use strict';
  const G = root.Grizz;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const R = 40, SQ3 = Math.sqrt(3), HW = SQ3 * R; // 六边形半径、宽
  const cx = (x, y) => HW * (x + 0.5 * (y & 1)) + HW / 2;
  const cy = (x, y) => R + 1.5 * R * y;
  const hexPts = (r) => { const p = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i - 30); p.push((r * Math.cos(a)).toFixed(1) + ',' + (r * Math.sin(a)).toFixed(1)); } return p.join(' '); };
  const HEX = hexPts(R - 1.5), HEX_IN = hexPts(R - 6), HEX_SHEET = hexPts(R + 7);
  const INK = '#ff5c2b';

  function rnd(seed) { let t = (seed * 2654435761) >>> 0 || 1; return () => { t ^= t << 13; t ^= t >>> 17; t ^= t << 5; return ((t >>> 0) % 10000) / 10000; }; }
  function blob(x, y, r, seed) {
    const f = rnd(seed + 7), n = 9; let d = '';
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, rr = r * (0.72 + f() * 0.45);
      d += (i === 0 ? 'M' : 'L') + (Math.cos(a) * rr).toFixed(1) + ',' + (Math.sin(a) * rr).toFixed(1);
    }
    let drops = '';
    for (let i = 0; i < 2; i++) { const a = f() * 6.28, dd = r * (1.05 + f() * 0.25); drops += `<circle cx="${(Math.cos(a) * dd).toFixed(1)}" cy="${(Math.sin(a) * dd).toFixed(1)}" r="${(2 + f() * 3).toFixed(1)}"/>`; }
    const hx = -r * 0.28, hy = -r * 0.3; // 墨汁表面的高光，让它看起来湿亮
    return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><path d="${d}Z" stroke-linejoin="round"/>${drops}` +
      `<ellipse cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" rx="${(r * 0.22).toFixed(1)}" ry="${(r * 0.12).toFixed(1)}" transform="rotate(-30 ${hx.toFixed(1)} ${hy.toFixed(1)})" fill="#fff" opacity=".45"/></g>`;
  }

  // ---------- 地面上的随手涂鸦（贴纸涂鸦风格的装饰，按格子位置固定，不随机跳动） ----------
  const DOODLES = [
    '<path d="M-10,-4 Q-5,-12 0,-4 T10,-4" />',                                   // 波浪线
    '<path d="M-7,-7 L7,7 M7,-7 L-7,7" />',                                        // 叉
    '<path d="M0,-9 L2.6,-2.6 L9,-2 L4,2.4 L5.6,9 L0,5.4 L-5.6,9 L-4,2.4 L-9,-2 L-2.6,-2.6Z" />', // 星
    '<path d="M-10,4 L6,-6 M6,-6 L0,-7 M6,-6 L4,0" />',                            // 箭头
    '<circle r="6" /><circle r="1.5" />',                                        // 圈
    '<path d="M-9,0 C-9,-9 9,-9 9,0 C9,6 -3,6 -3,0 C-3,-3 3,-3 3,0" />',          // 螺旋
  ];
  const doodleAt = (x, y, X, Y) => {
    const f = rnd(x * 97 + y * 13 + 5);
    if (f() > 0.3) return '';
    const d = DOODLES[Math.floor(f() * DOODLES.length)], col = ['#fff', '#c8f53d', '#33d6ff', '#ff5c2b'][Math.floor(f() * 4)];
    const dx = (f() - 0.5) * 30, dy = (f() - 0.5) * 30, rot = Math.floor(f() * 360);
    return `<g transform="translate(${(X + dx).toFixed(1)},${(Y + dy).toFixed(1)}) rotate(${rot})" stroke="${col}">${d}</g>`;
  };

  // ---------- 原创图形（symbol，坐标系 -50..50） ----------
  const fishBody = (fill, belly, extra) => `
    <path d="M-34,0 C-30,-22 8,-26 26,-8 L40,-20 L36,0 L40,20 L26,8 C8,26 -30,22 -34,0Z" fill="${fill}" stroke="#120a1f" stroke-width="5" stroke-linejoin="round"/>
    <path d="M-26,6 C-14,16 6,16 18,6" fill="none" stroke="${belly}" stroke-width="5" stroke-linecap="round"/>
    ${extra || ''}
    <circle cx="-16" cy="-6" r="8" fill="#fff8d6" stroke="#120a1f" stroke-width="3"/><circle cx="-18" cy="-5" r="3.5" fill="#120a1f"/>
    <path d="M-27,-16 L-8,-11" stroke="#120a1f" stroke-width="4" stroke-linecap="round"/>
    <path d="M-33,4 L-28,8 L-24,4" fill="#fff" stroke="#120a1f" stroke-width="1.5"/>`;
  const spikes = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4; return `<path d="M${(Math.cos(a) * 32).toFixed(1)},${(Math.sin(a) * 32).toFixed(1)} L${(Math.cos(a + 0.2) * 46).toFixed(1)},${(Math.sin(a + 0.2) * 46).toFixed(1)} L${(Math.cos(a + 0.4) * 32).toFixed(1)},${(Math.sin(a + 0.4) * 32).toFixed(1)}" fill="#3d4c70" stroke="#120a1f" stroke-width="3" stroke-linejoin="round"/>`; }).join('');
  const SYMBOLS = {
    small: fishBody('#6f8f4e', '#a9c46c'),
    medium: fishBody('#4f7a6b', '#8fbfa8', '<path d="M-6,-20 L4,-36 L14,-16Z" fill="#355a4d" stroke="#120a1f" stroke-width="4" stroke-linejoin="round"/>'),
    big: `${spikes}<circle cx="0" cy="0" r="34" fill="#5b6e9a" stroke="#120a1f" stroke-width="5"/>
      <circle cx="-10" cy="-8" r="9" fill="#fff8d6" stroke="#120a1f" stroke-width="3"/><circle cx="-12" cy="-7" r="4" fill="#120a1f"/>
      <circle cx="12" cy="-8" r="9" fill="#fff8d6" stroke="#120a1f" stroke-width="3"/><circle cx="10" cy="-7" r="4" fill="#120a1f"/>
      <path d="M-14,14 Q0,24 14,14" fill="#120a1f"/>`,
    steelhead: fishBody('#b35f2e', '#e6a15c', '<rect x="-30" y="-6" width="56" height="10" rx="4" fill="#6b6f7a" stroke="#120a1f" stroke-width="3"/><circle cx="-6" cy="-1" r="2" fill="#d9dde6"/><circle cx="10" cy="-1" r="2" fill="#d9dde6"/>'),
    bomb: `<circle cx="0" cy="6" r="26" fill="#1d1b26" stroke="#ffd43b" stroke-width="4"/><path d="M8,-18 Q16,-30 26,-30" fill="none" stroke="#c9a56a" stroke-width="5" stroke-linecap="round"/>
      <path d="M26,-38 L29,-31 L36,-30 L30,-26 L32,-19 L26,-23 L20,-19 L22,-26 L16,-30 L23,-31Z" fill="#ffd43b"/><path d="M-10,-6 Q-4,-12 4,-10" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>`,
    scrapper: `<path d="M-38,14 Q-38,-30 0,-32 Q38,-30 38,14 Z" fill="#8a93a6" stroke="#120a1f" stroke-width="5" stroke-linejoin="round"/>
      <rect x="-42" y="10" width="84" height="14" rx="6" fill="#5c6478" stroke="#120a1f" stroke-width="4"/>
      <circle cx="-22" cy="-6" r="3" fill="#120a1f"/><circle cx="0" cy="-14" r="3" fill="#120a1f"/><circle cx="22" cy="-6" r="3" fill="#120a1f"/>
      <rect x="-12" y="-4" width="24" height="10" rx="3" fill="#ffd43b" stroke="#120a1f" stroke-width="3"/>`,
    shieldArc: `<path d="M24,-30 Q44,0 24,30" fill="none" stroke="#e8ecf5" stroke-width="10" stroke-linecap="round"/><path d="M24,-30 Q44,0 24,30" fill="none" stroke="#120a1f" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 8"/>`,
    eelHead: `<ellipse cx="0" cy="0" rx="34" ry="28" fill="#8c3d6e" stroke="#120a1f" stroke-width="5"/>
      <circle cx="-10" cy="-8" r="9" fill="#fff8d6" stroke="#120a1f" stroke-width="3"/><circle cx="-12" cy="-7" r="4" fill="#120a1f"/>
      <circle cx="14" cy="-8" r="9" fill="#fff8d6" stroke="#120a1f" stroke-width="3"/><circle cx="12" cy="-7" r="4" fill="#120a1f"/>
      <path d="M-16,12 L-8,18 L0,12 L8,18 L16,12" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`,
    eelBody: `<circle cx="0" cy="0" r="26" fill="#8c3d6e" stroke="#120a1f" stroke-width="5"/><circle cx="0" cy="0" r="12" fill="none" stroke="#c46a9f" stroke-width="5"/>`,
    eelTail: `<circle cx="0" cy="0" r="26" fill="#8c3d6e" stroke="#120a1f" stroke-width="5"/><circle cx="0" cy="0" r="17" fill="#fff" stroke="#ff2e63" stroke-width="5"/><circle cx="0" cy="0" r="7" fill="#ff2e63"/>`,
    mawsMark: `<circle r="40" fill="none" stroke="#ff2e63" stroke-width="5" stroke-dasharray="10 6"/><circle r="26" fill="none" stroke="#ff2e63" stroke-width="5"/><path d="M-14,-4 L-4,4 L-8,14 M12,-12 L4,0 L16,8" stroke="#ff2e63" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    maws: `<path d="M-40,20 Q0,-6 40,20 Z" fill="#33536e" stroke="#120a1f" stroke-width="5"/><path d="M-6,8 L4,-38 L22,10 Z" fill="#456d8f" stroke="#120a1f" stroke-width="5" stroke-linejoin="round"/>
      <path d="M-30,16 L-24,8 L-18,16 L-12,8 L-6,16" fill="#fff" stroke="#120a1f" stroke-width="2"/>`,
    flyfish: fishBody('#3f7d8c', '#83c5cf'),
    pod: `<rect x="-9" y="-16" width="18" height="30" rx="5" fill="#e04f3a" stroke="#120a1f" stroke-width="4"/><path d="M-9,-6 L9,-6" stroke="#120a1f" stroke-width="3"/><circle cx="0" cy="-16" r="5" fill="#ffd43b" stroke="#120a1f" stroke-width="2"/>`,
    king: `${fishBody('#7a2f86', '#c57ad0')}<path d="M-26,-22 L-22,-44 L-10,-30 L0,-48 L10,-30 L22,-44 L26,-22 Z" fill="#ffd43b" stroke="#120a1f" stroke-width="4" stroke-linejoin="round"/>`,
    egg: `<ellipse cx="0" cy="4" rx="24" ry="30" fill="#ffc53d" stroke="#120a1f" stroke-width="5"/><ellipse cx="-8" cy="-8" rx="6" ry="10" fill="#fff4c2"/><path d="M8,22 Q16,14 16,4" stroke="#e09a12" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    basket: `<ellipse cx="0" cy="-18" rx="40" ry="12" fill="#3a2a10" stroke="#120a1f" stroke-width="5"/>
      <path d="M-40,-18 L-32,30 Q0,40 32,30 L40,-18" fill="#e0a23a" stroke="#120a1f" stroke-width="5" stroke-linejoin="round"/>
      <path d="M-36,0 Q0,10 36,0 M-34,16 Q0,26 34,16 M-16,-8 L-12,34 M0,-6 L0,36 M16,-8 L12,34" stroke="#a8701d" stroke-width="4" fill="none"/>
      <ellipse cx="0" cy="-18" rx="40" ry="12" fill="none" stroke="#ffd43b" stroke-width="4"/>`,
    rock: `<path d="M-34,22 L-38,-4 L-18,-30 L12,-34 L36,-12 L38,18 L12,32 L-14,30 Z" fill="#4a4458" stroke="#120a1f" stroke-width="5" stroke-linejoin="round"/>
      <path d="M-18,-30 L-6,-6 L12,-34 M-6,-6 L36,-12 M-6,-6 L-14,30" stroke="#2e2a38" stroke-width="3" fill="none"/><path d="M-26,-6 L-16,-22" stroke="#6d6680" stroke-width="5" stroke-linecap="round"/>`,
    star: `<path d="M0,-40 L11,-13 L40,-12 L17,6 L25,36 L0,19 L-25,36 L-17,6 L-40,-12 L-11,-13 Z" fill="#ffd43b" stroke="#120a1f" stroke-width="5" stroke-linejoin="round"/>`,
    ring: `<circle r="32" fill="none" stroke="#fff" stroke-width="16"/><circle r="32" fill="none" stroke="var(--pc)" stroke-width="16" stroke-dasharray="25.1 25.1"/><circle r="40" fill="none" stroke="#120a1f" stroke-width="3"/><circle r="24" fill="none" stroke="#120a1f" stroke-width="3"/>`,
  };
  const DEFS = `<defs>
    ${Object.entries(SYMBOLS).map(([k, v]) => `<symbol id="s-${k}" viewBox="-50 -50 100 100" overflow="visible">${v}</symbol>`).join('')}
    <pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="rgba(255,46,99,.28)"/><rect width="5" height="10" fill="rgba(255,46,99,.6)"/></pattern>
    <pattern id="waves" width="32" height="18" patternUnits="userSpaceOnUse"><rect width="32" height="18" fill="#1479a0"/><path d="M0,11 Q8,4 16,11 T32,11" stroke="#fff" stroke-opacity=".45" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="25" cy="4" r="1.6" fill="#fff" fill-opacity=".5"/></pattern>
    <pattern id="asphalt" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#30264f"/><circle cx="3" cy="3" r="1.4" fill="#3c3066"/><circle cx="9" cy="9" r="1.4" fill="#3c3066"/></pattern>
    <pattern id="rockhatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="9" height="9" fill="#1f1833"/><path d="M0,0 L0,9" stroke="#2c2348" stroke-width="3"/></pattern>
    <pattern id="caution" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="16" height="16" fill="#ffd43b"/><rect width="8" height="16" fill="#1d1432"/></pattern>
    <pattern id="scribble" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)"><rect width="14" height="14" fill="#08050f"/><path d="M0,7 Q3.5,3 7,7 T14,7" stroke="#151024" stroke-width="2" fill="none"/></pattern>
  </defs>`;
  const IMG = ((root.SKIN || {}).images) || {};
  const imgFor = (id) => (typeof IMG[id] === 'string' && IMG[id]) ? IMG[id] : '';
  const use = (id, x, y, size, extra) => {
    const src = imgFor(id);
    if (src) return `<image href="${esc(src)}" class="stk" x="${(x - size / 2).toFixed(1)}" y="${(y - size / 2).toFixed(1)}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid meet"/>`;
    return `<use href="#s-${id}" x="${(x - size / 2).toFixed(1)}" y="${(y - size / 2).toFixed(1)}" width="${size}" height="${size}" ${extra || ''}/>`;
  };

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
  function icon(id, size) { if (imgFor(id)) return `<img class="sicon stk-img" src="${esc(imgFor(id))}" width="${size || 22}" height="${size || 22}" alt="">`; return `<svg class="sicon" viewBox="-50 -50 100 100" width="${size || 22}" height="${size || 22}" overflow="visible">${SYMBOLS[id]}</svg>`; }

  // ---------- 棋盘 ----------
  function render(el, v, opts) {
    opts = opts || {};
    const W = v.W, H = v.H;
    const fog = v.fog ? new Set(v.fog) : null;
    const seen = (x, y) => !fog || fog.has(x + ',' + y);
    const isRock = (x, y) => v.rocks.some(r => r[0] === x && r[1] === y);
    const VW = HW * (W + 0.5), VH = R * (1.5 * H + 0.5);
    const at = (x, y) => `translate(${cx(x, y).toFixed(1)},${cy(x, y).toFixed(1)})`;
    let sheet = '', tiles = '', doodles = '', ink = '', hazards = '', hl = '', things = '', top = '';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const X = cx(x, y), Y = cy(x, y);
      const water = x < v.waterCols, basket = v.basket.x === x && v.basket.y === y, rock = isRock(x, y);
      const cls = !seen(x, y) ? 'fog' : water ? 'water' : basket ? 'basket' : rock ? 'rock' : 'land';
      sheet += `<polygon points="${HEX_SHEET}" transform="${at(x, y)}"/>`;
      tiles += `<polygon class="hx ${cls}" points="${HEX}" transform="${at(x, y)}"/>`;
      if (!seen(x, y)) continue;
      if (cls === 'land') doodles += doodleAt(x, y, X, Y);
      if (rock) things += use('rock', X, Y, 62);
      if (basket) things += use('basket', X, Y - 8, 96); // 原版蛋篮又高又细，画大一点，往上冒出格子
    }
    for (const k in v.ink) { const [x, y] = k.split(',').map(Number); if (x >= v.waterCols) ink += blob(cx(x, y), cy(x, y), R * 0.62, x * 31 + y * 17 + 3); }
    for (const m of v.missiles) for (const [x, y] of [[m.x, m.y]].concat(G.neighbors(m.x, m.y))) if (x >= 0 && y >= 0 && x < W && y < H) hazards += `<polygon points="${HEX_IN}" transform="${at(x, y)}" fill="url(#hatch)"/>`;
    for (const t of v.puddles || []) hazards += `<polygon points="${HEX_IN}" transform="${at(t[0], t[1])}" class="puddle"/>`;
    for (const e of v.enemies) {
      if (e.type === 'steelhead' && e.raised) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (G.hexDist(x, y, e.x, e.y) <= 2) hazards += `<polygon points="${HEX_IN}" transform="${at(x, y)}" class="blast"/>`;
      if (e.type === 'maws' && e.hidden && e.marker) hazards += `<g class="pulse">${use('mawsMark', cx(e.marker[0], e.marker[1]), cy(e.marker[0], e.marker[1]), 76)}</g>`;
    }
    if (opts.highlights) for (const [k, c] of opts.highlights) {
      const [x, y] = k.split(',').map(Number);
      if (c === 'hl-move') hl += `<circle cx="${cx(x, y).toFixed(1)}" cy="${cy(x, y).toFixed(1)}" r="9" class="hl-move"/>`;
      else hl += `<polygon points="${HEX_IN}" transform="${at(x, y)}" class="${c}"/>`;
    }
    for (const k in v.eggs) {
      const [x, y] = k.split(',').map(Number); const X = cx(x, y) - 17, Y = cy(x, y) + 14;
      things += use('egg', X, Y, 28) + (v.eggs[k] > 1 ? `<text x="${X + 11}" y="${Y + 13}" class="cnt">×${v.eggs[k]}</text>` : '');
    }
    const bar = (X, Y, e) => e.maxHp ? `<rect x="${X - 22}" y="${Y + 25}" width="44" height="8" rx="4" class="hpbg"/><rect x="${X - 22}" y="${Y + 25}" width="${(44 * Math.max(0, e.hp) / e.maxHp).toFixed(1)}" height="8" rx="4" class="hp"/>` : '';
    for (const e of v.enemies) {
      if (e.type === 'eel') {
        e.segs.slice().reverse().forEach((sg, ri) => {
          const i = e.segs.length - 1 - ri; const X = cx(sg[0], sg[1]), Y = cy(sg[0], sg[1]);
          const id = i === 0 ? 'eelHead' : i === e.segs.length - 1 ? 'eelTail' : 'eelBody';
          things += use(id, X, Y, i === 0 ? 68 : 54) + (i === e.segs.length - 1 ? bar(X, Y, e) : '');
        });
        continue;
      }
      if (e.type === 'maws' && e.hidden) continue;
      const X = cx(e.x, e.y), Y = cy(e.x, e.y);
      const boss = G.ENEMY[e.type].boss;
      const size = e.type === 'small' ? 50 : e.type === 'medium' ? 60 : e.type === 'king' ? 84 : boss ? 70 : 64;
      things += `<g class="${boss ? 'boss' : ''}">${use(e.type, X, Y, size)}</g>`;
      if (e.type === 'scrapper') things += `<g transform="translate(${X.toFixed(1)},${Y.toFixed(1)}) rotate(${-60 * e.facing}) scale(.72)"><use href="#s-shieldArc" x="-50" y="-50" width="100" height="100"/></g>`;
      if (e.type === 'steelhead' && e.raised) top += use('bomb', X, Y - 32, 42) + `<text x="${X + 20}" y="${Y - 40}" class="fuse">${e.fuse}</text>`;
      if (e.type === 'flyfish') for (let i = 0; i < e.pods; i++) things += use('pod', X - 12 + i * 24, Y - 26, 30);
      things += bar(X, Y, e);
      if (e.threat) top += `<g transform="translate(${(X - 26).toFixed(1)},${(Y - 24).toFixed(1)})"><circle r="11" class="threat"/><text y="6" class="threat-t">!</text></g>`;
    }
    const byTile = {};
    for (const p of v.players) (byTile[p.x + ',' + p.y] = byTile[p.x + ',' + p.y] || []).push(p);
    for (const k in byTile) {
      const ps = byTile[k]; const [x, y] = k.split(',').map(Number); const X0 = cx(x, y), Y0 = cy(x, y);
      const offs = ps.length === 1 ? [[0, 0]] : ps.length === 2 ? [[-13, 0], [13, 0]] : [[-13, -11], [13, -11], [-13, 13], [13, 13]];
      const sc = ps.length === 1 ? 1 : 0.62;
      ps.slice(0, 4).forEach((p, i) => {
        const X = X0 + offs[i][0], Y = Y0 + offs[i][1];
        let g = `<g transform="translate(${X.toFixed(1)},${Y.toFixed(1)}) scale(${sc})" style="--pc:${p.color}" class="pl${p.id === opts.meId ? ' me' : ''}${p.glow ? ' glow' : ''}">`;
        if (p.downed) g += `<g transform="scale(.6)">${SYMBOLS.ring}</g>`;
        else g += `<g transform="translate(0,-2) scale(.95)">${avatarShape(p.kind, p.name, p.weapon, opts.noTag)}</g>`;
        if (!p.downed) g += `<circle cx="-8" cy="40" r="5" class="pip${p.hp >= 1 ? ' on' : ''}"/><circle cx="8" cy="40" r="5" class="pip${p.hp >= 2 ? ' on' : ''}"/>`;
        if (p.carrying) g += use('egg', 21, 13, 22); // 拿着蛋：用皮肤里的蛋图（没设就用内置矢量图）
        if (p.weapon.bear) g += `<use href="#s-star" x="-30" y="-34" width="20" height="20"/>`;
        top += g + '</g>';
      });
    }
    el.innerHTML = `<svg class="board-svg" viewBox="-12 -12 ${(VW + 26).toFixed(0)} ${(VH + 28).toFixed(0)}" preserveAspectRatio="xMidYMid meet">${DEFS}
      <g class="sheet">${sheet}</g><g class="tiles">${tiles}</g><g class="doodles">${doodles}</g><g class="ink" fill="${INK}">${ink}</g><g class="hz">${hazards}</g><g class="hl">${hl}</g><g class="things">${things}</g><g class="top">${top}</g></svg>`;
    if (opts.onTile && !el._bound) {
      el._bound = true;
      el.addEventListener('click', (ev) => {
        const svg = el.querySelector('svg'); if (!svg || !el._onTile) return;
        const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
        const p = pt.matrixTransform(svg.getScreenCTM().inverse());
        let best = null, bd = 1e9;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = (cx(x, y) - p.x) ** 2 + (cy(x, y) - p.y) ** 2; if (d < bd) { bd = d; best = [x, y]; } }
        if (best && bd < R * R) el._onTile(best[0], best[1]);
      });
    }
    el._onTile = opts.onTile;
  }

  root.Board = { render, esc, weaponIcon, icon, avatar, abbr };
})(window);
