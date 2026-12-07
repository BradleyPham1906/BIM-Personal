import { A3D } from '../core/state.js';
import { meshOf } from '../core/mesh-primitives.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimFileStem } from '../io/project-file.js';
import { addLayer } from '../layers/select-change.js';
import { refreshLayers } from '../layers/analysis-data-rows.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { bimCraftDocLeave, bimCraftDocReady, bimCraftDocStale } from '../io/craft-docs.js';
import { paint } from '../map/terrain-3d.js';
import { bimShellDockW, bimShellSetTab } from '../ui/tool-palette.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { bimRibCraft } from '../ui/ribbon.js';
import { hubEmit } from '../hub/hub.js';

/* partcraft-app.js -- V339: PARTS, the whole of PartCraft (getcadcraft/partcraft, Apache-2.0) inside the app, as the Civil
   and CAD modes hold their sister apps (civil/civilcraft-app.js, cad/cadcraft-app.js). The owner, 2026-12-05 ("all as
   recommended", docs/research/research-v336-gaps.md decision 8): PartCraft is the block for parts and assemblies (feature
   history and parameters, an assembly solver, GD&T drawings, CAM, sheet metal, robot export, part FEM), in a domain of its
   own, "parts"; the app's OpenCASCADE solids stay. Its browser edition 0.12.1 is committed, English only and under the
   app's name (runtime/partcraft-app/0.13.0, tools/partcraft/copy_edition.py). It runs without cross-origin isolation (its
   thread pool is used only when the page is isolated: pool.js), so GitHub Pages serves it as it is.
   - Send part: the selected solids as a binary STL (millimetres, Z up: PartCraft's own STL axes, export.js zUp), opened by
     PartCraft's own Open, whose mesh dialog is answered with its defaults (mm, Z up: drawing-export-ui.js importMesh).
   - Bring back: PartCraft's part as its own STL writer writes it (window.partcraft.exportBytes('stl')), in place of the
     solids that were sent and of what it brought before, in one step of Undo.
   - A mode of the left rail, beside BIM, Civil and CAD; on a computer, a tab of the ribbon.
   Over http(s) only: ES modules and import maps. research: docs/research/research-partcraft.md. */
var PART_CRAFT_APP={version:'0.13.0',dir:'partcraft-app/0.13.0/',page:'index.html',hw:'cc-hw-share',space:'cc-space',
  pages:'https://bradleypham1906.github.io/BIM-Personal/runtime/partcraft-app/0.13.0/index.html'};
var A3D_PCA={open:false,el:null,frame:null,ready:false,st:'idle',sent:'',sentIds:[],prev:'browser',ro:null,auto:true,selSig:'',partSig:''};

