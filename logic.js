'use strict'

// 所有会影响下一帧的数据（包括随机数状态）都随存档保存。
const CYCLE = 110
const LIGHT_RADIUS = 175
const SPEED = 215
const LIMIT_X = 2600
const LIMIT_Y = 1800
const FIRE_MAX = 100
const TREE = ['pine', 'fir', 'birch', 'snowPine', 'oak', 'willow']
const wxModule = typeof module !== 'undefined' && module.exports
const E = wxModule ? require('./expedition') : EmberExpedition
const kit = (wxModule ? require('./equipment') : makeEquipment)(E, emit, tip)
const guardians = (wxModule ? require('./guardians') : makeGuardians)(E, {
  emit,
  move,
  distance,
  hurt,
  kit,
  limitX: LIMIT_X,
  limitY: LIMIT_Y,
})
const eco = (wxModule ? require('./ecology') : makeEcology)(E, {
  spawn,
  move,
  rand,
  distance,
  emit,
  hurt,
  limitX: LIMIT_X,
  limitY: LIMIT_Y,
})

const names = {
  wood: '木材',
  stone: '石头',
  grass: '干草',
  berry: '浆果',
  mushroom: '蘑菇',
  axe: '石斧',
  spear: '石矛',
  torch: '火把',
  meat: '生肉',
  meal: '炖汤',
  fire: '营火',
}
Object.assign(names, E.materials)
for (const key in E.gear) names[key] = E.gear[key].name
const recipes = [
  { key: 'fire', name: names.fire, cost: { wood: 3, stone: 2, grass: 1 }, desc: '就地生火，取暖并驱赶狼群' },
  { key: 'torch', name: names.torch, cost: { wood: 1, grass: 2 }, desc: '在背包点燃，随身照明驱狼 38 秒' },
  {
    key: 'spear',
    name: names.spear,
    cost: { wood: 2, stone: 1, grass: 1 },
    desc: '自动装备，可狩猎和抵御狼群',
  },
  { key: 'axe', name: names.axe, cost: { wood: 1, stone: 2 }, desc: '自动装备，可砍倒 8 棵树' },
  { key: 'meal', name: names.meal, cost: { berry: 1, mushroom: 1 }, desc: '在火边烹饪，饱食 +48、生命 +20' },
]

const initial = [
  ['tent', -182, -58],
  ['fire', 106, 44],
  ['sticks', -108, 70],
  ['bush', 310, -80],
  ['mushroom', -278, 123],
  ['grass', 265, 159],
  ['rock', -394, -17],
  ['rabbit', 202, -110],
  ['rabbit', -327, 211],
  ['bush', -430, 154],
  ['stump', 386, 40],
  ['rock', 536, 150],
  ['sticks', 351, 211],
  ['grass', -346, -126],
  ['grass', -162, 259],
  ['mushroom', -54, -156],
  ['rock', 165, -227],
  ['birch', -365, -102],
  ['pine', -499, -58],
  ['fir', -579, 52],
  ['pine', -651, 130],
  ['fir', -258, -210],
  ['pine', -155, -250],
  ['deadTree', 32, -202],
  ['pine', 245, -236],
  ['fir', 370, -178],
  ['pine', 485, -108],
  ['birch', 568, 37],
  ['fir', 666, 90],
  ['pine', -616, 355],
  ['fir', -465, 466],
  ['pine', -345, 510],
  ['fir', 369, 514],
  ['pine', 567, 428],
  ['fir', 654, 314],
  ['grass', -63, -318],
  ['bush', 54, 329],
  ['bush', -558, -228],
  ['fir', -613, -178],
  ['pine', 623, -153],
  ['grass', -206, 425],
  ['rock', 235, 437],
  ['birch', -23, 590],
]

