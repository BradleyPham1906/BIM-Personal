import { A3D, A3D_DOCS } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimTriggerDownload } from '../annotation/annotation-pick.js';
import { bimFileStem } from '../io/project-file.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { bimBffFit, bimBffWatch } from './bim-frame-fit.js';
import { bimMirStart, bimMirStop } from './bim-mirror.js';
import { bimBldBytes, bimBldCommit, bimBldValid } from './bim-model.js';
import { bimMapOrigin } from '../map/map-tiles.js';
import { bimShellSetTab } from '../ui/tool-palette.js';
import { bimRibMode } from '../ui/ribbon.js';
import { bimNavPlace } from '../ui/revit-dock.js';
import { bimRpDraw, bimRpPane } from '../ui/right-tabs-run.js';
import { hubEmit } from '../hub/hub.js';
import { bimDesignMirror } from '../commands/design-tools.js';

/* bimcraft-app.js -- V309: BIMCRAFT, the whole of BimCraft (getcadcraft/bimcraft, Apache-2.0) inside the app. The owner,
   2026-11-28: "i want everything ... i want all those files". Its browser edition 0.11.0 is committed unchanged but for
   the other languages (runtime/bimcraft-app/0.17.0, tools/bimcraft/copy_edition.py) and opened here in a frame on the
   app's own origin: every one of its tools, panels and add-ons, as BimCraft ships them.
   - Send our model: the project's building as IFC (V334: the building only) handed to BimCraft by its own protocol (handoff.js: IndexedDB
     "cadcraft-handoff", store "files", {file, name, from, at, meta} under a UUID; the page opened at ?handoff=<id>).
   - Bring into our model: BimCraft's own Save as IFC, caught as it downloads, brought in by the app's IFC import; a
     second bring replaces the first (the elements keep their file's name, bim.file).
   - A mode of the left rail, beside Analyze (the owner, 2026-11-28: "it should just be switching mode"): its tab shows
     BimCraft beside the rail, any other tab hides it and keeps its session; Back returns to the tab it came from.
   Over http(s) only: BimCraft is ES modules and import maps, which a file:// page cannot load (the owner, 2026-11-28,
   "Yes, web only"). research: docs/research/research-bimcraft-gap.md, experiments/bimcraft/e06. */
var BIM_CRAFT_APP={version:'0.17.0',dir:'bimcraft-app/0.17.0/',page:'index.html',db:'cadcraft-handoff',store:'files',from:'Design',hw:'cc-hw-share',space:'cc-space',ws:'cc-workspace',
  pages:'https://bradleypham1906.github.io/BIM-Personal/runtime/bimcraft-app/0.17.0/index.html'};
var A3D_BCA={open:false,el:null,frame:null,ready:false,st:'idle',sent:'',catching:null,prev:'browser',rev:null,auto:true,mirL:null,mirR:null,mirP:null,pal:null,ro:null,applying:null};

/* ---- pure helpers (tests/unit/bimcraft-app.test.mjs) ---- */
/* the edition's address from the runtime's base; null from a page BimCraft cannot run in (file://) */
function bimCraftAppUrl(protocol,base,id){
  var p=String(protocol||'');
  if(p!=='http:'&&p!=='https:')return null;
  return String(base)+BIM_CRAFT_APP.dir+BIM_CRAFT_APP.page+(id?'?handoff='+id:'');
}
/* a version-4 UUID from 16 random bytes, as handoff.js makes one (its ID_RE accepts it) */
function bimCraftAppId(bytes){
  var b=[],i,h='';
  for(i=0;i<16;i++)b.push(bytes[i]&255);
  b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;
  for(i=0;i<16;i++)h+=('0'+b[i].toString(16)).slice(-2);
  return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
}
/* the record handoff.js's takeHandoff reads */
function bimCraftAppRecord(file,name,now){
  return {file:file,name:String(name),from:BIM_CRAFT_APP.from,at:now,meta:{}};
}
/* is this download BimCraft's IFC: a name ending .ifc */
/* __acad3dV329 (duplication-audit.md bug 6): the project's site place written into the IFC that BIM opens, so BimCraft's
   map, georeference, sun and daylight work where the project is (its ifc-geo.js reads IfcSite RefLatitude, RefLongitude).
   An IfcCompoundPlaneAngleMeasure: degrees, minutes, seconds, millionths of a second, every part with the angle's sign. */
