// This entry only hosts the game. Keep its viewport landscape on mobile even
// when the browser does not support the Screen Orientation API.
(() => {
  const stage = document.getElementById('racingStage')
  const frame = document.getElementById('racingFrame')
  const loading = document.getElementById('loading')
  const mobile = navigator.maxTouchPoints > 0 || matchMedia('(any-pointer: coarse)').matches
  const origin = location.protocol === 'file:' ? '*' : location.origin
  let locked = false
  function layout() {
    if (!mobile) return
    const w = stage.clientWidth, h = stage.clientHeight
    frame.style.width = Math.max(w, h) + 'px'
    frame.style.height = Math.min(w, h) + 'px'
    frame.classList.toggle('sideways', h > w)
  }
  if (mobile) {
    layout()
    if (window.ResizeObserver) new ResizeObserver(layout).observe(stage)
    window.addEventListener('resize', layout)
  }
  function unlock() {
    if (locked) screen.orientation?.unlock?.()
    locked = false
  }
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement !== stage) unlock()
    layout()
  })
  async function fullscreen(auto) {
    try {
      if (document.fullscreenElement === stage) {
        if (!auto) await document.exitFullscreen()
        return
      }
      await stage.requestFullscreen({navigationUI:'hide'})
    } catch {
      if (!auto) frame.contentWindow.postMessage({type:'tingye-fullscreen-unavailable'}, origin)
      return
    }
    if (!mobile || !screen.orientation?.lock) return
    try {
      await screen.orientation.lock('landscape')
      locked = true
      if (document.fullscreenElement !== stage) unlock()
    } catch { /* Layout still works on iOS and embedded browsers. */ }
  }
  const retry = setTimeout(() => {
    loading.querySelector('span').textContent = '加载时间较长，请检查网络'
    loading.querySelector('a').hidden = false
  }, 15000)
  window.addEventListener('message', event => {
    if (event.source !== frame.contentWindow || (origin !== '*' && event.origin !== origin)) return
    switch (event.data?.type) {
      case 'tingye-ready':
        clearTimeout(retry)
        loading.hidden = true
        frame.focus({preventScroll:true})
        break
      case 'tingye-racing-fullscreen': fullscreen(false); break
      case 'tingye-racing-start':
        if (mobile && document.fullscreenEnabled) fullscreen(true)
        break
    }
  })
  frame.src = 'racing/index.html?v=game-only-1'
})()
