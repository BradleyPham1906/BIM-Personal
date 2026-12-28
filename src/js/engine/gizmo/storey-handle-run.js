import { A3D, el } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { bimIsLocked } from '../bim/import-compliance.js';
import { BIM_MN_MAX, bimMnSet } from '../site-tools/mass-numbers-run.js';
import { paint } from '../map/terrain-3d.js';
import { BIM_SH } from './simple-handles.js';
import { bimPtMeasure } from './pointer-answers.js';
import { BIM_SY, bimSyNear, bimSyPart, bimSyPlace, bimSyTyped, bimSyWord } from './storey-handle.js';
import { bimValueBox } from './gizmo-handles.js';
import { drag } from '../sheets/presentation-panel.js';
import { cvH, cvW } from '../ui/canvas-size.js';

/* storey-handle-run.js -- V388 (docs/work-orders/v388/SPEC.md): the storeys bar of the chosen mass, drawn, pressed, held and typed in, and the keys [ and ].
   The storeys themselves are set by site-tools/mass-numbers-run.js, as the Mass card sets them. */
var A3D_SY={pin:null,hold:0,late:0,ask:false};
/* the mass o as it is measured when its storeys can be changed; null, or why not when say is asked for */
function bimSyOf(o,say){
  var M=o?bimPtMeasure(o):null,why=!o?'':!M?o.name+' has no storeys':bimIsLocked(o)?o.name+' is locked':M.straight?'':o.name+' is not straight up: its storeys follow its height';
  return say?why:why||!o?null:M;
}
function bimSyIds(){return A3D.selSet&&A3D.selSet.length?A3D.selSet.slice():A3D.sel?[A3D.sel]:[];}
/* do the keys have something to change */
function bimSyHas(){return bimSyIds().some(function(id){return !!bimSyOf(objById(id));});}
function bimSyView(id){var c=A3D.cam;return [id,A3D.flat,c.yaw,c.pitch,c.dist,c.tx,c.ty,c.tz,c.sh,cvW(),cvH()].join('|');}
/* does nothing of the page lie over the drawing where the bar s would stand. What only passes over it does not count */
function bimSyOpen(s){
  var q=el.cv.getBoundingClientRect();
  return [s.x+4,s.x+s.w/2,s.x+s.w-4].every(function(x){return [s.y,s.y+s.h].every(function(y){
    var e=document.elementFromPoint(q.left+x,q.top+y);
    return !e||e.nodeType!==1||e===el.cv||!!e.closest('#a3d-valbox,#a3d-objmenu,#a3d-gizmenu,#a3d-toast');
  });});
}
/* where it stands in this paint: R what it keeps clear of and the room there is (bimPtRoom). {x, y, w, h, id, n} or null */
function bimSyAt(ctx,g,R){
  var o=g.ids.length===1?objById(g.ids[0]):null,M=null,pin=A3D_SY.pin,s,w,x0=Infinity,x1=-Infinity,y0=Infinity;
  try{M=bimSyOf(o);}catch(e){console.warn('[BIM] The storeys of '+o.name+' could not be read',e);}
  if(!M)return null;
  if(pin&&pin.view===bimSyView(o.id))s={x:pin.x,y:pin.y,w:pin.w,h:pin.h};
  else{
    A3D_SY.pin=null;
    ctx.save();ctx.font=BIM_SY_FONT;w=Math.ceil(ctx.measureText(bimSyWord(M.n)).width);ctx.restore();
    R.P.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);});
    s=bimSyPlace(R.P,g.roof,[(x0+x1)/2,y0],R.B,g.knob,2*BIM_SY.b+Math.max(w,56)+8,bimSyOpen);
  }
  if(!s)return null;
  s.id=o.id;s.n=M.n;
  if(g.roof&&bimSyNear(s,g.roof.x,g.roof.y,BIM_SH.pick))g.roof=null;   /* the roof has come up to a bar that waits */
  return s;
}
var BIM_SY_FONT='600 13px "Segoe UI",Inter,system-ui,sans-serif';
function bimSyOff(s,part){return part==='less'?s.n<2:part==='more'&&s.n>=BIM_MN_MAX;}
/* hot the part under the pointer, or pressed */
function bimSyDraw(ctx,s,hot){
  var y=s.y+s.h/2,b=BIM_SY.b;
  function box(x,w,r){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,s.y,w,s.h,r);else ctx.rect(x,s.y,w,s.h);}
  ctx.save();ctx.setLineDash([]);ctx.lineCap='round';ctx.textAlign='center';ctx.textBaseline='middle';
  box(s.x,s.w,13);ctx.fillStyle='#ffffff';ctx.strokeStyle='#0d1117';ctx.lineWidth=1.4;ctx.fill();ctx.stroke();
  if(hot&&!bimSyOff(s,hot)){
    box(hot==='less'?s.x+1:hot==='more'?s.x+s.w-b:s.x+b,hot==='n'?s.w-2*b:b-1,hot==='less'?[12,0,0,12]:hot==='more'?[0,12,12,0]:0);
    ctx.fillStyle='#ffd479';ctx.fill();
  }
  ctx.strokeStyle='rgba(13,17,23,0.25)';ctx.lineWidth=1;
  [s.x+b,s.x+s.w-b].forEach(function(x){ctx.beginPath();ctx.moveTo(x,s.y+4);ctx.lineTo(x,s.y+s.h-4);ctx.stroke();});
  ctx.lineWidth=2;
  [['less',s.x+b/2+1],['more',s.x+s.w-b/2-1]].forEach(function(p){
    ctx.strokeStyle=bimSyOff(s,p[0])?'#a8b0b9':'#0d1117';
    ctx.beginPath();ctx.moveTo(p[1]-5,y);ctx.lineTo(p[1]+5,y);
    if(p[0]==='more'){ctx.moveTo(p[1],y-5);ctx.lineTo(p[1],y+5);}
    ctx.stroke();
  });
  ctx.font=BIM_SY_FONT;ctx.fillStyle='#0d1117';ctx.fillText(bimSyWord(s.n),s.x+s.w/2,y+0.5);
  ctx.restore();
}
function bimSyHint(part){
  return part==='n'?'How many storeys it has: click to type another number':
    part==='more'?'One storey more; hold it to go on. The key is ]':'One storey less; hold it to go on. The key is [';
}
/* ---- a press ---- */
function bimSyStop(){clearTimeout(A3D_SY.hold);A3D_SY.hold=0;}
/* it stays where the bar s is */
function bimSyPin(s){A3D_SY.pin={view:bimSyView(s.id),x:s.x,y:s.y,w:s.w,h:s.h};}
/* one storey more or less by the bar, which then waits where it is */
function bimSyGo(d){
  var o=objById(d.st.id),M=bimSyOf(o),n;
  if(!M||document.querySelector('#a3d-filedlg'))return false;
  if(bimSyOff({n:M.n},d.part)){a3dToast(d.part==='less'?'It has one storey':'As many storeys as a mass can have');return false;}
  n=M.n+(d.part==='more'?1:-1);
  bimSyPin(d.st);
  clearTimeout(A3D_SY.late);
  if(d.touch)A3D_SY.late=setTimeout(bimSyLet,BIM_SY.late);
  bimMnSet(o.id,n);
  return true;
}
/* a press on the part of the bar s: the record the drawing keeps until it is let go */
function bimSyPress(s,part,xy,ev){
  var d={st:s,part:part,x0:xy[0],y0:xy[1],x:xy[0],y:xy[1],moved:false,held:false,off:false,touch:!!(ev&&ev.touch),cx:ev?ev.clientX:0,cy:ev?ev.clientY:0};
  bimSyStop();
  if(part!=='n')A3D_SY.hold=setTimeout(function again(){
    if(drag!==d||d.off)return;
    d.held=true;
    if(bimSyGo(d))A3D_SY.hold=setTimeout(again,140);
  },ev&&ev.held?0:450);
  return d;
}
function bimSyMove(d,xy){
  var off=bimSyPart(d.st,xy[0],xy[1])!==d.part;
  if(off!==d.off){d.off=off;if(off)bimSyStop();paint();}
}
function bimSyUp(d){
  bimSyStop();
  if(!d.off&&!d.held){if(d.part==='n')bimSyAsk(d);else bimSyGo(d);}
  paint();
}
/* the pointer has left it, or the finger's wait is over: it goes to its place */
function bimSyLet(xy){
  var p=A3D_SY.pin;
  if(!p||A3D_SY.ask||(xy&&bimSyPart(p,xy[0],xy[1])))return;
  if(drag&&drag.st)return;
  A3D_SY.pin=null;paint();
}
/* a click on the number */
function bimSyAsk(d){
  var id=d.st.id,M=bimSyOf(objById(id));
  if(!M)return;
  bimSyPin(d.st);A3D_SY.ask=true;
  bimValueBox({x:d.cx,y:d.cy,label:'Storeys',value:M.n,hint:'How many storeys; Enter to apply, Esc to cancel',onClose:function(){A3D_SY.ask=false;bimSyLet();},submit:function(text){
    var t=bimSyTyped(text,BIM_MN_MAX);
    if(t.error)return t.error;
    if(!bimSyOf(objById(id))||A3D.sel!==id)return 'The building has changed - choose it again';
    bimMnSet(id,t.n);
    return null;
  }});
}
/* ---- the keys ---- */
/* ] one storey more and [ one less, on every mass that is selected; true when the key was for this */
function bimSyKey(ev){
  var by=ev.key===']'?1:ev.key==='['?-1:0,ids,L,run,why;
  /* on some keyboards a bracket is typed with AltGr, which reads as Ctrl and Alt */
  if(!by||ev.metaKey||((ev.ctrlKey||ev.altKey)&&!(ev.getModifierState&&ev.getModifierState('AltGraph'))))return false;
  if(A3D.sk||A3D.face||A3D.conPick||drag||document.querySelector('#a3d-filedlg'))return false;
  ids=bimSyIds();
  if(!ids.length)return false;
  L=ids.filter(function(id){return !!bimSyOf(objById(id));});
  if(!L.length){why=bimSyOf(objById(ids[0]),true);a3dToast(ids.length===1?why:'None of these has storeys that can be changed');return true;}
  run=L.length>1?'keys:'+L.join():'';
  L.reduce(function(p,id){
    return p.then(function(){
      var o=objById(id),M=bimSyOf(o),n=M?M.n+by:0;
      if(!M||(L.length>1&&(n<1||n>BIM_MN_MAX)))return false;
      if(n<1||n>BIM_MN_MAX){a3dToast(n<1?'It has one storey':'As many storeys as a mass can have');return false;}
      return bimMnSet(id,n,run);
    });
  },Promise.resolve()).catch(function(e){console.warn('[BIM] The storeys could not be changed',e);a3dToast('The storeys could not be changed');});
  return true;
}
window.__acad3dV388='storeysbar,brackets';
window.__a3dStoreysBar=function(){paint();return A3D.gizmo&&A3D.gizmo.storeys?JSON.parse(JSON.stringify(A3D.gizmo.storeys)):null;};
export { bimSyAt, bimSyDraw, bimSyHas, bimSyHint, bimSyKey, bimSyLet, bimSyMove, bimSyPress, bimSyUp };