function bimCraftAppDms(deg){
  var g=Number(deg),s=g<0?-1:1,us=Math.round(Math.abs(g)*3600e6),p=[Math.floor(us/3600e6),Math.floor(us/60e6)%60,Math.floor(us/1e6)%60,us%1e6];
  return '('+p.map(function(x){return x===0?'0':String(s*x);}).join(',')+')';
}
/* the text with its first IfcSite's RefLatitude and RefLongitude (its 10th and 11th attributes in IFC2X3, IFC4 and
   IFC4X3) set to lat and lon; unchanged when it has no IfcSite or the place is not a number */
function bimCraftAppSiteGeo(text,lat,lon){
  var t=String(text||''),m=/^#\d+\s*=\s*IFCSITE\s*\(/im.exec(t),i,c,depth=0,q=false,cut=[],a;
  if(!m||!isFinite(lat)||!isFinite(lon)||lat===null||lon===null)return t;
  a=m.index+m[0].length;
  for(i=a;i<t.length;i++){
    c=t.charAt(i);
    if(q){if(c==="'"){if(t.charAt(i+1)==="'")i++;else q=false;}continue;}
    if(c==="'")q=true;
    else if(c==='(')depth++;
    else if(c===')'){if(depth===0)break;depth--;}
    else if(c===','&&depth===0)cut.push(i);
  }
  if(i>=t.length||cut.length<10)return t;
  var args=[],from=a;
  cut.concat([i]).forEach(function(k){args.push(t.slice(from,k));from=k+1;});
  args[9]=bimCraftAppDms(lat);args[10]=bimCraftAppDms(lon);
  return t.slice(0,a)+args.join(',')+t.slice(i);
}
function bimCraftAppIsIfc(name){return /\.ifc$/i.test(String(name||''));}

/* ---- the handoff, in the app's own words (handoff.js's protocol) ---- */
function bimCraftAppPut(id,file){
  return new Promise(function(res,rej){
    var rq;
    try{rq=window.indexedDB.open(BIM_CRAFT_APP.db,1);}catch(e){rej(e);return;}
    rq.onupgradeneeded=function(){rq.result.createObjectStore(BIM_CRAFT_APP.store);};
    rq.onerror=function(){rej(new Error('this browser did not allow local storage'));};
    rq.onsuccess=function(){
      var db=rq.result,t=db.transaction(BIM_CRAFT_APP.store,'readwrite');
      t.objectStore(BIM_CRAFT_APP.store).put(bimCraftAppRecord(file,file.name,Date.now()),id);
      t.oncomplete=function(){db.close();res(id);};
      t.onerror=t.onabort=function(){db.close();rej(new Error('local storage failed'));};
    };
  });
}

