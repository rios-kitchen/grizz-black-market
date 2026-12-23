/* 熊先生黑市 — 规则引擎（浏览器和 node 都能用）
 *
 * 原创规则，2–8 人，轮流行动：
 * - 鱼有 4 种（小鲑鱼、蝙蝠鱼、大胖鱼、炸弹鱼），金蛋是万能鱼。鱼都装在鱼袋里。
 * - 金蛋放久了会孵化：拿到它的那回合算第 1 回合，第 3 回合结束时还没用，就变成鱼袋里随机一条鱼（金蛋回鱼袋）。
 * - 场上有几张渔网，每张网里 3 条鱼。
 * - 回转传送带上有 8 个托盘，托盘上是打工装备。每个人行动完，传送带往前转一格：
 *   最后一格的装备退回商会（放回牌堆底），第一格上新装备。最后 3 格是「清仓特价」，便宜 1 条鱼。
 * - 装备永久算作 1 条对应的鱼（折扣），有的还带熊先生点数。
 * - 每回合做一件事：
 *     捞网：拿走一整张网（3 条鱼），网从鱼袋补满
 *     收购：从传送带或自己的后备箱买一件装备（先用折扣，再用鱼，不够用金蛋）
 *     预留：把传送带上一件装备放进后备箱（最多 2 件，不会被转走），顺手从任意网里拿 1 条鱼
 *     讨伐：付鱼打一只头目（折扣也能用）。每只头目每人只能打一次。奖励 4/3/2/2/1/1：
 *           同一轮里打同一只头目的人分数一样，之后每过一轮有人打过，奖励降一级
 * - 手里最多 10 条鱼（金蛋也算），多了要放回鱼袋。
 * - 头目一共 9 只，每波上场 4 只；价钱固定，3 波里 9 只都会登场。
 * - 有人到 12 分，鲑鱼之王出现（只能被打一次，5 分）。横纲、辰龙、巨颚每波一只，顺序随机。
 * - 有人到 16 分或打倒鲑鱼之王，打完这一轮这一波就结束。
 * - 一共打 3 波，分数累计，累计分高者赢；同分比 3 波一共买的装备少的。
 * - 先后顺序：第 1 波随机。之后每波开工前，还没当过先手的人里累计分最低的先手，
 *   其余的人按累计分从低到高排（同分按上一波的先后）。
 * - 每波的先手第一轮不能预留，只能捞网。
 * - 4 人局：第 1、2 波除先手外每人开工拿 1 条随机鱼，第 3 波第 3、4 个行动的人各拿 1 条。
 * - 鱼袋里每种鱼 5 + 人数条；5–6 人局再多 1 条，7–8 人局再多 2 条。 */
