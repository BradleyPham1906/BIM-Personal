import { A3D } from '../core/state.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimUnFeet } from '../properties/units-project.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimScSaid } from './view-scales.js';
import { bimBobFind } from './board-objects.js';
import { bimBdsPx } from './board-design.js';
import { bimBdeCommit, bimBdeWork } from './board-design-edit.js';
import { bimVd3d } from './views-panel.js';
import { bimSfName, bimVnGive, bimVnKeep } from './sheet-fill.js';
import { bimPxIs, bimPxObjs } from './page-parents.js';
import { bimPmWide } from './pdf-make.js';

/* view-titles.js -- V434 (docs/work-orders/v434/SPEC.md): the title under a view on a drawing sheet, its number in a circle, its name over a line and its
   scale under it, the same on the screen and in print; the numbers and the sheet's name kept as the sheet changes. */
var BIM_VT_FONT='Arial,sans-serif';
/* its number on a page, L the page's objects */
function bimVtNo(n,L){return bimVnGive(L)[n.id]||'';}
/* drawn in mm, its left at x and its top at y: {svg, w, h} */
function bimVtDraw(n,no,x,y){
  var nm=n.nm||'',sc=bimVd3d(n.src,A3D.views)?'':bimScSaid(n.den,bimUnFeet(),true),R=3.6,z=no.length>2?6.4/no.length:3.4,
    w=Math.max(18,bimPmWide({'font-family':BIM_VT_FONT,'font-weight':'700'},nm)*3+1,bimPmWide({'font-family':BIM_VT_FONT},sc)*2.3+1),cy=y+R+0.2;
  function f(v){return Math.round(v*1000)/1000;}
  function t(s,tx,ty,fs,more){return s?'<text x="'+f(tx)+'" y="'+f(ty)+'" font-size="'+f(fs)+'" font-family="'+BIM_VT_FONT+'" fill="#0b0b0b"'+more+'>'+bimEsc(s)+'</text>':'';}
  return {w:2*R+1.4+w+0.3,h:2*R+0.4,svg:'<g data-vt="'+bimEsc(n.id)+'"><circle cx="'+f(x+R+0.2)+'" cy="'+f(cy)+'" r="'+R+'" fill="#ffffff" stroke="#0b0b0b" stroke-width="0.35"/>'+
    '<line x1="'+f(x+2*R+0.2)+'" y1="'+f(cy)+'" x2="'+f(x+2*R+1.4+w)+'" y2="'+f(cy)+'" stroke="#0b0b0b" stroke-width="0.35"/>'+
    t(no,x+R+0.2,cy+z*0.36,z,' text-anchor="middle" font-weight="700"')+t(nm,x+2*R+1.6,cy-0.9,3,' font-weight="700"')+t(sc,x+2*R+1.6,cy+2.9,2.3,'')+'</g>'};
}
function bimVtSvg(n,L){return bimVtDraw(n,bimVtNo(n,L),n.x,n.y+n.h+1).svg;}
function bimVtHtml(n,L,ox,oy){
  var T=bimVtDraw(n,bimVtNo(n,L),0,0);
  return '<svg class="a3d-clb-dmapt" aria-hidden="true" viewBox="0 0 '+T.w+' '+T.h+'" style="left:'+bimBdsPx(n.x-ox)+'px;top:'+bimBdsPx(n.y+n.h+1-oy)+'px;width:'+bimBdsPx(T.w)+'px;height:'+bimBdsPx(T.h)+'px">'+T.svg+'</svg>';
}
function bimVtKind(n){return /^plan:/.test(n.src)?'plan':/^elevation:/.test(n.src)?'elev':bimVd3d(n.src,A3D.views)?'3d':'flat';}
/* a sheet about to be kept: its views have their numbers, and its name follows them until someone names it. W: the working copy */
function bimVtSync(W){
  var B=W.B,N,V,s;
  if(!B.drawing||B.tbed)return;
  N=bimVnGive(W.objs);V=W.objs.filter(function(n){return n.t==='map';});
  V.forEach(function(n){n.vno=N[n.id];});
  if(bimPxIs(B)||(B.name!=='Untitled'&&B.name!==B.an))return;
  s=bimSfName(V.map(function(n){return {k:bimVtKind(n),nm:n.nm||''};})).slice(0,80);
  if(s===B.name)return;
  W.set=W.set||{};W.set.name=s;W.set.an=s;W.named=true;
}
/* a number typed in Properties: one that another view has changes places with it */
function bimVtSet(id,v){
  var W=bimBdeWork(),f=W&&bimBobFind(W.objs,id),N,was;
  v=bimVnKeep(v);
  if(!f||f.n.t!=='map')return false;
  N=bimVnGive(W.objs);was=N[id];
  if(!v||v===was){refreshProps();return false;}
  W.objs.forEach(function(n){if(n.t==='map')n.vno=N[n.id]===v?was:N[n.id];});
  f.n.vno=v;
  return bimBdeCommit(W,null,[id]);
}
/* the views of a page of the set, for the marks that lead to them: [{id, no, nm}] */
function bimVtList(e){
  var L=e&&e.t==='board'&&e.b.drawing?bimPxObjs(e.b):[],N=bimVnGive(L);
  return L.filter(function(n){return n.t==='map';}).map(function(n){return {id:n.id,no:N[n.id],nm:n.nm||'View'};}).sort(function(a,b){return (parseFloat(a.no)||0)-(parseFloat(b.no)||0);});
}
export { bimVtHtml, bimVtList, bimVtNo, bimVtSet, bimVtSvg, bimVtSync };
