import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimAskYes } from './ask.js';
import { bimDocsOpen } from './guide-versions.js';
import { bimTpHome, bimTpHomeAct } from '../site-tools/start-kinds-run.js';
import { saveSoon } from '../core/objects-save.js';
import { frData, frItem, frOpenItem } from '../field/fr-panel.js';
import { frDueItems } from '../field/fr-site.js';
import { bimRibWorkspace } from './ribbon.js';
import { BIM_WORKSPACES, bimWsCur } from './workspaces.js';
import { bimRoHead } from './roles.js';
import { bimRoChange, bimRoChoose, bimRoHome, bimRoRun } from './roles-run.js';
import {
  bimWfAdd, bimWfChips, bimWfDur, bimWfFind, bimWfNew, bimWfTimerMs, bimWfTimerPause, bimWfTimerStart,
  bimWfTimerStop
} from '../workflow/wf-store.js';
import { bimWfOpen } from '../workflow/wf-panel.js';

/* __acad3dV349a: the Home page, in place of V115's Start page. The owner, 2026-12-06, with a reference studio's home
   screen: "make sure u inspect every single part of their UI and i dont want u to leave out anything"; decisions D1
   (a full home page), D3 (small plain chips naming the apps each workspace works with). docs/research/research-studio-ui.md,
   section 4.1.
   __acad3dV349g: the page arranged for managing the work (the owner, 2026-12-14: "make it more intuitive and easy to
   manage stuff"). Every part of V349a stays, in a new order: one action bar under the greeting (continue, new, open a
   project file, open any file, find a tool), each said once; the projects first, with a search, a sort, each project's
   state and its own Open and Delete; this project beside them, with its file state and a save, the timer, what is coming
   up (tasks due and events; a task added or ticked off in place) and the workflow tools; the workspace cards made
   compact; help in the rail.
   __acad3dV349h: Clear empty projects (the owner, 2026-12-14), under the list when any closed project has nothing in it. */

var BIM_HOME_FOLD_KEY='a3d-home-fold-v1';
var BIM_HOME_SORT_KEY='a3d-home-sort-v1';
var BIM_HOME_REPORT='https://github.com/BradleyPham1906/BIM-Personal/issues/new';
/* a sentence on each workspace's work, in the app's words */
var BIM_HOME_WS_TEXT={
  site:'Survey, ground surfaces, grading and the site around the building, with the site analysis boards.',
  build:'Draw the plans, model the building and its structure, and detail the steel connections.',
  model:'Work in 3D: free-form solids and surfaces, and parts made for printing or machining.',
  price:'Take off quantities from the model or a PDF and put a price on the work.',
  issue:'Put the drawings together, review and mark them up, and issue them.',
  final:'Write out what goes to the client, the authority or the builder: every app\'s exports in one place, and the export set.'
};
/* the name each tab gives the work it draws on (D3: plain chips); the app's own tabs are the building */
var BIM_HOME_CHIP={arch:'Building',struct:'Building',civil:'Civil',cad:'CAD',parts:'Parts',takeoff:'Takeoff',markup:'Markup',
  model:'Model',detail:'Detail'};
/* what each workflow card opens */
var BIM_HOME_FLOW={tasks:'New task',timer:'Start the timer',events:'New event',notes:'New note',people:'New contact',records:'Issue a set'};
/* the sections that fold; quick and help are V349a's, kept so a state stored then still reads */
var BIM_HOME_SECS=['quick','role','ws','flow','help','recent','next'];
var BIM_HOME_DAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
var BIM_HOME_MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var A3D_HOME={q:''};