const supplies = {
  ...E.nodes,
  // 产物、数量、重新出现需要的秒数、操作名
  sticks: ['wood', 2, 90, '拾取'],
  deadTree: ['wood', 3, 160, '折枝'],
  stump: ['wood', 1, 185, '拾柴'],
  rock: ['stone', 3, 210, '采石'],
  bush: ['berry', 3, 125, '采摘'],
  grass: ['grass', 3, 98, '割草'],
  mushroom: ['mushroom', 2, 125, '采摘'],
}

// 地图和装备页只指向仍然存在的资源。工具耗尽后也能捡枯枝补足木材。
function materialOf(s, o) {
  if (supplies[o.kind]) return supplies[o.kind][0]
  if (s.items.axe && TREE.includes(o.kind)) return 'wood'
  return ''
}
function source(s, item, region) {
  let found = null,
    best = Infinity
  for (const o of s.objects) {
    if (item === 'hide') {
      // 追踪猎物时只带路，是否出手让玩家决定。
      if (!['rabbit', 'fox', 'hedgehog', 'deer', 'boar', 'ram'].includes(o.kind)) continue
    } else if (materialOf(s, o) !== item) continue
    if (region && E.zoneAt(o.x, o.y) !== region) continue
    const d = distance(s.player, o)
    if (d < best) {
      best = d
      found = o
    }
  }
  return found
}

function rand(s) {
  s.rng = (Math.imul(1664525, s.rng) + 1013904223) >>> 0
  return s.rng / 4294967296
}
function distance(a, b) {
  const x = a.x - b.x
  const y = a.y - b.y
  return Math.sqrt(x * x + y * y)
}
function clamp(n, max) {
  return Math.max(-max, Math.min(max, n))
}

function spawn(s, kind, x, y) {
  const o = { id: s.nextId++, kind, x, y, dir: 1 }
  if (TREE.indexOf(kind) >= 0) o.hp = 2
  if (kind === 'fire') o.fuel = 35
  eco.initAnimal(s, o)
  s.objects.push(o)
  return o
}

function create(seed) {
  const s = {
    version: 1,
    rng: seed == null ? 4729 : seed >>> 0,
    nextId: 1,
    elapsed: 0,
    status: 'playing',
    cause: '',
    events: [],
    objects: [],
    regrowth: [],
    player: {
      x: 0,
      y: 35,
      hp: 100,
      hunger: 100,
      warmth: 100,
      torch: 0,
      cooldown: 0,
      dir: 1,
      moving: false,
      action: '',
      actionTime: 0,
      target: 0,
      hit: 0,
    },
    items: { wood: 3, stone: 2, grass: 4, berry: 3, mushroom: 0, axe: 1, spear: 0, torch: 0, meat: 0, meal: 0 },
    durability: { axe: 8, spear: 0 },
    lastRest: 0,
    heldId: 0,
  }
  for (const entry of initial) spawn(s, entry[0], entry[1], entry[2])
  return expand(s, false)
}

function expand(s, old) {
  s.version = 2
  s.hazards = []
  s.slain = {}
  s.reward = null
  s.seen = {}
  s.hunted = {}
  s.visited = {}
  s.region = E.zoneAt(s.player.x, s.player.y)
  s.visited[s.region] = true
  Object.assign(s.player, { dash: 0, dashCD: 0, guard: 0, dashX: 0, dashY: 0 })
  kit.init(s)
  if (old) {
    for (const o of s.objects) {
      if (E.wildlife[o.kind]) {
        const prev = { ...o }
        eco.initAnimal(s, o)
        Object.assign(o, prev)
      } else if (TREE.includes(o.kind) && E.zoneAt(o.x, o.y) !== 'forest') {
        const id = E.zoneAt(o.x, o.y)
        o.kind = E.zones[id].tree
        if (id === 'dunes') delete o.hp
      }
    }
  }
  eco.populate(s, old)
  guardians.place(s, phase(s).season)
  for (const o of s.objects) if (E.wildlife[o.kind] && distance(s.player, o) < 360) s.seen[o.kind] = true
  return s
}

