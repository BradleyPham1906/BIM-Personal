import { A3D } from '../core/state.js';
import { bimFindType } from '../bim/type-instance-params.js';
import { bimFileStem } from '../io/project-file.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { bimCraftDocLeave, bimCraftDocReady, bimCraftDocStale } from '../io/craft-docs.js';
import { bimShellDockW, bimShellSetTab } from '../ui/tool-palette.js';
import { bimMemberSection } from '../structure/analytical-model.js';
import { bimRibCraft } from '../ui/ribbon.js';
import { hubEmit } from '../hub/hub.js';

/* detailcraft-app.js -- V344: DETAIL, the whole of DetailCraft (getcadcraft/detailcraft, Apache-2.0) inside the app, as the
   Civil, CAD, Parts, Takeoff, Markup and Model modes hold their sister apps. The owner, 2026-12-06 (docs/research/
   research-eight-apps.md D1): the fourth of the four, for steel detailing (connections, plates, bolts and welds, shop
   drawings, NC1 files). Its browser edition 0.12.1 is committed, English only and under the app's name
   (runtime/detailcraft-app/0.15.1, tools/detailcraft/copy_edition.py).
   - Linked, not copied: our steel columns and beams go to DetailCraft as its members, through its own edit path (one step
     of its Undo): its catalogue size when our type is one (W, HSS, Pipe), else a profile of its own made from our
     section. Each of our members keeps the member it made there, so a changed model updates the same members in place
     and the connections detailed on them stay; one deleted here goes there too.
   - Sent by themselves each time the tab is shown and the members changed; Send members sends them at once.
   - DetailCraft's own toolbar is the ribbon's Detail tab: its connections, drawings, NC1, bill of materials and IFC.
   Over http(s) only: ES modules and import maps. research: docs/research/research-detailcraft.md. */
var DETAIL_CRAFT_APP={version:'0.15.1',dir:'detailcraft-app/0.15.1/',page:'index.html',hw:'cc-hw-share',space:'cc-space',
  profiles:'assets/apps/detailcraft/0.15.1/profiles.js',
  pages:'https://bradleypham1906.github.io/BIM-Personal/runtime/detailcraft-app/0.15.1/index.html'};
var A3D_DTC={open:false,el:null,frame:null,ready:false,st:'idle',sent:'',map:{},prev:'browser',ro:null,auto:true,prof:null};

/* ---- pure helpers (tests/unit/detailcraft-app.test.mjs) ---- */
function detailCraftAppUrl(protocol,base){
  var p=String(protocol||'');
  if(p!=='http:'&&p!=='https:')return null;
  return String(base)+DETAIL_CRAFT_APP.dir+DETAIL_CRAFT_APP.page;
}
function detailCraftAppMm(x){return Math.round(x*10000)/10;}
/* our point (metres, Y up) as DetailCraft's (millimetres, Z up): (x, y, z) is (x, -z, y), as Parts' and Model's STL */
function detailCraftAppPt(x,y,z){return [detailCraftAppMm(x),detailCraftAppMm(-z)||0,detailCraftAppMm(y)];}
/* our steel section as a DetailCraft profile of its own (its CUSTOM_KINDS, millimetres), or null for one that is not steel */
function detailCraftAppCustom(sec,label){
  var s=sec||{},mm=detailCraftAppMm,p=null,dims;
  if(s.shape==='ibeam')p={kind:'I',d:mm(s.d),bf:mm(s.bf),tw:mm(s.tw),tf:mm(s.tf),r:0};
  else if(s.shape==='channel')p={kind:'C',d:mm(s.d),bf:mm(s.bf),tw:mm(s.tw),tf:mm(s.tf)};
  else if(s.shape==='hss')p={kind:'RHS',h:mm(s.H),b:mm(s.B),t:mm(s.t)};
  else if(s.shape==='pipe')p={kind:'CHS',D:mm(s.D),t:mm(s.t)};
  if(!p)return null;
  dims=p.kind==='RHS'?[p.h,p.b,p.t]:p.kind==='CHS'?[p.D,p.t]:[p.d,p.bf,p.tw,p.tf];
  p.name=('WBP '+(label?String(label).replace(/[\u0000-\u001f]/g,'').slice(0,20)+' ':'')+p.kind+' '+dims.join('x')).slice(0,40);
  return p;
}
/* our steel columns and beams as DetailCraft members: [{key, type, name, start, end, rotation, position, profile, custom}].
   typeName(o) gives our type's name ('' for none); isCatalog(name) says whether DetailCraft's catalogue has it (the name
   it knows it by, or ''). A concrete member (a rectangle or a round) is not steel and stays out. */
