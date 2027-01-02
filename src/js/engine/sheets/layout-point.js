import { a3dToast } from '../core/app-util.js';
import { bimDispLen } from '../properties/palette.js';
import { bimUnTail } from '../properties/units-project.js';
import { bimClbE } from '../site-analysis/climate-board.js';
import { bimBobBox, bimBobFind } from './board-objects.js';
import {
  A3D_BDE, bimBdeCommit, bimBdeDragOff, bimBdeFigBox, bimBdePickable, bimBdeSelect, bimBdeWork
} from './board-design-edit.js';
import {
  bimLdrBoxPick, bimLdrDimSvg, bimLdrFlat, bimLdrFrameOf, bimLdrGripTo, bimLdrGrips, bimLdrIn, bimLdrMake,
  bimLdrMany, bimLdrPan, bimLdrPlinePts, bimLdrTyped
} from './layout-draw.js';
import {
  A3D_LDR, bimLdrClick, bimLdrEnter, bimLdrFrame, bimLdrKeepView, bimLdrLeave, bimLdrMm, bimLdrOn, bimLdrPage,
  bimLdrPaper, bimLdrPlace, bimLdrPx, bimLdrStage, bimLdrViewNow, bimLdrViewShow, bimLdrWheel, bimLdrZoomAt
} from './layout-view.js';
import {
  bimLdrCam, bimLdrCatchable, bimLdrDimText, bimLdrFinish, bimLdrImp, bimLdrPaperLen, bimLdrPoint, bimLdrTake,
  bimLdrTbSel, bimLdrTool, bimLdrWrite
} from './layout-draw-run.js';
import { bimTbFieldAt, bimTbFill, bimTbFillAt, bimTbMarks, bimTbWhole } from './title-block-run.js';
import { bimTbListen } from './title-block-edit.js';
import { bimMkIs } from './page-markup.js';
import {
  A3D_MK, bimMkInkOn, bimMkInkTo, bimMkInkUp, bimMkMake, bimMkPreview, bimMkScale, bimMkSvg, bimMkValue
} from './page-markup-run.js';
import { bimMtGhost } from './markup-tools-run.js';
import { bimShCtx, bimShEnded, bimShHold, bimShHoldMove, bimShHoldOff, bimShLift } from './sheet-menu.js';
import { bimSbDraw } from './view-scale-run.js';
import { bimPxAsk, bimPxAt, bimPxRelease } from './page-parents.js';
import { A3D_PXG, bimPxDown, bimPxMarks, bimPxMove, bimPxTip, bimPxUp } from './page-guides.js';
import { bimFwMarks, bimFwPortAt, bimFwPress } from './type-flow-run.js';
import { bimPdfWhole } from './pdf-place.js';
import { bimPfMarks } from './pdf-find.js';

/* layout-point.js -- the pointer and the fingers on a sheet, and what is drawn over it: the preview, the point caught, the grips, the box
   (docs/work-orders/v390/SPEC.md). board-design-edit.js asks these first; false gives the press to it, which selects and moves as on a board. */
