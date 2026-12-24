import { A3D } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { meshOf } from '../core/mesh-primitives.js';
import { bimObjOffset, pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimHash } from '../history/element-history.js';
import { bimFileAsk } from '../io/file-save.js';
import { bimLayerById } from '../layers/layer-rules.js';
import { refreshLayers } from '../layers/analysis-data-rows.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimMassToBuilding, bimMbSettle, bimMbTargets } from './mass-building-run.js';
import { A3D_BCA, bimCraftAppSend } from '../bim/bimcraft-app.js';
import { bimBldDraw, bimBldValid } from '../bim/bim-model.js';
import { bimBldUseOf } from '../bim/building-areas.js';
import { paint } from '../map/terrain-3d.js';
import { A3D_REV, saveSoon } from '../core/objects-save.js';
import { bimUsageById } from '../bim/usages-live-areas.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { bimPaRemake, bimPaSig } from '../ui/path-steps.js';

/* mass-remake.js -- V368 C-11 and C-12 (docs/work-orders/v368/SPEC.md): a building remembers the masses it was made from
   (A3D.bimModel.made = {ids, sig, text, fresh, us}), so a changed mass is one press to bring up to date, written anew and never on
   top of the old walls, and going back to the masses takes the building out, so nothing counts twice. A building drawn on in BIM is
   never replaced or taken out unasked. */
