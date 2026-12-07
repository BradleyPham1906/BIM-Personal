import { A3D } from '../core/state.js';
import { meshOf } from '../core/mesh-primitives.js';
import { bimMeshSignedVolume } from '../bim/section-profiles.js';
import { bimFileStem } from '../io/project-file.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { bimCraftDocLeave, bimCraftDocReady, bimCraftDocStale } from '../io/craft-docs.js';
import { bimShellDockW, bimShellSetTab } from '../ui/tool-palette.js';
import { bimWallLength } from '../views/schedules.js';
import { bimRibCraft } from '../ui/ribbon.js';
import { hubEmit } from '../hub/hub.js';

/* takeoffcraft-app.js -- V341: TAKEOFF, the whole of TakeoffCraft (getcadcraft/takeoffcraft, Apache-2.0) inside the app, as
   the Civil, CAD and Parts modes hold their sister apps. The owner, 2026-12-06 (docs/research/research-eight-apps.md D1):
   "a unified system architecture where everything talks, understand, no colliding"; TakeoffCraft first of the four, as
   the one that links to the model. Its browser edition 0.12.1 is committed, English only and under the app's name
   (runtime/takeoffcraft-app/0.13.0, tools/takeoffcraft/copy_edition.py).
   - Linked, not copied: our model's quantities go to TakeoffCraft as a quantities file (its fixedqty.js format,
     "cadcraft-quantities": app, project, and one key per quantity). Sent again, the same keys update the same rows in
     place, so a wall changed here changes its row there; the estimator's names, rates and assemblies stay.
   - Sent by themselves each time the tab is shown and the model changed; Send quantities sends them at once.
   - TakeoffCraft's own toolbar is the ribbon's Takeoff tab; its PDF and DWG takeoff, counts and estimate are its own.
   Over http(s) only: ES modules and import maps. research: docs/research/research-takeoffcraft.md. */
var TAKEOFF_CRAFT_APP={version:'0.13.0',dir:'takeoffcraft-app/0.13.0/',page:'index.html',hw:'cc-hw-share',space:'cc-space',app:'World BIM Platform',
  pages:'https://bradleypham1906.github.io/BIM-Personal/runtime/takeoffcraft-app/0.13.0/index.html'};
var A3D_TCA={open:false,el:null,frame:null,ready:false,st:'idle',sent:'',prev:'browser',ro:null,auto:true};

/* ---- pure helpers (tests/unit/takeoffcraft-app.test.mjs) ---- */
function takeoffCraftAppUrl(protocol,base){
  var p=String(protocol||'');
  if(p!=='http:'&&p!=='https:')return null;
  return String(base)+TAKEOFF_CRAFT_APP.dir+TAKEOFF_CRAFT_APP.page;
}
/* a key TakeoffCraft takes ([a-z0-9][a-z0-9:._-]{0,79}) from any text */
function takeoffCraftAppKey(s){
  var k=String(s||'').toLowerCase().replace(/[^a-z0-9:._-]+/g,'-').replace(/^[^a-z0-9]+/,'').replace(/-+$/,'');
  return (k||'item').slice(0,80);
}
function takeoffCraftAppRound(x){return Math.round(x*1000)/1000;}
/* a mesh's plan area: its faces turned up, projected on the ground (x, z) */
function takeoffCraftAppTopArea(m){
  var A=0,i,k,fc,a,b,c,ny;
  if(!m||!m.f)return 0;
  for(i=0;i<m.f.length;i++){
    fc=m.f[i];a=m.v[fc[0]];
    for(k=1;k+1<fc.length;k++){
      b=m.v[fc[k]];c=m.v[fc[k+1]];
      ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
      if(ny>0)A+=ny/2;
    }
  }
  return A;
}
function takeoffCraftAppVolume(m){return m&&m.f&&m.f.length?Math.abs(bimMeshSignedVolume(m)):0;}
/* our model's quantities as a TakeoffCraft quantities file: one key per kind and size, so sending again updates the same
   rows. Walls: area (centreline length by height), length and volume; floors and roofs: plan area and volume; ceilings:
   area; columns, beams and footings: volume and a count; doors and windows: a count by size; stairs and families: counts.
   Volumes are the solids' own (openings cut). → {format, version, app, project, made, items} */
