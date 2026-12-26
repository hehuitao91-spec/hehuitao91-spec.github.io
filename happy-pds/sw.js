/* 快乐英语 happy-pds · Service Worker（GitHub Pages 部署版）
   缓存优先 + 后台更新；只清理自己前缀的旧缓存，不影响同站其他平台；
   永不缓存/返回重定向响应（防 Safari 导航报错）。 */
const V = 'happy-pds-v18';
const PREFIX = 'happy-pds-';
const AUDIO_CACHE = 'happy-pds-audio-v1'; // 音频独立缓存，升级不清
const CORE = ['./', 'emoji-img.js', 'audio/words-map.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
/* AI 单词发音 sprite：核心先行，32 块后台填充，不阻塞首屏 */
const AUDIO = [];
['aria','guy','sonia','ryan'].forEach(v => { for (let i = 0; i < 8; i++) AUDIO.push('audio/words/' + v + '-' + i + '.mp3'); });
function precacheAudio() {
  return caches.open(AUDIO_CACHE).then(c => c.keys()).then(reqs => {
    const paths = reqs.map(r => new URL(r.url).pathname);
    const missing = AUDIO.filter(u => !paths.some(p => p.endsWith('/' + u)));
    if (!missing.length) return null;
    return caches.open(AUDIO_CACHE).then(c => missing.reduce((p,u)=>p.then(()=>c.add(u).catch(()=>{})),Promise.resolve()));
  }).catch(() => {});
}
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.indexOf(PREFIX) === 0 && k !== V && k !== AUDIO_CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
    .then(() => precacheAudio()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  let u; try { u = new URL(r.url); } catch (err) { return; }
  if (u.origin !== location.origin) return;

  if (u.pathname.endsWith('.mp3')) {
    const fullReq = new Request(u.href);
    e.respondWith(caches.open(AUDIO_CACHE).then(c => c.match(fullReq)).then(hit => {
      const full = hit ? Promise.resolve(hit) : fetch(fullReq).then(res => {
        if (res && res.ok && !res.redirected) { const cp=res.clone(); caches.open(AUDIO_CACHE).then(c=>c.put(fullReq,cp)).catch(()=>{}); }
        return res;
      });
      const range = r.headers.get('range');
      if (!range) return full;
      return full.then(res => {
        if (!res || !res.ok) return res;
        return res.arrayBuffer().then(buf => {
          const m = /bytes=(\d*)-(\d*)/.exec(range);
          if (!m) return new Response(buf,{status:200,headers:{'Content-Type':'audio/mpeg','Accept-Ranges':'bytes'}});
          let start=m[1]?parseInt(m[1],10):buf.byteLength-parseInt(m[2],10);
          let end=m[1]&&m[2]?parseInt(m[2],10):buf.byteLength-1;
          start=Math.max(0,start); end=Math.min(end,buf.byteLength-1);
          if(start>end) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+buf.byteLength}});
          return new Response(buf.slice(start,end+1),{status:206,statusText:'Partial Content',headers:{'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Range':'bytes '+start+'-'+end+'/'+buf.byteLength,'Content-Length':String(end-start+1)}});
        });
      });
    }));
    return;
  }
  const req = r;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {
    const net = fetch(req).then(res => {
      if (res && res.ok && !res.redirected) {
        const cp = res.clone();
        caches.open(V).then(c => c.put(req, cp)).catch(() => {});
      }
      return res;
    }).catch(() => hit || (r.mode === 'navigate' ? caches.match('./') : undefined));
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
