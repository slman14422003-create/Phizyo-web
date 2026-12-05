const BUILD='88b3e499';
const PRECACHE=["./assets/app.2271b645.css","./assets/app.b8b132e4.js","./chunks/ics.c495ea4e.js","./chunks/palette.d29e1853.js","./chunks/reports.2e0643f7.js","./css/report.css","./data/i18n/ar.json","./data/i18n/en.json","./data/i18n/es.json","./data/i18n/fa.json","./data/i18n/fr.json","./data/i18n/tr.json","./data/i18n/ur.json","./data/icons.json","./data/protocols.json","./data/user_guide.json","./data/user_guide_en.json","./data/user_guide_fa.json","./data/user_guide_tr.json","./data/whatsnew.json","./fonts/DMSans-OFL.txt","./fonts/dm-sans-latin.woff","./fonts/phizyo-arabic-bold.woff","./fonts/phizyo-arabic-regular.woff","./icon-180.png","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./manifest.webmanifest","./offline.html","./index.html"];
const CACHE='myphizyo-'+BUILD;
const STAMP='./__stamp';
/* Install is all-or-nothing: if any file fails (after one retry) the install
   fails and the old worker keeps serving, so a half-downloaded build never
   replaces a working one. */
async function precache(cache,u){
  for(let i=0;i<2;i++){
    try{
      const res=await fetch(new Request(u,{cache:'reload'}));
      if(!res.ok)throw new Error(u);
      await cache.put(u,res);
      return;
    }catch(e){if(i)throw e}
  }
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await Promise.all(PRECACHE.map(u=>precache(cache,u)));
    await cache.put(STAMP,new Response(String(Date.now())));
  })());
});
/* Keep the newest older cache for one more generation: a tab still running the
   previous build can then load its lazy chunks instead of crashing. */
async function stampOf(k){
  try{
    const r=await (await caches.open(k)).match(STAMP);
    return r?Number(await r.text())||0:0;
  }catch{return 0}
}
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const others=(await caches.keys()).filter(k=>k.startsWith('myphizyo-')&&k!==CACHE);
    const stamps=await Promise.all(others.map(async k=>[k,await stampOf(k)]));
    stamps.sort((a,b)=>b[1]-a[1]);
    await Promise.all(stamps.slice(1).map(([k])=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const url=(event.notification.data&&event.notification.data.url)||'./?action=today';
  event.waitUntil((async()=>{
    const list=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const c of list){
      if('focus' in c){
        try{await c.focus()}catch{}
        c.postMessage({type:'PHZ_OPEN'});
        return;
      }
    }
    if(self.clients.openWindow)await self.clients.openWindow(url);
  })());
});
self.addEventListener('message',event=>{if(event.data&&event.data.type==='SKIP_WAITING')self.skipWaiting()});
async function fromOld(req){
  const keys=await caches.keys();
  for(const k of keys){
    if(k===CACHE||!k.startsWith('myphizyo-'))continue;
    const hit=await (await caches.open(k)).match(req,{ignoreSearch:true});
    if(hit)return hit;
  }
  return null;
}
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==location.origin)return;
  if(url.pathname.endsWith('/version.json'))return;
  if(req.mode==='navigate'){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      const hit=await cache.match('./index.html',{ignoreSearch:true});
      if(hit)return hit;
      try{return await fetch(req)}catch{return (await cache.match('./offline.html'))||Response.error()}
    })());
    return;
  }
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const hit=await cache.match(req,{ignoreSearch:true});
    if(hit)return hit;
    try{
      const res=await fetch(req);
      if(res.ok){
        if(res.type==='basic')cache.put(req,res.clone());
        return res;
      }
      return (await fromOld(req))||res;
    }catch{return (await fromOld(req))||Response.error()}
  })());
});
