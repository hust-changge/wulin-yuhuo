'use strict'
// 从出生背包开始，仅使用真实的走路、采集、穿戴、战斗与过夜操作。没有增加道具或跳过伤害。
const assert = require('node:assert/strict')
const L = require('../logic')
const s = L.create(841)
const dist = (o) => Math.hypot(o.x - s.player.x, o.y - s.player.y)
const find = (k) => s.objects.find((o) => o.kind === k)
function step(dt, input) {
  L.step(s, dt, input)
  if (s.status === 'dead') throw Error(s.cause + '，第 ' + L.phase(s).day + ' 天')
  s.events.length = 0
}
function go(o, reach = 3) {
  const p = s.player
  for (let i = 0; i < 450 && dist(o) > reach; i++) {
    const d = dist(o),
      t = Math.min(0.08, d / L.speed(s))
    step(t, { x: (o.x - p.x) / d, y: (o.y - p.y) / d })
  }
  assert.ok(dist(o) <= reach, '没有抵达 ' + o.kind)
}
function gather(o) {
  assert.ok(o)
  go(o, 75)
  if (s.player.cooldown > 0) step(s.player.cooldown + 0.04)
  assert.ok(L.interact(s, o.id), '采集' + o.kind)
  if (s.player.action === 'chop') {
    step(0.5)
    assert.ok(L.interact(s, o.id))
  }
}
function fight() {
  const season = L.phase(s).season
  const o = find(season.kind)
  assert.ok(o)
  go(L.zones[season.zone])
  let lastDodge = 0
  const p = s.player
  for (let i = 0; i < 500 && s.objects.includes(o); i++) {
    if (o.mode === 'warn' && o.turn !== lastDodge && o.timer < 0.31 && L.dodge(s, 0, 0)) lastDodge = o.turn
    const d = dist(o)
    const advance = d > L.reach(o, s) - 8 && !p.dash && o.mode !== 'warn'
    step(0.05, { action: true, id: o.id, x: advance ? (o.x - p.x) / d : 0, y: advance ? (o.y - p.y) / d : 0 })
  }
  assert.equal(s.slain[season.kind], 1, season.title)
  assert.equal(s.items[season.prize], 1)
  assert.equal(s.reward.kind, season.kind)
  assert.equal(s.reward.complete, season.kind === 'iceKing')
  assert.equal(s.hazards.length, 0)
  console.log(
    season.title +
      '被击败，生命 ' +
      Math.ceil(p.hp) +
      '，饱食 ' +
      Math.ceil(p.hunger) +
      '，当日用时 ' +
      Math.round(L.phase(s).time) +
      ' 秒'
  )
  if (s.equipped.charm !== season.prize) assert.ok(L.equip(s, season.prize))
  s.reward = null
}
function dawn() {
  go(L.zones.forest)
  // 营地木材不够时，砍一棵没有被采集过的松树。
  if (s.items.wood < 6) gather(find('pine'))
  go(L.zones.forest)
  if (!find('fire').fuel) assert.ok(L.use(s, 'wood'))
  while (s.player.hunger < 90 && s.items.meat) assert.ok(L.use(s, 'meat'))
  assert.ok(L.watch(s), L.watchPlan(s).why)
  if (s.status === 'won') s.status = 'playing'
  if (!find('fire').fuel) assert.ok(L.use(s, 'wood'))
  while (s.player.hunger < 85 && s.items.meat) assert.ok(L.use(s, 'meat'))
  while (s.player.hunger < 85 && s.items.berry) assert.ok(L.use(s, 'berry'))
}
gather(find('sticks'))
gather(find('rock'))
gather(find('grass'))
gather(find('pine'))
assert.ok(L.craft(s, 'spear'))
assert.ok(L.craft(s, 'poncho'))
fight()
dawn()
gather(find('rubyVein'))
gather(find('rubyVein'))
assert.ok(L.craft(s, 'blade'), L.canCraft(s, 'blade'))
fight()
dawn()
gather(find('grass'))
gather(find('reeds'))
assert.ok(L.craft(s, 'boots'))
assert.ok(L.repair(s, 'blade'))
fight()
dawn()
gather(find('rock'))
gather(find('iceVein'))
gather(find('iceVein'))
if (s.items.stone < 4) gather(find('rock'))
assert.ok(L.craft(s, 'frostAxe'), L.canCraft(s, 'frostAxe'))
fight()
assert.equal(Object.keys(s.slain).length, 4)
assert.equal('flake', s.equipped.charm)
assert.equal(L.stats(s).warm, 1)
console.log('从零开始的四季狩猎路线通过')
