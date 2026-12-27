import { A3D, el } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import {
  A3D_HID, bimHidden, bimLayerById, bimLayerSelectable, bimLayerShown
} from '../layers/layer-rules.js';
import { bimSelectByRule } from '../layers/select-change.js';
import { bimObjTypeLabel } from '../properties/palette.js';
import { bimMnIs } from '../site-tools/mass-numbers-run.js';
import { paint } from '../map/terrain-3d.js';
import { bimOmShow } from './object-menu-run.js';
import { bimFcIds } from './floor-copy.js';
import { bimLevelById } from '../views/schedules.js';
import { bimUsageById } from '../bim/usages-live-areas.js';
import { bimSpLevel } from '../bim/storey-plan.js';
import { bimSheetOnScreen } from '../sheets/present.js';
import { drag, refreshTree } from '../sheets/presentation-panel.js';
import { bimViewCur } from '../ui/view-tabs.js';
import { bimCmdRecent } from '../commands/command-catalogue.js';

/* quick-picks.js -- V393 (docs/work-orders/v393/SPEC.md): Select the same, Show only this, and Choose all, from the right-click menu. */
/* what each object is by: [{k, say, of(o) the value or '', called(value) its name}] */
var BIM_SM=[
  {k:'type',say:'Kind',of:bimSmKind,called:function(v){return v;}},
  {k:'use',say:'Use',of:function(o){return o.usage||'';},called:function(v){var u=bimUsageById(v);return u?u.name:'';}},
  {k:'room',say:'Room',of:function(o){return o.t==='room'?String(o.name||'').replace(/_\d+$/,''):'';},called:function(v){return v;}},
  {k:'storey',say:'Storey',of:function(o){return bimSpLevel(o)||'';},called:function(v){var l=bimLevelById(v);return l?l.name:'';}},
  {k:'layer',say:'Layer',of:function(o){return o.layer||'';},called:function(v){var l=bimLayerById(v);return l?l.name:'';}},
  {k:'twin',say:'Linked copies',of:function(o){return o.twin&&o.twin.id===o.id?o.twin.g:'';},called:function(){return ' ';}}
];
function bimSmKind(o){return bimMnIs(o)?'Masses':o.t==='solid'&&!o.bim?'Solids':String(bimObjTypeLabel(o)||'').replace(' : ',', ');}
/* those a rule may choose: on the screen, ours, and not a wall's own openings or a room's tag unless asked for by kind */
function bimSmAll(){return A3D.objs.filter(function(o){return !o.context&&!o.envelope&&!bimHidden(o)&&bimLayerSelectable(o)&&bimLayerShown(o);});}
/* the ways the chosen S are like others in L: [{k, t, n, ids}], only those that find one more */
function bimSmLike(S,L){
  return BIM_SM.map(function(w){
    var V={},names=[],ids;
    S.forEach(function(o){var v=w.of(o);if(v&&!V[v]){V[v]=1;names.push(w.called(v));}});
    ids=L.filter(function(o){return V[w.of(o)];}).map(function(o){return o.id;});
    if(!names.length||names.indexOf('')>=0||!ids.some(function(id){return !S.some(function(o){return o.id===id;});}))return null;
    return {k:w.k,t:w.say+(w.k==='twin'?'':': '+(names.length>1?names.length+' of them':names[0])),n:ids.length,ids:ids};
  }).filter(Boolean);
}
/* everything in L by what it is: [{k, t, n, ids}], a group starting where sep is */
function bimSmGroups(L){
  var out=[];
  BIM_SM.forEach(function(w){
    var G={},K;
    if(w.k==='twin'||w.k==='room')return;
    L.forEach(function(o){var v=w.of(o);if(v)(G[v]=G[v]||[]).push(o.id);});
    K=Object.keys(G).filter(function(v){return !!w.called(v);});
    if(K.length<2)return;   /* one group is everything */
    K.map(function(v){return {k:w.k+':'+v,t:w.called(v),n:G[v].length,ids:G[v]};}).sort(function(a,b){return b.n-a.n;}).slice(0,10).forEach(function(r,i){r.t=w.say+': '+r.t;r.sep=!i;out.push(r);});
  });
  return out;
}
function bimSmPick(R,k){
  var r=R.filter(function(x){return x.k===k;})[0],in1={};
  if(!r)return;
  r.ids.forEach(function(id){in1[id]=1;});
  bimSelectByRule(A3D.objs.filter(function(o){return in1[o.id];}));
}
function bimSmRows(R){return R.map(function(r){return {k:r.k,t:r.t+' ('+r.n+')',off:'',sep:r.sep};});}
/* the second menu, in the first one's place; at: the page's pixels */
function bimSmSame(ids,at){
  var R=bimSmLike(ids.map(objById).filter(Boolean),bimSmAll());
  if(!R.length){a3dToast('Nothing else is like it');return;}
  bimOmShow('Select the same',bimSmRows(R),at[0],at[1],function(k){bimSmPick(R,k);});
}
function bimSmChoose(at){
  var L=bimSmAll(),R=[{k:'all',t:'Everything',n:L.length,ids:L.map(function(o){return o.id;})}].concat(bimSmGroups(L));
  bimOmShow('Choose all',bimSmRows(R),at[0],at[1],function(k){bimSmPick(R,k);});
}
/* __acad3dV402: Ctrl+A. The key is ours wherever the drawing is, so the page's own text is never chosen; what is seen and may be chosen is,
   unless something is being drawn, dragged or picked, or a window or another page is in front */
