

const ICONS={};
function prepareIcons(){for(const k of Object.keys(ICONS))ICONS[k]=ICONS[k].replace(/<(rect|circle|ellipse) /g,'<$1 class="df" ').replace(/<path d="([^"]*)"/g,(m,d)=>/[zZ]/.test(d)?`<path class="df" d="${d}"`:m);}
const ico=(name,size=18)=>`<svg class="i-${name}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]||ICONS.file}</svg>`;
const NAV=['home','patients','cases','programs','schedule','files','favorites','guide','settings'];
let fnavSig='';
const MORE_PAGES=['cases','programs','files','favorites','guide','settings'];
function navHTML(){const cur=page==='patient-detail'?'patients':page==='program-detail'?'programs':page;
const act=document.activeElement,host=act&&act.closest&&act.closest('#sideNav,#fnav'),sel=host&&(act.dataset.page?`[data-page="${act.dataset.page}"]`:act.dataset.action?`[data-action="${act.dataset.action}"]`:null);
$('#sideNav').innerHTML=NAV.map(k=>`<button type="button" class="nav-item ${cur===k?'active':''}" data-page="${k}" ${cur===k?'aria-current="page"':''}>${ico(k)}<span class="nl">${t('nav.'+k)}</span>${k==='patients'&&db.patients.length?`<span class="count">${db.patients.length}</span>`:''}</button>`).join('');
const left=todayLeft(),more=MORE_PAGES.includes(cur);
const item=(k,lbl,badge)=>`<button type="button" class="fnav-item${cur===k?' active':''}" data-page="${k}" ${cur===k?'aria-current="page"':''}${badge?` aria-label="${esc(lbl+', '+t('nav.todayLeft',{n:badge}))}"`:''}><span class="fnav-ico">${ico(k,22)}${badge?`<span class="fnav-badge" aria-hidden="true">${badge>99?'99+':badge}</span>`:''}</span><span class="fnav-lbl">${lbl}</span></button>`;
const html=item('home',t('navm.home'),left)+item('patients',t('navm.patients'),0)+`<div class="fnav-dock"><button type="button" class="fnav-add" data-action="quick-add" aria-haspopup="dialog" aria-expanded="false" aria-label="${esc(t('nav.quickAdd'))}">${ico('plus',26)}</button></div>`+item('schedule',t('navm.schedule'),0)+`<button type="button" class="fnav-item${more?' active':''}" data-action="open-more" aria-haspopup="dialog"><span class="fnav-ico">${ico('more',22)}</span><span class="fnav-lbl">${t('nav.more')}</span></button>`;
if(fnavSig!==html){fnavSig=html;$('#fnav').innerHTML=`<div class="fnav-bar">${html}</div>`}
if(sel){const b=host.querySelector(sel);if(b&&b!==document.activeElement)b.focus({preventScroll:true})}
$('#crumbTitle').textContent=t('nav.'+cur)}
const initials=s=>(String(s||'?').trim()[0]||'?').toUpperCase();
function colorFor(s){let h=0;for(const c of String(s||''))h=(h*31+c.charCodeAt(0))%360;return `hsl(${h},43%,31%)`}
const avatar=(s,large=false)=>`<div class="person-avatar" style="background:${colorFor(s)};${large?'width:65px;height:65px;border-radius:21px;font-size:25px':''}">${esc(initials(s))}</div>`;
const head=(kicker,title,desc,action='')=>`<div class="page-head"><div><div class="eyebrow">${kicker}</div><h1 class="page-title">${title}</h1>${desc?`<div class="page-desc">${desc}</div>`:''}</div>${action}</div>`;
const empty=(icon,title,desc,b)=>`<div class="empty"><div class="empty-art" aria-hidden="true"><span class="ring r1"></span><span class="ring r2"></span><div class="empty-icon">${ico(icon,26)}</div></div><strong>${title}</strong><p>${desc||''}</p>${b?`<div class="empty-actions">${Array.isArray(b)?b.join(''):b}</div>`:''}</div>`;
const skelWrap=inner=>`<div class="skel-wrap" role="status" aria-live="polite"><span class="sr-only">${t('a11y.loading')}</span><div aria-hidden="true">${inner}</div></div>`;
const skelCards=(n=6)=>skelWrap(`<div class="grid cards-grid">${Array.from({length:n},()=>`<div class="entity-card skel-card"><div class="skel-row"><span class="skel skel-av"></span><div class="skel-col"><span class="skel skel-line w60"></span><span class="skel skel-line w40"></span></div></div><span class="skel skel-line w100"></span><span class="skel skel-line w80"></span><span class="skel skel-pill"></span></div>`).join('')}</div>`);
const skelList=(n=4)=>skelWrap(`<div class="skel-list">${Array.from({length:n},()=>`<div class="skel-item"><span class="skel skel-av"></span><div class="skel-col"><span class="skel skel-line w60"></span><span class="skel skel-line w40"></span></div><span class="skel skel-pill"></span></div>`).join('')}</div>`);
const btn=(label,action,style='')=>`<button type="button" class="btn ${style}" data-action="${action}">${label}</button>`;
const stat=(label,value,sub,icon)=>`<div class="stat"><div class="stat-top"><span>${label}</span><span class="stat-icon">${ico(icon)}</span></div><div class="stat-value">${value}</div><div class="stat-foot">${sub}</div></div>`;
const patientTotals=p=>{const charged=sum((p.sessions||[]).map(s=>s.fee)),paid=sum((p.payments||[]).map(x=>x.amount));return {charged,paid,balance:charged-paid}};
function occurrences(from,count){const out=[];for(let i=0;i<count;i++){const d=new Date(from);d.setHours(0,0,0,0);d.setDate(d.getDate()+i);const key=d.toDateString();db.patients.forEach(p=>{const one=p.nextAppointment&&new Date(Number(p.nextAppointment)).toDateString()===key;if(one){out.push({p,date:new Date(Number(p.nextAppointment)),recurring:false,timed:true});return}if(((p.sessionDaysMask||0)>>d.getDay())&1){const dt=new Date(d),timed=hasTime(p);if(timed)dt.setHours(Math.floor(p.sessionTimeMin/60),p.sessionTimeMin%60);else dt.setHours(23,59,59);out.push({p,date:dt,recurring:true,timed})}})}return out.sort((a,b)=>a.date-b.date)}
const occTime=x=>x.timed?fmtTime(x.date):t('sched.anytime');
const startOfToday=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const recurTag=()=>`<span class="tag green">${ico('repeat',11)} ${t('sched.recurring')}</span>`;
const dayKey=ms=>localISO(ms).slice(0,10);
const fmtN=n=>new Intl.NumberFormat(loc()).format(n);
const num1=n=>new Intl.NumberFormat(loc(),{maximumFractionDigits:1}).format(n);
const avgOf=a=>{const v=a.filter(x=>x!=null);return v.length?sum(v)/v.length:null};
const fmtAvg=v=>v==null?'—':num1(v);
const r1=v=>Math.round(v*10)/10;
const clinicName=()=>String(db.settings.clinicName||'').trim()||'My Phizyo';
const fileSafe=s=>String(s||'file').replace(/[\\/:*?"<>|\u0000-\u001f]+/g,'-').trim().slice(0,80)||'file';
const dayAt=n=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+n);return d.getTime()};
const isIos=()=>/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
