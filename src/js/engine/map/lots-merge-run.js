import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { sketchCCW } from '../drawing/drawing-input.js';
import { bimPropertyGeometry } from '../site/property.js';
import { bimEsc } from '../layers/layer-manager.js';
import { A3D_SLT, bimSltDraw, bimSltLimits, bimSltOuter, bimSltSelect } from './site-lots-run.js';
import { bimLjMerge, bimLjSize } from './lots-merge.js';
import { paint } from './terrain-3d.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshHud } from '../bim/region-regenerate.js';
import { bimShadowGround } from '../site/shadows.js';
import { refreshTree } from '../sheets/presentation-panel.js';

/* lots-merge-run.js -- V393 (docs/work-orders/v393/SPEC.md): two of the lots offered made one, taken apart again, and a shape made from a lot. The lots are
   site-lots-run.js's; a merged one is a lot like the others, so what follows a lot (its limits, its front, Use this lot) follows it. */
function bimLjFind(i){return A3D_SLT.lots.filter(function(l){return l.i===i;})[0]||null;}
function bimLjText(a,b,by){return a&&b?a+by+b:a||b||'';}
/* the lots i and j as one, chosen: the merged lot, or null with the reason said */
function bimLjJoin(i,j){
  var S=A3D_SLT,a=bimLjFind(i),b=bimLjFind(j),k=S.svc&&S.svc.keep||{},A,B,m,l,p={},f,da,db;
  S.join=false;
  if(!a||!b||a===b)return null;
  A=bimSltOuter(a);B=bimSltOuter(b);m=bimLjMerge(A,B);
  if(!m){a3dToast('Those two lots do not share a side');bimSltDraw();return null;}
  if(Math.abs(bimLjSize(A))<Math.abs(bimLjSize(B))){l=a;a=b;b=l;}   /* the larger one first: its limits lead */
  for(f in a.p)p[f]=a.p[f];
  if(k.id)p[k.id]=bimLjText(a.p[k.id],b.p[k.id],' + ');
  if(k.address)p[k.address]=bimLjText(a.p[k.address],b.p[k.address],' and ');
  if(k.area)p[k.area]=(parseFloat(a.p[k.area])||0)+(parseFloat(b.p[k.area])||0)||'';
  da=bimSltLimits(a).district;db=bimSltLimits(b).district;
  l={i:S.lots.reduce(function(n,x){return Math.max(n,+x.i||0);},0)+1,p:p,parts:[a,b],lead:a.lead||a,mix:a.mix||b.mix||(da&&db&&da!==db?[da,db]:null),
    rings:[{pts:m.ring,hole:false}].concat(m.holes.map(function(R){return {pts:R,hole:true};}),a.rings.concat(b.rings).filter(function(r){return r.hole;}))};
  S.lots=S.lots.filter(function(x){return x!==a&&x!==b;}).concat([l]);
  bimSltSelect(l.i,0);
  return l;
}
/* the two it was made of */
function bimLjApart(i){
  var S=A3D_SLT,l=bimLjFind(i);
  if(!l||!l.parts)return false;
  S.lots=S.lots.filter(function(x){return x!==l;}).concat(l.parts);
  bimSltSelect(l.parts[0].i,0);
  return true;
}
/* the next lot pressed is merged with the one chosen */
function bimLjAsk(on){
  A3D_SLT.join=!!on&&!!bimLjFind(A3D_SLT.sel);
  bimSltDraw();paint();
  return A3D_SLT.join;
}
/* a press on the lot i while it is asked for: true when it was taken */
function bimLjPress(i){
  var S=A3D_SLT;
  if(!S.join)return false;
  if(i!==S.sel)bimLjJoin(S.sel,i);
  return true;
}
/* a closed shape along a lot's sides, on the ground: to draw in, to set back, to pull up. Its id */
function bimLjShape(ring){
  var n=1,o,y=bimShadowGround();
  if(!ring||ring.length<3)return null;
  while(A3D.objs.some(function(x){return x.name==='Lot shape '+n;}))n++;   /* a loop over names, as a mass's */
  pushUndo();
  o={id:'a3d-'+Date.now().toString(36)+'-'+(A3D.seq++),t:'sketch',name:'Lot shape '+n,col:'#4ea1ff',pos:[0,0,0],y:y,pts:sketchCCW(ring.map(function(p){return [p[0],p[1]];})),closed:true,layer:A3D.activeLayer};
  A3D.objs.push(o);A3D.sel=o.id;A3D.sel2=null;A3D.selSet=[o.id];
  refreshTree();refreshHud();paint();saveSoon();
  a3dToast(o.name+' drawn along the lot. Offset it, draw in it, or pull it up into a mass');
  return o.id;
}
/* from a lot offered, or from the lot in use */
function bimLjShapeOf(i,o){
  var l=o?null:bimLjFind(i),g=o?bimPropertyGeometry(o):null;
  return bimLjShape(l?bimSltOuter(l):g?g.ring:null);
}
/* two zoning districts in one lot: said, not settled */
function bimLjMixHtml(l){
  return l&&l.mix?'<p>The two are in different districts, '+bimEsc(l.mix[0])+' and '+bimEsc(l.mix[1])+'. The limits here are those of the larger one. Ask the city which hold.</p>':'';
}
window.__acad3dV393='sidehandles,tabangle,quickpicks,lotsmerged,pasteontop';
export { bimLjApart, bimLjAsk, bimLjMixHtml, bimLjPress, bimLjShapeOf };