function bimLdrCap(ev){try{bimLdrPaper().setPointerCapture(ev.pointerId);}catch(e){}}
/* the grip under the pointer, of the one object selected */
function bimLdrGripAt(ev){
  var S=A3D_BDE.sel,W,f,p,i,G,r=(ev.pointerType==='touch'?18:8)*bimLdrPx();
  if(S.length!==1||A3D_LDR.vp)return null;
  W=bimBdeWork();f=bimBobFind(W.objs,S[0]);
  if(!f||!bimBdePickable(W,S[0]))return null;
  p=bimLdrMm(ev);G=bimLdrGrips(f.n);
  for(i=G.length-1;i>=0;i--)if(Math.abs(G[i][0]-p[0])<r&&Math.abs(G[i][1]-p[1])<r)return {id:S[0],i:i,n0:f.n,n:f.n,at:G[i],moved:false};
  return null;
}
/* the object under the pointer: its id. The sheet's frame is not one: a press on it is a press on the paper */
function bimLdrObjAt(ev){
  var L=document.elementsFromPoint(ev.clientX,ev.clientY),i,e;
  for(i=0;i<L.length;i++){e=L[i].closest('.a3d-ldr-stage [data-bde]');if(e&&!e.classList.contains('a3d-clb-dbdr'))return e.getAttribute('data-bde');}
  return null;
}
function bimLdrDown(ev){
  var P=A3D_LDR,t=ev.target,p,F,g,finger=ev.pointerType==='touch',from,pg;
  if(!bimLdrOn())return false;
  if(!t||!t.closest||!t.closest('.a3d-ldr-stage'))return !!(t&&t.closest&&t.closest('.a3d-ldr'));
  if(t.closest('textarea'))return true;
  if(t.closest('[data-pxr]')){if(P.edit)P.edit.end(true);if(P.tool!=='select')bimLdrTool('select');bimPxDown(ev,bimLdrMm(ev));bimLdrCap(ev);ev.preventDefault();return true;}   /* __acad3dV423: a guide pulled from a ruler */
  if(P.edit)P.edit.end(true);
  try{bimLdrPaper().focus({preventScroll:true});}catch(e){}
  if(finger){P.touch[ev.pointerId]=[ev.clientX,ev.clientY];if(P.tool==='select')bimShHold(ev);if(Object.keys(P.touch).length===2){bimShHoldOff();P.pan=P.down=P.grip=null;A3D_MK.ink=null;bimBdeDragOff();P.pinch=bimLdrPinch();bimLdrCap(ev);return true;}}
  p=bimLdrMm(ev);
  if(ev.button===1||P.space){P.pan={id:ev.pointerId,x:ev.clientX,y:ev.clientY,x0:P.x,y0:P.y};bimLdrCap(ev);ev.preventDefault();return true;}
  if(ev.button===2){if(P.tool!=='select'){bimShEnded();if(!bimLdrFinish())bimLdrTool('select');}return true;}
  if(ev.button>0)return true;
  if(P.tool==='mkpen'){bimMkInkOn(p,ev.pointerId);bimLdrCap(ev);ev.preventDefault();return true;}   /* __acad3dV421 */
  if(P.tool!=='select'){
    P.down={id:ev.pointerId,x:ev.clientX,y:ev.clientY,finger:finger};bimLdrCap(ev);ev.preventDefault();
    if(!finger){from=P.pts[P.pts.length-1];P.at=bimLdrTake(p,from);P.down.n=P.pts.length;P.down.tool=P.tool;bimLdrPoint(P.at);}
    return true;
  }
  if(P.vp){
    F=bimLdrFrame(P.vp);
    if(F&&bimLdrIn(F,p)&&!F.lk){P.drag={id:ev.pointerId,F:F,V:bimLdrViewNow(F),x:ev.clientX,y:ev.clientY};bimLdrCap(ev);}
    else P.pan={id:ev.pointerId,x:ev.clientX,y:ev.clientY,x0:P.x,y0:P.y};
    ev.preventDefault();return true;
  }
  if(ev.shiftKey&&(ev.ctrlKey||ev.metaKey)&&(g=bimPxAt(ev))){ev.preventDefault();bimPxRelease([g]);return true;}   /* __acad3dV423: the parent page's, for this sheet alone */
  if((g=bimFwPortAt(ev,p))){ev.preventDefault();P.port=ev.pointerId;bimLdrCap(ev);bimFwPress(g);return true;}
  if((g=bimLdrGripAt(ev))){P.grip=g;g.pid=ev.pointerId;bimLdrCap(ev);ev.preventDefault();return true;}
  g=bimLdrTbSel();P.tbp=g&&!ev.shiftKey&&bimLdrObjAt(ev)===g.id?[ev.clientX,ev.clientY,g.id]:null;   /* __acad3dV419: a click on the title block already selected is for a value */
  pg=bimPdfWhole(g=bimLdrObjAt(ev));   /* __acad3dV424: a PDF's page as large as the sheet is its ground: a drag over it draws a box, a click picks it */
  if(g&&!pg&&t.closest('[data-bde]')&&bimBdePickable(bimBdeWork(),g))return false;
  if(bimPxDown(ev,p)){bimLdrCap(ev);ev.preventDefault();return true;}   /* __acad3dV423 */
  if(finger){P.pan={id:ev.pointerId,x:ev.clientX,y:ev.clientY,x0:P.x,y0:P.y,tap:true,pg:pg};bimLdrCap(ev);return true;}
  P.box={id:ev.pointerId,a:p,b:p,add:ev.shiftKey,pg:pg};bimLdrCap(ev);ev.preventDefault();
  return true;
}
function bimLdrPinch(){var k=Object.keys(A3D_LDR.touch),a=A3D_LDR.touch[k[0]],b=A3D_LDR.touch[k[1]];return {d:Math.sqrt((a[0]-b[0])*(a[0]-b[0])+(a[1]-b[1])*(a[1]-b[1]))||1,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2};}
function bimLdrMove(ev){
  var P=A3D_LDR,q,p,D,k;
  if(!bimLdrOn())return false;
  bimShHoldMove(ev);
  if(P.touch[ev.pointerId])P.touch[ev.pointerId]=[ev.clientX,ev.clientY];
  if(P.pinch){if(Object.keys(P.touch).length===2){q=bimLdrPinch();P.x+=q.x-P.pinch.x;P.y+=q.y-P.pinch.y;bimLdrZoomAt(q.d/P.pinch.d,q.x,q.y);P.pinch=q;}return true;}
  if(P.pan&&P.pan.id===ev.pointerId){
    if(Math.abs(ev.clientX-P.pan.x)+Math.abs(ev.clientY-P.pan.y)>4)P.pan.moved=true;
    if(P.pan.moved){P.x=P.pan.x0+ev.clientX-P.pan.x;P.y=P.pan.y0+ev.clientY-P.pan.y;P.fit=false;bimLdrPlace();bimLdrOverlay();}
    return true;
  }
  if(P.drag&&P.drag.id===ev.pointerId){
    D=P.drag;k=bimLdrPx();
    if(Math.abs(ev.clientX-D.x)+Math.abs(ev.clientY-D.y)>2)bimLdrViewShow(D.F,bimLdrPan(D.V,(ev.clientX-D.x)*k,(ev.clientY-D.y)*k));
    return true;
  }
  if(!bimLdrStage())return false;
  p=bimLdrMm(ev);
  if(bimPxMove(ev,p))return true;   /* __acad3dV423 */
  if(A3D_MK.ink){if(A3D_MK.ink.id===ev.pointerId){bimMkInkTo(p);bimLdrOverlay();}return true;}   /* __acad3dV421 */
  if(P.grip&&P.grip.pid===ev.pointerId){
    q=bimLdrTake(p,P.grip.at,P.grip.at);P.grip.moved=true;P.grip.n=bimLdrGripTo(P.grip.n0,P.grip.i,q);
    bimLdrOverlay();return true;
  }
  if(P.box&&P.box.id===ev.pointerId){P.box.b=p;bimLdrOverlay();return true;}
  if(P.tool!=='select'){
    if(P.down&&P.down.finger&&Math.abs(ev.clientX-P.down.x)+Math.abs(ev.clientY-P.down.y)>12){P.pan={id:ev.pointerId,x:P.down.x,y:P.down.y,x0:P.x,y0:P.y,moved:true};P.down=null;return true;}
    P.at=bimLdrTake(p,P.pts[P.pts.length-1]);bimLdrOverlay();return true;
  }
  bimLdrStage().classList.toggle('onfld',!!(!A3D_BDE.drag&&(k=bimLdrTbSel())&&bimLdrObjAt(ev)===k.id&&bimTbFieldAt(k,p)));   /* __acad3dV419 */
  return !A3D_BDE.drag;
}
function bimLdrUp(ev){
  var P=A3D_LDR,D,W,f,p,L,fb;
  if(!bimLdrOn())return false;
  bimShLift();
  delete P.touch[ev.pointerId];
  if(bimPxUp(ev))return true;   /* __acad3dV423 */
  if(P.port===ev.pointerId){P.port=null;return true;}
  if(P.tbp)setTimeout(function(){bimLdrTbClick(ev);},60);   /* a value kept by this press drew the sheet again, and then no click comes */
  if(P.pinch){if(!Object.keys(P.touch).length)P.pinch=null;return true;}
  if(P.pan&&P.pan.id===ev.pointerId){D=P.pan;P.pan=null;if(D.tap&&!D.moved&&(A3D_BDE.sel.length||D.pg)){bimBdeSelect(D.pg?[D.pg]:[]);bimLdrOverlay();}return true;}
  if(P.drag&&P.drag.id===ev.pointerId){P.drag=null;bimLdrKeepView();return true;}
  if(A3D_MK.ink&&A3D_MK.ink.id===ev.pointerId){bimMkInkUp();return true;}   /* __acad3dV421 */
  if(P.grip&&P.grip.pid===ev.pointerId){
    D=P.grip;P.grip=null;P.snap=null;
    if(D.moved){W=bimBdeWork();f=bimBobFind(W.objs,D.id);if(f){W.objs[f.i]=D.n;if(D.n.t==='dim'&&D.i<2){delete D.n.m;delete D.n.fs;}bimBdeCommit(W,null,[D.id]);}}
    bimLdrOverlay();return true;
  }
  if(P.box&&P.box.id===ev.pointerId){
    D=P.box;P.box=null;W=bimBdeWork();fb=bimBdeFigBox(W);
    L=Math.abs(D.a[0]-D.b[0])+Math.abs(D.a[1]-D.b[1])<4*bimLdrPx()?D.pg?[D.pg]:[]:bimLdrBoxPick(W.objs.filter(function(n){return n.t!=='border'&&!bimTbWhole(n)&&!bimPdfWhole(n.id)&&bimBdePickable(W,n.id);}).map(function(n){return [n.id,bimBobBox(n,fb)];}).filter(function(q){return q[1];}),D.a,D.b);
    if(D.add)A3D_BDE.sel.forEach(function(x){if(L.indexOf(x)<0)L.push(x);});
    if(L.length||A3D_BDE.sel.length)bimBdeSelect(L);
    bimLdrOverlay();return true;
  }
  if(P.down&&P.down.id===ev.pointerId){
    D=P.down;P.down=null;p=bimLdrMm(ev);
    if(D.finger){P.at=bimLdrTake(p,P.pts[P.pts.length-1]);bimLdrPoint(P.at);}
    else if(P.tool===D.tool&&P.pts.length===D.n+1&&Math.abs(ev.clientX-D.x)+Math.abs(ev.clientY-D.y)>8){P.at=bimLdrTake(p,P.pts[P.pts.length-1]);bimLdrPoint(P.at);}   /* pressed, dragged and let go is two points */
    return true;
  }
  return P.tool!=='select';
}
function bimLdrLost(){bimShLift();var P=A3D_LDR;A3D_PXG.drag=null;P.port=null;P.pan=P.drag=P.grip=P.box=P.down=P.pinch=A3D_MK.ink=null;P.touch={};if(P.pend)bimLdrKeepView();bimLdrOverlay();}
/* a double click: into a viewport, or out of it; a text's words */
function bimLdrDbl(ev){
  if(A3D_LDR.edit)return;   /* its second click opened a value */
  var P=A3D_LDR,t=ev.target,e,W,f,p,F;
  if(!bimLdrOn()||!t.closest('.a3d-ldr-stage')||t.closest('textarea,.a3d-tb-fill'))return;
  if(bimLdrMany(P.tool)){bimLdrFinish();return;}
  if(P.tool!=='select')return;
  p=bimLdrMm(ev);
  if(P.vp){F=bimLdrFrame(P.vp);if(!F||!bimLdrIn(F,p))bimLdrLeave();return;}
  e=bimLdrObjAt(ev);W=bimBdeWork();f=e&&bimBobFind(W.objs,e);
  if(!f){bimPxAsk(ev);return;}   /* __acad3dV423 */
  if(f.n.t==='map')bimLdrEnter(f.n.id);
  else if(f.n.t==='mk'&&f.n.k==='call'&&bimBdePickable(W,f.n.id))bimLdrWrite([f.n.x,f.n.y],f.n.id);   /* __acad3dV421 */
  else if(f.n.t==='text'&&(!f.n.bind||W.B.tbed)&&bimBdePickable(W,f.n.id))bimLdrWrite([f.n.x,f.n.y],f.n.id);
  else if(f.n.t==='tblock'&&bimBdePickable(W,f.n.id)&&!bimTbFillAt(f.n.id,p))a3dToast('Nothing to fill in there. Edit title block, in Properties, changes the design');   /* __acad3dV419 */
}
/* __acad3dV419: as in Revit, one click on a value of the selected title block, not a drag, opens it */
function bimLdrTbClick(ev){
  var P=A3D_LDR,at=P.tbp,n,k;
  P.tbp=null;
  if(!at||P.edit||!bimLdrOn()||P.tool!=='select'||Math.abs(ev.clientX-at[0])+Math.abs(ev.clientY-at[1])>4)return;
  n=bimLdrTbSel();k=n&&n.id===at[2]&&bimTbFieldAt(n,bimLdrMm(ev));
  if(k)bimTbFill(n.id,k);
}
function bimLdrWire(b){
  b.addEventListener('click',bimLdrTbClick);
  bimTbListen(b);   /* __acad3dV419 */
  b.addEventListener('click',bimLdrClick);
  b.addEventListener('dblclick',bimLdrDbl);
  b.addEventListener('wheel',bimLdrWheel,{passive:false});
  b.addEventListener('contextmenu',bimShCtx);   /* __acad3dV428 */
}
document.addEventListener('keyup',function(ev){if(ev.key===' ')A3D_LDR.space=false;});

