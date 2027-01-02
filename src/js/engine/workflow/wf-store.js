/* __acad3dV350a: the project's workflow, kept with the project (core/objects-save.js bimProjectRecord, workflow). The
   owner, 2026-12-06, decision D5: the reference studio's workflow layer, local only: notes, tasks, a timer with its
   time entries, and calendar events. Nothing leaves the browser; the project file carries it as the model does.
   docs/research/research-studio-ui.md, rows F2 to F4 and W9. */

var BIM_WF_MAX=2000;   /* items of one kind a project keeps: a guard on a bad file, not a working limit */

/* ---- pure (tests/unit/workflow.test.mjs) ---- */
function bimWfNew(){return {v:1,seq:1,notes:[],tasks:[],time:[],events:[],issues:[],contacts:[],calls:[],timer:{start:0,acc:0,note:''}};}
function bimWfStr(s,n){return typeof s==='string'?s.slice(0,n):'';}
function bimWfNum(x){return typeof x==='number'&&isFinite(x)&&x>=0?x:0;}
/* a stored workflow made safe: unknown fields dropped, each item checked; null when it is not one */
function bimWfClean(w){
  var o,i,seq=1,ids={};
  if(!w||typeof w!=='object'||w.v!==1)return null;
  o=bimWfNew();
  function id(x){var n=typeof x.id==='string'&&/^w[0-9]+$/.test(x.id)?x.id:'';if(!n||ids[n])return '';ids[n]=1;seq=Math.max(seq,parseInt(n.slice(1),10)+1);return n;}
  function each(list,fn,out){if(!Array.isArray(list))return;for(i=0;i<list.length&&out.length<BIM_WF_MAX;i++){var x=list[i],k;if(!x||typeof x!=='object')continue;k=id(x);if(!k)continue;out.push(fn(x,k));}}
  each(w.notes,function(x,k){return {id:k,title:bimWfStr(x.title,200),text:bimWfStr(x.text,20000),at:bimWfNum(x.at)};},o.notes);
  each(w.tasks,function(x,k){return {id:k,title:bimWfStr(x.title,300),done:!!x.done,due:/^\d{4}-\d{2}-\d{2}$/.test(x.due||'')?x.due:'',at:bimWfNum(x.at)};},o.tasks);
  each(w.time,function(x,k){return {id:k,start:bimWfNum(x.start),ms:bimWfNum(x.ms),note:bimWfStr(x.note,300)};},o.time);
  each(w.events,function(x,k){return {id:k,title:bimWfStr(x.title,300),day:/^\d{4}-\d{2}-\d{2}$/.test(x.day||'')?x.day:'',time:/^\d{2}:\d{2}$/.test(x.time||'')?x.time:'',where:bimWfStr(x.where,300),note:bimWfStr(x.note,2000)};},o.events);
  o.events=o.events.filter(function(e){return !!e.day;});
  each(w.contacts,function(x,k){return bimWfContact(x,k);},o.contacts);   /* __acad3dV350d */
  each(w.calls,function(x,k){return bimWfCall(x,k,x.at);},o.calls);
  each(w.issues,function(x,k){return {id:k,no:Math.max(1,Math.floor(bimWfNum(x.no))),title:bimWfStr(x.title,300),to:bimWfStr(x.to,300),at:bimWfNum(x.at),
    point:bimWfStr(x.point,80),files:Array.isArray(x.files)?x.files.filter(function(f){return typeof f==='string';}).slice(0,200).map(function(f){return f.slice(0,300);}):[],left:Math.floor(bimWfNum(x.left))};},o.issues);   /* __acad3dV350b */
  if(w.timer&&typeof w.timer==='object')o.timer={start:bimWfNum(w.timer.start),acc:bimWfNum(w.timer.acc),note:bimWfStr(w.timer.note,300)};
  o.seq=Math.max(seq,typeof w.seq==='number'&&isFinite(w.seq)?Math.floor(w.seq):1);
  return o;
}
function bimWfId(w){var n='w'+w.seq;w.seq++;return n;}
/* add one item of a kind (notes, tasks, events) with its fields; returns its id */
function bimWfAdd(w,kind,f,now){
  var id=bimWfId(w),x;
  if(kind==='notes')x={id:id,title:bimWfStr(f.title,200)||'Untitled note',text:bimWfStr(f.text,20000),at:now};
  else if(kind==='tasks')x={id:id,title:bimWfStr(f.title,300)||'Untitled task',done:false,due:/^\d{4}-\d{2}-\d{2}$/.test(f.due||'')?f.due:'',at:now};
  else if(kind==='events'){if(!/^\d{4}-\d{2}-\d{2}$/.test(f.day||''))return '';x={id:id,title:bimWfStr(f.title,300)||'Untitled event',day:f.day,time:/^\d{2}:\d{2}$/.test(f.time||'')?f.time:'',where:bimWfStr(f.where,300),note:bimWfStr(f.note,2000)};}
  else return '';
  w[kind].unshift(x);
  return id;
}
function bimWfFind(w,kind,id){var L=w[kind]||[],i;for(i=0;i<L.length;i++)if(L[i].id===id)return L[i];return null;}
function bimWfRemove(w,kind,id){var n=(w[kind]||[]).length;w[kind]=(w[kind]||[]).filter(function(x){return x.id!==id;});return w[kind].length<n;}
/* the timer: running while start is set; acc is the time before the last start */
function bimWfTimerMs(w,now){var t=w.timer;return t.acc+(t.start?Math.max(0,now-t.start):0);}
function bimWfTimerStart(w,now){if(w.timer.start)return false;w.timer.start=now;return true;}
function bimWfTimerPause(w,now){if(!w.timer.start)return false;w.timer.acc+=Math.max(0,now-w.timer.start);w.timer.start=0;return true;}
/* stop: the time so far becomes an entry (if any), the timer is cleared */
function bimWfTimerStop(w,now){
  var ms=bimWfTimerMs(w,now),id='',begin=w.timer.start?w.timer.start-w.timer.acc:now-ms;
  if(ms>=1000){id=bimWfId(w);w.time.unshift({id:id,start:begin,ms:ms,note:w.timer.note||''});}
  w.timer={start:0,acc:0,note:''};
  return id;
}
/* time added by hand: minutes, with a note */
function bimWfAddTime(w,minutes,note,now){
  var ms=Math.round((+minutes||0)*60000),id;
  if(!(ms>0)||ms>24*3600000)return '';
  id=bimWfId(w);w.time.unshift({id:id,start:now-ms,ms:ms,note:bimWfStr(note,300)});
  return id;
}
/* __acad3dV350b: an issued set, kept in the issue log: its number (one more than the last), what and whom it was for, the
   files it held, how many were left out, and the restore point the model was at */
