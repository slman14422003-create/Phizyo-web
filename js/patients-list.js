const filtersActive=()=>plSort!=='recent'||plBal!=='all'||plAppt!=='all';
function patientsView(){
let list=listItems('patients');
if(plBal==='dues')list=list.filter(p=>patientTotals(p).balance>0.005);else if(plBal==='clear')list=list.filter(p=>patientTotals(p).balance<=0.005);
if(plAppt!=='all'){const d1=dayAt(1),d7=dayAt(7);list=list.filter(p=>{const n=nextTime(p);return plAppt==='today'?n<d1:plAppt==='week'?n<d7:n===Infinity})}
const byName=(a,b)=>String(a.name||'').localeCompare(String(b.name||''),loc());
const cmp={recent:(a,b)=>(b.createdAt||0)-(a.createdAt||0),name:byName,dues:(a,b)=>patientTotals(b).balance-patientTotals(a).balance||byName(a,b),next:(a,b)=>{const x=nextTime(a),y=nextTime(b);return x===y?byName(a,b):x===Infinity?1:y===Infinity?-1:x-y}};
return [...list].sort(cmp[plSort]||cmp.recent)}
function patientFilters(){
const sel=(id,label,cur,opts)=>`<label class="pl-f"><span>${label}</span><select id="${id}">${opts.map(([v,k])=>`<option value="${v}" ${cur===v?'selected':''}>${t(k)}</option>`).join('')}</select></label>`;
return `<div class="pl-filters" role="group" aria-label="${esc(t('pl.sort'))}">${sel('plSort',t('pl.sort'),plSort,[['recent','pl.sortRecent'],['name','pl.sortName'],['dues','pl.sortDues'],['next','pl.sortNext']])}${sel('plBal',t('th.balance'),plBal,[['all','pl.all'],['dues','pl.dues'],['clear','pl.clear']])}${sel('plAppt',t('pl.fAppt'),plAppt,[['all','pl.all'],['today','pl.apptToday'],['week','pl.apptWeek'],['none','pl.apptNone']])}<button type="button" class="btn ghost small" data-action="pl-reset">${t('pl.reset')}</button></div>`}
function plReset(){plSort='recent';plBal='all';plAppt='all';[['plSort',plSort],['plBal',plBal],['plAppt',plAppt]].forEach(([id,v])=>{const s=document.getElementById(id);if(s)s.value=v});updateResults()}
const schedText=p=>p.nextAppointment?fmtDate(p.nextAppointment):daysOf(p).length?daysOf(p).map(i=>dayName(i)).join(' · ')+(hasTime(p)?' '+fmtMin(p.sessionTimeMin):''):'—';
function patientsTable(list){return `<div class="table-wrap pl-table"><table class="data-table"><thead><tr><th>${t('th.patient')}</th><th>${t('th.diagnosis')}</th><th>${t('th.phone')}</th><th>${t('th.sessions')}</th><th>${t('th.balance')}</th><th>${t('th.schedule')}</th></tr></thead><tbody>${list.map(p=>{const tt=patientTotals(p);return `<tr data-open-patient="${p.id}" tabindex="0"><td><div style="display:flex;align-items:center;gap:9px">${avatar(p.name)}<strong>${esc(p.name)}</strong></div></td><td>${esc(p.diagnosis||'—')}</td><td>${esc(p.phone||'—')}</td><td>${(p.sessions||[]).length}</td><td class="money">${money(tt.balance)}</td><td>${esc(schedText(p))}</td></tr>`}).join('')}</tbody></table></div>`}
function patientCards(list){return `<div class="pl-cards">${list.map(p=>{const tt=patientTotals(p);return `<article class="pl-card" data-open-patient="${p.id}" tabindex="0" role="button"><div class="pl-card-top">${avatar(p.name)}<div style="min-width:0;flex:1"><div class="entity-title">${esc(p.name)}</div><div class="entity-sub">${esc(p.diagnosis||'—')}</div></div><span class="tag ${tt.balance>0.005?'red':'green'}">${money(tt.balance)}</span></div><div class="pl-card-meta"><div>${t('th.phone')}<strong>${esc(p.phone||'—')}</strong></div><div>${t('th.sessions')}<strong>${(p.sessions||[]).length}</strong></div><div style="grid-column:1/-1">${t('th.schedule')}<strong>${esc(schedText(p))}</strong></div></div></article>`}).join('')}</div>`}
const PAGES={};
let lastPage=null,enterTimer=0,annTimer=0;
function pageTitle(){if(page==='patient-detail'){const p=db.patients.find(x=>x.id===selectedId);if(p&&p.name)return p.name}if(page==='program-detail'){const o=db.programs.find(x=>x.id===progId);if(o&&o.title)return o.title}const cur=page==='program-detail'?'programs':page;return t('nav.'+(NAV.includes(cur)?cur:'home'))}
function render(){const app=$('#app');app.classList.remove('page-enter');const html=(PAGES[page]||PAGES.home)();const changed=lastPage!==page;lastPage=page;navHTML();app.innerHTML=html;
if(changed){[...app.children].forEach((c,i)=>c.style.setProperty('--i',Math.min(i,8)));void app.offsetWidth;app.classList.add('page-enter');clearTimeout(enterTimer);enterTimer=setTimeout(()=>app.classList.remove('page-enter'),900);fnavState.scroll=false;fnavApply()}
wireSearch();const title=pageTitle();document.title=title+' · '+clinicName();
if(changed){const an=$('#announcer');an.textContent='';clearTimeout(annTimer);annTimer=setTimeout(()=>{an.textContent=title},60)}
if(page==='settings')fillUsage()}
