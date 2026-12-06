import { A3D } from '../core/state.js';
import { meshOf } from '../core/mesh-primitives.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimFileStem } from '../io/project-file.js';
import { addLayer } from '../layers/select-change.js';
import { refreshLayers } from '../layers/analysis-data-rows.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { partCraftAppFromStl, partCraftAppSig, partCraftAppStl } from '../parts/partcraft-app.js';
import { bimCraftDocLeave, bimCraftDocReady, bimCraftDocStale } from '../io/craft-docs.js';
import { paint } from '../map/terrain-3d.js';
import { bimShellDockW, bimShellSetTab } from '../ui/tool-palette.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { bimRibCraft } from '../ui/ribbon.js';
import { hubEmit } from '../hub/hub.js';

/* modelcraft-app.js -- V343: MODEL, the whole of ModelCraft (getcadcraft/modelcraft, Apache-2.0) inside the app, as the
   Civil, CAD, Parts, Takeoff and Markup modes hold their sister apps. The owner, 2026-12-06 (docs/research/
   research-eight-apps.md D1, D3): the third of the four, a tab beside the app's own modeller, both kept; the hub's winners
   choose where the two do one thing. Its browser edition 0.12.1 is committed, English only and under the app's name
   (runtime/modelcraft-app/0.12.1, tools/modelcraft/copy_edition.py).
   - Send model: the selected solids as a binary STL (millimetres, Z up: the axes ModelCraft's own STL reader and writer
     use, io/stl.js), imported by ModelCraft's own Import, as a group in its model.
   - Bring back: ModelCraft's model as its own STL writer writes it (io/stl.js exportStl), in place of the solids that were
     sent and of what it brought before, in one step of Undo. It comes back by itself when the tab is left and the model
     there changed.
   - ModelCraft's own toolbar is the ribbon's Model tab: its push/pull, follow me, components, solid tools and exports.
   Over http(s) only: ES modules and import maps. research: docs/research/research-modelcraft.md. */
var MODEL_CRAFT_APP={version:'0.12.1',dir:'modelcraft-app/0.12.1/',page:'index.html',hw:'cc-hw-share',space:'cc-space',
  stl:'assets/apps/modelcraft/0.12.1/io/stl.js',
  pages:'https://bradleypham1906.github.io/BIM-Personal/runtime/modelcraft-app/0.12.1/index.html'};
var A3D_MDC={open:false,el:null,frame:null,ready:false,st:'idle',sent:'',sentIds:[],prev:'browser',ro:null,auto:true,selSig:'',modelSig:'',io:null};

