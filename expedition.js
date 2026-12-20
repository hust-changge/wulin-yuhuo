'use strict'

// 游戏、地图和图鉴共用这些地形边界和生物数据，坐标原点是营地。
const EmberExpedition = (() => {
  const zones = {
    forest: {
      name: '雾松林',
      x: 0,
      y: 35,
      tree: 'pine',
      art: 'tent',
      plant: 'fern',
      resource: 'wood',
      color: '#f1c17a',
      desc: '木材丰富，帐篷可恢复生命',
      hint: '火光能驱散夜间狼群',
      pool: [
        'pine',
        'pine',
        'birch',
        'fir',
        'fir',
        'deadTree',
        'sticks',
        'stump',
        'grass',
        'bush',
        'mushroom',
        'rock',
      ],
    },
    meadow: {
      name: '铃花原',
      x: 0,
      y: 1270,
      tree: 'oak',
      art: 'blossom',
      plant: 'bloom',
      resource: 'flower',
      color: '#abd472',
      desc: '野花可以疗伤，浆果丰富',
      hint: '草甸上更容易找到食物',
      pool: [
        'oak',
        'oak',
        'grass',
        'blossom',
        'blossom',
        'blossom',
        'sticks',
        'bush',
        'bush',
        'mushroom',
        'grass',
        'rock',
      ],
    },
    dunes: {
      name: '赤砂峡',
      x: 1820,
      y: 35,
      tree: 'cactus',
      art: 'rubyVein',
      plant: 'succulent',
      resource: 'ruby',
      color: '#f9ab6b',
      desc: '赤晶可锻剑，仙人掌可采果',
      hint: '烈日会加快饱食消耗',
      pool: [
        'cactus',
        'cactus',
        'cactus',
        'rock',
        'rock',
        'rubyVein',
        'rubyVein',
        'grass',
        'sticks',
        'deadTree',
        'stump',
      ],
    },
    marsh: {
      name: '荧沼泽',
      x: -1820,
      y: 35,
      tree: 'willow',
      art: 'reeds',
      plant: 'lotus',
      resource: 'reed',
      color: '#68d3b5',
      desc: '芦苇能制靴，沼泽遍布蘑菇',
      hint: '泥泞减速，穿靴可免疫',
      pool: [
        'willow',
        'willow',
        'willow',
        'reeds',
        'reeds',
        'mushroom',
        'mushroom',
        'sticks',
        'deadTree',
        'bush',
        'rock',
      ],
    },
    frost: {
      name: '霜牙岭',
      x: 0,
      y: -1240,
      tree: 'snowPine',
      art: 'iceVein',
      plant: 'snowRock',
      resource: 'ice',
      color: '#a0dafc',
      desc: '寒晶能锻斧，也能缝制雪裘',
      hint: '白昼也会失温，带上火把',
      pool: [
        'snowPine',
        'snowPine',
        'snowPine',
        'iceVein',
        'iceVein',
        'rock',
        'rock',
        'sticks',
        'deadTree',
        'bush',
        'stump',
      ],
    },
  }
  // 左右两片区域略向外张开，南北沿山麓起伏，渲染时也沿同一条线铺地。
  function edge(id, u) {
    if (id === 'dunes')
      return 930 + Math.max(0, Math.abs(u) - 610) * 1.17 + 56 * Math.sin(u / 166) + 32 * Math.sin(u / 58)
    if (id === 'marsh')
      return -930 - Math.max(0, Math.abs(u) - 610) * 1.17 + 64 * Math.sin(u / 143) - 26 * Math.sin(u / 53)
    if (id === 'frost') return -650 + 62 * Math.sin(u / 185) + 29 * Math.sin(u / 82)
    return 685 + 46 * Math.sin(u / 142) - 32 * Math.sin(u / 46)
  }
  function zoneAt(x, y) {
    if (x > edge('dunes', y)) return 'dunes'
    if (x < edge('marsh', y)) return 'marsh'
    if (y < edge('frost', x)) return 'frost'
    if (y > edge('meadow', x)) return 'meadow'
    return 'forest'
  }
  const wildlife = {}
  function animal(key, name, area, size, hp, speed, behavior, attack, loot, info) {
    wildlife[key] = { name, area, size, hp, speed, behavior, attack, loot, info }
  }
  // 每种动物都有自己的栖息地、警戒行为、移动速度和战利品。
  animal(
    'rabbit',
    '野兔',
    'forest',
    [46, 55],
    12,
    134,
    'shy',
    0,
    { meat: 1, hide: 1 },
    '受惊后沿直线逃跑，贴身出矛。'
  )
  animal(
    'fox',
    '赤狐',
    'forest',
    [92, 66],
    26,
    157,
    'shy',
    0,
    { meat: 1, hide: 2 },
    '警觉又敏捷，会在林中变向。'
  )
  animal(
    'hedgehog',
    '刺猬',
    'forest',
    [57, 44],
    20,
    46,
    'curl',
    4,
    { meat: 1, hide: 1 },
    '遇险会蜷起，近身打它会受刺伤。'
  )
  animal(
    'wolf',
    '灰狼',
    'forest',
    [119, 91],
    36,
    110,
    'night',
    10,
    { meat: 2, hide: 2 },
    '夜晚成群追猎，畏惧营火和火把。'
  )
  animal(
    'deer',
    '梅花鹿',
    'meadow',
    [94, 112],
    35,
    149,
    'shy',
    0,
    { meat: 2, hide: 2 },
    '感知距离很远，疾步靴便于追赶。'
  )
  animal(
    'boar',
    '野猪',
    'meadow',
    [111, 75],
    62,
    131,
    'guard',
    12,
    { meat: 3, hide: 2 },
    '遭到攻击才会冲向猎人。'
  )
  animal(
    'snake',
    '响尾蛇',
    'dunes',
    [71, 52],
    21,
    89,
    'hunter',
    7,
    { meat: 1, hide: 1 },
    '会主动咬人，保持矛尖距离。'
  )
  animal(
    'scorpion',
    '赤蝎',
    'dunes',
    [79, 59],
    39,
    101,
    'hunter',
    10,
    { ruby: 1, hide: 1 },
    '潜伏在砂岩间，击败可得赤晶。'
  )
  animal(
    'ram',
    '盘羊',
    'dunes',
    [102, 89],
    49,
    137,
    'guard',
    10,
    { meat: 2, hide: 2 },
    '平时吃草，受击后会顶撞。'
  )
  animal(
    'frog',
    '树蛙',
    'marsh',
    [52, 43],
    12,
    122,
    'hop',
    0,
    { meat: 1, reed: 1 },
    '在水泽间跳跃，停下时容易捕捉。'
  )
  animal(
    'gator',
    '短吻鳄',
    'marsh',
    [137, 71],
    71,
    85,
    'hunter',
    15,
    { meat: 3, hide: 3 },
    '沼泽中主动追击，穿靴更好周旋。'
  )
  animal(
    'crane',
    '丹顶鹤',
    'marsh',
    [80, 112],
    27,
    141,
    'shy',
    0,
    { meat: 1, reed: 3 },
    '靠近就会逃跑，常藏在芦苇间。'
  )
  animal(
    'owl',
    '雪鸮',
    'frost',
    [75, 78],
    24,
    147,
    'shy',
    0,
    { meat: 1, ice: 1 },
    '会向远处滑翔，羽间带有寒晶。'
  )
  animal(
    'bear',
    '白熊',
    'frost',
    [140, 99],
    89,
    119,
    'guard',
    18,
    { meat: 4, hide: 4 },
    '领地意识强，受伤后会猛扑。'
  )

  const seasons = [
    {
      name: '春',
      zone: 'meadow',
      kind: 'stagKing',
      title: '花冠鹿王',
      hp: 220,
      damage: 20,
      skill: '穿林冲锋',
      color: '#f99cbb',
      size: [228, 238],
      prize: 'bud',
      weather: '春日草木再生更快',
      guide: '沿红色长带冲锋，横向闪开。',
    },
    {
      name: '夏',
      zone: 'dunes',
      kind: 'lavaKing',
      title: '熔甲蝎皇',
      hp: 380,
      damage: 25,
      skill: '烈焰尾刺',
      color: '#ff8950',
      size: [250, 202],
      prize: 'sunstone',
      weather: '夏日白昼更容易饿',
      guide: '避开三处火圈，别踩余烬。',
    },
    {
      name: '秋',
      zone: 'marsh',
      kind: 'bogKing',
      title: '苔沼蟾王',
      hp: 510,
      damage: 26,
      skill: '毒沼跃击',
      color: '#d599fa',
      size: [235, 198],
      prize: 'amethyst',
      weather: '秋季采摘浆果更多',
      guide: '跃击后留下毒沼，拉开距离。',
    },
    {
      name: '冬',
      zone: 'frost',
      kind: 'iceKing',
      title: '霜脊巨熊',
      hp: 840,
      damage: 32,
      skill: '冰川震地',
      color: '#80ddff',
      size: [264, 225],
      prize: 'flake',
      weather: '冬夜失温更快',
      guide: '先砸内圈再震外环，及时折返。',
    },
  ]
  const bossData = {}
  for (const b of seasons) bossData[b.kind] = b
  const gear = {
    spear: {
      name: '石矛',
      slot: 'weapon',
      power: 22,
      life: 12,
      cost: { wood: 2, stone: 1, grass: 1 },
      desc: '攻击 22，可狩猎，出手距离远',
    },
    blade: {
      name: '赤晶剑',
      slot: 'weapon',
      power: 36,
      life: 32,
      cost: { ruby: 3, stone: 3, wood: 2 },
      desc: '攻击 36，近战出手更快',
    },
    frostAxe: {
      name: '寒晶斧',
      slot: 'weapon',
      power: 48,
      bonus: 30,
      life: 36,
      cost: { ice: 3, stone: 4, hide: 1 },
      desc: '攻击 48，击中首领破绽时伤害 +30',
    },
    poncho: {
      name: '草蓑衣',
      slot: 'body',
      def: 0.15,
      warm: 0.2,
      life: 16,
      cost: { grass: 4, wood: 1 },
      desc: '减伤 15%，保暖 20%',
    },
    leather: {
      name: '兽皮甲',
      slot: 'body',
      def: 0.38,
      warm: 0.15,
      life: 35,
      cost: { hide: 3, grass: 2, stone: 1 },
      desc: '减伤 38%，保暖 15%',
    },
    coat: {
      name: '霜绒裘',
      slot: 'body',
      def: 0.25,
      warm: 0.76,
      life: 30,
      cost: { hide: 3, ice: 2, reed: 1 },
      desc: '减伤 25%，保暖 76%',
    },
    boots: {
      name: '行路靴',
      slot: 'feet',
      haste: 0.15,
      cost: { reed: 2, grass: 3 },
      desc: '移速 +15%，无视沼泽减速',
    },
    wing: {
      name: '疾风靴',
      slot: 'feet',
      haste: 0.28,
      cost: { reed: 3, hide: 2, flower: 3 },
      desc: '移速 +28%，无视泥泞，闪避更快',
    },
    bud: { name: '花灵坠', slot: 'charm', desc: '饱食高于 50 时每秒恢复 1 生命' },
    sunstone: { name: '焰心坠', slot: 'charm', desc: '武器和徒手攻击伤害 +12' },
    amethyst: { name: '紫沼坠', slot: 'charm', desc: '攻击吸取 3 生命，免疫毒沼' },
    flake: { name: '冰魄坠', slot: 'charm', desc: '免疫失温，额外减伤 12%' },
  }
  const slots = { weapon: '武器', body: '护甲', feet: '靴子', charm: '护符' }
  const materials = { hide: '兽皮', flower: '野花', ruby: '赤晶', reed: '芦苇', ice: '寒晶' }
  const nodes = {
    blossom: ['flower', 2, 105, '采花'],
    rubyVein: ['ruby', 2, 150, '采矿'],
    reeds: ['reed', 3, 108, '割苇'],
    iceVein: ['ice', 2, 150, '采冰'],
    cactus: ['berry', 2, 115, '采果'],
  }
  return { zones, zoneAt, edge, wildlife, seasons, bossData, gear, slots, materials, nodes }
})()
if (typeof module !== 'undefined') module.exports = EmberExpedition