// 直接升级旧版的世界，保留背包、火堆、已采集资源的重生队列和当时的进度。
function restore(s) {
  if (
    !s ||
    ![1, 2].includes(s.version) ||
    !s.player ||
    !s.items ||
    !s.durability ||
    !Array.isArray(s.objects) ||
    !Array.isArray(s.regrowth) ||
    !['playing', 'won', 'dead'].includes(s.status) ||
    ![s.elapsed, s.player.x, s.player.y, s.rng, s.nextId].every(Number.isFinite)
  )
    return null
  if (
    s.version === 2 &&
    (!s.equipped || !s.seen || !s.slain || !s.hunted || !s.visited || !Array.isArray(s.hazards))
  )
    return null
  s.events = []
  s.heldId = 0
  s.player.moving = false
  return s.version === 1 ? expand(s, true) : s
}

function phase(s) {
  const days = Math.floor(s.elapsed / CYCLE)
  const time = s.elapsed - days * CYCLE
  const name = time < 65 ? 'day' : time < 80 ? 'dusk' : 'night'
  const end = name === 'day' ? 65 : name === 'dusk' ? 80 : CYCLE
  return {
    day: days + 1,
    time,
    progress: time / CYCLE,
    name,
    remaining: end - time,
    year: Math.floor(days / 4) + 1,
    season: E.seasons[days % 4],
    index: days % 4,
  }
}

function emit(s, type, text, o, damage = 0) {
  const at = o || s.player
  s.events.push({ type, text, x: at.x, y: at.y, id: at.id || 0, kind: at.kind || 'player', damage })
}
function tip(s, text) {
  emit(s, 'tip', text)
  return false
}

function reach(o, s) {
  if (o.boss) return s && s.equipped.weapon === 'spear' ? 173 : 147
  if (o.kind === 'fire' || o.kind === 'tent') return 125
  if (E.wildlife[o.kind]) return s && s.equipped.weapon === 'spear' ? 136 : 110
  return 95
}
function target(s, id) {
  let best = null,
    score = Infinity,
    hearth = null
  for (const o of s.objects) {
    if (id && o.id !== id) continue
    if (Math.abs(o.x - s.player.x) > 185 || Math.abs(o.y - s.player.y) > 185) continue
    const d = distance(o, s.player)
    if (d > reach(o, s)) continue
    if (id) return o
    if (o.kind === 'fire' && s.items.wood && o.fuel <= FIRE_MAX - 30) hearth = o
    const animal = E.wildlife[o.kind]
    const bias = o.boss
      ? o.mode === 'idle'
        ? 25
        : -400
      : o.kind === 'wolf' || o.aggro > 0 || (animal && animal.behavior === 'hunter')
        ? -160
        : animal && !s.equipped.weapon
          ? 150
          : 0
    if (d + bias < score) {
      best = o
      score = d + bias
    }
  }
  if (best && best.kind === 'wolf' && hearth) return hearth
  return best
}

function verb(s, o) {
  if (!o) return '采集'
  if (o.boss) return o.mode === 'idle' ? '挑战' : '攻击'
  if (o.kind === 'fire') return o.fuel > 0 ? '添柴' : '生火'
  if (o.kind === 'tent') return '休息'
  if (E.wildlife[o.kind])
    return o.kind === 'wolf' || o.aggro > 0 || E.wildlife[o.kind].behavior === 'hunter' ? '攻击' : '狩猎'
  return supplies[o.kind] ? supplies[o.kind][3] : '砍伐'
}

function animate(s, action, o, cooldown) {
  const p = s.player
  p.action = action
  p.actionTime = 0.3
  p.target = o ? o.id : 0
  if (o && Math.abs(p.x - o.x) > 1) p.dir = o.x > p.x ? 1 : -1
  if (cooldown) p.cooldown = cooldown
}

