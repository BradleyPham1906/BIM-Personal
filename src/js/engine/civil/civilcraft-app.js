import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimLandXmlDoc, bimLandXmlImport } from '../terrain/breaklines.js';
import { bimFileStem } from '../io/project-file.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { bimCraftDocLeave, bimCraftDocReady, bimCraftDocStale } from '../io/craft-docs.js';
import { paint } from '../map/terrain-3d.js';
import { bimShellDockW, bimShellSetTab } from '../ui/tool-palette.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { bimRibCraft } from '../ui/ribbon.js';
import { hubEmit } from '../hub/hub.js';

/* civilcraft-app.js -- V337: CIVIL, the whole of CivilCraft (getcadcraft/civilcraft, Apache-2.0) inside the app, the way
   the BIM mode holds BimCraft (bim/bimcraft-app.js). The owner, 2026-12-05 ("all as recommended", docs/research/
   research-v336-gaps.md decision 2): CivilCraft is the block for civil design (alignments, profiles, corridors, grading,
   pipe and utility networks, survey adjustment, GIS, coordinate systems, parking, ponds, earthwork) in a domain of its
   own, "civil"; the app's own site analysis stays the app's. Its browser edition 0.12.1 is committed, English only and
   under the app's name (runtime/civilcraft-app/0.13.0, tools/civilcraft/copy_edition.py), and opened here in a frame on
   the app's own origin.
   - Send the site's ground: the project's terrain surfaces as LandXML (terrain/breaklines.js bimLandXmlDoc), opened in
     CivilCraft by its own openText (it accepts no handoff: its manifest takes "live" only).
   - Bring back: CivilCraft's project as its own Export > LandXML writes it (civil-agent.js landXmlOf: the existing
     ground and the graded surface), read by the app's LandXML import (one step of Undo).
   - A mode of the left rail, beside BIM: its tab shows CivilCraft, any other tab hides it and keeps its session.
   Over http(s) only, as BIM: ES modules and import maps. research: docs/research/research-civilcraft.md,
   experiments/v337-civilcraft. */
var CIVIL_CRAFT_APP={version:'0.13.0',dir:'civilcraft-app/0.13.0/',page:'index.html',hw:'cc-hw-share',space:'cc-space',
  pages:'https://bradleypham1906.github.io/BIM-Personal/runtime/civilcraft-app/0.13.0/index.html'};
var A3D_CCA={open:false,el:null,frame:null,ready:false,st:'idle',sent:'',prev:'browser',ro:null,auto:true,groundSig:'',egSig:'',civSig:'',busy:null};

/* ---- pure helpers (tests/unit/civilcraft-app.test.mjs) ---- */
/* the edition's address from the runtime's base; null from a page CivilCraft cannot run in (file://) */
function civilCraftAppUrl(protocol,base){
  var p=String(protocol||'');
  if(p!=='http:'&&p!=='https:')return null;
  return String(base)+CIVIL_CRAFT_APP.dir+CIVIL_CRAFT_APP.page;
}
/* the address of CivilCraft's own module that writes its LandXML (in the edition's core folder, named by the edition:
   0.12.1 by its version, 0.13.0 by major.minor; tools/upstream_update.py keeps this path current) */