/* ---- pure (tests/unit/home.test.mjs) ---- */
function bimHomeEsc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function bimHomeGreeting(h){h=+h;return h>=5&&h<12?'Good morning':(h>=12&&h<18?'Good afternoon':'Good evening');}
/* which sections are folded: only the page's own, only true kept */
function bimHomeFoldParse(s){
  var o=null,out={},i;
  try{o=typeof s==='string'?JSON.parse(s):s;}catch(e){o=null;}
  if(o&&typeof o==='object')for(i=0;i<BIM_HOME_SECS.length;i++)if(o[BIM_HOME_SECS[i]]===true)out[BIM_HOME_SECS[i]]=true;
  return out;
}
function bimHomeSortParse(s){return s==='name'?'name':'recent';}
/* the workspace cards: every workspace but All tools, numbered, with its sentence and the work it draws on, each once */
function bimHomeWsCards(list,cur){
  var out=[];
  (list||[]).forEach(function(w){
    if(!w||!w.tabs)return;
    var chips=[];
    w.tabs.forEach(function(t){var c=BIM_HOME_CHIP[t];if(c&&chips.indexOf(c)<0)chips.push(c);});
    out.push({id:w.id,n:out.length+1,name:w.name,text:BIM_HOME_WS_TEXT[w.id]||'',chips:chips,cur:w.id===cur});
  });
  return out;
}
/* the apps with work kept in the project (V345's record), by their tab names, in the record's order */
function bimHomeAppsWith(rec){
  var out=[],k;
  if(!rec||!rec.apps||typeof rec.apps!=='object')return out;
  for(k in rec.apps)if(rec.apps.hasOwnProperty(k)&&BIM_HOME_CHIP[k])out.push(BIM_HOME_CHIP[k]);
  return out;
}
/* days: "Wed 16 Dec" the same in every browser; a day key "YYYY-MM-DD" read as a local day */
function bimHomeDayKey(ms){var d=new Date(ms),m=d.getMonth()+1,n=d.getDate();return d.getFullYear()+'-'+(m<10?'0':'')+m+'-'+(n<10?'0':'')+n;}
function bimHomeKeyDate(k){return new Date(+k.slice(0,4),+k.slice(5,7)-1,+k.slice(8,10));}
function bimHomeShort(d){return BIM_HOME_DAYS[d.getDay()]+' '+d.getDate()+' '+BIM_HOME_MONTHS[d.getMonth()];}
/* whole days from today to a day key (negative: past) */
function bimHomeDaysTo(k,now){return Math.round((bimHomeKeyDate(k)-bimHomeKeyDate(bimHomeDayKey(now)))/86400000);}
function bimHomeWhen(k,now){
  var n=bimHomeDaysTo(k,now);
  if(n<0)return 'Overdue, '+bimHomeShort(bimHomeKeyDate(k));
  return n===0?'Today':(n===1?'Tomorrow':bimHomeShort(bimHomeKeyDate(k)));
}
/* what is coming up: open tasks due within a week (and those overdue), events within two weeks, by day, overdue first;
   then open tasks with no date. {items:[{kind,id,title,when,late,time}], more, open} */
function bimHomeAgenda(w,now,max,field){   /* __acad3dV374e: field, the Field report's open items with a day */
  var out=[],undated=[],open=0,i,t,e,n;
  max=max||6;
  if(!w)return {items:[],more:0,open:0};
  for(i=0;i<(w.tasks||[]).length;i++){
    t=w.tasks[i];if(t.done)continue;open++;
    if(!t.due){undated.push({kind:'tasks',id:t.id,title:t.title,when:'No date',late:false,key:'~',time:''});continue;}
    n=bimHomeDaysTo(t.due,now);
    if(n<=7)out.push({kind:'tasks',id:t.id,title:t.title,when:bimHomeWhen(t.due,now),late:n<0,key:t.due,time:''});
  }
  for(i=0;i<(w.events||[]).length;i++){
    e=w.events[i];if(!e.day)continue;n=bimHomeDaysTo(e.day,now);
    if(n>=0&&n<=14)out.push({kind:'events',id:e.id,title:e.title+(e.where?', '+e.where:''),when:bimHomeWhen(e.day,now),late:false,key:e.day,time:e.time||''});
  }
  (field||[]).forEach(function(x){
    n=bimHomeDaysTo(x.due,now);
    if(n<=7)out.push({kind:'field',id:x.id,title:x.title,when:bimHomeWhen(x.due,now),late:n<0,key:x.due,time:''});
  });
  out.sort(function(a,b){return a.key===b.key?(a.time<b.time?-1:(a.time>b.time?1:0)):(a.key<b.key?-1:1);});
  out=out.concat(undated);
  return {items:out.slice(0,max),more:Math.max(0,out.length-max),open:open};
}
/* the project rows: filtered by name, in the list's own order (open first, then last used) or by name; each with its
   state and what can be done to it. activeId: the project being worked on. */
