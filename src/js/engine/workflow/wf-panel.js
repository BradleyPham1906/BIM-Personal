import { A3D, A3D_DOCS } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimTriggerDownload } from '../annotation/annotation-pick.js';
import { saveSoon } from '../core/objects-save.js';
import { frData } from '../field/fr-panel.js';
import { frDaySum, frDaySumText, frDueItems } from '../field/fr-site.js';
import { bimRoRun } from '../ui/roles-run.js';
import {
  bimWfAdd, bimWfAddTime, bimWfChips, bimWfDay, bimWfDur, bimWfFind, bimWfIcs, bimWfNew, bimWfRemove,
  bimWfTimerMs, bimWfTimerPause, bimWfTimerStart, bimWfTimerStop
} from './wf-store.js';
import { bimWfPeopleHtml, bimWfPeopleSubmit } from './wf-people.js';
import { bimWfRecordsClick, bimWfRecordsSubmit, bimWfRecordsTab } from './wf-records.js';
import { bimWfAppOpen, bimWfAppsTab } from './wf-apps.js';

/* __acad3dV350a: the Workflow panel. Notes, Tasks, Timer and Calendar, one tab each, over the project's summary chips
   (W9); opened from the top bar's Workflow, from Home, and by command. Everything is the project's own and stays in
   this browser and in the project file; events go to the person's own calendar program as an .ics file.
   docs/research/research-studio-ui.md, rows F2 to F4 and W9. */

var A3D_WF={tab:'tasks',tick:0};
var BIM_WF_TABS=[['notes','Notes'],['tasks','Tasks'],['site','On site'],['timer','Timer'],['events','Calendar'],['people','Contacts'],['records','Records'],['apps','Apps']];   /* __acad3dV350b Records, V350c Apps, V350d Contacts */

function bimWfEsc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
/* the project's workflow, made on first use */
function bimWf(){if(!A3D.workflow)A3D.workflow=bimWfNew();return A3D.workflow;}
function bimWfChanged(){saveSoon();bimWfDraw();}