function civilCraftAppAgentUrl(pageUrl){
  var u=String(pageUrl||'').split('?')[0].replace(/[^\/]*$/,'');
  return u+'assets/apps/civilcraft/0.13/civil-agent.js';
}
/* a file name for what is sent: the project's name, .xml */
function civilCraftAppName(stem){
  var s=String(stem||'').replace(/[\\\/:*?"<>|]+/g,' ').replace(/^\s+|\s+$/g,'');
  return (s||'site')+'.xml';
}

/* __acad3dV337c: a LandXML text without its date and time, so the same ground gives the same signature */
function civilCraftAppSig(xml){
  return String(xml||'').replace(/\s(date|time)="[^"]*"/g,'');
}
/* the surfaces of a LandXML text, the first one left out when drop (Civil's existing ground, unchanged since it was
   sent: it is ours already); null when none is left. parse: a DOMParser's parseFromString, ser: an XMLSerializer's */
function civilCraftAppDropFirst(xml,drop,parse,ser){
  var doc=parse(String(xml||''),'application/xml'),S=[].slice.call(doc.getElementsByTagNameNS?doc.getElementsByTagNameNS('*','Surface'):doc.getElementsByTagName('Surface'));
  if(drop&&S.length){S[0].parentNode.removeChild(S[0]);S.shift();}
  return S.length?ser(doc):null;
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
      if(w&&w.civilcraft&&w.civilcraft.project){D.ready=true;D.st='ready';civilCraftAppTheme();civilCraftAppIcons();civilCraftAppEmbed();
        civilCraftAppStatus('Civil is open: its tools are on the ribbon\'s Civil tab. The site\'s ground comes in by itself; what Civil grades goes back to our model when you leave.');
        bimCraftDocReady('civil',civilCraftAppSyncIn);bimRibCraft('civil',!!A3D_CCA.open);   /* __acad3dV345: the project's work there first; __acad3dV349c: its tab only while its view is still open (it may have been left while it loaded) */
        /* the ribbon follows Civil's tool in use */
        try{w.document.addEventListener('click',function(){setTimeout(function(){if(A3D_CCA.open)bimRibCraft('civil',true);},60);},true);
          w.document.addEventListener('keyup',function(){if(A3D_CCA.open)bimRibCraft('civil',true);},true);}catch(eL){}
        return;}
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
/* __acad3dV337c: the site's own ground: the terrains of the project, not those brought from Civil */
function civilCraftAppGroundIds(){
  return A3D.objs.filter(function(o){return o&&o.t==='terrain'&&!o.fromCivil&&o.survey&&o.survey.length>=3;}).map(function(o){return o.id;});
}
/* CivilCraft's existing ground in its page, as a signature: its points and faces */
function civilCraftAppEgSig(w){
  var t=null,P,i,v,sum=0;
  try{t=w.civilcraft.project.state.surface.tin;}catch(e){t=null;}
  if(!t||!t.pts||!t.pts.length)return '';
  P=t.pts;
  for(i=0;i<P.length;i++){v=P[i].length?P[i]:[P[i].x,P[i].y,P[i].z];sum+=Math.round(v[0]*1000)+3*Math.round(v[1]*1000)+7*Math.round(v[2]*1000);}
  return P.length+':'+(t.faces?t.faces.length:0)+':'+sum;
}
/* is Civil's project empty (nothing to lose when the ground is opened in it) */
function civilCraftAppEmpty(w){
  var p=null;try{p=w.civilcraft.project;}catch(e){p=null;}
  if(!p)return true;
  return !(p.points&&p.points.length)&&!civilCraftAppEgSig(w)&&!(p.state&&p.state.alignments&&p.state.alignments.length)&&!(p.state&&p.state.pads&&p.state.pads.length);
}
/* Civil's project as its own LandXML writer writes it (civil-agent.js, loaded in its page), with a fixed date */
function civilCraftAppXml(){
  var w=civilCraftAppWin(),imp;
  if(!A3D_CCA.ready||!w||!w.civilcraft||!w.civilcraft.project)return Promise.reject(new Error('no project is open in Civil'));
  try{imp=new w.Function('u','return import(u)');}catch(eF){return Promise.reject(new Error('Civil\'s LandXML writer could not be reached'));}
  return imp(civilCraftAppAgentUrl(String(w.location.href))).then(function(m){return String(m.landXmlOf(w.civilcraft.project,{date:new Date(0)})||'');});
}
/* the site's ground to CivilCraft: its terrain surfaces, as LandXML, opened by its openText (Civil's project is replaced) */
function civilCraftAppSend(){
  var D=A3D_CCA,w=civilCraftAppWin(),d,name,ids=civilCraftAppGroundIds();
  if(!D.ready||!w||!w.civilcraft){civilCraftAppStatus('Civil is not open yet.');return Promise.resolve(0);}
  d=ids.length?bimLandXmlDoc(ids):{error:'There is no terrain surface to send'};
  if(d.error){civilCraftAppStatus(d.error+': draw or import a terrain first');a3dToast(d.error);return Promise.resolve(0);}
  name=civilCraftAppName(bimFileStem());
  civilCraftAppStatus('Sending the ground to Civil...');
  return Promise.resolve(w.civilcraft.openText(d.xml,name)).then(function(){
    D.sent=name;D.groundSig=civilCraftAppSig(d.xml);D.egSig=civilCraftAppEgSig(w);
    civilCraftAppStatus('In Civil: '+d.surfaces+' surface'+(d.surfaces===1?'':'s')+', '+d.points+' points, '+d.faces+' triangles from '+name);
    hubEmit('model.changed',{block:'civilcraft',what:'ground sent'});
    return civilCraftAppXml().then(function(x){D.civSig=civilCraftAppSig(x);return d.points;},function(){return d.points;});
  },function(e){civilCraftAppStatus('Civil could not open the ground: '+String(e&&e.message||e));console.warn('[BIM] Civil mode: send',e);return 0;});
}
/* CivilCraft's surfaces into our model, by our LandXML import, in one step of Undo: what Civil graded (its existing ground
   too, when it is not the one we sent, unchanged); what Civil brought before is replaced, so a second bring does not
   double the terrain */
function civilCraftAppBring(){
  var D=A3D_CCA,w=civilCraftAppWin();
  if(!D.ready||!w||!w.civilcraft||!w.civilcraft.project){civilCraftAppStatus('No project is open in Civil.');return Promise.resolve(null);}
  civilCraftAppStatus('Bringing Civil\'s surfaces into our model...');
  return civilCraftAppXml().then(function(text){
    var sig=civilCraftAppSig(text),keep,r,old,k;
    keep=/<Surface[\s>]/.test(text)?civilCraftAppDropFirst(text,!!D.egSig&&civilCraftAppEgSig(w)===D.egSig,function(t,m){return new DOMParser().parseFromString(t,m);},function(x){return new XMLSerializer().serializeToString(x);}):null;
    if(!keep){D.civSig=sig;civilCraftAppStatus('Nothing new from Civil: grade a pad or build a surface there first');return null;}
    old=A3D.objs.filter(function(o){return o&&o.fromCivil;}).map(function(o){return o.id;});
    r=bimLandXmlImport(keep,'Civil.xml');   /* one Undo step: its own pushUndo, before the old ones go below */
    if(!r||r.error){civilCraftAppStatus('It could not be brought in'+(r&&r.error?': '+r.error:''));return null;}
    A3D.objs.forEach(function(o){if(r.ids.indexOf(o.id)>=0)o.fromCivil=true;});
    if(old.length){A3D.objs=A3D.objs.filter(function(o){return old.indexOf(o.id)<0;});refreshTree();paint();saveSoon();}
    D.civSig=sig;
    k=(r.surfaces&&r.surfaces.length)||0;   /* bimLandXmlImport: {ids, surfaces: [{name, points, faces}], units} */
    civilCraftAppStatus('In our model: '+k+' surface'+(k===1?'':'s')+' from Civil'+(old.length?', in place of the '+old.length+' brought before':''));
    hubEmit('model.changed',{block:'civilcraft',what:'surfaces brought',ids:r.ids});
    return r;
  }).then(null,function(e){civilCraftAppStatus('It could not be brought in: '+String(e&&e.message||e));console.warn('[BIM] Civil mode: bring',e);return null;});
}
/* __acad3dV337c: the two models keep in step by themselves, as the BIM mode's do (V315): shown, Civil gets the site's
   ground when it changed and Civil has nothing of its own to lose (else the status says so: Send ground replaces it);
   left, what Civil changed comes back into our model */
function civilCraftAppSyncIn(){
  var D=A3D_CCA,w=civilCraftAppWin(),ids,sig;
  if(!D.auto||!D.ready||!w||!w.civilcraft)return false;
  ids=civilCraftAppGroundIds();
  if(!ids.length)return false;
  sig=civilCraftAppSig((bimLandXmlDoc(ids)||{}).xml);
  if(sig===D.groundSig)return false;
  if(civilCraftAppEmpty(w)){civilCraftAppSend();return true;}
  civilCraftAppStatus('The site\'s ground changed since Civil had it: Send ground opens it in Civil (Civil\'s project is replaced)');
  return false;
}
function civilCraftAppSyncOut(){
  var D=A3D_CCA;
  if(!D.auto||!D.ready)return Promise.resolve(null);
  return civilCraftAppXml().then(function(x){
    if(civilCraftAppSig(x)===D.civSig||!/<Surface[\s>]/.test(x))return null;
    return civilCraftAppBring();
  },function(){return null;});
}
/* __acad3dV337c: CivilCraft's own toolbar as the ribbon's Civil tab, read from its page each time (the owner: "they must act
   like in the same app"; BimCraft's ribbon is read the same way, ui/ribbon.js): each of its groups a panel, its buttons the
   large tools, the items of its More menus the small ones, so every tool it has is on the tab; null until it is open */
function civilCraftAppModel(){
  var doc=civilCraftAppDoc(),w=civilCraftAppWin(),tool='',out=[];
  if(!A3D_CCA.ready||!doc||!doc.querySelector('.cv-tools'))return null;
  try{tool=String(w.civilcraft.tool||'');}catch(e){tool='';}
  [].slice.call(doc.querySelectorAll('.cv-tools .cv-tool-group')).forEach(function(g){
    var p={title:g.getAttribute('aria-label')||'',big:[],small:[]},seen={};
    var one=function(b,big){
      var cmd=b.getAttribute('data-cmd'),ic=b.querySelector('i.bi'),kb=b.querySelector('kbd'),c=(b.querySelector('span')||b).cloneNode(true),lab;
      [].slice.call(c.querySelectorAll('kbd')).forEach(function(k){k.parentNode.removeChild(k);});   /* "Cut Ctrl+X": the shortcut goes in the tip */
      lab=c.textContent.replace(/\s+/g,' ').replace(/^\s+|\s+$/g,'');
      if(!cmd||seen[cmd])return;
      seen[cmd]=1;
      (big?p.big:p.small).push({id:cmd,label:lab||b.getAttribute('title')||cmd,title:(b.getAttribute('title')||lab)+(kb?' ('+kb.textContent+')':''),icon:ic?ic.outerHTML:'',
        off:b.disabled||b.getAttribute('aria-disabled')==='true',
        on:b.getAttribute('aria-pressed')==='true'||b.getAttribute('aria-checked')==='true'||cmd===tool});
    };
    [].slice.call(g.querySelectorAll('.cv-tool-row > button.cv-tool[data-cmd]')).forEach(function(b){one(b,true);});
    [].slice.call(g.querySelectorAll('[role^="menuitem"][data-cmd]')).forEach(function(b){one(b,false);});
    if(p.big.length||p.small.length)out.push(p);
  });
  return out;
}
/* one of CivilCraft's toolbar tools, pressed in its page (its toolbar is hidden under the app's ribbon) */
function civilCraftAppCmd(cmd){
  return civilCraftAppPress('.cv-tools [data-cmd="'+String(cmd).replace(/"/g,'')+'"]');
}
/* under the app's ribbon (a computer), CivilCraft's own toolbar gives way to it, as BimCraft's does (brand.css) */
function civilCraftAppEmbed(){
  var doc=civilCraftAppDoc(),st;
  if(!doc||!doc.documentElement)return;
  if(!doc.getElementById('a3d-embed-css')){st=doc.createElement('style');st.id='a3d-embed-css';st.textContent='html.a3d-embedded .cv-tools{display:none!important}';doc.head.appendChild(st);}
  doc.documentElement.classList.toggle('a3d-embedded',document.body.classList.contains('a3d-ribbon'));
}
/* Bootstrap Icons' stylesheet (MIT), from the edition's own copy, for the ribbon's Civil tools */
function civilCraftAppIcons(){
  var w=civilCraftAppWin(),l;
  if(document.getElementById('a3d-bi-css')||!w||!/^https?:/.test(String(w.location&&w.location.protocol)))return;
  l=document.createElement('link');l.id='a3d-bi-css';l.rel='stylesheet';
  l.href=new URL('assets/vendor/bootstrap-icons/1.13.2/bootstrap-icons.min.css',w.location.href).href;
  document.head.appendChild(l);
}
/* the mode's one slim bar: its name, its two moves between the models, Help, Settings, its status, Back (CivilCraft's own
   bar is hidden, as BimCraft's: tools/bimcraft/brand.css) */
function civilCraftAppHtml(web){
  if(!web)return '<div class="a3d-rvw-bar a3d-cca-bar" role="toolbar" aria-label="Civil"><strong class="a3d-cca-name">Civil</strong>'+
    '<span class="a3d-rvw-status a3d-cca-status" aria-live="polite">Civil runs in the web version of this app (GitHub Pages, or any web server), not in a file opened from this computer: '+
    'its code is ES modules, which a browser does not load from a file. <a href="'+CIVIL_CRAFT_APP.pages+'" target="_blank" rel="noopener">Open Civil in the web version</a>.</span>'+
    '<button type="button" data-cca="close">Back</button></div>';
  return '<div class="a3d-rvw-bar a3d-cca-bar a3d-cca-web" role="toolbar" aria-label="Civil"><strong class="a3d-cca-name">Civil</strong>'+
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
  /* __acad3dV337c: CivilCraft has its own panels beside its plan: on a computer the app's left panel closes for it (the rail
     stays; any of its tabs opens it again) */
  var sh=document.getElementById('a3d-shell');
  if(sh&&document.body.classList.contains('a3d-ribbon')){sh.classList.add('collapsed');bimShellDockW();setTimeout(civilCraftAppFit,260);}   /* the drawing area widens: the view follows */
  hubEmit('mode.changed',{mode:'civil'});
  bimRibCraft('civil',true);   /* __acad3dV337c: the ribbon's Civil tab */
  if(D.el){D.el.style.display='';civilCraftAppTheme();civilCraftAppFit();if(!bimCraftDocStale('civil'))civilCraftAppSyncIn();return Promise.resolve(true);}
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
  bimCraftDocLeave('civil',civilCraftAppSyncOut());   /* __acad3dV345: then its work is kept with the project */   /* __acad3dV337c: left, what Civil changed comes back */
  if(D.frame){D.el.style.display='none';}else{if(D.el.parentNode)D.el.parentNode.removeChild(D.el);D.el=null;}
  D.open=false;
  document.body.classList.remove('a3d-ccamode');
  hubEmit('mode.changed',{mode:'design'});
  bimRibCraft('civil',false);
}
/* the rail's tab: CivilCraft shows with its tab and hides with any other (tool-palette.js bimShellSetTab) */
function civilCraftAppTab(t,was){
  var D=A3D_CCA;
  if(t==='civilcraft'){if(was&&was!=='civilcraft')D.prev=was;if(!D.open)civilCraftAppOpen();}
  else if(D.open)civilCraftAppClose();
}
function civilCraftAppCommand(){bimShellSetTab(A3D_CCA.open?(A3D_CCA.prev||'browser'):'civilcraft');}

export {
  A3D_CCA, CIVIL_CRAFT_APP, civilCraftAppAct, civilCraftAppBring, civilCraftAppCmd, civilCraftAppCommand,
  civilCraftAppDoc, civilCraftAppLoad, civilCraftAppModel, civilCraftAppPress, civilCraftAppSend,
  civilCraftAppSig, civilCraftAppTab, civilCraftAppUrl, civilCraftAppWin, civilCraftAppXml
};