function bimHomeProjRows(list,q,sort,activeId){
  var s=String(q||'').toLowerCase().trim(),rows=[];
  (list||[]).forEach(function(d){
    if(!d||(s&&String(d.name||'').toLowerCase().indexOf(s)<0))return;
    var f=d.file||{},state=d.id===activeId?'active':(d.open?'open':'closed'),note;
    if(state==='active')note=f.text||'Kept in this browser';
    else if(state==='open')note='Open in a tab';
    else note=d.saved?(d.loaded?'Last open ':'Closed ')+bimHomeShort(new Date(d.saved)):'Closed';
    rows.push({id:d.id,name:String(d.name||'Untitled project'),objs:d.objs|0,state:state,note:note,
      warn:state==='active'&&(f.kind==='unsaved'||f.kind==='changed'),del:!d.open&&!d.loaded});
  });
  if(sort==='name')rows.sort(function(a,b){var x=a.name.toLowerCase(),y=b.name.toLowerCase();return x<y?-1:(x>y?1:0);});
  return rows;
}
function bimHomeSec(id,title,fold,body,extra){
  var f=!!fold[id];
  return '<section class="hm-sec'+(f?' hm-folded':'')+'" data-hmsec="'+id+'"><h2 class="hm-h"><button type="button" data-home="fold" data-k="'+id+'" aria-expanded="'+(!f)+'">'+
    bimHomeEsc(title)+'<i aria-hidden="true">'+(f?'▸':'▾')+'</i></button>'+(extra||'')+'</h2><div class="hm-body">'+body+'</div></section>';
}
/* __acad3dV349h: closed projects listed with no objects, the ones Clear empty projects looks at */
function bimHomeEmptyCount(list){var n=0;(list||[]).forEach(function(d){if(d&&!d.open&&!d.loaded&&!(d.objs|0))n++;});return n;}
function bimHomeProjHtml(c){
  var all=c.projects,rows,h,n;
  if(!all)return '<div class="st-grid">'+(c.cards||'<div class="st-empty">No projects yet. Start a new project or open a file.</div>')+'</div>';
  if(!all.length)return '<p class="st-empty hm-empty">No projects yet. Start a new project, or open a project file from your computer.</p>';
  rows=bimHomeProjRows(all,c.q,c.sort,c.active?c.active.id:null);
  h='<div class="hm-ptools"><input type="search" class="hm-find" data-hmfind placeholder="Find a project by name" aria-label="Find a project by name" value="'+bimHomeEsc(c.q||'')+'">'+
    '<span class="hm-sort" role="group" aria-label="Sort the projects">'+
    '<button type="button" data-home="sort" data-k="recent" aria-pressed="'+(c.sort!=='name')+'">Recent</button>'+
    '<button type="button" data-home="sort" data-k="name" aria-pressed="'+(c.sort==='name')+'">Name</button></span></div>';
  h+='<ul class="hm-plist">'+rows.map(function(r){
    var n=bimHomeEsc(r.name);
    return '<li class="hm-prow hm-'+r.state+'" data-hmname="'+bimHomeEsc(r.name.toLowerCase())+'">'+
      '<button type="button" class="hm-pmain" data-st="doc" data-doc="'+bimHomeEsc(r.id)+'" title="Open '+n+'">'+
      '<span class="hm-pn">'+n+(r.state==='active'?'<span class="hm-tag">Open now</span>':'')+'</span>'+
      '<span class="hm-pm'+(r.warn?' hm-warn':'')+'">'+r.objs+' object'+(r.objs===1?'':'s')+' · '+bimHomeEsc(r.note)+'</span></button>'+
      '<span class="hm-pact"><button type="button" class="hm-pbtn" data-st="doc" data-doc="'+bimHomeEsc(r.id)+'">'+(r.state==='active'?'Continue':'Open')+'</button>'+
      (r.del?'<button type="button" class="hm-pbtn hm-pdel" data-st="del" data-doc="'+bimHomeEsc(r.id)+'" data-name="'+n+'" title="Delete '+n+' from this browser" aria-label="Delete '+n+'">Delete</button>':'')+
      '</span></li>';
  }).join('')+'</ul><p class="hm-nomatch"'+(rows.length?' hidden':'')+'>No project has that in its name.</p>';
  n=bimHomeEmptyCount(all);   /* __acad3dV349h */
  if(n)h+='<div class="hm-ptail"><button type="button" class="hm-pbtn hm-clear" data-home="clearempty" data-k="'+n+'" title="Remove closed projects that have nothing in them; any project with work in it is kept">Clear '+n+' empty project'+(n===1?'':'s')+'</button></div>';
  return h;
}
function bimHomeNextHtml(c){
  var g=c.agenda||{items:[],more:0,open:0},h='';
  h+=g.items.length?'<ul class="hm-next">'+g.items.map(function(x){
    return '<li class="hm-nx'+(x.late?' hm-late':'')+'">'+
      (x.kind==='tasks'?'<input type="checkbox" data-home="taskdone" data-k="'+bimHomeEsc(x.id)+'" aria-label="Mark done: '+bimHomeEsc(x.title)+'">':'<span class="hm-evdot" aria-hidden="true"></span>')+
      '<button type="button" class="hm-nxt" data-home="'+(x.kind==='field'?'field':'wf')+'" data-k="'+(x.kind==='field'?bimHomeEsc(x.id):x.kind)+'"><span>'+bimHomeEsc(x.title)+'</span>'+
      '<small>'+(x.kind==='events'?'Event · ':x.kind==='field'?'On site · ':'')+bimHomeEsc(x.when)+(x.time?' '+bimHomeEsc(x.time):'')+'</small></button></li>';
  }).join('')+'</ul>'+(g.more?'<button type="button" class="hm-more" data-home="wf" data-k="tasks">'+g.more+' more in Workflow</button>':'')
    :'<p class="hm-none">Nothing due in the next week. Add a task here, or an event in Workflow.</p>';
  h+='<form class="hm-add" data-hmform="task"><input name="title" maxlength="300" placeholder="Add a task" aria-label="A new task">'+
    '<input name="due" type="date" aria-label="Due"><button type="submit">Add</button></form>';
  return h;
}
/* __acad3dV374d: a role's start, or the question; o: roles-run.js's {role, list} */
function bimHomeRoleHtml(o){
  var r=o.role,h='';
  function b(a,k,t,x){return '<button type="button" data-home="'+a+'" data-k="'+bimHomeEsc(k)+'"'+(x||'')+'>'+bimHomeEsc(t)+'</button>';}
  if(o.list)h=o.list.map(function(x){return b('role',x.id,x.name,r?' aria-pressed="'+(r.id===x.id)+'"':'');}).join('')+(r?b('rolepick','','Keep it as it is',' class="hm-rolex"'):'');
  else if(r)h=r.does.map(function(d){return b('rolerun',d[1],d[0]);}).join('')+b('rolepick','1','Change',' class="hm-rolex"');
  return '<div class="hm-role">'+h+'</div>';
}
/* __acad3dV385: the ready templates and the person's own; k: start-kinds-run.js's {kinds, own} */
function bimHomeKindsHtml(k){
  function b(id,n,t){return '<button type="button" class="hm-kcard" data-home="kind" data-k="'+bimHomeEsc(id)+'"><span class="hm-wst">'+bimHomeEsc(n)+'</span><span class="hm-wsd">'+bimHomeEsc(t)+'</span></button>';}
  return '<div class="hm-ws hm-kinds">'+k.kinds.map(function(x){return b(x.id,x.name,x.text);}).join('')+
    k.own.map(function(x){return b('own:'+x.id,x.name,'Your template'+(x.objs?', '+x.objs+' object'+(x.objs===1?'':'s'):''));}).join('')+'</div>';
}
/* the page; c: {now: Date, fold, projects: the project list in shell.js's order (or cards: V349a's HTML), q, sort,
   active: {id, name, objs, file} or null, apps: names with work kept, ws: the workspace cards, flow: the workflow chips,
   agenda: bimHomeAgenda's, timer: {ms, run, label}} */