// 保留重生位置。树桩未被拾走时，长回原来的树种。
function collect(s, o, item, count, delay) {
  s.items[item] += count
  emit(s, 'gather', names[item] + ' +' + count, o)
  if (delay) {
    s.regrowth.push({
      kind: o.tree || o.kind,
      x: o.homeX == null ? o.x : o.homeX,
      y: o.homeY == null ? o.y : o.homeY,
      at: o.regrowAt || s.elapsed + delay * (phase(s).index === 0 ? 0.86 : 1),
    })
  }
  s.objects.splice(s.objects.indexOf(o), 1)
}

function wear(s, key) {
  if (--s.durability[key] === 0) {
    s.items[key] = 0
    emit(s, 'tip', names[key] + '已损坏')
  }
}
function refuel(s, o) {
  if (!o) return tip(s, '靠近营火再添柴')
  if (!s.items.wood) return tip(s, '需要 1 份木材')
  if (o.fuel > FIRE_MAX - 30) return tip(s, '火还很旺，稍后再添柴')
  s.items.wood--
  o.fuel += 30
  animate(s, 'fire', o, 0.35)
  emit(s, 'fire', '火力 +30 秒', o)
  return true
}

function interact(s, id) {
  if (s.status !== 'playing' || s.player.cooldown > 0) return false
  const o = target(s, id)
  if (!o) return tip(s, '再靠近一点')
  const p = s.player
  const k = o.kind
  if (k === 'fire') return refuel(s, o)
  if (k === 'tent') {
    const day = phase(s).day
    if (s.lastRest === day) return tip(s, '今天已休息过了')
    if (p.hp >= 100 && p.warmth >= 100) return tip(s, '现在精神很好')
    if (p.hunger < 15) return tip(s, '先吃点东西再休息')
    s.lastRest = day
    p.hunger -= 12
    p.hp = Math.min(100, p.hp + 30)
    p.warmth = 100
    animate(s, 'rest', o, 0.5)
    emit(s, 'eat', '休息恢复了体力', o)
  } else if (o.boss || E.wildlife[k]) {
    const weapon = s.equipped.weapon
    if (!weapon && o.boss && o.mode === 'idle') return tip(s, '先在装备页制作并穿戴武器')
    if (!weapon && !o.boss && !['night', 'hunter'].includes(E.wildlife[k].behavior) && !o.aggro)
      return tip(s, '穿戴石矛或其他武器才能狩猎')
    const stats = kit.stats(s)
    animate(s, 'attack', o, stats.recovery)
    p.swing = weapon
    if (weapon) kit.wear(s, weapon)
    if (s.equipped.charm === 'amethyst') p.hp = Math.min(100, p.hp + 3)
    if (o.boss) {
      const bonus = weapon && o.mode === 'rest' ? E.gear[weapon].bonus || 0 : 0
      guardians.strike(s, o, stats.attack + bonus)
    } else eco.hit(s, o, stats.attack)
  } else if (TREE.indexOf(k) !== -1) {
    if (!s.items.axe) return tip(s, '制作石斧才能砍树')
    animate(s, 'chop', o, 0.44)
    if (--o.hp > 0) emit(s, 'hit', '再砍一下', o)
    else {
      wear(s, 'axe')
      s.items.wood += 4
      emit(s, 'gather', '木材 +4', o)
      o.tree = k
      o.kind = 'stump'
      o.regrowAt = s.elapsed + 190
      delete o.hp
    }
  } else if (supplies[k]) {
    const drop = supplies[k]
    animate(s, 'gather', o, 0.28)
    collect(s, o, drop[0], drop[1] + (k === 'bush' && phase(s).index === 2 ? 1 : 0), drop[2])
  } else return false
  return true
}

function atFire(s) {
  return s.objects.some((o) => o.kind === 'fire' && o.fuel > 0 && distance(o, s.player) <= LIGHT_RADIUS)
}