/* ---- the frame ---- */
function bimCraftAppStatus(s){
  var D=A3D_BCA,n=D.el&&D.el.querySelector('.a3d-rvw-status'),h=document.getElementById('a3d-sthint');
  if(n)n.textContent=s;
  if(h&&D.open)h.textContent=String(s||'').slice(0,160);   /* __acad3dV318: in the app's status bar, the one there is */
}
function bimCraftAppLoad(id,blank){
  var D=A3D_BCA,url=bimCraftAppUrl(window.location&&window.location.protocol,bimLbBase(),id),loads=0;
  D.ready=false;D.st='loading';D.blank=!!blank;D.shut=!id;D.doc=A3D_DOCS.active;   /* __acad3dV373: an empty building open there, no project's; and whether its file was closed there */
  /* BimCraft's anonymous hardware report (compute/report.js: the GPU, cores, memory and screen, posted to getcadcraft.com
     once a month) is on by default in a browser; the app sends nothing to other sites unasked, so it starts off here, by
     BimCraft's own setting (Settings, Global, Hardware specs), which the person can still turn on */
  try{if(!window.localStorage.getItem(BIM_CRAFT_APP.hw))window.localStorage.setItem(BIM_CRAFT_APP.hw,'off');}catch(eS){}
  /* __acad3dV317: the owner, 2026-11-29: the interface "just like how revit has". BimCraft's AutoRev workspace is that
     (the quick access row, Revit's ribbon tabs and panels, the options bar, Properties and the Project Browser docked left,
     the view control and status bars, panes that drag and dock): the BIM mode starts in it; one chosen in its Settings stays */
  try{if(!window.localStorage.getItem(BIM_CRAFT_APP.ws))window.localStorage.setItem(BIM_CRAFT_APP.ws,'autorev');}catch(eW){}
  bimCraftAppTheme();
  D.frame.onload=function(){if(++loads>1){D.blank=false;D.shut=true;}D.ready=true;D.st='ready';hubEmit('bim.ready',{});bimBffWatch();bimDesignMirror(D.frame,0);bimCraftAppWatch();bimCraftAppTheme();
    /* __acad3dV318: inside the app, BimCraft's own title row, ribbon, view controls and status bar give way to the app's
       (brand.css html.a3d-embedded); the app's ribbon and view control bar show and press its own */
    try{D.frame.contentDocument.documentElement.classList.add('a3d-embedded');}catch(eE){}
    setTimeout(function(){if(D.open){bimRibMode('bim');bimCraftAppPanels();}},400);
    bimCraftAppStatus(blank?'An empty building: draw it here. It joins our model when you leave or press Apply.':id?D.sent+' is open in BIM. Edit it here, then Apply to our model.':'Load our model, or start a new building here.');};
  D.frame.src=url;
}
/* V310: the mode follows the app's theme (storage-theme.js: body.light-theme), by BimCraft's own setting (cc-space) and
   its page's attribute (tokens.css: html[data-space]); brand.css maps both to the app's colours */
function bimCraftAppTheme(){
  var D=A3D_BCA,sp=document.body.classList.contains('light-theme')?'paper':'model',doc;
  try{window.localStorage.setItem(BIM_CRAFT_APP.space,sp);}catch(eS){}
  try{doc=D.frame&&D.frame.contentDocument;}catch(e){doc=null;}
  if(doc&&doc.documentElement)doc.documentElement.setAttribute('data-space',sp);
}
/* BimCraft's own Help and Settings, from the mode's bar (its own bar is hidden: brand.css) */
function bimCraftAppPress(sel){
  var D=A3D_BCA,doc,b;
  try{doc=D.frame&&D.frame.contentDocument;}catch(e){doc=null;}
  b=doc&&doc.querySelector(sel);
  if(b){b.click();return true;}
  return false;
}
/* __acad3dV334: IFCOUT -- the project's building as BimCraft wrote it, with the site's place as BimCraft is sent it
   (V329). IfcOpenShell, which wrote the app's own model as IFC, is retired (plan-building-handover.md). */