function bimHomeHtml(c){
  var now=c.now||new Date(),fold=c.fold||{},a=c.active,h='',when='',f=a&&a.file?a.file:{},tm=c.timer||{ms:0,run:false,label:'none yet'};
  var unsaved=f.kind==='unsaved'||f.kind==='changed';
  try{when=now.toLocaleDateString(undefined,{weekday:'long',year:'numeric',month:'long',day:'numeric'});}catch(e){when=now.toDateString();}
  h+='<div class="hm"><nav class="hm-rail" aria-label="Home">'+
    '<button type="button" class="hm-nav hm-on" data-home="top">Home</button>'+
    '<button type="button" class="hm-nav" data-home="go" data-k="recent">Projects</button>'+
    (a?'<button type="button" class="hm-nav" data-home="go" data-k="proj">This project</button>':'')+
    '<button type="button" class="hm-nav" data-home="go" data-k="ws">Workspaces</button>'+
    '<span class="hm-fill"></span>'+
    '<button type="button" class="hm-nav" data-home="find">Find a tool <kbd>Ctrl K</kbd></button>'+
    '<button type="button" class="hm-nav" data-home="guide">User guide</button>'+
    '<a class="hm-nav" href="'+BIM_HOME_REPORT+'" target="_blank" rel="noopener">Report a problem</a>'+
    '<p class="hm-note">Everything stays on this computer. Projects are kept in this browser and saved as files you own.</p></nav>';
  h+='<main class="hm-main"><header class="hm-top"><div><h1>'+bimHomeGreeting(now.getHours())+'</h1><div class="hm-date">'+bimHomeEsc(when)+'</div></div></header>';
  /* the action bar: one way to each start, the main one first */
  h+='<div class="hm-bar" role="toolbar" aria-label="Start">'+
    (a?'<button type="button" class="hm-go" data-home="space" title="Back to the drawing space">Continue '+bimHomeEsc(a.name)+' →</button>'+
       '<button type="button" class="hm-qa" data-st="new"><b aria-hidden="true">+</b>New project</button>'
      :'<button type="button" class="hm-go" data-st="new">+ New project</button>')+
    '<button type="button" class="hm-qa" data-st="open" title="A project saved from this app (.acad3d.json)"><b aria-hidden="true">▤</b>Open project file</button>'+
    '<button type="button" class="hm-qa" data-home="file" title="DXF, DWG, IFC, PDF, SketchUp, STEP, LandXML and more: each goes to the app that reads it"><b aria-hidden="true">⤓</b>Open any file</button>'+'</div>';   /* V389: Find a tool is in the list at the left, and in the bar on top */
  if(c.kinds)h+=bimHomeSec('kinds','Start from a template',fold,bimHomeKindsHtml(c.kinds));   /* __acad3dV385 */
  if(c.role&&c.role.role)h+=bimHomeSec('role',c.role.list?'What do you do?':bimRoHead(c.role.role),fold,bimHomeRoleHtml(c.role));   /* __acad3dV374d */
  h+='<div class="hm-cols"><div class="hm-left">';
  h+=bimHomeSec('recent','Projects',fold,bimHomeProjHtml(c),c.projects&&c.projects.length?'<span class="hm-count">'+c.projects.length+'</span>':'');
  if(c.role&&!c.role.role)h+=bimHomeSec('role','What do you do?',fold,bimHomeRoleHtml(c.role));
  h+=bimHomeSec('ws','Start in a workspace',fold,'<div class="hm-ws">'+(c.ws||[]).map(function(w){
    return '<button type="button" class="hm-wscard'+(w.cur?' hm-cur':'')+'" data-home="ws" data-k="'+bimHomeEsc(w.id)+'">'+
      '<span class="hm-wshd"><span class="hm-wsn">'+w.n+'</span><span class="hm-wst">'+bimHomeEsc(w.name)+'</span>'+(w.cur?'<span class="hm-tag">Last used</span>':'')+'</span>'+
      '<span class="hm-wsd">'+bimHomeEsc(w.text)+'</span>'+
      '<span class="hm-chips" aria-label="Works with">'+w.chips.map(function(x){return '<span class="hm-chip">'+bimHomeEsc(x)+'</span>';}).join('')+'</span></button>';
  }).join('')+'</div>');
  h+='</div><aside class="hm-proj" aria-label="This project" data-hmsec="proj">';
  if(a){
    h+='<h2 class="hm-h2">This project</h2><div class="hm-pname">'+bimHomeEsc(a.name)+'</div>'+
      '<dl><dt>Objects</dt><dd>'+(a.objs|0)+'</dd>'+
      '<dt>Saved</dt><dd'+(unsaved?' class="hm-warn"':'')+'>'+bimHomeEsc(f.text?f.text:'in this browser')+'</dd>'+
      '<dt>Work in other apps</dt><dd>'+((c.apps&&c.apps.length)?bimHomeEsc(c.apps.join(', ')):'none yet')+'</dd></dl>'+
      (unsaved?'<button type="button" class="hm-pbtn hm-save" data-home="save">Save to a file</button>':'');
    h+='<div class="hm-timer"><span><b>Time</b> '+bimHomeEsc(tm.label)+(tm.run?' <em class="hm-run">running</em>':'')+'</span><span>'+
      '<button type="button" class="hm-pbtn" data-home="timer" data-k="'+(tm.run?'pause':'start')+'">'+(tm.run?'Pause':(tm.ms?'Resume':'Start the timer'))+'</button>'+
      (tm.ms||tm.run?'<button type="button" class="hm-pbtn" data-home="timer" data-k="stop" title="Keep the time as an entry and clear the timer">Stop</button>':'')+'</span></div>';
    h+=bimHomeSec('next','Coming up',fold,bimHomeNextHtml(c),(c.agenda&&c.agenda.open)?'<span class="hm-count">'+c.agenda.open+' open</span>':'');
    /* __acad3dV350a: the workflow tools (H7), each card with what the project holds of it (W9) */
    if(c.flow&&c.flow.length)h+=bimHomeSec('flow','Workflow tools',fold,'<div class="hm-flow">'+c.flow.map(function(x){
      return '<button type="button" class="hm-flowcard" data-home="wf" data-k="'+bimHomeEsc(x.k)+'"><span class="hm-wst">'+bimHomeEsc(x.name)+'</span>'+
        '<span class="hm-wsd">'+bimHomeEsc(x.val)+'</span><span class="hm-flowgo">'+bimHomeEsc(BIM_HOME_FLOW[x.k]||'Open')+'</span></button>';
    }).join('')+'</div>');
  }else h+='<h2 class="hm-h2">This project</h2><p class="hm-none">No project is open. Start a new one, or open one from the list or from a file.</p>';
  h+='</aside></div></main></div>';
  return h;
}

