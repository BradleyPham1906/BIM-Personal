import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimFileStem } from '../io/project-file.js';
import { bimBuildDXF } from '../io/export-mappings.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { bimImportDXF } from '../io/import-dxf.js';
import { bimCraftDocLeave, bimCraftDocReady, bimCraftDocStale } from '../io/craft-docs.js';
import { paint } from '../map/terrain-3d.js';
import { bimShellDockW, bimShellSetTab } from '../ui/tool-palette.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { bimRibCraft } from '../ui/ribbon.js';
import { hubEmit } from '../hub/hub.js';

/* cadcraft-app.js -- V338: CAD, the whole of CadCraft (getcadcraft/cadcraft, Apache-2.0) inside the app, as the Civil mode
   holds CivilCraft (civil/civilcraft-app.js). The owner, 2026-12-05 ("all as recommended", docs/research/
   research-v336-gaps.md decision 2): CadCraft is the drawing block (DWG and DXF drafting, dimensions, blocks, sheets), in a
   domain of its own, "cad"; the app's own drafting stays until a round trip is proven. Its browser edition 0.12.1 is
   committed, English only and under the app's name (runtime/cadcraft-app/0.17.0, tools/cadcraft/copy_edition.py).
   - Send the drawing: the model as the app's own DXF (io/export-mappings.js bimBuildDXF), opened in CadCraft by its own
     Open (its file input: a drawing open already keeps its tab, as AutoCAD's).
   - Bring back: CadCraft's drawing as its own DXF writer writes it (window.cadcraft.exportSet.run('dxf')), less what we
     sent and it did not change, read by the app's DXF import (one step of Undo), in place of what it brought before.
   - A mode of the left rail, beside BIM and Civil; on a computer, a tab of the ribbon.
   Over http(s) only: ES modules and import maps. research: docs/research/research-cadcraft.md. */
var CAD_CRAFT_APP={version:'0.17.0',dir:'cadcraft-app/0.17.0/',page:'index.html',hw:'cc-hw-share',space:'cc-space',
  pages:'https://bradleypham1906.github.io/BIM-Personal/runtime/cadcraft-app/0.17.0/index.html'};
var A3D_KCA={open:false,el:null,frame:null,ready:false,st:'idle',sent:'',prev:'browser',ro:null,auto:true,modelSig:'',base:null,cadVer:-1};