/* ---- the panel's parts (strings; the live panel below puts them in) ---- */
function bimWfChipsHtml(w,now){
  return '<div class="a3d-wf-chips" role="list">'+bimWfChips(w,now).map(function(c){
    return '<button type="button" role="listitem" class="a3d-wf-chip'+(c.val==='none yet'?' none':'')+'" data-wfgo="'+c.k+'"><b>'+c.name+'</b> '+bimWfEsc(c.val)+'</button>';
  }).join('')+'</div>';
}
function bimWfTabHtml(w,tab,now){
  var h='';
  if(tab==='notes'){
    h='<form class="a3d-wf-form" data-wfform="notes"><input name="title" placeholder="Title" aria-label="Note title" maxlength="200">'+
      '<textarea name="text" rows="3" placeholder="The note" aria-label="The note"></textarea><button class="a3d-btn a3d-btn-pri">Add note</button></form>';
    h+=w.notes.length?'<ul class="a3d-wf-list">'+w.notes.map(function(n){
      return '<li><div class="a3d-wf-it"><b>'+bimWfEsc(n.title)+'</b><small>'+bimWfEsc(n.at?new Date(n.at).toLocaleString():'')+'</small>'+
        '<button type="button" class="a3d-wf-x" data-wfdel="notes|'+n.id+'" aria-label="Delete the note '+bimWfEsc(n.title)+'">×</button></div>'+
        (n.text?'<p>'+bimWfEsc(n.text)+'</p>':'')+'</li>';}).join('')+'</ul>':'<p class="a3d-wf-empty">No notes yet.</p>';
  }else if(tab==='tasks'){
    h='<form class="a3d-wf-form a3d-wf-row" data-wfform="tasks"><input name="title" placeholder="A new task" aria-label="Task" maxlength="300">'+
      '<input name="due" type="date" aria-label="Due"><button class="a3d-btn a3d-btn-pri">Add task</button></form>';
    h+=w.tasks.length?'<ul class="a3d-wf-list">'+w.tasks.map(function(t){
      return '<li class="'+(t.done?'done':'')+'"><div class="a3d-wf-it"><label><input type="checkbox" data-wfdone="'+t.id+'"'+(t.done?' checked':'')+'> '+bimWfEsc(t.title)+'</label>'+
        (t.due?'<small>due '+bimWfEsc(t.due)+'</small>':'')+'<button type="button" class="a3d-wf-x" data-wfdel="tasks|'+t.id+'" aria-label="Delete the task '+bimWfEsc(t.title)+'">×</button></div></li>';}).join('')+'</ul>':'<p class="a3d-wf-empty">No tasks yet.</p>';
  }else if(tab==='timer'){
    var run=!!w.timer.start,ms=bimWfTimerMs(w,now),tot=w.time.reduce(function(s,t){return s+t.ms;},0);
    h='<div class="a3d-wf-clock" data-wfclock>'+bimWfClock(ms)+'</div>'+
      '<div class="a3d-wf-row"><input data-wftnote placeholder="What the time is for" aria-label="What the time is for" maxlength="300" value="'+bimWfEsc(w.timer.note)+'">'+
      '<button type="button" class="a3d-btn a3d-btn-pri" data-wft="'+(run?'pause':'start')+'">'+(run?'Pause':(ms?'Resume':'Start'))+'</button>'+
      '<button type="button" class="a3d-btn" data-wft="stop"'+(ms||run?'':' disabled')+'>Stop</button></div>'+
      '<form class="a3d-wf-form a3d-wf-row" data-wfform="time"><input name="min" type="number" min="1" max="1440" placeholder="Minutes" aria-label="Minutes">'+
      '<input name="note" placeholder="For" aria-label="What the time was for" maxlength="300"><button class="a3d-btn">Add time</button></form>';
    h+=w.time.length?'<p class="a3d-wf-sum">Kept: '+bimWfDur(tot)+'</p><ul class="a3d-wf-list">'+w.time.map(function(t){
      return '<li><div class="a3d-wf-it"><b>'+bimWfDur(t.ms)+'</b><span>'+bimWfEsc(t.note||'')+'</span><small>'+bimWfEsc(new Date(t.start).toLocaleDateString())+'</small>'+
        '<button type="button" class="a3d-wf-x" data-wfdel="time|'+t.id+'" aria-label="Delete this time">×</button></div></li>';}).join('')+'</ul>':'<p class="a3d-wf-empty">No time kept yet.</p>';
  }else if(tab==='events'){
    h='<form class="a3d-wf-form" data-wfform="events"><div class="a3d-wf-row"><input name="title" placeholder="Event" aria-label="Event" maxlength="300">'+
      '<input name="day" type="date" aria-label="Day" required value="'+bimWfDay(now)+'"><input name="time" type="time" aria-label="Time"></div>'+
      '<div class="a3d-wf-row"><input name="where" placeholder="Where" aria-label="Where" maxlength="300"><button class="a3d-btn a3d-btn-pri">Add event</button></div></form>';
    var evs=w.events.slice().sort(function(a,b){return (a.day+a.time)<(b.day+b.time)?-1:1;}),today=bimWfDay(now);
    h+=evs.length?'<ul class="a3d-wf-list">'+evs.map(function(e){
      return '<li class="'+(e.day<today?'done':'')+'"><div class="a3d-wf-it"><b>'+bimWfEsc(e.day)+(e.time?' '+e.time:'')+'</b><span>'+bimWfEsc(e.title)+(e.where?', '+bimWfEsc(e.where):'')+'</span>'+
        '<button type="button" class="a3d-wf-x" data-wfdel="events|'+e.id+'" aria-label="Delete the event '+bimWfEsc(e.title)+'">×</button></div></li>';}).join('')+'</ul>'+
      '<p><button type="button" class="a3d-btn" data-wfics>Add to my calendar (.ics)</button></p>':'<p class="a3d-wf-empty">No events yet.</p>';
    h+=bimWfDueHtml(w,A3D.freport?frDueItems(frData()):[],today);
  }else if(tab==='site')h=bimWfSiteHtml(A3D.freport?frData():null,now);
  else if(tab==='records')h=bimWfRecordsTab(w);
  else if(tab==='apps')h=bimWfAppsTab();
  else if(tab==='people')h=bimWfPeopleHtml(w,bimWfProjectName());
  return h;
}
/* __acad3dV374e: what is due by day (tasks, and the Field report's items), under the calendar's events; and the way on site */
function bimWfDueHtml(w,field,today){
  var L=w.tasks.filter(function(t){return t.due&&!t.done;}).map(function(t){return [t.due,t.title,'Task'];}).concat(field.map(function(x){return [x.due,x.title,'On site'];}));
  L.sort(function(a,b){return a[0]<b[0]?-1:a[0]>b[0]?1:0;});
  return L.length?'<h4>Due</h4><ul class="a3d-wf-list">'+L.map(function(x){
    return '<li><div class="a3d-wf-it"><b>'+x[0]+(x[0]<today?', late':'')+'</b><span>'+bimWfEsc(x[1])+'</span><small>'+x[2]+'</small></div></li>';}).join('')+'</ul>':'';
}
function bimWfSiteHtml(R,now){
  return '<p class="a3d-wf-note">Punch items, daily reports and site photos are kept in the Field report, in this project.</p>'+
    (R?'<p><b>Today:</b> '+bimWfEsc(frDaySumText(frDaySum(R,bimWfDay(now))))+'.</p>':'')+
    '<p><button type="button" class="a3d-btn a3d-btn-pri" data-wfsite="items">Punch items</button> <button type="button" class="a3d-btn" data-wfsite="day">Daily reports</button></p>';
}
function bimWfClock(ms){var s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s/60)%60;return h+':'+(m<10?'0':'')+m+':'+(s%60<10?'0':'')+(s%60);}