function bimWfIssueNext(w){return (w.issues||[]).reduce(function(m,x){return Math.max(m,x.no);},0)+1;}
function bimWfIssueAdd(w,f,now){
  var id;
  if(!w.issues)w.issues=[];
  id=bimWfId(w);
  w.issues.unshift({id:id,no:bimWfIssueNext(w),title:bimWfStr(f.title,300)||'Issue',to:bimWfStr(f.to,300),at:now,point:bimWfStr(f.point,80),
    files:(f.files||[]).filter(function(x){return typeof x==='string';}).slice(0,200),left:Math.max(0,Math.floor(+f.left||0))});
  return id;
}
/* __acad3dV350d: a contact (who works on the project, how to reach them) and a call logged with one. Only addresses and
   numbers of a plain form are kept: an email for a mailto: link (RFC 6068), a number for a tel: link (RFC 3966) */
function bimWfEmail(s){s=bimWfStr(s,254).trim();return /^[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(s)?s:'';}
function bimWfPhone(s){s=bimWfStr(s,40).trim();return /^\+?[0-9 ().-]{3,40}$/.test(s)&&/[0-9]{3}/.test(s.replace(/[^0-9]/g,''))?s:'';}
function bimWfContact(f,id){return {id:id,name:bimWfStr(f.name,200).trim()||'Unnamed contact',role:bimWfStr(f.role,100),org:bimWfStr(f.org,200),
  email:bimWfEmail(f.email),phone:bimWfPhone(f.phone),note:bimWfStr(f.note,1000)};}
function bimWfCall(f,id,now){return {id:id,contact:bimWfStr(f.contact,20),name:bimWfStr(f.name,200),at:bimWfNum(now),dir:f.dir==='in'?'in':'out',
  min:Math.min(1440,Math.max(0,Math.round(+f.min||0))),note:bimWfStr(f.note,1000)};}
function bimWfContactAdd(w,f){var id;if(!w.contacts)w.contacts=[];id=bimWfId(w);w.contacts.push(bimWfContact(f,id));
  w.contacts.sort(function(a,b){return a.name.toLowerCase()<b.name.toLowerCase()?-1:1;});return id;}
/* a call with a contact: its name kept with it, so the log reads the same if the contact is removed later */
function bimWfCallAdd(w,f,now){
  var c=bimWfFind(w,'contacts',f.contact),id;
  if(!c)return '';
  if(!w.calls)w.calls=[];
  id=bimWfId(w);w.calls.unshift(bimWfCall({contact:c.id,name:c.name,dir:f.dir,min:f.min,note:f.note},id,now));
  return id;
}
/* the links that hand a message or a call to the person's own programs */
function bimWfMailto(c,subject,body){
  var q=[];
  if(!c||!c.email)return '';
  if(subject)q.push('subject='+encodeURIComponent(subject));
  if(body)q.push('body='+encodeURIComponent(body));
  return 'mailto:'+c.email+(q.length?'?'+q.join('&'):'');
}
function bimWfTel(c){return c&&c.phone?'tel:'+c.phone.replace(/[\s()]/g,''):'';}
/* the issued set's zip: the project's stem, the issue's number */
function bimWfIssueZip(stem,no){return (stem||'project')+' issue '+(no<10?'0':'')+no+'.zip';}
/* the restore points: the history's versions on one branch, newest first ({id,msg,at,objs}) */
function bimWfPoints(H,branch){
  var C=(H&&H.commits)||[],by={},out=[],i,c,id;
  for(i=0;i<C.length;i++)by[C[i].id]=C[i];
  id=H&&H.branches&&H.branches[branch||H.branch||'main'];
  if(id===undefined&&H)id=H.head;
  while(id&&by[id]&&out.length<500){c=by[id];out.push({id:c.id,msg:c.msg,at:c.at,objs:(c.tree||[]).length});id=c.parent;}
  return out;
}
function bimWfDur(ms){var m=Math.floor((ms||0)/60000),h=Math.floor(m/60);return h?h+' h '+(m%60)+' min':m+' min';}
/* the summary chips (W9): what the project's workflow holds, each "none yet" until used */
function bimWfChips(w,now){
  w=w||bimWfNew();
  var open=w.tasks.filter(function(t){return !t.done;}).length,ms=w.time.reduce(function(s,t){return s+t.ms;},0)+bimWfTimerMs(w,now),
    today=bimWfDay(now),soon=w.events.filter(function(e){return e.day>=today;}).length;
  return [
    {k:'tasks',name:'Tasks',val:w.tasks.length?open+' open of '+w.tasks.length:'none yet'},
    {k:'timer',name:'Time',val:ms>=60000?bimWfDur(ms)+(w.timer.start?', running':''):(w.timer.start?'running':'none yet')},
    {k:'events',name:'Events',val:w.events.length?soon+' coming':'none yet'},
    {k:'notes',name:'Notes',val:w.notes.length?String(w.notes.length):'none yet'},
    {k:'people',name:'Contacts',val:(w.contacts||[]).length?w.contacts.length+((w.calls||[]).length?', '+w.calls.length+' call'+(w.calls.length===1?'':'s'):''):'none yet'},
    {k:'records',name:'Issued',val:(w.issues||[]).length?'Issue '+w.issues[0].no+', '+bimWfDay(w.issues[0].at):'none yet'}
  ];
}
function bimWfPad(n){return (n<10?'0':'')+n;}
function bimWfDay(ms){var d=new Date(ms);return d.getFullYear()+'-'+bimWfPad(d.getMonth()+1)+'-'+bimWfPad(d.getDate());}
/* the events as an iCalendar file (RFC 5545), for the person's own calendar program: floating local times, all-day
   when no time; text escaped as the standard says, lines folded at 75 octets */
function bimWfIcsEsc(s){return String(s||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');}
function bimWfIcsFold(line){var out='',i=0;while(line.length-i>75){out+=line.slice(i,i+(i?74:75))+'\r\n ';i+=i?74:75;}return out+line.slice(i);}
function bimWfIcs(w,project,stamp){
  var L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//World BIM Platform//Workflow//EN','CALSCALE:GREGORIAN'],st=new Date(stamp),
    ds=st.getUTCFullYear()+bimWfPad(st.getUTCMonth()+1)+bimWfPad(st.getUTCDate())+'T'+bimWfPad(st.getUTCHours())+bimWfPad(st.getUTCMinutes())+bimWfPad(st.getUTCSeconds())+'Z';
  (w.events||[]).forEach(function(e){
    var d=e.day.replace(/-/g,''),nd;
    L.push('BEGIN:VEVENT','UID:'+e.id+'-'+bimWfIcsEsc(project||'project').replace(/[^A-Za-z0-9-]/g,'')+'@workflow.local','DTSTAMP:'+ds);
    if(e.time)L.push('DTSTART:'+d+'T'+e.time.replace(':','')+'00');
    else{nd=new Date(Date.UTC(+e.day.slice(0,4),+e.day.slice(5,7)-1,+e.day.slice(8,10)+1));L.push('DTSTART;VALUE=DATE:'+d,'DTEND;VALUE=DATE:'+nd.getUTCFullYear()+bimWfPad(nd.getUTCMonth()+1)+bimWfPad(nd.getUTCDate()));}
    L.push('SUMMARY:'+bimWfIcsEsc(e.title));
    if(e.where)L.push('LOCATION:'+bimWfIcsEsc(e.where));
    if(e.note)L.push('DESCRIPTION:'+bimWfIcsEsc(e.note));
    L.push('END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.map(bimWfIcsFold).join('\r\n')+'\r\n';
}
export {
  bimWfAdd, bimWfAddTime, bimWfCallAdd, bimWfChips, bimWfClean, bimWfContact, bimWfContactAdd, bimWfDay,
  bimWfDur, bimWfFind, bimWfIcs, bimWfIssueAdd, bimWfIssueNext, bimWfIssueZip, bimWfMailto, bimWfNew,
  bimWfPoints, bimWfRemove, bimWfTel, bimWfTimerMs, bimWfTimerPause, bimWfTimerStart, bimWfTimerStop
};