function use(s, key) {
  if (s.status !== 'playing') return false
  const p = s.player
  if (!s.items[key]) return tip(s, '背包里没有' + (names[key] || '这件物品'))
  if (key === 'wood') {
    const fire = s.objects.find((o) => o.kind === 'fire' && distance(o, p) <= reach(o))
    return refuel(s, fire)
  }
  if (key === 'torch') {
    if (p.torch > 0) return tip(s, '手里的火把还亮着')
    p.torch = 38
    s.items.torch--
    animate(s, 'fire')
    emit(s, 'fire', '点燃了火把')
    return true
  }
  if (E.gear[key]) return kit.equip(s, key)
  if (key === 'flower' && p.hp >= 100) return tip(s, '生命已满')
  if (key === 'axe') return tip(s, names[key] + '已装备，耐久 ' + s.durability[key])
  const food = { flower: [0, 15], berry: [15, 0], mushroom: [12, 0], meat: [32, 12], meal: [48, 20] }[key]
  if (!food) return tip(s, names[key] + '可用于制作')
  if (key === 'meat' && !atFire(s)) return tip(s, '靠近燃烧的营火烤肉')
  if (p.hunger >= 99.5 && (!food[1] || p.hp >= 100)) return tip(s, '已经吃饱了')
  s.items[key]--
  const added = Math.min(100 - p.hunger, food[0])
  const healed = Math.min(100 - p.hp, food[1])
  p.hunger += added
  p.hp += healed
  animate(s, 'eat')
  const gains = []
  if (added >= 0.5) gains.push('饱食 +' + Math.round(added))
  if (healed) gains.push('生命 +' + Math.ceil(healed))
  emit(s, 'eat', gains.join('  '))
  return true
}

function fireSpot(s) {
  const p = s.player
  // 尽量在面前的空地摆放，避免遮住树木、帐篷和将要长回的资源。
  for (const [dx, dy] of [
    [88, 0],
    [64, 64],
    [64, -64],
    [0, 88],
    [0, -88],
    [-64, 64],
    [-64, -64],
    [-88, 0],
  ]) {
    const spot = { x: p.x + p.dir * dx, y: p.y + dy }
    if (Math.abs(spot.x) > LIMIT_X || Math.abs(spot.y) > LIMIT_Y) continue
    if (
      s.objects.some(
        (o) => !E.wildlife[o.kind] && !o.boss && distance(o, spot) < (o.kind === 'fire' ? 180 : 78)
      )
    )
      continue
    if (!s.regrowth.some((o) => distance(o, spot) < 78)) return spot
  }
  return null
}

function canCraft(s, key) {
  if (E.gear[key]) return kit.canMake(s, key)
  const r = recipes.find((row) => row.key === key)
  if (!r) return '未知配方'
  if (key === 'axe' && s.items[key]) return '已装备' + r.name
  if (key === 'meal' && !atFire(s)) return '靠近燃烧的营火'
  if (key === 'fire' && s.objects.some((o) => o.kind === 'fire' && distance(o, s.player) < 180))
    return '离已有营火太近'
  if (key === 'fire' && !fireSpot(s)) return '找块空地再生火'
  for (const k in r.cost) {
    const short = r.cost[k] - s.items[k]
    if (short > 0) return '还缺 ' + short + ' 份' + names[k]
  }
  return ''
}

function craft(s, key) {
  if (E.gear[key]) return kit.make(s, key)
  if (s.status !== 'playing') return false
  const reason = canCraft(s, key)
  if (reason) return tip(s, reason)
  const r = recipes.find((row) => row.key === key)
  for (const k in r.cost) s.items[k] -= r.cost[k]
  if (key === 'fire') {
    const spot = fireSpot(s)
    const o = spawn(s, 'fire', spot.x, spot.y)
    o.fuel = 75
    animate(s, 'fire', o)
    emit(s, 'fire', '生起了营火', o)
  } else {
    s.items[key]++
    if (key === 'axe') s.durability.axe = 8
    animate(s, 'craft')
    emit(s, 'craft', r.name + ' +1')
  }
  return true
}

