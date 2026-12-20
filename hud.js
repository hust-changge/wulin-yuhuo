'use strict'

function createHud(g, L) {
  const { c, icon, sprite, rect, circle, poly, grad, glow, text } = g
  const dark = '#211811',
    gold = '#e1b873',
    cream = '#fff0ca',
    cream2 = '#f3d29a',
    ink = '#422917'
  const TAU = Math.PI * 2
  const names = ['axe', 'wood', 'stone', 'grass', 'berry', 'mushroom', 'torch', 'spear', 'meat', 'meal']
  const inventoryNames = {
    wood: '靠近营火可以添柴',
    stone: '生火和制作工具的材料',
    grass: '制作火把、营火和石矛',
    berry: '食用恢复 15 饱食',
    mushroom: '食用恢复 12 饱食',
    meal: '食用恢复 48 饱食和 20 生命',
    meat: '靠近营火烤熟食用，恢复 32 饱食和 12 生命',
    torch: '照明取暖，驱散狼群 38 秒',
  }
  const actionIcons = {
    添柴: 'i_wood',
    生火: 'i_fire',
    砍伐: 'i_axe',
    狩猎: 'i_spear',
    攻击: 'i_spear',
    休息: 'tent',
  }
  const journal = (typeof module !== 'undefined' ? require('./journal') : makeJournal)(g, L, {
    button,
    frame,
    area,
    diamond,
  })
  const inventory = names.concat(Object.keys(L.materials))
  Object.assign(inventoryNames, {
    flower: '食用恢复 15 生命，也能制作疾风靴',
    hide: '狩猎获得，用于护甲和武器',
    ice: '开采雪岭寒晶矿，可制寒晶斧或霜绒裘',
    reed: '采自沼泽，可制靴子和霜绒裘',
    ruby: '采自赤砂峡，可锻造赤晶剑',
  })
  let hits = []
  function area(id, x, y, w, h) {
    hits.push({ id, x, y, w, h })
  }
  function around(id, x, y, r) {
    area(id, x - r, y - r, 2 * r, 2 * r)
  }
  function hit(x, y) {
    for (let i = hits.length - 1; i >= 0; i--) {
      const b = hits[i]
      if (x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h) return b.id
    }
    return ''
  }
  function arc(x, y, r, start, end, color, width) {
    if (end - start < 0.001) return
    c.beginPath()
    c.arc(x, y, r, start, end)
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  function diamond(x, y, r, fill, stroke) {
    poly([x - r, y, x, y - r, x + r, y, x, y + r], fill, stroke, 1.5)
  }
  function rim(x, y, r, bright, focus) {
    circle(x, y + 3, r + 2, 'rgba(24,14,9,.52)')
    circle(x, y, r + 1, dark, '#180f09', 2.2)
    circle(
      x,
      y,
      r - 1,
      grad(y - r, r * 2, focus ? '#fff7bd' : '#ffe3a1', '#a46d36', focus ? '#ffc45c' : '#69401e', '#e0a55d')
    )
    circle(
      x,
      y,
      r - 4.5,
      bright
        ? grad(y - r, 2 * r, '#ffdf88', '#c58134', '#71421c')
        : grad(y - r, 2 * r, '#59432d', '#37281b', '#241d16'),
      dark,
      2
    )
    circle(x, y, r - 7, null, bright ? '#ffe4a0' : '#906433', 1.4)
    arc(x, y, r - 2.1, 3.55, 5.45, '#fff1b5', 1.3)
    arc(x, y, r - 2.4, 0.56, 2.1, '#e5aa5e', 1)
  }
  function frame(x, y, w, h, inside, active) {
    rect(x, y + 4, w, h, 10, 'rgba(29,18,8,.48)')
    rect(
      x,
      y,
      w,
      h,
      10,
      grad(y, h, active ? '#fff5ab' : '#eeca88', active ? '#ffc44f' : '#8c532c', '#55331c', '#ce9050'),
      dark,
      3
    )
    rect(x + 4, y + 4, w - 8, h - 8, 7, inside || '#38291f', dark, 2)
    rect(x + 6, y + 6, w - 12, h - 12, 5, null, active ? '#ffdf87' : 'rgba(240,196,127,.45)', 1.4)
  }
  function badge(ui, key, x, y, r, art, label, bright) {
    c.save()
    const focus = ui.over === key || ui.pressed === key
    if (focus) glow(x, y, r + 17, '#ffd874', '#ffc65f', 'rgba(254,175,65,0)')
    rim(x, y, r, bright, focus)
    if (art) icon(art, x, y - (label ? r * 0.13 : 0), r * (label ? 1.13 : 1.22))
    if (key === 'dodge') {
      const left = ui.state.player.dashCD
      if (left > 0) {
        circle(x, y, r - 5, 'rgba(32,20,14,.65)')
        text(left.toFixed(1), x, y - 5, 22, cream)
      }
    }
    if (key === 'pause') {
      for (const i of [-1, 1]) rect(x + i * 6.6 - 4, y - 12, 8, 25, 2, '#ffe8b8', '#24170a', 1)
    }
    if (key === 'sound') {
      poly(
        [x - 15, y - 6, x - 9, y - 6, x + 1, y - 14, x + 1, y + 14, x - 9, y + 6, x - 15, y + 6],
        cream,
        dark,
        1
      )
      if (ui.muted) {
        for (const i of [1, -1]) poly([x + 6, y + 6 * i, x + 16, y - 6 * i], null, '#fa9c76', 3)
      } else for (const r of [9, 15]) arc(x, y, r, -0.78, 0.78, cream, 2.6)
    }
    if (label) text(label, x, y + r * 0.64, r > 50 ? 23 : 19, cream, 'center', dark)
    around(key, x, y, r + 3)
    c.restore()
  }
  function meters(ui, l, t, k) {
    const p = ui.state.player
    const list = [
      ['heart', p.hp, '#eb493c', '#ffa785'],
      ['drum', p.hunger, '#f7a830', '#ffe99d'],
      ['heat', p.warmth, '#46c0ca', '#b9fff4'],
    ]
    for (let i = 0; i < 3; i++) {
      const [art, n, base, hi] = list[i],
        x = l + (37 + i * 83) * k,
        y = t + 36 * k,
        r = 35 * k
      if (n < 23)
        glow(
          x,
          y,
          r + 12,
          '#fa6648',
          'rgba(244,36,12,' + (0.54 + 0.4 * Math.sin(ui.clock * 6)) + ')',
          'rgba(218,24,14,0)'
        )
      rim(x, y, r, false, false)
      const a = 2.12,
        b = TAU + 1.02
      arc(x, y, r - 7 * k, a, b, '#190f0a', 8 * k)
      arc(x, y, r - 7 * k, a, a + ((b - a) * n) / 100, base, 5.7 * k)
      arc(x, y, r - 5 * k, a, a + ((b - a) * n) / 100, hi, 1.25 * k)
      icon(art, x, y - 3 * k, 38 * k)
      const z = y + 26 * k
      rect(x - 23 * k, z - 10 * k, 46 * k, 21 * k, 6, grad(z - 11 * k, 22 * k, '#49321f', '#221b13'), dark, 2)
      text(Math.ceil(n), x, z, 18 * k, n < 23 ? '#ff936f' : cream, 'center', dark)
      around('stat' + i, x, y, r + 4)
    }
  }
  function day(ui, x, y, k) {
    const q = L.phase(ui.state),
      isNight = q.name === 'night'
    const color = isNight ? '#bcddff' : q.name === 'dusk' ? '#ffb777' : '#ffe28b'
    c.save()
    c.translate(x, y)
    c.scale(k, k)
    for (const side of [-1, 1]) {
      c.save()
      c.scale(side, 1)
      poly([78, -12, 142, -7, 123, 1, 134, 10, 83, 14], grad(-12, 26, '#825028', '#392315'), '#27160d', 2)
      poly([87, -8, 133, -5, 116, 1, 125, 7, 82, 10], null, '#cb9553', 1.3)
      c.restore()
    }
    const zone = L.zones[ui.state.region]
    rect(-78, 15, 174, 42, 10, '#32261c', '#b48442', 2)
    text(q.season.name + '季 · ' + zone.name, 9, 42, 17, zone.color, 'center', dark)
    frame(-101, -29, 213, 58, grad(-26, 51, '#654729', '#352316', '#2b2017'))
    diamond(99, 0, 4, gold, dark)
    rim(-76, 0, 40, false)
    const top = -Math.PI * 0.5
    for (const seg of [
      [0, 65, '#ffc454'],
      [65, 80, '#e0763e'],
      [80, 110, '#869db1'],
    ]) {
      arc(-76, 0, 32, top + (TAU * seg[0]) / 110 + 0.03, top + (TAU * seg[1]) / 110 - 0.03, seg[2], 5)
    }
    const a = top + q.progress * TAU
    diamond(-76 + 32 * Math.cos(a), 32 * Math.sin(a), 6, '#fffbe4', '#492916')
    icon(isNight ? 'moon' : 'sun', -76, 0, 47)
    text('第 ' + q.day + ' 天', 3, 0, q.day < 10 ? 22 : q.day < 100 ? 19 : 16, cream, 'center', dark, true)
    diamond(44, 0, 2.6, gold)
    text({ day: '白昼', dusk: '黄昏', night: '夜晚' }[q.name], 72, 1, 18, color, 'center', dark)
    c.restore()
    area('time', x - 117 * k, y - 40 * k, 230 * k, 74 * k)
    area('seasons', x - 85 * k, y + 34 * k, 183 * k, 21 * k)
  }
  function quest(ui, x, y, k) {
    const q = L.phase(ui.state),
      endless = q.day >= 4
    const w = 240 * k
    c.save()
    c.translate(x, y)
    c.scale(k, k)
    const fade = c.createLinearGradient(0, 0, 243, 0)
    fade.addColorStop(0, 'rgba(26,20,13,.86)')
    fade.addColorStop(0.77, 'rgba(36,24,13,.77)')
    fade.addColorStop(1, 'rgba(39,27,14,0)')
    poly([0, 1, 238, -2, 219, 4, 240, 9, 222, 15, 238, 19, 223, 26, 230, 34, 9, 38, -4, 33, 0, 17], fade)
    icon('book', 19, 18, 40)
    const wins = Object.keys(ui.state.slain).length
    text(endless ? (wins === 4 ? '四季征服' : '击败四季首领') : '度过三个夜晚', 48, 18, 18, cream, 'left', dark)
    text(
      endless ? (wins === 4 ? q.day - 1 + ' 夜' : wins + ' / 4') : q.day - 1 + ' / 3',
      184,
      18,
      18,
      '#ffd978',
      'center',
      dark
    )
    c.restore()
    area('help', x, y - 5, w, 44 * k)
    const s = ui.state,
      b = q.season
    const alive = s.objects.some((o) => o.boss)
    c.save()
    c.translate(x, y + 53 * k)
    c.scale(k, k)
    const fade2 = c.createLinearGradient(0, 0, 236, 0)
    fade2.addColorStop(0, 'rgba(35,21,13,.92)')
    fade2.addColorStop(0.81, 'rgba(33,22,14,.72)')
    fade2.addColorStop(1, 'rgba(32,18,9,0)')
    poly([8, 0, 227, 0, 206, 7, 234, 25, 209, 41, 222, 55, 8, 54], fade2)
    rim(25, 27, 31, false, false)
    icon(b.kind, 25, 26, 53)
    text(b.title, 65, 16, 19, cream, 'left', dark)
    text(alive ? '追踪首领  ›' : '本季已击败', 65, 39, 16, alive ? '#ffd578' : '#beed98', 'left', dark)
    c.restore()
    area('seasons', x - 3, y + 43 * k, 222 * k, 73 * k)
  }
  function joystick(ui, x, y, r) {
    const joy = ui.joy,
      dx = joy ? joy.dx : 0,
      dy = joy ? joy.dy : 0
    ui.stick = { x, y, r }
    c.save()
    c.globalAlpha = joy ? 0.98 : 0.76
    circle(x, y, r, 'rgba(40,31,20,.44)', 'rgba(33,24,14,.85)', 4)
    circle(x, y, r - 3, null, '#edd29e', 2)
    circle(x, y, r - 10, null, 'rgba(241,217,162,.46)', 1.4)
    circle(x, y, r * 0.59, 'rgba(28,23,16,.16)', 'rgba(241,218,170,.29)', 1.5)
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate(x, y)
      c.rotate((i * Math.PI) / 2)
      poly([-9, -r + 25, 0, -r + 11, 9, -r + 25, 0, -r + 22], '#ffe4ac', '#53351d', 1.3)
      c.restore()
    }
    const xx = x + dx * r * 0.55,
      yy = y + dy * r * 0.55,
      sz = r * 0.405
    circle(xx, yy + 4, sz + 1, 'rgba(33,24,13,.6)')
    circle(xx, yy, sz, grad(yy - sz, sz * 2, '#ffe3a7', '#ad7844', '#774829'), '#332215', 3)
    circle(xx, yy, sz - 3, null, '#f4ce8c', 2)
    circle(xx, yy, sz - 8, null, 'rgba(84,50,19,.6)', 1.6)
    diamond(xx, yy, 9, '#ecc892', '#82512c')
    c.restore()
    around('joy', x, y, r + 18)
  }
  function slot(ui, key, x, y, n, active, label) {
    const s = ui.state,
      amount = s.items[key],
      sel = !!key && active
    const color = sel
      ? grad(y - n / 2, n, '#c48739', '#74431c')
      : grad(y - n / 2, n, '#2e2017', '#523722', '#795336')
    rect(x - n / 2, y - n / 2, n, n, 6, color, sel ? '#ffdb79' : '#26170c', sel ? 3.4 : 2.6)
    rect(x - n / 2 + 3, y - n / 2 + 3, n - 6, n - 6, 4, null, sel ? '#f6ad44' : '#9d7040', 1.4)
    if (amount || label) {
      c.save()
      if (!amount) c.globalAlpha = 0.32
      icon('i_' + key, x, y - 2, n * 0.76)
      c.restore()
      if (s.durability[key]) {
        rect(x - n * 0.36, y + n * 0.33, n * 0.72, 6, 2, '#23190d')
        rect(
          x - n * 0.36 + 1,
          y + n * 0.33 + 1,
          ((n * 0.72 - 2) * s.durability[key]) / (key === 'axe' ? 8 : L.gear[key].life),
          4,
          2,
          '#a6d878'
        )
      } else
        text(
          amount,
          x + n * 0.42,
          y + n * 0.315,
          Math.round(n * 0.31),
          amount ? cream : '#d8b285',
          'right',
          dark
        )
    } else diamond(x, y, 4, '#936638', '#4f321b')
  }
  function strip(ui, x, y, k) {
    const items = ui.state.items
    const quick = names.filter((key) => items[key] > 0)
    if (ui.state.equipped.weapon && ui.state.equipped.weapon !== 'spear') quick.push(ui.state.equipped.weapon)
    if (items.flower) quick.push('flower')
    const count = 7,
      gap = 68 * k,
      w = count * gap + 24 * k
    ui.quick = quick.slice(0, count)
    frame(x - w / 2, y - 41 * k, w, 82 * k, grad(y - 38 * k, 76 * k, '#5e3e24', '#967045', '#4e311b'))
    for (let i = 0; i < count; i++) {
      const xx = x + (i - 3) * gap,
        key = quick[i]
      const id = key ? 'item:' + key : 'bag'
      slot(ui, key, xx, y, 61 * k, key === 'axe' || ui.over === id, false)
      around(id, xx, y, 33 * k)
      if (key && ui.over === id) {
        const extra = ui.state.durability[key] ? '  ·  耐久 ' + ui.state.durability[key] : ''
        text(L.names[key] + extra, xx, y - 64 * k, 20, cream, 'center', dark)
      }
    }
    for (const sign of [-1, 1]) {
      for (const d of [-1, 1])
        circle(x + sign * (w / 2 - 9 * k), y + d * 30 * k, 2 * k, '#ffe4a7', '#321e0f', 1)
    }
  }
  function base(ui) {
    const { w, h, left, right, top, bottom, menu, portrait } = ui.view
    const l = left + 22,
      t = top + 18,
      r = w - right - 24,
      b = h - bottom
    const k = portrait ? 0.94 : 1
    meters(ui, l, t, k)
    quest(ui, l + 3, t + 91 * k, k)
    day(ui, w / 2 + (portrait ? 137 : 0), t + 38, portrait ? 0.91 : 1)
    const ry = portrait ? t + 133 : Math.max(t + 34, menu + 35)
    badge(ui, 'bestiary', r - 251, ry, 32, 'deer')
    badge(ui, 'map', r - 177, ry, 32, 'map')
    badge(ui, 'sound', r - 104, ry, 31)
    badge(ui, 'pause', r - 32, ry, 31)
    const q = ui.state.player
    if (q.torch > 0) {
      icon('i_torch', l + 20, t + 237, 41)
      text('火把  ' + Math.ceil(q.torch) + ' 秒', l + 46, t + 238, 19, cream, 'left', dark)
    }
    const bottomY = b - (portrait ? 220 : 123)
    const padX = left + (portrait ? 114 : 124)
    joystick(ui, padX, bottomY, portrait ? 84 : 82)
    const slim = !portrait && w - left - right < 1180
    const actionX = r - (portrait ? 77 : 82),
      actionY = bottomY + 10
    const s = ui.state
    const foe = s.objects.find((o) => o.boss && Math.hypot(o.x - q.x, o.y - q.y) < 540)
    const fighting = foe && foe.mode !== 'idle'
    const nearby = s.objects.some(
      (o) =>
        L.wildlife[o.kind] &&
        (o.aggro > 0 || o.kind === 'wolf' || L.wildlife[o.kind].behavior === 'hunter') &&
        Math.hypot(o.x - q.x, o.y - q.y) < 340
    )
    const verb = L.verb(s, L.target(s))
    const attack = ['攻击', '挑战', '狩猎'].includes(verb)
    const art = attack ? 'i_' + (s.equipped.weapon || 'spear') : actionIcons[verb] || 'hand'
    badge(ui, 'act', actionX, actionY, 66, art, verb, true)
    badge(ui, 'equipment', actionX + 34, actionY - 126, 46, 'i_leather', '装备')
    if (foe || nearby || q.dashCD > 0)
      badge(ui, 'dodge', actionX - 182, actionY - 104, 43, 'i_wing', '闪避', q.dashCD <= 0)
    badge(ui, 'craft', actionX - 74, actionY - 111, 46, 'hammer', '制作')
    badge(ui, 'bag', actionX - 130, actionY + 3, 46, 'bag', '背包')
    strip(ui, w / 2, b - (portrait ? 66 : 69), portrait ? 1.12 : slim ? 0.91 : 1.045)
    const dest = ui.destination
    if (fighting) {
      const b = L.bossData[foe.kind],
        yy = t + (portrait ? 232 : 126),
        xx = w / 2
      const width = portrait ? 332 : 375
      rect(xx - width / 2, yy - 12, width, 24, 10, '#241410', '#edc783', 2)
      rect(
        xx - width / 2 + 3,
        yy - 9,
        ((width - 6) * foe.hp) / b.hp,
        18,
        6,
        grad(yy - 9, 18, '#ff9955', '#a32226')
      )
      text(
        (foe.hp <= b.hp / 2 ? '狂暴 · ' : '') + b.title + '   ' + foe.hp + ' / ' + b.hp,
        xx,
        yy,
        17,
        cream,
        'center',
        dark
      )
      const ring = s.hazards.some((h) => h.type === 'ring' && h.delay > 0)
      const label = ring
        ? '震荡外环 · 回到内圈'
        : foe.mode === 'warn'
          ? b.skill + ' · 快闪避'
          : foe.mode === 'rest'
            ? s.equipped.weapon === 'frostAxe'
              ? '破绽 · 寒晶斧伤害 +30'
              : '破绽 · 反击'
            : ''
      if (label) text(label, xx, yy + 35, 20, '#ffdfa3', 'center', dark)
    } else if (dest && dest.label) {
      const target = dest.id ? s.objects.find((o) => o.id === dest.id) : dest
      if (target) {
        const dist = Math.ceil(Math.hypot(target.x - q.x, target.y - q.y) / 30)
        const x = w / 2,
          y = t + (portrait ? 231 : 135)
        rect(x - 128, y - 20, 256, 40, 14, 'rgba(30,22,14,.85)', gold, 1.3)
        text('前往' + dest.label + '  ' + dist + ' 米    ×', x, y, 18, cream)
        area('stop', x - 132, y - 25, 264, 50)
      }
    }
    if (
      !portrait &&
      !fighting &&
      !(dest && dest.label) &&
      !ui.over.startsWith('item:') &&
      (Math.abs(q.x) > w * 0.45 || Math.abs(q.y) > h * 0.44)
    ) {
      const a = Math.atan2(-q.y, -q.x),
        x = w / 2,
        y = h - 148
      rect(x - 80, y - 20, 160, 40, 20, 'rgba(35,23,15,.82)', '#dab479', 1.5)
      c.save()
      c.translate(x - 53, y)
      c.rotate(a)
      poly([13, 0, -8, -9, -4, 0, -8, 9], gold)
      c.restore()
      text('返回营地', x + 14, y, 18)
      area('home', x - 80, y - 20, 160, 40)
    }
  }
  function button(ui, key, x, y, w, str, accent, dim) {
    const hot = ui.over === key || ui.pressed === key
    const fill = dim
      ? '#796956'
      : accent
        ? grad(y - 25, 50, '#ffd989', '#e89c40', '#ac5a21')
        : grad(y - 26, 52, '#785234', '#4a2d19')
    frame(x - w / 2, y - 27, w, 54, fill, hot)
    text(str, x, y, 21, accent && !dim ? '#392010' : cream)
    area(key, x - w / 2, y - 27, w, 54)
  }
  function close(x, y) {
    rim(x, y, 23, false)
    for (const d of [-1, 1]) poly([x - 7, y - 7 * d, x + 7, y + 7 * d], null, cream, 3)
    around('close', x, y, 27)
  }
  function modal(ui) {
    const { w, h, top, bottom, portrait } = ui.view
    const type = ui.panel
    const page = ['craft', 'bag', 'help'].includes(type)
    const big = ['map', 'bestiary', 'seasons', 'equipment'].includes(type)
    const width = big ? (portrait ? 636 : 900) : page ? 650 : 510
    const height = big ? (portrait ? 790 : 558) : type === 'bag' ? 560 : page ? 500 : 390
    const yTop = portrait ? top : Math.max(top, ui.view.menu - 20)
    const k = Math.min(portrait ? 0.94 : 1.08, (w - 32) / width, (h - bottom - yTop - 50) / height)
    const ox = w / 2,
      oy = (h + yTop - bottom) / 2
    const s = ui.state,
      q = L.phase(s)
    const titles = {
      bag: '随身背包',
      craft: '野外制作',
      map: '雾林全图',
      seasons: '四季首领',
      bestiary: '动物图鉴',
      equipment: '随身装备',
      watch: '营地守夜',
      reward: s.reward && s.reward.complete ? '四季征服' : '首领战利品',
      help: '生存手记',
      pause: '旅途暂停',
      restart: '重新出发',
      dead: '火光熄灭',
      won: '长夜已尽',
    }
    const art = {
      craft: 'hammer',
      map: 'map',
      seasons: q.season.kind,
      bestiary: 'deer',
      equipment: 'i_leather',
      watch: 'i_fire',
      reward: s.reward ? 'i_' + L.bossData[s.reward.kind].prize : 'i_bud',
      bag: 'bag',
      help: 'book',
      pause: 'lamp',
      dead: 'ashes',
      won: 'sun',
      restart: 'i_fire',
    }
    c.fillStyle = 'rgba(14,16,14,.62)'
    c.fillRect(0, 0, w, h)
    hits = []
    c.save()
    c.translate(ox, oy)
    c.scale(k, k)
    frame(-width / 2, -height / 2, width, height, grad(-height / 2, height, '#62482e', '#382719', '#271c14'))
    rect(
      -width / 2 + 13,
      -height / 2 + 13,
      width - 26,
      height - 26,
      6,
      grad(-height / 2, height, '#f2ce8d', '#ffe9b9', '#dbb476'),
      dark,
      2
    )
    rect(-width / 2 + 21, -height / 2 + 21, width - 42, height - 42, 4, null, '#ad7a3d', 1.3)
    for (const side of [-1, 1])
      for (const d of [-1, 1]) diamond(side * (width / 2 - 22), d * (height / 2 - 22), 7, '#ebb960', '#704626')
    const titleY = -height / 2 + 18
    frame(-137, titleY - 31, 274, 62, grad(titleY - 30, 60, '#705031', '#332117'))
    icon(art[type], -94, titleY, 47)
    text(titles[type], 16, titleY, 28, cream, 'center', dark, true)
    area('block', -width / 2, -height / 2, width, height)
    if (type !== 'dead' && type !== 'won') close(width / 2 - 32, titleY + 12)
    if (journal[type]) journal[type](ui, portrait)
    else if (type === 'craft') {
      const selected = ui.selected
      for (let i = 0; i < L.recipes.length; i++) {
        const r = L.recipes[i],
          y = -145 + i * 70
        const active = r.key === selected
        rect(
          -276,
          y - 31,
          165,
          62,
          8,
          active ? '#865126' : 'rgba(145,85,33,.13)',
          active ? '#603611' : '#bc9050',
          2
        )
        icon('i_' + r.key, -237, y, 49)
        text(r.name, -164, y, 22, active ? cream : ink)
        if (!L.canCraft(s, r.key)) diamond(-121, y, 4, '#ffce66', '#8c511c')
        area('select:' + r.key, -276, y - 32, 165, 64)
      }
      const r = L.recipes.find((item) => item.key === selected)
      const why = L.canCraft(s, selected)
      icon('i_' + r.key, 86, -125, 93)
      text(r.name, 86, -51, 29, ink)
      text(r.desc, 86, -11, 18, ink)
      const parts = Object.keys(r.cost)
      const missing = parts.find((id) => s.items[id] < r.cost[id])
      parts.forEach((id, i) => {
        const x = 86 + (i - (parts.length - 1) / 2) * 114
        if (s.items[id] < r.cost[id]) area('source:' + id, x - 53, 23, 106, 87)
        icon('i_' + id, x, 46, 45)
        text(
          L.names[id] + ' ' + s.items[id] + '/' + r.cost[id],
          x,
          90,
          17,
          s.items[id] >= r.cost[id] ? ink : '#a83c20'
        )
      })
      const seek = missing && why.startsWith('还缺')
      button(
        ui,
        seek ? 'source:' + missing : 'make',
        86,
        158,
        242,
        seek ? '寻找' + L.names[missing] : why || '制作' + r.name,
        true,
        !!why && !seek
      )
      button(ui, 'equipment', -194, 195, 162, '更多装备')
      text('金点表示可以制作', 86, 206, 16, '#704825')
    } else if (type === 'bag') {
      inventory.forEach((id, i) => {
        const x = ((i % 5) - 2) * 110,
          y = -173 + Math.floor(i / 5) * 104
        slot(ui, id, x, y, 67, ui.selected === id, true)
        text(L.names[id], x, y + 48, 18, ink)
        area('select:' + id, x - 51, y - 40, 102, 100)
      })
      const key = ui.selected
      const material = ['stone', 'grass', 'reed', 'hide', 'ice', 'ruby'].includes(key)
      const msg =
        key === 'axe'
          ? s.items.axe
            ? '伐木工具 · 剩余耐久 ' + s.durability.axe
            : '制作石斧才能伐木'
          : key === 'spear'
            ? s.items.spear
              ? (s.equipped.weapon === key ? '穿戴中' : '未穿戴') + ' · 耐久 ' + s.durability.spear
              : '可在装备页制作'
            : inventoryNames[key]
      text(msg, 0, 124, 19, ink)
      const label =
        key === 'wood'
          ? '添柴'
          : key === 'torch'
            ? '点燃火把'
            : key === 'meat'
              ? '烤熟食用'
              : '食用' + L.names[key]
      const usable = !material && key !== 'axe' && key !== 'spear' && s.items[key] > 0
      button(ui, 'equipment', -119, 197, 180, '装备')
      const find = material || (!usable && ['wood', 'berry', 'mushroom', 'flower'].includes(key))
      const buttonId = usable
        ? 'consume'
        : find
          ? 'source:' + key
          : key === 'spear'
            ? 'showgear:spear'
            : 'craft'
      button(
        ui,
        buttonId,
        98,
        197,
        216,
        usable ? label : find ? '寻找' + L.names[key] : key === 'spear' ? '查看石矛' : '查看制作',
        true
      )
    } else if (type === 'help') {
      const guide = [
        ['hand', '探索', '点地面或拖动摇杆移动，点资源可走近采集。', '长按行动键可连续砍树或攻击。'],
        ['i_fire', '守夜', '每份木材可烧 30 秒，火光能取暖、驱狼。', '每个黎明换季。首领页可以回营守夜。'],
        ['drum', '补给', '点快捷栏里的食物进食。生肉要在火边烤。', '帐篷每天可休息一次，消耗饱食并恢复生命。'],
        ['i_leather', '装备', '穿戴武器后点左上首领头像进行追踪。', '红色预警时闪避，半血后首领会狂暴。'],
      ]
      guide.forEach(([pic, head, a, b], i) => {
        const y = -142 + 87 * i
        icon(pic, -249, y, 51)
        text(head, -181, y, 22, '#7b411e')
        text(a, -136, y - 15, 18, ink, 'left')
        text(b, -136, y + 15, 18, ink, 'left')
      })
      text('WASD 移动   空格行动   Shift 闪避   C 制作   B 背包', 0, 178, 16, '#81532c')
      text('M 地图   N 图鉴   F 四季首领   E 装备   Esc 暂停', 0, 202, 16, '#81532c')
    } else if (type === 'pause') {
      text('雾林余火   ·   第 ' + q.day + ' 天', 0, -96, 28, ink, 'center', null, true)
      text(ui.storageError ? '本机无法保存进度' : '进度已保存在本机', 0, -54, 18, '#7c502c')
      button(ui, 'close', 0, 8, 298, '继续探索', true)
      button(ui, 'help', 0, 70, 298, '生存手记')
      button(ui, 'restart', 0, 132, 298, '重新出发')
    } else if (type === 'restart') {
      text('要放弃本次探索吗？', 0, -65, 26, ink)
      text('重新出发后，当前进度将被替换。', 0, -12, 19, '#74492c')
      button(ui, 'pause', -99, 78, 166, '取消')
      button(ui, 'new', 99, 78, 166, '重新出发', true)
    } else {
      const win = type === 'won'
      icon(win ? q.season.kind : 'ashes', 0, -82, 85)
      text(win ? '你守住了三个夜晚' : s.cause, 0, -13, 27, ink)
      text(
        win
          ? '冬季到来，霜脊巨熊出现在霜牙岭'
          : '已度过 ' + (q.day - 1) + ' 夜    ·    最佳纪录 ' + ui.best + ' 夜',
        0,
        43,
        20,
        ink
      )
      button(ui, win ? 'continue' : 'new', 0, 114, 242, win ? '继续过冬' : '再试一次', true)
    }
    c.restore()
    for (const b of hits) {
      b.x = ox + k * b.x
      b.y = oy + k * b.y
      b.w *= k
      b.h *= k
    }
  }
  function draw(ui) {
    hits = []
    const { w, h, top, bottom } = ui.view
    if (ui.panel) modal(ui)
    else base(ui)
    if (ui.toast) {
      const y = ui.panel ? h - bottom - 32 : top + (ui.view.portrait ? 300 : 205)
      const width = Math.min(w - 12, ui.toast.length * 21 + 54)
      rect((w - width) / 2, y - 24, width, 48, 21, 'rgba(36,25,15,.92)', '#dbad61', 1.5)
      text(ui.toast, w / 2, y, 20, cream)
    }
  }
  return { draw, hit }
}
if (typeof module !== 'undefined') module.exports = createHud
