import { A3D } from '../core/state.js';
import { paint } from '../map/terrain-3d.js';
import { A3D_MODKEY } from '../ui/shortcuts.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { bimLkInk } from '../ui/light-look.js';

/* pick-several.js -- V380 (docs/work-orders/v380/SPEC.md): choosing several things one by one: Ctrl or Shift and click, or a finger held on each.
   Before, Ctrl and click kept a second thing beside the first, and a third took its place.
   S {sel, sel2, selSet} is what is chosen, as A3D has it. The first three functions are pure. */
/* everything that is chosen, the first one first */
function bimPsAll(S){
  var had={},L=[];
  [S.sel].concat(S.selSet||[],S.sel2).forEach(function(id){if(id&&!had['i'+id]){had['i'+id]=1;L.push(id);}});
  return L;
}
/* what is chosen once id is added, or taken out if it was in. sel2 is the second of exactly two, for the tools that take a pair (Join, Cut, Fillet) */
function bimPsToggle(S,id){
  var L=bimPsAll(S),i=L.indexOf(id);
  if(i<0)L.push(id);else L.splice(i,1);
  return {sel:L[0]||null,sel2:L.length===2?L[1]:null,selSet:L};
}
/* how each is drawn, read once for a whole frame: {id: 1 chosen, 2 the second of a pair} */
function bimPsLit(S){
  var R={};
  (S.selSet||[]).forEach(function(id){R[id]=1;});
  if(S.sel2)R[S.sel2]=2;
  if(S.sel)R[S.sel]=1;
  return R;
}
/* a line's colour: its own, or what being chosen gives it */
function bimPsInk(lit,id,col){return lit[id]===2?'#ffb454':lit[id]?'#4ea1ff':bimLkInk(col);}   /* __acad3dV394: a pale line is darkened on the light ground */
/* id was clicked with Ctrl or Shift held, or a finger was held on it: how many are chosen now */
function bimPsPick(id){
  var R=bimPsToggle(A3D,id);
  A3D.sel=R.sel;A3D.sel2=R.sel2;A3D.selSet=R.selSet;
  refreshTree();paint();
  return R.selSet.length;
}
/* the bottom line, with n chosen; on: the pointer is on one of them */
function bimPsSay(n,on){
  return n+' objects selected  \u00b7  '+(on?'drag one to slide them all':A3D_MODKEY+'+click adds one or takes it out')+', right-click '+(n>2?'to space them evenly':'to set the gap between them');
}
export { bimPsAll, bimPsInk, bimPsLit, bimPsPick, bimPsSay };