function bimCraftAppIfcText(){
  var b=A3D.bimModel;
  return bimBldValid(b)?bimCraftAppGeo(b.ifc):null;
}
function bimCraftAppGeo(ifc){var org=bimMapOrigin();return org?bimCraftAppSiteGeo(ifc,org.lat,org.lon):ifc;}
function bimIfcExport(){
  var text=bimCraftAppIfcText(),name;
  if(text==null){a3dToast('No building to save yet: draw it in the BIM mode, then IFCOUT saves it as IFC');bimShellSetTab('bimcraft');return {error:'no building'};}
  name=bimFileStem()+'.ifc';
  bimTriggerDownload(text,name,'application/x-step');
  a3dToast('Saved '+name+': the building, '+Math.max(1,Math.round(text.length/1024))+' KB');
  return {text:text,name:name};
}
/* BimCraft's Save as IFC downloads through a link it adds to its page (host.js download): caught here when Bring asked */
function bimCraftAppWatch(){
  var D=A3D_BCA,doc;
  try{doc=D.frame.contentDocument;}catch(e){doc=null;}
  if(!doc||doc.__a3dBca)return;
  doc.__a3dBca=true;
  doc.addEventListener('click',function(ev){
    var a=ev.target,name;
    if(!D.catching||!a||String(a.tagName).toUpperCase()!=='A'||!a.hasAttribute('download'))return;
    name=a.getAttribute('download');
    if(!bimCraftAppIsIfc(name))return;
    ev.preventDefault();
    var done=D.catching;D.catching=null;
    D.frame.contentWindow.fetch(a.href).then(function(r){return r.arrayBuffer();}).then(function(buf){done.res({bytes:new Uint8Array(buf),name:name});},done.rej);
  },true);
}
/* blank: {text, name}, an empty building for a project that has none (bim-press.js) */
function bimCraftAppSend(blank){
  var D=A3D_BCA,was=D.ready;
  /* __acad3dV311: the project's building (bim/bim-model.js), as it is, with the site's place (V329). __acad3dV334: with no
     building, the BIM mode opens empty to draw one (the app's own model is no longer written as IFC: IfcOpenShell retired) */
  var text=blank?bimCraftAppGeo(blank.text):bimCraftAppIfcText();
  if(text==null){D.rev=null;D.ifc=null;bimCraftAppStatus('No building yet: draw it here, then Apply brings it into our model');bimCraftAppLoad('');return Promise.resolve(0);}
  D.ready=false;   /* __acad3dV373: what is open there now is on its way out */
  var R={text:text,written:blank?'an empty building':'the building',name:blank?blank.name:A3D.bimModel.name};
  return Promise.resolve(R).then(function(R){
    var name=(R.name||bimFileStem()||'model')+'.ifc',file=new File([text],name,{type:'application/x-step'}),b=new Uint8Array(16),id;
    window.crypto.getRandomValues(b);id=bimCraftAppId(b);
    D.sent=name;
    D.rev=blank?null:A3D.bimModel.rev;D.ifc=blank?null:A3D.bimModel.ifc;   /* __acad3dV315: the revision of the building now open in BIM; __acad3dV368: and its text: two buildings can have one number */
    return bimCraftAppPut(id,file).then(function(){bimCraftAppStatus('Opening our model in BIM ('+R.written+(typeof R.written==='number'?' elements':'')+')...');bimCraftAppLoad(id,!!blank);return R.written;});
  }).then(null,function(e){D.ready=was;var s=String(e&&e.message||e);bimCraftAppStatus('Our model could not be loaded: '+s);console.warn('[BIM] BIM mode: load',e);return 0;});
}
function bimCraftAppBring(){
  var D=A3D_BCA,doc,btn;
  try{doc=D.frame.contentDocument;}catch(e){doc=null;}
  btn=doc&&doc.querySelector('[data-save]');
  if(!D.ready||!btn){bimCraftAppStatus('No model is open in BIM.');return Promise.resolve(null);}
  if(btn.disabled){bimCraftAppStatus('No changes in BIM since the last load or apply.');return Promise.resolve(null);}
  bimCraftAppWatch();
  var got=new Promise(function(res,rej){D.catching={res:res,rej:rej};setTimeout(function(){if(D.catching){D.catching=null;rej(new Error('the BIM model was not saved'));}},60000);});
  btn.click();
  var run=got.then(function(F){
    /* __acad3dV311: the BIM model becomes the project's building (bim/bim-model.js), one step of the app's Undo */
    var stem=String(F.name).replace(/\.ifc$/i,'').replace(/ \(edited\)$/,'');
    bimCraftAppStatus('Applying '+F.name+' to our model...');
    return bimBldCommit(new TextDecoder('utf-8').decode(F.bytes),stem).then(function(n){
      D.rev=A3D.bimModel?A3D.bimModel.rev:null;D.ifc=A3D.bimModel?A3D.bimModel.ifc:null;   /* __acad3dV315: what BIM shows is the building now */
      a3dToast('The building in our model: '+n+' elements');bimCraftAppStatus('In our model: '+n+' elements from '+F.name);return n;});
  }).then(null,function(e){var s=String(e&&e.message||e);bimCraftAppStatus('It could not be applied: '+s);console.warn('[BIM] BIM mode: apply',e);return null;});
  D.applying=run;   /* __acad3dV351: Takeoff waits for it (bimCraftAppPending) */
  run.then(function(){if(A3D_BCA.applying===run)A3D_BCA.applying=null;});
  return run;
}
/* __acad3dV351: BIM's changes on their way to the building (bimCraftAppBring), or null: Takeoff sends once they are in */
function bimCraftAppPending(){return A3D_BCA.applying||null;}
/* V310: one slim bar, the app's own (the owner: "make it our own ... unify"): the mode's name, its two moves between the
   models, its status, BimCraft's Help and Settings, Back */