function onPhase(s, now) {
  if (now.name === 'dusk') {
    emit(s, 'phase', '天色渐暗，准备好木材和火把')
  } else if (now.name === 'night') {
    emit(s, 'phase', '入夜了，火光能驱赶狼群')
    const n = Math.min(5, now.day + 1)
    const angle = rand(s) * Math.PI * 2
    for (let i = 0; i < n; i++) {
      const a = angle + (Math.PI * 2 * i) / n
      let dx = Math.cos(a) * 530
      let dy = Math.sin(a) * 530
      if (Math.abs(s.player.x + dx) > LIMIT_X) dx = -dx
      if (Math.abs(s.player.y + dy) > LIMIT_Y) dy = -dy
      spawn(s, 'wolf', s.player.x + dx, s.player.y + dy)
    }
  } else {
    s.objects = s.objects.filter((o) => o.kind !== 'wolf')
    guardians.place(s, now.season)
    if (now.day === 4) {
      s.status = 'won'
      emit(s, 'win', '你守住了三个夜晚')
    } else
      emit(s, 'phase', now.season.name + '季来到，' + now.season.title + '现身' + E.zones[now.season.zone].name)
  }
}

function move(o, dx, dy, dt) {
  if (dx !== 0) o.dir = dx > 0 ? 1 : -1
  o.moving = !!(dx || dy)
  o.x = clamp(o.x + dx * dt, LIMIT_X)
  o.y = clamp(o.y + dy * dt, LIMIT_Y)
}

function hurt(s, amount, cause, combat = false) {
  const p = s.player
  if (s.status !== 'playing') return
  if (combat) {
    if (p.guard > 0) return
    amount = Math.max(1, Math.round(amount * (1 - kit.stats(s).armor)))
    if (s.equipped.body) kit.wear(s, s.equipped.body)
    p.guard = 0.42
  }
  const before = p.hp
  p.hp = Math.max(0, p.hp - amount)
  // 持续伤害每损失约 10 点生命再提示，避免每帧重复播放受击动画。
  if (p.hit <= 0 && (amount >= 1 || Math.floor(before / 10) !== Math.floor(p.hp / 10))) {
    emit(s, 'hurt', cause, p, combat ? amount : 0)
    p.hit = 0.35
  }
  if (p.hp === 0) {
    s.status = 'dead'
    s.cause = cause
    emit(s, 'death', cause)
  }
}

function hunt(s, o, dt, day, safe, lights) {
  const p = s.player
  const d = distance(o, p)
  o.hit = Math.max(0, o.hit - dt)
  o.cooldown = Math.max(0, o.cooldown - dt)
  o.moving = false
  if (o.hit > 0) return
  const dx = (p.x - o.x) / (d || 1)
  const dy = (p.y - o.y) / (d || 1)
  const speed = Math.min(154, 97 + day * 8)

  // 狼绕着光源徘徊，离开安全区后仍能借助沿途的火堆阻挡追击。
  for (const light of lights) {
    const r = distance(o, light)
    if (r >= LIGHT_RADIUS + 29) continue
    const lx = r ? (light.x - o.x) / r : 1
    const ly = r ? (light.y - o.y) / r : 0
    if (r < LIGHT_RADIUS + 10) {
      move(o, -lx * speed, -ly * speed, dt)
      return
    }
    if (safe || dx * lx + dy * ly > 0) {
      move(o, ly * 52, -lx * 52, dt)
      return
    }
  }
  if (d > 52) {
    move(o, dx * speed, dy * speed, dt)
  } else if (o.cooldown <= 0 && !safe) {
    o.cooldown = 1.5
    hurt(s, 10, '遭到野狼袭击', true)
  }
}

