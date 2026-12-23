/* 机器人对局：检查规则不会卡死、鱼的总数守恒，并统计对局长度、分数和各座位胜率（一场 3 波） */
'use strict';
const G = require('../js/game.js');
const N = +process.argv[2] || 300;
let fail = 0;
for (let n = 2; n <= G.MAX; n++) {
  const st = { hatch: 0, rounds: 0, top: 0, low: 0, king: 0, waves: 0, stuck: 0, turns: 0, seat: Array(n).fill(0) };
  for (let g = 0; g < N; g++) {
    const s = G.createGame({ seed: 1000 * n + g + 1 });
    for (let i = 0; i < n; i++) G.addPlayer(s, 'p' + i, 'P' + i, 'squid', null, true);
    G.startGame(s);
    const seat = s.players.map(p => p.id); // 第 1 波的行动顺序
    let guard = 0, ok = true;
    while (s.phase !== 'end' && guard++ < 20000) {
      if (s.phase === 'waveEnd') { st.waves++; if (s.king.by) st.king++; st.rounds += s.round; G.nextWave(s); continue; }
      const total = s.bag.length + s.nets.reduce((t, x) => t + x.length, 0) + s.players.reduce((t, p) => t + G.fishCount(p), 0);
      if (s.round === 1 && s.turn === s.start && G.options(s, s.players[s.turn].id).reserve.length) { console.log('先手第一轮还能预留', n, g); fail++; ok = false; break; }
      const a = G.botMove(s), lastActor = G.viewFor(s).turn;
      if (!a || !G.act(s, lastActor, a)) { ok = false; break; }
      if (s.phase !== 'play') continue;
      const now = s.bag.length + s.nets.reduce((t, x) => t + x.length, 0) + s.players.reduce((t, p) => t + G.fishCount(p), 0);
      if (now !== total) { console.log('鱼数不守恒', n, g, now, total); fail++; ok = false; break; }
      // 金蛋计时要和手里金蛋数一致（到期但鱼袋里没鲑鱼时会先留着，所以不查到期）
      if (s.players.some(p => p.eggAge.length !== p.fish.egg)) { console.log('金蛋计时不对', n, g); fail++; ok = false; break; }
      if (s.log.length && /孵化成了/.test(s.lastLog)) st.hatch++;
      if (s.players.some(p => G.fishCount(p) > G.HAND) && !s.must) { console.log('超出手牌上限', n, g); fail++; ok = false; break; }
    }
    if (!ok || s.phase !== 'end') { st.stuck++; continue; }
    st.waves++; if (s.king.by) st.king++; st.rounds += s.round;
    if (s.players.some(p => p.waves.length !== G.WAVES || p.total !== p.waves.reduce((a, b) => a + b, 0))) { console.log('累计分不对', n, g); fail++; }
    if (s.players.some(p => !p.led) && n <= G.WAVES) { console.log('有人没当过先手', n, g); fail++; }
    // 最终小票：本波三项明细加起来 = 本波小计，本波小计 + 前几波 = 合计
    for (const r of s.result.rows) {
      const base = r.lines.slice(0, 3).reduce((t, l) => t + l[1], 0), sub = r.lines.find(l => l[2] === 'sub');
      const prev = r.lines.slice(4).reduce((t, l) => t + l[1], 0);
      if (!sub || base !== sub[1] || sub[1] + prev !== r.pts) { console.log('小票明细加不回合计', n, g, JSON.stringify(r.lines), r.pts); fail++; }
    }
    st.turns += s.players.reduce((t, p) => t + p.turns, 0) / n;
    const pts = s.players.map(p => p.total).sort((a, b) => b - a);
    st.top += pts[0]; st.low += pts[pts.length - 1];
    s.result.winners.forEach(id => st.seat[seat.indexOf(id)] += 1 / s.result.winners.length);
  }
  const f = (x, d) => (x / d).toFixed(1), done = N - st.stuck;
  const seatPct = st.seat.map(x => x / done * 100);
  console.log(`${n} 人：每波平均 ${f(st.rounds, st.waves)} 轮，冠军累计 ${f(st.top, done)} 分，垫底 ${f(st.low, done)} 分，鲑鱼之王被打倒 ${(st.king / st.waves * 100).toFixed(0)}%，每波金蛋孵化约 ${f(st.hatch, st.waves)} 次，` +
    `各座位胜率 ${seatPct.map(x => x.toFixed(1)).join(' / ')}（离公平最远 ${Math.max(...seatPct.map(x => Math.abs(x - 100 / n))).toFixed(1)}），卡死 ${st.stuck}`);
  if (st.stuck) fail++;
}
process.exit(fail ? 1 : 0);