var A3D_MR={rev:-1,b:null,o:null,v:null,txt:null,hash:''};
/* the hash of a building's text, worked out once for each text */
function bimMbTextHash(t){
  if(A3D_MR.txt!==t){A3D_MR.txt=t;A3D_MR.hash=bimHash(t);}
  return A3D_MR.hash;
}
/* the masses as WO-03 reads them, where they stand; one deleted since is left out */
function bimMbSigOf(ids){
  return bimPaSig(ids.map(objById).filter(Boolean).map(function(o){
    var q=bimObjOffset(o),u=o.usage?bimUsageById(o.usage):null;
    return {id:o.id,usage:o.usage||'',ftf:u&&u.ftf>0?u.ftf:0,v:meshOf(o).v.map(function(p){return [p[0]+q[0],p[1]+q[1],p[2]+q[2]];})};
  }));
}
/* nobody has worked on the building since its masses made it */
function bimMbPlain(b){return !!(b&&b.made&&b.made.fresh&&b.made.text===bimMbTextHash(b.ifc));}
/* the record of a building just written from the masses M over b0, anew or added */
function bimMbRecord(M,W,b0,anew){
  var old=b0&&!anew?b0.made:null,ids=(old?old.ids:[]).slice(),us=old?JSON.parse(JSON.stringify(old.us||{})):{};
  M.forEach(function(o){if(ids.indexOf(o.id)<0)ids.push(o.id);});
  W.levels.forEach(function(l,i){us['$'+W.names[i]]=l.usage;});
  return {ids:ids,sig:bimMbSigOf(ids),text:bimHash(W.text),fresh:!b0||!!anew||bimMbPlain(b0),us:us};
}
/* the levels of a building written anew with the usages the user gave them since, found by level name */
function bimMbUseKept(W,b0){
  var was=b0&&b0.made&&b0.made.us||{};
  return W.levels.map(function(l,i){
    var k='$'+W.names[i],o=(b0&&b0.levels||[]).filter(function(x){return x.name===W.names[i];})[0],now=o?bimBldUseOf(b0.use,o.guid):'';
    return {usage:o&&was.hasOwnProperty(k)&&now!==was[k]?now:l.usage};
  });
}
/* has a mass the building was made from changed: 'none', 'same', 'replace' or 'ask' (WO-04), worked out once a revision */
function bimMbNow(){
  var b=bimBldValid(A3D.bimModel)?A3D.bimModel:null,R=A3D_MR;
  if(!b||!b.made||!Array.isArray(b.made.ids))return 'none';
  if(R.rev===A3D_REV&&R.b===b&&R.o===A3D.objs)return R.v;
  R.v=bimPaRemake({made:b.made,sig:bimMbSigOf(b.made.ids),text:bimMbTextHash(b.ifc)});
  R.rev=A3D_REV;R.b=b;R.o=A3D.objs;
  return R.v;
}
function bimMbAsk(title,text,yes,no){
  return new Promise(function(res){
    bimFileAsk(title,text,[{k:'yes',label:yes,pri:true},{k:'no',label:no},{k:'cancel',label:'Cancel'}],res);
  });
}
/* the building brought up to date with its masses: a promise of what bimMassToBuilding says, or {same}, {kept}, {cancel} */
function bimMbUpdate(more){
  return bimMbSettle().then(function(){
    var st=bimMbNow(),b=A3D.bimModel,ids=bimBldValid(b)&&b.made?b.made.ids.filter(objById):[],add=(more||[]).filter(function(id){return ids.indexOf(id)<0;});
    if(st==='none')return bimMassToBuilding(more||[]);
    /* a mass that counts again while the building stands is not the building's any more: made again, it would be there twice */
    if(st==='same'&&!add.length&&ids.every(function(id){return !!objById(id).made;})){a3dToast('The building is up to date with its masses');return {same:true};}
    if(bimMbPlain(b))return bimMassToBuilding(ids.concat(add),true);
    return bimMbAsk('The building has work of its own','It was changed in BIM after its masses made it. Making it again from the masses replaces it, and that work is lost. Undo brings it back.',
      'Replace the building','Keep the building').then(function(k){
        if(k==='yes')return bimMassToBuilding(ids.concat(add),true);
        if(k!=='no')return {cancel:true};
        bimMbKeep();
        return {kept:true};
      });
  }).then(null,function(e){console.warn('[BIM] Update the building',e);a3dToast('The building could not be updated: '+String(e&&e.message||e));return {error:'failed'};});
}
/* the building stays as it is, and is no longer out of date with the masses as they are now */
function bimMbKeep(){
  var b=A3D.bimModel,m={},n={},k;
  pushUndo();
  for(k in b.made)m[k]=b.made[k];
  m.sig=bimMbSigOf(m.ids);
  for(k in b)n[k]=b[k];
  n.made=m;A3D.bimModel=n;
  refreshProps();saveSoon();
  a3dToast('The building is kept as it is');
}
/* the masses made into the building: into the one that has them already when it is there */
function bimMbMake(ids){
  var b=bimBldValid(A3D.bimModel)?A3D.bimModel:null,T=bimMbTargets(ids),known=b&&b.made?b.made.ids:[];
  if(b&&b.made&&(T.some(function(o){return known.indexOf(o.id)>=0;})||(!T.length&&bimMbNow()!=='none')))
    return bimMbUpdate(T.map(function(o){return o.id;}));
  return bimMassToBuilding(ids);
}
/* the masses shown and counted again, each on its own layer; out: the building goes, else it stays and its usage is cleared */
function bimMbBack(out){
  var n=0,b=A3D.bimModel,c={},k;
  pushUndo();
  A3D.objs.forEach(function(o){
    if(!o.made)return;
    o.layer=bimLayerById(o.made.layer)?o.made.layer:A3D.activeLayer;
    delete o.made;n++;
  });
  if(b&&out){A3D.bimModel=null;bimBldDraw();if(A3D_BCA.frame)bimCraftAppSend();}
  else if(b){   /* its usages go, and are not the user's own when it is made again */
    for(k in b)if(k!=='use')c[k]=b[k];
    if(b.made){c.made={};for(k in b.made)c.made[k]=k==='us'?{}:b.made[k];}
    A3D.bimModel=c;
  }
  A3D.sel=null;A3D.sel2=null;A3D.selSet=[];
  refreshTree();refreshLayers();refreshProps();paint();saveSoon();
  a3dToast((n===1?'The mass is':n+' masses are')+' shown and counted again. '+(!b?'':out?'The building is taken out: Undo brings it back':'The building is kept, and its floors do not count'));
  return true;
}
/* Use the mass again: a promise of true, or false when it was called off */
function bimMbUnmake(id){
  var o=id?objById(id):A3D.objs.filter(function(x){return !!x.made;})[0];
  if(!o||!o.made)return Promise.resolve(false);
  return bimMbSettle().then(function(){
    if(!bimBldValid(A3D.bimModel)||bimMbPlain(A3D.bimModel))return bimMbBack(true);
    return bimMbAsk('The building has work of its own','The masses will count again. Taking the building out loses what was drawn in BIM (Undo brings it back). Kept, it stays in view, and its floors stop counting.',
      'Take the building out','Keep the building').then(function(k){return k==='cancel'?false:bimMbBack(k==='yes');});
  }).then(null,function(e){console.warn('[BIM] Use the mass again',e);a3dToast('The masses could not be used again: '+String(e&&e.message||e));return false;});
}
/* Properties: the button while a mass has changed */
function bimMbUpdateBtn(){
  var s=bimMbNow();
  return s==='replace'||s==='ask'?'<button type="button" class="a3d-pedit" data-propusageact="makeagain" title="A mass has changed since the building was made">Update the building</button> ':'';
}
export {
  bimMbMake, bimMbNow, bimMbPlain, bimMbRecord, bimMbUnmake, bimMbUpdate, bimMbUpdateBtn, bimMbUseKept
};
