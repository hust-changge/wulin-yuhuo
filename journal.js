'use strict'

// 地图、图鉴、四季记录和装备页共用 HUD 的按钮与命中坐标。
function makeJournal(g, L, uiDraw) {
  const { c, images, icon, rect, grad, circle, poly, text, glow } = g
  const { button, area, frame, diamond } = uiDraw
  const ink = '#412816',
    muted = '#774520',
    green = '#386334',
    red = '#a13520',
    cream = '#fff1cb',
    dark = '#251910'
  const slots = Object.keys(L.slots)
  const art = { weapon: 'i_spear', body: 'i_leather', feet: 'i_boots', charm: 'i_bud' }
  const number = () => Object.keys(L.wildlife).length
  function card(ui, id, x, y, w, h, active) {
    const hover = ui.over === id
    rect(
      x - w / 2,
      y - h / 2,
      w,
      h,
      8,
      active ? grad(y - h / 2, h, '#855224', '#4e2e17') : hover ? '#f9d18a' : 'rgba(153,91,32,.12)',
      active ? '#512609' : hover ? '#744422' : '#b08042',
      2
    )
    if (active) rect(x - w / 2 + 3, y - h / 2 + 3, w - 6, h - 6, 6, null, '#e8ae56', 1.5)
    area(id, x - w / 2, y - h / 2, w, h)
  }
  function line(x, y, w) {
    poly([x - w / 2, y, x + w / 2, y], null, '#b17a39', 1.5)
    diamond(x, y, 4, '#c69647', '#714316')
  }
  function map(ui, port) {
    const s = ui.state,
      region = ui.region,
      z = L.zones[region],
      q = L.phase(s)
    const w = port ? 548 : 546,
      h = (w * 2) / 3,
      x = port ? -w / 2 : -408,
      y = port ? -325 : -192
    frame(x - 6, y - 6, w + 12, h + 12, '#503013')
    c.drawImage(images.atlas, x, y, w, h)
    const xx = (o) => x + w * (0.5 + (0.456 * o.x) / L.LIMIT_X)
    const yy = (o) => y + h * (0.5 + (0.445 * o.y) / L.LIMIT_Y)
    const colors = {
      wood: '#d88433',
      ruby: '#ff471c',
      reed: '#2fcd93',
      ice: '#36bbfb',
      flower: '#ff78b2',
      berry: '#ce214b',
      stone: '#acb6c0',
      grass: '#f1cf45',
      mushroom: '#c27ad6',
    }
    const local = {
      forest: ['wood', 'stone', 'grass', 'berry'],
      meadow: ['flower', 'berry', 'grass', 'wood'],
      dunes: ['ruby', 'stone', 'berry', 'wood'],
      marsh: ['reed', 'mushroom', 'wood', 'stone'],
      frost: ['ice', 'stone', 'wood', 'berry'],
    }[region]
    const deposits = {}
    for (const item of local) deposits[item] = []
    for (const o of s.objects) {
      if (ui.resources && L.zoneAt(o.x, o.y) === region) {
        const key = L.materialOf(s, o)
        if (local.includes(key)) deposits[key].push(o)
      }
      if (o.kind === 'fire' && o.id !== 2) icon(o.fuel ? 'i_fire' : 'ashes', xx(o), yy(o), 24)
    }
    // 只突出每种资源最近的几处，图例里保留全区总数。
    if (ui.resources) {
      const d = (o) => (o.x - s.player.x) ** 2 + (o.y - s.player.y) ** 2
      for (const k of local) {
        deposits[k].sort((a, b) => d(a) - d(b))
        for (const o of deposits[k].slice(0, 5)) diamond(xx(o), yy(o), 5, colors[k], dark)
      }
    }
    for (const key in L.zones) {
      const site = L.zones[key],
        a = xx(site),
        b = yy(site),
        active = key === region
      const off = key === 'meadow' ? -39 : key === 'frost' ? 33 : -33
      rect(
        a - 49,
        b + off - 16,
        98,
        32,
        6,
        active ? '#fff0bc' : 'rgba(42,27,14,.92)',
        active ? '#8c532a' : '#edbe75',
        1.8
      )
      text(site.name, a, b + off, 19, active ? ink : cream)
      if (active) circle(a, b, 16, 'rgba(255,228,143,.36)', '#fff1ac', 2)
      icon(key === 'forest' ? 'tent' : site.art, a, b, key === 'forest' ? 41 : 32)
      area('region:' + key, a - 63, b - 57, 126, 111)
    }
    const boss = s.objects.find((o) => o.boss)
    if (boss) {
      const z = L.zones[q.season.zone],
        x = xx(z) + (z.x < 0 ? -37 : 37),
        y = yy(z)
      circle(x, y, 19, '#5b311e', '#ffcf6e', 2)
      icon(boss.kind, x, y, 38)
      area('seasons', x - 19, y - 19, 38, 38)
    }
    circle(xx(s.player), yy(s.player), 9, '#1e8fc4', dark, 3)
    circle(xx(s.player), yy(s.player), 7, '#0b99cc', '#fffcdf', 2.5)
    const x1 = port ? 0 : 278,
      top = port ? 91 : -168
    text(z.name, x1, top, 29, ink, 'center', null, true)
    line(x1, top + 26, port ? 352 : 208)
    if (ui.resources) {
      text('点物资，前往最近的采集点', x1, top + 49, 17, muted)
      local.forEach((key, i) => {
        const x = x1 + ((i % 2) - 0.5) * (port ? 251 : 137)
        const y = top + (port ? 94 : 103) + Math.floor(i / 2) * (port ? 56 : 78)
        const w = port ? 230 : 129
        card(ui, 'source:' + key, x, y, w, port ? 48 : 70, false)
        diamond(x - w / 2 + 15, y, 5.5, colors[key], dark)
        icon('i_' + key, x - (port ? 58 : 24), y, port ? 44 : 35)
        text(L.names[key], x + (port ? 0 : 26), y - (port ? 0 : 11), port ? 19 : 17, ink)
        text(deposits[key].length + ' 处', x + (port ? 63 : 26), y + (port ? 0 : 12), 16, muted)
      })
    } else {
      text(z.desc, x1, top + 55, 17, muted)
      text(z.hint, x1, top + 81, 17, ink)
      const residents = Object.keys(L.wildlife).filter((id) => L.wildlife[id].area === region)
      for (let i = 0; i < residents.length; i++) {
        const id = residents[i],
          n = x1 + (i - (residents.length - 1) / 2) * 59
        icon(id, n, top + 128, 49)
        area('beast:' + id, n - 28, top + 98, 56, 63)
      }
      if (!port) {
        const detail =
          q.season.zone === region
            ? boss
              ? '本季首领 · ' + q.season.title
              : '本季首领已击败'
            : s.visited[region]
              ? '已探索'
              : '尚未探索'
        text(detail, x1, top + 180, 17, muted)
        text('蓝点是你 · 点地名选区', x1, top + 213, 17, muted)
      }
    }
    const go = region === 'forest' ? 'home' : 'go:' + region
    const visit = region === 'forest' ? '返回营地' : '前往' + z.name
    if (port) {
      button(ui, 'resources', -190, 307, 156, ui.resources ? '隐藏物资' : '显示物资')
      button(ui, 'bestiary', 0, 307, 172, '动物图鉴')
      button(ui, go, 190, 307, 169, visit, true)
      if (!ui.resources) text('蓝点是你 · 选择地名，再点前往', 0, 264, 17, muted)
    } else {
      button(ui, go, x1, 143, 220, visit, true)
      button(ui, 'resources', -293, 216, 216, ui.resources ? '隐藏物资' : '显示物资')
      button(ui, 'bestiary', -45, 216, 213, '动物图鉴')
      button(
        ui,
        region === 'forest' ? 'seasons' : 'home',
        x1,
        216,
        220,
        region === 'forest' ? '四季首领' : '返回营地'
      )
    }
  }
  function bestiary(ui, port) {
    const s = ui.state,
      animals = Object.keys(L.wildlife),
      key = ui.animal,
      a = L.wildlife[key]
    const cols = port ? 4 : 7,
      gap = port ? 138 : 116
    const row = port ? 112 : 117,
      base = port ? -267 : -137
    animals.forEach((key, i) => {
      const x = ((i % cols) - (cols - 1) / 2) * gap,
        y = base + Math.floor(i / cols) * row
      const active = key === ui.animal
      card(ui, 'animal:' + key, x, y, gap - 9, row - 8, active)
      icon(key, x, y - 12, 74)
      text(L.wildlife[key].name, x, y + 34, 18, active ? cream : ink)
      if (s.seen[key]) diamond(x - gap / 2 + 17, y - row / 2 + 17, 5, '#ffd56d', '#67441d')
    })
    const h = port ? 169 : 76
    line(0, h - 23, port ? 516 : 786)
    const pos = port ? 0 : -104
    text(a.name + '    ' + L.zones[a.area].name + '    生命 ' + a.hp, pos, h + 6, 22, ink)
    text(a.info, pos, h + 41, 19, ink)
    const loot = Object.keys(a.loot)
      .map((k) => L.names[k] + ' ×' + a.loot[k])
      .join('   ')
    text('掉落  ' + loot + '     狩猎 ' + (s.hunted[key] || 0) + ' 次', pos, h + 74, 17, muted)
    if (!port) {
      icon(key, -342, 119, 120)
      text('金色标记为已发现的动物    ' + Object.keys(s.seen).length + ' / ' + number(), -121, 214, 18, muted)
      button(ui, 'track:' + key, 292, 123, 218, '追踪' + a.name, true)
      button(ui, 'map', 292, 204, 218, '打开地图')
    } else {
      text('已发现 ' + Object.keys(s.seen).length + ' / ' + number(), -193, 307, 18, muted)
      button(ui, 'map', -22, 307, 144, '地图')
      button(ui, 'track:' + key, 167, 307, 186, '追踪' + a.name, true)
    }
  }
  function seasons(ui, port) {
    const s = ui.state,
      q = L.phase(s),
      idx = ui.seasonIndex,
      b = L.seasons[idx],
      z = L.zones[b.zone]
    const gap = port ? 138 : 205,
      y = port ? -210 : -92
    L.seasons.forEach((item, i) => {
      const x = (i - 1.5) * gap,
        active = i === idx
      card(ui, 'season:' + i, x, y, gap - 9, 216, active)
      text(item.name + '季' + (i === q.index ? ' · 当季' : ''), x, y - 82, 18, active ? '#f8d58f' : muted)
      icon(item.kind, x, y - 14, 109)
      text(item.title, x, y + 56, 21, active ? cream : ink)
      text(
        s.slain[item.kind] ? '已击败 ×' + s.slain[item.kind] : L.zones[item.zone].name,
        x,
        y + 83,
        16,
        active ? '#ffda95' : muted
      )
    })
    const row = port ? -61 : 51
    text(b.skill + '   ·   ' + b.guide, 0, row, port ? 18 : 20, ink)
    icon('i_' + b.prize, port ? -199 : -269, row + 42, 39)
    text(L.gear[b.prize].name + '    ' + L.gear[b.prize].desc, port ? 26 : 17, row + 42, 18, muted)
    if (port) {
      line(0, 30, 485)
      text('第 ' + q.year + ' 年 · ' + q.season.name + '季', 0, 74, 24, ink)
      text(q.season.weather, 0, 112, 18, muted)
      text('已击败 ' + Object.keys(s.slain).length + ' / 4 位首领', 0, 153, 18, muted)
      text('倒计时 ' + Math.ceil(L.CYCLE - q.time) + ' 秒    每个黎明换季', 0, 195, 18, ink)
    } else {
      line(0, row + 72, 761)
      text(
        '第 ' +
          q.year +
          ' 年 · ' +
          q.season.weather +
          '   /   换季还剩 ' +
          Math.ceil(L.CYCLE - q.time) +
          ' 秒   /   已击败 ' +
          Object.keys(s.slain).length +
          ' 位首领',
        0,
        row + 103,
        18,
        ink
      )
    }
    const by = port ? 286 : 209,
      bx = port ? 186 : 252,
      width = port ? 171 : 219
    const watch = L.watchPlan(s)
    const camp = watch.why === '回到营地营火旁'
    button(ui, camp ? 'home' : 'watch', -bx, by, width, camp ? '返回营地' : '营地守夜')
    button(ui, 'equipment', 0, by, width, '查看装备')
    const canSeek = q.index === idx && s.objects.some((o) => o.kind === b.kind)
    button(ui, canSeek ? 'locate' : 'go:' + b.zone, bx, by, width, canSeek ? '追踪首领' : '前往' + z.name, true)
  }
  function gear(ui, port) {
    const s = ui.state,
      stats = L.stats(s),
      slot = ui.gearSlot,
      key = ui.selected,
      item = L.gear[key]
    const base = port ? -282 : -158,
      dx = port ? 138 : 202
    slots.forEach((id, i) => {
      const x = (i - 1.5) * dx,
        a = s.equipped[id],
        active = slot === id
      card(ui, 'slot:' + id, x, base, dx - 10, 78, active)
      c.save()
      if (!a) c.globalAlpha = 0.4
      icon(a ? 'i_' + a : art[id], x - (port ? 36 : 54), base, port ? 42 : 56)
      c.restore()
      text(L.slots[id], x + (port ? 21 : 29), base - 14, 17, active ? '#ffe3a8' : muted)
      text(a ? L.names[a] : '空位', x + (port ? 21 : 29), base + 14, port ? 16 : 19, active ? cream : ink)
    })
    const r = port ? 0 : 145
    const xp = port ? -164 : -267,
      yp = port ? -143 : 29
    glow(xp, yp, port ? 102 : 145, '#fff2ce', 'rgba(237,191,105,0)')
    c.save()
    c.translate(xp, yp + (port ? 69 : 90))
    const zoom = port ? 1.24 : 1.59
    c.scale(zoom, zoom)
    g.costume(s, 'idle')
    c.restore()
    const statX = port ? 81 : xp,
      statY = port ? yp - 55 : 153
    if (port) text('穿戴属性', statX, statY, 22, ink)
    text(
      '攻击 ' + stats.attack + '    减伤 ' + Math.round(stats.armor * 100) + '%',
      statX,
      statY + (port ? 43 : 0),
      20,
      ink
    )
    text(
      '移速 +' + Math.round((stats.speed - 1) * 100) + '%    保暖 ' + Math.round(stats.warm * 100) + '%',
      statX,
      statY + (port ? 83 : 36),
      18,
      muted
    )
    if (!port) poly([-127, -91, -127, 207], null, '#bd8c53', 1.4)
    const list = Object.keys(L.gear).filter((k) => L.gear[k].slot === slot)
    const y = port ? 18 : -41,
      step = port ? 131 : 123
    list.forEach((k, i) => {
      const x = r + (i - (list.length - 1) / 2) * step
      const on = s.equipped[slot] === k,
        own = !!s.items[k]
      card(ui, 'select:' + k, x, y, step - 10, 110, k === key)
      icon('i_' + k, x, y - 13, 64)
      text(L.names[k], x, y + 33, 18, k === key ? cream : ink)
      if (on || own) diamond(x - step / 2 + 18, y - 40, 6, on ? '#92dc85' : '#ffcf5e', ink)
    })
    const own = s.items[key] > 0,
      equipped = s.equipped[slot] === key
    const repairable = own && item.life && s.durability[key] < item.life
    const need = !own && item.cost && Object.keys(item.cost).find((k) => s.items[k] < item.cost[k])
    const repairNeed = !s.items.wood ? 'wood' : !s.items.stone ? 'stone' : ''
    text(item.desc, r, y + 84, 19, ink)
    if (!own && item.cost) {
      const cost = Object.keys(item.cost)
      cost.forEach((k, i) => {
        const x = r + (i - (cost.length - 1) / 2) * 151
        if (s.items[k] < item.cost[k]) card(ui, 'source:' + k, x, y + 138, 145, 49, false)
        icon('i_' + k, x - 48, y + 138, 37)
        text(
          L.names[k] + ' ' + s.items[k] + '/' + item.cost[k],
          x + 18,
          y + 138,
          17,
          s.items[k] >= item.cost[k] ? green : red
        )
      })
    } else if (!own) {
      const b = L.seasons.find((o) => o.prize === key)
      text('击败' + b.name + '季首领「' + b.title + '」后获得', r, y + 139, 18, muted)
    } else {
      const life = item.life ? '耐久 ' + s.durability[key] + ' / ' + item.life : '永久有效'
      text((equipped ? '已穿戴' : '已拥有') + '    ' + life, r, y + 131, 20, equipped ? green : ink)
      if (repairable) text('修理耗费木材和石头各 1 份', r, y + 164, 16, muted)
    }
    const action = own
      ? 'toggle'
      : need
        ? 'source:' + need
        : item.cost
          ? 'forge'
          : 'prize:' + L.seasons.findIndex((o) => o.prize === key)
    const label = own
      ? equipped
        ? '卸下'
        : '穿戴'
      : need
        ? '寻找' + L.names[need]
        : item.cost
          ? '制作并穿戴'
          : '四季首领'
    button(ui, action, r + (repairable ? 93 : 0), y + 230, repairable ? 169 : 236, label, true)
    if (repairable)
      button(
        ui,
        repairNeed ? 'source:' + repairNeed : 'repair',
        r - 97,
        y + 230,
        166,
        repairNeed ? '找' + L.names[repairNeed] : '修理'
      )
    else if (need) text('点缺少的材料可直接寻找', r, y + 183, 16, muted)
    if (port) text('绿色为穿戴中，金色为已拥有', 0, 318, 16, muted)
  }
  function watch(ui) {
    const s = ui.state,
      plan = L.watchPlan(s),
      q = L.phase(s)
    const next = L.seasons[(q.index + 1) % 4]
    text('在营地守到' + next.name + '季清晨', 0, -91, 25, ink)
    text('剩余 ' + Math.ceil(plan.seconds) + ' 秒将直接度过', 0, -50, 18, muted)
    icon('i_wood', -131, -4, 40)
    const needWood = s.items.wood < plan.wood
    const needFood = plan.why === '先补充饱食'
    text('木材 −' + plan.wood, -67, -4, 20, needWood ? red : ink)
    icon('drum', 32, -4, 36)
    text('饱食 −' + plan.food, 99, -4, 20, needFood ? red : ink)
    const live = s.objects.some((o) => o.boss)
    const note = needWood
      ? '还缺 ' + (plan.wood - s.items.wood) + ' 份木材'
      : needFood
        ? '当前饱食 ' + Math.floor(s.player.hunger) + '，先吃点东西'
        : live
          ? '本季首领会在换季时离开'
          : '下季首领 · ' + next.title
    text(note, 0, 44, 18, needWood || needFood || live ? red : green)
    button(ui, 'seasons', -107, 111, 156, '取消')
    if (needWood) button(ui, 'source:wood', 87, 111, 207, '寻找木材', true)
    else if (needFood) button(ui, 'bag', 87, 111, 207, '补充饱食', true)
    else button(ui, 'watchNow', 87, 111, 207, plan.why || '确认守夜', true, !!plan.why)
  }
  function reward(ui) {
    const s = ui.state,
      b = L.bossData[s.reward.kind],
      j = L.gear[b.prize]
    icon('i_' + b.prize, 0, -75, 92)
    text((s.reward.first ? '获得' : '再次击败 · ') + (s.reward.first ? j.name : b.title), 0, -4, 25, ink)
    text(j.desc, 0, 34, 17, muted)
    text('生命 +25    生肉 +3    兽皮 +2', 0, 70, 18, green)
    button(ui, 'showgear:' + b.prize, -99, 125, 175, '查看护符')
    button(ui, 'close', 99, 125, 175, '继续探索', true)
  }
  return { map, bestiary, seasons, equipment: gear, watch, reward }
}
if (typeof module !== 'undefined') module.exports = makeJournal