/* ---- live ---- */
/* V389: the workspaces and the workflow tools start folded, one press away, until the person folds or opens something */
function bimHomeFold(){var s=null;try{s=localStorage.getItem(BIM_HOME_FOLD_KEY);}catch(e){}return bimHomeFoldParse(s===null?'{"ws":true,"flow":true}':s);}
function bimHomeFoldSet(k){
  var f=bimHomeFold();
  if(BIM_HOME_SECS.indexOf(k)<0)return f;
  if(f[k])delete f[k];else f[k]=true;
  try{localStorage.setItem(BIM_HOME_FOLD_KEY,JSON.stringify(f));}catch(e){console.warn('[BIM] The Home page could not keep a folded section',e);}
  return f;
}
function bimHomeSort(){var s=null;try{s=localStorage.getItem(BIM_HOME_SORT_KEY);}catch(e){}return bimHomeSortParse(s);}
function bimHomeSortSet(k){try{localStorage.setItem(BIM_HOME_SORT_KEY,bimHomeSortParse(k));}catch(e){console.warn('[BIM] The Home page could not keep the sort',e);}}
function bimHomeWf(){if(!A3D.workflow)A3D.workflow=bimWfNew();return A3D.workflow;}
function bimHomeRedraw(){if(window.__a3dHomeRebuild)window.__a3dHomeRebuild();}
/* typing in the find box hides the rows that do not match (no redraw, so the caret stays); a task is added with Enter */
function bimHomeWire(pg){
  if(!pg||pg.__hmWired)return;
  pg.__hmWired=true;
  pg.addEventListener('input',function(e){
    var t=e.target,q,n=0,nm;
    if(!t||!t.hasAttribute||!t.hasAttribute('data-hmfind'))return;
    A3D_HOME.q=t.value||'';q=A3D_HOME.q.toLowerCase().trim();
    [].forEach.call(pg.querySelectorAll('.hm-prow'),function(r){var ok=!q||(r.getAttribute('data-hmname')||'').indexOf(q)>=0;r.hidden=!ok;if(ok)n++;});
    nm=pg.querySelector('.hm-nomatch');if(nm)nm.hidden=n>0;
  });
  pg.addEventListener('submit',function(e){
    var f=e.target,ti,du;
    if(!f||!f.getAttribute||f.getAttribute('data-hmform')!=='task')return;
    e.preventDefault();
    ti=f.querySelector('[name="title"]');du=f.querySelector('[name="due"]');
    if(!ti||!String(ti.value).trim()){a3dToast('Type the task first');if(ti)ti.focus();return;}
    bimWfAdd(bimHomeWf(),'tasks',{title:String(ti.value).trim(),due:du?du.value:''},Date.now());
    saveSoon();a3dToast('Task added');bimHomeRedraw();
  });
}
/* the page for shell.js, from what the engine knows; list: the projects in shell.js's order (V349g; without it, cards) */
function bimHomePage(cards,active,list){
  var now=Date.now(),w=active?(A3D.workflow||bimWfNew()):null,ms=w?bimWfTimerMs(w,now):0;
  bimHomeWire(document.getElementById('acad-start'));
  return bimHomeHtml({now:new Date(now),fold:bimHomeFold(),cards:cards,kinds:bimTpHome(),role:bimRoHome(),projects:list||null,q:A3D_HOME.q,sort:bimHomeSort(),active:active,
    apps:active?bimHomeAppsWith(A3D.crafts):[],ws:bimHomeWsCards(BIM_WORKSPACES,bimWsCur()),flow:active?bimWfChips(w,now):null,
    agenda:w?bimHomeAgenda(w,now,0,A3D.freport?frDueItems(frData()):null):null,timer:w?{ms:ms,run:!!w.timer.start,label:ms>=60000?bimWfDur(ms):(ms?'under a minute':'none yet')}:null});
}
/* what a press does; s: shell.js's {create, open, hide, active, rebuild}. Returns true when handled. */
function bimHomeAct(el,s){
  var a=el.getAttribute('data-home'),k=el.getAttribute('data-k'),pg=document.getElementById('acad-start'),w,t,m,sec,fi,open;
  function space(){if(s.active())s.hide();else s.create();}
  if(a==='fold'){bimHomeFoldSet(k);s.rebuild();return true;}
  if(a==='top'){m=pg&&pg.querySelector('.hm-main');if(m)m.scrollTop=0;if(pg)pg.scrollTop=0;return true;}
  if(a==='go'&&bimHomeFold()[k]){bimHomeFoldSet(k);s.rebuild();}   /* __acad3dV389: a folded part gone to opens */
  if(a==='go'){sec=pg&&pg.querySelector('[data-hmsec="'+k+'"]');if(sec&&sec.scrollIntoView)sec.scrollIntoView({block:'start'});return true;}
  if(a==='find'){if(window.openPalette)window.openPalette();else a3dToast('The tool search is still loading; try again in a moment');return true;}
  if(a==='guide'){bimDocsOpen('index.html');return true;}
  if(a==='space'){space();return true;}
  if(a==='field'){space();bimRoRun('field:items');setTimeout(function(){if(frItem(k))frOpenItem(k);},300);return true;}   /* __acad3dV374e */
  if(a==='wf'){space();setTimeout(function(){bimWfOpen(k);},60);return true;}   /* __acad3dV350a */
  /* __acad3dV349g: the sort, the save, a task ticked off and the timer, in place */
  if(a==='sort'){bimHomeSortSet(k);s.rebuild();return true;}
  if(a==='clearempty'){   /* __acad3dV349h */
    if(!window.__a3dDocs||!window.__a3dDocs.clearEmpty){a3dToast('The project list is still loading; try again in a moment');return true;}
    bimAskYes('Remove up to '+k+' empty project'+(k==='1'?'':'s')+' from this browser?','Only closed projects with nothing in them go. Any project with work in it is kept. This cannot be undone.','Remove',function(){window.__a3dDocs.clearEmpty();});
    return true;
  }
  if(a==='save'){if(!window.__a3dRunCmd||!window.__a3dRunCmd('saveJson'))a3dToast('Saving is still loading; try again in a moment');return true;}
  if(a==='taskdone'){
    w=bimHomeWf();t=bimWfFind(w,'tasks',k);
    if(t){t.done=true;saveSoon();a3dToast('Done: '+t.title);}
    s.rebuild();return true;
  }
  if(a==='timer'){
    w=bimHomeWf();t=Date.now();
    if(k==='start')bimWfTimerStart(w,t);
    else if(k==='pause')bimWfTimerPause(w,t);
    else if(k==='stop'&&bimWfTimerStop(w,t))a3dToast('The time is kept in Workflow, under Timer');
    saveSoon();s.rebuild();return true;
  }
  /* __acad3dV374d: what a person does, changed and started from here */
  if(a==='kind'){bimTpHomeAct(k);return true;}   /* __acad3dV385 */
  if(a==='role'){bimRoChoose(k);return true;}
  if(a==='rolepick'){bimRoChange(k);s.rebuild();return true;}
  if(a==='rolerun'){space();setTimeout(function(){bimRoRun(k);},60);return true;}
  if(a==='file'){
    space();
    fi=document.getElementById('a3d-filein');
    if(fi)fi.click();else a3dToast('The workspace is still loading; try Open any file again in a moment');
    return true;
  }
  if(a==='ws'){
    open=bimRibWorkspace(k);
    space();
    if(open===false)a3dToast('That workspace could not be chosen');
    return true;
  }
  return false;
}
export { BIM_HOME_REPORT, bimHomeAct, bimHomePage };