function speed(s) {
  const muddy = s.region === 'marsh' && !s.equipped.feet
  return SPEED * kit.stats(s).speed * (muddy ? 0.76 : 1)
}
function updateRegion(s) {
  const p = s.player,
    region = E.zoneAt(p.x, p.y)
  if (s.region !== region) {
    s.region = region
    s.visited[region] = true
    emit(s, 'area', E.zones[region].name + ' · ' + E.zones[region].hint)
  }
}
function metabolicRate(index, daylight, zone) {
  return 0.7 + (daylight && index === 1 ? 0.055 : 0) + (daylight && zone === 'dunes' ? 0.19 : 0)
}
function tick(s, dt, input) {
  const p = s.player,
    before = phase(s)
  if (before.remaining <= dt + 1e-8) {
    s.elapsed = Math.round(s.elapsed + before.remaining)
    onPhase(s, phase(s))
    if (s.status !== 'playing') return
  } else s.elapsed += dt
  const now = phase(s)
  for (const timer of ['cooldown', 'hit', 'actionTime', 'dashCD', 'guard'])
    p[timer] = Math.max(0, p[timer] - dt)
  if (!p.actionTime) {
    p.action = ''
    p.target = 0
  }
  const x = input.x || 0,
    y = input.y || 0
  if (p.dash > 0) {
    const delta = Math.min(dt, p.dash)
    move(p, p.dashX * 850, p.dashY * 850, delta)
    p.dash = Math.max(0, p.dash - dt)
  } else {
    const scale = speed(s) / Math.max(1, Math.hypot(x, y))
    move(p, x * scale, y * scale, dt)
  }
  updateRegion(s)
  if (!input.action) s.heldId = 0
  else if (!p.cooldown && !p.dash) {
    const current = target(s, input.id)
    if (
      current &&
      current.id !== s.heldId &&
      (!current.boss || current.mode !== 'idle' || current.id === input.id)
    ) {
      const ok = interact(s, current.id)
      s.heldId =
        ok && (current.boss || E.wildlife[current.kind] || TREE.includes(current.kind)) ? 0 : current.id
    }
  }
  if (s.status !== 'playing') return
  for (let i = s.regrowth.length - 1; i >= 0; i--) {
    const r = s.regrowth[i]
    if (r.at > s.elapsed) continue
    spawn(s, r.kind, r.x, r.y)
    s.regrowth.splice(i, 1)
  }
  const lights = []
  if (p.torch > 0) {
    p.torch = p.torch - dt > 1e-8 ? p.torch - dt : 0
    if (p.torch) lights.push(p)
    else emit(s, 'tip', '火把熄灭了')
  }
  let warm = p.torch > 0
  const animals = []
  let monarch = null
  for (const o of s.objects) {
    if (o.boss) {
      monarch = o
      continue
    }
    if (E.wildlife[o.kind]) {
      animals.push(o)
      if (!s.seen[o.kind] && distance(p, o) <= 340) s.seen[o.kind] = true
    } else if (o.kind === 'fire' && o.fuel > 0) {
      const prev = o.fuel
      o.fuel = prev - dt > 1e-8 ? prev - dt : 0
      const d = distance(o, p)
      if (o.fuel > 0) {
        lights.push(o)
        if (d <= LIGHT_RADIUS) warm = true
      }
      if (d < 560 && prev > 10 && o.fuel <= 10) emit(s, 'tip', '营火快灭了，记得添柴', o)
    } else if (o.kind === 'stump' && o.regrowAt <= s.elapsed) {
      o.kind = o.tree
      o.hp = 2
      delete o.tree
      delete o.regrowAt
    }
  }
  for (const o of animals) {
    if (o.kind === 'wolf') hunt(s, o, dt, now.day, warm, lights)
    else eco.roam(s, o, dt, warm)
    if (s.status !== 'playing') return
  }
  if (monarch) guardians.update(s, monarch, dt)
  if (s.hazards.length) guardians.fields(s, dt)
  if (s.status !== 'playing') return
  const { hunger, warmth } = p
  let change = now.name === 'day' ? 1.5 : now.name === 'dusk' ? -1 : -4.8
  if (s.region === 'frost') change -= 3.4
  if (now.index === 3) change -= now.name === 'day' ? 1.1 : 1.8
  if (change < 0) change *= 1 - kit.stats(s).warm
  if (warm) change = 7
  p.warmth = Math.max(0, Math.min(100, p.warmth + change * dt))
  p.hunger = Math.max(0, hunger - dt * metabolicRate(before.index, before.name === 'day', s.region))
  if (hunger > 22 && p.hunger <= 22) emit(s, 'tip', '饿了，吃点东西吧')
  if (warmth > 25 && p.warmth <= 25) emit(s, 'tip', '太冷了，快靠近火光')
  if (!p.hunger) hurt(s, dt * 3, '饥饿难耐')
  else if (!p.warmth) hurt(s, dt * 5, '体温过低')
  else if (s.equipped.charm === 'bud' && p.hunger > 50) p.hp = Math.min(100, p.hp + dt)
}

