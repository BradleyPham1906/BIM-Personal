import { A3D } from '../core/state.js';
import { refreshProps } from '../site-analysis/panel.js';
import { A3D_BCA } from '../bim/bimcraft-app.js';
import { A3D_TCA, takeoffCraftAppSyncIn } from '../takeoff/takeoffcraft-app.js';
import { bimLinkDue } from '../takeoff/takeoff-link.js';
import { A3D_DTC, detailCraftAppSyncIn } from '../detail/detailcraft-app.js';
import { bimCraftDocLive } from '../io/craft-docs.js';
import { paint } from '../map/terrain-3d.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { hubOn } from './hub.js';
import { bimSelGuids, bimSelIds, bimSelSame } from './hub-select.js';

/* hub-live.js -- V351 C-13: Takeoff and Detail follow the model while their frames are loaded, as a schedule follows it
   (the owner, 2026-12-09, D4 and D5: docs/research/research-model-sync.md). Every change to the model passes the bus
   (core/objects-save.js saveSoon: model.changed; bim/bim-model.js bimBldCommit: building.changed); each app's own sync
   runs 600 ms after the last such event, whether its tab is shown or not, and only while its frame holds this project's
   work (io/craft-docs.js bimCraftDocLive). An app's own sending, and our model sent to another app, are not changes to
   our model (takeoff/takeoff-link.js bimLinkDue). */
var A3D_HUBLIVE={on:null,t:{},wait:600};
var HUB_LIVE_APPS=[
  {id:'takeoff',block:'takeoffcraft',st:function(){return A3D_TCA;},sync:function(){return takeoffCraftAppSyncIn();}},
  {id:'detail',block:'detailcraft',st:function(){return A3D_DTC;},sync:function(){return detailCraftAppSyncIn();}}
];
/* an event on the bus: each app it concerns, loaded and following the model, syncs once the changes stop. → how many wait */
function bimLinkHeard(ev){
  var n=0;
  HUB_LIVE_APPS.forEach(function(A){
    var D=A.st();
    if(!D||!D.ready||!D.auto||!bimLinkDue(ev,A.block))return;
    clearTimeout(A3D_HUBLIVE.t[A.id]);
    A3D_HUBLIVE.t[A.id]=setTimeout(function(){A3D_HUBLIVE.t[A.id]=0;bimLinkRun(A.id);},A3D_HUBLIVE.wait);
    n++;
  });
  return n;
}
/* one app's sync, when it still follows the model and its frame holds this project's work */
function bimLinkRun(id){
  var A=null,D,i;
  for(i=0;i<HUB_LIVE_APPS.length;i++)if(HUB_LIVE_APPS[i].id===id)A=HUB_LIVE_APPS[i];
  D=A&&A.st();
  if(!D||!D.auto||!bimCraftDocLive(id))return false;
  try{return A.sync();}catch(e){console.warn('[BIM] '+id+' did not follow the model',e);return false;}
}
/* run once at start: the two events heard */
function bimLinkLive(){
  if(A3D_HUBLIVE.on)return false;
  A3D_HUBLIVE.on=[hubOn('model.changed',bimLinkHeard),hubOn('building.changed',bimLinkHeard)];
  return true;
}
/* ---- __acad3dV364 (C-15): one selection between the model and BIM, by GlobalId, while BIM is loaded. BimCraft's own add-on
   interface, made by its page's loader (docs/research/experiments/v364-mass-building/e06): no add-on is installed. It says
   nothing when its selection changes, so it is read after a press or a key there. Each side skips a set it already has. ---- */