function bimCraftAppHtml(web){
  /* __acad3dV318: no bar of its own: the app's ribbon carries Load, Apply, Help and Settings, the app's status bar the
     words; the status line stays for the record and the checks, out of sight */
  if(!web)return '<div class="a3d-rvw-bar a3d-bca-bar a3d-bca-file" role="toolbar" aria-label="BIM"><strong class="a3d-bca-name">BIM</strong>'+
    '<span class="a3d-rvw-status a3d-bca-status" aria-live="polite">BIM runs in the web version of this app (GitHub Pages, or any web server), not in a file opened from this computer: '+
    'its code is ES modules, which a browser does not load from a file. <a href="'+BIM_CRAFT_APP.pages+'" target="_blank" rel="noopener">Open BIM in the web version</a>.</span>'+
    '<button type="button" data-bca="close">Back</button></div>';
  return '<span class="a3d-rvw-status a3d-bca-status a3d-bca-quiet" aria-live="polite">Loading BIM...</span><iframe class="a3d-bca-frame" title="BIM"></iframe>';
}
/* the BIM mode's own buttons, from the app's ribbon (ribbon.js) */
function bimCraftAppAct(a){
  if(a==='close')bimShellSetTab(A3D_BCA.prev||'browser');
  else if(a==='send')return bimCraftAppSend();
  else if(a==='bring')return bimCraftAppBring();
  else if(a==='help')bimCraftAppPress('[data-help-open]');
  else if(a==='settings')bimCraftAppPress('[data-settings-open]');
  else if(a==='fullscreen')bimCraftAppPress('[data-fs-cycle]');   /* __acad3dV323 */
  else if(a==='undo'||a==='redo'){var d0=null;try{d0=A3D_BCA.frame.contentDocument;}catch(eU){}var u=d0&&d0.querySelector('.ws-titlebar [data-ws-command="'+a+'"]');if(!u)return false;u.click();return true;}
  return null;
}
function bimCraftAppOpen(){
  var D=A3D_BCA,web=!!bimCraftAppUrl(window.location&&window.location.protocol,'x');
  document.body.classList.add('a3d-bcamode');
  hubEmit('mode.changed',{mode:'bim'});   /* __acad3dV328 */
  if(D.el){D.el.style.display='';D.open=true;bimCraftAppTheme();bimCraftAppSync();bimRibMode('bim');bimCraftAppFit();bimCraftAppPanels();return Promise.resolve(true);}
  var el=document.createElement('div');
  el.className='a3d-review a3d-bca';el.setAttribute('role','dialog');el.setAttribute('aria-label','BIM');
  el.innerHTML=bimCraftAppHtml(web);
  document.body.appendChild(el);
  D.el=el;D.open=true;
  el.addEventListener('click',function(ev){
    var b=ev.target&&ev.target.closest&&ev.target.closest('[data-bca]'),a=b&&b.getAttribute('data-bca');
    if(a)bimCraftAppAct(a);
  });
  if(!web)return Promise.resolve(false);
  D.frame=el.querySelector('iframe');
  bimRibMode('bim');   /* __acad3dV318 */
  bimCraftAppFit();
  window.addEventListener('resize',bimCraftAppFit);
  if(D.auto&&bimBldBytes())bimCraftAppSend();else if(!D.hold)bimCraftAppLoad('');   /* __acad3dV315: the project's building at once; __acad3dV373: held, an empty building is on its way */
  return Promise.resolve(true);
}
/* __acad3dV315 (B10 to B12 of docs/research/plan-bim-mode.md): the BIM mode keeps to the project's building by itself, so
   its every tool (clash, BCF issues, IDS checks, the frame and finite-element analysis, MEP, energy, daylight, quantities,
   the rest) works on the one building: shown again, the building is loaded when it changed since BIM last had it; left,
   what was changed in BIM is applied to it (one step of the app's Undo). Load and Apply stay, for doing it by hand. */
