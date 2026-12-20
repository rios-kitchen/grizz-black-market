const G = require('../js/game.js');
const assert = require('assert');
function setup(n, cls) {
  const s = G.createGame({ seed: 1 });
  for (let i = 0; i < n; i++) G.addPlayer(s, 'p' + i, 'P' + i);
  G.startNight(s);
  s.enemies = []; s.bossQueue = []; s.eggs = {}; s.round = 1;
  s.players.forEach(p => { p.weapon = { cls: cls || 'shooter', bear: false }; });
  return s;
}
const place = (p, xy) => { p.x = xy[0]; p.y = xy[1]; };
const order = (s, p, id, t, move) => G.submitOrder(s, p.id, { move: move || [p.x, p.y], action: { id, target: t } });
const eggCount = s => Object.values(s.eggs).reduce((a, b) => a + b, 0);
// 六边形基础
assert.equal(G.neighbors(5, 4).length, 6);
G.neighbors(5, 4).forEach(n => assert.equal(G.hexDist(5, 4, n[0], n[1]), 1));
G.neighbors(6, 3).forEach(n => assert.equal(G.hexDist(6, 3, n[0], n[1]), 1));
assert.equal(G.hexDist(0, 0, 3, 0), 3);
console.log('六边形距离 ok');
// 1 炸弹鲑：三人同回合打炸弹
{ const s = setup(3); const B = [7, 4]; const e = { id: 99, type: 'steelhead', x: B[0], y: B[1], hp: 0, raised: true, fuse: 2, bombDmg: 0, timer: 2 }; s.enemies.push(e);
  place(s.players[0], G.step(7, 4, 0, 2)); place(s.players[1], G.step(7, 4, 5, 2)); place(s.players[2], G.step(7, 4, 1, 2));
  s.players.forEach(p => order(s, p, 'a1', B)); G.resolveRound(s);
  assert(e.dead, 'steelhead should die'); assert.equal(eggCount(s), 3); console.log('炸弹鲑 ok'); }
// 2 铁锅：正面挡、背后打
{ const s = setup(1, 'splatana'); const e = { id: 99, type: 'scrapper', x: 8, y: 2, hp: 6, maxHp: 6, facing: 0 }; s.enemies.push(e);
  place(s.players[0], G.step(8, 2, 0)); order(s, s.players[0], 'a1', [8, 2]); G.resolveRound(s); assert.equal(e.hp, 6, 'front blocked');
  const s2 = setup(1, 'splatana'); const e2 = { id: 99, type: 'scrapper', x: 8, y: 2, hp: 2, maxHp: 6, facing: 0 }; s2.enemies.push(e2);
  place(s2.players[0], G.step(8, 2, 3)); order(s2, s2.players[0], 'a1', [8, 2]); G.resolveRound(s2); assert(e2.dead, 'back hit kills'); console.log('铁锅 ok'); }
// 3 大蛇：只有尾巴能打
{ const s2 = setup(2, 'slosher'); const segs = [[5, 4]]; for (let i = 1; i < 5; i++) segs.push(G.step(5, 4, 3, i)); const tail = segs[4];
  const e2 = { id: 99, type: 'eel', x: 5, y: 4, hp: 4, maxHp: 4, segs, target: 'p0' }; s2.enemies.push(e2);
  place(s2.players[0], G.step(tail[0], tail[1], 5, 2)); place(s2.players[1], G.step(tail[0], tail[1], 1, 2));
  s2.players.forEach(p => order(s2, p, 'a1', tail)); G.resolveRound(s2); assert(e2.dead, 'eel tail kill'); assert.equal(eggCount(s2), 3); console.log('大蛇 ok'); }
// 4 飞鱼：两颗炸弹
{ const s = setup(2); const e = { id: 99, type: 'flyfish', x: 4, y: 4, pods: 2 }; s.enemies.push(e);
  place(s.players[0], G.step(4, 4, 0, 2)); place(s.players[1], G.step(4, 4, 5, 2)); s.players.forEach(p => order(s, p, 'bomb', [4, 4])); G.resolveRound(s);
  assert(e.dead, 'flyfish dead'); console.log('飞鱼 ok'); }
// 5 潜鲨：标记上扔炸弹
{ const s = setup(1); const e = { id: 99, type: 'maws', x: 0, y: 0, hp: 3, maxHp: 3, hidden: true, marker: [10, 3] }; s.enemies.push(e);
  place(s.players[0], [10, 3]); order(s, s.players[0], 'bomb', [10, 3], G.step(10, 3, 1, 2)); G.resolveRound(s);
  assert(e.dead, 'maws dead'); console.log('潜鲨 ok'); }
// 6 伞挡攻击
{ const s = setup(2, 'brella'); const p0 = [9, 2]; place(s.players[0], p0); place(s.players[1], G.step(9, 2, 0));
  const fish = G.step(9, 2, 3); s.enemies.push({ id: 98, type: 'small', x: fish[0], y: fish[1], hp: 1, maxHp: 1 });
  order(s, s.players[1], 'shield', null); G.submitOrder(s, 'p0', { move: p0, action: { id: 'none' } }); G.resolveRound(s);
  assert(!s.players[0].downed, 'shield protects'); console.log('伞 ok'); }
// 7 投蛋
{ const s = setup(1); s.players[0].carrying = true; place(s.players[0], [10, 4]); order(s, s.players[0], 'throw', [12, 4]); G.resolveRound(s);
  assert.equal(s.delivered, 1); console.log('投蛋 ok'); }
// 8 特供武器倒地扣蛋
{ const s = setup(1); s.players[0].weapon = { cls: 'blaster', bear: true }; s.players[0].hp = 1; s.delivered = 2; place(s.players[0], [10, 2]);
  const f = G.step(10, 2, 3); s.enemies.push({ id: 98, type: 'small', x: f[0], y: f[1], hp: 1, maxHp: 1 });
  G.submitOrder(s, 'p0', { move: [10, 2], action: { id: 'none' } }); G.resolveRound(s); assert.equal(s.delivered, 1); console.log('特供武器扣蛋 ok'); }
// 9 直线攻击沿六边形方向
{ const s = setup(1, 'charger'); place(s.players[0], [10, 4]); const t = G.step(10, 4, 2, 3); s.enemies.push({ id: 97, type: 'medium', x: t[0], y: t[1], hp: 2, maxHp: 2 });
  order(s, s.players[0], 'a1', t); G.resolveRound(s); assert(!s.enemies.find(e => e.id === 97), 'line kill'); console.log('直线 ok'); }
// 9b 2 点血：第一下只受伤，回蛋篮旁边补满
{ const s = setup(1); place(s.players[0], [10, 2]); const f = G.step(10, 2, 3); s.enemies.push({ id: 96, type: 'small', x: f[0], y: f[1], hp: 1, maxHp: 1 });
  G.submitOrder(s, 'p0', { move: [10, 2], action: { id: 'none' } }); G.resolveRound(s);
  assert(!s.players[0].downed && s.players[0].hp === 1, 'first hit only hurts');
  s.enemies = []; place(s.players[0], [11, 4]); G.submitOrder(s, 'p0', { move: [11, 4], action: { id: 'none' } }); G.resolveRound(s);
  assert.equal(s.players[0].hp, 2, 'heal at basket'); console.log('血量 ok'); }
// 10 难度随人数变化
for (const n of [1, 2, 4, 8, 12]) { const sc = G.scaling(n, 1); console.log(`  ${n}人：配额${sc.quota} 头目${sc.bosses} 同时最多${sc.bossCap} 小鲑鱼/回合${sc.small}`); }
console.log('all ok');
