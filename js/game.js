/* 熊先生夜班 — 游戏核心逻辑（无 DOM，主机浏览器运行，也可用 node 测试）
 * 地图是六边形格子：pointy-top，奇数行右移半格（odd-r offset），x=列 y=行 */
(function (root) {
  'use strict';

  // ---------- 常量 ----------
  const W = 14, H = 9;
  const BASKET = { x: 12, y: 4 };
  const ROCKS = [[6, 2], [6, 6], [9, 1], [9, 7], [8, 4]];
  const TIDE = { normal: 2, high: 4, low: 1 };
  const TIDE_NAME = { normal: '普通潮位', high: '涨潮', low: '退潮' };
  const PLAYER_COLORS = ['#ff7a00', '#2ecc71', '#3498db', '#e84393', '#f1c40f', '#9b59b6', '#1abc9c', '#e74c3c', '#95a5a6', '#00cec9', '#fd79a8', '#a29bfe'];
  const START_SPOTS = [[11, 3], [11, 5], [13, 3], [13, 5], [11, 4], [13, 4], [12, 3], [12, 5], [10, 3], [10, 5], [10, 4], [12, 2]];

  // 攻击种类: tile=射程内任选一格; adj=相邻一格; line=8方向直线; self=对自己
  const WEAPONS = {
    shooter:   { name: '射击枪', move: 2, desc: '射程2，伤害1，均衡。',
                 attacks: [{ id: 'a1', label: '射击', kind: 'tile', range: 2, dmg: 1 }] },
    roller:    { name: '滚筒', move: 2, inkPath: true, desc: '正前方3格伤害2，移动路径涂墨。',
                 attacks: [{ id: 'a1', label: '碾压', kind: 'adj', dmg: 2, area: 'fan3' }] },
    charger:   { name: '狙击枪', move: 2, desc: '直线射程5，伤害3；开枪的回合不能移动。',
                 attacks: [{ id: 'a1', label: '狙击（原地）', kind: 'line', range: 5, dmg: 3, pierce: 1, noMove: true }] },
    slosher:   { name: '泼桶', move: 2, desc: '射程2，伤害2，越过盾牌和障碍。',
                 attacks: [{ id: 'a1', label: '泼', kind: 'tile', range: 2, dmg: 2, lob: true }] },
    splatling: { name: '加特林', move: 2, desc: '先蓄力一回合，之后直线4格各伤害1。',
                 attacks: [{ id: 'charge', label: '蓄力', kind: 'self' },
                           { id: 'a1', label: '扫射', kind: 'line', range: 4, dmg: 1, pierce: 99, needCharge: true }] },
    dualies:   { name: '双枪', move: 3, desc: '射程2，伤害1；身法灵活，移动3格。',
                 attacks: [{ id: 'a1', label: '射击', kind: 'tile', range: 2, dmg: 1 }] },
    brella:    { name: '伞', move: 2, desc: '前方扇形伤害1；或撑伞替自己和相邻队友挡一次攻击。',
                 attacks: [{ id: 'a1', label: '散射', kind: 'adj', dmg: 1, area: 'fan3' },
                           { id: 'shield', label: '撑伞', kind: 'self' }] },
    blaster:   { name: '爆破枪', move: 2, desc: '射程3，命中格及周围一圈伤害1。',
                 attacks: [{ id: 'a1', label: '爆破', kind: 'tile', range: 3, dmg: 1, area: '3x3' }] },
    brush:     { name: '刷子', move: 4, inkPath: true, desc: '移动4格，相邻伤害1，最适合运蛋。',
                 attacks: [{ id: 'a1', label: '刷', kind: 'adj', dmg: 1 }] },
    stringer:  { name: '弓', move: 2, desc: '直线射程4，最多穿透3个目标各伤害1。',
                 attacks: [{ id: 'a1', label: '射箭', kind: 'line', range: 4, dmg: 1, pierce: 3 }] },
    splatana:  { name: '刀', move: 2, desc: '相邻伤害2；蓄力斩直线穿透3格各伤害1。',
                 attacks: [{ id: 'a1', label: '斩', kind: 'adj', dmg: 2 },
                           { id: 'a2', label: '蓄力斩', kind: 'line', range: 3, dmg: 1, pierce: 99 }] },
  };
  const BEAR_WEAPONS = {
    blaster:  { name: '特供爆破枪', move: 2, desc: '射程3，范围伤害2，无需蓄力。',
                attacks: [{ id: 'a1', label: '特供爆破', kind: 'tile', range: 3, dmg: 2, area: '3x3' }] },
    charger:  { name: '特供狙击枪', move: 2, desc: '直线穿透一整排，伤害3，可以边走边打。',
                attacks: [{ id: 'a1', label: '贯穿狙击', kind: 'line', range: 13, dmg: 3, pierce: 99 }] },
    slosher:  { name: '特供泼桶', move: 2, desc: '射程2伤害2，并留下墨池，下回合周围一圈再伤害1。',
                attacks: [{ id: 'a1', label: '泼墨池', kind: 'tile', range: 2, dmg: 2, lob: true, puddle: true }] },
    brella:   { name: '特供伞', move: 2, desc: '扇形伤害2并把鱼兵推开2格；也能撑伞。',
                attacks: [{ id: 'a1', label: '伞面冲击', kind: 'adj', dmg: 2, area: 'fan3', push: 2 },
                          { id: 'shield', label: '撑伞', kind: 'self' }] },
    dualies:  { name: '特供双枪', move: 5, desc: '移动5格，射程2伤害2。',
                attacks: [{ id: 'a1', label: '连射', kind: 'tile', range: 2, dmg: 2 }] },
    splatana: { name: '特供刀', move: 2, desc: '横扫：一条直线到底，每格伤害2。',
                attacks: [{ id: 'a1', label: '横扫', kind: 'line', range: 13, dmg: 2, pierce: 99 }] },
  };

  const ENEMY = {
    small:     { name: '小鱼兵', hp: 1, move: 2 },
    medium:    { name: '中鱼兵', hp: 2, move: 1 },
    big:       { name: '大鱼兵', hp: 4, move: 1, cleave: true },
    steelhead: { name: '引信鱼', boss: true, move: 1 },
    scrapper:  { name: '盾壳鱼', boss: true, hp: 6, move: 2 },
    maws:      { name: '地鲨', boss: true, hp: 3 },
    eel:       { name: '长链鳗', boss: true, hp: 4, move: 2 },
    flyfish:   { name: '导弹鱼', boss: true },
    king:      { name: '潮王', boss: true, move: 1, cleave: true },
  };
  const BOSS_TYPES = ['steelhead', 'scrapper', 'maws', 'eel', 'flyfish'];
  // ---------- 显示名（可被 assets/skin.js 覆盖） ----------
  const SKIN = root.SKIN || {};
  const TEXT = Object.assign({ title: '墨潮夜班', subtitle: 'NIGHT SHIFT · 合作打工桌游', company: '墨潮打工社', boss: '社长', currency: '墨潮币', special: '社长特供', mob: '鱼兵' }, SKIN.text || {});
  const DEFAULT_NAMES = { small: '小鱼兵', medium: '中鱼兵', big: '大鱼兵', steelhead: '引信鱼', scrapper: '盾壳鱼', maws: '地鲨', eel: '长链鳗', flyfish: '导弹鱼', king: '潮王' };
  const NAMES = Object.assign({}, DEFAULT_NAMES, SKIN.names || {});
  const SWAPS = Object.keys(DEFAULT_NAMES).map(k => [DEFAULT_NAMES[k], NAMES[k]])
    .concat([['社长特供', TEXT.special], ['墨潮打工社', TEXT.company], ['墨潮币', TEXT.currency], ['社长', TEXT.boss], ['鱼兵', TEXT.mob]])
    .filter(([a, b]) => a !== b).sort((x, y) => y[0].length - x[0].length);
  function tr(str) { // 把默认名字换成皮肤里的名字
    if (!SWAPS.length || typeof str !== 'string') return str;
    SWAPS.forEach(([a], i) => { str = str.split(a).join('\u0000' + i + '\u0000'); });
    SWAPS.forEach(([, b], i) => { str = str.split('\u0000' + i + '\u0000').join(b); });
    return str;
  }
  Object.keys(ENEMY).forEach(k => { ENEMY[k].name = NAMES[k] || ENEMY[k].name; });
  Object.keys(WEAPONS).forEach(k => { if (SKIN.weaponNames && SKIN.weaponNames[k]) WEAPONS[k].name = SKIN.weaponNames[k]; WEAPONS[k].desc = tr(WEAPONS[k].desc); });
  Object.keys(BEAR_WEAPONS).forEach(k => { BEAR_WEAPONS[k].name = (SKIN.specialWeaponNames && SKIN.specialWeaponNames[k]) || (TEXT.special + WEAPONS[k].name); BEAR_WEAPONS[k].desc = tr(BEAR_WEAPONS[k].desc); BEAR_WEAPONS[k].attacks.forEach(a => { a.label = tr(a.label); }); });

  const EVENTS = { normal: '普通夜班', high: '涨潮', low: '退潮', fog: '雾夜', glow: '萤火虫夜', king: tr('隐藏头目：潮王') };

  // ---------- 工具 ----------
  function rng(state) { // mulberry32, 种子存在 state 里
    let t = (state.seed = (state.seed + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const pick = (s, arr) => arr[Math.floor(rng(s) * arr.length)];
  function shuffle(s, arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const key = (x, y) => x + ',' + y;

  const inB = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const sgn = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);
  // 六边形工具：轴向坐标 (q,r)
  const AX = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]; // 东 东北 西北 西 西南 东南
  const toAx = (x, y) => [x - (y - (y & 1)) / 2, y];
  const fromAx = (q, r) => [q + (r - (r & 1)) / 2, r];
  function hexDist(ax, ay, bx, by) { const a = toAx(ax, ay), b = toAx(bx, by); const dq = a[0] - b[0], dr = a[1] - b[1]; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; }
  function step(x, y, d, n) { n = n || 1; const [q, r] = toAx(x, y); return fromAx(q + AX[d][0] * n, r + AX[d][1] * n); }
  const neighbors = (x, y) => AX.map((_, d) => step(x, y, d));
  function dirTo(ax, ay, bx, by) { let best = 0, bd = 1e9; for (let d = 0; d < 6; d++) { const [nx, ny] = step(ax, ay, d); const dd = hexDist(nx, ny, bx, by); if (dd < bd) { bd = dd; best = d; } } return best; }
  function dirAway(ax, ay, fx, fy) { let best = 0, bd = -1; for (let d = 0; d < 6; d++) { const [nx, ny] = step(ax, ay, d); const dd = hexDist(nx, ny, fx, fy); if (dd > bd) { bd = dd; best = d; } } return best; }
  function inFront(ex, ey, facing, ax, ay) { // 攻击者是否在正面 180° 范围
    const a = toAx(ax, ay), e = toAx(ex, ey); const dq = a[0] - e[0], dr = a[1] - e[1]; const [fq, fr] = AX[facing];
    return dq * fq + dr * fr + (dq + dr) * (fq + fr) > 0;
  }

  function cheb(ax, ay, bx, by) { return hexDist(ax, ay, bx, by); }
  function isRock(x, y) { return ROCKS.some(r => r[0] === x && r[1] === y); }
  function isBasket(x, y) { return x === BASKET.x && y === BASKET.y; }
  function isWater(s, x, y) { return x < s.waterCols; }
  function isLand(s, x, y) { return inB(x, y) && !isWater(s, x, y) && !isRock(x, y) && !isBasket(x, y); }

  function weaponOf(p) { return p.weapon.bear ? BEAR_WEAPONS[p.weapon.cls] : WEAPONS[p.weapon.cls]; }

  // 敌人占位表（含长链鳗身体）
  function occMap(s) {
    const m = new Map();
    for (const e of s.enemies) {
      if (e.dead) continue;
      if (e.type === 'maws' && e.hidden) continue;
      if (e.type === 'eel') {
        e.segs.forEach((sg, i) => { const k = key(sg[0], sg[1]); const part = i === e.segs.length - 1 ? 'tail' : (i === 0 ? 'head' : 'body'); const cur = m.get(k); if (!cur || part === 'tail') m.set(k, { e, part }); });
      } else m.set(key(e.x, e.y), { e, part: 'body' });
    }
    return m;
  }
  function playerAt(s, x, y, aliveOnly) { return s.players.find(p => p.x === x && p.y === y && (!aliveOnly || !p.downed)); }
  function log(s, text, big) { s.log.push({ text: tr(text), big: !!big, round: s.round, wave: s.wave }); }

  function landNear(s, x, y) {
    x = Math.max(x, s.waterCols);
    if (isLand(s, x, y)) return [x, y];
    for (let r = 1; r < 6; r++) for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) if (hexDist(x, y, xx, yy) === r && isLand(s, xx, yy)) return [xx, yy];
    return [BASKET.x - 1, BASKET.y];
  }
  function addEggs(s, x, y, n) { const [lx, ly] = landNear(s, x, y); const k = key(lx, ly); s.eggs[k] = (s.eggs[k] || 0) + n; }

  // ---------- 创建 ----------
  function createGame(opts) {
    opts = opts || {};
    return {
      seed: (opts.seed != null ? opts.seed : Math.floor(Math.random() * 1e9)) | 0,
      phase: 'lobby', // lobby | planning | waveEnd | nightEnd
      players: [], enemies: [], eggs: {}, ink: {}, puddles: [], missiles: [],
      wave: 0, round: 0, roundsPerWave: opts.roundsPerWave || 8, maxWaves: 3,
      waterCols: TIDE.normal, event: 'normal', quota: 0, delivered: 0,
      bossQueue: [], glowTarget: null, nextId: 1, log: [], lastReport: [],
      result: null, waveResults: [], kingWave: false,
    };
  }

  const KINDS = ['squid', 'octo']; // 鱿鱼 / 章鱼
  // 给新玩家随机挑一个还没人用的颜色（最多 12 人，调色板正好 12 色）
  function randomColor(s) {
    const used = new Set(s.players.map(p => p.color));
    const free = PLAYER_COLORS.filter(c => !used.has(c));
    if (free.length) return free[Math.floor(Math.random() * free.length)];
    return 'hsl(' + Math.floor(Math.random() * 360) + ',75%,58%)';
  }
  function addPlayer(s, id, name, kind, color) {
    if (s.players.find(p => p.id === id)) return;
    const i = s.players.length;
    const taken = color && s.players.some(p => p.color === color);
    s.players.push({ id, name: name || ('打工仔' + (i + 1)), kind: KINDS.includes(kind) ? kind : 'squid', color: color && !taken ? color : randomColor(s),
      x: 0, y: 0, hp: 2, downed: false, carrying: false, weapon: { cls: 'shooter', bear: false }, subUsed: false, specialsLeft: 2,
      charged: false, stats: { eggs: 0, revives: 0, downs: 0, kills: 0, idle: 0, bearLoss: 0 } });
  }
  function removePlayer(s, id) { if (s.phase === 'lobby') s.players = s.players.filter(p => p.id !== id); }

  function startNight(s) {
    s.wave = 0; s.result = null; s.waveResults = []; s.kingWave = false; s.log = [];
    s.players.forEach(p => { p.specialsLeft = 2; p.stats = { eggs: 0, revives: 0, downs: 0, kills: 0, idle: 0, bearLoss: 0 }; });
    startWave(s);
  }

  function dealWeapons(s, allBear) {
    const classes = Object.keys(WEAPONS);
    let deck = [];
    s.players.forEach((p, i) => {
      if (deck.length === 0) deck = shuffle(s, classes);
      p.weapon = { cls: deck.pop(), bear: false };
    });
    const bearCls = Object.keys(BEAR_WEAPONS);
    if (allBear) {
      const d = shuffle(s, bearCls);
      s.players.forEach((p, i) => { p.weapon = { cls: d[i % d.length], bear: true }; });
    } else if (s.players.length && rng(s) < 0.15) {
      const lucky = pick(s, s.players);
      lucky.weapon = { cls: pick(s, bearCls), bear: true };
    }
  }

  // 按人数和波次自动调整难度
  function scaling(n, wave) {
    n = Math.max(1, n); wave = wave || 1;
    const quota = Math.max(2, Math.round(1 + 0.5 * n)) + (wave >= 3 ? 1 : 0);
    return {
      quota,
      bosses: Math.max(2, Math.ceil(quota / 3) + 1),
      bossCap: n <= 3 ? 1 : n <= 7 ? 2 : 3,
      small: Math.max(1, Math.round(n * 0.35)) + (wave >= 3 ? 1 : 0),
      medium: Math.ceil(n / 5),
      big: n >= 6 ? 1 : 0,
      kingHp: 8 + 3 * n,
    };
  }

  function startWave(s) {
    s.wave++;
    const n = Math.max(1, s.players.length);
    s.kingWave = s.wave > s.maxWaves;
    s.event = s.kingWave ? 'king' : (s.wave === 1 ? 'normal' : pick(s, ['normal', 'high', 'low', 'fog', 'glow']));
    s.waterCols = s.event === 'high' ? TIDE.high : s.event === 'low' ? TIDE.low : TIDE.normal;
    s.round = 1; s.enemies = []; s.eggs = {}; s.ink = {}; s.puddles = []; s.missiles = [];
    s.delivered = 0; s.scale = scaling(n, Math.min(s.wave, s.maxWaves)); s.quota = s.kingWave ? 0 : s.scale.quota;
    s.players.forEach((p, i) => {
      const sp = START_SPOTS[i % START_SPOTS.length];
      p.x = sp[0]; p.y = sp[1]; p.hp = 2; p.downed = false; p.carrying = false; p.subUsed = false; p.charged = false;
    });
    dealWeapons(s, s.kingWave);
    // 头目排程
    s.bossQueue = [];
    if (s.event !== 'glow' && !s.kingWave) {
      const count = s.scale.bosses;
      let types = [];
      for (let i = 0; i < count; i++) { if (!types.length) types = shuffle(s, BOSS_TYPES); s.bossQueue.push({ type: types.pop(), round: 1 + Math.floor(i * 5 / count) }); }
    }
    s.glowTarget = s.event === 'glow' ? pick(s, s.players).id : null;
    s.log = [];
    log(s, `第 ${s.wave} 波：${EVENTS[s.event]}` + (s.kingWave ? '！全员发放社长特供武器！' : `，配额 ${s.quota} 颗金蛋`), true);
    if (s.kingWave) spawnEnemy(s, 'king');
    spawnRound(s);
    s.phase = 'planning';
    s.orders = {};
  }

  // ---------- 生成敌人 ----------
  function spawnTile(s) {
    const x = s.waterCols - 1;
    const occ = occMap(s);
    const rows = shuffle(s, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    for (const y of rows) if (!occ.has(key(x, y))) return [x, y];
    for (const y of rows) if (!occ.has(key(x - 1, y)) && x - 1 >= 0) return [x - 1, y];
    return null;
  }
  function spawnEnemy(s, type) {
    const t = spawnTile(s); if (!t) return null;
    const d = ENEMY[type];
    const n = s.players.length;
    const e = { id: s.nextId++, type, x: t[0], y: t[1], hp: d.hp || 0, maxHp: d.hp || 0 };
    if (type === 'steelhead') { e.timer = 0; e.raised = false; e.fuse = 0; e.bombDmg = 0; }
    if (type === 'scrapper') { e.facing = 0; }
    if (type === 'maws') { e.hidden = true; e.marker = null; e.exposed = false; }
    if (type === 'eel') { e.segs = [[t[0], t[1]], [t[0], t[1]], [t[0], t[1]], [t[0], t[1]], [t[0], t[1]]]; const al = s.players.filter(p => !p.downed); e.target = al.length ? pick(s, al).id : null; }
    if (type === 'flyfish') { e.pods = 2; e.x = Math.min(e.x + 1, W - 1); if (occMap(s).has(key(e.x, e.y))) e.x = t[0]; }
    if (type === 'king') { e.hp = e.maxHp = scaling(n).kingHp; }
    s.enemies.push(e);
    if (d.boss) log(s, `头目出现：${d.name}！`, true);
    return e;
  }
  function spawnRound(s) {
    const n = Math.max(1, s.players.length);
    const r = s.round;
    if (r >= s.roundsPerWave) return; // 最后一回合不再刷
    const sc = s.scale || scaling(n, s.wave);
    let small = sc.small, medium = r % 3 === 0 ? sc.medium : 0, big = r === 4 && sc.big ? 1 : 0;
    if (s.event === 'glow') { small *= 2; medium += 1; }
    if (s.kingWave) { medium = 0; big = 0; }
    for (let i = 0; i < small; i++) spawnEnemy(s, 'small');
    for (let i = 0; i < medium; i++) spawnEnemy(s, 'medium');
    for (let i = 0; i < big; i++) spawnEnemy(s, 'big');
    const cap = sc.bossCap;
    const aliveBoss = () => s.enemies.filter(e => !e.dead && ENEMY[e.type].boss).length;
    for (const b of s.bossQueue) {
      if (!b.done && b.round <= r && aliveBoss() < cap) { if (spawnEnemy(s, b.type)) b.done = true; }
    }
  }

  // ---------- 移动 ----------
  function reachable(s, p) {
    // Dijkstra：普通格成本3，己方墨汁格成本2
    const occ = occMap(s);
    const budget = p.downed ? 3 : weaponOf(p).move * 3;
    const dist = new Map([[key(p.x, p.y), 0]]);
    const prev = new Map();
    const q = [[0, p.x, p.y]];
    while (q.length) {
      q.sort((a, b) => a[0] - b[0]);
      const [d, x, y] = q.shift();
      if (d > (dist.get(key(x, y)) ?? Infinity)) continue;
      for (const [nx, ny] of neighbors(x, y)) {
        const k = key(nx, ny);
        if (!isLand(s, nx, ny) || occ.has(k)) continue;
        const c = d + (p.downed ? 3 : (s.ink[k] ? 2 : 3));
        if (c > budget) continue;
        if (c < (dist.get(k) ?? Infinity)) { dist.set(k, c); prev.set(k, key(x, y)); q.push([c, nx, ny]); }
      }
    }
    return { dist, prev };
  }
  function legalMoves(s, pid) {
    const p = s.players.find(q => q.id === pid); if (!p) return [];
    return [...reachable(s, p).dist.keys()].map(k => k.split(',').map(Number));
  }

  // ---------- 动作 ----------
  function lineTiles(s, fx, fy, d, range) {
    const out = [];
    for (let i = 1; i <= range; i++) { const [x, y] = step(fx, fy, d, i); if (!inB(x, y) || isRock(x, y) || isBasket(x, y)) break; out.push([x, y]); }
    return out;
  }
  function areaTiles(kind, x, y, fx, fy) {
    if (kind === '3x3') { return [[x, y]].concat(neighbors(x, y)).filter(t => inB(t[0], t[1])); } // 半径1（7格）
    if (kind === 'fan3') {
      const d = dirTo(fx, fy, x, y);
      return [step(fx, fy, d), step(fx, fy, (d + 5) % 6), step(fx, fy, (d + 1) % 6)].filter(t => inB(t[0], t[1]));
    }
    return [[x, y]];
  }
  function tilesInRange(s, fx, fy, r, filter) {
    const o = [];
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (cheb(x, y, fx, fy) <= r && !(x === fx && y === fy) && (!filter || filter(x, y))) o.push([x, y]);
    return o;
  }

  // 返回该玩家（假定移动到 from）可选的动作列表
  function actionOptions(s, pid, from) {
    const p = s.players.find(q => q.id === pid); if (!p || p.downed) return [{ id: 'none', label: '不行动', targets: null }];
    const fx = from ? from[0] : p.x, fy = from ? from[1] : p.y;
    const wp = weaponOf(p);
    const opts = [];
    for (const a of wp.attacks) {
      if (a.kind === 'self') {
        if (a.id === 'charge' && p.charged) continue;
        opts.push({ id: a.id, label: a.label, targets: null });
        continue;
      }
      if (a.needCharge && !p.charged) continue;
      let targets;
      if (a.kind === 'tile') targets = tilesInRange(s, fx, fy, a.range, (x, y) => !isRock(x, y) && !isBasket(x, y));
      else if (a.kind === 'adj') targets = tilesInRange(s, fx, fy, 1, (x, y) => !isRock(x, y) && !isBasket(x, y));
      else if (a.kind === 'line') targets = [0, 1, 2, 3, 4, 5].map(d => lineTiles(s, fx, fy, d, a.range)).flat();
      opts.push({ id: a.id, label: a.label + (a.noMove ? '' : ''), targets, noMove: !!a.noMove });
    }
    if (!p.weapon.bear && !p.subUsed) opts.push({ id: 'bomb', label: '扔炸弹（每波1次）', targets: tilesInRange(s, fx, fy, 3, (x, y) => !isRock(x, y) && !isBasket(x, y)) });
    if (p.specialsLeft > 0) opts.push({ id: 'special', label: `大招·墨汁台风（剩${p.specialsLeft}）`, targets: null });
    if (!p.carrying) {
      const eg = tilesInRange(s, fx, fy, 1, (x, y) => (s.eggs[key(x, y)] || 0) > 0);
      if (s.eggs[key(fx, fy)]) eg.push([fx, fy]);
      if (eg.length) opts.push({ id: 'pickup', label: '捡金蛋', targets: eg });
    } else {
      opts.push({ id: 'throw', label: '投蛋（射程3，投进蛋篮得分）', targets: tilesInRange(s, fx, fy, 3, (x, y) => isBasket(x, y) || isLand(s, x, y)) });
    }
    const downed = s.players.filter(q => q.downed && q.id !== p.id && cheb(q.x, q.y, fx, fy) <= 1).map(q => [q.x, q.y]);
    if (downed.length) opts.push({ id: 'revive', label: '救起队友', targets: downed });
    opts.push({ id: 'none', label: '不行动', targets: null });
    return opts;
  }

  function submitOrder(s, pid, order) {
    if (s.phase !== 'planning') return false;
    s.orders[pid] = Object.assign({}, order, { at: Date.now() });
    return true;
  }

  // ---------- 伤害 ----------
  function dealDamage(s, ev, report) {
    // ev: {tiles, dmg, src(pid), lob, bomb, special, from:[x,y], push}
    const occ = occMap(s);
    const hitSet = new Set();
    for (const [x, y] of ev.tiles) {
      if (ev.ink !== false && isLand(s, x, y)) s.ink[key(x, y)] = 1;
      // 地鲨：炸弹炸到标记 = 秒杀
      if (ev.bomb) for (const e of s.enemies) if (!e.dead && e.type === 'maws' && e.hidden && e.marker && e.marker[0] === x && e.marker[1] === y) { killEnemy(s, e, ev.src, '炸弹塞进了地鲨嘴里！', report); }
      const o = occ.get(key(x, y)); if (!o) continue;
      const e = o.e; if (e.dead) continue;
      const hk = e.id + ':' + key(x, y);
      if (hitSet.has(hk)) continue; hitSet.add(hk);
      applyHit(s, e, o.part, ev, report);
    }
  }
  function applyHit(s, e, part, ev, report) {
    const name = ENEMY[e.type].name;
    switch (e.type) {
      case 'steelhead':
        if (e.raised) { e.bombDmg += ev.dmg; } else report.push(`${name}：身体打不动，要打它头上的炸弹！`);
        return;
      case 'scrapper': {
        if (!ev.lob && !ev.bomb && !ev.special && ev.from) {
          if (inFront(e.x, e.y, e.facing, ev.from[0], ev.from[1])) { report.push(`${name}的正面挡住了攻击，绕到侧面或背后！`); return; }
        }
        break;
      }
      case 'eel':
        if (part !== 'tail') { report.push(`${name}的身体刀枪不入，打尾巴上的驾驶员！`); return; }
        break;
      case 'flyfish':
        if (ev.bomb && !ev._ffUsed) { ev._ffUsed = true; e.pods--; report.push(`导弹鱼的导弹舱被炸掉一个（剩 ${e.pods}）`); if (e.pods <= 0) killEnemy(s, e, ev.src, null, report); }
        else if (!ev.bomb) report.push('导弹鱼只能用炸弹炸导弹舱！');
        return;
      case 'maws':
        if (e.hidden) return;
        break;
    }
    e.hp -= ev.dmg;
    if (ev.push && !ENEMY[e.type].boss && ev.from) e._push = [dirAway(e.x, e.y, ev.from[0], ev.from[1]), ev.push];
    if (e.hp <= 0) killEnemy(s, e, ev.src, null, report);
  }
  function killEnemy(s, e, src, msg, report) {
    if (e.dead) return;
    e.dead = true;
    const d = ENEMY[e.type];
    const p = s.players.find(q => q.id === src); if (p) p.stats.kills++;
    let pos = [e.x, e.y];
    if (e.type === 'eel') pos = e.segs[e.segs.length - 1];
    if (e.type === 'maws' && e.marker) pos = e.marker;
    if (d.boss && e.type !== 'king') { addEggs(s, pos[0], pos[1], 3); report.push((msg ? msg + ' ' : '') + `击败${d.name}！掉落 3 颗金蛋`); }
    else if (e.type === 'king') report.push('潮王被打倒了！！');
    else if (s.event === 'glow' && e.type === 'medium') addEggs(s, pos[0], pos[1], 1);
  }

  function downPlayer(s, p, cause, report, dmg) {
    if (p.downed) return;
    // 伞的保护
    const sh = (s.shields || []).find(z => !z.used && cheb(z.x, z.y, p.x, p.y) <= 1);
    if (sh) { sh.used = true; report.push(`${sh.name}的伞替 ${p.name} 挡下了${cause}`); return; }
    p.hp = (p.hp == null ? 2 : p.hp) - (dmg || 2);
    if (p.hp > 0) { report.push(`${p.name} 被${cause}打伤了（还剩 ${p.hp} 点血，回蛋篮旁边能补满）`); return; }
    p.hp = 0;
    p.downed = true; p.charged = false; p.stats.downs++;
    report.push(`${p.name} 被${cause}击倒了！`);
    if (p.carrying) { p.carrying = false; addEggs(s, p.x, p.y, 1); report.push(`${p.name} 掉了手里的金蛋`); }
    if (p.weapon.bear && s.delivered > 0) { s.delivered--; p.stats.bearLoss++; report.push(`损坏公司财产！蛋篮扣 1 颗金蛋`); }
  }

  // ---------- 敌人 AI ----------
  function enemyPassable(s, x, y, self, occ) {
    if (!inB(x, y) || isRock(x, y) || isBasket(x, y)) return false;
    const o = occ.get(key(x, y)); if (o && o.e !== self) return false;
    if (playerAt(s, x, y, false)) return false;
    return true;
  }
  function stepsToward(s, e, sx, sy, targets, maxSteps) {
    // BFS 到任意与目标相邻的格子
    const occ = occMap(s);
    const goal = (x, y) => targets.some(t => cheb(x, y, t.x, t.y) <= 1);
    if (goal(sx, sy)) return [];
    const prev = new Map([[key(sx, sy), null]]);
    const q = [[sx, sy]]; let found = null;
    while (q.length && !found) {
      const [x, y] = q.shift();
      for (const [nx, ny] of neighbors(x, y)) {
        const k = key(nx, ny);
        if (prev.has(k) || !enemyPassable(s, nx, ny, e, occ)) continue;
        prev.set(k, key(x, y)); if (goal(nx, ny)) { found = k; break; } q.push([nx, ny]);
      }
    }
    if (!found) return [];
    const path = []; let k = found;
    while (k && k !== key(sx, sy)) { path.unshift(k.split(',').map(Number)); k = prev.get(k); }
    return path.slice(0, maxSteps);
  }
  function targetsFor(s, e) {
    const alive = s.players.filter(p => !p.downed);
    if (s.event === 'glow') { const g = alive.find(p => p.id === s.glowTarget); if (g) return [g]; }
    return alive;
  }
  function adjacentAlive(s, x, y) { return s.players.filter(p => !p.downed && cheb(p.x, p.y, x, y) <= 1); }

  function enemyPhase(s, report) {
    // 先结算上回合预警的导弹鱼导弹
    for (const m of s.missiles) for (const p of s.players) if (!p.downed && cheb(p.x, p.y, m.x, m.y) <= 1) downPlayer(s, p, '导弹鱼导弹', report);
    s.missiles = [];
    const list = s.enemies.filter(e => !e.dead).sort((a, b) => a.id - b.id);
    for (const e of list) {
      if (e.dead) continue;
      const d = ENEMY[e.type];
      if (e._push) { const [d, n] = e._push; for (let i = 0; i < n; i++) { const [nx, ny] = step(e.x, e.y, d); if (enemyPassable(s, nx, ny, e, occMap(s))) { e.x = nx; e.y = ny; } } e._push = null; continue; }
      switch (e.type) {
        case 'maws': {
          if (e.exposed) { e.exposed = false; e.hidden = true; e.marker = null; break; }
          if (e.marker) {
            const [mx, my] = e.marker;
            report.push('地鲨破土而出！');
            for (const p of s.players) if (!p.downed && cheb(p.x, p.y, mx, my) <= 1) downPlayer(s, p, '地鲨', report);
            e.hidden = false; e.exposed = true; e.x = mx; e.y = my; e.marker = null;
          } else {
            const al = s.players.filter(p => !p.downed);
            if (al.length) { const t = pick(s, al); e.marker = [t.x, t.y]; report.push(`地鲨盯上了 ${t.name} 脚下！在标记上扔炸弹，或者快跑！`); }
          }
          break;
        }
        case 'flyfish': {
          if (e.x < s.waterCols + 1) { const st = stepsToward(s, e, e.x, e.y, [{ x: BASKET.x, y: BASKET.y }], 1); if (st.length) { e.x = st[0][0]; e.y = st[0][1]; } }
          const al = shuffle(s, s.players.filter(p => !p.downed)).slice(0, e.pods);
          for (const p of al) s.missiles.push({ x: p.x, y: p.y });
          if (al.length) report.push(`导弹鱼锁定了 ${al.map(p => p.name).join('、')}，下回合导弹落地（3×3）！`);
          break;
        }
        case 'eel': {
          let t = s.players.find(p => p.id === e.target && !p.downed);
          if (!t) { const al = s.players.filter(p => !p.downed); t = al.length ? pick(s, al) : null; e.target = t ? t.id : null; if (t) report.push(`长链鳗改追 ${t.name}！`); }
          if (!t) break;
          const h = e.segs[0];
          if (cheb(h[0], h[1], t.x, t.y) <= 1) {
            downPlayer(s, t, '长链鳗', report);
            const al = s.players.filter(p => !p.downed && p.id !== t.id); if (al.length) { e.target = pick(s, al).id; }
          } else {
            const st = stepsToward(s, e, h[0], h[1], [t], ENEMY.eel.move);
            for (const step of st) { e.segs.unshift(step); e.segs.pop(); }
          }
          const tail = e.segs[e.segs.length - 1]; e.x = e.segs[0][0]; e.y = e.segs[0][1]; e._tail = tail;
          break;
        }
        case 'steelhead': {
          if (e.raised) {
            e.fuse--;
            if (e.fuse <= 0) {
              report.push('引信鱼的炸弹爆炸了！');
              for (const p of s.players) if (!p.downed && cheb(p.x, p.y, e.x, e.y) <= 2) downPlayer(s, p, '引信鱼的炸弹', report);
              e.raised = false; e.timer = 0;
            }
            break;
          }
          e.timer++;
          if (e.timer >= 2) { e.raised = true; e.fuse = 2; e.bombDmg = 0; report.push('引信鱼举起了炸弹！同一回合打它 3 点伤害就能引爆，2 回合后会炸周围 2 格！'); break; }
          genericMove(s, e, report);
          break;
        }
        default:
          genericMove(s, e, report);
      }
    }
    // 打完后标记威胁
    for (const e of s.enemies) if (!e.dead) e.threat = e.type !== 'maws' && e.type !== 'flyfish' && e.type !== 'steelhead' && adjacentAlive(s, e.x, e.y).length > 0;
  }
  function genericMove(s, e, report) {
    const d = ENEMY[e.type];
    const adj = adjacentAlive(s, e.x, e.y);
    const tg = targetsFor(s, e);
    const adjT = adj;
    if (adjT.length) {
      const dmg = e.type === 'king' ? 2 : 1;
      if (d.cleave) adjT.forEach(p => downPlayer(s, p, d.name, report, dmg));
      else downPlayer(s, adjT[0], d.name, report, dmg);
      return;
    }
    const st = stepsToward(s, e, e.x, e.y, tg, d.move || 1);
    for (const [x, y] of st) {
      if (e.type === 'scrapper') e.facing = dirTo(e.x, e.y, x, y);
      e.x = x; e.y = y; delete s.ink[key(x, y)];
    }
    if (e.type === 'scrapper' && !st.length && tg.length) { const t = tg[0]; e.facing = dirTo(e.x, e.y, t.x, t.y); }
  }

  // ---------- 回合结算 ----------
  function resolveRound(s) {
    if (s.phase !== 'planning') return;
    const report = [];
    s.shields = [];
    const orders = s.orders || {};
    // 0. 墨池
    for (const pd of s.puddles) dealDamage(s, { tiles: pd.tiles, dmg: 1, src: pd.src, lob: true }, report);
    s.puddles = [];
    // 1. 移动（基于回合开始的状态，同时进行）
    const moves = [];
    for (const p of s.players) {
      const o = orders[p.id];
      if (!o) { p.stats.idle++; report.push(`${p.name} 发呆了一回合（扣工资！）`); continue; }
      const wp = weaponOf(p);
      let dest = o.move;
      const act = wp.attacks.find(a => a.id === (o.action && o.action.id));
      if (act && act.noMove) dest = null;
      if (dest && !(dest[0] === p.x && dest[1] === p.y)) {
        const r = reachable(s, p);
        if (r.dist.has(key(dest[0], dest[1]))) {
          const path = []; let k = key(dest[0], dest[1]);
          while (k) { path.push(k); k = r.prev.get(k); }
          moves.push({ p, dest, path, ink: wp.inkPath && !p.downed });
        }
      }
    }
    for (const m of moves) { m.p.x = m.dest[0]; m.p.y = m.dest[1]; if (m.ink) m.path.forEach(k => { s.ink[k] = 1; }); }
    // 2. 行动
    const order = s.players.slice();
    const prio = { shield: 0, charge: 1, special: 2, a1: 3, a2: 3, bomb: 4, revive: 5, pickup: 6, throw: 7, none: 9 };
    order.sort((a, b) => (prio[(orders[a.id] && orders[a.id].action && orders[a.id].action.id) || 'none'] ?? 9) - (prio[(orders[b.id] && orders[b.id].action && orders[b.id].action.id) || 'none'] ?? 9));
    for (const p of order) {
      const o = orders[p.id]; if (!o || !o.action || p.downed) continue;
      const a = o.action; const wp = weaponOf(p); const t = a.target;
      switch (a.id) {
        case 'shield': s.shields.push({ x: p.x, y: p.y, used: false, name: p.name }); report.push(`${p.name} 撑开了伞`); break;
        case 'charge': p.charged = true; report.push(`${p.name} 的旋转枪蓄力完成`); break;
        case 'special':
          if (p.specialsLeft > 0) { p.specialsLeft--; report.push(`${p.name} 放出大招·墨汁台风！`, ); dealDamage(s, { tiles: tilesInRange(s, p.x, p.y, 2), dmg: 2, src: p.id, special: true, from: [p.x, p.y] }, report); }
          break;
        case 'bomb':
          if (!p.weapon.bear && !p.subUsed && t && cheb(t[0], t[1], p.x, p.y) <= 3) { p.subUsed = true; report.push(`${p.name} 扔出炸弹`); dealDamage(s, { tiles: areaTiles('3x3', t[0], t[1]), dmg: 2, src: p.id, bomb: true, from: [p.x, p.y] }, report); }
          break;
        case 'pickup':
          if (!p.carrying && t && cheb(t[0], t[1], p.x, p.y) <= 1 && (s.eggs[key(t[0], t[1])] || 0) > 0) { s.eggs[key(t[0], t[1])]--; if (!s.eggs[key(t[0], t[1])]) delete s.eggs[key(t[0], t[1])]; p.carrying = true; report.push(`${p.name} 捡起金蛋`); }
          else report.push(`${p.name} 没捡到蛋`);
          break;
        case 'throw':
          if (p.carrying && t && cheb(t[0], t[1], p.x, p.y) <= 3) {
            p.carrying = false;
            if (isBasket(t[0], t[1])) { s.delivered++; p.stats.eggs++; report.push(`${p.name} 投进一颗金蛋！（${s.delivered}/${s.quota}）`); }
            else { addEggs(s, t[0], t[1], 1); report.push(`${p.name} 把金蛋扔给了队友`); }
          }
          break;
        case 'revive': {
          const q = s.players.find(z => z.downed && t && z.x === t[0] && z.y === t[1]) || s.players.find(z => z.downed && z.id !== p.id && cheb(z.x, z.y, p.x, p.y) <= 1);
          if (q && cheb(q.x, q.y, p.x, p.y) <= 1) { q.downed = false; q.hp = 1; p.stats.revives++; report.push(`${p.name} 救起了 ${q.name}`); }
          else report.push(`${p.name} 想救人但够不着`);
          break;
        }
        default: {
          const at = wp.attacks.find(z => z.id === a.id); if (!at || !t) break;
          if (at.needCharge) { if (!p.charged) break; p.charged = false; }
          let tiles;
          if (at.kind === 'line') {
            let line = null;
            for (let d = 0; d < 6 && !line; d++) { const lt = lineTiles(s, p.x, p.y, d, at.range); if (lt.some(z => z[0] === t[0] && z[1] === t[1])) line = lt; }
            if (!line) { report.push(`${p.name} 的攻击打不到那里`); break; }
            // 穿透数量限制
            const occ = occMap(s); tiles = []; let hits = 0;
            for (const tl of line) { tiles.push(tl); if (occ.has(key(tl[0], tl[1]))) { hits++; if (hits >= (at.pierce || 1)) break; } }
          } else {
            if (cheb(t[0], t[1], p.x, p.y) > (at.kind === 'adj' ? 1 : at.range)) { report.push(`${p.name} 的攻击打不到那里`); break; }
            tiles = areaTiles(at.area, t[0], t[1], p.x, p.y);
          }
          dealDamage(s, { tiles, dmg: at.dmg, src: p.id, lob: !!at.lob, from: [p.x, p.y], push: at.push }, report);
          if (at.puddle) s.puddles.push({ tiles: areaTiles('3x3', t[0], t[1]), src: p.id });
        }
      }
    }
    // 引信鱼判定
    for (const e of s.enemies) if (!e.dead && e.type === 'steelhead' && e.raised) {
      if (e.bombDmg >= 3) {
        report.push('引信鱼的炸弹被引爆，把它自己炸飞了！');
        const near = s.enemies.filter(z => !z.dead && z !== e && cheb(z.x, z.y, e.x, e.y) <= 2);
        killEnemy(s, e, null, null, report);
        near.forEach(z => applyHit(s, z, 'body', { dmg: 2, special: true }, report));
      } else e.bombDmg = 0;
    }
    if (s.kingWave && s.enemies.some(e => e.type === 'king' && e.dead)) { s.lastReport = report.map(tr); return endWave(s, true); }
    // 3. 敌人行动
    enemyPhase(s, report);
    for (const p of s.players) if (!p.downed && p.hp < 2 && cheb(p.x, p.y, BASKET.x, BASKET.y) <= 1) { p.hp = 2; report.push(`${p.name} 在蛋篮旁边补满了血`); }
    if (s.event === 'glow' && s.round % 2 === 0) { const al = s.players.filter(p => !p.downed); if (al.length) { s.glowTarget = pick(s, al).id; report.push(`萤火虫飞向了 ${al.find(p => p.id === s.glowTarget).name}！`); } }
    s.enemies = s.enemies.filter(e => !e.dead);
    s.lastReport = report.map(tr);
    report.forEach(t => log(s, t));
    // 4. 判定
    if (s.players.length && s.players.every(p => p.downed)) return endWave(s, false, '全员倒地');
    if (s.round >= s.roundsPerWave) return endWave(s, s.kingWave ? false : s.delivered >= s.quota, s.kingWave ? '潮王没被打倒' : '配额未达成');
    s.round++;
    spawnRound(s);
    s.orders = {};
  }

  function endWave(s, ok, why) {
    s.waveResults.push({ wave: s.wave, event: s.event, ok, delivered: s.delivered, quota: s.quota });
    s.orders = {};
    if (!ok) { log(s, `第 ${s.wave} 波失败：${why}`, true); return endNight(s, false); }
    log(s, s.kingWave ? '击败隐藏头目！' : `第 ${s.wave} 波完成！交了 ${s.delivered}/${s.quota} 颗金蛋`, true);
    if (s.kingWave) return endNight(s, true);
    if (s.wave >= s.maxWaves) {
      if (rng(s) < 1 / 3) { s.phase = 'waveEnd'; s.nextIsKing = true; log(s, '……地面在震动。好像有什么大家伙来了。', true); return; }
      return endNight(s, true);
    }
    s.phase = 'waveEnd'; s.nextIsKing = false;
  }
  function nextWave(s) { if (s.phase === 'waveEnd') startWave(s); }

  function endNight(s, ok) {
    s.phase = 'nightEnd';
    const cleared = s.waveResults.filter(w => w.ok).length;
    const silly = ['制服清洗费', '社长雕像维护费', '鱼兵精神损失费', '夜班盒饭费', '救生圈充气费', '蛋篮折旧费', '无线电噪音税'];
    const slips = s.players.map(p => {
      const lines = [];
      lines.push(['基本工资（完成波数×80）', cleared * 80]);
      lines.push([`交蛋奖金（${p.stats.eggs}颗×15）`, p.stats.eggs * 15]);
      lines.push([`救人奖金（${p.stats.revives}次×10）`, p.stats.revives * 10]);
      lines.push([`击杀奖金（${p.stats.kills}只×2）`, p.stats.kills * 2]);
      if (p.stats.idle) lines.push([`发呆罚款（${p.stats.idle}回合）`, -20 * p.stats.idle]);
      if (p.stats.downs) lines.push([`工伤自负（倒地${p.stats.downs}次）`, -8 * p.stats.downs]);
      if (p.stats.bearLoss) lines.push([`损坏公司财产（${p.stats.bearLoss}次）`, -30 * p.stats.bearLoss]);
      lines.push([tr(pick(s, silly)), -(1 + Math.floor(rng(s) * 9))]);
      const total = lines.reduce((a, l) => a + l[1], 0);
      return { id: p.id, name: p.name, color: p.color, lines, total };
    });
    s.result = { ok, cleared, slips, rank: ok ? '打工评级 上升！' : (cleared >= 2 ? '打工评级 保持' : '打工评级 下降……') };
    log(s, ok ? '夜班结束，全员平安下班！' : '夜班失败，社长派直升机来接人了……', true);
  }

  // ---------- 视图（发给玩家/主屏幕，处理雾） ----------
  function visibleSet(s, pid) {
    if (s.event !== 'fog' || s.phase !== 'planning') return null; // null = 全可见
    const v = new Set();
    const src = pid == null ? [] : s.players.filter(p => p.id === pid);
    for (const p of src) for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (cheb(x, y, p.x, p.y) <= 2) v.add(key(x, y));
    for (const p of s.players) v.add(key(p.x, p.y));
    v.add(key(BASKET.x, BASKET.y));
    return v;
  }
  function viewFor(s, pid) {
    const vis = visibleSet(s, pid);
    const see = (x, y) => !vis || vis.has(key(x, y));
    const enemies = s.enemies.filter(e => !e.dead).map(e => {
      const o = { id: e.id, type: e.type, x: e.x, y: e.y, hp: e.hp, maxHp: e.maxHp, threat: !!e.threat };
      if (e.type === 'steelhead') Object.assign(o, { raised: e.raised, fuse: e.fuse });
      if (e.type === 'scrapper') o.facing = e.facing;
      if (e.type === 'maws') Object.assign(o, { hidden: e.hidden, marker: e.marker });
      if (e.type === 'eel') Object.assign(o, { segs: e.segs.filter(sg => see(sg[0], sg[1])), target: e.target });
      if (e.type === 'flyfish') o.pods = e.pods;
      return o;
    }).filter(e => {
      if (e.type === 'eel') return e.segs.length > 0;
      if (e.type === 'maws' && e.hidden) return !!e.marker;
      return see(e.x, e.y);
    });
    const eggs = {}; for (const k in s.eggs) { const [x, y] = k.split(',').map(Number); if (see(x, y)) eggs[k] = s.eggs[k]; }
    const ink = {}; for (const k in s.ink) { const [x, y] = k.split(',').map(Number); if (see(x, y)) ink[k] = 1; }
    return {
      W, H, basket: BASKET, rocks: ROCKS, waterCols: s.waterCols,
      phase: s.phase, wave: s.wave, maxWaves: s.maxWaves, round: s.round, roundsPerWave: s.roundsPerWave,
      event: s.event, eventName: EVENTS[s.event], quota: s.quota, delivered: s.delivered, kingWave: s.kingWave, nextIsKing: !!s.nextIsKing,
      fog: vis ? [...vis] : null,
      players: s.players.map(p => ({ id: p.id, name: p.name, kind: p.kind, color: p.color, x: p.x, y: p.y, hp: p.hp, downed: p.downed, carrying: p.carrying,
        weapon: p.weapon, weaponName: weaponOf(p).name, weaponIcon: weaponOf(p).icon, weaponDesc: weaponOf(p).desc,
        subUsed: p.subUsed, specialsLeft: p.specialsLeft, charged: p.charged, ready: !!(s.orders && s.orders[p.id]), glow: s.glowTarget === p.id })),
      enemies, eggs, ink,
      missiles: s.missiles.slice(),
      puddles: s.puddles.map(p => p.tiles).flat(),
      report: s.lastReport || [], log: s.log.slice(-40), result: s.result, waveResults: s.waveResults,
    };
  }

  const api = { KINDS, W, H, BASKET, ROCKS, WEAPONS, BEAR_WEAPONS, ENEMY, EVENTS,
    createGame, addPlayer, removePlayer, startNight, startWave, nextWave, submitOrder, resolveRound,
    legalMoves, actionOptions, viewFor, cheb, key, scaling, hexDist, neighbors, step, AX, TEXT, tr };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Grizz = api;
})(typeof window !== 'undefined' ? window : globalThis);