/* ---- what is drawn over the paper; u is a screen pixel, so its lines and marks keep their size ---- */
function bimLdrOverlay(){
  var P=A3D_LDR,d=bimLdrOn()&&bimLdrPaper(),o=d&&d.querySelector('.a3d-ldr-ov'),pg,u,h='',p,q,n,W,f,F,tip,S,t='';
  bimSbDraw();   /* __acad3dV433 */
  if(!o)return;
  pg=bimLdrPage();u=bimLdrPx();
  o.setAttribute('viewBox','0 0 '+pg.w+' '+pg.h);
  function ln(a,b,c){h+='<line class="'+(c||'pv')+'" x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke-width="'+1.5*u+'"/>';}
  function box(b,c,w){h+='<rect class="'+c+'" x="'+b.x+'" y="'+b.y+'" width="'+b.w+'" height="'+b.h+'" stroke-width="'+(w||1.5)*u+'"'+(c==='cross'?' stroke-dasharray="'+5*u+' '+4*u+'"':'')+'/>';}
  h=bimPfMarks(u)+bimPxMarks(u);   /* __acad3dV424 */   /* __acad3dV423 */
  if(P.vp&&(F=bimLdrFrame(P.vp)))box(F,'vp',4);
  W=A3D_BDE.sel.length===1&&!P.vp?bimBdeWork():null;f=W&&bimBobFind(W.objs,A3D_BDE.sel[0]);
  if(P.grip&&P.grip.moved){
    n=P.grip.n;
    if(n.t==='mk')h+=bimMkSvg(n,0,0,false);   /* __acad3dV421 */
    else if(n.t==='dim')h+=bimLdrDimSvg(n,bimClbE(bimLdrDimText(n)),0,0,false);
    else if(n.t==='line')ln([n.x,n.y],[n.x+n.w,n.y+n.h]);
    else if(n.t==='pline')bimLdrPlinePts(n).forEach(function(a,i,A){if(i||n.cl)ln(A[(i+A.length-1)%A.length],a);});
    else box(n,'pv');
    if(n.t==='mk')t=bimMkValue(n);
    else if(n.t!=='dim')t=n.t==='line'?bimLdrPaperLen(Math.sqrt(n.w*n.w+n.h*n.h)):bimLdrPaperLen(n.w)+' x '+bimLdrPaperLen(n.h);
    P.at=P.grip.n.t==='dim'?null:bimLdrGrips(n)[P.grip.i]||null;
  }else if(f&&!A3D_BDE.drag&&bimBdePickable(W,f.n.id))bimLdrGrips(f.n).forEach(function(g){h+='<rect class="grip" x="'+(g[0]-4.5*u)+'" y="'+(g[1]-4.5*u)+'" width="'+9*u+'" height="'+9*u+'" stroke-width="'+u+'"/>';});
  if(f&&f.n.t==='tblock'&&!A3D_BDE.drag&&!P.grip&&!P.edit)h=bimTbMarks(f.n,W.B,u)+h;   /* __acad3dV419 */
  q=f&&f.n.t==='text'&&!A3D_BDE.drag&&!P.grip&&!P.edit?bimFwMarks(f.n,W,u):'';h+=q;   /* __acad3dV423: its own mark takes the place of the one that says there is more */
  S=q?f.n.id:null;d.querySelectorAll('.a3d-ts-over').forEach(function(e){var b=e.closest('[data-bde]');e.hidden=!!S&&!!b&&b.getAttribute('data-bde')===S;});
  if(A3D_PXG.drag){q=bimPxTip();if(q){t=q.t;P.at=q.p;}}
  if(P.box)box({x:Math.min(P.box.a[0],P.box.b[0]),y:Math.min(P.box.a[1],P.box.b[1]),w:Math.abs(P.box.a[0]-P.box.b[0]),h:Math.abs(P.box.a[1]-P.box.b[1])},P.box.b[0]>=P.box.a[0]?'win':'cross');
  p=P.pts;q=P.at;
  if(P.tool!=='select'&&p.length){
    if(P.typed&&q)q=bimLdrTyped(P.tool,P.typed,p[p.length-1],q,bimLdrImp())||q;
    if(bimMkIs(P.tool)){h+=bimMkPreview(P.tool,q&&!P.edit?p.concat([q]):p);if(q&&p.length<2&&!/^mk(cnt|cloud|hi|plus|box|ell|line|arrow|arc)$/.test(P.tool))ln(p[0],q);}   /* __acad3dV421 */
    else if(P.tool==='line'||P.tool==='pline'||P.tool==='arrow'){p.forEach(function(a,i){if(i)ln(p[i-1],a);});if(q)ln(p[p.length-1],q);}
    else if(q&&(P.tool==='rect'||P.tool==='map'||P.tool==='tframe'))box({x:Math.min(p[0][0],q[0]),y:Math.min(p[0][1],q[1]),w:Math.abs(p[0][0]-q[0]),h:Math.abs(p[0][1]-q[1])},'pv');
    else if(q&&P.tool==='circle')h+='<circle class="pv" cx="'+p[0][0]+'" cy="'+p[0][1]+'" r="'+bimLdrDist(p[0],q)+'" stroke-width="'+1.5*u+'"/>';
    else if(q&&P.tool==='dim'){
      if(p.length===1)ln(p[0],q);
      else{F=bimLdrFrameOf(bimLdrCatchable().W.objs,p[0],p[1]);S=F&&bimLdrCam(F);n=bimLdrMake('dim',[p[0],p[1],q],{frame:F,ky:S?bimLdrFlat(S.cam):1});if(n)h+=bimLdrDimSvg(n,bimClbE(bimLdrDimText(n)),0,0,false);}
    }
    if(q)t=P.typed||bimLdrRead(P.tool,p[p.length-1],q);
  }
  if(A3D_MK.ink)h+=bimMkPreview('mkpen',[]);
  if(P.tool==='mkput'&&q)h+=bimMtGhost(q);   /* __acad3dV428 */
  if(P.snap&&P.tool+(P.grip?'g':'')!=='select')h+=bimLdrMark(P.snap,u);
  o.innerHTML=h;
  tip=bimLdrStage().querySelector('.a3d-ldr-tip');
  if(tip){tip.hidden=!t||!q&&!P.at;if(!tip.hidden){q=q||P.at;tip.textContent=t;tip.style.left=(P.x+q[0]/u+16)+'px';tip.style.top=(P.y+q[1]/u+18)+'px';}}
}
function bimLdrDist(a,b){return Math.sqrt((a[0]-b[0])*(a[0]-b[0])+(a[1]-b[1])*(a[1]-b[1]));}
/* the size beside the pointer: on the paper, and of the model when both ends are in one viewport */
function bimLdrRead(tool,a,b){
  var g,F,S,s;
  if(tool==='dim'||/^mk(call|cnt|put|plus|leg|room)$/.test(tool))return '';
  if(/^mk(len|area|per|vol|cut|ang|rad)$/.test(tool)){g=bimMkScale(tool,A3D_LDR.pts.concat([b]));g=g.flat&&bimMkMake(tool,A3D_LDR.pts.concat([b]),{frame:g.frame,ky:g.ky});return g?bimMkValue(g):'';}   /* __acad3dV421 */
  if(/^(rect|map|tframe|mkcloud|mkhi|mkbox|mkell)$/.test(tool))return bimLdrPaperLen(Math.abs(a[0]-b[0]))+' x '+bimLdrPaperLen(Math.abs(a[1]-b[1]));
  s=(tool==='circle'?'R ':'')+bimLdrPaperLen(bimLdrDist(a,b));
  if(tool!=='circle'){g=Math.round(Math.atan2(a[1]-b[1],b[0]-a[0])*180/Math.PI*10)/10;s+=' < '+(g<0?g+360:g);}
  F=bimLdrFrameOf(bimLdrCatchable().W.objs,a,b);S=F&&bimLdrCam(F);
  if(S&&bimLdrFlat(S.cam)!==null)s+='   ('+bimDispLen(bimLdrDist(a,b)*F.den/1000)+bimUnTail()+' at 1:'+F.den+')';
  return s;
}
/* the mark on the point caught: a square at an end, a triangle at a middle, a ring at a centre, as in the drawing */
function bimLdrMark(s,u){
  var x=s.p[0],y=s.p[1],r=6*u,a=' class="snap" stroke-width="'+2*u+'"';
  if(s.kind==='mid')return '<polygon'+a+' points="'+[[x,y-r],[x+r,y+r*0.8],[x-r,y+r*0.8]].map(function(p){return p.join(',');}).join(' ')+'"/>';
  if(s.kind==='cen')return '<circle'+a+' cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
  return '<rect'+a+' x="'+(x-r)+'" y="'+(y-r)+'" width="'+2*r+'" height="'+2*r+'"/>';
}
export { bimLdrDown, bimLdrLost, bimLdrMove, bimLdrObjAt, bimLdrOverlay, bimLdrUp, bimLdrWire };
