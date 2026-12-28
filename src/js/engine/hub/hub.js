import { a3dToast } from '../core/app-util.js';
import { bimEndSketch } from '../drawing/command-ending.js';
import { A3D_BCA } from '../bim/bimcraft-app.js';
import { bimBprGo } from '../bim/bim-press.js';
import { A3D_CCA, civilCraftAppPress, civilCraftAppUrl } from '../civil/civilcraft-app.js';
import { A3D_KCA, cadCraftAppPress, cadCraftAppUrl } from '../cad/cadcraft-app.js';
import { A3D_PCA, partCraftAppPress, partCraftAppUrl } from '../parts/partcraft-app.js';
import { A3D_TCA, takeoffCraftAppPress, takeoffCraftAppUrl } from '../takeoff/takeoffcraft-app.js';
import { A3D_MCA, markupCraftAppPress, markupCraftAppUrl } from '../markup/markupcraft-app.js';
import { A3D_MDC, modelCraftAppPress, modelCraftAppUrl } from '../model/modelcraft-app.js';
import { A3D_DTC, detailCraftAppPress, detailCraftAppUrl } from '../detail/detailcraft-app.js';
import { bimShellSetTab } from '../ui/tool-palette.js';
import { HUB_MANIFESTS, HUB_WINNERS } from './manifests.js';

/* hub.js -- V326: the hub between the platform and its blocks. The owner, 2026-11-30: "our platform is like a playground,
   and these repo app (BIMcraft and that open) are like lego blocks. the playground must be able to accommodate the lego
   blocks and must not have anything duplicate ... a router? a pipeline? ... parts that works together and not collide.
   and communicate with each other too." docs/research/plan-block-architecture.md has the design.
   - The registry: each block (the app's engine, BimCraft, That Open, any later one) provides capabilities, named
     ("measure.length"), in a domain ("site": the app's own model and map; "building": the IFC building; "any").
   - The winners: one provider per capability and domain, the owner's choice (hub/manifests.js HUB_WINNERS), changed
     per browser with hubChoose; a capability with two or more providers in one domain is a collision (hubCollisions).
   - The router: hubRun(cap) runs the winner for the domain in use (the BIM mode open: "building"; else "site").
   - The event bus: hubOn / hubEmit, so blocks hear each other (selection, model, view, level) without calling them. */
var A3D_HUB={prov:{},win:{},on:{},key:'a3dHubWinners',sel:'',level:null};

/* ---- pure (tests/unit/hub.test.mjs) ---- */
/* the providers of a manifest list grouped as {cap: {domain: [block, ...]}} */
function hubIndex(list){
  var out={};
  (list||[]).forEach(function(m){
    var c=out[m.cap]||(out[m.cap]={}),d=m.domain||'any';
    (c[d]||(c[d]=[])).indexOf(m.block)<0&&c[d].push(m.block);
  });
  return out;
}
/* every capability that more than one block provides in one domain (an "any" provider collides in every domain) */
function hubCollisions(list){
  var ix=hubIndex(list),out=[];
  Object.keys(ix).sort().forEach(function(cap){
    var d=ix[cap],anyB=d.any||[];
    Object.keys(d).forEach(function(dom){
      var bs=dom==='any'?d.any:d[dom].concat(anyB.filter(function(b){return d[dom].indexOf(b)<0;}));
      if(bs.length>1)out.push({cap:cap,domain:dom,blocks:bs.slice()});
    });
  });
  return out;
}
/* every capability more than one block provides, in any domains: what the owner looks at to retire duplicates */
function hubOverlaps(list){
  var ix=hubIndex(list),out=[];
  Object.keys(ix).sort().forEach(function(cap){
    var by={};Object.keys(ix[cap]).forEach(function(d){ix[cap][d].forEach(function(b){(by[b]||(by[b]=[])).push(d);});});
    if(Object.keys(by).length>1)out.push({cap:cap,blocks:by});
  });
  return out;
}
/* __acad3dV328: the app's ribbon model with every block's own tools that name a place in it (a manifest line's ribbon:
   {tab, panel}), outside the building (the BIM mode has BimCraft's ribbon); each tool runs by the hub ("hub:<cap>@<domain>") */
function hubRibbonModel(model,list,crafts){
  /* __acad3dV337c: each sister app's own tab, after the app's (HUB_CRAFTS) */
  (crafts||[]).forEach(function(c){
    var i;for(i=0;i<model.length;i++)if(model[i].id===c.id)return;
    model.push({id:c.id,name:c.name,panels:[],craft:c});
  });
  (list||[]).forEach(function(m){
    if(!m.ribbon||m.block==='app'||m.domain==='building')return;
    var t=null,p=null,i;
    for(i=0;i<model.length;i++)if(model[i].id===m.ribbon.tab){t=model[i];break;}
    if(!t)return;
    for(i=0;i<t.panels.length;i++)if(t.panels[i].title===m.ribbon.panel){p=t.panels[i];break;}
    if(!p){p={title:m.ribbon.panel,big:[],small:[]};t.panels.push(p);}
    p.big.push({id:'hub:'+m.cap+'@'+m.domain,label:m.label,icon:'',off:false,title:m.label+' ('+m.block+')'});
  });
  return model;
}
/* who runs cap in domain: the winner chosen, if it provides it there; else the only provider; else null (a collision
   with no choice made runs nothing rather than a guess) */
