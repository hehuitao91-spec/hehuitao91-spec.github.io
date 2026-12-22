/* 单词跑酷 2.5D 独立新版 离线缓存
   缓存名用独立前缀 word-run25-，只清理自身前缀，绝不清同站其他平台/旧版的缓存；
   永不缓存、永不返回带重定向的响应（Safari 导航会报错）。
   发布到正式目录时如需与旧版衔接，再改缓存名（见 REPORT.md）。 */
const VER = "word-run25-v54";
const CORE = [
  "./", "words.js", "manifest.webmanifest",
  "icon-192.png", "icon-512.png", "apple-touch-icon.png",
  "assets/bg.webp", "assets/stone.webp", "assets/tree.webp", "assets/bush.webp",
  "assets/boy-run1.webp", "assets/boy-run2.webp", "assets/boy-jump.webp",
  "assets/boy-win.webp", "assets/boy-hurt.webp", "assets/boy-dash.webp",
  "assets/boy-idle.webp", "assets/boy-run3.webp", "assets/boy-run4.webp", "assets/girl-run3.webp", "assets/girl-run4.webp", "assets/boy-front.webp", "assets/girl-front.webp",
  "assets/girl-run1.webp", "assets/girl-run2.webp", "assets/girl-jump.webp", "assets/girl-win.webp", "assets/girl-hurt.webp", "assets/girl-dash.webp", "assets/girl-idle.webp",
  "assets/coin.webp", "assets/heart.webp", "assets/rocket.webp",
  "assets/star.webp", "assets/chest.webp",
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("word-run25-") && k !== VER).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.open(VER).then(async c => {
    const hit = await c.match(r, { ignoreSearch: true }) || (r.mode === "navigate" ? await c.match("./") : null);
    const net = fetch(r).then(res => {
      if (res && res.ok && !res.redirected) c.put(r.mode === "navigate" ? "./" : r, res.clone());
      return res;
    }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const res = await net;
    return (res && !res.redirected) ? res : (await c.match("./")) || Response.error();
  }));
});