function bimCraftAppSync(){
  var D=A3D_BCA;
  if(D.auto&&D.frame&&!bimBldBytes()&&(D.rev!==null||D.doc!==A3D_DOCS.active)&&!bimCraftAppDirty()){bimCraftAppSend();return true;}   /* __acad3dV373: the building it has open was undone or taken out, or is another project's */
  if(!D.auto||!D.frame||!bimBldBytes()||(D.rev===A3D.bimModel.rev&&(!D.ifc||D.ifc===A3D.bimModel.ifc)))return false;
  if(bimCraftAppDirty()){bimCraftAppStatus('The building changed outside BIM while BIM has changes of its own: Apply or Load to choose');return false;}
  bimCraftAppSend();
  return true;
}
/* has BIM changes not yet in the building (its Save as IFC is on) */
function bimCraftAppDirty(){
  var D=A3D_BCA,doc,btn;
  try{doc=D.frame&&D.frame.contentDocument;}catch(e){doc=null;}
  btn=doc&&doc.querySelector('[data-save]');
  return !!(D.ready&&btn&&!btn.disabled);
}
function bimCraftAppClose(){
  var D=A3D_BCA;
  if(!D.el)return;
  if(D.frame&&D.auto&&bimCraftAppDirty())bimCraftAppBring();   /* __acad3dV315: left, BIM's changes go to the building */
  if(D.frame){D.el.style.display='none';}else{if(D.el.parentNode)D.el.parentNode.removeChild(D.el);D.el=null;}
  D.open=false;
  document.body.classList.remove('a3d-bcamode');
  hubEmit('mode.changed',{mode:'design'});   /* __acad3dV328 */
  bimCraftAppPanelsOff();   /* __acad3dV319: the app's own panels again */
  bimRibMode('design');   /* __acad3dV318: the app's own ribbon again */
  try{bimNavPlace();}catch(eN){}   /* __acad3dV322: the navigation bar where the app's view has it */
}
/* the rail's tab: BimCraft shows with its tab and hides with any other (tool-palette.js bimShellSetTab) */
function bimCraftAppTab(t,was){
  var D=A3D_BCA;
  if(t==='bimcraft'){if(was&&was!=='bimcraft')D.prev=was;if(!D.open)bimCraftAppOpen();}
  else if(D.open)bimCraftAppClose();
}
function bimCraftAppCommand(){bimShellSetTab(A3D_BCA.open?(A3D_BCA.prev||'browser'):'bimcraft');}
/* ---- __acad3dV319: the BIM view in the app's drawing area only; the app's left and right panels carry BimCraft's ---- */
/* the BIM view over the app's viewport (the drawing area between the app's panels, ribbon and status bar), following it */
function bimCraftAppFit(){
  var D=A3D_BCA,c=document.getElementById('a3d-canvas'),v=c&&c.parentElement,r;
  if(!D.el||!D.frame||!v)return false;
  r=v.getBoundingClientRect();
  if(!(r.width>0&&r.height>0))return false;
  D.el.style.left=Math.round(r.left)+'px';D.el.style.top=Math.round(r.top)+'px';D.el.style.width=Math.round(r.width)+'px';D.el.style.height=Math.round(r.height)+'px';
  D.el.style.right='auto';D.el.style.bottom='auto';
  bimBffFit();   /* __acad3dV412 */
  bimCraftAppPalPlace();try{bimNavPlace();}catch(eN){}
  if(!D.ro&&window.ResizeObserver){D.ro=new ResizeObserver(function(){if(A3D_BCA.open)bimCraftAppFit();});D.ro.observe(v);}
  return true;
}
/* __acad3dV322: Revit's frame (ui/revit-dock.js). On a computer, BimCraft's Properties fill the dock's Properties pane and
   its Project Browser the pane under it, each its own copy; its right panel (Color, Issues, Library, ...) is a palette
   over the drawing area, shut until one is chosen in View > User Interface, as Revit opens its browsers. A phone or
   tablet, with no dock, keeps both of BimCraft's left palettes in the left panel. */
