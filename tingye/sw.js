const CACHE='tingye-v1';
const ASSETS=["./", "learn.html", "apple-touch-icon.png", "examples/Cloud Detective.txt", "examples/Our Garden.srt", "examples/Space Trip.csv", "icon-192.png", "icon-512.png", "library/app.js", "library/art/boat.svg", "library/art/camp.svg", "library/art/picnic.svg", "library/book-picker.js", "library/formats.js", "library/forms.css", "library/icons.js", "library/link-example.js", "library/link-import.js", "library/ocr.js", "library/page-picker.js", "library/page-text.js", "library/pdf-book.js", "library/player.js", "library/scan-picker.js", "library/storage.js", "library/stories.js", "library/studio.css", "library/transfer.js", "library/word-dict.js", "manifest.webmanifest", "site/assets/chat.svg", "site/assets/listen-night.jpg", "site/assets/listen.jpg", "site/assets/logo.svg", "site/assets/translate-night.jpg", "site/assets/translate.jpg", "site/assets/words-night.jpg", "site/assets/words.jpg", "site/assets/write-night.jpg", "site/assets/write.jpg", "site/bear.css", "site/bear.js", "site/links.js", "site/preview.css", "site/preview.js", "site/site.css", "site/site.js", "site/sw-register.js", "site/theme.css", "site/theme.js", "vendor/LICENSE-JSZip.txt", "vendor/LICENSE-Lucide.txt", "vendor/LICENSE-PDFjs.txt", "vendor/LICENSE-Tesseract.txt", "vendor/jszip.min.js", "vendor/ocr-bundle.js", "vendor/pdf.js", "vendor/pdf.worker.js"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(ASSETS.map(u=>c.add(u)))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('tingye-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==location.origin)return;
  if(e.request.mode==='navigate'){
    e.respondWith(fetch(e.request).then(res=>{
      if(res.ok&&(url.pathname.endsWith('/tingye/')||url.pathname.endsWith('/tingye/index.html')||url.pathname.endsWith('/tingye/learn.html'))){
        const copy=res.clone();
        caches.open(CACHE).then(c=>c.put(url.pathname.endsWith('learn.html')?'learn.html':'./',copy)).catch(()=>{});
      }
      return res;
    }).catch(()=>caches.match(url.pathname.endsWith('learn.html')?'learn.html':'./').then(hit=>hit||caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>hit||fetch(e.request).then(res=>{
    if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{});}
    return res;
  })));
});
