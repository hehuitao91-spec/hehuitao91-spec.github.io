// Apply the saved choice before first paint. File previews may have opaque origins.
(() => {
  const key = 'tingye.theme'
  const doc = document.documentElement
  const embedded = parent !== window
  const target = window.origin && window.origin !== 'null' ? window.origin : '*'
  const valid = value => value === 'D' || value === 'A'
  const read = () => {
    try { return localStorage.getItem(key) } catch { return null }
  }
  const oldLink = /^#[ABCD]$/.test(location.hash) && (location.pathname.endsWith('learn.html') || doc.dataset.view === 'learn')
  let theme = (oldLink ? location.hash.slice(1) : read()) === 'A' ? 'A' : 'D'
  doc.dataset.look = theme
  const send = (to,type) => to?.postMessage({type,theme},target)
  const frames = () => [...document.querySelectorAll('#app')]
  const sync = () => frames().forEach(frame=>send(frame.contentWindow,'tingye-style'))
  function paint(next,save=false) {
    if (!valid(next)) return
    const changed = next !== theme
    theme = next
    doc.dataset.look = theme
    document.querySelectorAll('#looks button').forEach(button=>{
      button.setAttribute('aria-pressed', String(button.dataset.theme === theme))
    })
    if (save) {
      try { if (read() !== theme) localStorage.setItem(key,theme) } catch {}
    }
    if (changed) {
      sync()
      document.dispatchEvent(new Event('tingye-theme'))
    }
  }
  if (oldLink) {
    const url = new URL(location.href)
    url.hash = ''
    if (doc.dataset.view==='learn') url.searchParams.set('view','learn')
    history.replaceState(null,'',url)
  }
  addEventListener('message',e=>{
    if (target !== '*' && e.origin !== target) return
    if (embedded && e.source === parent && e.data?.type === 'tingye-style') {
      paint(e.data.theme)
    } else if (e.source && frames().some(frame=>frame.contentWindow === e.source)) {
      if (e.data?.type === 'tingye-ready') sync()
      if (e.data?.type === 'tingye-choice') paint(e.data.theme,true)
    }
  })
  document.addEventListener('DOMContentLoaded',()=>{
    const group=document.getElementById('looks')
    group?.addEventListener('click',e=>{
      const button=e.target.closest('button[data-theme]')
      if (!button) return
      paint(button.dataset.theme,true)
      if(embedded) send(parent,'tingye-choice')
    })
    paint(theme,oldLink || ['B','C'].includes(read()))
    if(embedded) send(parent,'tingye-ready')
    else sync()
  })
  addEventListener('pageshow',e=>{
    if (!e.persisted) return
    if (embedded) send(parent,'tingye-ready')
    else paint(read())
  })
  addEventListener('storage',e=>{
    if (e.key === key && !embedded) paint(e.newValue)
  })
})()
