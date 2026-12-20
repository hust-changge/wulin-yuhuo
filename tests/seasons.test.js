'use strict'

const assert = require('node:assert/strict')
const L = require('../logic')
const dist = (p, o) => Math.hypot(p.x - o.x, p.y - o.y)
const clone = (o) => JSON.parse(JSON.stringify(o))
const find = (s, k) => s.objects.find((o) => o.kind === k)
const active = (s) => s.objects.find((o) => o.boss)
function visit(s, x, y) {
  s.player.x = x
  s.player.y = y
  L.step(s, 0.04)
}

// 同一个种子必须有稳定的群落，不同的种子仍要保证能找到所有栖息地、动物和四类材料。
assert.equal(Object.keys(L.zones).length, 5)
assert.equal(Object.keys(L.wildlife).length, 14)
assert.equal(Object.keys(L.gear).length, 12)
for (let seed = 1; seed <= 36; seed++) {
  const s = L.create(seed)
  for (const id in L.zones) {
    const z = L.zones[id]
    assert.equal(L.zoneAt(z.x, z.y), id)
    if (id !== 'forest')
      assert.ok(
        s.objects.some((o) => o.kind === z.art && L.zoneAt(o.x, o.y) === id),
        id + '特产'
      )
    assert.ok(
      s.objects.some((o) => o.kind === z.tree && L.zoneAt(o.x, o.y) === id),
      id + '植被'
    )
  }
  for (const id in L.wildlife) {
    if (id !== 'wolf')
      assert.ok(
        s.objects.some((o) => o.kind === id && L.zoneAt(o.x, o.y) === L.wildlife[id].area),
        id
      )
  }
  assert.equal(new Set(s.objects.map((o) => o.id)).size, s.objects.length)
  for (const o of s.objects) assert.ok(Math.abs(o.x) <= L.LIMIT_X && Math.abs(o.y) <= L.LIMIT_Y)
  assert.equal(s.objects.filter((o) => o.boss).length, 1)
  assert.ok(JSON.stringify(s).length < 100000)
}
{
  const s = L.create(14)
  visit(s, 0, -1240)
  L.step(s, 5)
  assert.ok(s.player.warmth < 95)
  visit(s, -1820, 35)
  assert.ok(L.speed(s) < L.SPEED)
  s.items.reed = 5
  assert.ok(L.craft(s, 'boots') && L.speed(s) > L.SPEED)
  assert.ok(L.equip(s, 'boots') && L.speed(s) < L.SPEED)
  assert.ok(L.equip(s, 'boots') && L.speed(s) > L.SPEED)
  visit(s, 1820, 35)
  const old = s.player.hunger
  L.step(s, 3)
  assert.ok(old - s.player.hunger > 2.5)
  visit(s, 0, 1270)
  assert.equal(Object.keys(s.visited).length, 5)
}
{
  const s = L.create(16)
  for (const k of ['wood', 'stone', 'grass', 'flower', 'ice', 'hide', 'reed', 'ruby']) s.items[k] = 25
  for (const key in L.gear) {
    const g = L.gear[key]
    if (!g.cost) {
      assert.ok(!L.craft(s, key) && !L.equip(s, key))
      continue
    }
    assert.ok(L.craft(s, key), key)
    assert.equal(s.equipped[g.slot], key)
    const inv = clone(s.items)
    assert.ok(!L.craft(s, key))
    assert.deepEqual(inv, s.items)
    assert.ok(L.equip(s, key))
    assert.equal(s.equipped[g.slot], '')
    assert.ok(L.equip(s, key))
  }
  assert.equal(L.stats(s).attack, 48)
  const a = find(s, 'boar')
  visit(s, a.x - 62, a.y)
  assert.ok(L.interact(s, a.id))
  assert.equal(a.hp, L.wildlife.boar.hp - 48)
  assert.equal(s.durability.frostAxe, 35)
  assert.ok(L.equip(s, 'spear'))
  assert.equal(L.stats(s).attack, 22)
  assert.equal(s.durability.frostAxe, 35)
  assert.ok(L.repair(s, 'frostAxe') && !L.repair(s, 'frostAxe'))
  assert.equal(s.durability.frostAxe, 36)
  s.durability.spear = 1
  L.step(s, 0.6)
  assert.ok(L.interact(s, a.id))
  assert.equal(s.equipped.weapon, '')
  assert.equal(s.items.spear, 0)
  assert.equal(s.hunted.boar, 1)
  assert.equal(s.items.meat, 3)
  assert.ok(L.dodge(s, 1, 0) && !L.dodge(s, 0, 1))
  const x = s.player.x
  L.step(s, 0.2)
  assert.ok(Math.abs(s.player.x - x - 170) < 0.001)
}
{
  const s = L.create(21)
  const before = s.items.wood
  s.player.hunger = 2
  assert.ok(!L.watch(s))
  assert.equal(s.elapsed, 0)
  assert.equal(s.items.wood, before)
  s.player.hunger = 100
  assert.ok(L.watch(s))
  assert.equal(s.elapsed, 110)
  assert.equal(s.items.wood, 0)
  assert.equal(s.player.hp, 100)
  assert.equal(active(s).kind, L.seasons[1].kind)
  assert.equal(s.slain.stagKing, undefined)
  assert.equal(s.items.bud, 0)
}
function encounter(index) {
  const s = L.create(42)
  for (let i = 0; i < index; i++) {
    s.items.wood = 5
    s.player.hunger = 100
    assert.ok(L.watch(s))
    s.status = 'playing'
  }
  const boss = active(s)
  const spec = L.seasons[index]
  assert.equal(boss.kind, spec.kind)
  assert.equal(L.zoneAt(boss.x, boss.y), spec.zone)
  visit(s, boss.x - 110, boss.y)
  assert.equal(boss.mode, 'idle')
  assert.ok(!L.interact(s, boss.id))
  s.items.wood = 10
  assert.ok(L.craft(s, 'spear'))
  assert.ok(L.interact(s, boss.id))
  L.step(s, 0.69)
  assert.equal(boss.mode, 'warn')
  return s
}
for (let i = 0; i < 4; i++) {
  const s = encounter(i),
    boss = active(s)
  assert.equal(boss.hp, L.seasons[i].hp - 22)
  assert.equal(boss.plan.length, i === 1 ? 3 : 1)
  const other = L.restore(clone(s))
  s.events = []
  L.step(s, 2.2)
  L.step(other, 2.2)
  assert.deepEqual(clone(other), clone(s), '跨存档保持首领预警和伤害判定')
  assert.ok(s.player.hp < 100, '站在预警区应被命中')
  if (i === 2) {
    const poison = s.hazards.find((h) => h.type === 'poison')
    assert.ok(poison)
    assert.ok(dist(poison, s.player) < 1, '毒沼停留在预警位置')
    assert.ok(dist(boss, s.player) > 110, '蟾王落在玩家身边，不能与玩家重叠')
  }
  const dodged = encounter(i)
  assert.ok(L.dodge(dodged, 0, 0))
  L.step(dodged, 1.33)
  assert.equal(dodged.player.hp, 100, '离开危险区可避开 ' + boss.kind)
  if (i === 3) {
    assert.ok(dodged.hazards.some((h) => h.type === 'ring'))
    L.step(dodged, 1.1)
    assert.ok(dodged.player.hp < 100, '冰环会伤害停在外圈的角色')
  }
}
console.log('五地、14 种动物、装备、守夜换季及四种首领预警和闪避通过')

