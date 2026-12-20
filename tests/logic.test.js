'use strict'

const game = require('../logic')
const { create, step, phase, target, interact, use, craft, canCraft } = game

function check(ok, message) {
  if (!ok) throw new Error(message)
}
function near(actual, expected, label) {
  check(Math.abs(actual - expected) < 1e-6, label + '，实际为 ' + actual)
}
function find(s, kind) {
  return s.objects.find((o) => o.kind === kind)
}
function walk(s, x, y) {
  const dx = x - s.player.x
  const dy = y - s.player.y
  const d = Math.hypot(dx, dy)
  step(s, d / game.SPEED, { x: dx / d, y: dy / d })
}
function until(s, at) {
  step(s, at - s.elapsed)
  near(s.elapsed, at, '时间应到达 ' + at)
}

{
  const s = create(5)
  check(JSON.stringify(s) === JSON.stringify(create(5)), '相同种子应还原林地')
  check(JSON.stringify(s.objects) !== JSON.stringify(create(6).objects), '种子改变外围分布')
  const fire = target(s)
  check(fire.kind === 'fire' && game.verb(s, fire) === '添柴', '出生时就能给火堆添柴')
  const tree = find(s, 'pine')
  check(!target(s, tree.id) && !interact(s, tree.id), '远处目标无法直接采集')
  step(s, 1, { x: 1, y: 1 })
  near(Math.hypot(s.player.x, s.player.y - 35), game.SPEED, '斜向速度不额外增加')
  step(s, 27, { x: -1, y: -1 })
  near(s.player.x, -game.LIMIT_X, '地图左边界')
  near(s.player.y, -game.LIMIT_Y, '地图上边界')
  const restored = JSON.parse(JSON.stringify(s))
  for (const state of [s, restored]) step(state, 70, { x: 0.1, y: 0.3 })
  check(JSON.stringify(s) === JSON.stringify(restored), '存档恢复后，时间、狼群和兔子行为应一致')
}

{
  const s = create(55)
  const fire = find(s, 'fire')
  step(s, 2, { action: true })
  near(fire.fuel, 63, '长按一次仅添一份木材')
  check(s.items.wood === 2, '添柴消耗一份木材')
  step(s, 0.1)
  check(use(s, 'wood') && !use(s, 'wood'), '火力较满时不继续添柴')
  check(s.items.wood === 1, '添柴失败不扣木材')
  until(s, 65)
  check(phase(s).name === 'dusk' && phase(s).remaining === 15, '进入黄昏')
  check(use(s, 'wood'), '能在黄昏添柴')
  until(s, 80)
  check(phase(s).name === 'night' && find(s, 'wolf'), '入夜后出现狼群')
  until(s, 110)
  check(phase(s).day === 2 && !find(s, 'wolf'), '天亮时狼群退去')
  check(s.player.hp === 100 && s.player.warmth === 100, '火光能抵御饥狼和寒夜')
}

{
  const s = create(7)
  const tree = find(s, 'pine')
  walk(s, tree.x, tree.y)
  s.durability.axe = 1
  check(interact(s, tree.id) && !interact(s, tree.id), '挥斧有冷却')
  step(s, 1, { action: true, id: tree.id })
  check(tree.kind === 'stump' && s.items.wood === 7 && !s.items.axe, '树倒后留树桩，石斧耗尽耐久')
  check(craft(s, 'axe') && s.durability.axe === 8 && !craft(s, 'axe'), '重做工具并防止重复消耗')
  check(interact(s, tree.id) && s.items.wood === 7, '树桩可补充一份木材')
  check(!s.objects.includes(tree), '采集完的树桩消失')
  s.elapsed = tree.regrowAt
  step(s, 0.1)
  check(
    s.objects.some((o) => o.kind === 'pine' && o.x === tree.x && o.y === tree.y),
    '树桩拾走后也能长成原树种'
  )
}

