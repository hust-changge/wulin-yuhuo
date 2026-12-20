'use strict'

// 每张图集只解码一次，源矩形以像素为单位，游戏坐标与设备像素比无关。
function graphics(c, images) {
  const sprites = {}
  function sheet(name, keys, rects) {
    keys.split(' ').forEach((key, i) => {
      sprites[key] = [name].concat(rects[i])
    })
  }
  sheet('camp', 'tent fire ashes sticks wolf rabbit mushroom fern', [
    [3, 2, 289, 285],
    [309, 4, 272, 282],
    [602, 122, 274, 165],
    [895, 72, 280, 177],
    [5, 335, 290, 221],
    [334, 300, 205, 265],
    [603, 315, 247, 251],
    [889, 300, 290, 268],
  ])
  sheet('forest', 'pine fir birch deadTree bush rock grass stump', [
    [4, 0, 357, 481],
    [417, 9, 250, 477],
    [695, 0, 385, 482],
    [1088, 2, 348, 488],
    [2, 522, 358, 372],
    [367, 540, 352, 350],
    [722, 519, 354, 376],
    [1081, 578, 358, 305],
  ])
  sheet('hero', 'idle stride run back', [
    [14, 5, 216, 274],
    [288, 8, 256, 270],
    [10, 292, 248, 272],
    [295, 290, 219, 277],
  ])
  sheet(
    'icons',
    'i_axe i_wood i_stone i_grass i_berry i_mushroom i_meat i_meal i_spear i_torch i_fire hammer bag map lamp book',
    [
      [24, 12, 133, 159],
      [178, 29, 162, 132],
      [358, 33, 150, 123],
      [530, 5, 148, 168],
      [11, 184, 153, 151],
      [181, 190, 148, 139],
      [357, 190, 150, 139],
      [527, 178, 150, 159],
      [12, 346, 150, 165],
      [188, 343, 133, 166],
      [350, 344, 158, 161],
      [543, 348, 133, 160],
      [5, 521, 163, 159],
      [175, 522, 164, 152],
      [371, 516, 115, 166],
      [517, 538, 167, 139],
    ]
  )
  sheet('status', 'heart drum heat sun moon hand', [
    [16, 22, 199, 177],
    [233, 16, 200, 187],
    [484, 4, 136, 210],
    [5, 217, 211, 212],
    [231, 223, 197, 198],
    [458, 220, 196, 216],
  ])
  sheet(
    'gear',
    'i_blade i_frostAxe i_leather i_coat i_boots i_wing i_poncho i_hide i_bud i_sunstone i_amethyst i_flake i_flower i_ruby i_reed i_ice',
    [
      [5, 2, 126, 128],
      [139, 1, 120, 129],
      [266, 2, 126, 130],
      [397, 1, 128, 130],
      [1, 133, 127, 127],
      [134, 133, 129, 128],
      [264, 134, 131, 127],
      [396, 139, 131, 116],
      [12, 262, 106, 133],
      [141, 262, 110, 133],
      [275, 262, 102, 133],
      [406, 262, 113, 133],
      [7, 398, 115, 128],
      [134, 396, 123, 129],
      [266, 397, 126, 129],
      [401, 396, 121, 130],
    ]
  )
  sheet('wildlife', 'fox hedgehog deer boar frog gator crane snake scorpion ram owl bear', [
    [4, 20, 236, 197],
    [251, 39, 213, 168],
    [486, 2, 227, 222],
    [715, 29, 244, 186],
    [10, 272, 186, 163],
    [219, 254, 258, 197],
    [490, 244, 227, 218],
    [726, 270, 227, 177],
    [2, 490, 209, 212],
    [212, 475, 224, 241],
    [449, 474, 224, 234],
    [674, 504, 285, 196],
  ])
  sheet('guardians', 'stagKing lavaKing bogKing iceKing', [
    [4, 3, 373, 363],
    [385, 1, 382, 364],
    [0, 390, 382, 372],
    [385, 384, 383, 382],
  ])
  sheet('biome', 'oak cactus willow snowPine blossom rubyVein reeds iceVein bloom succulent lotus snowRock', [
    [0, 2, 291, 274],
    [310, 3, 217, 272],
    [548, 2, 266, 271],
    [824, 0, 257, 274],
    [2, 290, 274, 243],
    [276, 281, 269, 248],
    [547, 278, 267, 255],
    [814, 279, 273, 253],
    [6, 559, 263, 236],
    [273, 551, 268, 240],
    [545, 560, 267, 240],
    [814, 557, 269, 237],
  ])
  function sprite(key, x, y, w, h, flip) {
    const a = sprites[key]
    if (!a) return
    if (flip) {
      c.save()
      c.translate(x, y)
      c.scale(-1, 1)
      x = y = 0
    }
    c.drawImage(images[a[0]], a[1], a[2], a[3], a[4], x - w / 2, y - h / 2, w, h)
    if (flip) c.restore()
  }
  function icon(key, x, y, size) {
    const a = sprites[key]
    if (!a) return
    const k = size / Math.max(a[3], a[4])
    sprite(key, x, y, a[3] * k, a[4] * k)
  }
  function fill(color, edge, weight) {
    if (color) {
      c.fillStyle = color
      c.fill()
    }
    if (edge) {
      c.lineWidth = weight || 1
      c.strokeStyle = edge
      c.stroke()
    }
  }
  function rect(x, y, w, h, r, color, edge, weight) {
    r = Math.min(r, w / 2, h / 2)
    c.beginPath()
    c.moveTo(x + r, y)
    c.lineTo(x + w - r, y)
    c.quadraticCurveTo(x + w, y, x + w, y + r)
    c.lineTo(x + w, y + h - r)
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
    c.lineTo(x + r, y + h)
    c.quadraticCurveTo(x, y + h, x, y + h - r)
    c.lineTo(x, y + r)
    c.quadraticCurveTo(x, y, x + r, y)
    c.closePath()
    fill(color, edge, weight)
  }
  function poly(points, color, edge, weight) {
    c.beginPath()
    c.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    if (color) c.closePath()
    fill(color, edge, weight)
  }
  function circle(x, y, r, color, edge, weight) {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    fill(color, edge, weight)
  }
  function grad(y, h, ...colors) {
    const g = c.createLinearGradient(0, y, 0, y + h)
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    return g
  }
  function glow(x, y, r, ...colors) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    c.fillStyle = g
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  function text(str, x, y, size, color, align, stroke, serif) {
    c.textAlign = align || 'center'
    c.textBaseline = 'middle'
    c.font =
      'bold ' +
      size +
      'px ' +
      (serif ? 'Georgia, "Songti SC", STSong, serif' : '"PingFang SC", "Microsoft YaHei", sans-serif')
    if (stroke) {
      c.strokeStyle = stroke
      c.lineWidth = Math.max(2.5, size * 0.18)
      c.lineJoin = 'round'
      c.strokeText(String(str), x, y)
    }
    c.fillStyle = color || '#fff0c8'
    c.fillText(String(str), x, y)
  }
  // 局部坐标以角色双脚中点为原点，装备预览和场景使用相同的穿戴层。
  function costume(s, key, action = 0) {
    const p = s.player,
      { body, feet, weapon, charm } = s.equipped
    const front = key !== 'back'
    const waving = action && (p.action === 'attack' || p.action === 'chop')
    const held = waving ? (p.action === 'chop' ? 'axe' : p.swing) : weapon
    if (held && !waving) {
      c.save()
      c.translate(-26, -43)
      c.rotate(-1.08)
      icon('i_' + held, 10, -14, held === 'spear' ? 96 : 82)
      c.restore()
    }
    sprite(key, -15, -60, key === 'idle' || !front ? 99 : 116, 126)
    if (body && front) {
      const w = body === 'leather' ? 39 : 47
      sprite('i_' + body, 4, -40, w, 32)
    }
    if (charm && front) icon('i_' + charm, 9, -53, 16)
    if (feet && key === 'idle') sprite('i_' + feet, 5, -10, 51, 24)
    if (held && waving) {
      c.save()
      c.translate(19, -48)
      c.rotate(action * 1.45 - 1.08)
      icon('i_' + held, 30, -31, held === 'spear' ? 99 : 88)
      c.restore()
    }
  }
  return { c, images, sprites, sprite, icon, rect, poly, circle, grad, glow, text, costume }
}

if (typeof module !== 'undefined') module.exports = graphics
