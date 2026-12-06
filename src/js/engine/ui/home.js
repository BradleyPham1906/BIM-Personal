import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimDocsOpen } from './guide-versions.js';
import { bimRibWorkspace } from './ribbon.js';
import { BIM_WORKSPACES, bimWsCur } from './workspaces.js';
import { bimWfChips } from '../workflow/wf-store.js';
import { bimWfOpen } from '../workflow/wf-panel.js';

/* __acad3dV349a: the Home page, in place of V115's Start page. The owner, 2026-12-06, with a reference studio's home
   screen: "make sure u inspect every single part of their UI and i dont want u to leave out anything"; decisions D1
   (a full home page), D3 (small plain chips naming the apps each workspace works with). The layout is the
   reference's (a rail; a greeting; quick actions; one card per workspace; help; recent projects; this project), the
   words and look the app's own. docs/research/research-studio-ui.md, section 4.1. The workflow items (notes, tasks,
   timer, calendar, contacts) join in V350; until then the page shows only what works. */

var BIM_HOME_FOLD_KEY='a3d-home-fold-v1';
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
var BIM_HOME_SECS=['quick','ws','flow','help','recent'];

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
function bimHomeSec(id,title,fold,body){
  var f=!!fold[id];
  return '<section class="hm-sec'+(f?' hm-folded':'')+'" data-hmsec="'+id+'"><h2 class="hm-h"><button type="button" data-home="fold" data-k="'+id+'" aria-expanded="'+(!f)+'">'+
    bimHomeEsc(title)+'<i aria-hidden="true">'+(f?'▸':'▾')+'</i></button></h2><div class="hm-body">'+body+'</div></section>';
}
/* the page; c: {now: Date, fold, cards: the recent projects' HTML (shell.js), active: {name, objs, file} or null,
   apps: names with work kept, ws: the workspace cards} */
function bimHomeHtml(c){
  var now=c.now||new Date(),fold=c.fold||{},a=c.active,h='',when='';
  try{when=now.toLocaleDateString(undefined,{weekday:'long',year:'numeric',month:'long',day:'numeric'});}catch(e){when=now.toDateString();}
  h+='<div class="hm"><nav class="hm-rail" aria-label="Home">'+
    '<button type="button" class="hm-nav hm-on" data-home="top">Home</button>'+
    '<button type="button" class="hm-nav" data-home="go" data-k="recent">Projects</button>'+
    '<span class="hm-fill"></span>'+
    '<button type="button" class="hm-nav" data-home="find">Find a tool</button>'+
    '<button type="button" class="hm-nav" data-home="guide">Help</button>'+
    '<p class="hm-note">Everything stays on this computer. Projects are kept in this browser and saved as files you own.</p></nav>';
  h+='<main class="hm-main"><header class="hm-top"><div><h1>'+bimHomeGreeting(now.getHours())+'</h1><div class="hm-date">'+bimHomeEsc(when)+'</div></div>'+
    '<button type="button" class="hm-go" data-home="space">'+(a?'Open the drawing space':'New project in the drawing space')+' →</button></header>';
  h+='<div class="hm-cols"><div class="hm-left">';
  h+=bimHomeSec('quick','Quick actions',fold,'<div class="hm-quick">'+
    '<button type="button" class="hm-qa" data-st="new"><b>+</b>New project</button>'+
    '<button type="button" class="hm-qa" data-st="open"><b>▤</b>Open project</button>'+
    '<button type="button" class="hm-qa" data-home="file"><b>⤓</b>Open file</button></div>');
  h+=bimHomeSec('ws','Start in a workspace',fold,'<div class="hm-ws">'+(c.ws||[]).map(function(w){
    return '<button type="button" class="hm-wscard'+(w.cur?' hm-cur':'')+'" data-home="ws" data-k="'+bimHomeEsc(w.id)+'">'+
      '<span class="hm-wsn">'+w.n+'</span><span class="hm-wst">'+bimHomeEsc(w.name)+'</span>'+
      '<span class="hm-wsd">'+bimHomeEsc(w.text)+'</span>'+
      '<span class="hm-chips" aria-label="Works with">'+w.chips.map(function(x){return '<span class="hm-chip">'+bimHomeEsc(x)+'</span>';}).join('')+'</span></button>';
  }).join('')+'</div>');
  /* __acad3dV350a: the workflow tools (H7), each card with what the project holds of it (W9) */
  if(a&&c.flow&&c.flow.length)h+=bimHomeSec('flow','Workflow tools',fold,'<div class="hm-flow">'+c.flow.map(function(f){
    return '<button type="button" class="hm-flowcard" data-home="wf" data-k="'+bimHomeEsc(f.k)+'"><span class="hm-wst">'+bimHomeEsc(f.name)+'</span>'+
      '<span class="hm-wsd">'+bimHomeEsc(f.val)+'</span><span class="hm-flowgo">'+bimHomeEsc(BIM_HOME_FLOW[f.k]||'Open')+'</span></button>';
  }).join('')+'</div>');
  h+=bimHomeSec('help','Help',fold,'<div class="hm-help">'+
    '<button type="button" data-home="find">Find a tool (Ctrl+K)</button>'+
    '<button type="button" data-home="guide">Open the user guide</button>'+
    '<a href="'+BIM_HOME_REPORT+'" target="_blank" rel="noopener">Report a problem</a></div>');
  h+=bimHomeSec('recent','Recent projects',fold,'<div class="st-grid">'+(c.cards||'<div class="st-empty">No projects yet. Start a new project or open a file.</div>')+'</div>');
  h+='</div><aside class="hm-proj" aria-label="This project"><h2 class="hm-h2">This project</h2>';
  if(a){
    h+='<div class="hm-pname">'+bimHomeEsc(a.name)+'</div>'+
      '<dl><dt>Objects</dt><dd>'+(a.objs|0)+'</dd>'+
      '<dt>Saved</dt><dd>'+bimHomeEsc(a.file&&a.file.text?a.file.text:'in this browser')+'</dd>'+
      '<dt>Work in other apps</dt><dd>'+((c.apps&&c.apps.length)?bimHomeEsc(c.apps.join(', ')):'none yet')+'</dd></dl>'+
      '<button type="button" data-home="space">Open the drawing space</button>';
  }else h+='<p class="hm-none">No project is open. Start a new one or open a project file.</p>';
  h+='</aside></div></main></div>';
  return h;
}

