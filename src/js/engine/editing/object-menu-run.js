import { A3D, el } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { UNDO_STACK, doUndo, pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimRightToggleMin } from '../history/branches-merge.js';
import { bimIsProperty, bimPropertyGeometry } from '../site/property.js';
import { bimIsLocked, bimSetLocked } from '../bim/import-compliance.js';
import { bimPointInPoly } from '../bim/rooms.js';
import { A3D_HID } from '../layers/layer-rules.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimPropReveal } from '../analysis/analyze-tab.js';
import { bimZnProperty } from '../site-analysis/zoning-envelope.js';
import { refreshProps } from '../site-analysis/panel.js';
import { BIM_MN_MAX, bimMnSet, bimMnUse } from '../site-tools/mass-numbers-run.js';
import { bimLsAt, bimLsStart } from '../site-tools/lot-split-run.js';
import { bimTpMass } from '../site-tools/start-kinds-run.js';
import { A3D_SLT, bimSltOn, bimSltPress, bimSltUse } from '../map/site-lots-run.js';
import { bimLjAsk, bimLjShapeOf } from '../map/lots-merge-run.js';
import { paint } from '../map/terrain-3d.js';
import { bimPtMeasure, bimPtSetHandles, bimPtSimple } from '../gizmo/pointer-answers.js';
import { bimGizmoOrigin } from '../gizmo/transform-gizmo.js';
import { bimCloseGizmoMenu, bimCloseValueBox } from '../gizmo/gizmo-handles.js';
import {
  bimFaceEnter, bimFaceExit, bimFaceObjKind, bimFacePickAt, bimPressPullCommand
} from './faces-push-pull.js';
import { bimSeAsk, bimSpaceEvenly } from './space-evenly-run.js';
import { bimOmRows, bimOmStep } from './object-menu.js';
import { pick } from '../drawing/sketch-constraints.js';
import { delSelection, duplicateSelection } from './selection-tools.js';
import { bimFcCan, bimFcCopy, bimTwFree, bimTwOthers } from './floor-copy.js';
import { bimSmChoose, bimSmLast, bimSmOnly, bimSmSame } from './quick-picks.js';
import { bimCbCopy, bimCbHas, bimCbHere, bimCbPaste } from './clipboard.js';
import { bimRotateSelection } from './precision-editing.js';
import { bimZoomToSelection } from '../ui/chrome-framing.js';
import { bimShellOverlay } from '../assets/library-drag.js';
import { fitScene } from '../ui/tool-palette.js';
import { saveSoon } from '../core/objects-save.js';
import { bimUsages } from '../bim/usages-live-areas.js';
import { bimShadowGround } from '../site/shadows.js';
import { bimSheetOnScreen } from '../sheets/present.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { groundPoint } from '../bim/csg-booleans.js';
import { bimCmdRun } from '../commands/command-catalogue.js';

/* object-menu-run.js -- V376 B5 (docs/work-orders/v376/SPEC.md): the menu a right click opens, on the page. Its rows are
   editing/object-menu.js's; each runs what the app's own button for it runs. Opened by a right press let go where it went down, by a
   finger held on a selected object, and by Shift+F10. */
