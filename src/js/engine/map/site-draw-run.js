import { A3D, A3D_DOCS } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { camVecs } from '../core/mesh-primitives.js';
import { bimEnterDraftingMode, bimSyncStatusHint, setUndoSuspend } from '../drawing/plan-mode-sketch.js';
import { bimRecordCmd } from '../drawing/drawing-input.js';
import { bimLegsFromRing, bimTraverse } from '../survey/survey-arithmetic.js';
import { bimIsProperty } from '../site/property.js';
import { bimZn } from '../site-analysis/zoning-envelope.js';
import { toScreen } from '../io/import-entry.js';
import { bimMapOrigin, bimMapSettings } from './map-tiles.js';
import {
  A3D_SLT, BIM_SL_OWN, bimSltArea, bimSltCity, bimSltClose, bimSltDraw, bimSltFetch, bimSltKey, bimSltM2,
  bimSltReplace, bimSltSet, bimSltUse
} from './site-lots-run.js';
import { bimSltFront } from './site-lots-rules.js';
import { BIM_DL_WHY, bimDlArea, bimDlHits, bimDlRing, bimDlWhy } from './site-draw.js';
import { paint } from './terrain-3d.js';
import { bimFmtLen } from '../gizmo/gizmo-handles.js';
import { bimCameraIsPlan } from '../views/saved-views.js';
import { closeDlg } from '../ui/touch-input.js';
import { cvH, cvW } from '../ui/canvas-size.js';


/* site-draw-run.js -- V386 (docs/work-orders/v386/SPEC.md): a lot drawn on the map. The drawing is the app's own tool (A3D.sk, 'lot'), so
   snaps, typed lengths and the last point back are the ones there are; the card is the lots' own (site-lots-run.js), so what follows a
   lot found by its address follows this one. Where the City's zoning is known it is asked for while the corners are pressed. */
var A3D_DL={n:-1,city:null,key:'',map:''};
/* the map to show, given the project's own: while a lot is drawn or its card is open, the satellite picture (finding an address turns the
   street map on, which shows no fences or walls) or the one its card was asked for. The project's setting is not touched */