/* ---- pure helpers (tests/unit/partcraft-app.test.mjs) ---- */
function partCraftAppUrl(protocol,base){
  var p=String(protocol||'');
  if(p!=='http:'&&p!=='https:')return null;
  return String(base)+PART_CRAFT_APP.dir+PART_CRAFT_APP.page;
}
function partCraftAppName(stem){
  var s=String(stem||'').replace(/[\\\/:*?"<>|]+/g,' ').replace(/^\s+|\s+$/g,'');
  return (s||'part')+'.stl';
}
/* a short signature of bytes or a text (its length and a 32-bit hash) */
function partCraftAppSig(b){
  var h=0,i,n,u;
  if(b==null)return '';
  if(typeof b==='string'){for(i=0;i<b.length;i++)h=(h*31+b.charCodeAt(i))|0;return b.length+':'+h;}
  u=b instanceof Uint8Array?b:new Uint8Array(b.buffer||b,b.byteOffset||0,b.byteLength);
  n=u.length;for(i=0;i<n;i++)h=(h*31+u[i])|0;
  return n+':'+h;
}
/* our solids as one binary STL in PartCraft's axes: our metres, Y up (x, y, z) are its millimetres, Z up (x, -z, y);
   items [{v, f, off}], faces of more than three corners as fans */
function partCraftAppStl(items){
  var T=[],i,j,k,it,f,dv,buf,o,p,q;
  for(i=0;i<(items||[]).length;i++){
    it=items[i];
    for(j=0;j<it.f.length;j++){f=it.f[j];if(f.length<3)continue;for(k=2;k<f.length;k++)T.push([it.v[f[0]],it.v[f[k-1]],it.v[f[k]],it.off||[0,0,0]]);}
  }
  buf=new ArrayBuffer(84+50*T.length);dv=new DataView(buf);
  dv.setUint32(80,T.length,true);
  for(i=0;i<T.length;i++){
    o=84+i*50+12;
    for(j=0;j<3;j++){p=T[i][j];q=T[i][3];
      dv.setFloat32(o+j*12,(p[0]+q[0])*1000,true);dv.setFloat32(o+j*12+4,-(p[2]+q[2])*1000,true);dv.setFloat32(o+j*12+8,(p[1]+q[1])*1000,true);}
  }
  return buf;
}
/* PartCraft's binary STL (millimetres, Z up) as our mesh (metres, Y up), its corners welded: {v, f} */
function partCraftAppFromStl(buf){
  var b=buf instanceof ArrayBuffer?buf:buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),dv,n,i,j,o,x,y,z,key,ix={},v=[],f=[],tri;
  if(b.byteLength<84)return {v:v,f:f};
  dv=new DataView(b);n=dv.getUint32(80,true);
  if(84+n*50>b.byteLength)return {v:v,f:f};
  for(i=0;i<n;i++){
    tri=[];
    for(j=0;j<3;j++){
      o=84+i*50+12+j*12;x=dv.getFloat32(o,true)/1000;y=dv.getFloat32(o+8,true)/1000;z=-dv.getFloat32(o+4,true)/1000;
      key=Math.round(x*1e6)+','+Math.round(y*1e6)+','+Math.round(z*1e6);
      if(ix[key]===undefined){ix[key]=v.length;v.push([x,y,z]);}
      tri.push(ix[key]);
    }
    if(tri[0]!==tri[1]&&tri[1]!==tri[2]&&tri[0]!==tri[2])f.push(tri);
  }
  return {v:v,f:f};
}

/* ---- the frame ---- */
function partCraftAppWin(){var D=A3D_PCA,w=null;try{w=D.frame&&D.frame.contentWindow;}catch(e){w=null;}return w;}
function partCraftAppDoc(){var D=A3D_PCA,d=null;try{d=D.frame&&D.frame.contentDocument;}catch(e){d=null;}return d;}
function partCraftAppPc(){var w=partCraftAppWin(),p=null;try{p=w&&w.partcraft;}catch(e){p=null;}return p||null;}
function partCraftAppStatus(s){
  var D=A3D_PCA,n=D.el&&D.el.querySelector('.a3d-pca-status'),h=document.getElementById('a3d-sthint');
  if(n)n.textContent=s;
  if(h&&D.open)h.textContent=String(s||'').slice(0,160);
}
function partCraftAppTheme(){
  var sp=document.body.classList.contains('light-theme')?'paper':'model',doc=partCraftAppDoc();
  try{window.localStorage.setItem(PART_CRAFT_APP.space,sp);}catch(eS){}
  if(doc&&doc.documentElement)doc.documentElement.setAttribute('data-space',sp);
}
/* has PartCraft's part nothing of its own (no feature) */
function partCraftAppEmpty(){
  var p=partCraftAppPc();
  try{return !(p&&p.part&&p.part.features&&p.part.features.length);}catch(e){return true;}
}
/* the part's mesh as PartCraft's STL writer writes it, or null when it has none */
function partCraftAppPartStl(){
  var p=partCraftAppPc();
  try{return p&&p.regen&&p.regen.mesh?p.exportBytes('stl'):null;}catch(e){return null;}
}
/* the solids chosen to go: the selection's objects that have a mesh */
function partCraftAppPicked(){
  var ids=(A3D.selSet&&A3D.selSet.length?A3D.selSet:(A3D.sel?[A3D.sel]:[])),out=[];
  A3D.objs.forEach(function(o){var m;if(!o||ids.indexOf(o.id)<0)return;m=meshOf(o);if(m&&m.v&&m.v.length&&m.f&&m.f.length)out.push({o:o,v:m.v,f:m.f,off:o.pos||[0,0,0]});});
  return out;
}
function partCraftAppLoad(){
  var D=A3D_PCA,url=partCraftAppUrl(window.location&&window.location.protocol,bimLbBase());
  D.ready=false;D.st='loading';
  try{if(!window.localStorage.getItem(PART_CRAFT_APP.hw))window.localStorage.setItem(PART_CRAFT_APP.hw,'off');}catch(eS){}
  partCraftAppTheme();
  D.frame.onload=function(){
    var t0=Date.now(),wait=function(){
      var p=partCraftAppPc();
      if(p&&p.part&&p.exportBytes){D.ready=true;D.st='ready';partCraftAppTheme();partCraftAppIcons();partCraftAppEmbed();
        partCraftAppStatus('Parts is open: its tools are on the ribbon\'s Parts tab. Selected solids come in by themselves; the part goes back in their place when you leave.');
        bimCraftDocReady('parts',partCraftAppSyncIn);bimRibCraft('parts',!!A3D_PCA.open);   /* __acad3dV345: the project's work there first; __acad3dV349c: its tab only while its view is still open (it may have been left while it loaded) */
        try{var w=partCraftAppWin();w.document.addEventListener('click',function(){setTimeout(function(){if(A3D_PCA.open)bimRibCraft('parts',true);},60);},true);
          w.document.addEventListener('keyup',function(){if(A3D_PCA.open)bimRibCraft('parts',true);},true);}catch(eL){}
        return;}
      if(Date.now()-t0<60000)setTimeout(wait,200);else{D.st='failed';partCraftAppStatus('Parts did not start');}
    };
    wait();
  };
  D.frame.src=url;
}
function partCraftAppPress(sel){
  var doc=partCraftAppDoc(),b=doc&&doc.querySelector(sel);
  if(b){b.click();return true;}
  return false;
}
/* the selected solids to PartCraft: an STL, opened by its own Open; its mesh dialog answered with its defaults (mm, Z up),
   as a new part when it has none, added to it when it has */
function partCraftAppSend(){
  var D=A3D_PCA,w=partCraftAppWin(),doc=partCraftAppDoc(),inp=doc&&doc.querySelector('input[type="file"][data-file]'),L,name,dt,t0,was=partCraftAppEmpty();
  if(!D.ready||!w||!inp){partCraftAppStatus('Parts is not open yet.');return Promise.resolve(0);}
  L=partCraftAppPicked();
  if(!L.length){partCraftAppStatus('Select one or more solids first: Send part opens them in Parts');return Promise.resolve(0);}
  name=partCraftAppName(L.length===1?(L[0].o.name||bimFileStem()):bimFileStem());
  try{dt=new w.DataTransfer();dt.items.add(new w.File([partCraftAppStl(L)],name,{type:'model/stl'}));inp.files=dt.files;}
  catch(eF){partCraftAppStatus('Parts could not be given the solids: '+String(eF&&eF.message||eF));return Promise.resolve(0);}
  partCraftAppStatus('Sending '+L.length+' solid'+(L.length===1?'':'s')+' to Parts...');
  inp.dispatchEvent(new w.Event('change',{bubbles:true}));
  t0=Date.now();
  return new Promise(function(res){
    var go=function(){
      var dlg=doc.querySelector('[data-mesh-import]'),box=dlg&&dlg.closest('dialog,[role="dialog"]'),ok=box&&box.querySelector('.pc-btn.is-primary');
      if(ok&&dlg.querySelector('[data-mesh-closed="1"]')){ok.click();setTimeout(function(){wait2();},50);return;}
      if(ok&&dlg.querySelector('[data-mesh-closed="0"]')){ok.click();res('open');return;}
      if(Date.now()-t0<30000)setTimeout(go,120);else res('late');
    },wait2=function(){
      var s=partCraftAppPartStl();
      if(s&&!partCraftAppEmpty()){res('ok');return;}
      if(Date.now()-t0<30000)setTimeout(wait2,150);else res('late');
    };
    go();
  }).then(function(r){
    if(r==='open'){partCraftAppStatus('Parts takes closed solids only: the selection is not closed');return 0;}
    if(r!=='ok'){partCraftAppStatus('Parts did not open the solids in time');return 0;}
    var ids=L.map(function(x){return x.o.id;});
    D.sent=name;D.sentIds=was?ids:D.sentIds.concat(ids.filter(function(i){return D.sentIds.indexOf(i)<0;}));   /* added to a part: both go back as one */
    D.selSig=partCraftAppSig(ids.join(','));D.partSig=partCraftAppSig(partCraftAppPartStl());
    partCraftAppStatus('In Parts: '+L.length+' solid'+(L.length===1?'':'s')+' from '+name);
    hubEmit('model.changed',{block:'partcraft',what:'solids sent'});
    return L.length;
  });
}
/* PartCraft's part into our model, in one step of Undo: in place of the solids sent and of what it brought before */
function partCraftAppBring(){
  var D=A3D_PCA,stl=partCraftAppPartStl(),m,gone,o,lyr;
  if(!D.ready||!stl){partCraftAppStatus('There is no part in Parts to bring.');return Promise.resolve(null);}
  if(partCraftAppSig(stl)===D.partSig){partCraftAppStatus('Nothing new from Parts: change the part there first');return Promise.resolve(null);}
  m=partCraftAppFromStl(stl);
  if(!m.f.length){partCraftAppStatus('The part has no triangles to bring');return Promise.resolve(null);}
  gone=A3D.objs.filter(function(x){return x&&(x.fromPart||D.sentIds.indexOf(x.id)>=0);}).map(function(x){return x.id;});
  pushUndo();
  lyr=addLayer('Parts','#9db4c8');
  o={id:'a3d-'+Date.now().toString(36)+'-'+(A3D.seq++),t:'solid',name:String((partCraftAppPc().part||{}).name||'Part'),col:'#9db4c8',pos:[0,0,0],mesh:m,layer:lyr.id,fromPart:true};
  A3D.objs=A3D.objs.filter(function(x){return gone.indexOf(x.id)<0;});
  A3D.objs.push(o);
  D.sentIds=[o.id];D.partSig=partCraftAppSig(stl);
  refreshTree();refreshLayers();paint();saveSoon();
  partCraftAppStatus('In our model: the part, '+m.f.length+' triangles'+(gone.length?', in place of '+gone.length+' solid'+(gone.length===1?'':'s'):''));
  hubEmit('model.changed',{block:'partcraft',what:'part brought',ids:[o.id]});
  return Promise.resolve({id:o.id,triangles:m.f.length,replaced:gone.length});
}
/* the two models keep in step by themselves: shown, Parts gets the selected solids when the selection changed and Parts has
   no part of its own; left, a part that changed comes back */
function partCraftAppSyncIn(){
  var D=A3D_PCA,L;
  if(!D.auto||!D.ready)return false;
  L=partCraftAppPicked();
  if(!L.length||partCraftAppSig(L.map(function(x){return x.o.id;}).join(','))===D.selSig)return false;
  if(partCraftAppEmpty()){partCraftAppSend();return true;}
  partCraftAppStatus('Other solids are selected: Send part adds them to the part in Parts');
  return false;
}
function partCraftAppSyncOut(){
  var D=A3D_PCA,stl;
  if(!D.auto||!D.ready)return Promise.resolve(null);
  stl=partCraftAppPartStl();
  if(!stl||partCraftAppSig(stl)===D.partSig)return Promise.resolve(null);
  return partCraftAppBring();
}
/* PartCraft's own toolbar as the ribbon's Parts tab, read from its page each time (as Civil's and CAD's) */
function partCraftAppModel(){
  var doc=partCraftAppDoc(),out=[];
  if(!A3D_PCA.ready||!doc||!doc.querySelector('.pc-tools'))return null;
  [].slice.call(doc.querySelectorAll('.pc-tools .pc-tool-group')).forEach(function(g){
    var p={title:g.getAttribute('aria-label')||'',big:[],small:[]},seen={};
    if(g.hidden||g.closest('[hidden]'))return;
    var one=function(b,big){
      var cmd=b.getAttribute('data-cmd'),ic=b.querySelector('i.bi'),kb=b.querySelector('kbd'),c=(b.querySelector('span')||b).cloneNode(true),lab;
      [].slice.call(c.querySelectorAll('kbd')).forEach(function(k){k.parentNode.removeChild(k);});
      lab=c.textContent.replace(/\s+/g,' ').replace(/^\s+|\s+$/g,'');
      if(!cmd||seen[cmd])return;
      seen[cmd]=1;
      (big?p.big:p.small).push({id:cmd,label:lab||b.getAttribute('title')||cmd,title:(b.getAttribute('title')||lab)+(kb?' ('+kb.textContent+')':''),icon:ic?ic.outerHTML:'',
        off:b.disabled||b.getAttribute('aria-disabled')==='true',on:b.getAttribute('aria-pressed')==='true'||b.getAttribute('aria-checked')==='true'});
    };
    [].slice.call(g.querySelectorAll('.pc-tool-row > button.pc-tool[data-cmd]')).forEach(function(b){one(b,true);});
    [].slice.call(g.querySelectorAll('[role^="menuitem"][data-cmd]')).forEach(function(b){one(b,false);});
    if(p.big.length||p.small.length)out.push(p);
  });
  return out;
}
function partCraftAppCmd(cmd){
  return partCraftAppPress('.pc-tools [data-cmd="'+String(cmd).replace(/"/g,'')+'"]');
}
function partCraftAppEmbed(){
  var doc=partCraftAppDoc(),st;
  if(!doc||!doc.documentElement)return;
  if(!doc.getElementById('a3d-embed-css')){st=doc.createElement('style');st.id='a3d-embed-css';st.textContent='html.a3d-embedded .pc-tools{display:none!important}';doc.head.appendChild(st);}
  doc.documentElement.classList.toggle('a3d-embedded',document.body.classList.contains('a3d-ribbon'));
}
function partCraftAppIcons(){
  var w=partCraftAppWin(),l;
  if(document.getElementById('a3d-bi-css')||!w||!/^https?:/.test(String(w.location&&w.location.protocol)))return;
  l=document.createElement('link');l.id='a3d-bi-css';l.rel='stylesheet';
  l.href=new URL('assets/vendor/bootstrap-icons/1.13.2/bootstrap-icons.min.css',w.location.href).href;
  document.head.appendChild(l);
}
function partCraftAppHtml(web){
  if(!web)return '<div class="a3d-rvw-bar a3d-pca-bar" role="toolbar" aria-label="Parts"><strong class="a3d-pca-name">Parts</strong>'+
    '<span class="a3d-rvw-status a3d-pca-status" aria-live="polite">Parts runs in the web version of this app (GitHub Pages, or any web server), not in a file opened from this computer: '+
    'its code is ES modules, which a browser does not load from a file. <a href="'+PART_CRAFT_APP.pages+'" target="_blank" rel="noopener">Open Parts in the web version</a>.</span>'+
    '<button type="button" data-pca="close">Back</button></div>';
  return '<div class="a3d-rvw-bar a3d-pca-bar a3d-pca-web" role="toolbar" aria-label="Parts"><strong class="a3d-pca-name">Parts</strong>'+
    '<button type="button" data-pca="send" title="Open the selected solids in Parts">Send part</button>'+
    '<button type="button" data-pca="bring" title="Bring the part into our model, in place of the solids sent">Bring back</button>'+
    '<span class="a3d-rvw-status a3d-pca-status" aria-live="polite">Loading Parts...</span>'+
    '<button type="button" data-pca="help">Help</button><button type="button" data-pca="settings">Settings</button>'+
    '<button type="button" data-pca="close">Back</button></div><iframe class="a3d-pca-frame" title="Parts"></iframe>';
}
function partCraftAppAct(a){
  if(a==='close')bimShellSetTab(A3D_PCA.prev||'browser');
  else if(a==='send')return partCraftAppSend();
  else if(a==='bring')return partCraftAppBring();
  else if(a==='help')return partCraftAppPress('[data-help-open]');
  else if(a==='settings')return partCraftAppPress('[data-settings-open]');
  return null;
}
function partCraftAppFit(){
  var D=A3D_PCA,c=document.getElementById('a3d-canvas'),v=c&&c.parentElement,r;
  if(!D.el||!D.open||!v)return false;
  r=v.getBoundingClientRect();
  if(!(r.width>0&&r.height>0))return false;
  D.el.style.left=Math.round(r.left)+'px';D.el.style.top=Math.round(r.top)+'px';D.el.style.width=Math.round(r.width)+'px';D.el.style.height=Math.round(r.height)+'px';
  D.el.style.right='auto';D.el.style.bottom='auto';
  if(!D.ro&&window.ResizeObserver){D.ro=new ResizeObserver(function(){if(A3D_PCA.open)partCraftAppFit();});D.ro.observe(v);}
  return true;
}
function partCraftAppOpen(){
  var D=A3D_PCA,web=!!partCraftAppUrl(window.location&&window.location.protocol,'x'),sh=document.getElementById('a3d-shell'),el;
  document.body.classList.add('a3d-pcamode');
  D.open=true;
  if(sh&&document.body.classList.contains('a3d-ribbon')){sh.classList.add('collapsed');bimShellDockW();setTimeout(partCraftAppFit,260);}
  hubEmit('mode.changed',{mode:'parts'});
  bimRibCraft('parts',true);
  if(D.el){D.el.style.display='';partCraftAppTheme();partCraftAppFit();if(!bimCraftDocStale('parts'))partCraftAppSyncIn();return Promise.resolve(true);}
  el=document.createElement('div');
  el.className='a3d-review a3d-pca';el.setAttribute('role','dialog');el.setAttribute('aria-label','Parts');
  el.innerHTML=partCraftAppHtml(web);
  document.body.appendChild(el);
  D.el=el;
  el.addEventListener('click',function(ev){
    var b=ev.target&&ev.target.closest&&ev.target.closest('[data-pca]'),a=b&&b.getAttribute('data-pca');
    if(a)partCraftAppAct(a);
  });
  if(!web)return Promise.resolve(false);
  D.frame=el.querySelector('iframe');
  partCraftAppFit();
  window.addEventListener('resize',partCraftAppFit);
  partCraftAppLoad();
  return Promise.resolve(true);
}
function partCraftAppClose(){
  var D=A3D_PCA;
  if(!D.el)return;
  bimCraftDocLeave('parts',partCraftAppSyncOut());   /* __acad3dV345: then its work is kept with the project */
  if(D.frame){D.el.style.display='none';}else{if(D.el.parentNode)D.el.parentNode.removeChild(D.el);D.el=null;}
  D.open=false;
  document.body.classList.remove('a3d-pcamode');
  hubEmit('mode.changed',{mode:'design'});
  bimRibCraft('parts',false);
}
function partCraftAppTab(t,was){
  var D=A3D_PCA;
  if(t==='partcraft'){if(was&&was!=='partcraft')D.prev=was;if(!D.open)partCraftAppOpen();}
  else if(D.open)partCraftAppClose();
}
function partCraftAppCommand(){bimShellSetTab(A3D_PCA.open?(A3D_PCA.prev||'browser'):'partcraft');}
export {
  A3D_PCA, partCraftAppAct, partCraftAppBring, partCraftAppCmd, partCraftAppCommand, partCraftAppFromStl,
  partCraftAppLoad, partCraftAppModel, partCraftAppPartStl, partCraftAppPress, partCraftAppSend,
  partCraftAppSig, partCraftAppStl, partCraftAppTab, partCraftAppUrl
};
