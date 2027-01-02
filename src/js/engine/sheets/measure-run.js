import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { camVecs } from '../core/mesh-primitives.js';
import { bimSyncStatusHint } from '../drawing/plan-mode-sketch.js';
import { bimPointInPoly } from '../bim/rooms.js';
import { bimAskText } from '../ui/ask.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimUnRead } from '../properties/units-text.js';
import { A3D_UNITS, bimDispLen, bimPropRow } from '../properties/palette.js';
import { bimUnTail } from '../properties/units-project.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimLtMenuOpen } from './layout-tabs.js';
import { bimBdeCommit, bimBdePickable, bimBdeSet, bimBdeWork } from './board-design-edit.js';
import { bimLdrFrameOf, bimLdrIn, bimLdrPlinePts, bimLdrToPaper, bimLdrToView } from './layout-draw.js';
import { A3D_LDR } from './layout-view.js';
import { bimLdrCam, bimLdrTool } from './layout-draw-run.js';
import { bimLdrOverlay } from './layout-point.js';
import { bimMeCut, bimMeHoles, bimMeIn, bimMeSet } from './measures.js';
import { BIM_MK_TOOLS } from './page-markup.js';
import { bimMkMake, bimMkPut, bimMkValue } from './page-markup-run.js';
import { bimMgTake } from './markup-legend-run.js';

/* measure-run.js -- __acad3dV431 (docs/work-orders/v431/SPEC.md): measuring on a sheet: the Measures menu, a click in a room, what is cut out of an area,
   how deep one is. What they come to is measures.js; drawing them is page-markup-run.js. */
var A3D_ME={dp:3};
/* the room of the model that is at p, on the plan under it: {o: the room, F: its viewport, to: a point of the model on the paper}; null.
   C: kept between calls, so that a long list looks at each viewport once */