function hubPick(list,winners,cap,domain){
  var ix=hubIndex(list),d=ix[cap];
  if(!d)return null;
  var here=(d[domain]||[]).concat((d.any||[]).filter(function(b){return (d[domain]||[]).indexOf(b)<0;}));
  if(!here.length)return null;
  var w=winners&&(winners[cap+'@'+domain]||winners[cap]);
  if(w&&here.indexOf(w)>=0)return w;
  return here.length===1?here[0]:null;
}

/* ---- the live hub ---- */
function hubList(){return HUB_MANIFESTS;}
function hubWinners(){
  var o={},k,s=null;for(k in HUB_WINNERS)o[k]=HUB_WINNERS[k];
  try{s=JSON.parse(localStorage.getItem(A3D_HUB.key)||'null');}catch(e){s=null;}
  if(s&&typeof s==='object')for(k in s)o[k]=s[k];
  return o;
}
function hubChoose(cap,domain,block){
  var s={};try{s=JSON.parse(localStorage.getItem(A3D_HUB.key)||'{}')||{};}catch(e){s={};}
  if(block)s[cap+'@'+domain]=block;else delete s[cap+'@'+domain];
  try{localStorage.setItem(A3D_HUB.key,JSON.stringify(s));}catch(e2){}
  hubEmit('hub.winners',{cap:cap,domain:domain,block:block});
  return hubWinners();
}
function hubDomain(){
  if(typeof A3D_BCA!=='undefined'&&A3D_BCA.open)return 'building';
  if(typeof A3D_CCA!=='undefined'&&A3D_CCA.open)return 'civil';   /* __acad3dV337 */
  if(typeof A3D_KCA!=='undefined'&&A3D_KCA.open)return 'cad';   /* __acad3dV338 */
  if(typeof A3D_PCA!=='undefined'&&A3D_PCA.open)return 'parts';   /* __acad3dV339 */
  if(typeof A3D_TCA!=='undefined'&&A3D_TCA.open)return 'takeoff';   /* __acad3dV341 */
  if(typeof A3D_MCA!=='undefined'&&A3D_MCA.open)return 'markup';   /* __acad3dV342 */
  if(typeof A3D_MDC!=='undefined'&&A3D_MDC.open)return 'model';   /* __acad3dV343 */
  if(typeof A3D_DTC!=='undefined'&&A3D_DTC.open)return 'detail';   /* __acad3dV344 */
  return 'site';
}
/* a block's way to run its capability: a command of the app's map, a tool of BimCraft's page, or That Open's Review */
function hubProvider(block,cap){
  var i,m,L=hubList();
  for(i=0;i<L.length;i++){m=L[i];if(m.block===block&&m.cap===cap)return m;}
  return null;
}
function hubRun(cap,domain){
  domain=domain||hubDomain();
  var b=hubPick(hubList(),hubWinners(),cap,domain),m=b&&hubProvider(b,cap),ok=false;
  if(!m){a3dToast(cap+': '+(b?'no way to run it':'more than one block does it here and none is chosen'));return false;}
  try{
    if(m.cmd)ok=!!window.__a3dRunCmd&&window.__a3dRunCmd(m.cmd)!==false;
    else if(m.press&&hubCraftApi(b))ok=hubCraftPress(b,m.press);   /* __acad3dV337c: the sister app's mode opened first, its tool when it is ready */
    else if(m.press)ok=bimBprGo({label:m.label||cap,sel:m.press,tab:m.tab});   /* __acad3dV373 */
  }catch(e){console.warn('[BIM] Hub: '+cap+' by '+b,e);a3dToast(cap+' could not run');}
  hubEmit('hub.ran',{cap:cap,domain:domain,block:b,ok:ok});
  return ok;
}
/* __acad3dV337c: a CivilCraft tool from the app's ribbon: its mode is opened (its tab) if it is not, then the tool is
   pressed in its page once that is ready; true when it was pressed or is on its way */
