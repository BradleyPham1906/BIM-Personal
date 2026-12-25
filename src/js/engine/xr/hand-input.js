import { A3D, el } from '../core/state.js';
import { camVecs } from '../core/mesh-primitives.js';
import { toScreen } from '../io/import-entry.js';
import { bimInPointerNext, bimInTwoHand } from './hand-model.js';
import { bimHdPinchPoint } from './hand-pose.js';
import { bimRgGate } from './hand-ring.js';
import { bimHtListen } from './hand-track.js';
import { bimHpHolding } from './hand-physics.js';
import { paint } from '../map/terrain-3d.js';
import { bimRgGestureOn, bimRgOwns } from './hand-ring-ui.js';
import { cvH, cvW } from '../ui/canvas-size.js';

  /* ================= __acad3dV276: one pointer for mouse, touch and hands; two hands on the view (WO-12) =================
     docs/work-orders/v276/SPEC.md parts 1 and 5. Every press, drag, release, click and cancel, whatever made it, goes
     through bimInPointerNext (WO-08) and out to the pointer's listeners (bimHiListen) as {src, type, p}. The mouse and
     touch keep driving the app as they always have; they are read here, not replaced. A hand drives the app the way a
     mouse does: its index knuckle on the screen is the cursor, a pinch is the button,
     and the pointer's answers become the same mouse events the canvas listens to (mousedown on it, mousemove and
     mouseup through to the window, click), so every command takes a hand. A pinch never counts while the palm faces the
     user (bimHdPalmFacing, in hand-track.js). A hand that grabbed an element (hand-physics.js) sends nothing. Both hands
     pinching move, turn about the vertical and scale the view of the model by WO-07's handle bar: the model follows the
     hands (the camera does the opposite), so nothing in the model is changed.
     __acad3dV372 (docs/work-orders/v372/SPEC.md 4.2, 4.5): while the tool ring's gesture is on, a hand's pinch passes the
     gate (bimRgGate), so a fist's pinch does not click before the ring opens; the ring's own hand sends nothing, as a
     held element's does, and a hand that is still pinching when it comes back (from the ring or the two-hand bar) only
     hovers until it lets go. */
  var BIM_HI_PX=6;   /* a pinch moving fewer pixels is still a click */
  var A3D_HI={on:false,mouse:null,hand:{left:null,right:null},was:{left:false,right:false},two:null,subs:[],log:[],sending:false,
    gate:{left:null,right:null},held:{left:false,right:false}};
  function bimHiListen(fn){if(A3D_HI.subs.indexOf(fn)<0)A3D_HI.subs.push(fn);}
  function bimHiEmit(src,emit,p){
    var I=A3D_HI,i,k,e;
    for(i=0;i<emit.length;i++){
      e={src:src,type:emit[i],p:p?p.slice():null};
      I.log.push(e);if(I.log.length>40)I.log.shift();
      for(k=0;k<I.subs.length;k++){try{I.subs[k](e);}catch(eS){console.warn('[BIM] Pointer: a listener failed',eS);}}
    }
  }
  /* the mouse's and a finger's own events, read into the pointer */
  function bimHiInstall(){
    var I=A3D_HI,cv=el.cv;
    if(I.on||!cv)return;
    I.on=true;
    function at(ev){var r=cv.getBoundingClientRect(),t=ev.touches&&ev.touches[0]||ev.changedTouches&&ev.changedTouches[0]||ev;return [t.clientX-r.left,t.clientY-r.top];}
    function feed(src,type,ev){
      if(I.sending)return;   /* the hand's own events are already in */
      var r=bimInPointerNext(I.mouse,{type:type,p:at(ev)},BIM_HI_PX);
      I.mouse=r.state;bimHiEmit(src,r.emit,at(ev));
    }
    cv.addEventListener('mousedown',function(ev){if(ev.button===0)feed('mouse','down',ev);},true);
    window.addEventListener('mousemove',function(ev){if(I.mouse&&I.mouse.phase!=='idle')feed('mouse','move',ev);},true);
    window.addEventListener('mouseup',function(ev){if(I.mouse&&I.mouse.phase!=='idle')feed('mouse','up',ev);},true);
    cv.addEventListener('touchstart',function(ev){if(ev.touches.length===1)feed('touch','down',ev);else if(I.mouse&&I.mouse.phase!=='idle')feed('touch','cancel',ev);},{capture:true,passive:true});
    cv.addEventListener('touchmove',function(ev){if(I.mouse&&I.mouse.phase!=='idle')feed('touch','move',ev);},{capture:true,passive:true});
    cv.addEventListener('touchend',function(ev){if(I.mouse&&I.mouse.phase!=='idle')feed('touch','up',ev);},{capture:true,passive:true});
    cv.addEventListener('touchcancel',function(ev){if(I.mouse&&I.mouse.phase!=='idle')feed('touch','cancel',ev);},{capture:true,passive:true});
    bimHtListen(bimHiHands);
  }
  /* a mouse event at a canvas point, as the browser would send it */
  function bimHiSend(type,p,down){
    var I=A3D_HI,cv=el.cv,r,ev;
    if(!cv)return;
    r=cv.getBoundingClientRect();
    ev=new MouseEvent(type,{bubbles:true,cancelable:true,view:window,clientX:r.left+p[0],clientY:r.top+p[1],button:0,buttons:down?1:0});
    I.sending=true;
    try{cv.dispatchEvent(ev);}finally{I.sending=false;}
  }
  /* the pointer's answers for a hand, as mouse events */
  function bimHiHandEmit(emit,p){
    var i;
    for(i=0;i<emit.length;i++){
      if(emit[i]==='press')bimHiSend('mousedown',p,true);
      else if(emit[i]==='drag')bimHiSend('mousemove',p,true);
      else if(emit[i]==='release')bimHiSend('mouseup',p,false);
      else if(emit[i]==='click')bimHiSend('click',p,false);
      else if(emit[i]==='cancel')bimHiSend('mouseup',p,false);
    }
  }
  /* where a hand points on the screen: its index knuckle (the index proximal joint), which stays put while the thumb
     closes on the index; the pinch point moves as the pinch forms, and turned a click into a drag (the browser check,
     2026-12-10). The research's ray through the index base (research-xr-interaction/devices.md). */
  function bimHiScreen(hd){
    var V=camVecs(A3D.cam),s=toScreen(hd.j[6],V,cvW(),cvH());
    return s?[s[0],s[1]]:null;
  }
  /* every tracker update: one hand's pinch as a pointer, two hands' pinches as the handle bar */
  function bimHiHands(hands){
    var I=A3D_HI,side,hd,p,ev,r,both,pz,evs,g,k;
    both=hands.left&&hands.right&&hands.left.pinch&&hands.right.pinch&&!bimHpHolding('left')&&!bimHpHolding('right')&&
      !bimRgOwns('left')&&!bimRgOwns('right');
    if(both){bimHiTwo(hands);return;}
    if(I.two){I.two=null;bimHiEmit('hands',['dragend'],null);}
    for(side in I.hand){
      if(!I.hand.hasOwnProperty(side))continue;
      hd=hands[side];
      if(!hd){
        if(I.hand[side]&&I.hand[side].phase!=='idle'){r=bimInPointerNext(I.hand[side],{type:'cancel'},BIM_HI_PX);I.hand[side]=r.state;bimHiEmit('hand',r.emit,null);bimHiHandEmit(r.emit,I.last||[0,0]);}
        I.was[side]=false;I.gate[side]=null;I.held[side]=false;continue;
      }
      if(!hd.pinch)I.held[side]=false;
      if(bimHpHolding(side)){I.was[side]=hd.pinch;I.gate[side]=null;continue;}
      if(bimRgOwns(side)){   /* __acad3dV372: the ring has this hand (SPEC 4.5) */
        if(I.hand[side]&&I.hand[side].phase!=='idle'){r=bimInPointerNext(I.hand[side],{type:'cancel'},BIM_HI_PX);I.hand[side]=r.state;bimHiEmit('hand',r.emit,null);bimHiHandEmit(r.emit,I.last||[0,0]);}
        I.was[side]=false;I.gate[side]=null;I.held[side]=!!hd.pinch;continue;
      }
      p=bimHiScreen(hd);
      if(!p)continue;
      I.last=p;
      pz=!!hd.pinch&&!I.held[side];
      if(bimRgGestureOn()){g=bimRgGate(I.gate[side],{pinch:pz,closed:!!hd.closed,t:hd.t,p:p});I.gate[side]=g.g;evs=g.out;}
      else{I.gate[side]=null;ev=pz&&!I.was[side]?'down':!pz&&I.was[side]?'up':'move';evs=[{type:ev,p:p}];}
      I.was[side]=pz;
      for(k=0;k<evs.length;k++){
        if(evs[k].type==='move'&&(!I.hand[side]||I.hand[side].phase==='idle')){bimHiSend('mousemove',evs[k].p,false);continue;}   /* hovering */
        r=bimInPointerNext(I.hand[side],{type:evs[k].type,p:evs[k].p},BIM_HI_PX);
        I.hand[side]=r.state;
        bimHiEmit('hand',r.emit,evs[k].p);bimHiHandEmit(r.emit,evs[k].p);
      }
    }
  }
  /* both hands pinching: the view follows them (WO-07) */
  function bimHiTwo(hands){
    var I=A3D_HI,a=bimHdPinchPoint(hands.left.cam),b=bimHdPinchPoint(hands.right.cam),c=A3D.cam,r,V,k,s;
    ['left','right'].forEach(function(side){
      if(I.hand[side]&&I.hand[side].phase!=='idle'){var q=bimInPointerNext(I.hand[side],{type:'cancel'},BIM_HI_PX);I.hand[side]=q.state;bimHiEmit('hand',q.emit,null);bimHiHandEmit(q.emit,I.last||[0,0]);}
      I.was[side]=false;I.gate[side]=null;I.held[side]=true;   /* __acad3dV372: both still pinching after the bar only hover */
    });
    if(!I.two){I.two={a0:a,b0:b,cam:{yaw:c.yaw,pitch:c.pitch,dist:c.dist,tx:c.tx,ty:c.ty,tz:c.tz}};bimHiEmit('hands',['dragstart'],null);return;}
    r=bimInTwoHand(I.two.a0,I.two.b0,a,b);
    if(!r)return;
    s=Math.max(0.1,Math.min(10,r.s));
    V=camVecs(I.two.cam);k=Math.max(0.05,I.two.cam.dist/0.45);
    c.yaw=I.two.cam.yaw-r.rot;
    c.dist=I.two.cam.dist/s;
    c.tx=I.two.cam.tx-k*(r.t[0]*V.r[0]+r.t[1]*V.u[0]-r.t[2]*V.d[0]);
    c.ty=I.two.cam.ty-k*(r.t[0]*V.r[1]+r.t[1]*V.u[1]-r.t[2]*V.d[1]);
    c.tz=I.two.cam.tz-k*(r.t[0]*V.r[2]+r.t[1]*V.u[2]-r.t[2]*V.d[2]);
    bimHiEmit('hands',['drag'],null);
    paint();
  }
export { A3D_HI, bimHiInstall, bimHiScreen };
