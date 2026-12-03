const upd={reg:null,worker:null,applying:false,bar:null,hadController:false,pendingReload:false};

const remote={id:null,timer:0,busy:false,ok:true};
async function fetchRemoteBuild(){
  try{
    const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});
    remote.ok=r.ok;if(!r.ok)return null;
    const j=await r.json();
    return j&&typeof j.id==='string'?j:null;
  }catch{remote.ok=false;return null}
}
async function checkRemote(){
  if(remote.busy||BUILD.id==='dev'||navigator.onLine===false)return false;
  remote.busy=true;
  try{
    const j=await fetchRemoteBuild();
    if(j&&j.id!==BUILD.id){remote.id=j.id;upd.pendingReload=true;return true}
  }finally{remote.busy=false}
  return false;
}
async function hardReload(){
  try{await Promise.all(['./','./index.html','./sw.js','./version.json'].map(u=>fetch(u,{cache:'reload'}).catch(()=>{})))}catch{}
  try{if(window.caches){const ks=await caches.keys();await Promise.all(ks.filter(k=>k.startsWith('myphizyo-')).map(k=>caches.delete(k)))}}catch{}
  try{if(navigator.serviceWorker){const rs=await navigator.serviceWorker.getRegistrations();await Promise.all(rs.map(r=>r.unregister()))}}catch{}
  location.reload();
}
function editingNow(){
  if(printState||$('#onboard'))return true;
  if(modalStack.some(m=>m.edit))return true;
  const a=document.activeElement;
  return !!a&&isTextField(a)&&!!a.closest&&!!a.closest('#app')&&String(a.value||'').length>0&&a.id!=='searchInput';
}
function hideUpdateBar(){if(upd.bar){upd.bar.remove();upd.bar=null}}
function showUpdateBar(){
  if(upd.bar)return;
  const b=document.createElement('div');
  b.id='updateBar';b.className='update-bar';b.setAttribute('role','status');
  b.innerHTML=`<span>${t('update.msg')}</span><button type="button" class="btn small" data-u="go">${t(upd.pendingReload?'upd.reload':'update.now')}</button>`;
  document.body.append(b);upd.bar=b;
  b.addEventListener('click',e=>{if(e.target.closest('[data-u=go]'))applyUpdate(true)});
}
async function applyUpdate(manual){
  if(upd.applying)return;
  if(upd.pendingReload&&!(remote.id&&upd.worker)){upd.applying=true;updating=true;hideUpdateBar();commitPending();try{await flushSave()}catch{}if(remote.id&&!upd.worker){await hardReload();return}location.reload();return}
  if(!upd.worker)return;
  upd.applying=true;updating=true;hideUpdateBar();
  commitPending();
  try{await flushSave()}catch{}
  try{upd.worker.postMessage({type:'SKIP_WAITING'})}catch{upd.applying=false;updating=false}
}
function tryApply(){
  if(upd.applying||(!upd.worker&&!upd.pendingReload))return;
  if(editingNow()){showUpdateBar();return}
  applyUpdate(false);
}
function updateSafePoint(){if(upd.worker||upd.pendingReload)setTimeout(tryApply,60)}
let lastSw=0;
function checkUpdate(){if(!upd.reg)return Promise.resolve();const n=Date.now();if(n-lastSw<600000)return Promise.resolve();lastSw=n;return upd.reg.update().catch(()=>{})}
async function checkUpdateNow(){
  const el=$('#updState');
  const say=k=>{if(el)el.textContent=t(k)};
  if(BUILD.id==='dev'){say('upd.na');toast(t('upd.na'));return}
  say('upd.checking');
  let found=false;
  if(upd.reg){
    try{await upd.reg.update()}catch{}
    await new Promise(r=>setTimeout(r,600));
    if(upd.worker||upd.reg.waiting||upd.reg.installing){
      if(upd.reg.waiting&&!upd.worker)upd.worker=upd.reg.waiting;
      found=true;
    }
  }
  if(!found)found=await checkRemote();
  if(found){say('update.msg');tryApply();if(upd.bar===null&&!upd.applying)showUpdateBar()}
  else{say('upd.latest');toast(t('upd.latest'))}
}
function setupSW(){
  if(BUILD.id!=='dev'&&location.protocol!=='file:'){
    let last=0,fails=0;const poll=()=>{if(document.visibilityState!=='visible'||navigator.onLine===false)return;const now=Date.now();if(now-last<600000*(1+Math.min(fails,5)))return;last=now;checkRemote().then(f=>{fails=remote.ok?0:fails+1;if(f)tryApply()})};
    document.addEventListener('visibilitychange',poll);
    addEventListener('online',poll);
    addEventListener('pageshow',e=>{if(e.persisted)poll()});
    setInterval(poll,900000);
    setTimeout(poll,4000+Math.random()*16000);
  }
  if(!('serviceWorker'in navigator)||location.protocol==='file:'||BUILD.id==='dev')return;
  upd.hadController=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!upd.hadController){upd.hadController=true;return}
    if(updating){location.reload();return}
    upd.pendingReload=true;tryApply();
  });
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
    upd.reg=reg;
    const watch=w=>{if(!w)return;w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller){upd.worker=w;tryApply()}})};
    if(reg.waiting&&navigator.serviceWorker.controller){upd.worker=reg.waiting;tryApply()}
    reg.addEventListener('updatefound',()=>watch(reg.installing));
    if(reg.installing)watch(reg.installing);
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){checkUpdate();tryApply()}});
    addEventListener('online',()=>checkUpdate());
    setInterval(()=>{if(document.visibilityState==='visible')checkUpdate()},3600000);
    setInterval(()=>{if(upd.worker||upd.pendingReload)tryApply()},20000);
    checkUpdate();
  }).catch(()=>{});
}
async function showWhatsNew(force){
  let data=null;
  try{const r=await fetch('data/whatsnew.json');if(r.ok)data=await r.json()}catch{}
  const items=data&&data.items&&(data.items[lang]||data.items.en||data.items.ar);
  if(!Array.isArray(items)||!items.length){if(force)toast(t('upd.na'));return}
  openModal(t('new.title'),`<p class="muted" style="margin:0 0 .6rem">${t('new.ver',{v:esc(APP_VERSION)})}</p><ul class="new-list">${items.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`,{hideOk:true})
}
function whatsNewOnce(){
  if(BUILD.id==='dev')return;
  let seen=null;
  try{seen=localStorage.getItem('myphizyo.seenBuild')}catch{}
  const hadData=db.settings.onboarded||db.patients.length>0;
  try{localStorage.setItem('myphizyo.seenBuild',BUILD.id)}catch{}
  if(seen&&seen!==BUILD.id&&hadData)showWhatsNew(false);
}
