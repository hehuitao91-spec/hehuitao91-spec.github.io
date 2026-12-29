// An embedded sample is a separate, temporary session. A normal learning tab
// always keeps the original IndexedDB namespace and its saved position.
(() => {
  const embedded = window !== parent
  if (!embedded || !(document.documentElement.hasAttribute('data-preview') ||
    new URLSearchParams(location.search).get('preview') === '1')) return
  document.documentElement.dataset.preview = 'true'
  const target = /^https?:$/.test(location.protocol) ? location.origin : '*'
  const send = (action, extra={}) => parent.postMessage({type:'ty-preview',action,...extra},target)
  window.TingPreview = {
    send,
    controls(handle){
      addEventListener('message', e=>{
        if (e.source!==parent || (target!=='*' && e.origin!==target) || e.data?.type!=='ty-control') return
        const action=e.data.action
        if (action==='ready?') return send('ready')
        if (['read','write','translate','words','pause'].includes(action)) handle(action)
      })
      send('ready')
    }
  }
})()