var A3D_BSEL={on:false,doc:null,api:null,busy:false,t:0,tries:0,err:''};
function bimSelNow(){return (A3D.selSet&&A3D.selSet.length)?A3D.selSet:(A3D.sel?[A3D.sel]:[]);}
/* BimCraft's interface with a model open in it, or null */
function bimSelApi(){
  var D=A3D_BCA,S=A3D_BSEL,w,doc;
  if(!D.ready||!D.frame)return null;
  try{w=D.frame.contentWindow;doc=D.frame.contentDocument;}catch(e){return null;}
  if(!w||!doc)return null;
  if(S.doc!==doc){
    S.doc=doc;S.api=null;S.err='';
    ['pointerup','click','keyup'].forEach(function(n){doc.addEventListener(n,bimSelLater,true);});
  }
  if(!S.api&&!S.err&&w.ccAddons&&w.ccAddons.loader){
    try{
      S.api=w.ccAddons.loader.makeApi({onDeactivate:function(){},log:function(){},storage:{get:function(){return null;},set:function(){return false;},remove:function(){}},t:function(k){return k;}},
        {id:'app-link',manifest:{name:'App',permissions:[]}});
    }catch(e2){S.err=String(e2&&e2.message||e2);console.warn('[BIM] The selection cannot be shared with BIM',e2);}
  }
  try{return S.api&&S.api.model.current()?S.api.model:null;}catch(e3){return null;}
}
function bimSelInBim(m){var s=[],i;m.selection().forEach(function(x){s.push(+x);});return m.read(function(q){var o=[];for(i=0;i<s.length;i++)o.push(q.guidOf(s[i]));return o;}).filter(function(g){return !!g;});}
/* the model's building elements selected in BIM; asked again while BIM is still opening its model */
function bimSelPush(){
  var g=bimSelGuids(A3D.objs,bimSelNow()),m,ids;
  clearTimeout(A3D_BSEL.t);A3D_BSEL.t=0;
  if(!A3D_BCA.frame)return false;
  m=bimSelApi();
  if(!m){if(g.length&&!A3D_BSEL.err&&A3D_BSEL.tries++<120)A3D_BSEL.t=setTimeout(bimSelPush,500);return false;}
  A3D_BSEL.tries=0;
  try{
    if(bimSelSame(bimSelInBim(m),g))return true;
    ids=m.read(function(q){return g.map(function(x){return q.byGuid(x);});}).filter(function(x){return x!==null&&x!==undefined;});
    if(g.length&&!ids.length)return false;   /* BIM holds another revision, without them */
    m.select(ids);
    return true;
  }catch(e){console.warn('[BIM] The selection did not reach BIM',e);return false;}
}
/* BIM's selection shown in the model; an element drawn there and not applied yet has no solid here */
function bimSelPull(){
  var m=bimSelApi(),ids;
  if(!m)return false;
  try{ids=bimSelIds(A3D.objs,bimSelInBim(m));}catch(e){console.warn('[BIM] The selection in BIM could not be read',e);return false;}
  if(bimSelSame(bimSelGuids(A3D.objs,ids),bimSelGuids(A3D.objs,bimSelNow())))return true;
  A3D_BSEL.busy=true;
  try{A3D.selSet=ids;A3D.sel=ids.length?ids[ids.length-1]:null;A3D.sel2=null;refreshTree();refreshProps();paint();}finally{A3D_BSEL.busy=false;}
  return true;
}
function bimSelLater(){setTimeout(bimSelPull,60);setTimeout(bimSelPull,400);}
function bimSelLive(){
  if(A3D_BSEL.on)return false;
  A3D_BSEL.on=true;
  hubOn('selection.changed',function(){if(!A3D_BSEL.busy){A3D_BSEL.tries=0;bimSelPush();}});
  hubOn('bim.ready',function(){A3D_BSEL.tries=0;bimSelApi();bimSelPush();});
  hubOn('building.changed',function(){if(A3D_BCA.open)bimSelPull();});
  return true;
}
try{bimSelLive();}catch(eS){console.warn('[BIM] The selection will not be shared with BIM',eS);}
try{bimLinkLive();}catch(eL){console.warn('[BIM] Takeoff and Detail will not follow the model by themselves',eL);}
export { bimSelApi, bimSelInBim, bimSelPull, bimSelPush };