// 旧版存档最小样例，包含领地外的旧树、一个尚未再生的采集点和用过的武器。
{
  const old = {
    version: 1,
    elapsed: 128,
    rng: 45,
    nextId: 11,
    status: 'playing',
    player: {
      x: 0,
      y: 35,
      hp: 70,
      warmth: 99,
      hunger: 83,
      torch: 0,
      dir: 1,
      cooldown: 0,
      actionTime: 0,
      hit: 0,
    },
    objects: [
      { id: 1, kind: 'tent', x: -182, y: -58 },
      { id: 2, kind: 'fire', x: 106, y: 44, fuel: 13 },
      { id: 3, kind: 'pine', hp: 2, x: 1450, y: 35 },
      { id: 8, kind: 'rabbit', x: 178, y: -65, timer: 2 },
    ],
    regrowth: [{ kind: 'rock', x: -395, y: 23, at: 129 }],
    items: { wood: 9, stone: 2, grass: 3, berry: 1, mushroom: 0, axe: 1, spear: 1, torch: 1, meat: 0, meal: 0 },
    durability: { axe: 6, spear: 7 },
    events: [],
    lastRest: 1,
  }
  const s = L.restore(old)
  assert.equal(s.version, 2)
  assert.equal(s.equipped.weapon, 'spear')
  assert.equal(s.durability.spear, 7)
  assert.equal(s.items.wood, 9)
  assert.equal(s.objects.find((o) => o.id === 3).kind, 'cactus')
  assert.equal(active(s).kind, 'lavaKing')
  assert.equal(s.regrowth.length, 1)
  L.step(s, 2)
  assert.equal(s.regrowth.length, 0)
  assert.ok(s.objects.every((o) => Number.isFinite(o.x) && Number.isFinite(o.y)))
  assert.equal(s.objects.find((o) => o.id === 2).fuel.toFixed(1), '11.0')
  assert.equal(s.player.hp, 70)
  assert.equal(L.restore({ version: 2 }), null)
}
// 只点选首领或按下挑战键才会开战，长按普通采集经过时不会误伤。
{
  const s = L.create(42)
  L.craft(s, 'spear')
  const boss = active(s)
  visit(s, boss.x - 80, boss.y)
  L.step(s, 0.2, { action: true })
  assert.equal(boss.mode, 'idle')
  assert.ok(L.interact(s, boss.id))
  L.step(s, 2.3)
  assert.equal(boss.mode, 'rest')
  s.items.ice = 3
  s.items.stone = 4
  s.items.hide = 1
  assert.ok(L.craft(s, 'frostAxe'))
  visit(s, boss.x - 70, boss.y)
  const before = boss.hp
  assert.ok(L.interact(s, boss.id))
  assert.equal(before - boss.hp, 78)
}
// 季节完整轮转，错过的首领下一年重新出现。
{
  const s = L.create(7342)
  for (let day = 1; day <= 4; day++) {
    s.items.wood = 7
    s.player.hunger = 100
    assert.ok(L.watch(s))
    assert.equal(L.phase(s).day, day + 1)
    assert.equal(s.objects.filter((o) => o.boss).length, 1)
    assert.equal(s.hazards.length, 0)
    if (day === 3) {
      assert.equal(s.status, 'won')
      s.status = 'playing'
    }
  }
  assert.equal(active(s).kind, 'stagKing')
  assert.equal(L.phase(s).year, 2)
  assert.equal(s.items.bud, 0)
  assert.deepEqual(s.slain, {})
  for (const [region, key] of [
    ['meadow', 'flower'],
    ['dunes', 'ruby'],
    ['frost', 'ice'],
    ['marsh', 'reed'],
    ['forest', 'wood'],
  ]) {
    const o = L.source(s, key, region)
    assert.equal(L.zoneAt(o.x, o.y), region)
    assert.equal(L.materialOf(s, o), key)
  }
  assert.equal(L.source(s, 'ice', 'meadow'), null)
}
console.log('旧存档升级、首领战斗边界、第二年轮转、分区寻材通过')
