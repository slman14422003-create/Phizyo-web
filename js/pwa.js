const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||matchMedia('(display-mode: minimal-ui)').matches||navigator.standalone===true;
const isIosSafari=()=>isIos()&&!isStandalone()&&/Safari/.test(navigator.userAgent)&&!/CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent);
const canInstall=()=>!isStandalone()&&(!!window.__bip||isIosSafari());
function installItemHTML(){return canInstall()?`<button type="button" class="am-item" data-action="install-app"><span class="am-ico">${ico('download',18)}</span><span class="am-main">${t('pwa.install')}</span></button>`:''}
function installRows(){return canInstall()?[setRow({icon:'download',title:t('pwa.install'),sub:t('pwa.installSub'),ctl:btn(t(window.__bip?'pwa.install':'pwa.howTo'),'install-app','small')})]:[]}
async function installApp(){
  const e=window.__bip;
  if(e){
    window.__bip=null;
    try{e.prompt();await e.userChoice}catch{}
    fillAcctMenu();if(page==='settings')render();
    return;
  }
  if(isIosSafari())openIosGuide();
}
function openIosGuide(){
  const share=`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>`;
  openModal(t('pwa.iosTitle'),`<ol class="ios-steps"><li><span class="ios-ico">${share}</span><span>${t('pwa.ios1')}</span></li><li><span class="ios-ico">${ico('plus',18)}</span><span>${t('pwa.ios2')}</span></li><li><span class="ios-ico">${ico('check',18)}</span><span>${t('pwa.ios3')}</span></li></ol>`,{hideOk:true,sheet:true})
}
addEventListener('phz-bip',()=>{fillAcctMenu();if(page==='settings'&&!modalStack.length)render()});
addEventListener('appinstalled',()=>{window.__bip=null;fillAcctMenu();if(page==='settings'&&!modalStack.length)render()});
async function persistAsk(){
  const el=$('#persistState');
  if(!(navigator.storage&&navigator.storage.persist)){toast(t('pwa.persistNa'));return}
  let ok=false;
  try{ok=!!(await navigator.storage.persist())}catch{}
  persisted=ok;
  toast(t(ok?'pwa.persistGranted':'pwa.persistDenied'));
  if(page==='settings'&&!modalStack.length)render();else if(el)el.textContent=t(ok?'set.persistOn':'set.persistOff')
}
function updateOnline(){
  const bar=$('#offlineBar');if(!bar)return;
  const off=navigator.onLine===false;
  bar.hidden=!off;
  document.documentElement.classList.toggle('is-offline',off);
}
function setupOnline(){
  const bar=$('#offlineBar');if(bar)bar.textContent=t('pwa.offline');
  addEventListener('online',updateOnline);addEventListener('offline',updateOnline);updateOnline();
}
function midnightTick(){
  const n=new Date(),next=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1,0,0,5).getTime()-n.getTime();
  setTimeout(()=>{if(!modalStack.length&&!printState)render();else navHTML();midnightTick()},Math.max(1000,next));
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&db){navHTML();if(page==='home'&&!modalStack.length&&!printState&&!$('#onboard'))render()}});
document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey||(e.key.toLowerCase()!=='k'&&e.code!=='KeyK'))return;
  if(!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
  if($('#onboard')||printState)return;
  e.preventDefault();
  if(document.getElementById('cmdPalette')){return}
  lazy('palette').then(()=>openPalette()).catch(chunkFail);
});
function handleLaunchAction(){
  let a=null;
  try{const u=new URL(location.href);a=u.searchParams.get('action');if(a){u.searchParams.delete('action');history.replaceState(history.state,'',u.pathname+(u.search||'')+u.hash)}}catch{}
  if(!a||$('#onboard'))return;
  if(a==='add-patient')editPatient();
  else if(a==='today')goPage('home');
  else if(a==='add-appointment')addAppointment();
}