{
  const s = create(2)
  const before = JSON.stringify(s.items)
  check(canCraft(s, 'fire') && !craft(s, 'fire') && !craft(s, 'meal'), '营地不能重叠，缺材料不能制作')
  check(JSON.stringify(s.items) === before, '失败不扣资源')
  walk(s, 550, -330)
  check(craft(s, 'fire') && target(s, s.player.target).kind === 'fire', '野外能生起新的营火')
  check(!s.items.wood && !s.items.stone && s.items.grass === 3, '制作扣除对应资源')
  s.player.hp = 55
  s.player.hunger = 70
  walk(s, -182, -58)
  const tent = find(s, 'tent')
  check(interact(s, tent.id) && s.player.hp === 85, '帐篷可以恢复生命')
  step(s, 1)
  check(!interact(s, tent.id), '每天只休息一次')
}

{
  const s = create(3)
  const rabbit = find(s, 'rabbit')
  s.player.x = rabbit.x
  s.player.y = rabbit.y
  check(!interact(s, rabbit.id), '狩猎需要石矛')
  check(craft(s, 'spear') && interact(s, rabbit.id), '带石矛可以狩猎')
  check(s.durability.spear === 11 && s.items.meat === 1, '狩猎消耗耐久并获得生肉')
  s.player.hunger = 30
  s.player.x = 500
  check(!use(s, 'meat') && s.items.meat === 1, '不能生吃')
  walk(s, 0, 35)
  check(use(s, 'meat') && !s.items.meat, '营火旁能烤肉吃')
  until(s, 80)
  const wolf = find(s, 'wolf')
  wolf.x = s.player.x + 52
  wolf.y = s.player.y
  step(s, 1.2, { id: wolf.id, action: true })
  check(!s.objects.includes(wolf) && s.items.meat === 2, '石矛可以击退近身的狼')
}

{
  const s = create(9)
  check(craft(s, 'torch') && craft(s, 'torch'), '制作两支火把')
  until(s, 77)
  check(use(s, 'torch') && !use(s, 'torch') && s.items.torch === 1, '火把不能重复点燃')
  until(s, 110)
  check(s.player.hp === 100 && s.player.warmth === 100, '火把能保护玩家过夜')
  until(s, 116)
  check(!s.player.torch, '火把到期熄灭')
  step(s, 65)
  check(s.status === 'dead' && s.cause === '饥饿难耐', '持续饥饿会死亡')
  const time = s.elapsed
  step(s, 1, { action: true })
  check(s.elapsed === time && !use(s, 'berry') && !craft(s, 'torch'), '结算后不能操作')
}

{
  const s = create(4)
  until(s, 80)
  const wolf = find(s, 'wolf')
  wolf.x = -91
  wolf.y = s.player.y
  check(target(s).kind === 'fire', '狼靠近时仍能点亮身边的营火')
  check(target(s, wolf.id) === wolf, '可点选野狼切换目标')
  check(interact(s) && find(s, 'fire').fuel === 30, '营火能重新点燃')
}

// 一次完整的生存路线。只用移动、采集、制作和进食，不改写存档。
{
  const s = create(42)
  for (const kind of ['deadTree', 'bush', 'mushroom']) {
    const o = find(s, kind)
    walk(s, o.x, o.y)
    check(interact(s, o.id), '路径上应能采集 ' + kind)
  }
  walk(s, 0, 35)
  check(craft(s, 'meal') && craft(s, 'meal'), '准备两碗炖汤')
  for (let i = 0; i < 3; i++) {
    until(s, i * game.CYCLE + 65)
    check(interact(s), '黄昏生火')
    step(s, 0.5)
    check(interact(s), '添足过夜的柴')
    if (i < 2) check(use(s, 'meal'), '食用炖汤')
    else for (let j = 0; j < 3; j++) check(use(s, 'berry'), '吃浆果')
    until(s, (i + 1) * game.CYCLE)
    if (i === 1) check(use(s, 'berry'), '第二晚后补充食物')
  }
  check(s.status === 'won' && phase(s).day === 4 && s.player.hp === 100, '守住三夜后胜利')
  s.status = 'playing'
  step(s, 5)
  check(s.status === 'playing' && phase(s).day === 4, '胜利后可继续探索')
}

console.log('雾林余火生存逻辑测试通过')
