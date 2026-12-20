'use strict'

function createWoods(g, L) {
  const { c, images, sprite, icon, rect, poly, circle, glow, text } = g
  const terrain = (typeof module !== 'undefined' ? require('./terrain') : makeTerrain)(g, L)
  const sizes = {
    oak: [238, 233],
    willow: [264, 265],
    snowPine: [247, 300],
    cactus: [138, 175],
    blossom: [83, 76],
    rubyVein: [98, 93],
    reeds: [92, 95],
    iceVein: [114, 96],
    pine: [242, 332],
    fir: [164, 286],
    birch: [238, 280],
    deadTree: [160, 219],
    tent: [211, 177],
    fire: [111, 105],
    bush: [102, 90],
    rock: [113, 89],
    grass: [77, 77],
    mushroom: [61, 56],
    sticks: [82, 49],
    stump: [82, 64],
    rabbit: [45, 53],
    wolf: [119, 91],
    fern: [56, 45],
  }
  const labels = {
    oak: '花橡树',
    willow: '沼柳',
    snowPine: '雪松',
    cactus: '仙人掌',
    blossom: '野花丛',
    rubyVein: '赤晶矿',
    reeds: '芦苇丛',
    iceVein: '寒晶矿',
    pine: '松树',
    fir: '冷杉',
    birch: '白桦',
    deadTree: '枯树',
    tent: '帐篷',
    fire: '营火',
    bush: '浆果丛',
    rock: '岩石',
    grass: '草丛',
    mushroom: '蘑菇',
    sticks: '树枝',
    stump: '树桩',
    rabbit: '野兔',
    wolf: '灰狼',
  }
  for (const k in L.wildlife) {
    sizes[k] = L.wildlife[k].size
    labels[k] = L.wildlife[k].name
  }
  for (const k in L.bossData) {
    sizes[k] = L.bossData[k].size
    labels[k] = L.bossData[k].title
  }
  const TAU = Math.PI * 2
  const sin = Math.sin
  const clamp = (x) => Math.max(0, Math.min(1, x))
  const noise = (n) => {
    const q = sin(n * 12.9898 + 7.9) * 43758.54
    return q - Math.floor(q)
  }
  let boxes = [],
    camera
  const border = terrain.border
  function shade(x, y, w, h, alpha) {
    c.save()
    c.translate(x, y)
    c.scale(1, h / w)
    glow(0, 0, w, 'rgba(25,17,9,' + alpha + ')', 'rgba(34,21,9,' + alpha * 0.56 + ')', 'rgba(33,22,7,0)')
    c.restore()
  }
  function warning(a, progress, danger) {
    c.save()
    const warm = danger === 'ember',
      poison = danger === 'poison',
      cold = danger === 'ring'
    const color = poison ? '#cc63ef' : warm ? '#ff9e45' : cold ? '#82e4ff' : '#ff6347'
    const fill = poison
      ? 'rgba(92,26,119,.59)'
      : warm
        ? 'rgba(179,54,4,.46)'
        : cold
          ? 'rgba(106,175,227,.52)'
          : 'rgba(185,27,12,.36)'
    if (a.shape === 'line') {
      const dx = a.ex - a.x,
        dy = a.ey - a.y,
        d = Math.hypot(dx, dy)
      c.translate(a.x, a.y)
      c.rotate(Math.atan2(dy, dx))
      c.beginPath()
      c.arc(0, 0, a.r, TAU * 0.25, TAU * 0.75)
      c.arc(d, 0, a.r, -TAU * 0.25, TAU * 0.25)
      c.closePath()
      c.fillStyle = fill
      c.fill()
      c.lineWidth = 3
      c.strokeStyle = '#ffcc9d'
      c.stroke()
      for (let i = 0; i < 4; i++) {
        const x = ((i + progress) * d) / 4
        poly([x - 22, -21, x, 0, x - 22, 21], null, 'rgba(255,203,148,.92)', 5)
      }
    } else if (a.inner) {
      circle(a.x, a.y, (a.inner + a.r) * 0.5, null, fill, a.r - a.inner)
      circle(a.x, a.y, a.r, null, '#ffe9dd', 2)
      circle(a.x, a.y, a.inner, null, '#b9f9ff', 3)
      circle(a.x, a.y, a.r - (a.r - a.inner) * progress, null, color, 5)
    } else {
      circle(a.x, a.y, a.r, fill, color, 3)
      if (!danger || danger === 'burst') circle(a.x, a.y, a.r * progress, null, '#fff6d6', 3)
      else
        for (let i = 0; i < 8; i++) {
          const t = progress * TAU + i
          const r = a.r * (0.22 + noise(i) * 0.61)
          circle(a.x + Math.cos(t) * r, a.y + Math.sin(t) * r, 4 + Math.sin(t) * 2, color)
        }
    }
    c.restore()
  }
  // 技能落地时，碎冰、火星和毒液只在真正命中的范围内飞溅。
  function impact(h, progress) {
    const frost = h.source === 'iceKing',
      poison = h.source === 'bogKing'
    const count = frost ? 20 : poison ? 15 : 10
    const lift = 4 * progress * (1 - progress)
    for (let i = 0; i < count; i++) {
      const a = ((i + noise(i) * 0.5) * TAU) / count
      const min = h.inner || 0
      const r = min + (h.r - min) * (0.45 + 0.5 * noise(i + 9)) * Math.sqrt(progress)
      const x = h.x + r * Math.cos(a),
        y = h.y + r * sin(a)
      const b = (13 + noise(i + 45) * 24) * lift
      if (frost) {
        const w = 3.5 + 6 * noise(i)
        poly([x - w, y - 1, x - 3, y - b, x + w, y - 3, x + 1, y + 3], '#a5edff', '#4d8db0', 1)
        poly([x - w, y - 1, x - 3, y - b, x + 1, y + 3], '#f5ffff')
      } else if (poison) {
        circle(x, y - b, 4 + 3 * noise(i), '#ae61cf', '#50235f', 1)
        circle(x - 1, y - b - 2, 1.8, '#fde2ff')
      } else {
        poly(
          [x - 3, y - b * 0.7, x + 3, y - b * 1.5, x + 5, y - b * 0.8, x, y - b * 0.53],
          '#ffdc68',
          '#b83f05',
          1
        )
      }
    }
  }
  function telegraphs(s, t, visible) {
    for (const h of s.hazards) {
      if (h.delay > 0) warning(h, 1 - h.delay / h.warning, 'ring')
      else {
        c.save()
        c.globalAlpha = Math.min(1, h.left / 0.35)
        const fraction = 1 - h.left / h.duration
        warning(h, fraction, h.type)
        if (h.type === 'burst' || h.type === 'ring') impact(h, fraction)
        c.restore()
      }
    }
    for (const o of visible)
      if (o.boss) {
        if (o.mode === 'warn' || o.mode === 'charge')
          for (const a of o.plan) warning(a, o.mode === 'warn' ? 1 - o.timer / o.duration : 1)
        if (o.mode === 'charge') {
          const a = o.plan[0]
          c.save()
          c.translate(o.x, o.y - 48)
          c.rotate(Math.atan2(a.ey - a.y, a.ex - a.x))
          for (let i = 0; i < 12; i++) {
            const pos = (o.timer * 4 + noise(i)) % 1
            const x = -38 - pos * 126,
              y = (noise(i + 56) - 0.5) * 112
            poly([x - 20, y + 3, x + 3, y - 3, x + 19, y, x, y + 4], i % 2 ? '#ffd59a' : '#ffc1db')
          }
          c.restore()
        }
        c.save()
        c.translate(o.x, o.y)
        c.scale(1, 0.49)
        const color = L.bossData[o.kind].color
        circle(0, 0, 118 + sin(t * 3) * 3, null, color, 2.4)
        circle(0, 0, 108, null, color, 1)
        for (let i = 0; i < 12; i++) {
          c.rotate(TAU / 12)
          poly([-5, 116, 0, 131, 5, 116, 0, 108], color)
        }
        c.restore()
      }
  }
  function sparks(x, y, t, n) {
    for (let j = 0; j < n; j++) {
      const q = (t * (0.56 + noise(j) * 0.32) + noise(j + 33)) % 1
      const dx = sin(q * 6 + j) * 11 + sin(j * 31) * 20 + q * 15
      circle(x + dx, y - q * 100, 1.1 + noise(j) * 1.7, 'rgba(255,230,123,' + (1 - q) + ')')
    }
  }
  // 以出手方向绘制短暂轨迹。直刺与弧形斩击共用实际攻击的时间和目标。
  function swing(p, visible) {
    if (!p.swing || p.action !== 'attack' || p.actionTime <= 0) return
    const enemy = visible.find((o) => o.id === p.target)
    const dx = enemy ? enemy.x - p.x : p.dir * 95
    const dy = enemy ? enemy.y - p.y : 0
    const distance = Math.min(144, Math.max(62, Math.hypot(dx, dy)))
    const progress = clamp(1 - p.actionTime / 0.3)
    const sweep = sin(progress * Math.PI)
    const ice = p.swing === 'frostAxe',
      spear = p.swing === 'spear'
    const color = ice ? '#77d9ff' : spear ? '#ffdf90' : '#ff8338'
    c.save()
    c.translate(p.x, p.y - 55)
    c.rotate(Math.atan2(dy, dx))
    c.globalAlpha = sweep * 0.88
    const r = distance * 0.81
    if (spear) {
      const x = 48 + (distance - 26) * sweep
      poly([28, 0, x - 22, -6, x, 0, x - 22, 6], color)
      poly([34, 0, x - 16, -2, x, 0, x - 16, 2], '#fffce1')
    } else {
      const end = (progress - 0.15) * 1.92
      const width = ice ? 13 : 8
      c.scale(1, p.dir)
      for (let i = 0; i < 9; i++) {
        const a = end - (9 - i) * 0.175
        c.beginPath()
        c.arc(0, 0, r, a, a + 0.2)
        c.strokeStyle = color
        c.lineWidth = (width * (i + 1)) / 9
        c.stroke()
      }
      c.beginPath()
      c.arc(0, 0, r + width * 0.26, end - 1.28, end)
      c.strokeStyle = '#fffae6'
      c.lineWidth = 2.4
      c.stroke()
    }
    if (progress > 0.29) {
      const t = (progress - 0.29) / 0.71
      c.translate(distance, 0)
      for (let i = 0; i < 7; i++) {
        c.rotate(TAU / 7)
        const x = t * (18 + noise(i) * 30)
        poly([x, 0, x + 12, 2, x + 21, 0, x + 13, -2], i % 2 ? '#fff7c0' : color)
      }
    }
    c.restore()
  }
  function hero(s, t) {
    const p = s.player
    const a = p.actionTime > 0 ? sin((p.actionTime / 0.3) * Math.PI) : 0
    const move = p.moving,
      dir = p.dir,
      bounce = move ? Math.abs(sin(t * 12)) * 8 : sin(t * 3) * 1.5
    const walkFrame = Math.floor(t * 6) % 2
    const key = !move ? 'idle' : p.north ? 'back' : walkFrame ? 'run' : 'stride'
    const x = p.x,
      y = p.y
    if (p.dash > 0) {
      for (let i = 1; i <= 5; i++)
        glow(
          x - p.dashX * 18 * i,
          y - 46 - p.dashY * 18 * i,
          50 - i * 4,
          'rgba(119,237,255,.48)',
          'rgba(149,242,251,0)'
        )
    }
    shade(x + 6, y, 63, 16, 0.72)
    c.save()
    c.translate(x, y - bounce)
    c.scale(dir, 1)
    c.rotate(0.15 * a + (move ? 0.055 : 0))
    if (p.hit > 0 && Math.floor(p.hit * 22) % 2) c.globalAlpha = 0.54
    g.costume(s, key, a)
    if (p.torch > 0) {
      sprite('i_torch', 42, -68, 53, 81)
      glow(55, -95, 67, '#fff9a6', 'rgba(255,186,48,.34)', 'rgba(255,115,9,0)')
      sparks(53, -92, t, 7)
    }
    c.restore()
  }
  function prop(o, p, t, focus) {
    const k = o.kind,
      x = o.x,
      y = o.y
    const tree = sizes[k][1] > 190 && !o.boss
    const scale = tree ? 0.89 + noise(o.id) * 0.25 : 1
    const w = sizes[k][0] * scale,
      h = sizes[k][1] * scale
    const foot = k === 'fire' ? 0.17 : k === 'tent' ? 0.11 : tree ? 0.056 : 0.1
    const active = o.id === p.target && p.actionTime > 0
    const bob =
      (o.moving ? Math.abs(sin(t * 10)) * 7 : 0) + (active ? sin((p.actionTime / 0.3) * Math.PI) * 5 : 0)
    const lift =
      o.boss && o.kind === 'bogKing' && o.mode === 'warn' ? 105 * sin((Math.PI * o.timer) / o.duration) : 0
    const mid = y - (0.5 - foot) * h - bob - lift - (o.boss ? sin(t * 2) * 2 : 0)
    if (o.id > 0) boxes.push({ x, y, mid, w, h, o })
    c.save()
    if (focus === o.id) {
      c.save()
      c.translate(x, y)
      c.scale(1, 0.34)
      circle(0, 0, w * 0.43, 'rgba(255,211,99,.25)', '#ffe398', 4)
      c.restore()
    }
    if (o.id < 0) c.globalAlpha = 0.75
    else if (y > p.y + 4 && Math.abs(x - p.x) < w * 0.45 + 26 && y - p.y < h * 0.89 && h > 68)
      c.globalAlpha = 0.42
    else if (o.hit > 0) c.globalAlpha = 0.6
    if (o.boss) {
      const b = L.bossData[k]
      if (o.mode === 'warn') glow(x, mid, 156, 'rgba(255,88,46,.66)', 'rgba(248,106,41,0)')
      sprite(k, x, mid, w, h, o.dir < 0)
      if (o.mode === 'idle') {
        const y0 = y - h + 3
        rect(x - 72, y0 - 16, 144, 32, 13, '#362013', b.color, 1.7)
        text('挑战 · ' + b.title, x, y0, 17, '#ffeab8')
      }
    } else if (k === 'fire') {
      if (o.fuel > 0) {
        const pulse = sin(t * 13) + sin(t * 9.2)
        glow(x, y - 12, 157 + pulse * 5, 'rgba(255,228,94,.79)', 'rgba(255,135,22,.26)', 'rgba(255,149,32,0)')
        sprite('fire', x, mid - pulse, w, h + pulse * 2)
        glow(x, y - 38, 50, 'rgba(255,247,142,.48)', 'rgba(255,198,62,0)')
        sparks(x, y - 54, t, 18)
      } else sprite('ashes', x, y - 15, w, 60)
    } else if (tree) {
      c.translate(x, y)
      c.rotate(sin(t * 1.6 + o.id) * 0.006 + (active ? sin(p.actionTime * 36) * 0.05 : 0))
      sprite(k, 0, mid - y, w, h, o.id % 3 === 0)
    } else {
      sprite(k, x, mid, w, h, o.dir < 0)
      if (k === 'tent') glow(x + w * 0.19, y - 82, 25, 'rgba(255,235,107,.79)', 'rgba(255,154,59,0)')
      if (L.wildlife[k] && o.hp < L.wildlife[k].hp) {
        rect(x - 25, y - h - 4, 50, 6, 3, '#211b19')
        rect(x - 24, y - h - 3, (48 * o.hp) / L.wildlife[k].hp, 4, 2, '#f45643')
      }
    }
    c.restore()
  }
  function atmosphere(ui, w, h, night, dusk) {
    const t = ui.clock
    c.save()
    if (dusk > 0) {
      c.fillStyle = 'rgba(190,67,19,' + 0.25 * dusk + ')'
      c.fillRect(0, 0, w, h)
    }
    if (night > 0) {
      const p = ui.state.player
      const lit = ui.state.objects.filter((o) => o.kind === 'fire' && o.fuel > 0)
      if (p.torch > 0) lit.push(p)
      lit.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))
      const source = lit[0] || p
      const x = w * 0.5 + (source.x - camera.cx) * camera.z
      const y = h * 0.5 + (source.y - camera.cy - 28) * camera.z
      const r = (lit.length ? 405 : 180) * camera.z
      const tint = c.createRadialGradient(x, y, 0, x, y, r)
      tint.addColorStop(0, 'rgba(18,24,52,' + night * (lit.length ? 0.02 : 0.33) + ')')
      tint.addColorStop(0.43, 'rgba(19,27,59,' + night * (lit.length ? 0.33 : 0.7) + ')')
      tint.addColorStop(1, 'rgba(11,20,47,' + night * 0.82 + ')')
      c.fillStyle = tint
      c.fillRect(0, 0, w, h)
      for (const o of lit) {
        const xx = w / 2 + (o.x - camera.cx) * camera.z,
          yy = h / 2 + (o.y - camera.cy - 44) * camera.z
        if (xx < -300 || yy < -300 || xx > w + 300 || yy > h + 300) continue
        glow(
          xx,
          yy,
          (217 + sin(t * 9) * 6) * camera.z,
          'rgba(255,178,40,' + 0.32 * night + ')',
          'rgba(255,157,34,0)'
        )
      }
    }
    if (night < 0.7) {
      c.globalAlpha = (1 - night) * 0.068
      for (let i = 0; i < 5; i++) {
        const x = w * (0.09 + i * 0.057) + sin(t * 0.28 + i) * 17,
          dx = 310 + sin(i) * 50
        const ray = c.createLinearGradient(0, 0, 0, h * 0.73)
        ray.addColorStop(0, '#fff8cf')
        ray.addColorStop(1, 'rgba(255,244,172,0)')
        poly([x, 0, x + 12 + i * 6, 0, x + dx + 172, h * 0.8, x + dx, h * 0.8], ray)
      }
      c.globalAlpha = 1
    }
    const autumn = L.phase(ui.state).index === 2
    const leafy = ['forest', 'meadow'].includes(ui.state.region)
    for (let i = 0; i < (night > 0.4 ? 46 : autumn && leafy ? 54 : 23); i++) {
      const rate = 0.3 + noise(i) * 0.8
      const x = ((((noise(i + 80) * w + t * rate * 15 - camera.cx * 0.28) % (w + 40)) + w + 40) % (w + 40)) - 20
      const y = ((((noise(i + 472) * h + t * rate * 8 - camera.cy * 0.28) % (h + 40)) + h + 40) % (h + 40)) - 20
      c.globalAlpha = 0.46 + sin(t * rate * 3 + i) * 0.4
      if (autumn && leafy && i % 3 === 0 && night < 0.5) {
        c.save()
        c.translate(x, y)
        c.rotate(t * rate * 2 + i)
        poly([-6, 1, 0, -2, 6, 0, 1, 3], i % 2 ? '#a44c12' : '#f3c24c', '#814218', 0.65)
        c.restore()
      } else {
        if (night > 0.4) glow(x, y, 9, '#edffa0', 'rgba(222,252,146,0)')
        circle(x, y, 1 + noise(34 + i) * 1.5, '#fffcad')
      }
    }
    c.globalAlpha = 1
    c.translate(w / 2, h / 2)
    c.scale(w, h)
    const vignette = c.createRadialGradient(0, 0, 0.12, 0, 0, 0.72)
    vignette.addColorStop(0, 'rgba(21,22,9,0)')
    vignette.addColorStop(0.53, 'rgba(17,28,20,.12)')
    vignette.addColorStop(1, ui.state.player.hit > 0 ? 'rgba(161,17,8,.85)' : 'rgba(8,19,17,.82)')
    c.fillStyle = vignette
    c.fillRect(-0.5, -0.5, 1, 1)
    c.restore()
  }
  function draw(ui) {
    const { w, h, z } = ui.view,
      s = ui.state,
      p = s.player,
      t = ui.clock
    const cx = p.x,
      cy = p.y - 35
    const shake = p.hit * 9
    camera = { cx, cy, z, w, h }
    const time = L.phase(s).time
    const night = clamp((time - 68) / 13) * clamp((110 - time) / 6)
    const dusk = clamp((time - 56) / 10) * clamp((82 - time) / 10)
    c.save()
    c.translate(w / 2 + sin(70 * t) * shake, h / 2 + sin(81 * t) * shake)
    c.scale(z, z)
    c.translate(-cx, -cy)
    terrain.floor(cx, cy, w / z + 24, h / z + 24, shade)
    const all = s.objects
      .concat(border)
      .filter(
        (o) => Math.abs(cx - o.x) < w / z / 2 + 172 && o.y > cy - h / z / 2 - 70 && o.y < cy + h / z / 2 + 380
      )
    for (const o of all) {
      const [ow, oh] = sizes[o.kind]
      if ((oh > 190 && !o.boss && o.kind !== 'snowPine') || o.kind === 'bush') {
        glow(o.x, o.y, ow * 1.12, 'rgba(26,63,32,.49)', 'rgba(47,83,34,.29)', 'rgba(48,86,32,0)')
      }
      if (oh > 150) shade(o.x + 35, o.y + 13, ow * 0.84, ow * 0.27, 0.55)
      shade(o.x + 6, o.y, ow * 0.65, ow * 0.155, 0.68)
    }
    const go = ui.destination
    if (go && !go.id) {
      c.save()
      c.translate(go.x, go.y)
      c.scale(1, 0.55)
      circle(0, 0, 18 + sin(t * 8) * 3, null, '#fff4bc', 3)
      circle(0, 0, 5, '#fff4bc')
      c.restore()
    }
    telegraphs(s, t, all)
    all.push(p)
    // 同一条地面线上优先看清主角，避免与冲锋、跃击的首领重叠。
    const depth = (o) => (o === p ? o.y + 5 : o.y)
    all.sort((a, b) => depth(a) - depth(b))
    boxes = []
    const focus = (go && go.id) || ui.hoverId
    for (const o of all) {
      if (o === p) hero(s, t)
      else prop(o, p, t, focus)
    }
    swing(p, all)
    // 可探索范围外的树只作远景，用雾标出林地边界。
    for (const side of [-1, 1]) {
      const x = side * L.LIMIT_X,
        y = side * L.LIMIT_Y
      if (side * cx + w / z / 2 > L.LIMIT_X) {
        const fog = c.createLinearGradient(x, 0, x + side * 190, 0)
        fog.addColorStop(0, 'rgba(25,42,42,0)')
        fog.addColorStop(1, 'rgba(25,42,42,.89)')
        c.fillStyle = fog
        c.fillRect(x, cy - h / z, (side * w) / z, (h * 2) / z)
      }
      if (side * cy + h / z / 2 > L.LIMIT_Y) {
        const fog = c.createLinearGradient(0, y, 0, y + side * 170)
        fog.addColorStop(0, 'rgba(25,42,42,0)')
        fog.addColorStop(1, 'rgba(25,42,42,.89)')
        c.fillStyle = fog
        c.fillRect(cx - w / z, y, (w * 2) / z, (side * h) / z)
      }
    }
    c.restore()
    atmosphere(ui, w, h, night, dusk)
    terrain.weather(s, t, w, h)
    c.save()
    c.translate(w / 2, h / 2)
    c.scale(z, z)
    c.translate(-cx, -cy)
    for (const b of boxes) {
      const o = b.o
      if (o.kind === 'fire' && o.fuel > 0) {
        const y = b.y + 31
        rect(o.x - 34, y, 68, 8, 4, '#2d1c12', '#b78c52', 1.2)
        rect(o.x - 32, y + 2, (64 * o.fuel) / L.FIRE_MAX, 4, 2, '#ffb540')
      }
      if (o.id === focus && !ui.panel && !o.boss) {
        const y = b.y + Math.max(30, b.h * 0.18) + (o.kind === 'fire' ? 32 : 0)
        const name = o.kind === 'fire' && o.fuel > 0 ? '营火  ' + Math.ceil(o.fuel) + '秒' : labels[o.kind]
        text(name, b.x, y, 20, '#fff2c6', 'center', '#302014')
      }
    }
    for (const m of ui.floats) {
      c.globalAlpha = clamp(m.ttl * 2.3)
      text(
        m.text,
        m.x,
        m.y - 72 - (1.15 - m.ttl) * 45,
        m.received ? 28 : 24,
        m.received ? '#ff695a' : m.red ? '#ffe1a0' : '#fff2b6',
        'center',
        m.received ? '#401215' : '#392113'
      )
    }
    c.restore()
  }
  function point(x, y) {
    if (!camera) return null
    const { cx, cy, z, w, h } = camera
    const a = cx + (x - w / 2) / z,
      b = cy + (y - h / 2) / z
    for (let j = boxes.length - 1; j >= 0; j--) {
      const box = boxes[j],
        dx = Math.abs(a - box.x),
        dy = Math.abs(b - box.mid)
      const rx = Math.max(34, box.w * 0.54),
        ry = Math.max(34, box.h * 0.55)
      if (box.o.boss && box.o.mode === 'idle' && dx < 80 && Math.abs(b - box.y + box.h - 3) < 24) return box.o
      if (dx > rx || dy > ry) continue
      if (box.o.boss) return box.o
      if (box.h > 180) {
        const level = (b - box.mid) / box.h
        const width = level > 0.29 ? 0.31 : Math.min(1, 1.36 * (0.62 + level))
        if (dx < rx * width) return box.o
      } else if ((dx / rx) ** 2 + (dy / ry) ** 2 < 1.04) return box.o
    }
    return { x: Math.max(-L.LIMIT_X, Math.min(L.LIMIT_X, a)), y: Math.max(-L.LIMIT_Y, Math.min(L.LIMIT_Y, b)) }
  }
  return { draw, point }
}
if (typeof module !== 'undefined') module.exports = createWoods
