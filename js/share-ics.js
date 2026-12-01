const normPhone=s=>{let v=String(s??'').replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[\s\-().\u200e\u200f\u202a-\u202e]/g,'');if(v.startsWith('00'))v='+'+v.slice(2);return v};
const waValid=v=>/^\+[1-9]\d{7,14}$/.test(v);
function acctText(p){
const tt=patientTotals(p),lines=[t('acct.hello',{name:p.name}),t('acct.intro',{clinic:clinicName()}),'',t('acct.sessions',{n:(p.sessions||[]).length}),t('acct.charged',{v:money(tt.charged)}),t('acct.paid',{v:money(tt.paid)})];
if(tt.balance>0.005)lines.push(t('acct.balance',{v:money(tt.balance)}));else if(tt.balance<-0.005)lines.push(t('acct.credit',{v:money(-tt.balance)}));else lines.push(t('acct.settled'));
const lp=[...(p.payments||[])].sort((a,b)=>b.date-a.date)[0];if(lp)lines.push(t('acct.lastPay',{v:money(lp.amount),d:fmtDate(lp.date)}));
const na=Number(p.nextAppointment);if(na&&na>=Date.now())lines.push(t('acct.next',{d:fmtDate(na)+' '+fmtTime(new Date(na))}));
lines.push('',t('acct.thanks'));return lines.join('\n')}
function shareWa(){
const p=db.patients.find(x=>x.id===selectedId);if(!p)return;
const body=`<form class="form-grid" novalidate onsubmit="return false">${fieldHTML({k:'num',l:t('wa.number'),type:'tel',full:1,req:1,ph:'+962791234567'},p.waNumber||normPhone(p.phone))}<div class="hint" style="grid-column:1/-1;margin-top:-6px">${t('wa.hint')}</div>${fieldHTML({k:'msg',l:t('wa.message'),type:'area',full:1},acctText(p))}<label class="check-row" style="grid-column:1/-1"><input type="checkbox" name="saveNum" ${p.waNumber?'checked':''}> ${t('wa.save')}</label></form>`;
openModal(esc(t('wa.title')),body,{saveLabel:t('wa.send'),onSave:m=>{const num=m.el.querySelector('[name=num]'),msg=m.el.querySelector('[name=msg]'),n=normPhone(num.value);num.value=n;if(!waValid(n)){setErr(num,t('wa.err'));num.focus();return}setErr(num,null);if(m.el.querySelector('[name=saveNum]').checked){p.waNumber=n;save()}window.open('https://wa.me/'+n.slice(1)+'?text='+encodeURIComponent(msg.value),'_blank','noopener');closeModal(m)}})}
function heroTools(p){
const n=normPhone(p.phone),ok=/^\+?\d{5,20}$/.test(n);let h='';
if(ok)h+=`<a class="btn secondary small" href="tel:${n}">${ico('phone',13)} ${t('ct.call')}</a><a class="btn secondary small" href="sms:${n}${isIos()?'&':'?'}body=${encodeURIComponent(acctText(p))}">${t('ct.sms')}</a>`;
h+=btn(t('ct.wa'),'wa-share','secondary small');
h+=btn(ico('file',13)+' '+t('rp.reportBtn'),'report','secondary small');
if(p.nextAppointment)h+=btn(ico('calendar',13)+' '+t('ics.btn'),'ics-one','secondary small');
if(daysOf(p).length)h+=btn(ico('repeat',13)+' '+t('ics.weekly'),'ics-weekly','secondary small');
return `<div class="hero-tools">${h}</div>`}
function icsFold(line){const enc=new TextEncoder(),out=[];let cur='',bytes=0;for(const ch of line){const b=enc.encode(ch).length;if(bytes+b>75){out.push(cur);cur=' ';bytes=1}cur+=ch;bytes+=b}out.push(cur);return out.join('\r\n')}
const icsEsc=s=>String(s??'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
const utcStamp=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
const floatStamp=d=>`${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
const dateStamp=d=>`${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}`;
const icsAlarm=p=>['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(t('ics.title',{name:p.name})),'TRIGGER:-PT30M','END:VALARM'];
function icsOne(p){const s=Number(p.nextAppointment);return ['BEGIN:VEVENT','UID:'+p.id+'-'+s+'@myphizyo','DTSTAMP:'+utcStamp(Date.now()),'DTSTART:'+utcStamp(s),'DTEND:'+utcStamp(s+3600000),'SUMMARY:'+icsEsc(t('ics.title',{name:p.name})),...(p.diagnosis?['DESCRIPTION:'+icsEsc(p.diagnosis)]:[]),...icsAlarm(p),'END:VEVENT']}
function icsWeekly(p){
const days=daysOf(p);if(!days.length)return [];
const first=new Date();first.setHours(0,0,0,0);while(!days.includes(first.getDay()))first.setDate(first.getDate()+1);
const rule='RRULE:FREQ=WEEKLY;BYDAY='+days.map(i=>['SU','MO','TU','WE','TH','FR','SA'][i]).join(',');
const head=['BEGIN:VEVENT','UID:'+p.id+'-weekly@myphizyo','DTSTAMP:'+utcStamp(Date.now())],tail=['SUMMARY:'+icsEsc(t('ics.title',{name:p.name})),...(p.diagnosis?['DESCRIPTION:'+icsEsc(p.diagnosis)]:[])];
if(hasTime(p)){const s=new Date(first);s.setHours(Math.floor(p.sessionTimeMin/60),p.sessionTimeMin%60,0,0);const e=new Date(s.getTime()+3600000);return [...head,'DTSTART:'+floatStamp(s),'DTEND:'+floatStamp(e),rule,...tail,...icsAlarm(p),'END:VEVENT']}
const e=new Date(first);e.setDate(e.getDate()+1);return [...head,'DTSTART;VALUE=DATE:'+dateStamp(first),'DTEND;VALUE=DATE:'+dateStamp(e),rule,...tail,'END:VEVENT']}
function icsDownload(events,name){if(!events.length)return;const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//My Phizyo//Web//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH',...events.flat(),'END:VCALENDAR'];downloadBlob(new Blob([lines.map(icsFold).join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'}),fileSafe(name)+'.ics');toast(t('ics.exported'))}
function icsAction(k){
const cur=db.patients.find(x=>x.id===selectedId),t0=startOfToday().getTime();
if(k==='ics-one'&&cur&&cur.nextAppointment)icsDownload([icsOne(cur)],cur.name);
else if(k==='ics-weekly'&&cur)icsDownload([icsWeekly(cur)],cur.name+' '+t('ics.weekly'));
else if(k==='ics-all-one')icsDownload(db.patients.filter(p=>Number(p.nextAppointment)>=t0).map(icsOne),t('sched.all'));
else if(k==='ics-all-weekly')icsDownload(db.patients.filter(p=>daysOf(p).length).map(icsWeekly),t('sched.weekly'))}
function nextTime(p){
const t0=startOfToday().getTime();let best=Infinity;const a=Number(p.nextAppointment);if(a&&a>=t0)best=a;
if(p.sessionDaysMask){for(let i=0;i<7;i++){const d=new Date(t0);d.setDate(d.getDate()+i);if((p.sessionDaysMask>>d.getDay())&1){if(hasTime(p))d.setHours(Math.floor(p.sessionTimeMin/60),p.sessionTimeMin%60);else d.setHours(23,59,59);best=Math.min(best,d.getTime());break}}}
return best}
