import { a3dToast } from '../core/app-util.js';
import { bimLandXmlDoc, bimLandXmlImport } from '../terrain/breaklines.js';
import { bimFileStem } from '../io/project-file.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { bimShellSetTab } from '../ui/tool-palette.js';
import { hubEmit } from '../hub/hub.js';

/* civilcraft-app.js -- V337: CIVIL, the whole of CivilCraft (getcadcraft/civilcraft, Apache-2.0) inside the app, the way
   the BIM mode holds BimCraft (bim/bimcraft-app.js). The owner, 2026-12-05 ("all as recommended", docs/research/
   research-v336-gaps.md decision 2): CivilCraft is the block for civil design (alignments, profiles, corridors, grading,
   pipe and utility networks, survey adjustment, GIS, coordinate systems, parking, ponds, earthwork) in a domain of its
   own, "civil"; the app's own site analysis stays the app's. Its browser edition 0.12.1 is committed, English only and
   under the app's name (runtime/civilcraft-app/0.12.1, tools/civilcraft/copy_edition.py), and opened here in a frame on
   the app's own origin.
   - Send the site's ground: the project's terrain surfaces as LandXML (terrain/breaklines.js bimLandXmlDoc), opened in
     CivilCraft by its own openText (it accepts no handoff: its manifest takes "live" only).
   - Bring back: CivilCraft's project as its own Export > LandXML writes it (civil-agent.js landXmlOf: the existing
     ground and the graded surface), read by the app's LandXML import (one step of Undo).
   - A mode of the left rail, beside BIM: its tab shows CivilCraft, any other tab hides it and keeps its session.
   Over http(s) only, as BIM: ES modules and import maps. research: docs/research/research-civilcraft.md,
   experiments/v337-civilcraft. */
var CIVIL_CRAFT_APP={version:'0.12.1',dir:'civilcraft-app/0.12.1/',page:'index.html',hw:'cc-hw-share',space:'cc-space',
  pages:'https://bradleypham1906.github.io/BIM-Personal/runtime/civilcraft-app/0.12.1/index.html'};
var A3D_CCA={open:false,el:null,frame:null,ready:false,st:'idle',sent:'',prev:'browser',ro:null};