function bimCraftAppPanels(){
  var D=A3D_BCA,d,P,B,L,R,lp=document.getElementById('a3d-leftpanel'),dock=bimRpPane(),left,props,right;
  if(!D.open||!D.ready)return false;
  try{d=D.frame.contentDocument;}catch(e){d=null;}
  if(!d)return false;
  P=dock&&d.querySelector('section.ws-properties');B=d.querySelector('section.ws-browser');
  L=(P&&B)?B:(d.querySelector('.ws-palettes')||d.querySelector('aside.bc-left'));R=d.querySelector('aside.bc-right');
  if(lp&&L){
    left=lp.querySelector('.a3d-bim-left');
    if(!left){left=document.createElement('div');left.className='a3d-tabbody a3d-bim-left a3d-mir';lp.appendChild(left);left.addEventListener('contextmenu',bimCraftAppCtx);}
    if(!D.mirL||D.mirL.src!==L){bimMirStop(D.mirL);D.mirL=bimMirStart(L,left,D.frame.contentWindow);}
  }
  if(P){
    props=document.getElementById('a3d-bimprops');
    if(!props){props=document.createElement('div');props.id='a3d-bimprops';props.className='a3d-mir';dock.appendChild(props);}
    if(!D.mirP||D.mirP.src!==P){bimMirStop(D.mirP);D.mirP=bimMirStart(P,props,D.frame.contentWindow);}
  }else{bimMirStop(D.mirP);D.mirP=null;props=document.getElementById('a3d-bimprops');if(props)props.innerHTML='';}   /* __acad3dV412: no old copy is left; ours show */
  if(R){
    right=document.getElementById('a3d-bimright');
    if(!right){
      right=document.createElement('div');right.id='a3d-bimright';right.hidden=true;right.setAttribute('role','dialog');
      right.innerHTML='<div class="a3d-bimpal-hd"><span class="a3d-bimpal-ttl">Palette</span><button type="button" data-bimpal="close" title="Close" aria-label="Close">\u00d7</button></div><div class="a3d-bimpal-body a3d-mir"></div>';
      document.body.appendChild(right);
      right.querySelector('[data-bimpal="close"]').addEventListener('click',function(){bimCraftAppPalette(null);});
    }
    if(!D.mirR||D.mirR.src!==R){bimMirStop(D.mirR);D.mirR=bimMirStart(R,right.querySelector('.a3d-bimpal-body'),D.frame.contentWindow);}
  }
  document.body.classList.add('a3d-bimpanels');bimRpDraw();
  setTimeout(bimCraftAppFit,0);
  return true;
}
/* a palette of BimCraft's right panel, by its tab (null shuts it), over the drawing area's right */
function bimCraftAppPalette(id,keep){   /* keep: a tool opened it, so it stays when it is shown already (V373) */
  var D=A3D_BCA,right=document.getElementById('a3d-bimright'),d=null,t;
  if(!right)return false;
  if(keep&&id&&D.pal===id&&!right.hidden)return true;
  if(!id||(D.pal===id&&!right.hidden)){right.hidden=true;D.pal=null;return false;}
  try{d=D.frame.contentDocument;}catch(e){d=null;}
  t=d&&d.querySelector('aside.bc-right .bc-rtab[data-rtab="'+id+'"]');
  if(!t)return false;
  t.click();D.pal=id;
  right.querySelector('.a3d-bimpal-ttl').textContent=t.textContent.trim();
  right.hidden=false;bimCraftAppPalPlace();
  return true;
}
function bimCraftAppPalPlace(){
  var right=document.getElementById('a3d-bimright'),c=document.getElementById('a3d-canvas'),v=c&&c.parentElement,r;
  if(!right||right.hidden||!v)return;
  r=v.getBoundingClientRect();
  right.style.top=Math.round(r.top+8)+'px';right.style.left=Math.round(r.right-right.offsetWidth-64)+'px';
  right.style.maxHeight=Math.round(Math.max(160,r.height-16))+'px';
}
/* Revit's right click in the Project Browser: a row's or a group's own actions (BimCraft's buttons beside it, hidden in
   the copy), pressed in the copy and so in BimCraft's page */
