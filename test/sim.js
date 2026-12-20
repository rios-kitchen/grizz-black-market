const G = require('../js/game.js');
const occKeys = (v) => { const m = new Map(); for (const e of v.enemies) { if (e.type==='flyfish') continue; if (e.type==='steelhead'&&!e.raised) continue; if (e.type==='eel') { const t=e.segs[e.segs.length-1]; m.set(t[0]+','+t[1],e); } else if(!(e.type==='maws'&&e.hidden)) m.set(e.x+','+e.y,e);} return m; };
function bot(s, p, smart) {
  const moves = G.legalMoves(s, p.id);
  const rnd = a => a[Math.floor(Math.random()*a.length)];
  if (!smart) { const mv = rnd(moves); const opts = G.actionOptions(s, p.id, mv); const o = rnd(opts); return { move: mv, action: { id: o.id, target: o.targets ? rnd(o.targets) : null } }; }
  const v = G.viewFor(s, p.id); const occ = occKeys(v);
  let best = null;
  for (const mv of moves) {
    for (const o of G.actionOptions(s, p.id, mv)) {
      const ts = o.targets || [null];
      for (const t of ts) {
        let sc = Math.random()*0.5;
        if (o.id === 'throw' && t && t[0]===G.BASKET.x && t[1]===G.BASKET.y) sc += 100;
        else if (o.id === 'throw') sc -= 50;
        if (o.id === 'pickup') sc += 60;
        if (o.id === 'revive') sc += 50;
        if (p.carrying) sc -= G.cheb(mv[0],mv[1],G.BASKET.x,G.BASKET.y)*3;
        if (t && occ.has(t[0]+','+t[1]) && o.id!=='bomb') { const e = occ.get(t[0]+','+t[1]); let front = e.type==='scrapper' && ((mv[0]-e.x)*e.facing[0]+(mv[1]-e.y)*e.facing[1])>0 && !['slosher'].includes(p.weapon.cls); if(!front) sc += G.ENEMY[e.type].boss ? 30 : 20; else sc -= 5; }
        if (o.id==='bomb') { const ff = v.enemies.find(e=> (e.type==='flyfish' && G.cheb(e.x,e.y,t[0],t[1])<=1) || (e.type==='maws'&&e.marker&&e.marker[0]===t[0]&&e.marker[1]===t[1])); sc += ff? 80 : -15; }
        if (o.id==='special') sc -= 10;
        if (o.id==='charge') sc += 5;
        // 远离威胁
        for (const e of v.enemies) if (G.cheb(e.x,e.y,mv[0],mv[1])<=1 && !(t && t[0]===e.x&&t[1]===e.y)) sc -= 15;
        for (const m of v.missiles) if (G.cheb(m.x,m.y,mv[0],mv[1])<=1) sc -= 40;
        for (const e of v.enemies) if (e.type==='maws'&&e.marker&&G.cheb(e.marker[0],e.marker[1],mv[0],mv[1])<=1) sc -= 40;
        for (const e of v.enemies) if (e.type==='steelhead'&&e.raised&&e.fuse<=1&&G.cheb(e.x,e.y,mv[0],mv[1])<=2) sc -= 40;
        // 靠近敌人/蛋
        if (!p.carrying) { let dmin=99; for (const e of v.enemies) dmin=Math.min(dmin,G.cheb(e.x,e.y,mv[0],mv[1])); for (const k in v.eggs){const [x,y]=k.split(',').map(Number); dmin=Math.min(dmin,G.cheb(x,y,mv[0],mv[1])-1);} sc -= dmin; }
        if (!best || sc > best.sc) best = { sc, move: mv, action: { id: o.id, target: t } };
      }
    }
  }
  return { move: best.move, action: best.action };
}
function play(n, smart, seed) {
  const s = G.createGame({ seed });
  for (let i = 0; i < n; i++) G.addPlayer(s, 'p'+i, 'P'+i);
  G.startNight(s);
  let guard = 0;
  while (s.phase !== 'nightEnd' && guard++ < 200) {
    if (s.phase === 'waveEnd') { G.nextWave(s); continue; }
    for (const p of s.players) { if (Math.random() < 0.03) continue; G.submitOrder(s, p.id, bot(s, p, smart)); }
    for (const p of s.players) G.viewFor(s, p.id);
    G.resolveRound(s);
  }
  return s;
}
if (require.main !== module) { module.exports = { play }; return; }
const N = +process.argv[2] || 200;
for (const smart of [false, true]) for (const n of [1, 2, 4, 6, 8, 12]) {
  let ok = 0, cleared = 0, king = 0, eggs = 0;
  for (let i = 0; i < (smart?40:N); i++) { const s = play(n, smart, i*7+n); if (s.result.ok) ok++; cleared += s.result.cleared; if (s.waveResults.some(w=>w.event==='king')) king++; }
  console.log(smart?'smart':'random', 'players', n, 'win', ok, 'avgCleared', (cleared/(smart?40:N)).toFixed(2), 'kingWaves', king);
}
