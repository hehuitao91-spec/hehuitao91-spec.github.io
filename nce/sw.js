// 新概念式英语 v3.6 service worker — cache-first navigation, own-prefix cleanup only;
// four-book AI audio cached separately (nce-audio-v1), never precached, survives upgrades
var CACHE = "nce-style-v3.7";
var ACACHE = "nce-audio-v1";
var ICACHE = "nce-img-v1";
var audioFill = {};
var CORE = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf("nce-style-") === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
function rangeResponse(buf, range) {
  var total = buf.byteLength;
  var headers = { "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes" };
  if (!range) {
    headers["Content-Length"] = String(total);
    return new Response(buf, { status: 200, headers: headers });
  }
  var m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || (m[1] === "" && m[2] === "")) {
    headers["Content-Length"] = String(total);
    return new Response(buf, { status: 200, headers: headers });
  }
  var start, end;
  if (m[1] === "") {
    var suffix = parseInt(m[2], 10);
    if (!(suffix > 0)) {
      return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + total, "Accept-Ranges": "bytes" } });
    }
    start = Math.max(0, total - suffix); end = total - 1;
  } else {
    start = parseInt(m[1], 10);
    end = m[2] === "" ? total - 1 : Math.min(parseInt(m[2], 10), total - 1);
  }
  if (start >= total || start > end) {
    return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + total, "Accept-Ranges": "bytes" } });
  }
  headers["Content-Range"] = "bytes " + start + "-" + end + "/" + total;
  headers["Content-Length"] = String(end - start + 1);
  return new Response(buf.slice(start, end + 1), { status: 206, headers: headers });
}
function fillAudio(cache, href) {
  if (audioFill[href]) return Promise.resolve();
  audioFill[href] = 1;
  /* whole-file request without Range; only a 200 is stored, failures silent */
  return fetch(href).then(function (resp) {
    if (resp && resp.status === 200) return cache.put(href, resp);
  }).catch(function () {}).then(function () { delete audioFill[href]; });
}
function audioFetch(e, url, doneFill) {
  var range = e.request.headers.get("range"), tried = false;
  return caches.open(ACACHE).then(function (cache) {
    return cache.match(url.href).then(function (hit) {
      if (hit) {
        doneFill();
        return hit.arrayBuffer().then(function (buf) { return rangeResponse(buf, range); });
      }
      fillAudio(cache, url.href).then(doneFill, doneFill);
      tried = true;
      return fetch(e.request);
    });
  }).catch(function (err) {
    doneFill();
    if (tried) throw err;
    return fetch(e.request);
  });
}
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  if (/\/img\/(comic-)?(book[234]-)?unit\d\d\.webp$/.test(url.pathname)) {
    e.respondWith(caches.open(ICACHE).then(function (cache) {
      return cache.match(url.href).then(function (hit) {
        if (hit) return hit;
        return fetch(e.request).then(function (resp) {
          if (resp && resp.status === 200) {
            var copy = resp.clone();
            cache.put(url.href, copy).catch(function () {});
          }
          return resp;
        });
      });
    }));
    return;
  }
  if (/\/audio\/(book[234]-)?unit\d\d\.mp3$/.test(url.pathname)) {
    var doneFill;
    e.waitUntil(new Promise(function (resolve) { doneFill = resolve; }));
    e.respondWith(audioFetch(e, url, doneFill));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    var net = fetch(e.request).then(function (resp) {
      if (resp && resp.ok && !resp.redirected) {
        var copy = resp.clone();
        caches.open(CACHE).then(function (c) { return c.put(e.request, copy); }).catch(function () {});
      }
      return resp;
    }).catch(function () { return hit; });
    return hit || net;
  }));
});
