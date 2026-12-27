import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { A3D_TYPING, bimSyncStatusHint } from './plan-mode-sketch.js';
import { bimParseCoordInput, skPlacePoint } from './drawing-input.js';
import { bimUnPart, bimUnTyped } from '../properties/units-project.js';
import { toScreen } from '../io/import-entry.js';
import { paint } from '../map/terrain-3d.js';
import { saveSoon } from '../core/objects-save.js';
import { bimLkInk } from '../ui/light-look.js';

/* type-fields.js -- V393 (docs/work-orders/v393/SPEC.md): while a side is drawn, a length, Tab, its angle; for a rectangle, one side, Tab, the other.
   What is typed now is A3D_TYPING.buf; at says which of the two it is ('' before the first Tab), and other is the one left. */
var BIM_TY_RUN={line:1,poly:1,lot:1,wall:1,stair:1,arc:1,boundary:1,hatch:1,move:1,copy:1,stretch:1,wipeout:1,inqdist:1,inqarea:1};
/* the pair a tool takes: 'len' and 'ang', 'w' and 'd', or null */
function bimTyPair(sk){return !sk||!sk.pts||!sk.pts.length?null:sk.tool==='rect'?['w','d']:BIM_TY_RUN[sk.tool]?['len','ang']:null;}
/* Tab: T as it is after it. A coordinate (3,4 or 5<45) has no second part to go to. */
function bimTyTab(T,sk){
  var P=bimTyPair(sk),b;
  if(!P||!T.active)return T;
  if(!T.at)return /[,<@#]/.test(T.buf)?T:{active:true,buf:'',at:P[1],other:T.buf};
  b=T.at===P[0]?P[1]:P[0];
  return {active:true,buf:T.other,at:b,other:T.buf};
}
/* may this key be typed into the field T is in */
function bimTyTakes(T,key){return !T.at||(T.at==='ang'?/^[0-9.-]$/:/^[0-9.'"\/-]$/).test(key);}
/* Backspace; out of an empty second field, back to the first */
function bimTyBack(T){
  if(T.buf)return T.at||T.buf.length>1?{active:true,buf:T.buf.slice(0,-1),at:T.at,other:T.other}:{active:false,buf:'',at:'',other:''};
  return T.other?{active:true,buf:T.other,at:'',other:''}:{active:false,buf:'',at:'',other:''};
}
/* the two parts in their order, as typed */
function bimTyParts(T){return T.at==='ang'||T.at==='d'?[T.other,T.buf]:[T.buf,T.other];}
/* where the point goes: [x, z], or null while it cannot be read. to: where the pointer is, for the way a rectangle goes */
function bimTyPoint(T,sk,to){
  var P,a,b,l,v=(sk.pts||[])[(sk.pts||[]).length-1];
  if(!T.at||!v)return null;
  P=bimTyParts(T);a=bimUnPart(P[0]);
  if(T.at==='w'||T.at==='d'){
    b=bimUnPart(P[1]);
    if(!(a>0)||!(b>0))return null;
    l=to||{x:v[0]+1,z:v[1]+1};
    return [v[0]+(l.x<v[0]?-a:a),v[1]+(l.z<v[1]?-b:b)];
  }
  if(!(a>0))return null;
  if(P[1]==='')return bimParseCoordInput(P[0],sk);
  b=parseFloat(P[1]);
  return isFinite(b)?[v[0]+Math.cos(b*Math.PI/180)*a,v[1]-Math.sin(b*Math.PI/180)*a]:null;
}
/* the words by the pointer; the part being typed ends in _ */
function bimTySay(T){
  var P,s;
  if(!T.at)return T.buf?bimUnTyped(T.buf):'0';
  P=bimTyParts(T);s=T.at==='ang'||T.at==='d'?1:0;
  P=P.map(function(p,i){return p+(i===s?'_':'');});
  return T.at==='w'||T.at==='d'?P[0]+' \u00d7 '+P[1]:P[0]+(P[1]?' < '+P[1]+'\u00b0':'');
}
/* what Tab would do now, for the prompt */
function bimTyNext(T,sk){
  var P=bimTyPair(sk);
  if(!P||!T.active||(!T.at&&/[,<@#]/.test(T.buf)))return '';
  return '   Tab: '+(T.at===P[1]?(P[0]==='w'?'the first side':'the length'):P[0]==='w'?'the other side':'the angle');
}
/* ---- on the page ---- */
function bimTySet(T){A3D_TYPING.active=T.active;A3D_TYPING.buf=T.buf;A3D_TYPING.at=T.at||'';A3D_TYPING.other=T.other||'';}
function bimTyClear(){bimTySet({active:false,buf:''});}
/* where what is typed would put the point, so it is seen before Enter */
function bimTyAim(sk){
  if(!A3D_TYPING.active||!bimTyPair(sk))return null;
  if(A3D_TYPING.at)return bimTyPoint(A3D_TYPING,sk,sk.hover);
  return sk.tool==='rect'&&!/[,<]/.test(A3D_TYPING.buf)?null:bimParseCoordInput(A3D_TYPING.buf,sk);
}
function bimTyDraw(ctx,V,W,H,sk){
  var p=bimTyAim(sk),v,P;
  if(!p)return null;
  v=sk.pts[sk.pts.length-1];
  P=(sk.tool==='rect'?[v,[p[0],v[1]],p,[v[0],p[1]],v]:[v,p]).map(function(q){return toScreen([q[0],sk.y,q[1]],V,W,H);});
  if(P.some(function(q){return !isFinite(q[0]+q[1]);}))return null;
  ctx.save();ctx.strokeStyle=ctx.fillStyle=bimLkInk('#ffd479');ctx.lineWidth=2;ctx.setLineDash([]);
  ctx.beginPath();P.forEach(function(q,i){if(i)ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1]);});ctx.stroke();
  v=P[sk.tool==='rect'?2:1];
  ctx.beginPath();ctx.arc(v[0],v[1],3.5,0,Math.PI*2);ctx.fill();ctx.restore();
  return v;
}
/* a key while a tool takes points and something is typed: true when it was one of these */
function bimTyKey(ev){
  var T=A3D_TYPING,sk=A3D.sk,p;
  if(!T.active||ev.ctrlKey||ev.metaKey)return false;
  if(ev.key==='Tab')bimTySet(bimTyTab(T,sk));
  else if(ev.key==='Backspace')bimTySet(bimTyBack(T));
  else if(T.at&&ev.key.length===1&&ev.key!==' '){
    if(!bimTyTakes(T,ev.key))return true;
    T.buf+=ev.key;
  }else if(T.at&&(ev.key==='Enter'||ev.key===' ')){
    p=bimTyPoint(T,sk,sk.hover);
    if(!p){a3dToast(T.at==='w'||T.at==='d'?'Type both sides: Tab goes from one to the other':'Type a length, then Tab and its angle in degrees');return true;}
    bimTyClear();
    skPlacePoint(p[0],p[1],null);
    saveSoon();
  }else return false;
  bimSyncStatusHint();paint();
  return true;
}
export { bimTyClear, bimTyDraw, bimTyKey, bimTyNext, bimTySay };