function bimSmEvery(ev){
  if(!(ev.ctrlKey||ev.metaKey)||ev.shiftKey||ev.altKey||(ev.key!=='a'&&ev.key!=='A'))return false;
  if(!(el.dlg||drag||A3D.sk||A3D.face||A3D.facePick||A3D.conPick||bimSheetOnScreen()||bimViewCur()!=='own'))bimSelectByRule(bimSmAll());
  return true;
}
/* what stays when only these are shown: they, their openings and tags, and the wall an opening is in. {id:1} */
function bimSmKeep(ids,L){
  var K={};
  ids.forEach(function(id){K[id]=1;});
  L.forEach(function(o){
    var h=o.bim&&o.bim.hostWallId;
    if(h&&ids.indexOf(o.id)>=0)K[h]=1;
  });
  L.forEach(function(o){if((o.bim&&o.bim.hostWallId&&K[o.bim.hostWallId])||(o.t==='roomtag'&&K[o.roomId]))K[o.id]=1;});
  return K;
}
function bimSmOnly(ids){
  var K=bimSmKeep(ids,A3D.objs),n=0;
  A3D_HID.ids={};
  A3D.objs.forEach(function(o){if(!K[o.id]){A3D_HID.ids[o.id]=1;n++;}});
  A3D_HID.n=n;
  refreshTree();paint();
  a3dToast(n?'Only '+(ids.length===1?'it is':'they are')+' shown. Right-click, Show all, brings the '+n+' other'+(n===1?'':'s')+' back':'There is nothing else to hide');
  return n;
}
/* the last n commands used, as rows: [{k:'cmd:..', t}] */
function bimSmLast(n){
  var R=[];
  try{R=bimCmdRecent(n+4).filter(function(c){return !c.off;}).slice(0,n);}catch(e){console.warn('[BIM] The last commands could not be read',e);}
  return R.map(function(c){
    var s=String(c.desc||'').split(/[:.,(]/)[0].trim();
    if(!s||s.length>28)s=c.name.charAt(0)+c.name.slice(1).toLowerCase();
    return {k:'run:'+c.id,t:'Again: '+s,off:''};
  });
}
/* the two as typed commands: the menu in the middle of the drawing, when something is chosen */
function bimSmAsked(run){
  var ids=bimFcIds();
  if(!ids.length){a3dToast('Select something first');return;}
  run(ids);
}
function bimSmSameKeys(){bimSmAsked(function(ids){var r=el.cv.getBoundingClientRect();bimSmSame(ids,[r.left+r.width/2-100,r.top+r.height/3]);});}
function bimSmOnlyKeys(){bimSmAsked(bimSmOnly);}
export { bimSmChoose, bimSmEvery, bimSmLast, bimSmOnly, bimSmOnlyKeys, bimSmSame, bimSmSameKeys };
