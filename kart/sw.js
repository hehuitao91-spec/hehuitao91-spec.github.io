const CACHE='kart-v7';
const ASSETS=["./", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "index.html", "learn.html", "manifest.webmanifest", "racing/index.html", "racing/src/audio.js", "racing/src/banks.js", "racing/src/courses.js", "racing/src/extra-questions.js", "racing/src/game-logic.js", "racing/src/kart-acoustic.js", "racing/src/kart-advanced.js", "racing/src/kart-audio.js", "racing/src/kart-car.js", "racing/src/kart-christmas.js", "racing/src/kart-coast.js", "racing/src/kart-drag.js", "racing/src/kart-game.css", "racing/src/kart-game.js", "racing/src/kart-garage.js", "racing/src/kart-garage3d.js", "racing/src/kart-jumps.js", "racing/src/kart-lobby.js", "racing/src/kart-model.js", "racing/src/kart-music.js", "racing/src/kart-race.js", "racing/src/kart-scene.js", "racing/src/kart-speech.js", "racing/src/kart-summer.js", "racing/src/kart-textbook-pds.js", "racing/src/kart-trail.js", "racing/src/kart-winter.js", "racing/src/kart-words.js", "racing/src/stages.js", "racing/vendor/LICENSE-SheetJS.txt", "racing/vendor/LICENSE-Three.txt", "racing/vendor/sheetjs.full.min.js", "racing/vendor/three.min.js", "site/assets/logo.svg", "site/game-host.js", "site/theme.css", "site/theme.js"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('kart-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>hit||fetch(e.request).then(res=>{
    const copy=res.clone();
    caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{});
    return res;
  }).catch(()=>caches.match('./'))));
});
