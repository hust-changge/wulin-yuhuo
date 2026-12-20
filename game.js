'use strict'

const canvas = wx.createCanvas()
const start = require('./app')
const storageKey = 'ember-save-1'
function size() {
  const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
  const w = info.windowWidth,
    h = info.windowHeight
  const safe = info.safeArea || { left: 0, top: 0, right: w, bottom: h }
  let menu
  try {
    menu = wx.getMenuButtonBoundingClientRect()
  } catch (_) {}
  return {
    w,
    h,
    ratio: info.pixelRatio,
    left: safe.left,
    top: safe.top,
    right: w - safe.right,
    bottom: h - safe.bottom,
    menu: menu && menu.bottom > 0 ? menu.bottom + 5 : 0,
  }
}
const game = start({
  canvas,
  size,
  image: () => wx.createImage(),
  frame: (fn) => requestAnimationFrame(fn),
  load: () => wx.getStorageSync(storageKey),
  save: (state) => wx.setStorageSync(storageKey, state),
  audio(path, volume, loop) {
    const a = wx.createInnerAudioContext()
    a.loop = loop
    a.volume = volume
    a.src = path
    return {
      play() {
        if (!loop) a.stop()
        a.play()
      },
      pause() {
        a.pause()
      },
    }
  },
})
function touch(action, event) {
  const list = event.changedTouches || event.touches
  for (let i = 0; i < list.length; i++) {
    const t = list[i]
    game[action](t.identifier, t.clientX, t.clientY)
  }
}
wx.onTouchStart((e) => touch('down', e))
wx.onTouchMove((e) => touch('move', e))
wx.onTouchEnd((e) => touch('up', e))
wx.onTouchCancel(() => game.cancel())
wx.onHide(() => game.suspend(true))
wx.onShow(() => {
  game.resize()
  game.suspend(false)
})
if (wx.onWindowResize) wx.onWindowResize(() => game.resize())
