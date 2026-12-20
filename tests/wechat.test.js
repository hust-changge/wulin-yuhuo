'use strict'

// 独立执行 node tests/wechat.test.js。只替换微信运行环境，使用真实入口和生存逻辑。
const assert = require('node:assert/strict')
const { create } = require('../logic')
const key = 'ember-save-1'
const saved = create(1234)
saved.items.berry = 7
saved.elapsed = 11
const storage = { [key]: { state: saved, muted: true, best: 6 } }
const clone = (value) => JSON.parse(JSON.stringify(value))
const events = {}
const pending = []
const drawn = new Set()
const sizes = {
  'camp.png': [1184, 592],
  'hero.png': [576, 576],
  'forest.png': [1440, 960],
  'icons.png': [688, 688],
  'status.png': [660, 440],
  'ground.jpg': [1536, 1024],
  'gear.png': [528, 528],
  'wildlife.png': [960, 720],
  'guardians.png': [768, 768],
  'atlas.jpg': [888, 592],
  'biome.png': [1088, 816],
  'land.jpg': [1224, 816],
}

function createImage() {
  return {
    set src(path) {
      require.resolve('../' + path)
      this.file = path.split('/').pop()
      assert.ok(sizes[this.file], '缺少图片尺寸 ' + path)
      pending.push(this)
    },
  }
}

const noop = () => {}
const gradient = () => ({ addColorStop: noop })
const ctx = {
  createLinearGradient: gradient,
  createRadialGradient: gradient,
  measureText: (text) => ({ width: String(text).length * 14 }),
  drawImage(img, ...args) {
    assert.ok(img.complete && args.every(Number.isFinite), '图集必须加载完成，绘制坐标须有效')
    drawn.add(img.file)
    if (args.length === 8) {
      const [x, y, w, h] = args
      assert.ok(x >= 0 && y >= 0 && x + w <= img.width && y + h <= img.height, img.file + ' 裁切越界')
    }
  },
}
for (const fn of (
  'setTransform resetTransform transform scale translate rotate save restore clearRect ' +
  'fillRect strokeRect rect beginPath closePath fill stroke arc arcTo ellipse moveTo lineTo clip ' +
  'bezierCurveTo quadraticCurveTo fillText strokeText setLineDash'
).split(' '))
  ctx[fn] = noop
const canvas = {
  getContext: (kind) => {
    assert.equal(kind, '2d')
    return ctx
  },
}

// 横屏窗口 844 × 390，触点以窗口逻辑像素为单位，画布以两倍分辨率绘制。
const screen = {
  windowWidth: 844,
  windowHeight: 390,
  pixelRatio: 2,
  safeArea: { left: 47, right: 797, top: 0, bottom: 369 },
}
global.wx = {
  createCanvas: () => canvas,
  createImage,
  getWindowInfo: () => screen,
  getMenuButtonBoundingClientRect: () => ({ bottom: 38 }),
  getStorageSync: (k) => storage[k] && clone(storage[k]),
  setStorageSync: (k, v) => {
    storage[k] = clone(v)
  },
  createInnerAudioContext: () => ({ play: noop, stop: noop, pause: noop }),
}
for (const name of ['TouchStart', 'TouchMove', 'TouchEnd', 'TouchCancel', 'WindowResize', 'Show', 'Hide']) {
  wx['on' + name] = (fn) => {
    events[name] = fn
  }
}

let now = 10000
let next
Date.now = () => now
global.requestAnimationFrame = (fn) => {
  assert.ok(!next, '同一帧不能启动两个游戏循环')
  next = fn
}
function frames(count, delta = 16) {
  for (let i = 0; i < count; i++) {
    const fn = next
    next = null
    now += delta
    assert.equal(typeof fn, 'function', '游戏应持续绘制')
    fn(now)
  }
}
function touch(type, x, y) {
  const point = { identifier: 0, clientX: x, clientY: y }
  events['Touch' + type]({ changedTouches: [point], touches: type === 'End' ? [] : [point] })
}

assert.equal(require('../game.json').deviceOrientation, 'landscape')
require('../game')
// 模拟图片异步完成，故意打乱加载顺序。
while (pending.length) {
  const img = pending.pop()
  const [width, height] = sizes[img.file]
  Object.assign(img, { width, height, complete: true })
  img.onload()
}
frames(3)
assert.equal(canvas.width, 1688)
assert.equal(canvas.height, 780)
for (const name of [
  'hero.png',
  'icons.png',
  'ground.jpg',
  'forest.png',
  'camp.png',
  'status.png',
  'gear.png',
  'wildlife.png',
  'guardians.png',
])
  assert.ok(drawn.has(name), '首屏缺少图层 ' + name)

