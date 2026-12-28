/* 单词跑酷 离线缓存 v12：核心预缓存 + 导航缓存优先 + 后台更新。
   只清理 word-run- 前缀的旧缓存，绝不清同站其他平台的缓存；
   永不缓存、永不返回带重定向的响应（Safari 导航会报错）。 */
const VER = "word-run-v21", CORE = ["./", "words.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("word-run-") && k !== VER).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  const _u = new URL(r.url), _scope = new URL(self.registration.scope).pathname;
  const _isHome = _u.pathname === _scope || _u.pathname === _scope + "index.html";
  if (r.mode === "navigate" && !_isHome) return;
  e.respondWith(caches.open(VER).then(async c => {
    const hit = await c.match(r, { ignoreSearch: true }) || (r.mode === "navigate" ? await c.match("./") : null);
    const net = fetch(r).then(res => {
      if (res && res.ok && !res.redirected && (r.mode !== "navigate" || (res.headers.get("content-type") || "").includes("text/html"))) c.put(r.mode === "navigate" ? "./" : r, res.clone());
      return res;
    }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const res = await net;
    return (res && !res.redirected) ? res : (await c.match("./")) || Response.error();
  }));
});
