import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { meshOf } from '../core/mesh-primitives.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimUnLenOr } from '../properties/units-project.js';
import { bimMeshBox } from '../render/gpu-batches.js';
import { bimRvTerrainArrays } from '../render/rendered-scene.js';
import { bimHdCapsules } from './hand-model.js';
import { bimHtListen, bimHtSetting, bimHtSettings } from './hand-track.js';
import { bimHiScreen } from './hand-input.js';
import { paint } from '../map/terrain-3d.js';
import { bimWalkPhys, bimWalkPhysFree, bimWalkPhysSync } from '../walk/walk-physics.js';
import { bimWalkItems, bimWalkLoad, bimWalkTris } from '../walk/walk-mode.js';
import { pick } from '../drawing/sketch-constraints.js';
import { bimPropagateFrom } from '../bim/region-dependents.js';
import { saveSoon } from '../core/objects-save.js';
import { bimShadowGround } from '../site/shadows.js';
import { bimRgOwns } from './hand-ring-ui.js';

  /* ================= __acad3dV276: the simulated hand in Jolt (WO-11) =================
     docs/work-orders/v276/SPEC.md part 5 (D3: Jolt reused, runtime/jolt as the walkthrough loads it). A Jolt world beside
     the walkthrough's (bimWalkPhys's layers: 0 the model, static, one mesh of every shown element; 1 what moves). Each
     hand is 24 capsules, one on each of WO-06's bones, at the hand's scale in the model. Every step each capsule is
     driven by velocity toward its bone (never moved there), under a speed cap, with continuous collision (linear
     cast), and put back on its bone when it falls more than 10 cm (at the hand's scale) behind: the research's blend of
     a soft-contact and a hard-contact hand, ours (research-devices-xr.md). So a fingertip stops on a wall. The
     model's elements are static; with Move by hand on, the selected elements are not in the static mesh: a pinch
     pointing at one grabs it (a box body hung from the thumb tip by a point constraint), and letting go drops it where
     it is, falling under gravity onto the model until it rests. Its place goes into the model as it moves; the whole
     move is one undo step. __acad3dV372, the owner, 2026-12-25: "Drop on release". It kept the hand's speed before,
     and the hands shoved it: drawn 67 times life size in a model seen from 30 m, their capsules are a metre thick, so a
     wall let go slid 167.76 m in V276's check (306.52 m with V372's quicker filter). Now the hands pass through what they
     hold and let go (collision subgroups); only the model stops a fingertip.
     The adapter (bimHpMass to bimHpResting) takes the world W and Jolt J only, so tests/unit/hand-physics.test.mjs
     drives it with the committed runtime in Node; the glue below it reads the engine. */
  var BIM_HP_VMAX=5,BIM_HP_BEHIND=0.10,BIM_HP_DT=1/60;   /* m/s, m at the hand's scale; s */
  /* the masses, kg: a hand bone far heavier than what it holds, so a held element follows the hand and does not pull it
     down (a capsule's own mass at water's density is grams; the unit test's held box fell out of the hand with it) */
  var BIM_HP_BONE_KG=20,BIM_HP_HELD_KG=1;
  function bimHpMass(J,bcs,kg){bcs.mOverrideMassProperties=J.EOverrideMassProperties_CalculateInertia;bcs.mMassPropertiesOverride.mMass=kg;}
  /* a body's collision subgroup: 0 a hand's capsule, 1 an element the hands move; the two never collide (__acad3dV372),
     and both still meet the model, which has no group. The world keeps one table while it lives (bimHpStop frees it). */
  function bimHpGroup(W,id,sub){
    var J=W.J,g;
    if(!W.hpg){W.hpg=new J.GroupFilterTable(2);W.hpg.DisableCollision(0,1);W.hpg.AddRef();}
    g=new J.CollisionGroup(W.hpg,1,sub);W.bi.SetCollisionGroup(id,g);J.destroy(g);
  }
  /* the rotation taking +Y (a Jolt capsule's axis) to the unit vector d, [x, y, z, w] */
  function bimHpAxisQuat(d){
    var c=d[1],ax=[d[2],0,-d[0]],l=Math.sqrt(ax[0]*ax[0]+ax[2]*ax[2]),h;
    if(l<1e-9)return c>0?[0,0,0,1]:[1,0,0,0];
    h=Math.acos(Math.max(-1,Math.min(1,c)))/2;
    return [ax[0]/l*Math.sin(h),0,ax[2]/l*Math.sin(h),Math.cos(h)];
  }
  /* a capsule's centre, half length and rotation from its two ends */
  function bimHpPose(a,b){
    var d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]);
    return {c:[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],half:Math.max(1e-4,l/2),q:l>1e-9?bimHpAxisQuat([d[0]/l,d[1]/l,d[2]/l]):[0,0,0,1]};
  }
  /* a hand's 24 bodies from WO-06's capsules (in the model); answers [{id, body, r, half}] */
  function bimHpHand(W,caps){
    var J=W.J,out=[],i,p,sh,bcs,body,v,q;
    for(i=0;i<caps.length;i++){
      p=bimHpPose(caps[i].a,caps[i].b);
      sh=new J.CapsuleShape(p.half,caps[i].r);
      v=new J.RVec3(p.c[0],p.c[1],p.c[2]);q=new J.Quat(p.q[0],p.q[1],p.q[2],p.q[3]);
      bcs=new J.BodyCreationSettings(sh,v,q,J.EMotionType_Dynamic,1);
      bcs.mGravityFactor=0;bcs.mMotionQuality=J.EMotionQuality_LinearCast;bcs.mLinearDamping=0;bcs.mAngularDamping=1;bimHpMass(J,bcs,BIM_HP_BONE_KG);
      bcs.mAllowedDOFs=J.EAllowedDOFs_TranslationX|J.EAllowedDOFs_TranslationY|J.EAllowedDOFs_TranslationZ;   /* turned by us, never by contacts */
      body=W.bi.CreateBody(bcs);J.destroy(bcs);J.destroy(v);J.destroy(q);
      W.bi.AddBody(body.GetID(),J.EActivation_Activate);bimHpGroup(W,body.GetID(),0);
      out.push({id:body.GetID(),body:body,r:caps[i].r,half:p.half});
    }
    return out;
  }
  /* one step toward the capsules caps: velocities capped at vmax, a body more than behind away put back; s the hand's
     scale. Answers how many were put back. */
  function bimHpDrive(W,bodies,caps,dt,s){
    var J=W.J,i,p,at,dx,dy,dz,l,v,vx,vy,vz,back=0,vm=BIM_HP_VMAX*s,q,rv;
    for(i=0;i<bodies.length&&i<caps.length;i++){
      p=bimHpPose(caps[i].a,caps[i].b);
      at=W.bi.GetPosition(bodies[i].id);
      dx=p.c[0]-at.GetX();dy=p.c[1]-at.GetY();dz=p.c[2]-at.GetZ();l=Math.sqrt(dx*dx+dy*dy+dz*dz);
      q=new J.Quat(p.q[0],p.q[1],p.q[2],p.q[3]);
      if(l>BIM_HP_BEHIND*s){
        rv=new J.RVec3(p.c[0],p.c[1],p.c[2]);v=new J.Vec3(0,0,0);
        W.bi.SetPositionRotationAndVelocity(bodies[i].id,rv,q,v,v);J.destroy(rv);J.destroy(v);back++;
      }else{
        vx=dx/dt;vy=dy/dt;vz=dz/dt;l=Math.sqrt(vx*vx+vy*vy+vz*vz);
        if(l>vm){vx*=vm/l;vy*=vm/l;vz*=vm/l;}
        v=new J.Vec3(vx,vy,vz);
        W.bi.SetRotation(bodies[i].id,q,J.EActivation_Activate);
        W.bi.SetLinearVelocity(bodies[i].id,v);J.destroy(v);
      }
      J.destroy(q);
    }
    return back;
  }
  function bimHpStep(W,dt){W.ji.Step(dt,1);}
  function bimHpWhere(W,id){var p=W.bi.GetPosition(id);return [p.GetX(),p.GetY(),p.GetZ()];}
  /* a box body for an element: its world box [x0, y0, z0, x1, y1, z1], kept upright, falling under gravity */
  function bimHpBox(W,box){
    var J=W.J,h=new J.Vec3(Math.max(0.01,(box[3]-box[0])/2),Math.max(0.01,(box[4]-box[1])/2),Math.max(0.01,(box[5]-box[2])/2)),
      sh=new J.BoxShape(h,0.005),c=new J.RVec3((box[0]+box[3])/2,(box[1]+box[4])/2,(box[2]+box[5])/2),bcs,body;
    bcs=new J.BodyCreationSettings(sh,c,J.Quat.prototype.sIdentity(),J.EMotionType_Dynamic,1);
    bcs.mMotionQuality=J.EMotionQuality_LinearCast;bimHpMass(J,bcs,BIM_HP_HELD_KG);
    bcs.mAllowedDOFs=J.EAllowedDOFs_TranslationX|J.EAllowedDOFs_TranslationY|J.EAllowedDOFs_TranslationZ;
    body=W.bi.CreateBody(bcs);J.destroy(bcs);J.destroy(h);J.destroy(c);
    W.bi.AddBody(body.GetID(),J.EActivation_Activate);bimHpGroup(W,body.GetID(),1);
    return {id:body.GetID(),body:body};
  }
  /* a hand body holds an element body: a point constraint at the element's middle, so the element follows the hand
     body's place and keeps upright (a fixed one would swing it on the lever its distance makes, against its locked turn) */
  function bimHpHold(W,handBody,elemBody){
    var J=W.J,s=new J.PointConstraintSettings(),p=elemBody.GetPosition(),c;
    s.mSpace=J.EConstraintSpace_WorldSpace;
    s.mPoint1=p;s.mPoint2=p;
    c=s.Create(handBody,elemBody);J.destroy(s);
    W.ps.AddConstraint(c);
    return c;
  }
  /* let go: the constraint gone; given the element's body, its speed taken away too, so it drops where it is let go */
  function bimHpLetGo(W,c,id){
    var J=W.J,z;
    if(c)W.ps.RemoveConstraint(c);
    if(id!=null){z=new J.Vec3(0,0,0);W.bi.SetLinearAndAngularVelocity(id,z,z);J.destroy(z);}
  }
  function bimHpDropBody(W,id){W.bi.RemoveBody(id);W.bi.DestroyBody(id);}
  function bimHpResting(W,id){var v=W.bi.GetLinearVelocity(id);return Math.abs(v.GetX())+Math.abs(v.GetY())+Math.abs(v.GetZ())<0.02;}

  /* ---- the glue: the engine's hands, model and selection ---- */
  var A3D_HP={on:false,W:null,hands:{},scale:{},hold:{},was:{},free:[],t:0,raf:0,sync:0};
  function bimHpMovableIds(){
    var ids={},s=(A3D.selSet&&A3D.selSet.length)?A3D.selSet:(A3D.sel?[A3D.sel]:[]),i;
    if(!bimHtSettings().movable)return ids;
    for(i=0;i<s.length;i++)ids[s[i]]=true;
    return ids;
  }
  function bimHpMovable(on){bimHtSetting('movable',!!on);A3D_HP.sync=0;a3dToast(on?'Move by hand: a pinch on a selected element picks it up':'Move by hand off');return !!on;}
  function bimHpHolding(side){return !!A3D_HP.hold[side];}
  /* the static model, without what the hands may move */
  function bimHpSyncModel(){
    var P=A3D_HP,mv=bimHpMovableIds();
    if(!P.W)return;
    var items=bimWalkItems().filter(function(it){return !mv[it.key];}),g=0;
    /* the ground where nothing is, the shadows' (the active level's floor), so a dropped element lands */
    try{g=bimShadowGround();}catch(eG){g=0;}
    if(!isFinite(g))g=0;
    items.push({key:'__ground',sig:'g'+g,ground:g});
    bimWalkPhysSync(P.W,items,function(it){
      if(it.key==='__ground')return new Float32Array([-1000,it.ground,-1000,-1000,it.ground,1000,1000,it.ground,1000,-1000,it.ground,-1000,1000,it.ground,1000,1000,it.ground,-1000]);
      return it.ter?bimRvTerrainArrays(it.ter).op.pos:bimWalkTris(it.o);
    });
  }
  function bimHpStart(){
    var P=A3D_HP;
    if(P.on)return Promise.resolve(true);
    P.on=true;
    return bimWalkLoad().then(function(J){
      if(!P.on)return false;
      P.W=bimWalkPhys(J);bimHpSyncModel();
      bimHtListen(bimHpTrack,true);   /* before the pointer, so a grab is never also a click */
      return true;
    },function(e){P.on=false;console.warn('[BIM] Hands: the physics could not start; the hands still point and pinch',e);a3dToast('The physics hand could not start: '+String(e&&e.message||e));return false;});
  }
  function bimHpStop(){
    var P=A3D_HP,side,k;
    P.on=false;
    if(!P.W)return;
    for(side in P.hold)if(P.hold.hasOwnProperty(side)&&P.hold[side])bimHpRelease(side);
    for(k=0;k<P.free.length;k++)bimHpSettle(P.free[k],true);
    P.free=[];
    for(side in P.hands)if(P.hands.hasOwnProperty(side))P.hands[side].forEach(function(b){bimHpDropBody(P.W,b.id);});
    P.hands={};P.scale={};
    if(P.W.hpg){P.W.hpg.Release();P.W.hpg=null;}
    bimWalkPhysFree(P.W);P.W=null;
  }
  /* each tracker update: the bodies follow, a pinch grabs, the world steps */
  function bimHpTrack(hands){
    var P=A3D_HP,W=P.W,side,hd,caps,now=performance.now(),dt,k;
    if(!P.on||!W)return;
    dt=P.t?Math.min(0.1,Math.max(0.005,(now-P.t)/1000)):BIM_HP_DT;P.t=now;
    if(now-P.sync>1000){P.sync=now;bimHpSyncModel();}
    for(side in {left:1,right:1}){
      hd=hands[side];
      if(!hd){if(P.hold[side])bimHpRelease(side);if(P.hands[side]){P.hands[side].forEach(function(b){bimHpDropBody(W,b.id);});delete P.hands[side];}continue;}
      caps=bimHdCapsules(hd.j,null).map(function(c){c.r=c.r*hd.k;return c;});
      if(!P.hands[side]||Math.abs(P.scale[side]/hd.k-1)>0.1){
        if(P.hold[side])bimHpRelease(side);
        if(P.hands[side])P.hands[side].forEach(function(b){bimHpDropBody(W,b.id);});
        P.hands[side]=bimHpHand(W,caps);P.scale[side]=hd.k;
      }
      bimHpDrive(W,P.hands[side],caps,dt,hd.k);
      if(hd.pinch&&!P.was[side]&&!P.hold[side]&&!bimRgOwns(side))bimHpTryGrab(side,hd);   /* only as a pinch begins; never the tool ring's hand (__acad3dV372) */
      else if(!hd.pinch&&P.hold[side])bimHpRelease(side);
      P.was[side]=hd.pinch;
    }
    bimHpStep(W,dt);
    for(side in P.hold)if(P.hold.hasOwnProperty(side)&&P.hold[side])bimHpFollow(P.hold[side]);
    for(k=P.free.length-1;k>=0;k--){
      bimHpFollow(P.free[k]);
      /* at rest for a quarter of a second, not just still as it is let go */
      P.free[k].still=bimHpResting(W,P.free[k].body.id)?(P.free[k].still||0)+dt:0;
      if(P.free[k].still>=0.25||now-P.free[k].t>8000){bimHpSettle(P.free[k],false);P.free.splice(k,1);}
    }
  }
  /* the movable element the hand points at, picked up as the pinch begins: one camera's depth is too weak to grab on
     contact (research-xr-interaction/devices.md: "grab on pinch, not on contact"), so the hand's screen point (the
     pointer's, bimHiScreen) picks it as a click would. The element hangs from the thumb tip's bone by a point
     constraint at its own middle, so the hand carries it at whatever distance it is. */
  function bimHpTryGrab(side,hd){
    var P=A3D_HP,mv=bimHpMovableIds(),sp=bimHiScreen(hd),o,m,b,p0,box;
    if(!sp)return false;
    o=pick(sp[0],sp[1]);
    if(!o||!mv[o.id])return false;
    m=meshOf(o);if(!m)return false;
    b=bimMeshBox(m);p0=o.pos||[0,0,0];
    box=[b[0]+p0[0],b[1]+p0[1],b[2]+p0[2],b[3]+p0[0],b[4]+p0[1],b[5]+p0[2]];
    pushUndo();
    b=bimHpBox(P.W,box);
    P.hold[side]={o:o,body:b,c:bimHpHold(P.W,P.hands[side][3].body,b.body),
      c0:[(box[0]+box[3])/2,(box[1]+box[4])/2,(box[2]+box[5])/2],p0:p0.slice(),t:performance.now()};
    a3dToast('Picked up '+(o.name||o.t||'the element'));
    return true;
  }
  /* the element's place from its body */
  function bimHpFollow(h){
    var c=bimHpWhere(A3D_HP.W,h.body.id);
    h.o.pos=[h.p0[0]+c[0]-h.c0[0],h.p0[1]+c[1]-h.c0[1],h.p0[2]+c[2]-h.c0[2]];
    paint();
  }
  /* let go: the element drops where it is and falls until it rests (__acad3dV372) */
  function bimHpRelease(side){
    var P=A3D_HP,h=P.hold[side];
    if(!h)return;
    bimHpLetGo(P.W,h.c,h.body.id);h.c=null;h.t=performance.now();
    P.free.push(h);delete P.hold[side];
  }
  /* resting (or the hands off): its place is the model's */
  function bimHpSettle(h,now){
    var P=A3D_HP,d;
    bimHpFollow(h);
    if(h.c)bimHpLetGo(P.W,h.c);
    bimHpDropBody(P.W,h.body.id);
    d=[h.o.pos[0]-h.p0[0],h.o.pos[1]-h.p0[1],h.o.pos[2]-h.p0[2]];
    bimPropagateFrom([h.o.id],'transform',d);
    saveSoon();paint();
    if(!now)a3dToast('Moved '+(h.o.name||h.o.t||'the element')+' by '+bimUnLenOr(Math.sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]),Math.sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]).toFixed(2)+' m'));
  }
export { A3D_HP, bimHpHolding, bimHpMovable, bimHpStart, bimHpStop, bimHpWhere };
