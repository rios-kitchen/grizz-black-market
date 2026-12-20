/* 机器人对局：检查规则不会卡死、鱼的总数守恒，并统计对局长度和分数 */
'use strict';
const G = require('../js/game.js');
const N = +process.argv[2] || 300;
let fail = 0;
for (let n = 2; n <= 6; n++) {
  const st = { rounds: 0, top: 0, low: 0, king: 0, bosses: 0, stuck: 0, turns: 0, firstWin: 0 };
  for (let g = 0; g < N; g++) {
    const s = G.createGame({ seed: 1000 * n + g + 1 });
    for (let i = 0; i < n; i++) G.addPlayer(s, 'p' + i, 'P' + i, 'squid', null, true);
    G.startGame(s);
    const total = s.bag.length + s.nets.reduce((t, x) => t + x.length, 0);
    let guard = 0;
    while (s.phase === 'play' && guard++ < 5000) {
      const a = G.botMove(s);
      if (!a || !G.act(s, G.viewFor(s).turn, a)) { st.stuck++; break; }
      const now = s.bag.length + s.nets.reduce((t, x) => t + x.length, 0) + s.players.reduce((t, p) => t + G.fishCount(p), 0);
      if (now !== total) { console.log('鱼数不守恒', n, g, now, total); fail++; break; }
      if (s.players.some(p => G.fishCount(p) > G.HAND) && !s.must) { console.log('超出手牌上限', n, g); fail++; break; }
    }
    if (s.phase !== 'end') { st.stuck++; continue; }
    st.rounds += s.round; st.turns += s.players.reduce((t, p) => t + p.turns, 0) / n;
    const pts = s.players.map(p => p.pts).sort((a, b) => b - a);
    st.top += pts[0]; st.low += pts[pts.length - 1];
    if (s.king.by) st.king++;
    st.bosses += s.bosses.reduce((t, b) => t + b.by.length, 0);
    if (s.result.winners.includes(s.players[s.start].id)) st.firstWin++;
  }
  const f = (x) => (x / N).toFixed(1);
  console.log(`${n} 人：平均 ${f(st.rounds)} 轮，每人 ${f(st.turns)} 次行动，冠军 ${f(st.top)} 分，垫底 ${f(st.low)} 分，头目讨伐 ${f(st.bosses)} 次，鲑鱼之王被打倒 ${(st.king / N * 100).toFixed(0)}%，先手胜率 ${(st.firstWin / N * 100).toFixed(0)}%，卡死 ${st.stuck}`);
  if (st.stuck) fail++;
}
process.exit(fail ? 1 : 0);
