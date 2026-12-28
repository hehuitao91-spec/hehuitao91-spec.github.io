/* 单词农场 · Service Worker: 核心预缓存 + 导航缓存优先 + 后台更新
   只清理自身前缀 word-farm- 的缓存, 不动同站其他平台。
   永不缓存、永不返回 redirected 响应(Safari 导航会报错)。 */
const V = 'word-farm-v3';
const CORE = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('word-farm-') && k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
function clean(res) {
  if (!res || !res.redirected) return res;
  return new Response(res.body, { status: 200, statusText: 'OK', headers: res.headers });
}
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  let u; try { u = new URL(r.url); } catch (err) { return; }
  if (u.origin !== location.origin) return;
  if (r.mode === 'navigate') {
    const scopePath = new URL(self.registration.scope).pathname;
    if (u.pathname !== scopePath && u.pathname !== scopePath + 'index.html') return;
    e.respondWith(caches.open(V).then(c => c.match('./')).then(hit => {
      const net = fetch(r).then(res => {
        if (res && res.ok && !res.redirected && (res.headers.get('content-type') || '').includes('text/html')) {
          const cp = res.clone();
          caches.open(V).then(c => c.put('./', cp)).catch(() => {});
        }
        return clean(res);
      }).catch(() => hit ? clean(hit)
        : new Response('离线缓存还没准备好，请联网打开一次再断网使用。',
            { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
      return hit ? clean(hit) : net;
    }));
    return;
  }
  e.respondWith(caches.open(V).then(c => c.match(r, { ignoreSearch: true })).then(hit => {
    const net = fetch(r).then(res => {
      if (res && res.ok && !res.redirected) {
        const cp = res.clone();
        caches.open(V).then(c => c.put(r, cp)).catch(() => {});
      }
      return res;
    }).catch(() => hit);
    return (hit && !hit.redirected) ? hit : net;
  }));
});