/* ---- live ---- */
function bimHomeFold(){var s=null;try{s=localStorage.getItem(BIM_HOME_FOLD_KEY);}catch(e){}return bimHomeFoldParse(s);}
function bimHomeFoldSet(k){
  var f=bimHomeFold();
  if(BIM_HOME_SECS.indexOf(k)<0)return f;
  if(f[k])delete f[k];else f[k]=true;
  try{localStorage.setItem(BIM_HOME_FOLD_KEY,JSON.stringify(f));}catch(e){console.warn('[BIM] The Home page could not keep a folded section',e);}
  return f;
}
/* the page for shell.js, from what the engine knows */
function bimHomePage(cards,active){
  return bimHomeHtml({now:new Date(),fold:bimHomeFold(),cards:cards,active:active,apps:active?bimHomeAppsWith(A3D.crafts):[],
    ws:bimHomeWsCards(BIM_WORKSPACES,bimWsCur()),flow:active?bimWfChips(A3D.workflow,Date.now()):null});
}
/* what a press does; s: shell.js's {create, open, hide, active, rebuild}. Returns true when handled. */
function bimHomeAct(el,s){
  var a=el.getAttribute('data-home'),k=el.getAttribute('data-k'),pg=document.getElementById('acad-start');
  function space(){if(s.active())s.hide();else s.create();}
  if(a==='fold'){bimHomeFoldSet(k);s.rebuild();return true;}
  if(a==='top'){if(pg)pg.scrollTop=0;return true;}
  if(a==='go'){var sec=pg&&pg.querySelector('[data-hmsec="'+k+'"]');if(sec&&sec.scrollIntoView)sec.scrollIntoView({block:'start'});return true;}
  if(a==='find'){if(window.openPalette)window.openPalette();else a3dToast('The tool search is still loading; try again in a moment');return true;}
  if(a==='guide'){bimDocsOpen('index.html');return true;}
  if(a==='space'){space();return true;}
  if(a==='wf'){space();setTimeout(function(){bimWfOpen(k);},60);return true;}   /* __acad3dV350a */
  if(a==='file'){
    space();
    var fi=document.getElementById('a3d-filein');
    if(fi)fi.click();else a3dToast('The workspace is still loading; try Open file again in a moment');
    return true;
  }
  if(a==='ws'){
    var open=bimRibWorkspace(k);
    space();
    if(open===false)a3dToast('That workspace could not be chosen');
    return true;
  }
  return false;
}
export { bimHomeAct, bimHomePage };