/* ---- pure helpers (tests/unit/civilcraft-app.test.mjs) ---- */
/* the edition's address from the runtime's base; null from a page CivilCraft cannot run in (file://) */
function civilCraftAppUrl(protocol,base){
  var p=String(protocol||'');
  if(p!=='http:'&&p!=='https:')return null;
  return String(base)+CIVIL_CRAFT_APP.dir+CIVIL_CRAFT_APP.page;
}
/* the address of CivilCraft's own module that writes its LandXML (the edition's core is assets/apps/civilcraft/<v>/) */
function civilCraftAppAgentUrl(pageUrl){
  var u=String(pageUrl||'').split('?')[0].replace(/[^\/]*$/,'');
  return u+'assets/apps/civilcraft/'+CIVIL_CRAFT_APP.version+'/civil-agent.js';
}
/* a file name for what is sent: the project's name, .xml */
function civilCraftAppName(stem){
  var s=String(stem||'').replace(/[\\\/:*?"<>|]+/g,' ').replace(/^\s+|\s+$/g,'');
  return (s||'site')+'.xml';
}

/* ---- the frame ---- */
function civilCraftAppWin(){
  var D=A3D_CCA,w=null;
  try{w=D.frame&&D.frame.contentWindow;}catch(e){w=null;}
  return w;
}
function civilCraftAppDoc(){
  var D=A3D_CCA,d=null;
  try{d=D.frame&&D.frame.contentDocument;}catch(e){d=null;}
  return d;
}
function civilCraftAppStatus(s){
  var D=A3D_CCA,n=D.el&&D.el.querySelector('.a3d-cca-status'),h=document.getElementById('a3d-sthint');
  if(n)n.textContent=s;
  if(h&&D.open)h.textContent=String(s||'').slice(0,160);
}
/* the mode follows the app's theme, by CivilCraft's own setting (cc-space) and its page's attribute (data-space) */
function civilCraftAppTheme(){
  var sp=document.body.classList.contains('light-theme')?'paper':'model',doc=civilCraftAppDoc();
  try{window.localStorage.setItem(CIVIL_CRAFT_APP.space,sp);}catch(eS){}
  if(doc&&doc.documentElement)doc.documentElement.setAttribute('data-space',sp);
}
function civilCraftAppLoad(){
  var D=A3D_CCA,url=civilCraftAppUrl(window.location&&window.location.protocol,bimLbBase());
  D.ready=false;D.st='loading';
  /* the anonymous hardware report (to getcadcraft.com) starts off, by CivilCraft's own setting, as in the BIM mode */
  try{if(!window.localStorage.getItem(CIVIL_CRAFT_APP.hw))window.localStorage.setItem(CIVIL_CRAFT_APP.hw,'off');}catch(eS){}
  civilCraftAppTheme();
  D.frame.onload=function(){
    var t0=Date.now(),wait=function(){
      var w=civilCraftAppWin();
      if(w&&w.civilcraft&&w.civilcraft.project){D.ready=true;D.st='ready';civilCraftAppTheme();
        civilCraftAppStatus('Civil is open. Send the site\'s ground to it, or start here; Bring back puts its surfaces in our model.');return;}
      if(Date.now()-t0<60000)setTimeout(wait,200);else{D.st='failed';civilCraftAppStatus('Civil did not start');}
    };
    wait();
  };
  D.frame.src=url;
}
/* CivilCraft's own control, by its selector (its Help, Settings, or a tool such as [data-cmd="alignment"]) */
function civilCraftAppPress(sel){
  var doc=civilCraftAppDoc(),b=doc&&doc.querySelector(sel);
  if(b){b.click();return true;}
  return false;
}
/* the site's ground to CivilCraft: every terrain surface of the project, as LandXML, opened by its openText */
function civilCraftAppSend(){
  var D=A3D_CCA,w=civilCraftAppWin(),d,name;
  if(!D.ready||!w||!w.civilcraft){civilCraftAppStatus('Civil is not open yet.');return Promise.resolve(0);}
  d=bimLandXmlDoc(null);
  if(d.error){civilCraftAppStatus(d.error+': draw or import a terrain first');a3dToast(d.error);return Promise.resolve(0);}
  name=civilCraftAppName(bimFileStem());
  civilCraftAppStatus('Sending the ground to Civil...');
  return Promise.resolve(w.civilcraft.openText(d.xml,name)).then(function(){
    D.sent=name;
    civilCraftAppStatus('In Civil: '+d.surfaces+' surface'+(d.surfaces===1?'':'s')+', '+d.points+' points, '+d.faces+' triangles from '+name);
    return d.points;
  },function(e){civilCraftAppStatus('Civil could not open the ground: '+String(e&&e.message||e));console.warn('[BIM] Civil mode: send',e);return 0;});
}
/* CivilCraft's surfaces into our model: its own LandXML writer (civil-agent.js), loaded in its page, read by our import */
function civilCraftAppBring(){
  var D=A3D_CCA,w=civilCraftAppWin(),imp;
  if(!D.ready||!w||!w.civilcraft||!w.civilcraft.project){civilCraftAppStatus('No project is open in Civil.');return Promise.resolve(null);}
  try{imp=new w.Function('u','return import(u)');}catch(eF){imp=null;}
  if(!imp){civilCraftAppStatus('Civil\'s LandXML writer could not be reached');return Promise.resolve(null);}
  civilCraftAppStatus('Bringing Civil\'s surfaces into our model...');
  return imp(civilCraftAppAgentUrl(String(w.location.href))).then(function(m){
    var text=m.landXmlOf(w.civilcraft.project,{date:new Date()}),r;
    if(!/<Surface[\s>]/.test(String(text||''))){civilCraftAppStatus('Civil has no surface yet: open or build one there first');return null;}
    r=bimLandXmlImport(String(text),'Civil.xml');
    if(!r||r.error){civilCraftAppStatus('It could not be brought in'+(r&&r.error?': '+r.error:''));return null;}
    var k=(r.surfaces&&r.surfaces.length)||0;   /* bimLandXmlImport: {ids, surfaces: [{name, points, faces}], units} */
    civilCraftAppStatus('In our model: '+k+' surface'+(k===1?'':'s')+' from Civil');
    return r;
  }).then(null,function(e){civilCraftAppStatus('It could not be brought in: '+String(e&&e.message||e));console.warn('[BIM] Civil mode: bring',e);return null;});
}
/* the mode's one slim bar: its name, its two moves between the models, Help, Settings, its status, Back (CivilCraft's own
   bar is hidden, as BimCraft's: tools/bimcraft/brand.css) */
function civilCraftAppHtml(web){
  if(!web)return '<div class="a3d-rvw-bar a3d-cca-bar" role="toolbar" aria-label="Civil"><strong class="a3d-cca-name">Civil</strong>'+
    '<span class="a3d-rvw-status a3d-cca-status" aria-live="polite">Civil runs in the web version of this app (GitHub Pages, or any web server), not in a file opened from this computer: '+
    'its code is ES modules, which a browser does not load from a file. <a href="'+CIVIL_CRAFT_APP.pages+'" target="_blank" rel="noopener">Open Civil in the web version</a>.</span>'+
    '<button type="button" data-cca="close">Back</button></div>';
  return '<div class="a3d-rvw-bar a3d-cca-bar" role="toolbar" aria-label="Civil"><strong class="a3d-cca-name">Civil</strong>'+
    '<button type="button" data-cca="send" title="Open the site\'s terrain surfaces in Civil, as LandXML">Send ground</button>'+
    '<button type="button" data-cca="bring" title="Bring Civil\'s existing ground and graded surface into our model">Bring back</button>'+
    '<span class="a3d-rvw-status a3d-cca-status" aria-live="polite">Loading Civil...</span>'+
    '<button type="button" data-cca="help">Help</button><button type="button" data-cca="settings">Settings</button>'+
    '<button type="button" data-cca="close">Back</button></div><iframe class="a3d-cca-frame" title="Civil"></iframe>';
}
function civilCraftAppAct(a){
  if(a==='close')bimShellSetTab(A3D_CCA.prev||'browser');
  else if(a==='send')return civilCraftAppSend();
  else if(a==='bring')return civilCraftAppBring();
  else if(a==='help')return civilCraftAppPress('[data-help-open]');
  else if(a==='settings')return civilCraftAppPress('[data-settings-open]');
  return null;
}
/* the Civil view over the app's viewport (the drawing area between the app's panels, ribbon and status bar) */
function civilCraftAppFit(){
  var D=A3D_CCA,c=document.getElementById('a3d-canvas'),v=c&&c.parentElement,r;
  if(!D.el||!D.open||!v)return false;
  r=v.getBoundingClientRect();
  if(!(r.width>0&&r.height>0))return false;
  D.el.style.left=Math.round(r.left)+'px';D.el.style.top=Math.round(r.top)+'px';D.el.style.width=Math.round(r.width)+'px';D.el.style.height=Math.round(r.height)+'px';
  D.el.style.right='auto';D.el.style.bottom='auto';
  if(!D.ro&&window.ResizeObserver){D.ro=new ResizeObserver(function(){if(A3D_CCA.open)civilCraftAppFit();});D.ro.observe(v);}
  return true;
}
function civilCraftAppOpen(){
  var D=A3D_CCA,web=!!civilCraftAppUrl(window.location&&window.location.protocol,'x');
  document.body.classList.add('a3d-ccamode');
  D.open=true;
  hubEmit('mode.changed',{mode:'civil'});
  if(D.el){D.el.style.display='';civilCraftAppTheme();civilCraftAppFit();return Promise.resolve(true);}
  var el=document.createElement('div');
  el.className='a3d-review a3d-cca';el.setAttribute('role','dialog');el.setAttribute('aria-label','Civil');
  el.innerHTML=civilCraftAppHtml(web);
  document.body.appendChild(el);
  D.el=el;
  el.addEventListener('click',function(ev){
    var b=ev.target&&ev.target.closest&&ev.target.closest('[data-cca]'),a=b&&b.getAttribute('data-cca');
    if(a)civilCraftAppAct(a);
  });
  if(!web)return Promise.resolve(false);
  D.frame=el.querySelector('iframe');
  civilCraftAppFit();
  window.addEventListener('resize',civilCraftAppFit);
  civilCraftAppLoad();
  return Promise.resolve(true);
}
function civilCraftAppClose(){
  var D=A3D_CCA;
  if(!D.el)return;
  if(D.frame){D.el.style.display='none';}else{if(D.el.parentNode)D.el.parentNode.removeChild(D.el);D.el=null;}
  D.open=false;
  document.body.classList.remove('a3d-ccamode');
  hubEmit('mode.changed',{mode:'design'});
}
/* the rail's tab: CivilCraft shows with its tab and hides with any other (tool-palette.js bimShellSetTab) */
function civilCraftAppTab(t,was){
  var D=A3D_CCA;
  if(t==='civilcraft'){if(was&&was!=='civilcraft')D.prev=was;if(!D.open)civilCraftAppOpen();}
  else if(D.open)civilCraftAppClose();
}
function civilCraftAppCommand(){bimShellSetTab(A3D_CCA.open?(A3D_CCA.prev||'browser'):'civilcraft');}

export {
  A3D_CCA, civilCraftAppAct, civilCraftAppBring, civilCraftAppCommand, civilCraftAppPress, civilCraftAppSend,
  civilCraftAppTab
};
