const CACHE='myphizyo-web-v14';const FONTS='myphizyo-fonts-v1';
const CORE=['./', './index.html', './offline.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './fonts/dm-sans-latin.woff', './css/base.css', './css/design.css', './css/features.css', './css/report.css', './css/redesign.css', './js/actions.js', './js/core.js', './js/editors.js', './js/home.js', './js/main.js', './js/nav.js', './js/pages.js', './js/patient-detail.js', './js/patients-list.js', './js/preboot.js', './js/reports.js', './js/search-library.js', './js/share-ics.js', './js/shell.js', './js/today-calendar.js', './js/ui-kit.js', './js/ui-modal.js', './data/i18n.json', './data/icons.json', './data/protocols.json', './data/user_guide.json', './data/user_guide_en.json', './data/user_guide_fa.json', './data/user_guide_tr.json'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE)))});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&k!==FONTS).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',event=>{if(event.data&&event.data.type==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com'){event.respondWith(caches.open(FONTS).then(c=>c.match(req).then(hit=>{const net=fetch(req).then(res=>{if(res.ok||res.type==='opaque')c.put(req,res.clone());return res}).catch(()=>hit);return hit||net})));return}
 if(url.origin!==location.origin)return;
 if(req.mode==='navigate'||url.pathname.endsWith('/index.html')){
  event.respondWith(fetch(req).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put('./index.html',copy))}return res}).catch(()=>caches.match('./index.html',{ignoreSearch:true}).then(r=>r||caches.match('./offline.html'))));return;
 }
 event.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}return res})));
});