function bimMeRoom(B,p,C){
  var L=B.objs||[],i,F=null,q,S,V,x,z,R;
  for(i=L.length-1;i>=0&&!F;i--)if(L[i].t==='map'&&bimLdrIn(L[i],p))F=L[i];
  if(!F)return null;
  C=C||{};i=B.id+'/'+F.id;
  if(C[i]===undefined){
    S=bimLdrCam(F);
    C[i]=S&&Math.abs(Math.sin(S.cam.pitch))>0.99?{S:S,V:camVecs({yaw:S.cam.yaw,pitch:S.cam.pitch,dist:1,tx:S.cam.tx,ty:S.cam.ty,tz:S.cam.tz}),R:A3D.objs.filter(function(o){return o.t==='room'&&o.pts&&(!S.levelId||!o.levelId||o.levelId===S.levelId);})}:null;
  }
  if(!C[i])return null;
  S=C[i].S.cam;V=C[i].V;q=bimLdrToView(F,p);x=S.tx+q[0]*V.r[0]+q[1]*V.u[0];z=S.tz+q[0]*V.r[2]+q[1]*V.u[2];
  R=C[i].R.filter(function(o){return bimPointInPoly([x,z],o.pts);}).sort(function(a,b){return (a.area||0)-(b.area||0);})[0];
  return R?{o:R,F:F,to:function(m){var X=m[0]-S.tx,Z=m[1]-S.tz;return bimLdrToPaper(F,[X*V.r[0]+Z*V.r[2],X*V.u[0]+Z*V.u[2]]);}}:null;
}
function bimMeRoomName(o){return [o.number,o.name].filter(Boolean).join(' ');}
/* a click in a room: its outline, as an area with the room's name */
function bimMeRoomPut(p){
  var W=bimBdeWork(),q=bimMeRoom({id:W.B.id,objs:W.objs},p),P,n;
  A3D_LDR.pts=[];
  if(!q){a3dToast(bimLdrFrameOf(W.objs,p,p)?'There is no room there: rooms are made in Building':'Click in a room on a plan');bimLdrOverlay();return true;}
  P=q.o.pts.map(q.to);
  if(!P.every(function(v){return bimLdrIn(q.F,v);}))a3dToast('Part of the room is outside the view: its area is the whole of it');
  n=bimMkMake('mkarea',P,{s:bimMeRoomName(q.o),frame:q.F,ky:1,objs:W.objs});
  if(n)bimMkPut(n,(n.s||'Room')+': '+bimMkValue(n));
  return true;
}
/* the area a ring is cut out of: the one on top that its first point is in */
function bimMeCutPut(H){
  var W=bimBdeWork(),i,n=null,why,P;
  for(i=W.objs.length-1;i>=0&&!n;i--)if(W.objs[i].t==='mk'&&W.objs[i].k==='area'&&bimMeIn(bimLdrPlinePts(W.objs[i]),H[0],0.05)>=0&&bimBdePickable(W,W.objs[i].id))n=W.objs[i];
  why=H.length<3?'Three points at least':!n?'Start inside an area that is measured already':n.fx?'That area is locked':(n.ho||[]).length>=40?'An area has 40 cut out at most':bimMeCut(bimLdrPlinePts(n),bimMeHoles(n),H);
  A3D_LDR.pts=[];
  if(why){a3dToast(why);bimLdrOverlay();bimSyncStatusHint();return true;}
  P=bimMeHoles(n).concat([H]);bimMeSet(n,P);
  A3D_LDR.tool='select';
  if(bimBdeCommit(W,null,[n.id])){A3D_LDR.last='mkcut';A3D_LDR.say='Cut out: '+bimMkValue(n)+' is left';bimSyncStatusHint();}
  return true;
}
/* how deep, before a volume is put down */
function bimMeDeep(n){
  if(!(n.fr||n.den>1)){A3D_LDR.pts=[];a3dToast('A volume is measured inside a view, or on a page of a PDF whose scale is set');bimLdrOverlay();return;}
  bimAskText('How deep is it?',bimDispLen(A3D_ME.dp)+bimUnTail(),'Measure',function(v){
    var d=bimUnRead(v,A3D_UNITS.key);
    if(!(d>0)){a3dToast('That is not a depth: type a length, such as '+bimDispLen(3)+bimUnTail());return;}
    A3D_ME.dp=d;n.dp=Math.round(d*1e4)/1e4;bimMkPut(n,'Volume: '+bimMkValue(n));
  });
}
/* in Properties */
function bimMeProps(n){
  var h='';
  if(n.k==='area'&&(n.fr||n.den>1))h+=bimPropRow('Depth','<input type="text" data-mkf="dp" aria-label="How deep it is: an area with a depth is a volume" value="'+(n.dp?bimEsc(bimDispLen(n.dp)+bimUnTail()):'')+'" placeholder="None: an area">');
  if(n.ho)h+=bimPropRow('Cut out','<button type="button" class="a3d-pedit" data-mka="nocut">Put '+(n.ho.length===1?'it':'all '+n.ho.length)+' back</button>');
  return h;
}
/* a field of them. true: dealt with */
function bimMeField(f,v){
  var d;
  if(f!=='dp')return false;
  d=v.trim()?bimUnRead(v,A3D_UNITS.key):0;
  if(d===null||d<0||d>10000){a3dToast('That is not a depth');refreshProps();return true;}
  bimBdeSet(null,{dp:d?Math.round(d*1e4)/1e4:null});
  return true;
}
function bimMeMenu(b){
  var r=b.getBoundingClientRect();
  bimLtMenuOpen(r.left,r.bottom+4,BIM_MK_TOOLS.filter(function(t){return t[4]==='meas';}).map(function(t){return [t[1],t[0]];}).concat(['-',['Legend of the markups','leg'],['Punch list on the sheet','punch']]),function(k){
    if(k==='leg'||k==='punch')bimMgTake(k,null);else bimLdrTool(k);
  });
}
function bimMeSay(tool,n){
  if(tool==='mkroom')return 'Room area: click in a room on a plan';
  if(tool==='mkcut')return n<1?'Cut out: click its first corner, inside an area':'Cut out: next corner'+(n>2?'. Enter cuts it':'')+', U takes a point back';
  if(tool==='mkper')return n<1?'Perimeter: click its first corner':'Perimeter: next corner'+(n>2?'. Enter closes it':'')+', U takes a point back';
  if(tool==='mkvol')return n<1?'Volume: click its first corner, inside a view':'Volume: next corner'+(n>2?'. Enter closes it, then asks how deep':'')+', U takes a point back';
  if(tool==='mkang')return n<1?'Angle: click a point on one side':n<2?'Angle: click the corner':'Angle: click a point on the other side';
  if(tool==='mkrad')return n<1?'Radius: click a point on the curve':n<2?'Radius: another point on it':'Radius: a third point on it';
  return '';
}
export {
  bimMeCutPut, bimMeDeep, bimMeField, bimMeMenu, bimMeProps, bimMeRoom, bimMeRoomName, bimMeRoomPut, bimMeSay
};
