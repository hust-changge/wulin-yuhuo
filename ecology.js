'use strict'

function makeEcology(E, { spawn, move, rand, distance, emit, hurt, limitX, limitY }) {
  const { wildlife, zones, zoneAt } = E
  function initAnimal(s, o) {
    const animal = wildlife[o.kind]
    if (!animal) return
    Object.assign(o, {
      homeX: o.x,
      homeY: o.y,
      hit: 0,
      hp: animal.hp,
      cooldown: 0,
      aggro: 0,
      moving: false,
      timer: 1 + rand(s) * 2,
      angle: 0,
    })
  }
  function populate(s, old) {
    // 每处都有开阔的落脚点、首领活动场和必定出现的动物与资源。
    const fixed = [
      ['fox', -241, 47],
      ['hedgehog', 215, 82],
      ['fox', -713, 337],
      ['hedgehog', 742, -221],
      ['rabbit', 683, 344],
      ['fox', 107, -503],
      ['hedgehog', -371, 446],
    ]
    for (const id of ['meadow', 'dunes', 'marsh', 'frost']) {
      const z = zones[id],
        sign = id === 'marsh' ? -1 : 1
      const species = Object.keys(wildlife).filter((k) => wildlife[k].area === id)
      const places = [
        [-191, -90],
        [-303, 111],
        [54, 179],
        [-473, 270],
        [-555, -249],
        [458, 236],
        [571, -203],
        [-374, -306],
        [523, 337],
      ]
      for (let i = 0; i < places.length; i++) {
        const kind = species[i % species.length]
        let [dx, dy] = places[i]
        if (wildlife[kind].behavior === 'hunter' && i < 3) dx = -393 - i * 78
        fixed.push([kind, z.x + dx * sign, z.y + dy])
      }
      for (const [kind, dx, dy] of [
        [z.art, -116, 107],
        [z.art, 87, -143],
        [z.art, 398, 173],
        [z.tree, -346, -86],
        [z.tree, 482, -148],
        [z.tree, 28, -238],
        ['sticks', -305, 214],
        ['rock', 353, -203],
      ])
        fixed.push([kind, z.x + dx * sign, z.y + dy])
    }
    for (const [kind, x, y] of fixed) {
      // 迁移时保留原营地和已搭好的火堆。除动物外，相同位置不再补种。
      if (old && !wildlife[kind] && s.objects.some((o) => distance(o, { x, y }) < 68)) continue
      spawn(s, kind, x, y)
    }
    const landings = Object.values(zones)
    for (let x = -limitX + 64; x <= limitX - 56; x += 145) {
      for (let y = -limitY + 69; y <= limitY - 54; y += 139) {
        const px = x + Math.round(rand(s) * 80 - 40),
          py = y + Math.round(rand(s) * 76 - 38)
        if (Math.abs(px) < 673 && py > -350 && py < 506) continue
        const zone = zoneAt(px, py)
        if (old && zone === 'forest' && Math.abs(px) < 1575 && Math.abs(py) < 1050) continue
        if (rand(s) < 0.29) continue
        const pt = { x: px, y: py }
        if (landings.some((z) => Math.abs(py - z.y) < 198 && Math.abs(px - z.x) < 413)) continue
        if (s.objects.some((o) => distance(o, pt) < 99)) continue
        const pool = zones[zone].pool
        spawn(s, pool[Math.floor(rand(s) * pool.length)], px, py)
      }
    }
  }
  function roam(s, o, dt, warm) {
    const p = s.player,
      animal = wildlife[o.kind],
      d = distance(p, o)
    o.hit = Math.max(0, o.hit - dt)
    o.cooldown = Math.max(0, o.cooldown - dt)
    o.aggro = Math.max(0, o.aggro - dt)
    const dr = Math.hypot(o.x - o.homeX, o.y - o.homeY)
    if (d > 960 && dr < 225) {
      o.moving = false
      return
    }
    if (o.hit > 0) {
      o.moving = false
      return
    }
    const b = animal.behavior
    const hostile = ((b === 'hunter' && d < 175) || o.aggro > 0) && dr < 415
    if (hostile && !warm) {
      const dx = (p.x - o.x) / (d || 1),
        dy = (p.y - o.y) / (d || 1)
      if (d > 59) move(o, dx * animal.speed, dy * animal.speed, dt)
      else {
        o.moving = false
        if (o.cooldown <= 0) {
          hurt(s, animal.attack, '遭到' + animal.name + '袭击', true)
          o.cooldown = 1.6
        }
      }
      return
    }
    if (b === 'curl' && d < 98) {
      o.moving = false
      return
    }
    if (dr > 210 && (d > 166 || dr > 380)) {
      o.timer = 0.3
      move(o, ((o.homeX - o.x) * 85) / dr, ((o.homeY - o.y) * 85) / dr, dt)
      return
    }
    const flee = ((b === 'shy' || b === 'hop') && d < (o.kind === 'deer' ? 174 : 135)) || (hostile && warm)
    if (flee) {
      const bend = o.kind === 'fox' ? 0.55 * Math.sin(s.elapsed * 6) : 0
      const angle = Math.atan2(o.y - p.y, o.x - p.x) + bend
      const speed = b === 'hop' && Math.cos(s.elapsed * 9) < -0.15 ? 0 : animal.speed
      move(o, Math.cos(angle) * speed, Math.sin(angle) * speed, dt)
      o.timer = 0.18
    } else {
      o.timer -= dt
      if (o.timer <= 0) {
        o.moving = !o.moving
        o.timer = o.moving ? 0.54 + rand(s) * 0.55 : 1.5 + rand(s) * 3
        if (o.moving) o.angle = dr > 83 ? Math.atan2(o.homeY - o.y, o.homeX - o.x) : rand(s) * Math.PI * 2
      }
      if (o.moving)
        move(o, Math.cos(o.angle) * animal.speed * 0.42, Math.sin(o.angle) * animal.speed * 0.42, dt)
    }
  }
  function hit(s, o, amount) {
    const a = wildlife[o.kind]
    o.hp -= amount
    if (a.behavior === 'curl' && distance(o, s.player) < 78) hurt(s, a.attack, '刺猬的尖刺', true)
    if (o.hp > 0) {
      o.hit = 0.19
      o.aggro = a.behavior === 'guard' || a.behavior === 'hunter' ? 5 : 0
      emit(s, 'hit', '−' + amount, o)
      if (o.kind === 'wolf') {
        const d = Math.max(1, distance(o, s.player))
        move(o, (o.x - s.player.x) / d, (o.y - s.player.y) / d, 18)
      }
      return
    }
    if (o.kind !== 'wolf') s.regrowth.push({ kind: o.kind, x: o.homeX, y: o.homeY, at: s.elapsed + 144 })
    s.objects.splice(s.objects.indexOf(o), 1)
    s.hunted[o.kind] = (s.hunted[o.kind] || 0) + 1
    const note = []
    for (const key in a.loot) {
      s.items[key] += a.loot[key]
      note.push((E.materials[key] || '生肉') + ' +' + a.loot[key])
    }
    emit(s, 'gather', note.join('  '), o)
  }
  return { populate, initAnimal, roam, hit }
}
if (typeof module !== 'undefined') module.exports = makeEcology
