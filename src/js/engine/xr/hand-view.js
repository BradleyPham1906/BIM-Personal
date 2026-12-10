import { A3D, el } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { camVecs } from '../core/mesh-primitives.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { bimRvCamera } from '../render/rendered-scene.js';
import { bimHdCalib, bimHdFrames } from './hand-pose.js';
import { A3D_HT, bimHtSetting, bimHtSettings, bimHtStart, bimHtStop } from './hand-track.js';
import { bimHpMovable, bimHpStart, bimHpStop } from './hand-physics.js';
import { bimHiInstall } from './hand-input.js';
import { bimRvLoad } from '../render/rendered-view.js';
import { cvH, cvW } from '../ui/canvas-size.js';

  /* ================= __acad3dV276: the hands drawn, the panel, HANDS (WO-10, WO-12) =================
     docs/work-orders/v276/SPEC.md parts 1 and 5. The hands are drawn as real hands in every visual style: a clear
     canvas over the view, three.js (runtime/three, loaded as the rendered view loads it) with its XRHandMeshModel and the
     generic hand models of @webxr-input-profiles/assets 1.0.20 (runtime/webxr-hands, MIT), never its CDN default. The
     skeleton drives the bones: each joint's place and orientation (bimHdFrames), brought into the armature's own frame
     (the left model's armature is turned and moved, the right's is not: hand_bone_axes.mjs), so XRHandMeshModel's own
     updateMesh, which copies a joint's pose straight onto its bone, is not used. A small panel over the view: what the
     camera sees, the state, Calibrate, Move by hand, Off. */
  var BIM_HV_HANDS='webxr-hands/1.0.20/',BIM_HV_CAL=0.4;   /* the calibration's distance, metres */
  var A3D_HV={T:null,cv:null,R:null,scene:null,cam:null,models:{},roots:{},ready:{},panel:null,cal:null,raf:0};
  /* the drawing canvas and its three.js scene, made once three.js is there */
  function bimHvEnsure(T){
    var V=A3D_HV,over=el.cv;
    if(V.R&&V.cv&&V.cv.parentNode)return true;
    if(!over||!over.parentNode)return false;
    V.T=T;
    V.cv=document.createElement('canvas');V.cv.className='a3d-hvcanvas';
    over.parentNode.insertBefore(V.cv,over.nextSibling);
    V.R=new T.WebGLRenderer({canvas:V.cv,alpha:true,antialias:true,premultipliedAlpha:true});
    V.R.setClearColor(0x000000,0);
    V.scene=new T.Scene();
    V.scene.add(new T.HemisphereLight(0xffffff,0x667788,2.2));
    var sun=new T.DirectionalLight(0xffffff,1.6);sun.position.set(0.3,1,0.5);V.scene.add(sun);
    V.cam=new T.PerspectiveCamera();V.cam.matrixAutoUpdate=false;
    ['left','right'].forEach(function(side){
      var root=new T.Group(),loader=new T.GLTFLoader();
      root.matrixAutoUpdate=true;root.visible=false;V.scene.add(root);V.roots[side]=root;
      loader.setPath(String(bimLbBase())+BIM_HV_HANDS);
      V.models[side]=new T.XRHandMeshModel(root,{joints:{}},String(bimLbBase())+BIM_HV_HANDS,side,loader,function(obj){
        obj.traverse(function(o){if(o.isMesh){o.material=new T.MeshStandardMaterial({color:0xd8a888,roughness:0.6,metalness:0});}});
        V.ready[side]=true;bimHvDraw();
      });
    });
    return true;
  }
  /* one picture: the camera as the view's, each hand's bones from its skeleton */
  function bimHvDraw(){
    var V=A3D_HV,H=A3D_HT,T=V.T,w,h,dpr,Vv,C,side,hd,m,q,i,arm,inv,mat,P,Q,S,b;
    if(!V.R||!T)return;
    w=cvW();h=cvH();dpr=window.devicePixelRatio||1;
    if(V.cv.width!==Math.round(w*dpr)||V.cv.height!==Math.round(h*dpr)){V.R.setPixelRatio(dpr);V.R.setSize(w,h,false);}
    V.cv.style.width=w+'px';V.cv.style.height=h+'px';
    Vv=camVecs(A3D.cam);C=bimRvCamera(Vv,w,h,A3D.flat,A3D.cam.dist);
    V.cam.matrix.fromArray(C.world);V.cam.matrixWorld.fromArray(C.world);V.cam.matrixWorldInverse.copy(V.cam.matrixWorld).invert();
    V.cam.projectionMatrix.fromArray(C.proj);V.cam.projectionMatrixInverse.copy(V.cam.projectionMatrix).invert();
    for(side in V.roots){
      if(!V.roots.hasOwnProperty(side))continue;
      hd=H.hands[side];m=V.models[side];
      V.roots[side].visible=!!(H.on&&hd&&V.ready[side]&&m&&m.bones.length);
      if(!V.roots[side].visible)continue;
      q=bimHdFrames(hd.j,side);
      if(!q)continue;
      arm=V.roots[side].children[0];
      if(!arm)continue;
      arm.updateMatrix();inv=arm.matrix.clone().invert();
      mat=new T.Matrix4();P=new T.Vector3();Q=new T.Quaternion();S=new T.Vector3(hd.k,hd.k,hd.k);
      for(i=0;i<m.bones.length;i++){
        b=m.bones[i];if(!b)continue;
        mat.compose(P.set(hd.j[i][0],hd.j[i][1],hd.j[i][2]),Q.set(q[i][0],q[i][1],q[i][2],q[i][3]),S);
        mat.premultiply(inv);
        mat.decompose(b.position,b.quaternion,b.scale);
      }
    }
    V.R.render(V.scene,V.cam);
  }
  function bimHvLoop(){
    var V=A3D_HV;
    if(!A3D_HT.on){V.raf=0;return;}
    bimHvDraw();bimHvPanel();
    V.raf=requestAnimationFrame(bimHvLoop);
  }
  /* the panel over the view */
  function bimHvPanel(){
    var V=A3D_HV,H=A3D_HT,vp,p,s,st,v;
    vp=document.querySelector?document.querySelector('#acad3d .a3d-vp'):null;
    if(!H.on){if(V.panel&&V.panel.parentNode)V.panel.parentNode.removeChild(V.panel);V.panel=null;return;}
    if(!vp)return;
    if(!V.panel||!V.panel.parentNode){
      p=document.createElement('div');p.className='a3d-hands';p.setAttribute('role','group');p.setAttribute('aria-label','Hands');
      p.innerHTML='<div class="a3d-hands-cam"></div><div class="a3d-hands-st" aria-live="polite"></div>'+
        '<div class="a3d-hands-row"><button type="button" data-hv="cal" title="Hold an open hand, palm to the camera, '+(BIM_HV_CAL*100)+' cm from it">Calibrate</button>'+
        '<button type="button" data-hv="mov" aria-pressed="false" title="A pinch can pick up the selected elements and move them">Move by hand</button>'+
        '<button type="button" data-hv="off">Off</button></div>';
      p.addEventListener('click',function(ev){
        var t=ev.target&&ev.target.closest?ev.target.closest('[data-hv]'):null,a=t&&t.getAttribute('data-hv');
        if(a==='off')bimHvCommand(false);
        else if(a==='cal')bimHvCalibrate();
        else if(a==='mov')bimHpMovable(!bimHtSettings().movable);
      });
      vp.appendChild(p);V.panel=p;
    }
    p=V.panel;s=bimHtSettings();
    v=p.querySelector('.a3d-hands-cam');
    if(H.video&&v&&!v.firstChild){H.video.className='a3d-hands-video';v.appendChild(H.video);}
    st=V.cal?V.cal.text:(H.st==='running'?((H.hands.left||H.hands.right)?
        ['left','right'].filter(function(k){return H.hands[k];}).map(function(k){var hd=H.hands[k];return k+(hd.palm?' (palm to you)':hd.pinch?' pinching':'')+' at '+Math.round(hd.z*100)+' cm';}).join(', ')
        :'Show your hands to the camera')+' ('+H.fps+' a second, '+(H.mode==='worker'?'worker':'page')+', '+(H.delegate||'')+(s.f?', calibrated':', not calibrated')+')'
      :H.st==='starting'?'Starting the camera and the tracker...':H.err);
    p.querySelector('.a3d-hands-st').textContent=st;
    p.querySelector('[data-hv="mov"]').setAttribute('aria-pressed',s.movable?'true':'false');
    p.querySelector('[data-hv="mov"]').classList.toggle('on',s.movable);
  }
  /* the calibration: an open hand at the marked distance for two seconds; the focal length from its mean span */
  function bimHvCalibrate(){
    var V=A3D_HV,H=A3D_HT,samples=[],t0=performance.now();
    if(!H.on)return false;
    V.cal={text:'Hold one open hand, palm to the camera, '+(BIM_HV_CAL*100)+' cm away...'};
    function take(){
      var hd=H.hands.right||H.hands.left,f,mean,sp;
      if(!V.cal)return;
      if(hd)samples.push({spanPx:hd.spanPx,spanM:hd.span});
      if(performance.now()-t0<2500){V.cal.text='Hold still: '+samples.length+' frames';setTimeout(take,60);return;}
      V.cal=null;
      if(samples.length<8){a3dToast('Calibration needs your hand in view for two seconds. Try again.');return;}
      sp=samples.map(function(s){return s.spanPx;}).sort(function(a,b){return a-b;});
      mean=samples.reduce(function(a,s){return a+s.spanM;},0)/samples.length;
      f=bimHdCalib(mean,sp[Math.floor(sp.length/2)],BIM_HV_CAL);
      if(!f){a3dToast('Calibration failed: the hand was not measured.');return;}
      bimHtSetting('f',f);bimHtSetting('fw',H.w);
      a3dToast('Calibrated: the camera\'s focal length is '+Math.round(f)+' px at '+H.w+' px wide.');
    }
    setTimeout(take,60);
    return true;
  }
  /* HANDS: on or off */
  function bimHvCommand(on){
    var want=typeof on==='boolean'?on:!A3D_HT.on;
    if(!want){
      bimHtStop();bimHpStop();
      if(A3D_HV.cv&&A3D_HV.cv.parentNode)A3D_HV.cv.parentNode.removeChild(A3D_HV.cv);
      if(A3D_HV.R){A3D_HV.R.dispose();}
      A3D_HV.R=null;A3D_HV.cv=null;A3D_HV.roots={};A3D_HV.models={};A3D_HV.ready={};
      bimHvPanel();
      a3dToast('Hands off');
      return false;
    }
    if(!A3D.on){a3dToast('Hands work in the 3D view');return false;}
    bimHiInstall();
    var p=bimHtStart().then(function(){
      return bimRvLoad().then(function(T){bimHvEnsure(T);});
    }).then(function(){
      bimHpStart();
      if(!A3D_HV.raf)A3D_HV.raf=requestAnimationFrame(bimHvLoop);
      a3dToast('Hands on: pinch to click and drag, two hands to move, turn and scale the view');
    },function(e){
      console.warn('[BIM] Hands could not start',e);
      a3dToast('Hands could not start: '+String(e&&e.message||e));
      bimHvPanel();
    });
    bimHvPanel();
    if(!A3D_HV.raf)A3D_HV.raf=requestAnimationFrame(bimHvLoop);
    return p;
  }
  /* the browser check's start: no camera, the tracker's answers fed by hand (bimHtFeed); the drawing, the pointer
     and the physics as HANDS starts them */
  function bimHvTestStart(){
    var H=A3D_HT;
    H.on=true;H.st='running';H.mode='test';H.delegate='none';
    bimHiInstall();
    return bimRvLoad().then(function(T){bimHvEnsure(T);return bimHpStart();}).then(function(){
      if(!A3D_HV.raf)A3D_HV.raf=requestAnimationFrame(bimHvLoop);
      return true;
    });
  }
export { A3D_HV, bimHvCommand, bimHvTestStart };
