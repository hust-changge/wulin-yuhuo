;(function () {
  const canvas = document.querySelector('canvas')
  const saveKey = 'ember-save-1'
  const game = startEmber({
    canvas,
    size() {
      const style = getComputedStyle(document.body)
      const inset = (k) => parseFloat(style.getPropertyValue('--' + k)) || 0
      return {
        w: canvas.clientWidth,
        h: canvas.clientHeight,
        ratio: window.devicePixelRatio || 1,
        left: inset('l'),
        right: inset('r'),
        top: inset('t'),
        bottom: inset('b'),
      }
    },
    image: () => new Image(),
    frame: (fn) => requestAnimationFrame(fn),
    load: () => JSON.parse(localStorage.getItem(saveKey)),
    save: (data) => localStorage.setItem(saveKey, JSON.stringify(data)),
    audio(src, volume, loop) {
      const a = new Audio(src)
      a.volume = volume
      a.loop = loop
      return {
        play() {
          if (!loop) a.currentTime = 0
          const p = a.play()
          if (p) p.catch(() => {})
        },
        pause() {
          a.pause()
        },
      }
    },
  })
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    try {
      canvas.setPointerCapture(e.pointerId)
    } catch (_) {}
    game.down(e.pointerId, e.clientX, e.clientY)
  })
  window.addEventListener('pointermove', (e) => {
    game.move(e.pointerId, e.clientX, e.clientY)
    if (e.pointerType === 'mouse') canvas.style.cursor = game.hover(e.clientX, e.clientY)
  })
  window.addEventListener('pointerup', (e) => game.up(e.pointerId, e.clientX, e.clientY))
  window.addEventListener('pointercancel', game.cancel)
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  canvas.addEventListener('pointerleave', () => game.hover(-1, -1))
  for (const name of ['keydown', 'keyup'])
    window.addEventListener(name, (e) => {
      if (!e.metaKey && !e.ctrlKey && !e.altKey && game.key(e.code, name === 'keydown', e.repeat))
        e.preventDefault()
    })
  window.addEventListener('resize', game.resize)
  window.addEventListener('blur', game.cancel)
  window.addEventListener('pagehide', () => game.suspend(true))
  window.addEventListener('pageshow', () => game.suspend(false))
  document.addEventListener('visibilitychange', () => game.suspend(document.hidden))
})()