/* ---- live ---- */
function bimWfDraw(){
  var d=document.getElementById('a3d-wf'),w,now=Date.now(),body;
  if(!d)return false;
  w=A3D.workflow||bimWfNew();
  d.querySelector('.a3d-wf-chipsbox').innerHTML=bimWfChipsHtml(w,now);
  [].forEach.call(d.querySelectorAll('[data-wftab]'),function(b){var on=b.getAttribute('data-wftab')===A3D_WF.tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on));});
  body=d.querySelector('.a3d-wf-body');
  body.innerHTML=bimWfTabHtml(w,A3D_WF.tab,now);
  return true;
}
/* the open project's name, for the file's name */
function bimWfProjectName(){
  var n='',i,D=A3D_DOCS;
  if(D&&D.docs)for(i=0;i<D.docs.length;i++)if(D.docs[i].id===D.active)n=D.docs[i].name;
  return String(n||'');
}
function bimWfProject(){
  return String(bimWfProjectName()||'project').replace(/[^A-Za-z0-9 -]/g,'').trim().replace(/\s+/g,'-').slice(0,60)||'project';}
function bimWfClose(){
  var d=document.getElementById('a3d-wf');
  if(A3D_WF.tick){clearInterval(A3D_WF.tick);A3D_WF.tick=0;}
  if(d&&d.parentNode)d.parentNode.removeChild(d);
}
/* open the panel, on a tab (notes, tasks, timer, events, people, records, apps) */
function bimWfOpen(tab){
  var d=document.getElementById('a3d-wf');
  if(tab)A3D_WF.tab=tab;
  if(d){bimWfDraw();return d;}
  d=document.createElement('div');
  d.id='a3d-wf';d.className='a3d-wf';d.setAttribute('role','dialog');d.setAttribute('aria-label','Workflow');
  d.innerHTML='<div class="a3d-wf-hd"><b>Workflow</b><span>This project, in this browser and its file</span><button type="button" class="a3d-wf-x" data-wfclose aria-label="Close">×</button></div>'+
    '<div class="a3d-wf-chipsbox"></div><div class="a3d-wf-tabs" role="tablist">'+BIM_WF_TABS.map(function(t){return '<button type="button" role="tab" data-wftab="'+t[0]+'">'+t[1]+'</button>';}).join('')+'</div>'+
    '<div class="a3d-wf-body"></div>';
  document.body.appendChild(d);
  d.addEventListener('click',function(ev){
    var t=ev.target,b=t.closest&&t.closest('[data-wftab],[data-wfgo],[data-wfdel],[data-wft],[data-wfics],[data-wfclose],[data-wfrestore],[data-wfhist],[data-wfbinder],[data-wfapp],[data-wfsite]'),w,p,now=Date.now();
    if(!b)return;
    if(b.hasAttribute('data-wfclose')){bimWfClose();return;}
    if(b.hasAttribute('data-wftab')){A3D_WF.tab=b.getAttribute('data-wftab');bimWfDraw();return;}
    if(b.hasAttribute('data-wfgo')){A3D_WF.tab=b.getAttribute('data-wfgo');bimWfDraw();return;}
    if(b.hasAttribute('data-wfsite')){bimWfClose();bimRoRun('field:'+b.getAttribute('data-wfsite'));return;}   /* __acad3dV374e */
    if(b.hasAttribute('data-wfapp')){bimWfAppOpen(b.getAttribute('data-wfapp'));return;}
    if(bimWfRecordsClick(b,bimWfDraw))return;
    w=bimWf();
    if(b.hasAttribute('data-wfdel')){p=b.getAttribute('data-wfdel').split('|');bimWfRemove(w,p[0],p[1]);bimWfChanged();return;}
    if(b.hasAttribute('data-wfics')){
      if(!w.events.length){a3dToast('No events to add');return;}
      bimTriggerDownload(bimWfIcs(w,bimWfProject(),now),bimWfProject()+'-events.ics','text/calendar');a3dToast('Events saved as an .ics file: open it with your calendar');return;
    }
    p=b.getAttribute('data-wft');
    var n=d.querySelector('[data-wftnote]');if(n)w.timer.note=n.value.slice(0,300);
    if(p==='start')bimWfTimerStart(w,now);
    else if(p==='pause')bimWfTimerPause(w,now);
    else if(p==='stop'){var id=bimWfTimerStop(w,now);a3dToast(id?'Time kept: '+bimWfDur(bimWfFind(w,'time',id).ms):'Under a second: nothing kept');}
    bimWfChanged();
  });
  d.addEventListener('change',function(ev){
    var k=ev.target&&ev.target.getAttribute('data-wfdone'),t;
    if(!k)return;
    t=bimWfFind(bimWf(),'tasks',k);if(t){t.done=!!ev.target.checked;bimWfChanged();}
  });
  d.addEventListener('submit',function(ev){
    var f=ev.target,k=f.getAttribute('data-wfform'),w=bimWf(),v=function(n){var e=f.elements[n];return e?e.value:'';},now=Date.now(),ok;
    ev.preventDefault();
    if(bimWfRecordsSubmit(k,w,v,bimWfDraw))return;
    ok=bimWfPeopleSubmit(k,w,v,now);
    if(ok===true)return;
    if(ok==='ok'){bimWfChanged();var fp=d.querySelector('.a3d-wf-form input');if(fp)fp.focus();return;}
    if(k==='time')ok=bimWfAddTime(w,parseFloat(v('min')),v('note'),now);
    else ok=bimWfAdd(w,k,{title:v('title'),text:v('text'),due:v('due'),day:v('day'),time:v('time'),where:v('where')},now);
    if(!ok){a3dToast(k==='time'?'Give the minutes, 1 to 1440':'Give a day for the event');return;}
    bimWfChanged();
    var first=d.querySelector('.a3d-wf-form input');if(first)first.focus();
  });
  d.addEventListener('keydown',function(ev){if(ev.key==='Escape'){ev.stopPropagation();bimWfClose();}});
  A3D_WF.tick=setInterval(function(){
    var w=A3D.workflow,c=document.querySelector('#a3d-wf [data-wfclock]');
    if(w&&w.timer.start&&c)c.textContent=bimWfClock(bimWfTimerMs(w,Date.now()));
  },1000);
  bimWfDraw();
  var f=d.querySelector('.a3d-wf-body input');if(f)f.focus();
  return d;
}
export { bimWf, bimWfOpen };