// 摇杆距安全区左边和底边各 125 个设计单位，缩放比为 390/720。
const offset = Math.round((125 * screen.windowHeight) / 720)
const x = screen.safeArea.left + offset
const y = screen.safeArea.bottom - offset
touch('Start', x, y)
touch('Move', x + 50, y)
frames(28)
touch('End', x + 50, y)
events.Hide()
const first = storage[key]
assert.ok(first.state.player.x > 20, '右推摇杆应向右行走并在切入后台时保存')
assert.equal(first.state.items.berry, 7, '应读取已有存档')
assert.equal(first.best, 6)
assert.equal(first.muted, true)
assert.ok(first.state.elapsed > saved.elapsed)

now += 120000
events.Show()
frames(3)
touch('Start', x, y)
events.TouchCancel()
screen.windowWidth = 896
screen.safeArea.right = 849
events.WindowResize()
frames(3)
assert.equal(canvas.width, 1792, '横屏尺寸变化后重设画布')
events.Hide()
const resume = storage[key].state
assert.ok(
  resume.elapsed >= first.state.elapsed && resume.elapsed < first.state.elapsed + 0.25,
  '切回前台不应把两分钟后台时间计入生存时间'
)
assert.equal(resume.status, 'playing')
console.log('微信横屏入口、图片加载、触控移动、存档和后台恢复测试通过')

// 用触屏走完一局，全程通过界面调度，不改写世界或背包。
events.Show()
Object.assign(screen, {
  windowWidth: 1280,
  windowHeight: 720,
  safeArea: { left: 0, top: 0, right: 1280, bottom: 720 },
})
events.WindowResize()
frames(3)
function tap(x, y) {
  touch('Start', x, y)
  touch('End', x, y)
  frames(1)
}
tap(1225, 52)
tap(640, 503)
tap(748, 444)
function inspect() {
  tap(1225, 52)
  const data = storage[key].state
  tap(640, 368)
  return data
}
function home() {
  tap(1079, 52)
  tap(940, 514)
  frames(31, 100)
}
let round = inspect()
assert.equal(round.elapsed, 0)
for (const [kind, id] of [
  ['sticks', 3],
  ['deadTree', 0],
  ['bush', 4],
  ['bush', 10],
]) {
  const o = round.objects.find((o) => (id ? o.id === id : o.kind === kind))
  tap(640 + o.x - round.player.x, 395 + o.y - round.player.y - (kind === 'bush' ? 35 : 15))
  frames(34, 100)
  home()
  round = inspect()
  assert.ok(!round.objects.some((b) => b.id === o.id), '采集 ' + kind)
}
assert.equal(round.items.berry, 9)
assert.equal(round.items.wood, 8)
for (let day = 0; day < 3; day++) {
  frames(Math.ceil((day * 110 + 65 - inspect().elapsed) * 10), 100)
  tap(1175, 604)
  frames(6, 100)
  tap(1175, 604)
  for (let i = 0; i < 3; i++) tap(711, 653)
  const ready = inspect()
  assert.equal(ready.items.berry, 6 - 3 * day, '从快捷栏吃浆果')
  assert.ok(ready.objects.find((o) => o.kind === 'fire').fuel > 55, '夜间燃料充足')
  frames(Math.ceil(((day + 1) * 110 - ready.elapsed) * 10) + 2, 100)
}
assert.equal(storage[key].state.status, 'won')
tap(640, 483)
assert.equal(inspect().status, 'playing')
console.log('模拟触屏采集、自动回营、进食、添柴、三夜胜利与继续探索通过')

// 在同一台模拟触屏上重新出发，穿戴武器、追踪、闪避、击败首领，再查看护符和修理武器。
function newWorld() {
  tap(1225, 78)
  tap(640, 514)
  tap(748, 456)
  assert.equal(inspect().elapsed, 0)
}
function closePage() {
  tap(96, 362)
}
newWorld()
tap(1208, 481)
tap(797, 575)
assert.equal(storage[key].state.equipped.weapon, 'spear')
closePage()
tap(89, 189)
tap(912, 597)
frames(70, 100)
round = inspect()
assert.equal(round.region, 'meadow')
const bossFrom = (round) => round.objects.find((o) => o.boss)
assert.equal(bossFrom(round).mode, 'idle')
tap(908, 142)
frames(14, 100)
tap(992, 503)
frames(3, 100)
round = inspect()
assert.ok(round.player.dashCD > 0, '模拟触屏闪避')
const stag = bossFrom(round)
assert.ok(stag.hp < 220)
tap(640 + stag.x - round.player.x, 395 + stag.y - round.player.y - 100)
frames(92, 100)
assert.equal(storage[key].state.reward.kind, 'stagKing')
assert.equal(storage[key].state.equipped.charm, 'bud')
tap(532, 506)
tap(314, 201)
tap(692, 575)
assert.equal(storage[key].state.durability.spear, 12)
closePage()
assert.equal(inspect().reward, null)
assert.ok(drawn.has('land.jpg') && drawn.has('biome.png'))
console.log('微信模拟触屏装备、追踪首领、闪避、奖励、换装及修理通过')

