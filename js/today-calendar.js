function painChart(p){
const all=[...(p.sessions||[])].sort((a,b)=>a.date-b.date).slice(-14);
if(!all.some(s=>s.painBefore!=null||s.painAfter!=null))return `<div class="detail-section"><h3>${t('pt.title')}</h3><p class="muted" style="font-size:11px;margin:0">${t('pt.empty')}</p></div>`;
const W=640,H=250,L0=34,R0=14,T0=14,B0=34,n=all.length,iw=W-L0-R0,ih=H-T0-B0;
const X=i=>r1(L0+(n===1?iw/2:iw*i/(n-1))),Y=v=>r1(T0+ih*(1-Math.min(10,Math.max(0,v))/10));
const bs=all.map(s=>s.painBefore),as=all.map(s=>s.painAfter);
const line=vals=>{let d='',pen=false;vals.forEach((v,i)=>{if(v==null){pen=false;return}d+=(pen?'L':'M')+X(i)+' '+Y(v)+' ';pen=true});return d.trim()};
const ab=avgOf(bs),aa=avgOf(as),av=avgOf([...bs,...as]);
const dl=avgOf(all.filter(s=>s.painBefore!=null&&s.painAfter!=null).map(s=>s.painBefore-s.painAfter));
const trend=dl==null?'':Math.abs(dl)<0.05?`<span class="tag">${t('pt.noChange')}</span>`:dl>0?`<span class="tag green">${t('pt.improved',{v:num1(dl)})}</span>`:`<span class="tag red">${t('pt.worsened',{v:num1(-dl)})}</span>`;
const grid=[0,2,4,6,8,10].map(v=>`<line class="pc-grid" x1="${L0}" x2="${W-R0}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L0-8}" y="${Y(v)+3}" text-anchor="end">${fmtN(v)}</text>`).join('');
const step=Math.ceil(n/7);
const xl=all.map((s,i)=>i%step===0?`<text x="${X(i)}" y="${H-12}" text-anchor="middle">${new Date(Number(s.date)).toLocaleDateString(loc(),{day:'numeric',month:'numeric'})}</text>`:'').join('');
const dots=all.map((s,i)=>{const d=new Date(Number(s.date)).toLocaleDateString(loc(),{day:'numeric',month:'short'});const tt=esc(t('pt.point',{d,b:s.painBefore==null?'—':fmtN(s.painBefore),a:s.painAfter==null?'—':fmtN(s.painAfter)}));return `<g><title>${tt}</title>${s.painBefore==null?'':`<circle class="pc-dot-b" cx="${X(i)}" cy="${Y(s.painBefore)}" r="4.5"/>`}${s.painAfter==null?'':`<rect class="pc-dot-a" x="${r1(X(i)-4)}" y="${r1(Y(s.painAfter)-4)}" width="8" height="8" rx="1.5"/>`}</g>`}).join('');
const legend=`<div class="pc-legend"><span><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle class="pc-dot-b" cx="7" cy="7" r="4.5"/></svg>${t('pt.before')}</span><span><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect class="pc-dot-a" x="3" y="3" width="8" height="8" rx="1.5"/></svg>${t('pt.after')}</span><span><svg width="22" height="14" viewBox="0 0 22 14" aria-hidden="true"><line class="pc-avg" x1="0" x2="22" y1="7" y2="7"/></svg>${t('pt.avg')}</span></div>`;
const kv=[[t('pt.avgBefore'),ab],[t('pt.avgAfter'),aa],[t('pt.avg'),av]].map(([a,b])=>`<div class="kv"><label>${a}</label><strong>${fmtAvg(b)}</strong></div>`).join('');
return `<div class="detail-section"><div class="pc-top"><div><h3 style="margin:0">${t('pt.title')}</h3><div class="panel-sub">${t('pt.sub')} · ${t('pt.lastN',{n})}</div></div>${trend}</div><div class="pc-wrap"><svg class="pc" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t('pt.alt',{n,avg:fmtAvg(av)}))}">${grid}${xl}<line class="pc-avg" x1="${L0}" x2="${W-R0}" y1="${Y(av)}" y2="${Y(av)}"/><path class="pc-line-b" d="${line(bs)}"/><path class="pc-line-a" d="${line(as)}"/>${dots}</svg></div>${legend}<div class="kv-grid">${kv}</div></div>`}
function todayItems(){
const t0=startOfToday(),tk=dayKey(t0.getTime());
const logged=new Map();
db.patients.forEach(p=>{const s=(p.sessions||[]).filter(x=>dayKey(Number(x.date))===tk).sort((a,b)=>a.date-b.date)[0];if(s)logged.set(p.id,s)});
const items=occurrences(t0,1).map(x=>({p:x.p,date:x.date,timed:x.timed,done:logged.has(x.p.id)}));
const ids=new Set(items.map(x=>x.p.id));
db.patients.forEach(p=>{if(logged.has(p.id)&&!ids.has(p.id))items.push({p,date:new Date(Number(logged.get(p.id).date)),timed:true,done:true})});
items.sort((a,b)=>a.date-b.date);
return items}
const todayLeft=()=>todayItems().filter(x=>!x.done).length;
function todayCard(){
const h=new Date().getHours(),g=h>=5&&h<=11?'morning':h>=12&&h<=17?'afternoon':'evening';
const items=todayItems();
const now=Date.now(),nx=items.find(x=>!x.done&&x.date.getTime()>=now),n=items.length,done=items.filter(x=>x.done).length;
const body=n?`<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${done}" aria-label="${esc(t('today.sub',{done,n}))}"><span style="width:${Math.round(done/n*100)}%"></span></div><div class="list">${items.map(x=>`<div class="list-row" data-open-patient="${x.p.id}" tabindex="0" role="button">${avatar(x.p.name)}<div class="row-main"><div class="row-title">${esc(x.p.name)}</div><div class="row-sub">${esc(x.p.diagnosis||t('sched.followUp'))}</div></div><div class="row-end"><strong>${x.timed?fmtTime(x.date):t('sched.anytime')}</strong>${x.done?`<span class="tag green">${ico('check',11)} ${t('today.done')}</span>`:x===nx?`<span class="tag orange">${t('today.next')}</span>`:''}</div></div>`).join('')}</div>`:`<p class="muted" style="font-size:11px;margin:0 0 12px">${t('today.noneSub')}</p>${btn(ico('plus',14)+' '+t('sched.new'),'add-appointment','small')}`;
return `<section class="panel today-card" aria-labelledby="todayT" style="margin-bottom:19px"><div class="panel-head"><div><div class="eyebrow" style="margin:0 0 3px">${t('stat.today')}</div><div class="panel-title today-greet" id="todayT">${t('greet.'+g)}</div><div class="panel-sub">${n?t('today.sub',{done,n}):t('today.none')}</div></div></div><div class="panel-body">${body}</div></section>`}
function calInit(){if(calMonth==null){const n=new Date();calMonth=new Date(n.getFullYear(),n.getMonth(),1).getTime()}const d=new Date(calMonth),mk=d.getFullYear()+'-'+pad(d.getMonth()+1);if(!calDay||calDay.slice(0,7)!==mk){const tk=today();calDay=tk.slice(0,7)===mk?tk:mk+'-01'}}
function calData(ms){
const first=new Date(ms),y=first.getFullYear(),m=first.getMonth(),days=new Date(y,m+1,0).getDate(),logged={},sched={};
db.patients.forEach(p=>(p.sessions||[]).forEach(s=>{const d=new Date(Number(s.date));if(d.getFullYear()===y&&d.getMonth()===m){const k=dayKey(d.getTime());(logged[k]=logged[k]||[]).push({p,s})}}));
const t0=startOfToday().getTime();
for(let i=1;i<=days;i++){const d=new Date(y,m,i);if(d.getTime()<t0)continue;const k=dayKey(d.getTime()),done=new Set((logged[k]||[]).map(x=>x.p.id)),list=occurrences(d,1).filter(x=>!done.has(x.p.id));if(list.length)sched[k]=list}
return {y,m,days,logged,sched}}
function calInner(){
calInit();
const D=calData(calMonth),order=weekOrder(),mlabel=new Date(calMonth).toLocaleDateString(loc(),{month:'long',year:'numeric'}),tk=today();
const lead=(new Date(D.y,D.m,1).getDay()-order[0]+7)%7,cells=[];
for(let i=0;i<lead;i++)cells.push('<div class="cal-cell blank" aria-hidden="true"></div>');
for(let i=1;i<=D.days;i++){const k=D.y+'-'+pad(D.m+1)+'-'+pad(i),nl=(D.logged[k]||[]).length,na=(D.sched[k]||[]).length,sel=k===calDay,dl=new Date(D.y,D.m,i).toLocaleDateString(loc(),{weekday:'long',day:'numeric',month:'long'});
cells.push(`<button type="button" class="cal-cell ${k===tk?'is-today':''} ${sel?'is-sel':''}" data-cal-day="${k}" aria-pressed="${sel}" tabindex="${sel?0:-1}" aria-label="${esc(t('cal.cellAria',{d:dl,n:nl,a:na}))}"><span class="cal-n">${fmtN(i)}</span><span class="cal-bs">${nl?`<span class="cal-b l">${fmtN(nl)}</span>`:''}${na?`<span class="cal-b s">${fmtN(na)}</span>`:''}</span></button>`)}
const lg=D.logged[calDay]||[],sc=D.sched[calDay]||[],dt=new Date(calDay+'T12:00:00');
const dayRows=lg.sort((a,b)=>a.s.date-b.s.date).map(({p,s})=>`<div class="list-row" data-open-patient="${p.id}" tabindex="0" role="button">${avatar(p.name)}<div class="row-main"><div class="row-title">${esc(p.name)}</div><div class="row-sub">${esc(s.protocol||t('d.session'))} · ${fmtTime(new Date(Number(s.date)))} · <span title="${esc(t('cal.pain'))}">${t('d.pain')} ${s.painBefore==null?'—':fmtN(s.painBefore)} ${ico('arrow',10)} ${s.painAfter==null?'—':fmtN(s.painAfter)}</span></div></div><div class="row-end"><strong>${money(s.fee)}</strong><span class="tag green">${t('cal.logged')}</span></div></div>`).join('')+sc.map(x=>`<div class="list-row" data-open-patient="${x.p.id}" tabindex="0" role="button">${avatar(x.p.name)}<div class="row-main"><div class="row-title">${esc(x.p.name)}</div><div class="row-sub">${esc(x.p.diagnosis||t('sched.followUp'))}</div></div><div class="row-end"><strong>${occTime(x)}</strong><span class="tag orange">${t('cal.scheduled')}</span>${x.recurring?' '+recurTag():''}</div></div>`).join('');
const all=Object.values(D.logged).flat(),fees=sum(all.map(x=>x.s.fee)),pats=new Set(all.map(x=>x.p.id)).size;
const coll=sum(db.patients.flatMap(p=>(p.payments||[]).filter(x=>{const d=new Date(Number(x.date));return d.getFullYear()===D.y&&d.getMonth()===D.m}).map(x=>x.amount)));
const avg=avgOf(all.flatMap(x=>[x.s.painBefore,x.s.painAfter]));
const mkv=[[t('th.sessions'),fmtN(all.length)],[t('nav.patients'),fmtN(pats)],[t('d.totalFees'),money(fees)],[t('cal.collected'),money(coll)],[t('pt.avg'),fmtAvg(avg)]].map(([a,b])=>`<div class="kv"><label>${a}</label><strong>${b}</strong></div>`).join('');
return `<div class="panel-head"><div><div class="panel-title">${t('cal.title')}</div><div class="panel-sub" aria-live="polite">${mlabel}</div></div><div class="cal-ctl"><button type="button" class="icon-btn cal-prev" data-cal="prev" title="${esc(t('cal.prev'))}" aria-label="${esc(t('cal.prev'))}">${ico('arrow',15)}</button><button type="button" class="btn secondary small" data-cal="today">${t('cal.today')}</button><button type="button" class="icon-btn" data-cal="next" title="${esc(t('cal.next'))}" aria-label="${esc(t('cal.next'))}">${ico('arrow',15)}</button></div></div><div class="panel-body"><div class="cal-wd" aria-hidden="true">${order.map(i=>`<span>${dayName(i)}</span>`).join('')}</div><div class="cal-grid" role="group" aria-label="${esc(mlabel)}">${cells.join('')}</div><div class="cal-legend"><span><span class="cal-b l">#</span>${t('cal.logged')}</span><span><span class="cal-b s">#</span>${t('cal.scheduled')}</span></div><div class="cal-sums"><section class="cal-sum" aria-live="polite"><h3>${t('cal.daySummary')}</h3><div class="panel-sub">${dt.toLocaleDateString(loc(),{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</div>${dayRows?`<div class="list">${dayRows}</div>`:`<p class="muted" style="font-size:11px;margin:0">${t('cal.nothing')}</p>`}</section><section class="cal-sum"><h3>${t('cal.monthSummary')}</h3><div class="panel-sub">${mlabel}</div><div class="cal-mkv">${mkv}</div></section></div></div>`}
function calRefresh(sel){const el=$('#calPanel');if(!el)return;el.innerHTML=calInner();const f=sel&&el.querySelector(sel);if(f)f.focus({preventScroll:true})}
function calNav(k){
calInit();
if(k==='today'){calMonth=null;calDay=null}
else{const d=new Date(calMonth),dn=Number(calDay.slice(8));calMonth=new Date(d.getFullYear(),d.getMonth()+(k==='next'?1:-1),1).getTime();const nd=new Date(calMonth),dim=new Date(nd.getFullYear(),nd.getMonth()+1,0).getDate();calDay=nd.getFullYear()+'-'+pad(nd.getMonth()+1)+'-'+pad(Math.min(dn,dim))}
calRefresh(`[data-cal="${k}"]`)}
function calPick(k){calDay=k;calRefresh(`[data-cal-day="${k}"]`)}
const kvRow=(a,b)=>`<div><dt>${a}</dt><dd><bdi>${esc(b==null||b===''?'—':b)}</bdi></dd></div>`;
