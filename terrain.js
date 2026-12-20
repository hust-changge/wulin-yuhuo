'use strict'

function makeTerrain(g, L) {
  const { c, images, glow, circle, poly, sprite } = g
  const patches = { meadow: [4, 4], dunes: [616, 4], marsh: [4, 412], frost: [616, 412] }
  const noise = (n) => {
    const q = Math.sin(n * 12.9898 + 7.9) * 43758.54
    return q - Math.floor(q)
  }
  const plants = [
    [-452, 64, 56],
    [-393, 82, 35],
    [-283, -49, 63],
    [-113, -59, 42],
    [404, -126, 51],
    [469, 33, 51],
    [233, 185, 41],
    [327, 168, 27],
    [-231, 215, 48],
    [33, -212, 40],
    [-238, -188, 36],
    [-519, 227, 49],
    [154, -239, 44],
    [569, 232, 45],
    [-49, 251, 33],
    [-177, 378, 58],
  ]
  const border = []
  for (let i = 0; i < 360; i++) {
    const v = i % 2,
      sign = i % 4 < 2 ? -1 : 1
    const x = v ? sign * (L.LIMIT_X + 100 + noise(i) * 173) : (noise(i) - 0.5) * (L.LIMIT_X * 2 + 950)
    const y = v ? (noise(i + 4) - 0.5) * (L.LIMIT_Y * 2 + 680) : sign * (L.LIMIT_Y + 192 + noise(i + 2) * 150)
    const id = L.zoneAt(x, y)
    border.push({ x, y, kind: L.zones[id].tree, id: -i - 1 })
  }
  for (let i = 1; i <= 810; i++) {
    const x = (noise(i) - 0.5) * L.LIMIT_X * 2,
      y = (noise(i + 1650) - 0.5) * L.LIMIT_Y * 2
    if (Math.abs(x) > 625 || Math.abs(y) > 330) plants.push([x, y, 28 + noise(i + 200) * 44])
  }
  for (const a of plants) a.push(L.zones[L.zoneAt(a[0], a[1])].plant)

  function tiles(id, x0, y0, x1, y1) {
    const fill = patches[id],
      iw = fill ? 864 : 1320,
      ih = fill ? 576 : 880
    for (let i = Math.floor(x0 / iw + 0.5); i <= Math.floor(x1 / iw + 0.5); i++)
      for (let j = Math.floor(y0 / ih + 0.5); j <= Math.floor(y1 / ih + 0.5); j++) {
        c.save()
        c.translate(i * iw, j * ih)
        c.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1)
        if (fill)
          c.drawImage(images.land, fill[0], fill[1], 604, 400, -iw / 2 - 0.5, -ih / 2 - 0.5, iw + 1, ih + 1)
        else c.drawImage(images.ground, -iw / 2 - 0.5, -ih / 2 - 0.5, iw + 1, ih + 1)
        c.restore()
      }
  }
  // 同一条边界分多层裁剪。离开过渡地带后整块绘制，不重复叠图。
  function overlay(id, x0, y0, x1, y1) {
    const vertical = id === 'marsh' || id === 'dunes'
    const sign = id === 'dunes' || id === 'meadow' ? 1 : -1
    const a = vertical ? y0 : x0,
      b = vertical ? y1 : x1
    const lo = vertical ? x0 : y0,
      hi = vertical ? x1 : y1
    const edges = [],
      begin = Math.floor(a / 20) * 20
    let min = Infinity,
      max = -Infinity
    for (let u = begin; u <= b + 20; u += 20) {
      const v = L.edge(id, u)
      edges.push([u, v])
      min = Math.min(min, v)
      max = Math.max(max, v)
    }
    if (sign === 1 ? hi < min - 58 : lo > max + 58) return
    if (sign === 1 ? lo > max + 58 : hi < min - 58) {
      tiles(id, x0, y0, x1, y1)
      return
    }
    const outer = sign === 1 ? hi + 10 : lo - 10
    function line(u, v) {
      if (vertical) c.lineTo(v, u)
      else c.lineTo(u, v)
    }
    for (let j = 0; j < 5; j++) {
      c.save()
      c.globalAlpha = 1 / (5 - j)
      c.beginPath()
      if (vertical) c.moveTo(outer, begin)
      else c.moveTo(begin, outer)
      for (const [u, v] of edges) line(u, v + sign * (j - 2) * 27)
      line(b + 20, outer)
      c.closePath()
      c.clip()
      tiles(id, x0, y0, x1, y1)
      c.restore()
    }
  }
  function floor(cx, cy, w, h, shade) {
    const x0 = cx - w / 2,
      x1 = cx + w / 2,
      y0 = cy - h / 2,
      y1 = cy + h / 2
    tiles('forest', x0, y0, x1, y1)
    if (y0 < -491) overlay('frost', x0, y0, x1, y1)
    if (y1 > 535) overlay('meadow', x0, y0, x1, y1)
    if (x0 < -773) overlay('marsh', x0, y0, x1, y1)
    if (x1 > 775) overlay('dunes', x0, y0, x1, y1)
    c.fillStyle = 'rgba(47,62,53,.11)'
    c.fillRect(x0, y0, w, h)
    for (const a of plants) {
      const [x, y, n, kind] = a
      if (x < x0 - n || x > x1 + n || y < y0 - n || y > y1 + n) continue
      shade(x, y, n * 0.66, n * 0.18, 0.38)
      const size = kind === 'lotus' ? 0.66 : kind === 'fern' ? 0.79 : 0.83
      sprite(kind, x, y - n * 0.32, n, n * size, x % 2 < 1)
    }
  }
  function weather(s, t, w, h) {
    const season = L.phase(s).index
    const snow = s.region === 'frost' || season === 3
    const sand = s.region === 'dunes' && !snow
    const wet = s.region === 'marsh' && !snow
    const div = (v, n) => ((v % n) + n) % n
    c.save()
    if (snow || sand || wet || season === 1 || season === 2) {
      c.fillStyle = snow
        ? 'rgba(166,214,255,.09)'
        : sand
          ? 'rgba(251,166,74,.07)'
          : wet
            ? 'rgba(13,74,67,.09)'
            : season === 1
              ? 'rgba(255,221,95,.065)'
              : 'rgba(228,112,30,.085)'
      c.fillRect(0, 0, w, h)
    }
    const count = snow ? 88 : wet ? 36 : 26
    for (let i = 0; i < count; i++) {
      const n = noise(i + 77),
        r = 1 + 2.7 * n
      const x =
        div(
          noise(i + 40) * w + t * (sand ? 110 : 12) * r + Math.sin(i + t * 0.87) * 26 - s.player.x * 0.66,
          w + 60
        ) - 30
      const y =
        div(noise(i + 22) * h + t * (snow ? 23 : sand ? 2 : wet ? -6 : 10) * r - s.player.y * 0.62, h + 40) - 20
      c.globalAlpha = 0.33 + n * 0.49
      if (snow) circle(x, y, r * 0.86, '#ffffff')
      else if (wet) glow(x, y, 5 + 3 * n, '#ffe96e', 'rgba(172,255,53,0)')
      else if (sand) poly([x, y, x + 13 * r, y + 1], null, 'rgba(255,231,151,.5)', 0.8)
      else if (season === 0) {
        c.save()
        c.translate(x, y)
        c.rotate(t * n * 4 + i)
        poly([-4, 0, -1, -2, 5, -2, 3, 2, -1, 2], '#ffd4db', '#df8891', 0.45)
        c.restore()
      }
    }
    c.restore()
  }
  return { floor, border, weather }
}
if (typeof module !== 'undefined') module.exports = makeTerrain
