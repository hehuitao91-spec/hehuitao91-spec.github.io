/* 快乐英语 happy-pds · Service Worker（GitHub Pages 部署版）
   缓存优先 + 后台更新；只清理自己前缀的旧缓存，不影响同站其他平台；
   永不缓存/返回重定向响应（防 Safari 导航报错）。 */
const V = 'happy-pds-ios9-v1';
const PREFIX = 'happy-pds-ios9-';
const CORE = ['./', 'emoji-img.js', 'manifest.webmanifest', '../happy-pds/icon-192.png', '../happy-pds/icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.indexOf(PREFIX) === 0 && k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  let u; try { u = new URL(r.url); } catch (err) { return; }
  if (u.origin !== location.origin) return;
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => {
    const net = fetch(r).then(res => {
      if (res && res.ok && !res.redirected) {
        const cp = res.clone();
        caches.open(V).then(c => c.put(r, cp)).catch(() => {});
      }
      return res;
    }).catch(() => hit || (r.mode === 'navigate' ? caches.match('./') : undefined));
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