/* ---- pure helpers (tests/unit/modelcraft-app.test.mjs) ---- */
function modelCraftAppUrl(protocol,base){
  var p=String(protocol||'');
  if(p!=='http:'&&p!=='https:')return null;
  return String(base)+MODEL_CRAFT_APP.dir+MODEL_CRAFT_APP.page;
}
function modelCraftAppName(stem){
  var s=String(stem||'').replace(/[\\\/:*?"<>|]+/g,' ').replace(/^\s+|\s+$/g,'');
  return (s||'model')+'.stl';
}
/* a ribbon id ("act:x", "tool:x" or "export:x") to ModelCraft's own button */
function modelCraftAppSel(id){
  var s=String(id||''),i=s.indexOf(':'),kind=s.slice(0,i),v=s.slice(i+1).replace(/"/g,'');
  if(i<1||(kind!=='act'&&kind!=='tool'&&kind!=='export')||!v)return null;
  return '.mc-tools [data-'+kind+'="'+v+'"]';
}
/* the number of triangles a binary STL holds (0 for none or a short file) */
function modelCraftAppTris(b){
  var u;
  if(!b)return 0;
  u=b instanceof Uint8Array?b:new Uint8Array(b.buffer||b,b.byteOffset||0,b.byteLength);
  if(u.length<84)return 0;
  return new DataView(u.buffer,u.byteOffset,u.byteLength).getUint32(80,true);
}

/* ---- the frame ---- */
function modelCraftAppWin(){var D=A3D_MDC,w=null;try{w=D.frame&&D.frame.contentWindow;}catch(e){w=null;}return w;}
function modelCraftAppDoc(){var D=A3D_MDC,d=null;try{d=D.frame&&D.frame.contentDocument;}catch(e){d=null;}return d;}
function modelCraftAppMc(){var w=modelCraftAppWin(),p=null;try{p=w&&w.modelcraft;}catch(e){p=null;}return p||null;}
function modelCraftAppStatus(s){
  var D=A3D_MDC,n=D.el&&D.el.querySelector('.a3d-mdc-status'),h=document.getElementById('a3d-sthint');
  if(n)n.textContent=s;
  if(h&&D.open)h.textContent=String(s||'').slice(0,160);
}
function modelCraftAppTheme(){
  var sp=document.body.classList.contains('light-theme')?'paper':'model',doc=modelCraftAppDoc();
  try{window.localStorage.setItem(MODEL_CRAFT_APP.space,sp);}catch(eS){}
  if(doc&&doc.documentElement)doc.documentElement.setAttribute('data-space',sp);
}
/* ModelCraft's own STL module (io/stl.js), loaded in its page by a dynamic import there */
function modelCraftAppIo(){
  var D=A3D_MDC,w=modelCraftAppWin();
  if(D.io)return Promise.resolve(D.io);
  if(!w)return Promise.reject(new Error('ModelCraft is not open'));
  return new w.Function('u','return import(u)')(new w.URL(MODEL_CRAFT_APP.stl,w.location.href).href).then(function(m){D.io=m;return m;});
}
/* ModelCraft's model as its STL writer writes it (millimetres, Z up), or null */
function modelCraftAppModelStl(){
  var p=modelCraftAppMc();
  if(!p||!p.model)return Promise.resolve(null);
  return modelCraftAppIo().then(function(io){var r=io.exportStl(p.model,{color:false});return r&&r.bytes?r.bytes:null;},function(){return null;});
}
function modelCraftAppLoad(){
  var D=A3D_MDC,url=modelCraftAppUrl(window.location&&window.location.protocol,bimLbBase());
  D.ready=false;D.st='loading';D.io=null;
  try{if(!window.localStorage.getItem(MODEL_CRAFT_APP.hw))window.localStorage.setItem(MODEL_CRAFT_APP.hw,'off');}catch(eS){}
  modelCraftAppTheme();
  D.frame.onload=function(){
    var t0=Date.now(),wait=function(){
      var p=modelCraftAppMc(),doc=modelCraftAppDoc();
      if(p&&p.model&&doc&&doc.querySelector('.mc-tools')&&doc.querySelector('input[data-file-import]')){
        modelCraftAppIo().then(function(){
          D.ready=true;D.st='ready';modelCraftAppTheme();modelCraftAppIcons();modelCraftAppEmbed();
          modelCraftAppStatus('Model is open: its tools are on the ribbon\'s Model tab. Selected solids come in by themselves; what you model goes back in their place when you leave.');
          bimCraftDocReady('model',modelCraftAppSyncIn);bimRibCraft('model',!!A3D_MDC.open);   /* __acad3dV345: the project's work there first; __acad3dV349c: its tab only while its view is still open (it may have been left while it loaded) */
          try{var w=modelCraftAppWin();w.document.addEventListener('click',function(){setTimeout(function(){if(A3D_MDC.open)bimRibCraft('model',true);},60);},true);
            w.document.addEventListener('keyup',function(){if(A3D_MDC.open)bimRibCraft('model',true);},true);
            modelCraftAppWatch(w,doc.querySelector('.mc-tools'));}catch(eL){}
        },function(eI){D.st='failed';modelCraftAppStatus('Model did not start: its STL reader did not load ('+(eI&&eI.message?eI.message:eI)+')');});
        return;}
      if(Date.now()-t0<60000)setTimeout(wait,200);else{D.st='failed';modelCraftAppStatus('Model did not start');}
    };
    wait();
  };
  D.frame.src=url;
}
/* the ribbon follows ModelCraft's own toolbar: a tool it turns on or off (a selection made) redraws the tab */
function modelCraftAppWatch(w,bar){
  var t=0;
  if(!bar||!w.MutationObserver)return null;
  return new w.MutationObserver(function(){
    clearTimeout(t);t=setTimeout(function(){if(A3D_MDC.open)bimRibCraft('model',true);},120);
  }).observe(bar,{subtree:true,attributes:true,attributeFilter:['disabled','aria-disabled','aria-pressed','class','hidden']});
}
function modelCraftAppPress(sel){
  var doc=modelCraftAppDoc(),b=doc&&doc.querySelector(sel);
  if(b){b.click();return true;}
  return false;
}
/* the solids chosen to go: the selection's objects that have a mesh */
function modelCraftAppPicked(){
  var ids=(A3D.selSet&&A3D.selSet.length?A3D.selSet:(A3D.sel?[A3D.sel]:[])),out=[];
  A3D.objs.forEach(function(o){var m;if(!o||ids.indexOf(o.id)<0)return;m=meshOf(o);if(m&&m.v&&m.v.length&&m.f&&m.f.length)out.push({o:o,v:m.v,f:m.f,off:o.pos||[0,0,0]});});
  return out;
}
/* the selected solids to ModelCraft: an STL, imported by its own Import (a group in its model, one step of its Undo) */
function modelCraftAppSend(){
  var D=A3D_MDC,w=modelCraftAppWin(),doc=modelCraftAppDoc(),inp=doc&&doc.querySelector('input[type="file"][data-file-import]'),L,name,dt,t0;
  if(!D.ready||!w||!inp){modelCraftAppStatus('Model is not open yet.');return Promise.resolve(0);}
  L=modelCraftAppPicked();
  if(!L.length){modelCraftAppStatus('Select one or more solids first: Send model opens them in Model');return Promise.resolve(0);}
  name=modelCraftAppName(L.length===1?(L[0].o.name||bimFileStem()):bimFileStem());
  return modelCraftAppModelStl().then(function(before){
    var n0=modelCraftAppTris(before);
    try{dt=new w.DataTransfer();dt.items.add(new w.File([partCraftAppStl(L)],name,{type:'model/stl'}));inp.files=dt.files;}
    catch(eF){modelCraftAppStatus('Model could not be given the solids: '+String(eF&&eF.message||eF));return 0;}
    modelCraftAppStatus('Sending '+L.length+' solid'+(L.length===1?'':'s')+' to Model...');
    inp.dispatchEvent(new w.Event('change',{bubbles:true}));
    t0=Date.now();
    return new Promise(function(res){
      var go=function(){
        modelCraftAppModelStl().then(function(s){
          if(modelCraftAppTris(s)>n0){res(s);return;}
          if(Date.now()-t0<30000)setTimeout(go,150);else res(null);
        });
      };
      go();
    }).then(function(s){
      if(!s){modelCraftAppStatus('Model did not take the solids in time');return 0;}
      var ids=L.map(function(x){return x.o.id;});
      D.sent=name;D.sentIds=n0?D.sentIds.concat(ids.filter(function(i){return D.sentIds.indexOf(i)<0;})):ids;   /* added to a model: all go back as one */
      D.selSig=partCraftAppSig(ids.join(','));D.modelSig=partCraftAppSig(s);
      modelCraftAppStatus('In Model: '+L.length+' solid'+(L.length===1?'':'s')+' from '+name+'; they come back in place when you leave');
      hubEmit('model.changed',{block:'modelcraft',what:'solids sent'});
      return L.length;
    });
  });
}
/* ModelCraft's model into ours, in one step of Undo: in place of the solids sent and of what it brought before */
function modelCraftAppBring(){
  var D=A3D_MDC;
  if(!D.ready){modelCraftAppStatus('Model is not open yet.');return Promise.resolve(null);}
  return modelCraftAppModelStl().then(function(stl){
    var m,gone,o,lyr;
    if(!modelCraftAppTris(stl)){modelCraftAppStatus('There is nothing in Model to bring.');return null;}
    if(partCraftAppSig(stl)===D.modelSig){modelCraftAppStatus('Nothing new from Model: change the model there first');return null;}
    m=partCraftAppFromStl(stl);
    if(!m.f.length){modelCraftAppStatus('Model\'s model has no triangles to bring');return null;}
    gone=A3D.objs.filter(function(x){return x&&(x.fromModelCraft||D.sentIds.indexOf(x.id)>=0);}).map(function(x){return x.id;});
    pushUndo();
    lyr=addLayer('Model','#b8c4a8');
    o={id:'a3d-'+Date.now().toString(36)+'-'+(A3D.seq++),t:'solid',name:String((modelCraftAppMc().fileName||'').replace(/\.[^.]+$/,'')||'Model'),col:'#b8c4a8',pos:[0,0,0],mesh:m,layer:lyr.id,fromModelCraft:true};
    A3D.objs=A3D.objs.filter(function(x){return gone.indexOf(x.id)<0;});
    A3D.objs.push(o);
    D.sentIds=[o.id];D.modelSig=partCraftAppSig(stl);
    refreshTree();refreshLayers();paint();saveSoon();
    modelCraftAppStatus('In our model: '+m.f.length+' triangles from Model'+(gone.length?', in place of '+gone.length+' solid'+(gone.length===1?'':'s'):''));
    hubEmit('model.changed',{block:'modelcraft',what:'model brought',ids:[o.id]});
    return {id:o.id,triangles:m.f.length,replaced:gone.length};
  });
}
/* the two models keep in step by themselves: shown, Model gets the selected solids when the selection changed and Model
   has nothing of its own; left, a model that changed there comes back */
function modelCraftAppSyncIn(){
  var D=A3D_MDC,L;
  if(!D.auto||!D.ready)return Promise.resolve(false);
  L=modelCraftAppPicked();
  if(!L.length||partCraftAppSig(L.map(function(x){return x.o.id;}).join(','))===D.selSig)return Promise.resolve(false);
  return modelCraftAppModelStl().then(function(s){
    if(!modelCraftAppTris(s))return modelCraftAppSend().then(function(n){return n>0;});
    modelCraftAppStatus('Other solids are selected: Send model adds them to the model in Model');
    return false;
  });
}
function modelCraftAppSyncOut(){
  var D=A3D_MDC;
  if(!D.auto||!D.ready||!D.modelSig)return Promise.resolve(null);
  return modelCraftAppModelStl().then(function(s){
    if(!modelCraftAppTris(s)||partCraftAppSig(s)===D.modelSig)return null;
    return modelCraftAppBring();
  });
}
/* ModelCraft's own toolbar as the ribbon's Model tab, read from its page each time. Its buttons carry data-act (an action),
   data-tool (a drawing tool) or data-export (a file to write): the ribbon's ids are "act:<name>", "tool:<name>" and
   "export:<name>". */
function modelCraftAppModel(){
  var doc=modelCraftAppDoc(),out=[];
  if(!A3D_MDC.ready||!doc||!doc.querySelector('.mc-tools'))return null;
  [].slice.call(doc.querySelectorAll('.mc-tools .mc-tool-group')).forEach(function(g){
    var p={title:g.getAttribute('aria-label')||'',big:[],small:[]},seen={};
    if(g.hidden||g.closest('[hidden]'))return;
    var one=function(b,big){
      var a=b.getAttribute('data-act'),tl=b.getAttribute('data-tool'),ex=b.getAttribute('data-export'),
        id=a?'act:'+a:(tl?'tool:'+tl:'export:'+ex),ic=b.querySelector('i.bi'),kb=b.querySelector('kbd'),c=(b.querySelector('span')||b).cloneNode(true),lab;
      [].slice.call(c.querySelectorAll('kbd,i')).forEach(function(k){k.parentNode.removeChild(k);});
      lab=c.textContent.replace(/\s+/g,' ').replace(/^\s+|\s+$/g,'');
      if((!a&&!tl&&!ex)||seen[id])return;
      seen[id]=1;
      (big?p.big:p.small).push({id:id,label:lab||b.getAttribute('title')||id,title:(b.getAttribute('title')||lab)+(kb?' ('+kb.textContent+')':''),icon:ic?ic.outerHTML:'',
        off:b.disabled||b.getAttribute('aria-disabled')==='true',on:b.getAttribute('aria-pressed')==='true'||b.classList.contains('is-active')});
    };
    [].slice.call(g.querySelectorAll('.mc-tool-row > button.mc-tool[data-act],.mc-tool-row > button.mc-tool[data-tool]')).forEach(function(b){one(b,true);});
    [].slice.call(g.querySelectorAll('[role^="menuitem"][data-act],[role^="menuitem"][data-tool],[role^="menuitem"][data-export]')).forEach(function(b){one(b,false);});
    if(p.big.length||p.small.length)out.push(p);
  });
  return out;
}
function modelCraftAppCmd(id){
  var s=modelCraftAppSel(id);
  return s?modelCraftAppPress(s):false;
}
function modelCraftAppEmbed(){
  var doc=modelCraftAppDoc(),st;
  if(!doc||!doc.documentElement)return;
  if(!doc.getElementById('a3d-embed-css')){st=doc.createElement('style');st.id='a3d-embed-css';st.textContent='html.a3d-embedded .mc-tools{display:none!important}';doc.head.appendChild(st);}
  doc.documentElement.classList.toggle('a3d-embedded',document.body.classList.contains('a3d-ribbon'));
}
function modelCraftAppIcons(){
  var w=modelCraftAppWin(),l;
  if(document.getElementById('a3d-bi-css')||!w||!/^https?:/.test(String(w.location&&w.location.protocol)))return;
  l=document.createElement('link');l.id='a3d-bi-css';l.rel='stylesheet';
  l.href=new URL('assets/vendor/bootstrap-icons/1.13.2/bootstrap-icons.min.css',w.location.href).href;
  document.head.appendChild(l);
}
function modelCraftAppHtml(web){
  if(!web)return '<div class="a3d-rvw-bar a3d-mdc-bar" role="toolbar" aria-label="Model"><strong class="a3d-mdc-name">Model</strong>'+
    '<span class="a3d-rvw-status a3d-mdc-status" aria-live="polite">Model runs in the web version of this app (GitHub Pages, or any web server), not in a file opened from this computer: '+
    'its code is ES modules, which a browser does not load from a file. <a href="'+MODEL_CRAFT_APP.pages+'" target="_blank" rel="noopener">Open Model in the web version</a>.</span>'+
    '<button type="button" data-mdc="close">Back</button></div>';
  return '<div class="a3d-rvw-bar a3d-mdc-bar a3d-mdc-web" role="toolbar" aria-label="Model"><strong class="a3d-mdc-name">Model</strong>'+
    '<button type="button" data-mdc="send" title="Open the selected solids in Model">Send model</button>'+
    '<button type="button" data-mdc="bring" title="Bring Model\'s model into ours, in place of the solids sent">Bring back</button>'+
    '<span class="a3d-rvw-status a3d-mdc-status" aria-live="polite">Loading Model...</span>'+
    '<button type="button" data-mdc="help">Help</button><button type="button" data-mdc="settings">Settings</button>'+
    '<button type="button" data-mdc="close">Back</button></div><iframe class="a3d-mdc-frame" title="Model"></iframe>';
}
function modelCraftAppAct(a){
  if(a==='close')bimShellSetTab(A3D_MDC.prev||'browser');
  else if(a==='send')return modelCraftAppSend();
  else if(a==='bring')return modelCraftAppBring();
  else if(a==='help')return modelCraftAppPress('[data-help-open]');
  else if(a==='settings')return modelCraftAppPress('[data-settings-open]');
  return null;
}
function modelCraftAppFit(){
  var D=A3D_MDC,c=document.getElementById('a3d-canvas'),v=c&&c.parentElement,r;
  if(!D.el||!D.open||!v)return false;
  r=v.getBoundingClientRect();
  if(!(r.width>0&&r.height>0))return false;
  D.el.style.left=Math.round(r.left)+'px';D.el.style.top=Math.round(r.top)+'px';D.el.style.width=Math.round(r.width)+'px';D.el.style.height=Math.round(r.height)+'px';
  D.el.style.right='auto';D.el.style.bottom='auto';
  if(!D.ro&&window.ResizeObserver){D.ro=new ResizeObserver(function(){if(A3D_MDC.open)modelCraftAppFit();});D.ro.observe(v);}
  return true;
}
function modelCraftAppOpen(){
  var D=A3D_MDC,web=!!modelCraftAppUrl(window.location&&window.location.protocol,'x'),sh=document.getElementById('a3d-shell'),el;
  document.body.classList.add('a3d-mdcmode');
  D.open=true;
  if(sh&&document.body.classList.contains('a3d-ribbon')){sh.classList.add('collapsed');bimShellDockW();setTimeout(modelCraftAppFit,260);}
  hubEmit('mode.changed',{mode:'model'});
  bimRibCraft('model',true);
  if(D.el){D.el.style.display='';modelCraftAppTheme();modelCraftAppFit();if(!bimCraftDocStale('model'))modelCraftAppSyncIn();return Promise.resolve(true);}
  el=document.createElement('div');
  el.className='a3d-review a3d-mdc';el.setAttribute('role','dialog');el.setAttribute('aria-label','Model');
  el.innerHTML=modelCraftAppHtml(web);
  document.body.appendChild(el);
  D.el=el;
  el.addEventListener('click',function(ev){
    var b=ev.target&&ev.target.closest&&ev.target.closest('[data-mdc]'),a=b&&b.getAttribute('data-mdc');
    if(a)modelCraftAppAct(a);
  });
  if(!web)return Promise.resolve(false);
  D.frame=el.querySelector('iframe');
  modelCraftAppFit();
  window.addEventListener('resize',modelCraftAppFit);
  modelCraftAppLoad();
  return Promise.resolve(true);
}
function modelCraftAppClose(){
  var D=A3D_MDC;
  if(!D.el)return;
  bimCraftDocLeave('model',modelCraftAppSyncOut());   /* __acad3dV345: then its work is kept with the project */
  if(D.frame){D.el.style.display='none';}else{if(D.el.parentNode)D.el.parentNode.removeChild(D.el);D.el=null;}
  D.open=false;
  document.body.classList.remove('a3d-mdcmode');
  hubEmit('mode.changed',{mode:'design'});
  bimRibCraft('model',false);
}
function modelCraftAppTab(t,was){
  var D=A3D_MDC;
  if(t==='modelcraft'){if(was&&was!=='modelcraft')D.prev=was;if(!D.open)modelCraftAppOpen();}
  else if(D.open)modelCraftAppClose();
}
function modelCraftAppCommand(){bimShellSetTab(A3D_MDC.open?(A3D_MDC.prev||'browser'):'modelcraft');}
export {
  A3D_MDC, modelCraftAppAct, modelCraftAppBring, modelCraftAppCmd, modelCraftAppCommand, modelCraftAppLoad,
  modelCraftAppModel, modelCraftAppModelStl, modelCraftAppPress, modelCraftAppSend, modelCraftAppTab,
  modelCraftAppUrl
};
