'use strict'

function startEmber(platform) {
  const local = typeof module !== 'undefined' && module.exports
  const L = local ? require('./logic') : EmberLogic
  const canvas = platform.canvas,
    c = canvas.getContext('2d'),
    images = {}
  const g = (local ? require('./graphics') : graphics)(c, images)
  const world = (local ? require('./world') : createWoods)(g, L)
  const hud = (local ? require('./hud') : createHud)(g, L)
  let stored
  try {
    stored = platform.load()
  } catch (_) {}
  const state = L.restore(stored && stored.state) || L.create(Date.now())
  const ui = {
    state,
    clock: 0,
    panel: state.status === 'playing' ? (state.reward ? 'reward' : '') : state.status,
    selected: '',
    gearSlot: 'weapon',
    lastGear: '',
    region: state.region,
    seasonIndex: 0,
    animal: 'rabbit',
    resources: false,
    over: '',
    pressed: '',
    quick: [],
    joy: null,
    destination: null,
    hoverId: null,
    best: (stored && stored.best) || 0,
    muted: !!(stored && stored.muted),
    toast: '',
    ttl: 0,
    floats: [],
  }
  const sounds = {},
    files = [
      'forest',
      'ground',
      'camp',
      'hero',
      'icons',
      'status',
      'gear',
      'wildlife',
      'guardians',
      'biome',
      'land',
      'atlas',
    ]
  let loaded = 0,
    failed = false,
    started = false,
    hidden = false,
    soundReady = false,
    music = false
  let last = Date.now(),
    nextSave = 0,
    pointers = {},
    keys = {},
    hold = null,
    dirty = true
  function save() {
    try {
      platform.save({ state: ui.state, best: ui.best, muted: ui.muted })
      ui.storageError = false
    } catch (_) {
      ui.storageError = true
    }
    nextSave = ui.clock + 5
  }
  function sound(id) {
    if (!id || ui.muted || hidden || !soundReady) return
    try {
      if (!sounds[id]) {
        const cue = [
            'forest',
            'dawn',
            'night',
            'win',
            'death',
            'challenge',
            'warn',
            'impact',
            'dodge',
          ].includes(id),
          loop = id === 'forest'
        sounds[id] = platform.audio('assets/audio/' + id + (cue ? '.m4a' : '.wav'), loop ? 0.32 : 0.53, loop)
      }
      sounds[id].play()
    } catch (_) {}
  }
  function ambient() {
    const on = soundReady && !hidden && !ui.muted
    if (music === on) return
    music = on
    if (on) sound('forest')
    else
      for (const id in sounds)
        try {
          sounds[id].pause()
        } catch (_) {}
  }
  function notify(message, ttl) {
    ui.toast = message
    ui.ttl = ttl || 1.85
    dirty = true
  }
  function events() {
    const s = ui.state
    for (const e of s.events) {
      if (e.type === 'phase') {
        notify(e.text, 3)
        if (L.phase(s).name === 'day') sound('dawn')
        if (L.phase(s).name === 'night') sound('night')
        ui.best = Math.max(ui.best, L.phase(s).day - 1)
        save()
      } else if (e.type === 'tip' || e.type === 'area') notify(e.text, 2)
      else if (e.type === 'equip') {
        sound('craft')
        notify(e.text, 1.2)
      } else if (e.type === 'victory') {
        sound('win')
        open('reward')
      } else if (e.type === 'challenge') {
        sound('challenge')
        ui.toast = ''
      } else if (e.type === 'impact' || e.type === 'warn' || e.type === 'dodge') sound(e.type)
      else if (e.type === 'win' || e.type === 'death') {
        ui.best = Math.max(ui.best, L.phase(s).day - 1)
        sound(e.type)
        open(s.status)
      } else {
        const chop = ['pine', 'birch', 'fir', 'snowPine', 'oak', 'willow'].includes(e.kind)
        sound(chop ? 'chop' : e.type)
        if (e.type === 'hurt' && e.damage) {
          ui.floats.push({
            text: '−' + e.damage,
            x: e.x - 57 * s.player.dir,
            y: e.y - 17,
            ttl: 0.96,
            received: true,
          })
        } else if (e.type === 'hurt') notify(e.text, 1.1)
        else if (e.text)
          ui.floats.push({
            text: e.text,
            x: e.x,
            y: e.y,
            ttl: 1.15,
            red: e.type === 'hit',
          })
      }
    }
    s.events.length = 0
  }
  function cancel() {
    pointers = {}
    keys = {}
    hold = null
    ui.joy = null
    ui.pressed = ''
    ui.destination = null
    ui.hoverId = null
    ui.over = ''
    ui.state.heldId = 0
    ui.state.player.moving = false
    dirty = true
  }
  function resize() {
    cancel()
    const d = platform.size(),
      vw = Math.max(1, d.w),
      vh = Math.max(1, d.h)
    const portrait = vw < vh * 0.97
    const scale = portrait ? Math.min(vw / 660, vh / 870) : Math.min(vw / 1280, vh / 720)
    const ratio = Math.min(d.ratio || 1, 3, 2400 / Math.max(vw, vh))
    canvas.width = Math.round(vw * ratio)
    canvas.height = Math.round(vh * ratio)
    const w = vw / scale,
      h = vh / scale
    ui.view = {
      scale,
      w,
      h,
      portrait,
      left: (d.left || 0) / scale,
      right: (d.right || 0) / scale,
      menu: (d.menu || 0) / scale,
      top: (d.top || 0) / scale,
      bottom: (d.bottom || 0) / scale,
      z: portrait ? 0.86 : Math.min(1.22, Math.max(w / 1530, h / 860, 1)),
    }
    c.scale(scale * ratio, scale * ratio)
    if ('imageSmoothingQuality' in c) c.imageSmoothingQuality = 'medium'
    c.lineJoin = 'round'
    c.lineCap = 'round'
    dirty = true
  }
  function suspend(flag) {
    hidden = flag
    cancel()
    last = Date.now()
    if (flag) save()
    else started = false
    ambient()
  }
  function open(panel, choice) {
    const previous = ui.panel
    if (previous === 'equipment') ui.lastGear = ui.selected
    cancel()
    ui.toast = ''
    if (previous === 'reward') {
      ui.state.reward = null
      save()
    }
    ui.panel = panel
    if (panel === 'map') ui.region = choice || ui.state.region
    if (panel === 'bestiary')
      ui.animal = choice || Object.keys(L.wildlife).find((k) => L.wildlife[k].area === ui.state.region)
    if (panel === 'seasons') ui.seasonIndex = choice == null ? L.phase(ui.state).index : Number(choice)
    if (panel === 'equipment') {
      ui.selected = choice || ui.lastGear || ui.state.equipped.weapon || 'spear'
      ui.gearSlot = L.gear[ui.selected].slot
    }
    if (panel === 'craft') {
      const available = L.recipes.find((r) => !L.canCraft(ui.state, r.key))
      const chosen = previous === 'bag' && L.recipes.find((r) => r.key === ui.selected)
      ui.selected = chosen ? chosen.key : available ? available.key : 'fire'
    }
    if (panel === 'bag') ui.selected = ui.state.items.berry ? 'berry' : 'axe'
    if (panel === 'help') ui.back = previous === 'pause' ? 'pause' : ''
    if (panel) save()
    if (loaded === files.length) draw()
  }
  function close() {
    if (ui.state.status !== 'playing') return
    open(
      ui.panel === 'restart' ? 'pause' : ui.panel === 'watch' ? 'seasons' : ui.panel === 'help' ? ui.back : ''
    )
  }
  function action() {
    const s = ui.state
    ui.destination = null
    if (!L.target(s)) {
      notify('靠近资源，或直接点选它')
      return
    }
    started = true
    if (!fightReady(L.target(s))) return
    L.interact(s)
    s.heldId = s.player.target && !['chop', 'attack'].includes(s.player.action) ? s.player.target : 0
    events()
  }
  function travel(dest) {
    open('')
    ui.destination = dest
    started = true
  }
  function fightReady(o) {
    if (!o || !o.boss || o.mode !== 'idle' || ui.state.equipped.weapon) return true
    const owned = Object.keys(L.gear).find((key) => L.gear[key].slot === 'weapon' && ui.state.items[key])
    open('equipment', owned || 'spear')
    notify('先穿戴武器，再挑战首领')
    return false
  }
  function command(id) {
    if (id === 'block') return
    if (id === 'close') return close()
    if (id === 'sound') {
      ui.muted = !ui.muted
      ambient()
      sound('tap')
      save()
      notify(ui.muted ? '声音已关闭' : '声音已开启', 1.05)
      return
    }
    const s = ui.state
    const [kind, value] = id.split(':')
    if (id === 'stop') {
      ui.destination = null
      return
    }
    if (kind === 'region') {
      ui.region = value
      dirty = true
      sound('tap')
      return
    }
    if (kind === 'prize') {
      open('seasons', value)
      return
    }
    if (kind === 'showgear') {
      open('equipment', value)
      return
    }
    if (kind === 'source') {
      const where = ui.panel === 'map' ? ui.region : null
      const target = L.source(s, value, where)
      if (!target)
        return notify((where ? L.zones[where].name : '附近') + '暂时没有' + L.names[value] + '，稍后再来')
      if (value === 'hide') {
        open('bestiary', target.kind)
        notify('穿戴武器后狩猎，可获得兽皮')
      } else {
        const recipe = ui.panel === 'equipment' ? ui.selected : ''
        travel({
          id: target.id,
          kind: target.kind,
          label: L.names[value],
          recipe,
          forWatch: ui.panel === 'watch',
        })
      }
      return
    }
    if (kind === 'track') {
      const a = L.wildlife[value]
      const target = s.objects.filter((o) => o.kind === value).sort((a, b) => distanceTo(a) - distanceTo(b))[0]
      function distanceTo(o) {
        return Math.hypot(o.x - s.player.x, o.y - s.player.y)
      }
      if (!target)
        return notify(value === 'wolf' ? '灰狼只在夜间出没' : '附近暂时没有' + a.name + '，过会儿再来')
      travel({ id: target.id, kind: value, follow: true, label: a.name })
      return
    }
    if (kind === 'animal') {
      ui.animal = value
      dirty = true
      sound('tap')
      return
    }
    if (kind === 'beast') {
      open('bestiary', value)
      return
    }
    if (kind === 'season') {
      ui.seasonIndex = Number(value)
      dirty = true
      sound('tap')
      return
    }
    if (kind === 'go') {
      const zone = L.zones[value]
      travel({ x: zone.x, y: zone.y, label: zone.name })
      return
    }
    if (kind === 'locate') {
      const boss = s.objects.find((o) => o.boss)
      if (!boss) return notify('本季首领已击败')
      const site = L.zones[L.bossData[boss.kind].zone]
      travel({ x: site.x, y: site.y, label: L.bossData[boss.kind].title, arrival: '点首领开始挑战' })
      return
    }
    if (kind === 'watchNow') {
      const ok = L.watch(s)
      if (ok) {
        open('')
        started = false
      }
      events()
      save()
      return
    }
    if (kind === 'resources') {
      ui.resources = !ui.resources
      dirty = true
      sound('tap')
      return
    }
    if (kind === 'slot') {
      ui.gearSlot = value
      ui.selected = s.equipped[value] || Object.keys(L.gear).find((k) => L.gear[k].slot === value)
      dirty = true
      sound('tap')
      return
    }
    if (['toggle', 'forge', 'repair'].includes(id)) {
      const ok =
        id === 'toggle'
          ? L.equip(s, ui.selected)
          : id === 'forge'
            ? L.craft(s, ui.selected)
            : L.repair(s, ui.selected)
      events()
      if (ok) {
        dirty = true
        save()
      }
      return
    }
    if (kind === 'item' && L.gear[value]) return open('equipment', value)
    if (kind === 'stat0') return notify('生命耗尽后，本次探索结束')
    if (kind === 'stat1') return notify('饱食见底会受伤，点食物进食')
    if (kind === 'stat2') return notify('夜晚会失温，靠近营火或点燃火把')
    if (kind === 'time') {
      const q = L.phase(s)
      return notify(Math.ceil(q.remaining) + ' 秒后' + { day: '进入黄昏', dusk: '入夜', night: '天亮' }[q.name])
    }
    if (kind === 'item' || id === 'consume' || id === 'make') {
      const ok = id === 'make' ? L.craft(s, ui.selected) : L.use(s, value || ui.selected)
      if (ok) {
        if (ui.panel) open('')
        started = true
      }
      events()
      if (ok) save()
      return
    }
    sound('tap')
    if (kind === 'select') {
      ui.selected = value
      dirty = true
      return
    }
    if (id === 'new') {
      ui.state = L.create(Date.now())
      started = false
      ui.lastGear = ''
      ui.resources = false
      ui.floats = []
      open('')
      save()
    } else if (id === 'continue') {
      s.status = 'playing'
      open('')
      started = false
      save()
    } else if (id === 'home') {
      travel({ x: 0, y: 35, label: '营地' })
    } else if (
      ['equipment', 'bestiary', 'seasons', 'watch', 'bag', 'map', 'help', 'craft', 'pause', 'restart'].includes(
        id
      )
    )
      open(id)
  }
  function inputDown(id, x, y) {
    if (loaded !== files.length || hidden) return
    soundReady = true
    ambient()
    const key = hud.hit(x, y)
    if (ui.panel && !key) {
      close()
      return
    }
    const tap = { x, y, key }
    pointers[id] = tap
    if (key === 'dodge') {
      dash()
    } else if (key === 'joy') {
      if (!ui.joy) {
        ui.joy = { id, dx: 0, dy: 0 }
        ui.destination = null
        tilt(x, y)
      }
    } else if (key === 'act') {
      hold = id
      action()
    } else if (key) {
      ui.pressed = key
      dirty = true
    } else tap.object = world.point(x, y)
  }
  function tilt(x, y) {
    const base = ui.stick,
      dx = x - base.x,
      dy = y - base.y
    const d = Math.hypot(dx, dy),
      r = Math.max(base.r * 0.55, d)
    ui.joy.dx = d < 7 ? 0 : dx / r
    ui.joy.dy = d < 7 ? 0 : dy / r
    if (d >= 7) started = true
  }
  function down(id, x, y) {
    inputDown(id, x / ui.view.scale, y / ui.view.scale)
  }
  function move(id, x, y) {
    const tap = pointers[id]
    if (!tap) return
    x /= ui.view.scale
    y /= ui.view.scale
    if (ui.joy && ui.joy.id === id) tilt(x, y)
    else if (!tap.key && !ui.panel && !ui.joy) {
      const dx = x - tap.x,
        dy = y - tap.y,
        d = Math.hypot(dx, dy)
      if (d > 15 || tap.drag) {
        tap.drag = true
        tap.dx = dx / Math.max(45, d)
        tap.dy = dy / Math.max(45, d)
        ui.destination = null
        started = true
      }
    }
  }
  function up(id, x, y) {
    const tap = pointers[id]
    if (!tap) return
    delete pointers[id]
    x /= ui.view.scale
    y /= ui.view.scale
    ui.pressed = ''
    dirty = true
    if (ui.joy && ui.joy.id === id) ui.joy = null
    else if (hold === id) {
      hold = null
      ui.state.heldId = 0
    } else if (tap.key && hud.hit(x, y) === tap.key) command(tap.key)
    else if (!tap.key && !tap.drag && !ui.panel && tap.object) {
      const target = tap.object
      if (!fightReady(target)) return
      ui.destination = { x: target.x, y: target.y, id: target.id, kind: target.kind }
      ui.hoverId = null
      started = true
    }
  }
  function hover(x, y) {
    if (loaded !== files.length) return 'default'
    x /= ui.view.scale
    y /= ui.view.scale
    const key = hud.hit(x, y)
    const obj = !ui.panel && !key && x >= 0 && y >= 0 ? world.point(x, y) : null
    ui.hoverId = obj && obj.id
    ui.over = key
    dirty = true
    return (key && key !== 'block') || ui.hoverId ? 'pointer' : 'default'
  }
  function movement() {
    const walk = (code) => (keys[code] ? 1 : 0)
    let x = walk('KeyD') + walk('ArrowRight') - walk('KeyA') - walk('ArrowLeft')
    let y = walk('KeyS') + walk('ArrowDown') - walk('KeyW') - walk('ArrowUp')
    if (ui.joy) {
      x = ui.joy.dx
      y = ui.joy.dy
    } else
      for (const id in pointers)
        if (pointers[id].drag) {
          x = pointers[id].dx
          y = pointers[id].dy
        }
    return { x, y }
  }
  function dash() {
    const { x, y } = movement()
    if (L.dodge(ui.state, x, y)) {
      ui.destination = null
      started = true
      events()
    }
  }
  function key(code, pressed, repeat) {
    if (loaded !== files.length || hidden) return false
    const dirs = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']
    const menus = {
      KeyE: 'equipment',
      KeyN: 'bestiary',
      KeyF: 'seasons',
      KeyC: 'craft',
      KeyB: 'bag',
      KeyM: 'map',
      KeyH: 'help',
      Escape: 'pause',
      KeyP: 'pause',
    }
    const n = Number(code.slice(5)) - 1
    if (
      !menus[code] &&
      !dirs.includes(code) &&
      code !== 'ShiftLeft' &&
      code !== 'ShiftRight' &&
      code !== 'Space' &&
      !(code.startsWith('Digit') && n >= 0 && n < 7)
    )
      return false
    if (!pressed) {
      delete keys[code]
      return true
    }
    if (repeat) return true
    soundReady = true
    ambient()
    if (ui.panel) {
      if (code === 'Escape' || menus[code] === ui.panel) close()
      return true
    }
    if (code === 'ShiftLeft' || code === 'ShiftRight') dash()
    else if (menus[code]) command(menus[code])
    else if (code.startsWith('Digit')) {
      if (ui.quick[n]) command('item:' + ui.quick[n])
    } else {
      keys[code] = true
      if (code === 'Space') action()
      else {
        ui.destination = null
        started = true
      }
    }
    return true
  }
  function control(dt) {
    const s = ui.state,
      p = s.player
    const held = hold !== null || keys.Space
    let { x, y } = movement()
    if (x || y) ui.destination = null
    const dest = ui.destination
    if (dest) {
      const obj = dest.id ? s.objects.find((o) => o.id === dest.id) : dest
      if (!obj || obj.kind !== dest.kind) ui.destination = null
      else {
        const dx = obj.x - p.x,
          dy = obj.y - p.y,
          d = Math.hypot(dx, dy)
        const reach = dest.follow ? (obj.boss ? 255 : 184) : dest.id ? L.reach(obj, s) - 5 : 3
        if (dest.follow && d <= reach) {
          ui.destination = null
          notify(obj.boss ? '点首领开始挑战' : '已找到' + dest.label, 1.4)
        } else if (d <= reach) {
          if (!dest.id) {
            ui.destination = null
            if (dest.arrival) notify(dest.arrival, 1.1)
          } else if (p.cooldown <= 0) {
            const ok = L.interact(s, obj.id)
            // 点树木时自动完成两次挥斧，绝不顺带拾取树桩。
            const repeat = p.action === 'attack' || (p.action === 'chop' && obj.kind !== 'stump')
            if (!ok || !repeat) ui.destination = null
            if (ok && !repeat && dest.forWatch) {
              const plan = L.watchPlan(s)
              notify(
                plan.why === '木材不足'
                  ? '还缺 ' + (plan.wood - s.items.wood) + ' 份木材'
                  : '点首领头像，回营守夜'
              )
            }
            if (ok && !repeat && dest.recipe) {
              const cost = L.gear[dest.recipe].cost
              const need = !s.items[dest.recipe] && cost && Object.keys(cost).find((k) => s.items[k] < cost[k])
              if (need)
                notify('还缺 ' + (cost[need] - s.items[need]) + ' 份' + L.names[need] + '，点装备继续寻找')
              else notify('点装备页' + (s.items[dest.recipe] ? '修理' : '制作') + L.names[dest.recipe])
            }
          }
        } else {
          const divisor = Math.max(d, L.speed(s) * dt)
          x = dx / divisor
          y = dy / divisor
        }
      }
    }
    p.north = y < -0.1 && Math.abs(x) < 0.45
    L.step(s, dt, { x, y, action: held })
    events()
  }
  function draw() {
    if (loaded < files.length) {
      const w = ui.view.w,
        h = ui.view.h
      c.fillStyle = '#20251c'
      c.fillRect(0, 0, w, h)
      g.text('雾 林 余 火', w / 2, h / 2 - 26, 44, '#f7ce84', 'center', null, true)
      g.text(
        failed
          ? '素材读取失败，请重新打开游戏'
          : '正在进入林地  ' + Math.round((loaded * 100) / files.length) + '%',
        w / 2,
        h / 2 + 42,
        20
      )
    } else {
      world.draw(ui)
      hud.draw(ui)
    }
    dirty = false
  }
  function frame() {
    const now = Date.now(),
      dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
    last = now
    if (!hidden) {
      if (ui.toast && (ui.ttl -= dt) <= 0) {
        ui.toast = ''
        dirty = true
      }
      if (loaded === files.length && !ui.panel) {
        ui.clock += dt
        for (const f of ui.floats) f.ttl -= dt
        if (ui.floats.length) ui.floats = ui.floats.filter((f) => f.ttl > 0)
        if (started) {
          control(dt)
          if (ui.clock >= nextSave) save()
        }
        // 静候首次操作时只更新环境动画，降低手机上的绘制开销。
        if (started || ui.clock >= (ui.nextIdleDraw || 0)) {
          dirty = true
          ui.nextIdleDraw = ui.clock + 1 / 25
        }
      }
      if (dirty) draw()
    }
    platform.frame(frame)
  }
  resize()
  function loadImage(name, retry) {
    const img = (images[name] = platform.image())
    img.onload = () => {
      loaded++
      dirty = true
    }
    img.onerror = () => {
      if (!retry) loadImage(name, true)
      else {
        failed = true
        dirty = true
      }
    }
    img.src = 'assets/' + name + (['ground', 'land', 'atlas'].includes(name) ? '.jpg' : '.png')
  }
  for (const name of files) loadImage(name, false)
  platform.frame(frame)
  return { down, move, up, hover, key, cancel, suspend, resize }
}
if (typeof module !== 'undefined') module.exports = startEmber
