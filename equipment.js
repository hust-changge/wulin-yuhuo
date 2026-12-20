'use strict'

function makeEquipment(E, emit, tip) {
  const { gear } = E

  function init(s) {
    s.equipped = { weapon: s.items.spear ? 'spear' : '', body: '', feet: '', charm: '' }
    for (const key of Object.keys(gear)) {
      if (!s.items[key]) s.items[key] = 0
      if (gear[key].life && !s.durability[key]) s.durability[key] = 0
    }
    for (const key of Object.keys(E.materials)) if (!s.items[key]) s.items[key] = 0
  }

  function stats(s) {
    const { weapon, body, feet, charm } = s.equipped
    const armor = gear[body] || {},
      shoes = gear[feet] || {}
    const attack = (weapon ? gear[weapon].power : 8) + (charm === 'sunstone' ? 12 : 0)
    return {
      attack,
      armor: (armor.def || 0) + (charm === 'flake' ? 0.12 : 0),
      warm: charm === 'flake' ? 1 : armor.warm || 0,
      speed: 1 + (shoes.haste || 0),
      dodge: feet === 'wing' ? 1.45 : 2.35,
      recovery: weapon === 'blade' ? 0.34 : weapon === 'frostAxe' ? 0.56 : 0.44,
    }
  }

  function canMake(s, key) {
    const item = gear[key]
    if (!item) return '未知装备'
    if (s.items[key]) return '已经拥有'
    if (!item.cost) return '击败对应首领后获得'
    for (const k in item.cost) {
      if (s.items[k] < item.cost[k]) return '材料不足'
    }
    return ''
  }

  function equip(s, key) {
    if (s.status !== 'playing') return false
    const item = gear[key]
    if (!item || !s.items[key]) return tip(s, '尚未拥有这件装备')
    const slot = item.slot,
      putOn = s.equipped[slot] !== key
    s.equipped[slot] = putOn ? key : ''
    emit(s, 'equip', (putOn ? '穿戴了' : '卸下了') + item.name)
    return true
  }

  function make(s, key) {
    if (s.status !== 'playing') return false
    const reason = canMake(s, key)
    if (reason) return tip(s, reason)
    const item = gear[key]
    for (const k in item.cost) s.items[k] -= item.cost[k]
    s.items[key] = 1
    if (item.life) s.durability[key] = item.life
    s.equipped[item.slot] = key
    emit(s, 'equip', item.name + '已装备')
    return true
  }

  // 装备按独立耐久存入背包，切换装备不会刷新耐久。
  function wear(s, key) {
    const item = gear[key]
    if (!item || !item.life || !s.items[key]) return
    if (--s.durability[key] === 0) {
      s.items[key] = 0
      if (s.equipped[item.slot] === key) s.equipped[item.slot] = ''
      emit(s, 'tip', item.name + '已损坏，请重新制作')
    }
  }
  function repair(s, key) {
    if (s.status !== 'playing') return false
    const item = gear[key]
    if (!item || !s.items[key] || !item.life) return tip(s, '这件装备无法修理')
    if (s.durability[key] === item.life) return tip(s, '耐久已经满了')
    if (!s.items.wood || !s.items.stone) return tip(s, '修理需木材和石头各 1 份')
    s.items.wood--
    s.items.stone--
    s.durability[key] = item.life
    emit(s, 'equip', item.name + '已修复')
    return true
  }
  function grant(s, key) {
    s.items[key] = 1
    if (!s.equipped.charm) s.equipped.charm = key
  }
  return { init, stats, canMake, equip, make, wear, repair, grant }
}
if (typeof module !== 'undefined') module.exports = makeEquipment
