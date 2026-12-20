'use strict'

// 蓄力时就确定方向、位置与命中区域，画面中的预警和实际碰撞使用同一份几何数据。
function makeGuardians(E, { emit, move, distance, hurt, kit, limitX, limitY }) {
  function place(s, season) {
    s.objects = s.objects.filter((o) => !o.boss)
    s.hazards = []
    const z = E.zones[season.zone]
    const x = z.x + (z.x < 0 ? -268 : 268),
      y = z.y - 18
    s.objects.push({
      id: s.nextId++,
      kind: season.kind,
      boss: true,
      x,
      y,
      homeX: x,
      homeY: y,
      dir: z.x < 0 ? 1 : -1,
      hp: season.hp,
      hit: 0,
      mode: 'idle',
      timer: 0,
      moving: false,
      plan: [],
      turn: 0,
    })
  }

  function strike(s, o, amount) {
    const b = E.bossData[o.kind]
    if (o.mode === 'idle') {
      o.mode = 'seek'
      o.timer = 0.55
      emit(s, 'challenge', b.title + '苏醒了', o)
    }
    o.hit = 0.13
    o.hp = Math.max(0, o.hp - amount)
    emit(s, 'hit', '−' + amount, o)
    if (o.hp > 0) return
    s.objects.splice(s.objects.indexOf(o), 1)
    s.hazards = []
    const first = !s.slain[o.kind]
    s.slain[o.kind] = (s.slain[o.kind] || 0) + 1
    kit.grant(s, b.prize)
    s.items.meat += 3
    s.items.hide += 2
    s.player.hp = Math.min(100, s.player.hp + 25)
    s.reward = { kind: o.kind, first, complete: first && E.seasons.every((x) => s.slain[x.kind]) }
    emit(s, 'victory', b.title + '已击败', o)
  }

  function aim(o, p, b) {
    const d = distance(p, o) || 1
    const dx = (p.x - o.x) / d,
      dy = (p.y - o.y) / d
    const rage = o.hp <= b.hp * 0.5
    o.turn++
    o.mode = 'warn'
    o.timer = o.duration = (rage ? 0.87 : 1.13) + (o.kind === 'iceKing' ? 0.15 : 0)
    o.moving = false
    if (o.kind === 'stagKing') {
      const vx = dx || (!dy ? 1 : 0)
      // 连续贴边冲锋时截短冲锋和预警，保持相同方向。
      const limit = (n, v, max) => (v ? (Math.sign(v) * max - n) / v : Infinity)
      const length = Math.max(0, Math.min(365, limit(o.x, vx, limitX), limit(o.y, dy, limitY)))
      o.plan = [{ shape: 'line', x: o.x, y: o.y, ex: o.x + vx * length, ey: o.y + dy * length, r: 70 }]
    } else if (o.kind === 'lavaKing') {
      o.plan = [0, -1, 1].map((n) => ({ x: p.x - dy * 146 * n, y: p.y + dx * 146 * n, r: rage ? 105 : 87 }))
    } else if (o.kind === 'bogKing') {
      o.plan = [{ x: p.x, y: p.y, r: rage ? 146 : 123 }]
      // 从玩家头顶跃过，落在预警区的远端。落点与毒沼中心分开，避免压住玩家。
      let offset = p.x < o.x ? -118 : 118
      if (Math.abs(p.x + offset) > limitX) offset = -offset
      o.leap = { x: o.x, y: o.y, ex: p.x + offset, ey: p.y }
    } else {
      o.plan = [{ x: o.x, y: o.y, r: rage ? 205 : 182 }]
    }
  }
  function recover(o, seconds) {
    o.mode = 'rest'
    o.plan = []
    o.timer = seconds
    o.moving = false
  }
  function region(s, o, shape, type, duration, power, delay = 0) {
    s.hazards.push({
      ...shape,
      type,
      left: duration,
      duration,
      delay,
      warning: delay,
      power,
      wait: 0,
      source: o.kind,
    })
  }
  function impact(s, o, b) {
    const p = s.player
    const a = o.plan[0]
    const damage = o.enraged ? Math.round(b.damage * 1.25) : b.damage
    emit(s, 'impact', '', o)
    if (o.kind === 'stagKing') {
      o.mode = 'charge'
      o.timer = 0.45
      o.struck = false
      return
    }
    if (o.kind === 'lavaKing') {
      for (const spot of o.plan) region(s, o, spot, 'ember', 2.5, 5)
    }
    if (o.kind === 'bogKing') {
      delete o.leap
      o.dir = p.x < o.x ? -1 : 1
      region(s, o, a, 'poison', 4, 6)
    }
    if (o.kind === 'iceKing') {
      region(s, o, { x: o.x, y: o.y, r: 338, inner: a.r }, 'ring', 0.28, damage, 0.99)
    }
    if (o.plan.some((spot) => distance(spot, p) <= spot.r)) hurt(s, damage, b.title, true)
    for (const spot of o.plan) region(s, o, spot, 'burst', 0.36, 0)
    recover(o, o.kind === 'iceKing' ? 1.58 : 1.14)
  }
  function fields(s, dt) {
    for (let i = s.hazards.length - 1; i >= 0; i--) {
      const h = s.hazards[i]
      if (h.delay > 0) {
        h.delay = Math.max(0, h.delay - dt)
        continue
      }
      h.left -= dt
      h.wait -= dt
      if (h.left <= 0) {
        s.hazards.splice(i, 1)
        continue
      }
      if (!h.power || h.wait > 0 || (h.type === 'poison' && s.equipped.charm === 'amethyst')) continue
      const d = distance(s.player, h)
      if (d <= h.r && (!h.inner || d > h.inner)) {
        hurt(s, h.power, E.bossData[h.source].title, true)
        h.wait = h.type === 'ring' ? 1 : 0.85
        if (s.status !== 'playing') return
      }
    }
  }
  function update(s, o, dt) {
    const b = E.bossData[o.kind],
      p = s.player
    if (o.mode === 'idle') return
    o.hit = Math.max(0, o.hit - dt)
    o.timer -= dt
    const d = distance(o, p)
    if (d > 735 || Math.hypot(o.x - o.homeX, o.y - o.homeY) > 640) {
      Object.assign(o, { x: o.homeX, y: o.homeY, mode: 'idle', hp: b.hp, moving: false, plan: [], hit: 0 })
      delete o.leap
      s.hazards = []
      emit(s, 'tip', b.title + '已返回领地')
      return
    }
    if (o.mode === 'charge') {
      const a = o.plan[0],
        q = Math.max(0, o.timer / 0.45)
      o.x = a.ex + (a.x - a.ex) * q
      o.y = a.ey + (a.y - a.ey) * q
      o.moving = true
      if (!o.struck && distance(o, p) <= a.r) {
        hurt(s, o.enraged ? Math.round(b.damage * 1.25) : b.damage, b.title, true)
        o.struck = true
      }
      if (o.timer <= 0) recover(o, 1.2)
      return
    }
    if (o.mode === 'warn') {
      if (o.leap) {
        const jump = o.leap
        const fraction = 1 - Math.max(0, o.timer) / o.duration
        const u = fraction * fraction * (3 - 2 * fraction)
        o.x = jump.x + (jump.ex - jump.x) * u
        o.y = jump.y + (jump.ey - jump.y) * u
      }
      if (o.timer <= 0) impact(s, o, b)
      return
    }
    if (o.mode === 'rest') {
      if (o.timer <= 0) {
        o.mode = 'seek'
        o.timer = 0.72
      }
      return
    }
    o.dir = p.x < o.x ? -1 : 1
    o.moving = false
    const range = o.kind === 'lavaKing' || o.kind === 'bogKing' ? 330 : 172
    if (d <= range && o.timer <= 0) {
      o.enraged = o.hp <= b.hp / 2
      aim(o, p, b)
      emit(s, 'warn', b.skill, o)
    } else if (d > 117) {
      const speed = o.hp <= b.hp / 2 ? 168 : 127
      move(o, ((p.x - o.x) * speed) / d, ((p.y - o.y) * speed) / d, dt)
    }
  }
  function dodge(s, x, y) {
    const p = s.player
    if (s.status !== 'playing' || p.dashCD > 0) return false
    if (!x && !y) {
      const foe = s.objects.find((o) => o.boss && o.mode !== 'idle')
      if (foe) {
        x = p.x - foe.x
        y = p.y - foe.y
        if (foe.mode === 'warn' && foe.kind === 'stagKing') {
          const tmp = x
          x = -y
          y = tmp
        }
        if (foe.kind === 'iceKing' && s.hazards.some((h) => h.type === 'ring' && h.delay > 0)) {
          x = -x
          y = -y
        }
      } else x = p.dir
    }
    if (!x && !y) x = p.dir
    const d = Math.hypot(x, y)
    Object.assign(p, { dashX: x / d, dashY: y / d, dash: 0.2, dashCD: kit.stats(s).dodge, guard: 0.36 })
    emit(s, 'dodge', '')
    return true
  }
  return { place, strike, update, fields, dodge }
}
if (typeof module !== 'undefined') module.exports = makeGuardians
