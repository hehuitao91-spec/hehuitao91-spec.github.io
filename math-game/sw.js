/* 发新版时：把下面的 VER 和 index.html 里的 APP_VER 一起改（例如 1.1 -> 1.2），旧缓存会在激活时自动清掉。 */
const VER = "1.1";
const CACHE = "math-arcade-" + VER;
const CORE = [
  "./", "./index.html", "./manifest.webmanifest",
  "./apple-touch-icon.png", "./icon-192.png", "./icon-512.png",
  "./icon-maskable-192.png", "./icon-maskable-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k.indexOf("math-arcade-") === 0 && k !== CACHE).map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

function store(req, res) {
  if (res && res.ok && !res.redirected) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
  }
  return res;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  /* 页面本身：网络优先，保证发新版后第一次打开就是新的；断网时用缓存 */
  if (req.mode === "navigate" || url.pathname.endsWith("/index.html") || url.pathname.endsWith("/")) {
    e.respondWith(
      fetch(req).then((res) => store(req, res)).catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("./index.html"))
      ).then((res) => res || new Response("离线中，且还没有缓存过页面。联网打开一次后就能离线玩了。", {
        status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" }
      }))
    );
    return;
  }

  /* 其他静态资源：缓存优先，后台更新 */
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      const net = fetch(req).then((res) => store(req, res)).catch(() => null);
      return hit || net.then((res) => res || new Response("", { status: 504 }));
    })
  );
});
