// This entry only hosts the game. Portrait and landscape are both supported:
// the frame always fills the stage and the game adapts to the aspect ratio.
// No forced rotation and no orientation lock, so the phone can be held
// either way and rotating mid-race just relayouts.
(() => {
  const stage = document.getElementById('racingStage')
  const frame = document.getElementById('racingFrame')
  const loading = document.getElementById('loading')
  const mobile = navigator.maxTouchPoints > 0 || matchMedia('(any-pointer: coarse)').matches
  const origin = location.protocol === 'file:' ? '*' : location.origin
  async function fullscreen(auto) {
    try {
      if (document.fullscreenElement === stage) {
        if (!auto) await document.exitFullscreen()
        return
      }
      await stage.requestFullscreen({navigationUI:'hide'})
    } catch {
      if (!auto) frame.contentWindow.postMessage({type:'tingye-fullscreen-unavailable'}, origin)
    }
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
  frame.src = 'racing/index.html?v=laps-1'
})()
