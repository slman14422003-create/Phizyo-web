function cmdItems(q){
  const go=(p,tab)=>()=>goPage(p,tab);
  const acts=[
    ['home',t('nav.home'),go('home')],
    ['patients',t('nav.patients'),go('patients')],
    ['schedule',t('nav.appts'),go('schedule')],
    ['treatment',t('nav.treatment'),go('treatment')],
    ['settings',t('nav.settings'),go('settings')],
    ['guide',t('nav.guide'),go('guide')],
    ['plus',t('home.qPatient'),()=>editPatient()],
    ['calendar',t('sched.new'),()=>addAppointment()],
    ['cases',t('home.qCase'),()=>editEntity('cases')],
    ['programs',t('home.qProgram'),()=>editEntity('programs')],
    ['download',t('set.export'),()=>exportData()],
    ['sun',t('cmd.theme'),()=>{db.settings.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';save();setTheme(true);render()}]
  ];
  const toks=norm(q).split(' ').filter(Boolean);
  const a=acts.filter(([,l])=>{const h=norm(l);return toks.every(x=>h.includes(x))}).map(([i,l,fn])=>({icon:i,label:l,sub:'',fn,group:t('cmd.actions')}));
  const p=toks.length?db.patients.filter(x=>{const h=hay('patients',x);return toks.every(k=>h.includes(k))}).slice(0,8).map(x=>({icon:'patients',label:x.name||'',sub:x.diagnosis||x.phone||'',fn:()=>openPatient(x.id),group:t('nav.patients')})):[];
  return [...a,...p];
}
function openPalette(){
  if(document.getElementById('cmdPalette'))return;
  const body=`<div class="cmd-box" id="cmdPalette"><input id="cmdInput" type="text" role="combobox" aria-expanded="true" aria-controls="cmdList" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="${esc(t('cmd.ph'))}" aria-label="${esc(t('cmd.title'))}"><ul id="cmdList" role="listbox" aria-label="${esc(t('cmd.title'))}"></ul><div class="cmd-hint">${esc(t('cmd.hint'))}</div></div>`;
  const m=openModal(esc(t('cmd.title')),body,{hideOk:true,focus:'#cmdInput'});
  m.box.classList.add('cmd');
  const input=m.el.querySelector('#cmdInput'),list=m.el.querySelector('#cmdList');
  let items=[],cur=0;
  const draw=()=>{
    items=cmdItems(input.value);
    if(cur>=items.length)cur=Math.max(0,items.length-1);
    let last='';
    list.innerHTML=items.length?items.map((x,i)=>{const g=x.group!==last?`<li class="cmd-group" role="presentation">${esc(x.group)}</li>`:'';last=x.group;return `${g}<li id="cmdo${i}" role="option" class="cmd-item${i===cur?' is-active':''}" aria-selected="${i===cur}" data-i="${i}"><span class="cmd-ico" aria-hidden="true">${ico(x.icon,16)}</span><span class="cmd-main"><span class="cmd-label">${esc(x.label)}</span>${x.sub?`<span class="cmd-sub">${esc(x.sub)}</span>`:''}</span></li>`}).join(''):`<li class="cmd-empty" role="presentation">${esc(t('cmd.empty'))}</li>`;
    if(items.length)input.setAttribute('aria-activedescendant','cmdo'+cur);else input.removeAttribute('aria-activedescendant');
    const a=list.querySelector('.is-active');if(a&&a.scrollIntoView)a.scrollIntoView({block:'nearest'});
  };
  const run=i=>{const x=items[i];if(!x)return;closeModal(m);x.fn()};
  let tm=0;
  input.addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(()=>{cur=0;draw()},150)});
  input.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!items.length)return;cur=(cur+(e.key==='ArrowDown'?1:items.length-1))%items.length;draw()}
    else if(e.key==='Enter'){e.preventDefault();clearTimeout(tm);items=cmdItems(input.value);run(Math.min(cur,items.length-1))}
  });
  list.addEventListener('click',e=>{const o=e.target.closest('[data-i]');if(o)run(Number(o.dataset.i))});
  list.addEventListener('pointermove',e=>{const o=e.target.closest('[data-i]');if(o&&Number(o.dataset.i)!==cur){cur=Number(o.dataset.i);list.querySelectorAll('.cmd-item').forEach((n,i)=>{const on=i===cur;n.classList.toggle('is-active',on);n.setAttribute('aria-selected',String(on))})}});
  draw();
}
