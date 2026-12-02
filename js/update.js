const upd={reg:null,worker:null,applying:false,bar:null,hadController:false,pendingReload:false};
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
  if(upd.pendingReload){upd.applying=true;commitPending();try{await flushSave()}catch{}location.reload();return}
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
function checkUpdate(){if(upd.reg)return upd.reg.update().catch(()=>{});return Promise.resolve()}
async function checkUpdateNow(){
  const el=$('#updState');
  if(!upd.reg){if(el)el.textContent=t('upd.na');toast(t('upd.na'));return}
  if(el)el.textContent=t('upd.checking');
  try{await upd.reg.update()}catch{}
  await new Promise(r=>setTimeout(r,600));
  if(upd.worker||upd.reg.waiting||upd.reg.installing){if(el)el.textContent=t('update.msg');if(upd.reg.waiting&&!upd.worker)upd.worker=upd.reg.waiting;tryApply()}
  else{if(el)el.textContent=t('upd.latest');toast(t('upd.latest'))}
}
function setupSW(){
  if(!('serviceWorker'in navigator)||location.protocol==='file:'||BUILD.id==='dev')return;
  upd.hadController=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!upd.hadController){upd.hadController=true;return}
    if(updating){location.reload();return}
    upd.pendingReload=true;tryApply();
  });
  navigator.serviceWorker.register('./sw.js').then(reg=>{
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