(function (root) {
  'use strict';
  const SKIN = root.SKIN || {};
  const NAMES = Object.assign({}, SKIN.names || {});
  const TEXT = Object.assign({
    title: '熊先生黑市', subtitle: 'GRIZZ BLACK MARKET · 2–8 人交易桌游', company: '熊先生商会', boss: '熊先生', currency: '熊先生点数',
  }, SKIN.text || {});

  // ---------- 基础数据 ----------
  const FISH = ['small', 'bat', 'cohock', 'steel']; // 4 种鱼
  const FISH_NAME = { small: NAMES.small || '小鲑鱼', bat: NAMES.bat || '蝙蝠鱼', cohock: NAMES.big || '大胖鱼', steel: NAMES.steelhead || '炸弹鱼', egg: '金蛋' };
  // 装备名换行时不拆开尾巴：「伞·乙」「V 改装」这类后缀和前一个字粘在一起，避免最后一行只剩一两个字
  const glue = (n) => n.replace(/\s*·\s*/g, '\u2060·\u2060').replace(/ (?=\S{1,3}$)/, '\u00a0');
  const FISH_COLOR = { small: '#33d6ff', bat: '#c8f53d', cohock: '#ff8a2b', steel: '#ff2e63', egg: '#ffd43b' };
  const BELT = 8, SALE_FROM = 5, COOLER = 2, HAND = 10, NET_SIZE = 3, WIN = 16, KING_AT = 12, WAVES = 3, HATCH = 3, MAX = 8;
  // 人多时每种鱼多放几条，免得鱼都攥在手里、渔网空了没人能动（模拟：不加时 8 人局约千分之一会卡死）
  const EXTRA_FISH = { 5: 1, 6: 1, 7: 2, 8: 2 };
  // 后手补偿：每波一行，按行动顺序开工时各拿几条随机鱼（模拟出来只有 4 人局需要）
  const HEADSTART = { 4: [[0, 1, 1, 1], [0, 1, 1, 1], [0, 0, 1, 1]] };
  const KINDS = ['squid', 'octo'];
  const PLAYER_COLORS = ['#ff7a00', '#2ecc71', '#3498db', '#e84393', '#f1c40f', '#9b59b6', '#1abc9c', '#e74c3c', '#00cec9', '#fd79a8', '#a29bfe', '#95a5a6'];

  // 装备：每种鱼一套，按「本种 K + 另外三种 A B C」的模板生成，保证四种鱼完全对称
  // [花费模板, 点数, 档次]
  const TEMPLATES = [
    [{ A: 1, B: 1, C: 1 }, 0, 1], [{ A: 2, B: 1 }, 0, 1], [{ B: 2, C: 2 }, 0, 1], [{ C: 3 }, 0, 1],
    [{ A: 1, B: 1, C: 2 }, 0, 1], [{ K: 1, A: 2, C: 1 }, 0, 1], [{ B: 4 }, 1, 1], [{ A: 2, C: 2 }, 0, 1],
    [{ A: 3, B: 2 }, 1, 2], [{ K: 2, B: 2, C: 2 }, 1, 2], [{ C: 5 }, 2, 2], [{ A: 4, B: 2 }, 2, 2],
    [{ K: 1, B: 3, C: 3 }, 2, 2], [{ A: 6 }, 3, 2],
    [{ B: 7 }, 4, 3], [{ A: 3, B: 3, C: 3 }, 3, 3], [{ K: 3, C: 7 }, 5, 3],
  ];
  // 装备图：每局从武器清单（assets/weapons.js）里随机抽。低、中档用普通武器（不重复），高档用熊先生印章武器
  const WL = root.WEAPON_LIST || { main: [], grizzco: [] };

  function buildCards(s) {
    const cards = [];
    const main = s ? shuffle(s, WL.main.slice()) : WL.main.slice();
    const bear = s ? shuffle(s, WL.grizzco.slice()) : WL.grizzco.slice();
    let mi = 0, bi = 0;
    FISH.forEach((K, ki) => {
      const others = FISH.filter(f => f !== K);
      const map = { K, A: others[0], B: others[1], C: others[2] };
      TEMPLATES.forEach(([tpl, pts, tier], ti) => {
        const cost = {};
        for (const k in tpl) cost[map[k]] = (cost[map[k]] || 0) + tpl[k];
        const special = tier === 3;
        const pick = special ? bear[bi++ % (bear.length || 1)] : main[mi++ % (main.length || 1)];
        cards.push({ id: 'g' + ki + '-' + ti, kind: K, pts, tier, cost, special,
          name: pick ? glue(pick[0]) : (special ? '熊先生印章武器' : '打工装备'), img: pick ? pick[1] : '' });
      });
    });
    return cards;
  }
  // 头目：付鱼讨伐，每人每只只能打一次；奖励按先后递减
  // 一共 9 只，按价钱分 4 组；每波每组出一只，3 波里 9 只都会登场。价钱跟着组走，所以换谁上场难度都一样
  const BOSSES = [
    { ids: ['scrapper', 'fishstick'], cost: { bat: 4, cohock: 4 } },
    { ids: ['maws', 'stinger', 'bigshot'], cost: { small: 4, steel: 4 } },
    { ids: ['flyfish', 'flipper'], cost: { small: 3, bat: 3, steel: 3 } },
    { ids: ['eel', 'lid'], cost: { cohock: 3, small: 3, bat: 3 } },
  ];
  // 鲑鱼之王：三只轮流，每场打乱顺序，每波一只，不重复
  const KINGS = ['cohozuna', 'horrorboros', 'megalodontia'];
  // king 是三只王的统称，规则说明和统计里用；场上显示各自的名字
  const BOSS_NAME = Object.assign({ scrapper: '铁板鱼', fishstick: '柱鱼', maws: '鼹鼠鱼', stinger: '高塔鱼', bigshot: '铁球鱼', flyfish: '垫肩飞鱼', flipper: '潜水鱼', eel: '蛇鱼', lid: '锅盖鱼',
    cohozuna: '横纲', horrorboros: '辰龙', megalodontia: '巨颚', king: '鲑鱼之王' }, NAMES);
  // 鲑鱼之王「横纲」：名字的字之间放不换行的连接符，免得换行时拆成两半
  const kingTitle = (s) => `${BOSS_NAME.king}「${[...BOSS_NAME[s.king.id]].join('\u2060')}」`;
  const BOSS_REWARD = [4, 3, 2, 2, 1, 1];
  const KING = { cost: { small: 3, bat: 3, cohock: 3, steel: 3 }, pts: 5 };

  // ---------- 随机数（可复现） ----------
  function rng(s) { let t = s.seed = (s.seed * 1664525 + 1013904223) >>> 0; t ^= t >>> 15; return (t >>> 0) / 4294967296; }
  function shuffle(s, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---------- 开局 ----------
  function createGame(opts) {
    opts = opts || {};
    return { phase: 'lobby', players: [], seed: (opts.seed >>> 0) || ((Math.random() * 4294967296) >>> 0), log: [], turn: 0, round: 1 };
  }
  function randomColor(s) {
    const used = new Set(s.players.map(p => p.color));
    const free = PLAYER_COLORS.filter(c => !used.has(c));
    return free.length ? free[Math.floor(Math.random() * free.length)] : `hsl(${Math.floor(Math.random() * 360)},75%,55%)`;
  }
  function addPlayer(s, id, name, kind, color, bot) {
    if (s.phase !== 'lobby' || s.players.length >= MAX || s.players.some(p => p.id === id)) return null;
    const taken = color && s.players.some(p => p.color === color);
    const p = { id, name: name || ('打工仔' + (s.players.length + 1)), kind: KINDS.includes(kind) ? kind : 'squid', color: color && !taken ? color : randomColor(s), bot: !!bot };
    s.players.push(p);
    return p;
  }
  function removePlayer(s, id) { if (s.phase === 'lobby') s.players = s.players.filter(p => p.id !== id); }

  // 开一场（3 波）：第 1 波随机先手，座位顺序不变
  function startGame(s) {
    const n = s.players.length;
    if (n < 2 || n > MAX) return false;
    s.players.forEach(p => { p.total = 0; p.waves = []; p.gearTotal = 0; p.bossKills = 0; p.kingKills = 0; p.led = false; });
    const k = Math.floor(rng(s) * n);
    s.players = s.players.slice(k).concat(s.players.slice(0, k));
    s.bossOrder = BOSSES.map(b => shuffle(s, b.ids.slice())); s.kingOrder = shuffle(s, KINGS.slice());
    s.wave = 1; s.result = null; s.waveResult = null;
    setupWave(s);
    return true;
  }
  // 下一波：还没当过先手的人里累计分最低的先手，其余按累计分从低到高（同分保持上一波的先后）
  function nextWave(s) {
    if (s.phase !== 'waveEnd') return false;
    const prev = s.players.slice(), pos = (p) => prev.indexOf(p);
    const fresh = prev.filter(p => !p.led);
    const pool = fresh.length ? fresh : prev;
    const first = pool.slice().sort((a, b) => a.total - b.total || pos(a) - pos(b))[0];
    s.players = [first].concat(prev.filter(p => p !== first).sort((a, b) => a.total - b.total || pos(a) - pos(b)));
    s.wave++; s.waveResult = null;
    setupWave(s);
    return true;
  }
  function setupWave(s) {
    const n = s.players.length;
    const per = 5 + n + (EXTRA_FISH[n] || 0);
    s.bag = [];
    FISH.forEach(f => { for (let i = 0; i < per; i++) s.bag.push(f); });
    for (let i = 0; i < 2 + n; i++) s.bag.push('egg');
    shuffle(s, s.bag);
    // 牌堆：便宜的先出，贵的后出（带一点随机）
    const cards = buildCards(s).map(c => ({ c, k: c.tier + rng(s) * 1.7 }));
    cards.sort((a, b) => a.k - b.k);
    s.deck = cards.map(x => x.c);
    s.belt = [];
    for (let i = 0; i < BELT; i++) s.belt.unshift(s.deck.shift()); // 第 1 格是最新的
    s.nets = [];
    for (let i = 0; i < (n <= 3 ? 3 : 4); i++) s.nets.push(draw(s, NET_SIZE));
    s.bosses = BOSSES.map((b, i) => ({ id: s.bossOrder[i][(s.wave - 1) % b.ids.length], cost: Object.assign({}, b.cost), by: [], rounds: [], got: {} })); // rounds：每次被打是第几轮；got：每人拿了几分
    s.king = { id: s.kingOrder[(s.wave - 1) % KINGS.length], active: false, by: null };
    s.players.forEach(p => { p.fish = { small: 0, bat: 0, cohock: 0, steel: 0, egg: 0 }; p.gear = []; p.cooler = []; p.pts = 0; p.turns = 0; p.eggAge = []; });
    s.start = 0; // 每波都按 s.players 的顺序行动
    s.players[0].led = true;
    s.turn = s.start; s.round = 1; s.lastRound = false; s.must = null; s.netRefresh = 0;
    s.phase = 'play'; if (s.wave === 1) s.log = [];
    addLog(s, `第 ${s.wave}/${WAVES} 波开工！${cur(s).name} 先手（第一轮只能捞网）。有人到 ${WIN} 分或打倒${kingTitle(s)}，这一轮打完这一波就结束。`, true);
    const extra = HEADSTART[n] && HEADSTART[n][s.wave - 1];
    if (extra) s.players.forEach((p, k) => {
      const got = [];
      for (let e = 0; e < (extra[k] || 0); e++) { const j = s.bag.findIndex(f => f !== 'egg'); if (j >= 0) { const f = s.bag.splice(j, 1)[0]; p.fish[f]++; got.push(FISH_NAME[f]); } }
      if (got.length) addLog(s, `${p.name} 排第 ${k + 1} 个行动，开工先拿 ${got.join('、')}。`);
    });
  }
  function draw(s, k) {
    const out = [];
    for (let i = 0; i < k; i++) { if (!s.bag.length) break; out.push(s.bag.pop()); }
    return out;
  }
  // 日志最多留 80 条；logCount 只增不减，界面靠它判断有没有新动作（条数满了以后不会再变多）
  // scorer：这一条让谁加了分；带上他加完以后的分数（now 本波，total 第 2 波起的累计），界面用标签强调
  function addLog(s, text, big, scorer) { s.log.push(Object.assign({ text, big: !!big }, scorer ? { now: scorer.pts, total: s.wave > 1 ? scorer.total + scorer.pts : null } : {})); if (s.log.length > 80) s.log.shift(); s.lastLog = text; s.logCount = (s.logCount || 0) + 1; }
  const cur = (s) => s.players[s.turn];
  const firstMove = (s) => s.round === 1 && s.turn === s.start; // 先手的第一轮：不能预留，只能捞网
  const byId = (s, id) => s.players.find(p => p.id === id);

  // ---------- 计算 ----------
  function discounts(p) { const d = { small: 0, bat: 0, cohock: 0, steel: 0 }; for (const c of p.gear) d[c.kind]++; return d; }
  function fishCount(p) { return FISH.reduce((t, f) => t + p.fish[f], 0) + p.fish.egg; }
  // 传送带第 i 格的实际标价（清仓特价：最多的那种鱼少 1 条）
  function priceAt(card, slot) {
    const cost = Object.assign({}, card.cost);
    if (slot != null && slot >= SALE_FROM) {
      const total = Object.values(cost).reduce((a, b) => a + b, 0);
      if (total > 1) { let best = null; for (const f of FISH) if (cost[f] && (!best || cost[f] > cost[best])) best = f; cost[best]--; if (!cost[best]) delete cost[best]; }
    }
    return cost;
  }
  // 某人付某个价钱：先用折扣，再用鱼，不够的用金蛋。返回 null 表示付不起
  function payPlan(p, cost) {
    const d = discounts(p), pay = { small: 0, bat: 0, cohock: 0, steel: 0, egg: 0 };
    let eggs = 0;
    for (const f of FISH) {
      const need = Math.max(0, (cost[f] || 0) - d[f]);
      const use = Math.min(need, p.fish[f]);
      pay[f] = use; eggs += need - use;
    }
    if (eggs > p.fish.egg) return null;
    pay.egg = eggs;
    return pay;
  }
  // 还差几条（金蛋能补的也算进去），给机器人和界面用
  function shortfall(p, cost) {
    const d = discounts(p); let miss = 0;
    for (const f of FISH) miss += Math.max(0, (cost[f] || 0) - d[f] - p.fish[f]);
    return Math.max(0, miss - p.fish.egg);
  }
  // 头目奖励：看之前有几轮有人打过它（这一轮打的不算），每有一轮降一级；ahead=1 表示算下一轮的
  function bossReward(s, b, ahead) {
    const now = s.round + (ahead || 0);
    const step = new Set(b.rounds.filter(r => r < now)).size;
    return BOSS_REWARD[Math.min(step, BOSS_REWARD.length - 1)];
  }
  function payFish(s, p, pay) {
    for (const f in pay) { p.fish[f] -= pay[f]; for (let i = 0; i < pay[f]; i++) s.bag.push(f); }
    if (pay.egg) p.eggAge.splice(0, pay.egg); // 先用最旧的金蛋
    shuffle(s, s.bag);
  }
  // 拿到一条鱼；金蛋要记下拿了几回合（eggAge 从旧到新）
  function gain(p, f) { p.fish[f]++; if (f === 'egg') p.eggAge.push(0); }
  // 回合结束：手里的金蛋各长 1 回合，满 HATCH 回合的孵化成鱼袋里随机一条鱼
  function hatchEggs(s, p) {
    while (p.eggAge.length > p.fish.egg) p.eggAge.shift(); // 保险：和手里金蛋数对齐
    while (p.eggAge.length < p.fish.egg) p.eggAge.push(0);
    p.eggAge = p.eggAge.map(x => x + 1);
    const got = [];
    while (p.eggAge.length && p.eggAge[0] >= HATCH) {
      const pool = s.bag.map((f, i) => f !== 'egg' ? i : -1).filter(i => i >= 0);
      if (!pool.length) break; // 鱼袋里一条鱼都没有：先不孵化，下回合再说
      const f = s.bag.splice(pool[Math.floor(rng(s) * pool.length)], 1)[0];
      p.eggAge.shift(); p.fish.egg--; p.fish[f]++; s.bag.push('egg'); got.push(FISH_NAME[f]);
    }
    if (got.length) addLog(s, `${p.name} 的金蛋放太久，孵化成了 ${got.join('、')}。`);
  }

  // ---------- 合法行动 ----------
  // 返回当前玩家能做的所有事情（界面和机器人共用）
  function options(s, pid) {
    const p = byId(s, pid);
    if (s.phase !== 'play' || !p || cur(s) !== p) return null;
    if (s.must && s.must.type === 'discard') return { discard: fishCount(p) - HAND };
    const o = { nets: [], buyBelt: [], buyCooler: [], reserve: [], bosses: [], king: false };
    s.nets.forEach((n, i) => { if (n.length) o.nets.push(i); });
    s.belt.forEach((c, i) => {
      if (!c) return;
      if (payPlan(p, priceAt(c, i))) o.buyBelt.push(i);
      if (p.cooler.length < COOLER && !firstMove(s)) o.reserve.push(i);
    });
    p.cooler.forEach((c, i) => { if (payPlan(p, c.cost)) o.buyCooler.push(i); });
    s.bosses.forEach((b, i) => { if (!b.by.includes(p.id) && payPlan(p, b.cost)) o.bosses.push(i); });
    o.king = s.king.active && !s.king.by && !!payPlan(p, KING.cost);
    return o;
  }

  // ---------- 执行行动 ----------
  // a: {type:'net', i} | {type:'buy', from:'belt'|'cooler', i} | {type:'reserve', i, net, fish} | {type:'boss', i} | {type:'king'} | {type:'discard', fish:{kind:n}}
  function act(s, pid, a) {
    const p = byId(s, pid);
    if (!a || s.phase !== 'play' || !p || cur(s) !== p) return false;
    if (s.must && s.must.type === 'discard') {
      if (a.type !== 'discard') return false;
      const over = fishCount(p) - HAND, give = a.fish || {};
      let n = 0;
      for (const f in give) { if (!(f in p.fish) || give[f] < 0 || give[f] > p.fish[f]) return false; n += give[f]; }
      if (n !== over) return false;
      payFish(s, p, give);
      addLog(s, `${p.name} 鱼太多拿不下，放回 ${n} 条。`);
      s.must = null; endTurn(s);
      return true;
    }
    if (a.type === 'net') {
      const net = s.nets[a.i]; if (!net || !net.length) return false;
      net.forEach(f => gain(p, f));
      addLog(s, `${p.name} 捞走一网：${net.map(f => FISH_NAME[f]).join('、')}。`);
      s.nets[a.i] = draw(s, NET_SIZE);
    } else if (a.type === 'buy') {
      let card, price;
      if (a.from === 'cooler') { card = p.cooler[a.i]; price = card && card.cost; }
      else { card = s.belt[a.i]; price = card && priceAt(card, a.i); }
      if (!card) return false;
      const pay = payPlan(p, price); if (!pay) return false;
      payFish(s, p, pay);
      if (a.from === 'cooler') p.cooler.splice(a.i, 1); else s.belt[a.i] = null;
      p.gear.push(card); p.pts += card.pts;
      addLog(s, `${p.name} 收购了 ${card.name}${card.pts ? `（+${card.pts} 分）` : ''}${a.from !== 'cooler' && a.i >= SALE_FROM ? '，清仓特价' : ''}。`, card.pts >= 3, card.pts ? p : null);
    } else if (a.type === 'reserve') {
      const card = s.belt[a.i]; if (!card || p.cooler.length >= COOLER || firstMove(s)) return false;
      p.cooler.push(card); s.belt[a.i] = null;
      let extra = '';
      const net = s.nets[a.net];
      if (net && net[a.fish] != null) { const f = net.splice(a.fish, 1)[0]; gain(p, f); net.push(...draw(s, 1)); extra = `，顺手拿了 1 条${FISH_NAME[f]}`; }
      addLog(s, `${p.name} 把 ${card.name} 放进后备箱${extra}。`);
    } else if (a.type === 'boss') {
      const b = s.bosses[a.i]; if (!b || b.by.includes(p.id)) return false;
      const pay = payPlan(p, b.cost); if (!pay) return false;
      payFish(s, p, pay);
      const pts = bossReward(s, b);
      b.by.push(p.id); b.rounds.push(s.round); b.got[p.id] = pts; p.pts += pts;
      addLog(s, `${p.name} 讨伐了 ${BOSS_NAME[b.id]}！+${pts} 分。`, true, p);
    } else if (a.type === 'king') {
      if (!s.king.active || s.king.by) return false;
      const pay = payPlan(p, KING.cost); if (!pay) return false;
      payFish(s, p, pay);
      s.king.by = p.id; p.pts += KING.pts;
      addLog(s, `${p.name} 打倒了 ${BOSS_NAME[s.king.id]}！+${KING.pts} 分。这一轮打完就收工。`, true, p);
      s.lastRound = true;
    } else return false;
    p.turns++;
    if (fishCount(p) > HAND) { s.must = { type: 'discard' }; return true; }
    endTurn(s);
    return true;
  }

  function endTurn(s) {
    const p = cur(s);
    hatchEggs(s, p);
    if (p.pts >= WIN && !s.lastRound) { s.lastRound = true; addLog(s, `${p.name} 到 ${WIN} 分了！这一轮打完就结算。`, true); }
    if (!s.king.active && s.players.some(q => q.pts >= KING_AT)) { s.king.active = true; addLog(s, `地面在震动……${kingTitle(s)}出现了！打倒它 +${KING.pts} 分。`, true); }
    // 传送带转一格
    const off = s.belt.pop();
    if (off) s.deck.push(off); // 退回商会，以后还会出来
    s.belt.unshift(s.deck.length ? s.deck.shift() : null);
    s.beltTick = (s.beltTick || 0) + 1;
    // 下一位
    s.turn = (s.turn + 1) % s.players.length;
    if (s.turn === s.start) {
      if (s.lastRound) return finish(s);
      s.round++;
      // 涨潮：每轮换掉一张网，免得没人要的网一直卡着
      const i = s.netRefresh++ % s.nets.length;
      s.bag.push(...s.nets[i]); shuffle(s, s.bag); s.nets[i] = draw(s, NET_SIZE);
    }
    if (s.round > 60) finish(s); // 保险：防止死局
  }

  // 一波结束：分数记进累计；不到 3 波就停在 waveEnd 等主机开下一波，3 波打完就整场结算
  // 结算小票的明细：先列本波的装备 / 头目 / 鲑鱼之王，第 2 波起再加一行本波小计和前面每一波的分数
  function slipLines(s, p) {
    const w = s.wave > 1 ? `第 ${s.wave} 波` : '本波'; // 第 2 波起写明是哪一波，免得和三波合计混在一起
    const lines = [[w + '装备', p.gear.reduce((t, c) => t + c.pts, 0)],
      [w + '讨伐头目', s.bosses.reduce((t, b) => t + (b.got[p.id] || 0), 0)],
      [w + '打倒' + BOSS_NAME[s.king.id], s.king.by === p.id ? KING.pts : 0]];
    if (s.wave > 1) {
      lines.push([`第 ${s.wave} 波小计`, p.pts, 'sub']);
      p.waves.slice(0, -1).forEach((x, i) => lines.push([`第 ${i + 1} 波`, x]));
    }
    return lines;
  }
  function finish(s) {
    s.players.forEach(p => {
      p.waves.push(p.pts); p.total += p.pts; p.gearTotal += p.gear.length;
      // 三波累计打倒了几只头目、几次鲑鱼之王（只计数，不算分；分已经在明细里）
      p.bossKills = (p.bossKills || 0) + s.bosses.filter(b => b.by.includes(p.id)).length;
      p.kingKills = (p.kingKills || 0) + (s.king.by === p.id ? 1 : 0);
    });
    const order = (a, b) => b.total - a.total || a.gearTotal - b.gearTotal;
    const rank = s.players.slice().sort(order);
    if (s.wave < WAVES) {
      s.phase = 'waveEnd';
      s.waveResult = { wave: s.wave, rows: rank.map(p => ({ id: p.id, name: p.name, pts: p.total, gear: p.gearTotal,
        lines: slipLines(s, p) })) };
      addLog(s, `第 ${s.wave} 波收工！累计领先：${rank[0].name}（${rank[0].total} 分）。`, true);
      return;
    }
    s.phase = 'end';
    const top = rank[0];
    const winners = rank.filter(p => order(p, top) === 0);
    s.result = {
      winners: winners.map(p => p.id),
      rows: rank.map(p => ({ id: p.id, name: p.name, pts: p.total, gear: p.gearTotal, lines: slipLines(s, p),
        kills: { bosses: p.bossKills, king: p.kingKills } })),
      kills: { bosses: s.players.reduce((t, p) => t + p.bossKills, 0), king: s.players.reduce((t, p) => t + p.kingKills, 0) },
    };
    addLog(s, `${WAVES} 波全部收工！${winners.map(p => p.name).join('、')} 赢了（累计 ${top.total} 分）。`, true);
  }

  // ---------- 电脑玩家 ----------
  // 贪心：能打头目就打；能买就买最值的；快被转走的好装备先预留；否则捞对目标最有用的网
  function botMove(s) {
    const p = cur(s), o = options(s, p.id);
    if (!o) return null;
    if (o.discard != null) {
      const want = wants(s, p), give = {}; let left = o.discard;
      const order = ['small', 'bat', 'cohock', 'steel'].sort((a, b) => (want[a] - p.fish[a]) - (want[b] - p.fish[b]));
      for (const f of order) { const k = Math.min(left, p.fish[f]); if (k) { give[f] = k; left -= k; } }
      if (left) give.egg = left;
      return { type: 'discard', fish: give };
    }
    if (o.king) return { type: 'king' };
    if (o.bosses.length) return { type: 'boss', i: o.bosses[0] };
    const val = (c, slot) => c.pts * 3 + 1.2 + (c.tier === 1 ? 0.8 : 0) + (slot != null && slot >= SALE_FROM ? 0.3 : 0);
    let best = null;
    for (const i of o.buyBelt) { const v = val(s.belt[i], i); if (!best || v > best.v) best = { v, a: { type: 'buy', from: 'belt', i } }; }
    for (const i of o.buyCooler) { const v = val(p.cooler[i]) + 0.5; if (!best || v > best.v) best = { v, a: { type: 'buy', from: 'cooler', i } }; }
    if (best) return best.a;
    // 目标：差得最少、分最高的装备
    const tgt = target(s, p);
    if (tgt && tgt.slot != null && tgt.slot >= BELT - 2 && o.reserve.includes(tgt.slot) && tgt.card.pts >= 2) {
      const n = bestNet(s, p); return { type: 'reserve', i: tgt.slot, net: n, fish: n == null ? null : bestFishInNet(s, p, n) };
    }
    if (o.nets.length) return { type: 'net', i: bestNet(s, p) };
    if (o.reserve.length) return { type: 'reserve', i: o.reserve[0] };
    return null;
  }
  function target(s, p) {
    let best = null;
    const consider = (card, slot) => { const miss = shortfall(p, slot == null ? card.cost : priceAt(card, slot)); const v = card.pts * 2 + 2 - miss * 1.3; if (!best || v > best.v) best = { v, card, slot }; };
    s.belt.forEach((c, i) => c && consider(c, i));
    p.cooler.forEach(c => consider(c, null));
    return best;
  }
  function wants(s, p) {
    const w = { small: 0, bat: 0, cohock: 0, steel: 0 }, d = discounts(p);
    const add = (cost, k) => { for (const f of FISH) w[f] += Math.max(0, (cost[f] || 0) - d[f]) * k; };
    s.belt.forEach((c, i) => c && add(priceAt(c, i), 0.4 + c.pts * 0.3));
    p.cooler.forEach(c => add(c.cost, 1.2));
    const t = target(s, p); if (t) add(t.slot == null ? t.card.cost : priceAt(t.card, t.slot), 1.5);
    return w;
  }
  function bestNet(s, p) {
    const w = wants(s, p); let best = null;
    s.nets.forEach((n, i) => {
      if (!n.length) return;
      const have = Object.assign({}, p.fish); let v = 0;
      for (const f of n) { if (f === 'egg') v += 2.2; else { v += Math.max(0.2, w[f] - have[f] * 0.8); have[f]++; } }
      if (fishCount(p) + n.length > HAND) v -= (fishCount(p) + n.length - HAND) * 1.5;
      if (!best || v > best.v) best = { v, i };
    });
    return best ? best.i : null;
  }
  function bestFishInNet(s, p, n) {
    const w = wants(s, p), net = s.nets[n]; let bi = 0, bv = -1;
    net.forEach((f, i) => { const v = f === 'egg' ? 3 : w[f] - p.fish[f]; if (v > bv) { bv = v; bi = i; } });
    return bi;
  }

  // ---------- 给界面的数据 ----------
  // players[].total：累计分，打这一波时含这一波到现在的分
  function viewFor(s, pid) {
    const v = {
      phase: s.phase, round: s.round, lastRound: !!s.lastRound, win: WIN, kingAt: KING_AT, beltTick: s.beltTick || 0,
      wave: s.wave || 0, waves: WAVES, firstMove: s.phase === 'play' && firstMove(s), waveResult: s.waveResult || null,
      players: s.players.map(p => ({ id: p.id, name: p.name, kind: p.kind, color: p.color, bot: p.bot,
        pts: p.pts || 0, eggLeft: (p.eggAge || []).map(a => HATCH - a), total: (p.total || 0) + (s.phase === 'play' ? p.pts || 0 : 0), fish: p.fish, disc: p.gear ? discounts(p) : null, gear: (p.gear || []).map(c => c.id), cooler: p.cooler || [] })),
      turn: s.phase === 'play' ? cur(s).id : null, must: s.must, log: s.log.slice(-30), logCount: s.logCount || 0, lastLog: s.lastLog || '', result: s.result,
    };
    if (s.phase !== 'lobby') {
      v.belt = s.belt.map((c, i) => c ? Object.assign({}, c, { price: priceAt(c, i), sale: i >= SALE_FROM }) : null);
      v.nets = s.nets; v.bag = s.bag.length; v.deck = s.deck.length;
      v.bosses = s.bosses.map(b => ({ id: b.id, name: BOSS_NAME[b.id], cost: b.cost, by: b.by, next: bossReward(s, b), after: b.rounds.includes(s.round) ? bossReward(s, b, 1) : null }));
      v.king = { id: s.king.id, active: s.king.active, by: s.king.by, cost: KING.cost, pts: KING.pts, name: BOSS_NAME[s.king.id] };
    }
    if (pid) v.me = pid, v.opts = options(s, pid);
    return v;
  }

  const api = { FISH, FISH_NAME, FISH_COLOR, BELT, SALE_FROM, COOLER, HAND, WIN, KING_AT, MAX, KINDS, TEXT, BOSS_NAME, BOSS_REWARD,
    WAVES, HATCH, HEADSTART, createGame, addPlayer, removePlayer, startGame, nextWave, options, act, botMove, viewFor, payPlan, priceAt, discounts, fishCount, shortfall, buildCards };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Grizz = api;
})(typeof window !== 'undefined' ? window : globalThis);
