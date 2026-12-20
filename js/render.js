/* 棋盘渲染（主屏幕和手机共用） */
(function (root) {
  'use strict';
  const G = root.Grizz;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ARROW = { '1,0': '→', '-1,0': '←', '0,1': '↓', '0,-1': '↑', '1,1': '↘', '1,-1': '↗', '-1,1': '↙', '-1,-1': '↖' };

  function hpBar(e) { if (!e.maxHp) return ''; return `<i class="hp"><b style="width:${Math.max(0, e.hp / e.maxHp * 100)}%"></b></i>`; }

  function enemyHtml(e, part) {
    const d = G.ENEMY[e.type];
    let inner = d.icon, extra = '';
    if (e.type === 'eel') {
      if (part === 'tail') { inner = '🎯'; extra = hpBar(e); }
      else if (part === 'head') inner = '🐍';
      else inner = '<span class="segment"></span>';
    } else if (e.type === 'steelhead') {
      if (e.raised) extra = `<em class="tag bomb">💣${e.fuse}</em>`;
    } else if (e.type === 'scrapper') {
      extra = `<em class="tag face">${ARROW[e.facing.join(',')] || ''}</em>` + hpBar(e);
    } else if (e.type === 'flyfish') {
      extra = `<em class="tag">舱×${e.pods}</em>`;
    } else extra = hpBar(e);
    const thr = e.threat ? '<em class="tag threat">!</em>' : '';
    return `<div class="en en-${e.type}${d.boss ? ' boss' : ''}" title="${esc(d.name)}">${inner}${extra}${thr}</div>`;
  }

  function render(el, v, opts) {
    opts = opts || {};
    const W = v.W, H = v.H;
    const fog = v.fog ? new Set(v.fog) : null;
    const tiles = {};
    const add = (x, y, cls, html) => { const k = x + ',' + y; const t = tiles[k] || (tiles[k] = { cls: [], html: [], hl: [] }); if (cls) t.cls.push(cls); if (html) t.html.push(html); };
    // 危险区
    for (const m of v.missiles) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) add(m.x + dx, m.y + dy, 'danger');
    for (const k of v.puddles || []) add(k[0], k[1], 'puddle');
    for (const e of v.enemies) {
      if (e.type === 'maws' && e.hidden && e.marker) add(e.marker[0], e.marker[1], 'maws-mark', '<em class="tag warn">🦈</em>');
      if (e.type === 'steelhead' && e.raised) for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) add(e.x + dx, e.y + dy, 'blast');
    }
    for (const k in v.ink) { const [x, y] = k.split(',').map(Number); add(x, y, 'ink'); }
    for (const k in v.eggs) { const [x, y] = k.split(',').map(Number); add(x, y, null, `<span class="egg">🥚${v.eggs[k] > 1 ? '×' + v.eggs[k] : ''}</span>`); }
    for (const e of v.enemies) {
      if (e.type === 'eel') e.segs.forEach((sg, i) => add(sg[0], sg[1], null, enemyHtml(e, i === e.segs.length - 1 ? 'tail' : i === 0 ? 'head' : 'body')));
      else if (!(e.type === 'maws' && e.hidden)) add(e.x, e.y, null, enemyHtml(e));
    }
    const byTile = {};
    for (const p of v.players) (byTile[p.x + ',' + p.y] = byTile[p.x + ',' + p.y] || []).push(p);
    for (const k in byTile) {
      const ps = byTile[k]; const [x, y] = k.split(',').map(Number);
      add(x, y, null, `<div class="pls n${Math.min(ps.length, 4)}">` + ps.map(p => `<div class="pl${p.downed ? ' down' : ''}${p.id === opts.meId ? ' me' : ''}${p.glow ? ' glow' : ''}" style="--c:${p.color}">${p.downed ? '🛟' : esc(p.name.slice(0, 1))}${p.carrying ? '<em class="carry">🥚</em>' : ''}${p.weapon.bear ? '<em class="bear">🐻</em>' : ''}</div>`).join('') + '</div>');
    }
    if (opts.highlights) for (const [k, c] of opts.highlights) { const [x, y] = k.split(',').map(Number); add(x, y); tiles[k].hl.push(c); }

    let html = '';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = x + ',' + y; const t = tiles[k] || { cls: [], html: [], hl: [] };
      const base = x < v.waterCols ? 'water' : (v.basket.x === x && v.basket.y === y) ? 'basket' : v.rocks.some(r => r[0] === x && r[1] === y) ? 'rock' : 'land';
      const hidden = fog && !fog.has(k);
      const inner = base === 'basket' ? '<span class="basket-ico">🧺</span>' : base === 'rock' ? '<span class="rock-ico">🪨</span>' : '';
      html += `<div class="tile ${base} ${hidden ? 'fog' : t.cls.join(' ')} ${t.hl.join(' ')}" data-x="${x}" data-y="${y}">${inner}${hidden ? '' : t.html.join('')}</div>`;
    }
    el.style.gridTemplateColumns = `repeat(${W}, var(--ts))`;
    el.innerHTML = html;
    if (opts.onTile && !el._bound) {
      el._bound = true;
      el.addEventListener('click', (ev) => { const t = ev.target.closest('.tile'); if (t && el._onTile) el._onTile(+t.dataset.x, +t.dataset.y); });
    }
    el._onTile = opts.onTile;
  }

  function fitBoard(el, boxW, boxH, W, H) {
    const ts = Math.floor(Math.min((boxW - 2 * (W - 1)) / W, (boxH - 2 * (H - 1)) / H));
    el.style.setProperty('--ts', Math.max(18, ts) + 'px');
  }

  root.Board = { render, fitBoard, esc };
})(window);
