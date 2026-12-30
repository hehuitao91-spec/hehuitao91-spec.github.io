// 汉字笔顺练习 service worker
// 缓存只清自身前缀 hanzi-stroke-，绝不影响同站其他平台
// 每次发布改动任何文件，都要把版本号加一，否则老用户继续用旧缓存
const CACHE = 'hanzi-stroke-v8';
const CORE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'vendor/hanzi-writer.min.js',
  'data/char-data.js'
];
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      // 逐个缓存、单个失败不拖垮整个离线（图标晚到也能先离线）
      .then(cache => Promise.allSettled(CORE.map(u => cache.add(new Request(u, { cache: 'reload' })))))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k.startsWith('hanzi-stroke-') && k !== CACHE)
          .map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 表外字 CDN 数据：缓存优先，取到后存入自身缓存供离线
  const isCdnData = url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('hanzi-writer-data');
  if (url.origin !== self.location.origin && !isCdnData) return;
  if (req.mode === 'navigate') {
    // 非首页导航（如直接打开 sw.js）放行网络，绝不写入首页缓存防污染
    const scopePath = new URL(self.registration.scope).pathname;
    if (url.pathname !== scopePath && url.pathname !== scopePath + 'index.html') return;
    // 导航缓存优先（后台更新），离线冷启动不白屏
    event.respondWith(
      caches.match('index.html').then(cached => {
        const network = fetch(req).then(res => {
          if (res && res.ok && (res.headers.get('content-type') || '').includes('text/html')) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put('index.html', copy));
          }
          return res;
        }).catch(() => cached);
        return cached || network;
      })
    );
    return;
  }
  // 静态资源与笔顺数据分块：缓存优先，缺失走网络并存入
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(cached => {
      if (cached) return cached;
      return fetch(req).then(res => {
        if (res && (res.ok || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