// 从装备配方逐次追踪矿石，打开地图定位不同地区的材料，再回装备页锻造。
newWorld()
for (let i = 0; i < 2; i++) {
  tap(1208, 481)
  if (i === 0) tap(798, 327)
  tap(797, 575)
  frames(160, 100)
  assert.equal(inspect().items.ruby, 2 * (i + 1))
}
tap(1079, 78)
tap(686, 324)
tap(322, 603)
tap(1014, 299)
frames(130, 100)
assert.ok(inspect().items.stone >= 5)
tap(1208, 481)
tap(797, 575)
assert.equal(storage[key].state.equipped.weapon, 'blade')
assert.ok(drawn.has('atlas.jpg'))
closePage()

// 同一个存档、全部通过触点完成四季，不直接设置背包、时钟或位置。
const L = require('../logic')
function toBoss(index) {
  const b = L.seasons[index]
  const s = inspect()
  assert.equal(bossFrom(s).kind, b.kind)
  tap(89, 189)
  tap(912, 597)
  const z = L.zones[b.zone]
  const travel = Math.hypot(s.player.x - z.x, s.player.y - z.y)
  frames(Math.ceil(travel / (L.speed(s) * 0.075)) + 7, 100)
  const site = inspect()

  assert.equal(site.region, b.zone)
  const o = bossFrom(site)
  assert.ok(Math.abs(o.x - site.player.x) < 295)
  tap(640 + o.x - site.player.x, 395 + o.y - site.player.y - b.size[1] + 3)
  frames(180, 100)
  const result = storage[key].state

  assert.equal(result.reward?.kind, b.kind)
  assert.equal(result.reward.complete, index === 3)
  assert.equal(Object.keys(result.slain).length, index + 1)
  if (index === 1) {
    tap(531, 507)
    tap(797, 575)
    closePage()
    assert.equal(inspect().equipped.charm, 'sunstone')
  } else tap(748, 506)
}
function camp() {
  let r = inspect()
  if (L.watchPlan(r).why === '回到营地营火旁') {
    tap(89, 189)
    tap(368, 597)
    const d = Math.hypot(r.player.x, r.player.y - 35)
    frames(Math.ceil(d / (L.speed(r) * 0.085)) + 5, 100)
    r = inspect()
  }

  assert.notEqual(L.watchPlan(r).why, '回到营地营火旁')
  return r
}
function refill() {
  for (let i = 0; i < 3; i++) {
    const s = inspect()
    if (s.player.hunger >= 90 || !s.items.meat) break
    tap(1044, 610)
    tap(759, 297)
    tap(746, 584)
    assert.equal(inspect().items.meat, s.items.meat - 1)
  }
}
function guardNight(i) {
  let r = camp()
  // 木材不足就从守夜弹窗前往最近的木材位置，再回营查看。
  for (let j = 0; j < 6; j++) {
    const reason = L.watchPlan(r).why
    tap(89, 189)
    tap(368, 597)
    tap(734, 491)
    if (!reason) break
    assert.equal(reason, '木材不足')
    frames(34, 100)
    r = camp()
  }
  assert.equal(storage[key].state.elapsed, (i + 1) * 110)
  if (i === 2) {
    assert.equal(storage[key].state.status, 'won')
    tap(640, 495)
  }
  refill()
}
toBoss(0)
guardNight(0)
toBoss(1)
guardNight(1)
// 兽皮甲和一次修理，刚好消耗剩下的两份石头。
tap(1208, 481)
tap(531, 201)
tap(797, 328)
tap(797, 575)
closePage()
assert.equal(inspect().equipped.body, 'leather')
toBoss(2)
camp()
tap(1208, 481)
tap(314, 201)
tap(692, 575)
closePage()
assert.equal(inspect().durability.blade, 32)
guardNight(2)
toBoss(3)
const complete = inspect()
assert.deepEqual(Object.keys(complete.slain), ['stagKing', 'lavaKing', 'bogKing', 'iceKing'])
console.log('四季触控通关')

// 跨区追踪只把角色带到动物身边，不能擅自开始狩猎。
tap(1005, 78)
tap(515, 350)
tap(954, 503)
frames(180, 100)
const tracked = inspect()
assert.equal(tracked.region, 'marsh')
assert.equal(tracked.seen.frog, true)
assert.equal(tracked.hunted.frog, undefined)
console.log('地图物资、配方寻材、锻剑及图鉴追踪通过')