/* ---- pure helpers (tests/unit/cadcraft-app.test.mjs) ---- */
/* the edition's address from the runtime's base; null from a page CadCraft cannot run in (file://) */
function cadCraftAppUrl(protocol,base){
  var p=String(protocol||'');
  if(p!=='http:'&&p!=='https:')return null;
  return String(base)+CAD_CRAFT_APP.dir+CAD_CRAFT_APP.page;
}
/* a file name for what is sent: the project's name, .dxf */
function cadCraftAppName(stem){
  var s=String(stem||'').replace(/[\\\/:*?"<>|]+/g,' ').replace(/^\s+|\s+$/g,'');
  return (s||'drawing')+'.dxf';
}
/* a short signature of a text (its length and a 32-bit hash), to know whether the model changed since it was sent */
function cadCraftAppSig(text){
  var s=String(text||''),h=0,i;
  for(i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;
  return s.length+':'+h;
}
/* a DXF's ENTITIES section, split into its entities: {head, ents: [[lines]], tail}, the lines as written; a VERTEX, an
   ATTRIB and a SEQEND belong to the entity before them (a POLYLINE's vertices, an INSERT's attributes) */
function cadCraftAppDxfSplit(text){
  var L=String(text||'').replace(/\r\n?/g,'\n').split('\n'),i,s=-1,e=-1,ents=[],cur=null,c,v;
  for(i=0;i+3<L.length;i+=2)if(L[i].trim()==='0'&&L[i+1].trim()==='SECTION'&&L[i+2].trim()==='2'&&L[i+3].trim()==='ENTITIES'){s=i+4;break;}
  if(s<0)return null;
  for(i=s;i+1<L.length;i+=2){
    c=L[i].trim();v=L[i+1].trim();
    if(c==='0'&&v==='ENDSEC'){e=i;break;}
    if(c==='0'&&!(cur&&/^(VERTEX|ATTRIB|SEQEND)$/.test(v)))ents.push(cur=[]);
    if(cur)cur.push(L[i],L[i+1]);
  }
  if(e<0)return null;
  return {head:L.slice(0,s),ents:ents,tail:L.slice(e)};
}
/* an entity's content, its handle and owners left out (a writer may number them anew) */
function cadCraftAppEntKey(lines){
  var out=[],i,c;
  for(i=0;i+1<lines.length;i+=2){c=lines[i].trim();if(c==='5'||c==='330'||c==='360')continue;out.push(c+'='+lines[i+1].trim());}
  return out.join('|');
}
/* what a DXF holds, as counts of its entities' keys: the base a bring is measured against */
function cadCraftAppBase(text){
  var d=cadCraftAppDxfSplit(text),m={};
  if(!d)return null;
  d.ents.forEach(function(en){var k=cadCraftAppEntKey(en);m[k]=(m[k]||0)+1;});
  return m;
}
/* the DXF with only what is new or changed since base (each entity of base taken out once); null when nothing is */
function cadCraftAppNewOnly(text,base){
  var d=cadCraftAppDxfSplit(text),left={},k,keep;
  if(!d)return null;
  for(k in (base||{}))left[k]=base[k];
  keep=d.ents.filter(function(en){var q=cadCraftAppEntKey(en);if(left[q]>0){left[q]--;return false;}return true;});
  if(!keep.length)return null;
  return {text:d.head.concat([].concat.apply([],keep),d.tail).join('\n'),count:keep.length};
}

/* ---- the frame ---- */
function cadCraftAppWin(){var D=A3D_KCA,w=null;try{w=D.frame&&D.frame.contentWindow;}catch(e){w=null;}return w;}
function cadCraftAppDoc(){var D=A3D_KCA,d=null;try{d=D.frame&&D.frame.contentDocument;}catch(e){d=null;}return d;}
function cadCraftAppStatus(s){
  var D=A3D_KCA,n=D.el&&D.el.querySelector('.a3d-kca-status'),h=document.getElementById('a3d-sthint');
  if(n)n.textContent=s;
  if(h&&D.open)h.textContent=String(s||'').slice(0,160);
}
function cadCraftAppTheme(){
  var sp=document.body.classList.contains('light-theme')?'paper':'model',doc=cadCraftAppDoc();
  try{window.localStorage.setItem(CAD_CRAFT_APP.space,sp);}catch(eS){}
  if(doc&&doc.documentElement)doc.documentElement.setAttribute('data-space',sp);
}
/* CadCraft's drawing open now (window.cadcraft.doc), or null */
function cadCraftAppCad(){var w=cadCraftAppWin(),c=null;try{c=w&&w.cadcraft&&w.cadcraft.doc;}catch(e){c=null;}return c||null;}
/* has CadCraft's drawing nothing of its own (nothing to lose when ours is opened in it) */
function cadCraftAppEmpty(){
  var c=cadCraftAppCad();
  if(!c)return true;
  return !(c.model&&c.model.size)&&!(c.layouts||[]).some(function(l){return l&&l.entities&&l.entities.size;});
}
function cadCraftAppLoad(){
  var D=A3D_KCA,url=cadCraftAppUrl(window.location&&window.location.protocol,bimLbBase());
  D.ready=false;D.st='loading';
  try{if(!window.localStorage.getItem(CAD_CRAFT_APP.hw))window.localStorage.setItem(CAD_CRAFT_APP.hw,'off');}catch(eS){}
  cadCraftAppTheme();
  D.frame.onload=function(){
    var t0=Date.now(),wait=function(){
      var w=cadCraftAppWin();
      if(w&&w.cadcraft&&w.cadcraft.doc&&w.cadcraft.exportSet){D.ready=true;D.st='ready';cadCraftAppTheme();cadCraftAppIcons();cadCraftAppEmbed();
        cadCraftAppStatus('CAD is open: its tools are on the ribbon\'s CAD tab. Our model comes in as a drawing by itself; what you draw goes back to our model when you leave.');
        bimCraftDocReady('cad',cadCraftAppSyncIn);bimRibCraft('cad',!!A3D_KCA.open);   /* __acad3dV345: the project's work there first; __acad3dV349c: its tab only while its view is still open (it may have been left while it loaded) */
        try{w.document.addEventListener('click',function(){setTimeout(function(){if(A3D_KCA.open)bimRibCraft('cad',true);},60);},true);
          w.document.addEventListener('keyup',function(){if(A3D_KCA.open)bimRibCraft('cad',true);},true);}catch(eL){}
        return;}
      if(Date.now()-t0<60000)setTimeout(wait,200);else{D.st='failed';cadCraftAppStatus('CAD did not start');}
    };
    wait();
  };
  D.frame.src=url;
}
function cadCraftAppPress(sel){
  var doc=cadCraftAppDoc(),b=doc&&doc.querySelector(sel);
  if(b){b.click();return true;}
  return false;
}
/* CadCraft's drawing as its own DXF writer writes it (no download: exportSet.run gives the bytes) */
function cadCraftAppDxf(){
  var w=cadCraftAppWin();
  if(!A3D_KCA.ready||!w||!w.cadcraft||!w.cadcraft.exportSet)return Promise.reject(new Error('no drawing is open in CAD'));
  return Promise.resolve(w.cadcraft.exportSet.run('dxf')).then(function(r){
    var b=r&&r[0]&&r[0].bytes;
    if(!b)throw new Error('CAD wrote no DXF');
    return typeof b==='string'?b:new TextDecoder().decode(b);
  });
}
/* the base a bring is measured against: CadCraft's own DXF of what it has, right after ours was opened (its writer, so
   the numbers are written the same way both times) */
function cadCraftAppMark(){
  var D=A3D_KCA,c=cadCraftAppCad();
  return cadCraftAppDxf().then(function(t){D.base=cadCraftAppBase(t);D.cadVer=c?c.version:-1;return true;},function(){D.base=null;return false;});
}
/* our model to CadCraft: its DXF, opened by CadCraft's own Open (its file input), as a file dropped on it */
function cadCraftAppSend(){
  var D=A3D_KCA,w=cadCraftAppWin(),doc=cadCraftAppDoc(),inp=doc&&doc.querySelector('input[type="file"][data-file]'),r,name,dt,c0,v0,t0;
  if(!D.ready||!w||!inp){cadCraftAppStatus('CAD is not open yet.');return Promise.resolve(0);}
  try{r=bimBuildDXF();}catch(eB){r=null;console.warn('[BIM] CAD mode: DXF',eB);}
  if(!r||!r.text){cadCraftAppStatus('Our model could not be written as DXF');a3dToast('Our model could not be written as DXF');return Promise.resolve(0);}
  name=cadCraftAppName(bimFileStem());
  try{dt=new w.DataTransfer();dt.items.add(new w.File([r.text],name,{type:'application/dxf'}));inp.files=dt.files;}
  catch(eF){cadCraftAppStatus('CAD could not be given the drawing: '+String(eF&&eF.message||eF));return Promise.resolve(0);}
  c0=cadCraftAppCad();v0=c0?c0.version:-1;
  cadCraftAppStatus('Sending our model to CAD...');
  inp.dispatchEvent(new w.Event('change',{bubbles:true}));
  t0=Date.now();
  return new Promise(function(res){
    var go=function(){
      var c=cadCraftAppCad();
      if(c&&c.meta&&c.meta.source===name&&c.version!==v0){res(true);return;}
      if(Date.now()-t0<30000)setTimeout(go,150);else res(false);
    };
    go();
  }).then(function(ok){
    if(!ok){cadCraftAppStatus('CAD did not open the drawing in time');return 0;}
    var n=(r.stats&&(r.stats.lwpolyline+r.stats.line+r.stats.text))||0;
    D.sent=name;D.modelSig=cadCraftAppSig(r.text);
    hubEmit('model.changed',{block:'cadcraft',what:'drawing sent'});
    return cadCraftAppMark().then(function(){cadCraftAppStatus('In CAD: '+n+' object'+(n===1?'':'s')+' from '+name);return n;});
  });
}
/* CadCraft's drawing into our model, by our DXF import, in one step of Undo: what it drew or changed since ours was sent;
   what it brought before is replaced, so a second bring does not double it */
function cadCraftAppBring(){
  var D=A3D_KCA,c=cadCraftAppCad();
  if(!D.ready||!c){cadCraftAppStatus('No drawing is open in CAD.');return Promise.resolve(null);}
  cadCraftAppStatus('Bringing CAD\'s drawing into our model...');
  return cadCraftAppDxf().then(function(text){
    var nw=cadCraftAppNewOnly(text,D.base),old,n0,ids;
    if(!nw){D.cadVer=c.version;cadCraftAppStatus('Nothing new from CAD: draw or change something there first');return null;}
    old=A3D.objs.filter(function(o){return o&&o.fromCad;}).map(function(o){return o.id;});
    n0=A3D.objs.length;
    bimImportDXF(nw.text,'CAD.dxf');   /* one Undo step: its own pushUndo, before the old ones go below */
    ids=A3D.objs.slice(n0).map(function(o){o.fromCad=true;return o.id;});
    if(!ids.length){cadCraftAppStatus('CAD\'s drawing could not be brought in');return null;}
    if(old.length){A3D.objs=A3D.objs.filter(function(o){return old.indexOf(o.id)<0;});refreshTree();paint();saveSoon();}
    D.cadVer=c.version;
    cadCraftAppStatus('In our model: '+ids.length+' object'+(ids.length===1?'':'s')+' from CAD'+(old.length?', in place of the '+old.length+' brought before':''));
    hubEmit('model.changed',{block:'cadcraft',what:'drawing brought',ids:ids});
    return {ids:ids,entities:nw.count};
  }).then(null,function(e){cadCraftAppStatus('It could not be brought in: '+String(e&&e.message||e));console.warn('[BIM] CAD mode: bring',e);return null;});
}
/* the two models keep in step by themselves, as the BIM and Civil modes' do: shown, CAD gets our model when it changed and
   CAD has nothing of its own to lose; left, what CAD changed comes back */
function cadCraftAppSyncIn(){
  var D=A3D_KCA,sig;
  if(!D.auto||!D.ready||!A3D.objs.length)return false;
  try{sig=cadCraftAppSig(bimBuildDXF().text);}catch(e){return false;}
  if(sig===D.modelSig)return false;
  if(cadCraftAppEmpty()){cadCraftAppSend();return true;}
  cadCraftAppStatus('Our model changed since CAD had it: Send drawing opens it in CAD, in a tab of its own');
  return false;
}
function cadCraftAppSyncOut(){
  var D=A3D_KCA,c=cadCraftAppCad();
  if(!D.auto||!D.ready||!c||c.version===D.cadVer||cadCraftAppEmpty())return Promise.resolve(null);
  return cadCraftAppBring();
}
/* CadCraft's own toolbar as the ribbon's CAD tab, read from its page each time (as Civil's): each group a panel, its
   buttons the large tools, the items of its More menus the small ones; null until it is open */
function cadCraftAppModel(){
  var doc=cadCraftAppDoc(),out=[];
  if(!A3D_KCA.ready||!doc||!doc.querySelector('.cc-tools'))return null;
  [].slice.call(doc.querySelectorAll('.cc-tools .cc-tool-group')).forEach(function(g){
    var p={title:g.getAttribute('aria-label')||'',big:[],small:[]},seen={};
    var one=function(b,big){
      var cmd=b.getAttribute('data-cmd'),ic=b.querySelector('i.bi'),kb=b.querySelector('kbd'),c=(b.querySelector('span')||b).cloneNode(true),lab;
      [].slice.call(c.querySelectorAll('kbd')).forEach(function(k){k.parentNode.removeChild(k);});
      lab=c.textContent.replace(/\s+/g,' ').replace(/^\s+|\s+$/g,'');
      if(!cmd||seen[cmd])return;
      seen[cmd]=1;
      (big?p.big:p.small).push({id:cmd,label:lab||b.getAttribute('title')||cmd,title:(b.getAttribute('title')||lab)+(kb?' ('+kb.textContent+')':''),icon:ic?ic.outerHTML:'',
        off:b.disabled||b.getAttribute('aria-disabled')==='true',on:b.getAttribute('aria-pressed')==='true'||b.getAttribute('aria-checked')==='true'});
    };
    [].slice.call(g.querySelectorAll('.cc-tool-row > button.cc-tool[data-cmd]')).forEach(function(b){one(b,true);});
    [].slice.call(g.querySelectorAll('[role^="menuitem"][data-cmd]')).forEach(function(b){one(b,false);});
    if(p.big.length||p.small.length)out.push(p);
  });
  return out;
}
function cadCraftAppCmd(cmd){
  return cadCraftAppPress('.cc-tools [data-cmd="'+String(cmd).replace(/"/g,'')+'"]');
}
/* under the app's ribbon (a computer), CadCraft's own toolbar gives way to it */
function cadCraftAppEmbed(){
  var doc=cadCraftAppDoc(),st;
  if(!doc||!doc.documentElement)return;
  if(!doc.getElementById('a3d-embed-css')){st=doc.createElement('style');st.id='a3d-embed-css';st.textContent='html.a3d-embedded .cc-tools{display:none!important}';doc.head.appendChild(st);}
  doc.documentElement.classList.toggle('a3d-embedded',document.body.classList.contains('a3d-ribbon'));
}
/* Bootstrap Icons' stylesheet (MIT), from the edition's own copy, for the ribbon's CAD tools */
function cadCraftAppIcons(){
  var w=cadCraftAppWin(),l;
  if(document.getElementById('a3d-bi-css')||!w||!/^https?:/.test(String(w.location&&w.location.protocol)))return;
  l=document.createElement('link');l.id='a3d-bi-css';l.rel='stylesheet';
  l.href=new URL('assets/vendor/bootstrap-icons/1.13.2/bootstrap-icons.min.css',w.location.href).href;
  document.head.appendChild(l);
}
function cadCraftAppHtml(web){
  if(!web)return '<div class="a3d-rvw-bar a3d-kca-bar" role="toolbar" aria-label="CAD"><strong class="a3d-kca-name">CAD</strong>'+
    '<span class="a3d-rvw-status a3d-kca-status" aria-live="polite">CAD runs in the web version of this app (GitHub Pages, or any web server), not in a file opened from this computer: '+
    'its code is ES modules, which a browser does not load from a file. <a href="'+CAD_CRAFT_APP.pages+'" target="_blank" rel="noopener">Open CAD in the web version</a>.</span>'+
    '<button type="button" data-kca="close">Back</button></div>';
  return '<div class="a3d-rvw-bar a3d-kca-bar a3d-kca-web" role="toolbar" aria-label="CAD"><strong class="a3d-kca-name">CAD</strong>'+
    '<button type="button" data-kca="send" title="Open our model in CAD as a DXF drawing">Send drawing</button>'+
    '<button type="button" data-kca="bring" title="Bring what was drawn or changed in CAD into our model">Bring back</button>'+
    '<span class="a3d-rvw-status a3d-kca-status" aria-live="polite">Loading CAD...</span>'+
    '<button type="button" data-kca="help">Help</button><button type="button" data-kca="settings">Settings</button>'+
    '<button type="button" data-kca="close">Back</button></div><iframe class="a3d-kca-frame" title="CAD"></iframe>';
}
function cadCraftAppAct(a){
  if(a==='close')bimShellSetTab(A3D_KCA.prev||'browser');
  else if(a==='send')return cadCraftAppSend();
  else if(a==='bring')return cadCraftAppBring();
  else if(a==='help')return cadCraftAppPress('[data-help-open]');
  else if(a==='settings')return cadCraftAppPress('[data-settings-open]');
  return null;
}
function cadCraftAppFit(){
  var D=A3D_KCA,c=document.getElementById('a3d-canvas'),v=c&&c.parentElement,r;
  if(!D.el||!D.open||!v)return false;
  r=v.getBoundingClientRect();
  if(!(r.width>0&&r.height>0))return false;
  D.el.style.left=Math.round(r.left)+'px';D.el.style.top=Math.round(r.top)+'px';D.el.style.width=Math.round(r.width)+'px';D.el.style.height=Math.round(r.height)+'px';
  D.el.style.right='auto';D.el.style.bottom='auto';
  if(!D.ro&&window.ResizeObserver){D.ro=new ResizeObserver(function(){if(A3D_KCA.open)cadCraftAppFit();});D.ro.observe(v);}
  return true;
}
function cadCraftAppOpen(){
  var D=A3D_KCA,web=!!cadCraftAppUrl(window.location&&window.location.protocol,'x'),sh=document.getElementById('a3d-shell'),el;
  document.body.classList.add('a3d-kcamode');
  D.open=true;
  if(sh&&document.body.classList.contains('a3d-ribbon')){sh.classList.add('collapsed');bimShellDockW();setTimeout(cadCraftAppFit,260);}
  hubEmit('mode.changed',{mode:'cad'});
  bimRibCraft('cad',true);
  if(D.el){D.el.style.display='';cadCraftAppTheme();cadCraftAppFit();if(!bimCraftDocStale('cad'))cadCraftAppSyncIn();return Promise.resolve(true);}
  el=document.createElement('div');
  el.className='a3d-review a3d-kca';el.setAttribute('role','dialog');el.setAttribute('aria-label','CAD');
  el.innerHTML=cadCraftAppHtml(web);
  document.body.appendChild(el);
  D.el=el;
  el.addEventListener('click',function(ev){
    var b=ev.target&&ev.target.closest&&ev.target.closest('[data-kca]'),a=b&&b.getAttribute('data-kca');
    if(a)cadCraftAppAct(a);
  });
  if(!web)return Promise.resolve(false);
  D.frame=el.querySelector('iframe');
  cadCraftAppFit();
  window.addEventListener('resize',cadCraftAppFit);
  cadCraftAppLoad();
  return Promise.resolve(true);
}
function cadCraftAppClose(){
  var D=A3D_KCA;
  if(!D.el)return;
  bimCraftDocLeave('cad',cadCraftAppSyncOut());   /* __acad3dV345: then its work is kept with the project */
  if(D.frame){D.el.style.display='none';}else{if(D.el.parentNode)D.el.parentNode.removeChild(D.el);D.el=null;}
  D.open=false;
  document.body.classList.remove('a3d-kcamode');
  hubEmit('mode.changed',{mode:'design'});
  bimRibCraft('cad',false);
}
/* the rail's tab: CadCraft shows with its tab and hides with any other (tool-palette.js bimShellSetTab) */
function cadCraftAppTab(t,was){
  var D=A3D_KCA;
  if(t==='cadcraft'){if(was&&was!=='cadcraft')D.prev=was;if(!D.open)cadCraftAppOpen();}
  else if(D.open)cadCraftAppClose();
}
function cadCraftAppCommand(){bimShellSetTab(A3D_KCA.open?(A3D_KCA.prev||'browser'):'cadcraft');}
export {
  A3D_KCA, CAD_CRAFT_APP, cadCraftAppAct, cadCraftAppBase, cadCraftAppBring, cadCraftAppCad, cadCraftAppCmd,
  cadCraftAppCommand, cadCraftAppDxf, cadCraftAppLoad, cadCraftAppModel, cadCraftAppPress, cadCraftAppSend,
  cadCraftAppTab, cadCraftAppUrl
};
