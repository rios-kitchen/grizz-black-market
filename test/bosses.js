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
const place = (p, x, y) => { p.x = x; p.y = y; };
const order = (s, p, id, t, move) => G.submitOrder(s, p.id, { move: move || [p.x, p.y], action: { id, target: t } });
const eggCount = s => Object.values(s.eggs).reduce((a, b) => a + b, 0);
// 1 炸弹鲑
{ const s = setup(3); const e = { id: 99, type: 'steelhead', x: 7, y: 4, hp: 0, raised: true, fuse: 2, bombDmg: 0, timer: 2 }; s.enemies.push(e);
  place(s.players[0], 9, 4); place(s.players[1], 9, 5); place(s.players[2], 9, 3);
  s.players.forEach(p => order(s, p, 'a1', [7, 4])); G.resolveRound(s);
  assert(e.dead, 'steelhead should die'); assert.equal(eggCount(s), 3); console.log('炸弹鲑 ok'); }
// 2 铁锅 正面挡 / 背后打
{ const s = setup(1, 'splatana'); const e = { id: 99, type: 'scrapper', x: 8, y: 2, hp: 6, maxHp: 6, facing: [1, 0] }; s.enemies.push(e);
  place(s.players[0], 9, 2); order(s, s.players[0], 'a1', [8, 2]); s.players[0].x=9; 
  const rep = []; G.resolveRound(s); assert.equal(e.hp, 6, 'front blocked'); 
  const s2 = setup(1, 'splatana'); const e2 = { id: 99, type: 'scrapper', x: 8, y: 2, hp: 2, maxHp: 6, facing: [1, 0] }; s2.enemies.push(e2);
  place(s2.players[0], 7, 3); order(s2, s2.players[0], 'a1', [8, 2]); G.resolveRound(s2); assert(e2.dead, 'back hit kills'); console.log('铁锅 ok'); }
// 3 大蛇尾巴
{ const s = setup(1, 'charger'); const e = { id: 99, type: 'eel', x: 5, y: 4, hp: 4, maxHp: 4, segs: [[5,4],[4,4],[3,4],[3,5],[3,6]], target: 'p0' }; s.enemies.push(e);
  place(s.players[0], 3, 1); order(s, s.players[0], 'a1', [3, 2]); G.resolveRound(s);
  // 狙击线 3,2→3,3→3,4(身体) 会被身体挡住？
  console.log('大蛇 hp after line through body:', e.hp, e.dead);
  const s2 = setup(2, 'blaster'); const e2 = { id: 99, type: 'eel', x: 5, y: 4, hp: 4, maxHp: 4, segs: [[5,4],[4,4],[3,4],[3,5],[3,6]], target: 'p0' }; s2.enemies.push(e2);
  place(s2.players[0], 5, 7); place(s2.players[1], 5, 8); s2.players.forEach(p => { p.weapon={cls:'slosher',bear:false}; order(s2, p, 'a1', [3, 6]); });
  G.resolveRound(s2); assert(e2.dead, 'eel tail kill'); assert.equal(eggCount(s2), 3); console.log('大蛇 ok'); }
// 4 飞鱼
{ const s = setup(2); const e = { id: 99, type: 'flyfish', x: 4, y: 4, pods: 2 }; s.enemies.push(e);
  place(s.players[0], 6, 4); place(s.players[1], 6, 5); s.players.forEach(p => order(s, p, 'bomb', [4, 4])); G.resolveRound(s);
  assert(e.dead, 'flyfish dead'); console.log('飞鱼 ok'); }
// 5 潜鲨：标记上扔炸弹
{ const s = setup(1); const e = { id: 99, type: 'maws', x: 0, y: 0, hp: 3, maxHp: 3, hidden: true, marker: [10, 3] }; s.enemies.push(e);
  place(s.players[0], 10, 3); order(s, s.players[0], 'bomb', [10, 3], [11, 1]); G.resolveRound(s);
  assert(e.dead, 'maws dead'); console.log('潜鲨 ok'); }
// 6 伞挡攻击
{ const s = setup(2, 'brella'); s.enemies.push({ id: 98, type: 'small', x: 8, y: 2, hp: 1, maxHp: 1 });
  place(s.players[0], 9, 2); place(s.players[1], 10, 2); order(s, s.players[1], 'shield', null); G.submitOrder(s,'p0',{move:[9,2],action:{id:'none'}}); G.resolveRound(s);
  assert(!s.players[0].downed, 'shield protects'); console.log('伞 ok'); }
// 7 投蛋
{ const s = setup(1); s.players[0].carrying = true; place(s.players[0], 10, 4); order(s, s.players[0], 'throw', [12, 4]); G.resolveRound(s);
  assert.equal(s.delivered, 1); console.log('投蛋 ok'); }
// 8 熊先生武器倒地扣蛋
{ const s = setup(1); s.players[0].weapon = { cls: 'blaster', bear: true }; s.delivered = 2; s.enemies.push({ id: 98, type: 'small', x: 9, y: 2, hp: 1, maxHp: 1 });
  place(s.players[0], 10, 2); G.submitOrder(s,'p0',{move:[10,2],action:{id:'none'}}); G.resolveRound(s); assert.equal(s.delivered, 1); console.log('熊武器扣蛋 ok'); }
console.log('all ok');