function takeoffCraftAppQty(objs,project,made){
  var acc={},order=[],items=[],i,o,b,m,t,k,mm,nm;
  var add=function(key,name,unit,q,as){
    key=takeoffCraftAppKey(key);
    if(!acc[key]){acc[key]={key:key,name:name,unit:unit,qty:0};if(as)acc[key].as=as;order.push(key);}
    acc[key].qty+=q;
  };
  for(i=0;i<(objs||[]).length;i++){
    o=objs[i];b=o&&o.bim;
    if(!b||!b.type)continue;
    t=b.type;m=null;
    try{m=meshOf(o);}catch(eM){m=null;}
    if(t==='wall'){
      mm=Math.round((+b.thickness||0)*1000);k='wall:'+mm+'mm';nm='Walls, '+mm+' mm';
      var L=bimWallLength(b.centerline,b.closed,b.bulges);
      add(k+':area',nm+', area',"m²",L*(+b.height||0));
      add(k+':length',nm+', length','m',L);
      add(k+':volume',nm+', volume',"m³",takeoffCraftAppVolume(m));
    }else if(t==='floor'||t==='roof'){
      mm=Math.round((+b.thickness||0)*1000);k=t+(mm?':'+mm+'mm':'');nm=(t==='floor'?'Floors':'Roofs')+(mm?', '+mm+' mm':'');
      add(k+':area',nm+', area',"m²",takeoffCraftAppTopArea(m));
      add(k+':volume',nm+', volume',"m³",takeoffCraftAppVolume(m));
    }else if(t==='ceiling'){
      add('ceiling:area','Ceilings, area',"m²",takeoffCraftAppTopArea(m));
    }else if(t==='column'||t==='beam'||t==='footing'||t==='stripfooting'){
      nm={column:'Columns',beam:'Beams',footing:'Footings',stripfooting:'Strip footings'}[t];
      add(t+':volume',nm+', volume',"m³",takeoffCraftAppVolume(m));
      add(t+':count',nm,'EA',1,'count');
    }else if(t==='door'||t==='window'){
      k=Math.round((+b.width||0)*1000)+'x'+Math.round((+b.height||0)*1000);
      add(t+':'+k,(t==='door'?'Doors, ':'Windows, ')+k.replace('x',' x ')+' mm','EA',1,'count');
    }else if(t==='stair'){
      add('stair:count','Stairs','EA',1,'count');
    }else if(t==='familyInstance'){
      nm=String(b.familyName||o.name||'Family');
      add('family:'+nm,nm,'EA',1,'count');
    }
  }
  order.forEach(function(key){var it=acc[key];it.qty=it.as?Math.round(it.qty):takeoffCraftAppRound(it.qty);if(it.qty>0)items.push(it);});
  return {format:'cadcraft-quantities',version:1,app:TAKEOFF_CRAFT_APP.app,project:String(project||'Project'),
    made:String(made||new Date().toISOString()).replace(/\.\d+Z$/,'Z'),items:items};
}
/* what changes a sending: the items alone (not the time it was made) */
function takeoffCraftAppSig(q){
  var s=JSON.stringify([q.project,q.items]),h=0,i;
  for(i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;
  return s.length+':'+h;
}

/* ---- the frame ---- */
function takeoffCraftAppWin(){var D=A3D_TCA,w=null;try{w=D.frame&&D.frame.contentWindow;}catch(e){w=null;}return w;}
function takeoffCraftAppDoc(){var D=A3D_TCA,d=null;try{d=D.frame&&D.frame.contentDocument;}catch(e){d=null;}return d;}
function takeoffCraftAppTc(){var w=takeoffCraftAppWin(),p=null;try{p=w&&w.takeoffcraft;}catch(e){p=null;}return p||null;}
function takeoffCraftAppStatus(s){
  var D=A3D_TCA,n=D.el&&D.el.querySelector('.a3d-tca-status'),h=document.getElementById('a3d-sthint');
  if(n)n.textContent=s;
  if(h&&D.open)h.textContent=String(s||'').slice(0,160);
}
function takeoffCraftAppTheme(){
  var sp=document.body.classList.contains('light-theme')?'paper':'model',doc=takeoffCraftAppDoc();
  try{window.localStorage.setItem(TAKEOFF_CRAFT_APP.space,sp);}catch(eS){}
  if(doc&&doc.documentElement)doc.documentElement.setAttribute('data-space',sp);
}
function takeoffCraftAppLoad(){
  var D=A3D_TCA,url=takeoffCraftAppUrl(window.location&&window.location.protocol,bimLbBase());
  D.ready=false;D.st='loading';
  try{if(!window.localStorage.getItem(TAKEOFF_CRAFT_APP.hw))window.localStorage.setItem(TAKEOFF_CRAFT_APP.hw,'off');}catch(eS){}
  takeoffCraftAppTheme();
  D.frame.onload=function(){
    var t0=Date.now(),wait=function(){
      var p=takeoffCraftAppTc(),doc=takeoffCraftAppDoc();
      if(p&&typeof p.importQuantities==='function'&&p.quantities&&doc&&doc.querySelector('.tc-tools')){
        D.ready=true;D.st='ready';takeoffCraftAppTheme();takeoffCraftAppIcons();takeoffCraftAppEmbed();
        takeoffCraftAppStatus('Takeoff is open: its tools are on the ribbon\'s Takeoff tab. Our model\'s quantities come in by themselves and stay linked.');
        bimCraftDocReady('takeoff',takeoffCraftAppSyncIn);bimRibCraft('takeoff',!!A3D_TCA.open);   /* __acad3dV345: the project's work there first; __acad3dV349c: its tab only while its view is still open (it may have been left while it loaded) */
        try{var w=takeoffCraftAppWin();w.document.addEventListener('click',function(){setTimeout(function(){if(A3D_TCA.open)bimRibCraft('takeoff',true);},60);},true);
          w.document.addEventListener('keyup',function(){if(A3D_TCA.open)bimRibCraft('takeoff',true);},true);
          takeoffCraftAppWatch(w,doc.querySelector('.tc-tools'));}catch(eL){}
        return;}
      if(Date.now()-t0<60000)setTimeout(wait,200);else{D.st='failed';takeoffCraftAppStatus('Takeoff did not start');}
    };
    wait();
  };
  D.frame.src=url;
}
/* the ribbon follows TakeoffCraft's own toolbar: a tool it turns on or off (a plan opened, a scale set) redraws the tab */
function takeoffCraftAppWatch(w,bar){
  var t=0;
  if(!bar||!w.MutationObserver)return null;
  return new w.MutationObserver(function(){
    clearTimeout(t);t=setTimeout(function(){if(A3D_TCA.open)bimRibCraft('takeoff',true);},120);
  }).observe(bar,{subtree:true,attributes:true,attributeFilter:['disabled','aria-disabled','aria-pressed','class','hidden']});
}
function takeoffCraftAppPress(sel){
  var doc=takeoffCraftAppDoc(),b=doc&&doc.querySelector(sel);
  if(b){b.click();return true;}
  return false;
}
/* our model's quantities to TakeoffCraft: its own import of a quantities file, one Undo step there; the same keys update
   the rows they made before. → the number of quantities sent */
function takeoffCraftAppSend(){
  var D=A3D_TCA,p=takeoffCraftAppTc(),q,ok;
  if(!D.ready||!p){takeoffCraftAppStatus('Takeoff is not open yet.');return 0;}
  q=takeoffCraftAppQty(A3D.objs,bimFileStem());
  if(!q.items.length){takeoffCraftAppStatus('Our model has no walls, floors, roofs, columns, doors or windows to take off yet. PDF and DWG takeoff is on the Takeoff tab.');return 0;}
  try{ok=p.importQuantities(q,q.project+'.quantities.json');}catch(eI){ok=false;}
  if(!ok){takeoffCraftAppStatus('Takeoff did not take our quantities');return 0;}
  D.sent=takeoffCraftAppSig(q);
  takeoffCraftAppStatus('In Takeoff: '+q.items.length+' quantit'+(q.items.length===1?'y':'ies')+' from our model, linked: they update in place each time the model changes');
  hubEmit('model.changed',{block:'takeoffcraft',what:'quantities sent',n:q.items.length});
  return q.items.length;
}
/* the tab shown: the quantities sent again when the model changed since they were last sent */
function takeoffCraftAppSyncIn(){
  var D=A3D_TCA,q;
  if(!D.auto||!D.ready)return false;
  q=takeoffCraftAppQty(A3D.objs,bimFileStem());
  if(!q.items.length||takeoffCraftAppSig(q)===D.sent)return false;
  return takeoffCraftAppSend()>0;
}
/* the rows TakeoffCraft has now, with their quantities and totals */
function takeoffCraftAppRows(){
  var p=takeoffCraftAppTc();
  try{return p&&p.quantities?p.quantities():[];}catch(e){return [];}
}
/* TakeoffCraft's own toolbar as the ribbon's Takeoff tab, read from its page each time. Its buttons carry data-act (an
   action) or data-tool (a drawing tool): the ribbon's ids are "act:<name>" and "tool:<name>". */
function takeoffCraftAppModel(){
  var doc=takeoffCraftAppDoc(),out=[];
  if(!A3D_TCA.ready||!doc||!doc.querySelector('.tc-tools'))return null;
  [].slice.call(doc.querySelectorAll('.tc-tools .tc-tool-group')).forEach(function(g){
    var p={title:g.getAttribute('aria-label')||'',big:[],small:[]},seen={};
    if(g.hidden||g.closest('[hidden]'))return;
    var one=function(b,big){
      var a=b.getAttribute('data-act'),tl=b.getAttribute('data-tool'),id=a?'act:'+a:'tool:'+tl,ic=b.querySelector('i.bi'),kb=b.querySelector('kbd'),c=(b.querySelector('span')||b).cloneNode(true),lab;
      [].slice.call(c.querySelectorAll('kbd,i')).forEach(function(k){k.parentNode.removeChild(k);});
      lab=c.textContent.replace(/\s+/g,' ').replace(/^\s+|\s+$/g,'');
      if((!a&&!tl)||seen[id])return;
      seen[id]=1;
      (big?p.big:p.small).push({id:id,label:lab||b.getAttribute('title')||id,title:(b.getAttribute('title')||lab)+(kb?' ('+kb.textContent+')':''),icon:ic?ic.outerHTML:'',
        off:b.disabled||b.getAttribute('aria-disabled')==='true',on:b.getAttribute('aria-pressed')==='true'||b.classList.contains('is-active')});
    };
    [].slice.call(g.querySelectorAll('.tc-tool-row > button.tc-tool[data-act],.tc-tool-row > button.tc-tool[data-tool]')).forEach(function(b){one(b,true);});
    [].slice.call(g.querySelectorAll('[role^="menuitem"][data-act],[role^="menuitem"][data-tool]')).forEach(function(b){one(b,false);});
    if(p.big.length||p.small.length)out.push(p);
  });
  return out;
}
/* a ribbon id ("act:x" or "tool:x") to TakeoffCraft's own button */
function takeoffCraftAppSel(id){
  var s=String(id||''),i=s.indexOf(':'),kind=s.slice(0,i),v=s.slice(i+1).replace(/"/g,'');
  if(i<1||(kind!=='act'&&kind!=='tool')||!v)return null;
  return '.tc-tools [data-'+kind+'="'+v+'"]';
}
function takeoffCraftAppCmd(id){
  var s=takeoffCraftAppSel(id);
  return s?takeoffCraftAppPress(s):false;
}
function takeoffCraftAppEmbed(){
  var doc=takeoffCraftAppDoc(),st;
  if(!doc||!doc.documentElement)return;
  if(!doc.getElementById('a3d-embed-css')){st=doc.createElement('style');st.id='a3d-embed-css';st.textContent='html.a3d-embedded .tc-tools{display:none!important}';doc.head.appendChild(st);}
  doc.documentElement.classList.toggle('a3d-embedded',document.body.classList.contains('a3d-ribbon'));
}
function takeoffCraftAppIcons(){
  var w=takeoffCraftAppWin(),l;
  if(document.getElementById('a3d-bi-css')||!w||!/^https?:/.test(String(w.location&&w.location.protocol)))return;
  l=document.createElement('link');l.id='a3d-bi-css';l.rel='stylesheet';
  l.href=new URL('assets/vendor/bootstrap-icons/1.13.2/bootstrap-icons.min.css',w.location.href).href;
  document.head.appendChild(l);
}
function takeoffCraftAppHtml(web){
  if(!web)return '<div class="a3d-rvw-bar a3d-tca-bar" role="toolbar" aria-label="Takeoff"><strong class="a3d-tca-name">Takeoff</strong>'+
    '<span class="a3d-rvw-status a3d-tca-status" aria-live="polite">Takeoff runs in the web version of this app (GitHub Pages, or any web server), not in a file opened from this computer: '+
    'its code is ES modules, which a browser does not load from a file. <a href="'+TAKEOFF_CRAFT_APP.pages+'" target="_blank" rel="noopener">Open Takeoff in the web version</a>.</span>'+
    '<button type="button" data-tca="close">Back</button></div>';
  return '<div class="a3d-rvw-bar a3d-tca-bar a3d-tca-web" role="toolbar" aria-label="Takeoff"><strong class="a3d-tca-name">Takeoff</strong>'+
    '<button type="button" data-tca="send" title="Send our model\'s quantities to Takeoff: the rows they made before update in place">Send quantities</button>'+
    '<span class="a3d-rvw-status a3d-tca-status" aria-live="polite">Loading Takeoff...</span>'+
    '<button type="button" data-tca="help">Help</button><button type="button" data-tca="settings">Settings</button>'+
    '<button type="button" data-tca="close">Back</button></div><iframe class="a3d-tca-frame" title="Takeoff"></iframe>';
}
function takeoffCraftAppAct(a){
  if(a==='close')bimShellSetTab(A3D_TCA.prev||'browser');
  else if(a==='send')return takeoffCraftAppSend();
  else if(a==='help')return takeoffCraftAppPress('[data-help-open]');
  else if(a==='settings')return takeoffCraftAppPress('[data-settings-open]');
  return null;
}
function takeoffCraftAppFit(){
  var D=A3D_TCA,c=document.getElementById('a3d-canvas'),v=c&&c.parentElement,r;
  if(!D.el||!D.open||!v)return false;
  r=v.getBoundingClientRect();
  if(!(r.width>0&&r.height>0))return false;
  D.el.style.left=Math.round(r.left)+'px';D.el.style.top=Math.round(r.top)+'px';D.el.style.width=Math.round(r.width)+'px';D.el.style.height=Math.round(r.height)+'px';
  D.el.style.right='auto';D.el.style.bottom='auto';
  if(!D.ro&&window.ResizeObserver){D.ro=new ResizeObserver(function(){if(A3D_TCA.open)takeoffCraftAppFit();});D.ro.observe(v);}
  return true;
}
function takeoffCraftAppOpen(){
  var D=A3D_TCA,web=!!takeoffCraftAppUrl(window.location&&window.location.protocol,'x'),sh=document.getElementById('a3d-shell'),el;
  document.body.classList.add('a3d-tcamode');
  D.open=true;
  if(sh&&document.body.classList.contains('a3d-ribbon')){sh.classList.add('collapsed');bimShellDockW();setTimeout(takeoffCraftAppFit,260);}
  hubEmit('mode.changed',{mode:'takeoff'});
  bimRibCraft('takeoff',true);
  if(D.el){D.el.style.display='';takeoffCraftAppTheme();takeoffCraftAppFit();if(!bimCraftDocStale('takeoff'))takeoffCraftAppSyncIn();return Promise.resolve(true);}
  el=document.createElement('div');
  el.className='a3d-review a3d-tca';el.setAttribute('role','dialog');el.setAttribute('aria-label','Takeoff');
  el.innerHTML=takeoffCraftAppHtml(web);
  document.body.appendChild(el);
  D.el=el;
  el.addEventListener('click',function(ev){
    var b=ev.target&&ev.target.closest&&ev.target.closest('[data-tca]'),a=b&&b.getAttribute('data-tca');
    if(a)takeoffCraftAppAct(a);
  });
  if(!web)return Promise.resolve(false);
  D.frame=el.querySelector('iframe');
  takeoffCraftAppFit();
  window.addEventListener('resize',takeoffCraftAppFit);
  takeoffCraftAppLoad();
  return Promise.resolve(true);
}
function takeoffCraftAppClose(){
  var D=A3D_TCA;
  if(!D.el)return;
  bimCraftDocLeave('takeoff',null);   /* __acad3dV345: its work is kept with the project */
  if(D.frame){D.el.style.display='none';}else{if(D.el.parentNode)D.el.parentNode.removeChild(D.el);D.el=null;}
  D.open=false;
  document.body.classList.remove('a3d-tcamode');
  hubEmit('mode.changed',{mode:'design'});
  bimRibCraft('takeoff',false);
}
function takeoffCraftAppTab(t,was){
  var D=A3D_TCA;
  if(t==='takeoffcraft'){if(was&&was!=='takeoffcraft')D.prev=was;if(!D.open)takeoffCraftAppOpen();}
  else if(D.open)takeoffCraftAppClose();
}
function takeoffCraftAppCommand(){bimShellSetTab(A3D_TCA.open?(A3D_TCA.prev||'browser'):'takeoffcraft');}
export {
  A3D_TCA, takeoffCraftAppAct, takeoffCraftAppCmd, takeoffCraftAppCommand, takeoffCraftAppLoad,
  takeoffCraftAppModel, takeoffCraftAppPress, takeoffCraftAppRows, takeoffCraftAppSend, takeoffCraftAppTab,
  takeoffCraftAppUrl
};
