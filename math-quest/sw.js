/* 发新版时：改 VER，并和 index.html 里的 APP_VER 保持一致 */
const VER = "5.5";
const CACHE = "math-quest-v5-" + VER;
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./apple-touch-icon.png", "./icon-192.png", "./icon-512.png", "./icon-maskable-192.png", "./icon-maskable-512.png", "./img/bg-beach.jpg", "./img/bg-castle.jpg", "./img/bg-forest.jpg", "./img/bg-home.jpg", "./img/bg-snow.jpg", "./img/bg-star.jpg", "./img/bg-volcano.jpg", "./img/hero-archer-atk.png", "./img/hero-archer-idle.png", "./img/hero-knight-atk.png", "./img/hero-knight-idle.png", "./img/hero-mage-atk.png", "./img/hero-mage-idle.png", "./img/hero-priest-atk.png", "./img/hero-priest-idle.png", "./img/mon-goblin-atk.png", "./img/mon-goblin-idle.png", "./img/mon-golem-atk.png", "./img/mon-golem-idle.png", "./img/mon-skeleton-atk.png", "./img/mon-skeleton-idle.png", "./img/mon-slime-atk.png", "./img/mon-slime-idle.png", "./img/mon-wolf-atk.png", "./img/mon-wolf-idle.png", "./img/hero-knight-idle1.png", "./img/hero-knight-idle2.png", "./img/hero-knight-idle3.png", "./img/hero-knight-idle4.png", "./img/hero-mage-idle1.png", "./img/hero-mage-idle2.png", "./img/hero-mage-idle3.png", "./img/hero-mage-idle4.png", "./img/hero-archer-idle1.png", "./img/hero-archer-idle2.png", "./img/hero-archer-idle3.png", "./img/hero-archer-idle4.png", "./img/hero-priest-idle1.png", "./img/hero-priest-idle2.png", "./img/hero-priest-idle3.png", "./img/hero-priest-idle4.png", "./img/mon-slime-idle1.png", "./img/mon-slime-idle2.png", "./img/mon-slime-idle3.png", "./img/mon-slime-idle4.png", "./img/mon-goblin-idle1.png", "./img/mon-goblin-idle2.png", "./img/mon-goblin-idle3.png", "./img/mon-goblin-idle4.png", "./img/mon-skeleton-idle1.png", "./img/mon-skeleton-idle2.png", "./img/mon-skeleton-idle3.png", "./img/mon-skeleton-idle4.png", "./img/mon-wolf-idle1.png", "./img/mon-wolf-idle2.png", "./img/mon-wolf-idle3.png", "./img/mon-wolf-idle4.png", "./img/mon-golem-idle1.png", "./img/mon-golem-idle2.png", "./img/mon-golem-idle3.png", "./img/mon-golem-idle4.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.indexOf("math-quest-") === 0 && k.indexOf("math-quest-v4-") !== 0 && k.indexOf("math-quest-v20-") !== 0 && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
function store(req, res) { if (res && res.ok && !res.redirected) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; }
self.addEventListener("fetch", (e) => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  if (req.mode === "navigate" || url.pathname.endsWith("/index.html") || url.pathname.endsWith("/")) {
    e.respondWith(fetch(req).then((res) => store(req, res)).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("./index.html")))
      .then((res) => res || new Response("离线中，且还没有缓存过页面。联网打开一次后就能离线玩了。", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } })));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => { const net = fetch(req).then((res) => store(req, res)).catch(() => null); return hit || net.then((res) => res || new Response("", { status: 504 })); }));
});