/* __acad3dV416: the copy is redrawn within a moment of the press, so a choice looks its button up again: the same row, by
   its kind, its words and its place among those alike, and the same button of it */
function bimCraftAppRowKey(row){var g=row.querySelector(':scope > .bc-pb-go,:scope > summary');return row.tagName+'|'+String((g||row).textContent||'').replace(/\s+/g,' ').trim();}
function bimCraftAppRowActs(row){return [].slice.call(row.querySelectorAll(row.tagName==='LI'?':scope > button:not(.bc-pb-go)':':scope > .bc-pb-actions button'));}
function bimCraftAppRows(root,key){return [].filter.call(root.querySelectorAll('li,details'),function(r){return bimCraftAppRowKey(r)===key;});}
function bimCraftAppCtx(ev){
  var root=ev.currentTarget,key,nth,t=ev.target,row=t&&t.closest&&(t.closest('li')||t.closest('details')),acts=[],m;
  if(!row)return;
  acts=bimCraftAppRowActs(row);
  if(!acts.length)return;
  ev.preventDefault();
  key=bimCraftAppRowKey(row);nth=bimCraftAppRows(root,key).indexOf(row);
  m=document.querySelector('.a3d-uimenu:not(#a3d-uimenu)');if(m)m.parentNode.removeChild(m);
  m=document.createElement('div');m.className='a3d-uimenu';m.setAttribute('role','menu');
  acts.forEach(function(b,i){var o=document.createElement('button');o.type='button';o.setAttribute('role','menuitem');o.textContent=(b.getAttribute('title')||b.textContent||'').trim();o.setAttribute('data-ctx',String(i));m.appendChild(o);});
  document.body.appendChild(m);
  m.style.top=Math.round(Math.min(ev.clientY,window.innerHeight-m.offsetHeight-8))+'px';m.style.left=Math.round(Math.min(ev.clientX,window.innerWidth-m.offsetWidth-8))+'px';
  m.addEventListener('click',function(e2){var o=e2.target.closest('[data-ctx]');if(o)bimCraftAppCtxDo(root,key,nth,+o.getAttribute('data-ctx'));if(m.parentNode)m.parentNode.removeChild(m);});
  setTimeout(function(){document.addEventListener('pointerdown',function off(e3){if(m.contains(e3.target))return;document.removeEventListener('pointerdown',off,true);if(m.parentNode)m.parentNode.removeChild(m);},true);},0);
}
function bimCraftAppCtxDo(root,key,nth,i){
  var row=bimCraftAppRows(root,key)[nth],b=row&&bimCraftAppRowActs(row)[i];
  if(!b){a3dToast('That row has changed: right-click it again');return false;}
  b.click();
  return true;
}
function bimCraftAppPanelsOff(){
  var D=A3D_BCA,left=document.querySelector('#a3d-leftpanel .a3d-bim-left'),right=document.getElementById('a3d-bimright'),props=document.getElementById('a3d-bimprops');
  bimMirStop(D.mirL);bimMirStop(D.mirR);bimMirStop(D.mirP);D.mirL=null;D.mirR=null;D.mirP=null;
  if(left&&left.parentNode)left.parentNode.removeChild(left);
  if(props&&props.parentNode)props.parentNode.removeChild(props);
  if(right){right.hidden=true;D.pal=null;}
  document.body.classList.remove('a3d-bimpanels');
}

export {
  A3D_BCA, BIM_CRAFT_APP, bimCraftAppAct, bimCraftAppBring, bimCraftAppClose, bimCraftAppCommand,
  bimCraftAppDirty, bimCraftAppIfcText, bimCraftAppLoad, bimCraftAppOpen, bimCraftAppPalette,
  bimCraftAppPanels, bimCraftAppPending, bimCraftAppPress, bimCraftAppPut, bimCraftAppSend, bimCraftAppStatus,
  bimCraftAppSync, bimCraftAppTab, bimCraftAppUrl, bimIfcExport
};
