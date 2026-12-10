import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { takeoffCraftAppWin } from './takeoffcraft-app.js';
import { bimTakeoffCore } from './takeoff-link.js';
import { bimBldValid } from '../bim/bim-model.js';

/* takeoff-model.js -- V351 C-10: the BIM mode's building as Takeoff's rows (docs/research/research-model-sync.md 4.6, 4.7).
   The building is drawn in the app without sizes (bim/bim-model.js), so its rows come from its IFC, read by TakeoffCraft's
   own model-takeoff library (modeltakeoff/read.js and rows.js, in its vendored browser edition) inside TakeoffCraft's
   frame, as its Model takeoff dialog reads a model (modeltakeoff-takeoff.js:70-73): the file's own IFC quantity sets
   first, Net before Gross, the shape only where the file is silent. Grouped by type (D1), in metric (D3); the keys
   (mt:<group>:<type>:<hash>:<kind>) stay the same for the same type, so a sending again updates the same rows.
   The same building text gives the same items without a read; a read in flight is shared. Never keyed on the building's
   revision: Undo can bring back an older text under a newer number (research part 7). */
var A3D_TMB={win:null,mods:null,ifc:null,items:null,run:null,fail:null,warned:null};

/* TakeoffCraft's own modules, imported in its frame's realm (as detailcraft-app.js imports DetailCraft's profiles), so
   they are the instances its page runs, with its language catalog; their folder is read from its page, so a new edition
   needs no change here */
function bimTakeoffMods(w){
  var D=A3D_TMB,list,s=null,core,imp,get,i;
  if(D.win===w&&D.mods)return D.mods;
  list=[].slice.call(w.document.querySelectorAll('script[type="module"][src]'));
  for(i=0;i<list.length;i++)if(/\/takeoffcraft\.js(?:[?#]|$)/.test(list[i].src)){s=list[i];break;}
  core=bimTakeoffCore(s?s.src:(list[0]?list[0].src:''));
  if(!core)return Promise.reject(new Error('TakeoffCraft\'s scripts were not found in its page'));
  imp=new w.Function('u','return import(u)');
  get=function(p){return imp(new w.URL(p,core).href);};
  D.win=w;
  D.mods=Promise.all([get('ifc/api.js'),get('ifc/open-async.js'),get('modeltakeoff/read.js'),get('modeltakeoff/rows.js'),get('i18n.js')]).then(function(m){
    return {WebIFC:m[0],openIfcAsync:m[1].openIfcAsync,readModel:m[2].readModel,groupRows:m[3].groupRows,quantityItems:m[3].quantityItems,t:m[4].t};
  });
  D.mods.then(null,function(){if(A3D_TMB.win===w)A3D_TMB.mods=null;});
  return D.mods;
}
/* a promise of the building's quantities items: [] when there is no building; null when it could not be read (its rows
   in Takeoff are then kept as they are, takeoff-link.js bimTakeoffGone) */
function bimTakeoffBuilding(){
  var D=A3D_TMB,B=A3D.bimModel,w=takeoffCraftAppWin(),ifc,run;
  if(!bimBldValid(B))return Promise.resolve([]);
  ifc=B.ifc;
  if(D.ifc===ifc){
    if(D.items)return Promise.resolve(D.items);
    if(D.run)return D.run;
    if(D.fail===w)return Promise.resolve(null);
  }
  if(!w)return Promise.resolve(null);
  D.ifc=ifc;D.items=null;D.fail=null;
  run=Promise.resolve().then(function(){return bimTakeoffMods(w);}).then(function(M){
    var bytes=new w.TextEncoder().encode(ifc);   /* the frame's own Uint8Array: its reader checks what it is given */
    return M.readModel(M.WebIFC,bytes,{openAsync:M.openIfcAsync,transfer:true}).then(function(read){
      return M.quantityItems(M.groupRows(read,{by:'type'}),{t:M.t,units:'metric'});
    });
  }).then(function(items){
    var own=JSON.parse(JSON.stringify(items||[]));   /* ours: plain data, whatever becomes of the frame */
    if(A3D_TMB.ifc===ifc){A3D_TMB.items=own;A3D_TMB.run=null;}
    return own;
  },function(e){
    var s=String(e&&e.message||e);
    if(A3D_TMB.ifc===ifc){A3D_TMB.run=null;A3D_TMB.fail=w;}
    console.warn('[Takeoff] the building could not be read',e);
    if(A3D_TMB.warned!==ifc){A3D_TMB.warned=ifc;a3dToast('Takeoff could not read the building ('+s+'): its rows there are kept as they were');}
    return null;
  });
  D.run=run;
  return run;
}
export { bimTakeoffBuilding };