var A3D_OM={at:null,rows:[],lot:-1,own:false,xy:null,face:null,back:null};
function bimOmIds(){return (A3D.selSet&&A3D.selSet.length)?A3D.selSet.slice():(A3D.sel?[A3D.sel]:[]);}
function bimOmClose(focus){
  var m=document.getElementById('a3d-objmenu'),b=A3D_OM.back;
  if(!m)return false;
  m.parentNode.removeChild(m);
  A3D_OM.back=null;
  if(focus&&b&&b.focus&&document.contains(b))b.focus({preventScroll:true});
  return true;
}
/* what the rows are made from: the selection now, or the ground */
function bimOmFacts(ground){
  var ids=ground?[]:bimOmIds().filter(objById),o=ids.length===1?objById(ids[0]):null,M=o?bimPtMeasure(o):null,F={n:ids.length,hidden:A3D_HID.n,clip:bimCbHas(),last:bimSmLast(3)};   /* __acad3dV393 */
  if(!ids.length){
    F.lot=A3D_OM.lot>=0;F.own=A3D_OM.own&&!F.lot;F.part=F.own&&A3D_OM.part?A3D_OM.part.name:'';F.undo=UNDO_STACK.length>0;F.any=A3D.objs.length>0;
    return F;
  }
  F.locked=ids.filter(function(id){return bimIsLocked(objById(id));}).length;
  F.mass=!!M;F.straight=!!(M&&M.straight);F.storeys=M?M.n:0;F.most=BIM_MN_MAX;
  F.up=ids.some(function(id){return bimFcCan(objById(id));});F.twins=ids.some(function(id){return bimTwOthers(objById(id)).length>0;});   /* V391 */
  F.roof=!!M;F.prop=!!(o&&bimIsProperty(o));
  F.face=!!(o&&bimFaceObjKind(o));F.full=!bimPtSimple();
  return F;
}
function bimOmTitle(F){
  var ids=bimOmIds(),o=objById(ids[0]);
  return !F.n?'The site':F.n===1&&o?o.name:F.n+' objects';
}
/* rows on the page at cx, cy (the page's own pixels) */
function bimOmShow(title,rows,cx,cy,run){
  var had=document.getElementById('a3d-objmenu'),m=document.createElement('div'),W=window.innerWidth||1200,H=window.innerHeight||800,b=had?A3D_OM.back:document.activeElement;
  bimOmClose();
  A3D_OM.back=b;A3D_OM.rows=rows;A3D_OM.at=[cx,cy];
  m.id='a3d-objmenu';m.setAttribute('role','menu');m.setAttribute('aria-label',title);
  m.innerHTML='<div class="a3d-om-hd">'+bimEsc(title)+'</div>'+rows.map(function(r,i){
    return (r.sep?'<div class="a3d-om-sep" role="separator"></div>':'')+'<button type="button" role="menuitem" tabindex="-1" data-om="'+i+'"'+(r.off?' aria-disabled="true"':'')+'>'+
      (r.col?'<i style="background:'+bimEsc(r.col)+'"></i>':'')+'<span>'+bimEsc(r.t)+'</span>'+(r.off?'<small>'+bimEsc(r.off)+'</small>':r.on?'<small>Now</small>':'')+'</button>';
  }).join('');
  document.body.appendChild(m);   /* over the phone's bars too, which are over the app's own box */
  m.style.left=Math.max(4,Math.min(cx,W-m.offsetWidth-4))+'px';
  m.style.top=Math.max(4,Math.min(cy,H-m.offsetHeight-4))+'px';
  m.addEventListener('contextmenu',function(ev){ev.preventDefault();});
  m.addEventListener('click',function(ev){
    var t=ev.target.closest&&ev.target.closest('[data-om]'),r=t&&rows[+t.getAttribute('data-om')];
    if(!r||r.off)return;
    ev.stopPropagation();
    bimOmClose(true);
    run(r.k);
  });
  bimOmFocus(bimOmStep(rows,-1,1));
  return m;
}
function bimOmFocus(i){var b=document.querySelector('#a3d-objmenu [data-om="'+i+'"]');if(b)b.focus({preventScroll:false});}
/* the keys while it is open: true when one was the menu's */
function bimOmKey(ev){
  var m=document.getElementById('a3d-objmenu'),a,i,d;
  if(!m)return false;
  if(ev.key==='Escape'||ev.key==='Tab'){bimOmClose(true);return true;}
  a=document.activeElement;i=a&&m.contains(a)&&a.hasAttribute('data-om')?+a.getAttribute('data-om'):-1;
  d={ArrowDown:1,ArrowUp:-1}[ev.key];
  if(d){bimOmFocus(bimOmStep(A3D_OM.rows,i,d));return true;}
  if(ev.key==='Home'||ev.key==='End'){bimOmFocus(bimOmStep(A3D_OM.rows,-1,ev.key==='Home'?1:-1));return true;}
  if(ev.key==='Enter'||ev.key===' '){if(i>=0)a.click();return true;}
  return !/^F\d+$/.test(ev.key);   /* nothing typed over an open menu reaches the model */
}
/* at a point of the drawing (x, y) and of the page (cx, cy): what is there, selected first if it was not */
function bimOmAt(x,y,cx,cy){
  var o=pick(x,y),ids=bimOmIds(),g,p;
  bimCloseGizmoMenu();bimCloseValueBox();
  if(A3D.face)bimFaceExit();
  if(o&&ids.indexOf(o.id)<0){A3D.sel=o.id;A3D.selSet=[o.id];A3D.sel2=null;refreshTree();}
  A3D_OM.face=o?bimFacePickAt(x,y):null;
  A3D_OM.xy=[x,y];
  g=o?null:groundPoint(x,y,bimShadowGround());p=g?bimZnProperty():null;
  A3D_OM.own=!!p&&bimPointInPoly([g[0],g[2]],bimPropertyGeometry(p).ring||[]);   /* __acad3dV393 */
  A3D_OM.part=g?bimLsAt([g[0],g[2]]):null;   /* __acad3dV397 */
  if(g&&bimSltOn()&&bimSltPress(x,y))A3D_OM.lot=A3D_SLT.sel;else A3D_OM.lot=-1;
  paint();
  bimOmOpen(!o,cx,cy);
}
function bimOmOpen(ground,cx,cy){
  var F=bimOmFacts(ground);
  return bimOmShow(bimOmTitle(F),bimOmRows(F),cx,cy,bimOmRun);
}
/* Shift+F10 and the Menu key: by the selection, else in the middle of the drawing */
function bimOmByKey(){
  var r,g,ids=bimOmIds();
  if(!A3D.on||A3D.sk||A3D.conPick||bimSheetOnScreen()||!el.cv)return false;
  paint();r=el.cv.getBoundingClientRect();g=A3D.gizmo;
  A3D_OM.face=null;A3D_OM.xy=null;A3D_OM.own=!ids.length&&!!bimZnProperty();A3D_OM.part=null;A3D_OM.lot=bimSltOn()?A3D_SLT.sel:-1;
  bimOmOpen(!ids.length,r.left+(ids.length&&g?Math.max(0,Math.min(r.width,g.ox)):r.width/2),r.top+(ids.length&&g?Math.max(0,Math.min(r.height,g.oy)):r.height/3));
  return true;
}
function bimOmUses(id){
  var o=objById(id),A=A3D_OM.at||[200,200];
  if(!o)return;
  bimOmShow('Use of '+o.name,bimUsages().map(function(u){return {k:u.id,t:u.name,off:'',col:u.color,on:o.usage===u.id};}).concat([{k:'',t:'No use',off:'',sep:true,on:!o.usage}]),A[0],A[1],
    function(u){bimMnUse(id,u||null);});
}
function bimOmProps(){
  var rp=document.getElementById('a3d-right');
  if(!rp)return;
  bimPropReveal('Properties');
  if(bimShellOverlay())rp.classList.add('open');
  bimRightToggleMin(false);refreshProps();
}
function bimOmHide(ids){
  ids.forEach(function(id){if(!A3D_HID.ids[id]){A3D_HID.ids[id]=1;A3D_HID.n++;}});
  A3D.sel=null;A3D.sel2=null;A3D.selSet=[];
  refreshTree();paint();
  a3dToast('Hidden on screen, '+A3D_HID.n+' in all. Right-click the ground, Show all, to bring '+(A3D_HID.n===1?'it':'them')+' back');
}
function bimOmShowAll(){
  var n=A3D_HID.n;
  A3D_HID.ids={};A3D_HID.n=0;
  refreshTree();paint();
  a3dToast(n+(n===1?' object':' objects')+' shown again');
}
function bimOmLock(ids){
  var on=!ids.every(function(id){return bimIsLocked(objById(id));}),L=ids.map(objById).filter(function(o){return bimIsLocked(o)!==on;});
  if(L.length===1){bimSetLocked(L[0],on);return;}
  pushUndo();
  L.forEach(function(o){o.locked=on;});
  refreshTree();paint();saveSoon();
  a3dToast(L.length+(on?' objects locked (Pin)':' objects unlocked'));
}
function bimOmRun(k){
  var ids=bimOmIds().filter(objById),id=ids[0],M,c,at=A3D_OM.at||[200,200];
  if(/^run:/.test(k)){bimCmdRun(k.slice(4));return;}   /* __acad3dV393 */
  if(k==='paste'){if(A3D_OM.xy)bimCbPaste(A3D_OM.xy[0],A3D_OM.xy[1]);else bimCbHere();return;}
  if(k==='join'){bimLjAsk(true);return;}
  if(k==='shape'){if(ids.length||A3D_OM.lot<0)bimLjShapeOf(-1,ids.length?objById(id):A3D_OM.part||bimZnProperty());else bimLjShapeOf(A3D_OM.lot);return;}
  if(k==='choose'){bimSmChoose(at);return;}
  if(k==='lot'){bimSltUse();return;}
  if(k==='split'){bimLsStart();return;}   /* __acad3dV397 */
  if(k==='mass'){bimTpMass();return;}
  if(k==='showall'){bimOmShowAll();return;}
  if(k==='fit'){fitScene();return;}
  if(k==='undo'){doUndo();return;}
  if(!ids.length)return;
  if(k==='copy')duplicateSelection();
  else if(k==='clip')bimCbCopy();
  else if(k==='same')bimSmSame(ids,at);
  else if(k==='only')bimSmOnly(ids);
  else if(k==='up'||k==='down')bimFcCopy(ids,k==='up'?1:-1,true);
  else if(k==='unique')bimTwFree(ids);
  else if(k==='turn'){c=bimGizmoOrigin(ids);if(c)bimRotateSelection(ids,[c[0],c[2]],Math.PI/2);}
  else if(k==='even')bimSpaceEvenly();
  else if(k==='gap')bimSeAsk(A3D_OM.at&&A3D_OM.at[0],A3D_OM.at&&A3D_OM.at[1]);
  else if(k==='more'||k==='less'){M=bimPtMeasure(objById(id));if(M)bimMnSet(id,M.n+(k==='more'?1:-1));}
  else if(k==='use')bimOmUses(id);
  else if(k==='push'){if(A3D_OM.face&&A3D_OM.face.o.id===id)bimFaceEnter(A3D_OM.face);else bimPressPullCommand();}
  else if(k==='zoom')bimZoomToSelection();
  else if(k==='hide')bimOmHide(ids);
  else if(k==='lock')bimOmLock(ids);
  else if(k==='props')bimOmProps();
  else if(k==='handles')bimPtSetHandles(bimPtSimple()?'full':'simple');
  else if(k==='delete')delSelection();
}
export { bimOmAt, bimOmByKey, bimOmClose, bimOmKey, bimOmShow, bimOmShowAll };