// 在出生营地用真实燃料和饱食换取守夜。加速同一套昼夜模拟，资源、天气、耐久都按正常时间更新。
function watchPlan(s) {
  const q = phase(s)
  const seconds = CYCLE - q.time
  const fire = s.objects.find((o) => o.kind === 'fire' && o.id === 2)
  const wood = Math.max(0, Math.ceil((seconds + 1 - (fire ? fire.fuel : 0)) / 30))
  const food = seconds * 0.7 + Math.max(0, 65 - q.time) * (q.index === 1 ? 0.055 : 0)
  let why = ''
  if (!fire || distance(fire, s.player) > LIGHT_RADIUS) why = '回到营地营火旁'
  else if (s.objects.some((o) => o.boss && o.mode !== 'idle')) why = '先离开战斗'
  else if (s.items.wood < wood) why = '木材不足'
  else if (s.player.hunger <= food + 0.1) why = '先补充饱食'
  return { seconds, fire, wood, food: Math.ceil(food), why }
}
function watch(s) {
  if (s.status !== 'playing') return false
  const plan = watchPlan(s)
  if (plan.why) return tip(s, plan.why)
  s.player.dash = 0
  s.items.wood -= plan.wood
  plan.fire.fuel += plan.wood * 30
  // 营地全程有火，人物原地守夜。按 1/4 秒模拟周围动物，仍逐一结算黄昏、入夜和黎明。
  simulate(s, plan.seconds, {}, 0.25)
  s.events = s.events.filter((e) => e.type === 'death' || e.type === 'win')
  if (s.status === 'playing') emit(s, 'phase', '天亮了 · ' + phase(s).season.name + '季到来')
  return true
}

function step(s, dt, input) {
  if (!Number.isFinite(dt) || dt <= 0) return
  simulate(s, dt, input || {}, 1 / 30)
}
function simulate(s, dt, controls, interval) {
  while (s.status === 'playing' && dt > 1e-9) {
    const part = Math.min(dt, interval, phase(s).remaining)
    tick(s, part, controls)
    dt -= part
  }
}

const EmberLogic = {
  ...E,
  restore,
  speed,
  materialOf,
  source,
  stats: kit.stats,
  equip: kit.equip,
  repair: kit.repair,
  dodge: guardians.dodge,
  watchPlan,
  watch,
  create,
  step,
  target,
  interact,
  use,
  craft,
  phase,
  recipes,
  names,
  verb,
  reach,
  canCraft,
  LIGHT_RADIUS,
  SPEED,
  CYCLE,
  LIMIT_X,
  LIMIT_Y,
  FIRE_MAX,
}

if (typeof module !== 'undefined') module.exports = EmberLogic