function bimDlMap(style){
  if(A3D_SLT.st!=='draw'&&A3D_SLT.st!=='zoning'&&!bimDlOpenLot())return style;
  return A3D_DL.map||(style==='off'||style==='street'?'satellite':style);
}
function bimDlMapTurn(){A3D_DL.map=bimMapSettings().style==='street'?'satellite':'street';bimSltDraw();paint();}
/* the drawn lot whose card is open: its corners can be dragged with nothing selected */
function bimDlOpenLot(){
  var S=A3D_SLT,o=S.st==='used'&&!S.fold&&S.own&&S.own.lot.drawn?objById(S.id):null;
  return o?o.id:null;
}
function bimDlBegin(){
  var org=bimMapOrigin(),s=org?bimSltCity(org):null,c=A3D.cam,plan=bimCameraIsPlan();
  bimSltClose();closeDlg();
  bimEnterDraftingMode();
  bimRecordCmd(bimDlStart,'Draw the lot');
  A3D.sel=null;A3D.sel2=null;A3D.selSet=[];
  A3D.sk={tool:'lot',pts:[],y:0,on:null};
  if(!plan||c.dist>500||Math.abs(c.tx)>300||Math.abs(c.tz)>300){c.tx=0;c.tz=0;c.sh=0;c.dist=150;}
  else if(c.dist<100)c.dist=100;   /* a new project's plan shows less than a lot */
  A3D_DL.key=bimSltKey();A3D_DL.n=-1;A3D_DL.map='';
  A3D_DL.city=s?bimSltFetch(s,bimSltArea(org),org).then(function(r){return r.zones?{svc:s,lots:r.lots,zones:r.zones}:null;}).then(null,function(e){
    if(!(e&&(e.http||e.bad||e.said)))console.warn('[BIM] The zoning of a drawn lot',e);
    return null;
  }):null;
  A3D_SLT.key=A3D_DL.key;A3D_SLT.doc=A3D_DOCS.active;
  bimSltSet('draw');
  return true;
}
/* the command and the buttons: a lot there already is replaced only when asked. A promise of whether the drawing began */
function bimDlStart(){return bimSltReplace('Drawing a lot','Draw a lot').then(function(ok){return ok&&bimDlBegin();});}
/* a corner pressed or typed. xy: the screen's point, when it was pressed */
function bimDlPoint(sk,p,xy){
  var P=sk.pts,n=P.length,V=camVecs(A3D.cam),touch=typeof window.matchMedia==='function'&&window.matchMedia('(pointer:coarse)').matches;
  function by(q,px){var s=xy&&toScreen([q[0],sk.y,q[1]],V,cvW(),cvH());return bimDlRing([q,p]).length<2||!!s&&Math.abs(s[0]-xy[0])<px&&Math.abs(s[1]-xy[1])<px;}
  if(n>=3&&by(P[0],touch?22:9))return bimDlDone();
  if(n&&by(P[n-1],4))return n>=3&&bimDlDone();   /* a double click ends it */
  if(n&&bimDlHits(P,p,false)){a3dToast('That side would cross one already drawn');return false;}
  P.push(p);sk.hover=null;   /* a finger leaves no pointer behind */
  bimSyncStatusHint();paint();
  return true;
}
/* closed: the lot is made, or it says why not and goes on */
function bimDlDone(){
  var sk=A3D.sk,R,why,C=A3D_DL.city,key=A3D_DL.key,doc=A3D_SLT.doc,seq,wait;
  if(!sk||sk.tool!=='lot')return false;
  R=bimDlRing(sk.pts);why=bimDlWhy(R);
  if(why){a3dToast(BIM_DL_WHY[why]);return false;}
  A3D.sk=null;A3D_DL.city=null;
  bimSyncStatusHint();
  if(!C){bimDlUse(R,null);return true;}
  bimSltSet('zoning');seq=A3D_SLT.seq;
  wait=new Promise(function(res){setTimeout(function(){res(null);},8000);});   /* a slow answer does not hold the lot back */
  Promise.race([C,wait]).then(function(city){
    if(seq!==A3D_SLT.seq||key!==bimSltKey()||doc!==A3D_DOCS.active)return;
    bimDlUse(R,city);
  });
  return true;
}
function bimDlUse(R,city){
  var S=A3D_SLT,l={i:'drawn',drawn:true,rings:[{pts:R,hole:false}],p:{}};
  S.svc=city?city.svc:BIM_SL_OWN;S.lots=(city?city.lots:[]).concat([l]);S.zones=city?city.zones:null;
  S.sel=l.i;S.d=0;S.said='';S.st='lots';S.key=bimSltKey();S.doc=A3D_DOCS.active;
  return bimSltUse();
}
/* ---- a corner dragged ---- */
function bimDlCorners(o){
  var g;
  if(!bimIsProperty(o)||!o.drawn)return null;
  g=bimTraverse(o.start,o.legs).ring;
  return g.length===o.legs.length?g:null;
}
/* the corner i of the lot o, at p in the lot's own metres; refused when the sides would cross */
function bimDlDrag(o,i,p){
  var R=bimDlCorners(o);
  if(!R||!R[i])return false;
  R[i]=[p[0],p[1]];
  if(bimDlRing(R).length!==R.length||bimDlWhy(R))return false;
  o.start=R[0];o.legs=bimLegsFromRing(R);
  return true;
}
/* let go: the limits that go by the lot's size or front are worked out again, in the same undo step */
function bimDlDropped(o){
  var S=A3D_SLT;
  if(S.st==='used'&&S.id===o.id&&S.lim&&S.lim.run){setUndoSuspend(true);try{bimSltFront(bimZn().frontLeg||0);}finally{setUndoSuspend(false);}}
}
/* ---- the card ---- */
function bimDlCardHtml(b,row){
  var P=A3D.sk&&A3D.sk.pts||[],n=P.length,R=bimDlRing(P);
  if(A3D_SLT.st==='zoning')return '<b>The lot</b><p>Looking up its zoning ...</p>';
  /* __acad3dV413: one height from the first corner to the last, its buttons there from the start: on a phone it grew over the map, and the next corner's tap was the card's */
  return '<b>Draw the lot'+(n?'  \u00b7  '+n+(n===1?' corner':' corners')+(R.length>2?', '+bimSltM2(bimDlArea(R)):''):'')+'</b><p class="a3d-dlsay">'+(!n?'Press each corner. Start along the street: the first side is taken as the front.':n<3?'Press the next corner, or type a length.':'Press the next corner, or the first one again to close it.')+'</p>'+
    (bimMapOrigin()?'':'<p>The site has no address yet, so there is no map under it.</p>')+
    row(b('done','Finish',true,n<3)+b('back','Corner back',false,!n)+(bimMapOrigin()?b('map',bimMapSettings().style==='street'?'Satellite':'Street map'):'')+b('close','Stop'));
}
/* on every paint while the card is up: it follows the corners, and goes with the tool */
function bimDlFollow(){
  var sk=A3D.sk;
  if(A3D_SLT.st!=='draw')return;
  if(!sk||sk.tool!=='lot'||A3D_SLT.doc!==A3D_DOCS.active){A3D_DL.city=null;bimSltClose();return;}
  if(sk.pts.length!==A3D_DL.n){A3D_DL.n=sk.pts.length;bimSltDraw();}
}
/* ---- on the drawing: the land inside, each side's length, the area, the first corner once it can be closed ---- */
function bimDlLabel(ctx,t,x,y,strong){
  var w;
  ctx.font=(strong?'600 13px':'11px')+' system-ui,sans-serif';w=ctx.measureText(t).width;
  ctx.fillStyle='rgba(20,22,26,0.85)';ctx.fillRect(x-w/2-5,y-9,w+10,18);
  ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,x,y);
}
function bimDlPreview(ctx,V,W,H,sk){
  var h=sk.hover,P=sk.pts,n=P.length,q=h?[h.x,h.z]:null,R=bimDlRing(q?P.concat([q]):P),shut=n>2&&q&&bimDlRing([P[0],q]).length<2,bad=!!q&&n>1&&bimDlHits(P,q,shut),S,s,a,b,x=0,y=0;
  function at(p){return toScreen([p[0],sk.y,p[1]],V,W,H);}
  if(!n)return;
  S=R.map(at);
  ctx.save();
  ctx.beginPath();S.forEach(function(p,i){if(i)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1]);x+=p[0]/S.length;y+=p[1]/S.length;});ctx.closePath();
  if(S.length>2){ctx.fillStyle=bad?'rgba(255,95,86,0.28)':'rgba(31,122,224,0.28)';ctx.fill();}
  ctx.strokeStyle=bad?'#ff5f56':'#7db7ff';ctx.lineWidth=1.4;ctx.setLineDash([6,4]);ctx.stroke();ctx.setLineDash([]);
  s=P.map(at);
  ctx.strokeStyle='#ffffff';ctx.lineWidth=3;ctx.beginPath();s.forEach(function(p,i){if(i)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1]);});ctx.stroke();
  for(var i=0;i<n;i++){
    ctx.fillStyle='#1f7ae0';ctx.strokeStyle='#ffffff';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(s[i][0],s[i][1],i===0&&n>2?8:4.5,0,Math.PI*2);ctx.fill();ctx.stroke();
    if(!i)continue;
    a=s[i-1];b=s[i];
    if(Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])>56)bimDlLabel(ctx,bimFmtLen(Math.sqrt(Math.pow(P[i][0]-P[i-1][0],2)+Math.pow(P[i][1]-P[i-1][1],2))),(a[0]+b[0])/2,(a[1]+b[1])/2);
  }
  if(R.length>2&&!bad&&bimDlArea(R)>=1)bimDlLabel(ctx,bimSltM2(bimDlArea(R)),x,y,true);
  ctx.restore();
}
function bimDlPrompt(n){
  return !n?'Draw the lot  \u00b7  press its first corner, at the street':n<3?'Draw the lot  \u00b7  press the next corner, or type a length + Enter':'Draw the lot  \u00b7  press the next corner, or the first one to close it';
}
export {
  bimDlCardHtml, bimDlCorners, bimDlDone, bimDlDrag, bimDlDropped, bimDlFollow, bimDlMap, bimDlMapTurn,
  bimDlOpenLot, bimDlPoint, bimDlPreview, bimDlPrompt, bimDlStart
};