/* __acad3dV338: each sister app's mode, by its block: its state, its press, its address, its rail tab and its name */
function hubCraftApi(block){
  if(block==='civilcraft')return {st:A3D_CCA,press:civilCraftAppPress,url:civilCraftAppUrl,rail:'civilcraft',name:'Civil'};
  if(block==='cadcraft')return {st:A3D_KCA,press:cadCraftAppPress,url:cadCraftAppUrl,rail:'cadcraft',name:'CAD'};
  if(block==='partcraft')return {st:A3D_PCA,press:partCraftAppPress,url:partCraftAppUrl,rail:'partcraft',name:'Parts'};
  if(block==='takeoffcraft')return {st:A3D_TCA,press:takeoffCraftAppPress,url:takeoffCraftAppUrl,rail:'takeoffcraft',name:'Takeoff'};
  if(block==='markupcraft')return {st:A3D_MCA,press:markupCraftAppPress,url:markupCraftAppUrl,rail:'markupcraft',name:'Markup'};
  if(block==='modelcraft')return {st:A3D_MDC,press:modelCraftAppPress,url:modelCraftAppUrl,rail:'modelcraft',name:'Model'};
  if(block==='detailcraft')return {st:A3D_DTC,press:detailCraftAppPress,url:detailCraftAppUrl,rail:'detailcraft',name:'Detail'};
  return null;
}
function hubCraftPress(block,sel){
  var a=hubCraftApi(block);
  if(!a)return false;
  if(a.st.open&&a.st.ready)return a.press(sel);
  if(!a.st.open)bimShellSetTab(a.rail);
  var t0=Date.now(),go=function(){
    if(a.st.ready){a.press(sel);return;}
    if(Date.now()-t0<60000)setTimeout(go,250);else a3dToast(a.name+' did not open in time');
  };
  setTimeout(go,0);
  return true;
}
function hubCivilPress(sel){return hubCraftPress('civilcraft',sel);}
/* __acad3dV327: an app action whose capability belongs to another block (D2): the app's building tools open the BIM
   mode and start BimCraft's own tool there, on the project's building; true when it was handed off */
function hubHandOff(act,cmd){
  var i,m=null,L=hubList(),b,p;
  for(i=0;i<L.length;i++)if(L[i].block==='app'&&(act?L[i].act===act:(L[i].cmds||[]).indexOf(cmd)>=0)){m=L[i];break;}
  if(!m)return false;
  b=hubPick(L,hubWinners(),m.cap,m.domain);
  if(!b||b==='app')return false;
  p=hubProvider(b,m.cap);
  /* __acad3dV337b: a civil tool goes to CivilCraft: the Civil tab opened, its tool pressed once it is ready */
  if(p&&p.press&&hubCraftApi(b)){
    if(!hubCraftApi(b).url(window.location&&window.location.protocol,''))return false;   /* a page it cannot run in (file://, offline): the app's own tool */
    bimEndSketch();   /* __acad3dV416: what was being drawn is kept, as before any other tool */
    hubCraftPress(b,p.press);hubEmit('hub.ran',{cap:m.cap,domain:m.domain,block:b,ok:true});return true;}
  if(!p||!p.press||b!=='bimcraft')return false;
  bimEndSketch();   /* __acad3dV416 */
  /* __acad3dV373: the press waits for the building, and starts an empty one when there is none (bim/bim-press.js) */
  bimBprGo({label:m.label,sel:p.press,tab:p.tab,done:function(ok){hubEmit('hub.ran',{cap:m.cap,domain:m.domain,block:b,ok:ok});}});
  return true;
}
/* __acad3dV374: which of BimCraft's ribbon tools an app action already opens (hubHandOff): {its command: the action} */
function hubBimActs(){
  var out={};
  hubList().forEach(function(m){
    var p,q;
    if(m.block!=='app'||!m.act||hubPick(hubList(),hubWinners(),m.cap,m.domain)!=='bimcraft')return;
    p=hubProvider('bimcraft',m.cap);q=p&&/^\[data-ws-command="([^"]+)"\]$/.exec(p.press||'');
    if(q&&!out[q[1]])out[q[1]]=m.act;
  });
  return out;
}
/* __acad3dV337b: a typed command of the app's whose capability is another block's: handed off as its ribbon action is */
function hubHandOffCmd(name){return hubHandOff(null,String(name||''));}
/* ---- the event bus ---- */
function hubOn(ev,fn){(A3D_HUB.on[ev]||(A3D_HUB.on[ev]=[])).push(fn);return function(){A3D_HUB.on[ev]=(A3D_HUB.on[ev]||[]).filter(function(f){return f!==fn;});};}
function hubEmit(ev,data){
  (A3D_HUB.on[ev]||[]).slice().forEach(function(fn){try{fn(data);}catch(e){console.warn('[BIM] Hub listener for '+ev,e);}});
  return (A3D_HUB.on[ev]||[]).length;
}
export {
  A3D_HUB, hubBimActs, hubCraftApi, hubCraftPress, hubEmit, hubHandOff, hubHandOffCmd, hubOn, hubRibbonModel,
  hubRun, hubWinners
};