function detailCraftAppMembers(objs,typeName,isCatalog){
  var out=[],i,o,b,sec,tn,cat,cu,a,c,s,top;
  for(i=0;i<(objs||[]).length;i++){
    o=objs[i];b=o&&o.bim;
    if(!b||(b.type!=='column'&&b.type!=='beam'))continue;
    sec=bimMemberSection(o);
    cu=detailCraftAppCustom(sec,'');
    if(!cu)continue;
    tn=typeName?String(typeName(o)||''):'';
    cat=tn&&isCatalog?(isCatalog(tn)||isCatalog(tn.replace(/\s+/g,''))||''):'';
    if(!cat&&tn)cu=detailCraftAppCustom(sec,tn);
    if(b.type==='column'){
      c=b.center||[0,0];
      a=detailCraftAppPt(c[0],+b.baseY||0,c[1]);s=detailCraftAppPt(c[0],(+b.baseY||0)+(+b.height||0),c[1]);
      out.push({key:o.id,type:'column',name:String(o.name||'').slice(0,40),start:a,end:s,
        rotation:Math.round(-(+b.rotation||0)*180/Math.PI*1000)/1000||0,position:'middle',profile:cat||cu.name,custom:cat?null:cu});
    }else{
      top=b.topY!=null?+b.topY:(+b.baseY||0)+(+b.depth||0);
      out.push({key:o.id,type:'beam',name:String(o.name||'').slice(0,40),start:detailCraftAppPt(b.p1[0],top,b.p1[1]),end:detailCraftAppPt(b.p2[0],top,b.p2[1]),
        rotation:0,position:'top',profile:cat||cu.name,custom:cat?null:cu});
    }
  }
  return out;
}
function detailCraftAppSig(list){
  var s=JSON.stringify(list),h=0,i;
  for(i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;
  return s.length+':'+h;
}
/* our members into DetailCraft's model, in one step of its Undo (model.change): a member made before is updated in place
   (its connections stay), a new one is added, one gone from our model is removed there. map: our id -> its member id,
   updated here. -> {added, updated, removed} */
function detailCraftAppApply(model,list,map,label){
  var r={added:0,updated:0,removed:0};
  model.change(label||'Members from our model',function(tx){
    var st=model.state,have={},prof={},keep={},k,i,m,gone=[];
    (st.members||[]).forEach(function(x){have[x.id]=1;});
    (st.profiles||[]).forEach(function(x){prof[String(x.name).toUpperCase()]=1;});
    for(i=0;i<list.length;i++){
      m=list[i];
      if(m.custom&&!prof[m.custom.name.toUpperCase()]){tx.addProfile(m.custom);prof[m.custom.name.toUpperCase()]=1;}
      keep[m.key]=1;
      if(map[m.key]&&have[map[m.key]]){tx.updateMember(map[m.key],{start:m.start,end:m.end,rotation:m.rotation,position:m.position,profile:m.profile,name:m.name});r.updated++;}
      else{map[m.key]=tx.addMember({type:m.type,profile:m.profile,start:m.start,end:m.end,rotation:m.rotation,position:m.position,name:m.name});r.added++;}
    }
    for(k in map)if(Object.prototype.hasOwnProperty.call(map,k)&&!keep[k]){if(have[map[k]])gone.push(map[k]);delete map[k];}
    if(gone.length){tx.removeMembers(gone);r.removed=gone.length;}
  });
  return r;
}

/* ---- the frame ---- */
function detailCraftAppWin(){var D=A3D_DTC,w=null;try{w=D.frame&&D.frame.contentWindow;}catch(e){w=null;}return w;}
function detailCraftAppDoc(){var D=A3D_DTC,d=null;try{d=D.frame&&D.frame.contentDocument;}catch(e){d=null;}return d;}
function detailCraftAppDc(){var w=detailCraftAppWin(),p=null;try{p=w&&w.detailcraft;}catch(e){p=null;}return p||null;}
function detailCraftAppStatus(s){
  var D=A3D_DTC,n=D.el&&D.el.querySelector('.a3d-dtc-status'),h=document.getElementById('a3d-sthint');
  if(n)n.textContent=s;
  if(h&&D.open)h.textContent=String(s||'').slice(0,160);
}
function detailCraftAppTheme(){
  var sp=document.body.classList.contains('light-theme')?'paper':'model',doc=detailCraftAppDoc();
  try{window.localStorage.setItem(DETAIL_CRAFT_APP.space,sp);}catch(eS){}
  if(doc&&doc.documentElement)doc.documentElement.setAttribute('data-space',sp);
}
/* DetailCraft's own profile catalogue (profiles.js), loaded in its page by a dynamic import there */
function detailCraftAppProfiles(){
  var D=A3D_DTC,w=detailCraftAppWin();
  if(D.prof)return Promise.resolve(D.prof);
  if(!w)return Promise.reject(new Error('DetailCraft is not open'));
  return new w.Function('u','return import(u)')(new w.URL(DETAIL_CRAFT_APP.profiles,w.location.href).href).then(function(m){D.prof=m;return m;});
}
function detailCraftAppTypeName(o){
  var b=o.bim,t=null;
  try{t=b.typeId?bimFindType(b.typeCat||b.type,b.typeId):null;}catch(e){t=null;}
  return t?t.name:'';
}
function detailCraftAppList(){
  var P=A3D_DTC.prof,isCat=function(n){var p=P&&P.getProfile?P.getProfile(n):null;return p&&p.source!=='custom'?p.name:'';};
  return detailCraftAppMembers(A3D.objs,detailCraftAppTypeName,isCat);
}
function detailCraftAppLoad(){
  var D=A3D_DTC,url=detailCraftAppUrl(window.location&&window.location.protocol,bimLbBase());
  D.ready=false;D.st='loading';D.prof=null;D.map={};D.sent='';
  try{if(!window.localStorage.getItem(DETAIL_CRAFT_APP.hw))window.localStorage.setItem(DETAIL_CRAFT_APP.hw,'off');}catch(eS){}
  detailCraftAppTheme();
  D.frame.onload=function(){
    var t0=Date.now(),wait=function(){
      var p=detailCraftAppDc(),doc=detailCraftAppDoc();
      if(p&&p.model&&typeof p.model.change==='function'&&doc&&doc.querySelector('.dc-tools')){
        detailCraftAppProfiles().then(function(){
          D.ready=true;D.st='ready';detailCraftAppTheme();detailCraftAppIcons();detailCraftAppEmbed();
          detailCraftAppStatus('Detail is open: its tools are on the ribbon\'s Detail tab. Our steel columns and beams come in by themselves and stay linked.');
          bimCraftDocReady('detail',detailCraftAppSyncIn);bimRibCraft('detail',!!A3D_DTC.open);   /* __acad3dV345: the project's work there first; __acad3dV349c: its tab only while its view is still open (it may have been left while it loaded) */
          try{var w=detailCraftAppWin();w.document.addEventListener('click',function(){setTimeout(function(){if(A3D_DTC.open)bimRibCraft('detail',true);},60);},true);
            w.document.addEventListener('keyup',function(){if(A3D_DTC.open)bimRibCraft('detail',true);},true);
            detailCraftAppWatch(w,doc.querySelector('.dc-tools'));}catch(eL){}
        },function(eI){D.st='failed';detailCraftAppStatus('Detail did not start: its profile catalogue did not load ('+(eI&&eI.message?eI.message:eI)+')');});
        return;}
      if(Date.now()-t0<60000)setTimeout(wait,200);else{D.st='failed';detailCraftAppStatus('Detail did not start');}
    };
    wait();
  };
  D.frame.src=url;
}
/* the ribbon follows DetailCraft's own toolbar: a tool it turns on or off (a member picked) redraws the tab */
function detailCraftAppWatch(w,bar){
  var t=0;
  if(!bar||!w.MutationObserver)return null;
  return new w.MutationObserver(function(){
    clearTimeout(t);t=setTimeout(function(){if(A3D_DTC.open)bimRibCraft('detail',true);},120);
  }).observe(bar,{subtree:true,attributes:true,attributeFilter:['disabled','aria-disabled','aria-pressed','class','hidden']});
}
function detailCraftAppPress(sel){
  var doc=detailCraftAppDoc(),b=doc&&doc.querySelector(sel);
  if(b){b.click();return true;}
  return false;
}
/* our steel columns and beams to DetailCraft, linked. -> the number of members sent */
function detailCraftAppSend(){
  var D=A3D_DTC,p=detailCraftAppDc(),list,r;
  if(!D.ready||!p){detailCraftAppStatus('Detail is not open yet.');return 0;}
  list=detailCraftAppList();
  if(!list.length&&!Object.keys(D.map).length){detailCraftAppStatus('Our model has no steel columns or beams yet (a W, HSS, Pipe or channel section). Detail\'s own tools are on the Detail tab.');return 0;}
  try{r=detailCraftAppApply(p.model,list,D.map,'Members from '+bimFileStem());}
  catch(eA){detailCraftAppStatus('Detail did not take our members: '+(eA&&eA.message?eA.message:eA));return 0;}
  D.sent=detailCraftAppSig(list);
  detailCraftAppStatus('In Detail: '+list.length+' member'+(list.length===1?'':'s')+' from our model ('+r.added+' new, '+r.updated+' updated'+(r.removed?', '+r.removed+' removed':'')+'); linked: they update in place, their connections kept');
  hubEmit('model.changed',{block:'detailcraft',what:'members sent',n:list.length});
  return list.length;
}
/* the tab shown: the members sent again when they changed since they were last sent */
function detailCraftAppSyncIn(){
  var D=A3D_DTC,list;
  if(!D.auto||!D.ready)return false;
  list=detailCraftAppList();
  if((!list.length&&!Object.keys(D.map).length)||detailCraftAppSig(list)===D.sent)return false;
  return detailCraftAppSend()>0;
}
/* what DetailCraft has now: its members, connections and the members made from ours */
function detailCraftAppInfo(){
  var p=detailCraftAppDc(),s=p&&p.model?p.model.state:null;
  return {members:s?s.members.length:0,connections:s?s.connections.length:0,linked:Object.keys(A3D_DTC.map).length,tool:p?p.tool:null};
}
/* DetailCraft's own toolbar as the ribbon's Detail tab, read from its page each time. Its buttons carry data-act (an
   action; its placing tools are acts named "tool:<kind>"): the ribbon's ids are "act:<name>". */
function detailCraftAppModel(){
  var doc=detailCraftAppDoc(),out=[];
  if(!A3D_DTC.ready||!doc||!doc.querySelector('.dc-tools'))return null;
  [].slice.call(doc.querySelectorAll('.dc-tools .dc-tool-group')).forEach(function(g){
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
    [].slice.call(g.querySelectorAll('.dc-tool-row > button.dc-tool[data-act],.dc-tool-row > button.dc-tool[data-tool]')).forEach(function(b){one(b,true);});
    [].slice.call(g.querySelectorAll('[role^="menuitem"][data-act],[role^="menuitem"][data-tool]')).forEach(function(b){one(b,false);});
    if(p.big.length||p.small.length)out.push(p);
  });
  return out;
}
/* a ribbon id ("act:x" or "tool:x") to DetailCraft's own button; an act may itself hold a colon ("act:tool:beam") */
function detailCraftAppSel(id){
  var s=String(id||''),i=s.indexOf(':'),kind=s.slice(0,i),v=s.slice(i+1).replace(/"/g,'');
  if(i<1||(kind!=='act'&&kind!=='tool')||!v)return null;
  return '.dc-tools [data-'+kind+'="'+v+'"]';
}
function detailCraftAppCmd(id){
  var s=detailCraftAppSel(id);
  return s?detailCraftAppPress(s):false;
}
function detailCraftAppEmbed(){
  var doc=detailCraftAppDoc(),st;
  if(!doc||!doc.documentElement)return;
  if(!doc.getElementById('a3d-embed-css')){st=doc.createElement('style');st.id='a3d-embed-css';st.textContent='html.a3d-embedded .dc-tools{display:none!important}';doc.head.appendChild(st);}
  doc.documentElement.classList.toggle('a3d-embedded',document.body.classList.contains('a3d-ribbon'));
}
function detailCraftAppIcons(){
  var w=detailCraftAppWin(),l;
  if(document.getElementById('a3d-bi-css')||!w||!/^https?:/.test(String(w.location&&w.location.protocol)))return;
  l=document.createElement('link');l.id='a3d-bi-css';l.rel='stylesheet';
  l.href=new URL('assets/vendor/bootstrap-icons/1.13.2/bootstrap-icons.min.css',w.location.href).href;
  document.head.appendChild(l);
}
function detailCraftAppHtml(web){
  if(!web)return '<div class="a3d-rvw-bar a3d-dtc-bar" role="toolbar" aria-label="Detail"><strong class="a3d-dtc-name">Detail</strong>'+
    '<span class="a3d-rvw-status a3d-dtc-status" aria-live="polite">Detail runs in the web version of this app (GitHub Pages, or any web server), not in a file opened from this computer: '+
    'its code is ES modules, which a browser does not load from a file. <a href="'+DETAIL_CRAFT_APP.pages+'" target="_blank" rel="noopener">Open Detail in the web version</a>.</span>'+
    '<button type="button" data-dtc="close">Back</button></div>';
  return '<div class="a3d-rvw-bar a3d-dtc-bar a3d-dtc-web" role="toolbar" aria-label="Detail"><strong class="a3d-dtc-name">Detail</strong>'+
    '<button type="button" data-dtc="send" title="Send our steel columns and beams to Detail: the members they made before update in place">Send members</button>'+
    '<span class="a3d-rvw-status a3d-dtc-status" aria-live="polite">Loading Detail...</span>'+
    '<button type="button" data-dtc="help">Help</button><button type="button" data-dtc="settings">Settings</button>'+
    '<button type="button" data-dtc="close">Back</button></div><iframe class="a3d-dtc-frame" title="Detail"></iframe>';
}
function detailCraftAppAct(a){
  if(a==='close')bimShellSetTab(A3D_DTC.prev||'browser');
  else if(a==='send')return detailCraftAppSend();
  else if(a==='help')return detailCraftAppPress('[data-help-open]');
  else if(a==='settings')return detailCraftAppPress('[data-settings-open]');
  return null;
}
function detailCraftAppFit(){
  var D=A3D_DTC,c=document.getElementById('a3d-canvas'),v=c&&c.parentElement,r;
  if(!D.el||!D.open||!v)return false;
  r=v.getBoundingClientRect();
  if(!(r.width>0&&r.height>0))return false;
  D.el.style.left=Math.round(r.left)+'px';D.el.style.top=Math.round(r.top)+'px';D.el.style.width=Math.round(r.width)+'px';D.el.style.height=Math.round(r.height)+'px';
  D.el.style.right='auto';D.el.style.bottom='auto';
  if(!D.ro&&window.ResizeObserver){D.ro=new ResizeObserver(function(){if(A3D_DTC.open)detailCraftAppFit();});D.ro.observe(v);}
  return true;
}
function detailCraftAppOpen(){
  var D=A3D_DTC,web=!!detailCraftAppUrl(window.location&&window.location.protocol,'x'),sh=document.getElementById('a3d-shell'),el;
  document.body.classList.add('a3d-dtcmode');
  D.open=true;
  if(sh&&document.body.classList.contains('a3d-ribbon')){sh.classList.add('collapsed');bimShellDockW();setTimeout(detailCraftAppFit,260);}
  hubEmit('mode.changed',{mode:'detail'});
  bimRibCraft('detail',true);
  if(D.el){D.el.style.display='';detailCraftAppTheme();detailCraftAppFit();if(!bimCraftDocStale('detail'))detailCraftAppSyncIn();return Promise.resolve(true);}
  el=document.createElement('div');
  el.className='a3d-review a3d-dtc';el.setAttribute('role','dialog');el.setAttribute('aria-label','Detail');
  el.innerHTML=detailCraftAppHtml(web);
  document.body.appendChild(el);
  D.el=el;
  el.addEventListener('click',function(ev){
    var b=ev.target&&ev.target.closest&&ev.target.closest('[data-dtc]'),a=b&&b.getAttribute('data-dtc');
    if(a)detailCraftAppAct(a);
  });
  if(!web)return Promise.resolve(false);
  D.frame=el.querySelector('iframe');
  detailCraftAppFit();
  window.addEventListener('resize',detailCraftAppFit);
  detailCraftAppLoad();
  return Promise.resolve(true);
}
function detailCraftAppClose(){
  var D=A3D_DTC;
  if(!D.el)return;
  bimCraftDocLeave('detail',null);   /* __acad3dV345: its work is kept with the project */
  if(D.frame){D.el.style.display='none';}else{if(D.el.parentNode)D.el.parentNode.removeChild(D.el);D.el=null;}
  D.open=false;
  document.body.classList.remove('a3d-dtcmode');
  hubEmit('mode.changed',{mode:'design'});
  bimRibCraft('detail',false);
}
function detailCraftAppTab(t,was){
  var D=A3D_DTC;
  if(t==='detailcraft'){if(was&&was!=='detailcraft')D.prev=was;if(!D.open)detailCraftAppOpen();}
  else if(D.open)detailCraftAppClose();
}
function detailCraftAppCommand(){bimShellSetTab(A3D_DTC.open?(A3D_DTC.prev||'browser'):'detailcraft');}
export {
  A3D_DTC, detailCraftAppAct, detailCraftAppCmd, detailCraftAppCommand, detailCraftAppInfo,
  detailCraftAppLoad, detailCraftAppModel, detailCraftAppPress, detailCraftAppSend, detailCraftAppSyncIn,
  detailCraftAppTab, detailCraftAppUrl
};
