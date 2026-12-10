import { A3D_TCA, takeoffCraftAppSyncIn } from '../takeoff/takeoffcraft-app.js';
import { bimLinkDue } from '../takeoff/takeoff-link.js';
import { A3D_DTC, detailCraftAppSyncIn } from '../detail/detailcraft-app.js';
import { bimCraftDocLive } from '../io/craft-docs.js';
import { hubOn } from './hub.js';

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
try{bimLinkLive();}catch(eL){console.warn('[BIM] Takeoff and Detail will not follow the model by themselves',eL);}
