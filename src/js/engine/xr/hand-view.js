import { A3D, el } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { camVecs } from '../core/mesh-primitives.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { bimRvCamera } from '../render/rendered-scene.js';
import { bimHdFrames } from './hand-pose.js';
import { A3D_HT, bimHtSetting, bimHtSettings, bimHtStart, bimHtStop } from './hand-track.js';
import { bimHpMovable, bimHpStart, bimHpStop } from './hand-physics.js';
import { bimHiInstall } from './hand-input.js';
import {
  A3D_HC, bimHcCancel, bimHcConsent, bimHcForget, bimHcLength, bimHcProject, bimHcProjectOn, bimHcStart,
  bimHcText
} from './hand-calib.js';
import { bimRvLoad } from '../render/rendered-view.js';
import { bimRgClose, bimRgOpen } from './hand-ring-ui.js';
import { cvH, cvW } from '../ui/canvas-size.js';

  /* ================= __acad3dV276: the hands drawn, the panel, HANDS (WO-10, WO-12) =================
     docs/work-orders/v276/SPEC.md parts 1 and 5. The hands are drawn as real hands in every visual style: a clear
     canvas over the view, three.js (runtime/three, loaded as the rendered view loads it) with its XRHandMeshModel and the
     generic hand models of @webxr-input-profiles/assets 1.0.20 (runtime/webxr-hands, MIT), never its CDN default. The
     skeleton drives the bones: each joint's place and orientation (bimHdFrames), brought into the armature's own frame
     (the left model's armature is turned and moved, the right's is not: hand_bone_axes.mjs), so XRHandMeshModel's own
     updateMesh, which copies a joint's pose straight onto its bone, is not used. A small panel over the view: what the
     camera sees, the state, Calibrate, Move by hand, Off (laid out again in V372 C-09: a header, Camera and Settings).
     __acad3dV362 (docs/work-orders/v362/SPEC.md part 7, the owner's D5): how the hand looks, kept in this browser:
     see-through with an outline that brightens on a pinch (the default, as Meta and Ultraleap ship), solid, fingertips
     only, or hidden. A hand the tracker stops updating fades out over BIM_HV_FADE ms, never frozen (Apple's HIG). The
     panel's second row: the look, a typed hand length, Save my hand with this project, Forget my hand. */
  var BIM_HV_HANDS='webxr-hands/1.0.20/';
  var BIM_HV_FADE=300,BIM_HV_STILL=120;   /* ms: the fade, and how long a hand may go without a new frame before it */
  var A3D_HV={T:null,cv:null,R:null,scene:null,cam:null,models:{},roots:{},ready:{},panel:null,raf:0,
    mesh:{},line:{},tips:{},seen:{},look:null,pauto:true,pcam:null,pcamOn:false,pmin:false,settled:false,since:0};
  /* the outline: the hand's own skinned mesh again, its back faces pushed out along the normals */
  function bimHvOutline(T,o){
    var m=new T.MeshBasicMaterial({color:0xffffff,side:T.BackSide,transparent:true,opacity:0.6,depthWrite:false}),c;
    m.onBeforeCompile=function(sh){sh.vertexShader=sh.vertexShader.replace('#include <skinning_vertex>',
      '#include <skinning_vertex>\n\ttransformed += normalize( objectNormal ) * 0.0025;');};
    c=o.clone();c.material=m;c.frustumCulled=false;c.renderOrder=1;
    return c;
  }
  /* how the hand looks: 'clear', 'solid', 'tips' or 'hidden' */
  function bimHvLook(v){
    if(v)bimHtSetting('look',v);
    A3D_HV.look=bimHtSettings().look;
    return A3D_HV.look;
  }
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
        var meshes=[];
        obj.traverse(function(o){if(o.isMesh){o.material=new T.MeshStandardMaterial({color:0xd8a888,roughness:0.6,metalness:0,transparent:true});
          o.frustumCulled=false;meshes.push(o);}});
        if(meshes[0]){V.mesh[side]=meshes[0];V.line[side]=bimHvOutline(T,meshes[0]);meshes[0].parent.add(V.line[side]);}
        V.ready[side]=true;bimHvDraw();
      });
    });
    ['left','right'].forEach(function(side){
      var g=new T.Group(),i,b;
      for(i=0;i<5;i++){b=new T.Mesh(new T.SphereGeometry(0.009,16,12),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.85,depthWrite:false}));g.add(b);}
      g.visible=false;V.scene.add(g);V.tips[side]=g;
    });
    bimHvLook();
    return true;
  }
  /* the look on one hand this frame: a its opacity (the fade), hd the tracker's hand */
  function bimHvStyle(side,a,hd){
    var V=A3D_HV,look=V.look||'clear',m=V.mesh[side],l=V.line[side],g=V.tips[side],tips=[4,9,14,19,24],i,on=hd.pinch;
    if(m){m.visible=look==='clear'||look==='solid';m.material.opacity=(look==='clear'?0.35:1)*a;m.material.depthWrite=look==='solid'&&a>=1;}
    if(l){l.visible=look==='clear';l.material.opacity=(on?0.95:0.6)*a;l.material.color.setHex(on?0x8fd3ff:0xffffff);}
    if(g){
      g.visible=look==='tips';
      if(g.visible)for(i=0;i<5;i++){g.children[i].position.set(hd.j[tips[i]][0],hd.j[tips[i]][1],hd.j[tips[i]][2]);
        g.children[i].scale.setScalar(hd.k);g.children[i].material.opacity=0.85*a;g.children[i].material.color.setHex(on&&i<2?0x8fd3ff:0xffffff);}
    }
    if(V.roots[side])V.roots[side].visible=V.roots[side].visible&&(look==='clear'||look==='solid');
  }
  /* one picture: the camera as the view's, each hand's bones from its skeleton */
  function bimHvDraw(){
    var V=A3D_HV,H=A3D_HT,T=V.T,w,h,dpr,Vv,C,side,hd,m,q,i,arm,inv,mat,P,Q,S,b,a;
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
      if(V.tips[side])V.tips[side].visible=false;
      if(!V.roots[side].visible)continue;
      /* the fade: a hand without a new frame for BIM_HV_STILL ms fades out over BIM_HV_FADE */
      if(!V.seen[side]||V.seen[side].t!==hd.t)V.seen[side]={t:hd.t,at:performance.now()};
      a=1-Math.max(0,performance.now()-V.seen[side].at-BIM_HV_STILL)/BIM_HV_FADE;
      if(a<=0){V.roots[side].visible=false;continue;}
      bimHvStyle(side,Math.min(1,a),hd);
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
  /* __acad3dV372 C-09, the owner, 2026-12-25: "it block certain stuff and i cant hide it". The panel, cleaner: a header
     (a dot for the camera's state, Hands, shrink, off); the state in plain words; Move by hand and Tool ring; Camera and
     Settings closed until opened. Shrunk, it is one line (the dot, the state, Ring), never gone while the camera is on.
     It shrinks itself once a hand has been tracked for BIM_HV_SHRINK ms, unless opened by hand this session;
     calibrating opens it with the camera. Shrunk or open, and Settings, are kept in this browser. */
  var BIM_HV_SHRINK=2000;
  var BIM_HV_IC={down:'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    x:'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'};
  /* the state in plain words; dot 'on' (a hand tracked), 'idle', 'busy' (starting or calibrating) or 'err' */
  function bimHvStatus(H,cal){
    var hs;
    if(cal)return {dot:'busy',text:cal};
    if(H.st==='running'){
      hs=['left','right'].filter(function(k){return H.hands&&H.hands[k];}).map(function(k){return {hd:H.hands[k],u:String(H.hands[k].user||k)};});
      if(!hs.length)return {dot:'idle',text:'Show your hand to the camera'};
      hs.sort(function(a,b){return (a.u==='right'?0:1)-(b.u==='right'?0:1);});
      return {dot:'on',text:hs.map(function(o,i){var hd=o.hd,u=o.u;
        return (i?u:u.charAt(0).toUpperCase()+u.slice(1))+' hand'+(isFinite(hd.z)?', '+Math.round(hd.z*100)+' cm':'')+(hd.palm?', palm to you':hd.pinch?', pinching':'');}).join('; ')};
    }
    if(H.st==='starting')return {dot:'busy',text:'Starting the camera...'};
    return {dot:'err',text:H.err||'The camera is off'};
  }
  /* the tracker's own numbers, under Settings */
  function bimHvInfo(H,s){
    return 'Tracker: '+(H.fps||0)+' frames a second, '+(H.mode==='worker'?'in a worker':'in the page')+
      (H.delegate&&H.delegate!=='none'?', '+H.delegate:'')+'. '+(s.hand?'Fitted to your calibrated hand.':'Not calibrated yet.');
  }
  /* what the panel shows: o.min the kept choice; o.auto, it may still shrink itself; o.seen, ms a hand has been tracked
     without a break; o.settled, that lasted BIM_HV_SHRINK once; o.pcam, the camera's choice this session (null when
     untouched); o.cal, calibrating. Answers {min, cam, shrink (it shrinks itself now), settled}. */
  function bimHvView(o){
    var long=o.seen>=BIM_HV_SHRINK,settled=!!o.settled||long,shrink=!!(o.auto&&!o.min&&!o.cal&&long);
    return {min:!o.cal&&(!!o.min||shrink),cam:!!o.cal||(o.pcam===true||o.pcam===false?o.pcam:!settled),shrink:shrink,settled:settled};
  }
  function bimHvText(e,t){if(e&&e.textContent!==t)e.textContent=t;}
  /* C-09: clear of the tool palette, which floats over everything (z-index 9600), docked at a side or lying flat; found
     by V372's check, where a palette docked right covered the one line. Beside it when they share a height, above it
     when it lies flat under the panel. */
  function bimHvClear(p,vp){
    var tp=document.getElementById('a3d-tpal'),a,b,r,side,right='',bottom='',left='';
    if(tp&&tp.getClientRects().length){
      a=tp.getBoundingClientRect();b=vp.getBoundingClientRect();r=p.getBoundingClientRect();side=tp.getAttribute('data-side');
      if(side==='r'&&a.top<r.bottom&&a.bottom>r.top)right=Math.max(10,Math.round(b.right-a.left+8))+'px';
      else if(side==='l'&&a.right>r.left&&a.top<r.bottom&&a.bottom>r.top)left=Math.round(a.right-b.left+8)+'px';
      else if(!side&&a.left<r.right&&a.right>r.left&&a.top>b.top+b.height/2)bottom=Math.max(44,Math.round(b.bottom-a.top+8))+'px';
    }
    if(p.style.right!==right)p.style.right=right;
    if(p.style.left!==left)p.style.left=left;
    if(p.style.bottom!==bottom)p.style.bottom=bottom;
  }
  /* the panel over the view */
  function bimHvPanel(){
    var V=A3D_HV,H=A3D_HT,vp,p,s,st,v,view,now,b,ti;
    vp=document.querySelector?document.querySelector('#acad3d .a3d-vp'):null;
    if(!H.on){if(V.panel&&V.panel.parentNode)V.panel.parentNode.removeChild(V.panel);V.panel=null;return;}
    if(!vp)return;
    if(!V.panel||!V.panel.parentNode){
      p=document.createElement('div');p.className='a3d-hands';p.setAttribute('role','group');p.setAttribute('aria-label','Hands');
      p.innerHTML='<div class="a3d-hands-h"><span class="a3d-hands-dot" aria-hidden="true"></span><span class="a3d-hands-t">Hands</span>'+
        '<button type="button" class="a3d-hands-pill" data-hv="ringbar" title="The tools in a ring around your hand">Ring</button>'+
        '<button type="button" class="a3d-hands-ic" data-hv="min" aria-expanded="true" aria-label="Shrink to one line" title="Shrink to one line">'+BIM_HV_IC.down+'</button>'+
        '<button type="button" class="a3d-hands-ic" data-hv="off" aria-label="Turn the hands and the camera off" title="Turn the hands and the camera off">'+BIM_HV_IC.x+'</button></div>'+
        '<div class="a3d-hands-st" aria-live="polite"></div>'+
        '<div class="a3d-hands-ask" hidden><button type="button" data-hv="yes">Continue</button><button type="button" data-hv="no">Cancel</button></div>'+
        '<div class="a3d-hands-row"><button type="button" data-hv="mov" aria-pressed="false" title="A pinch can pick up the selected elements and move them">Move by hand</button>'+
        '<button type="button" data-hv="ring" title="The tools in a ring around your hand (the key below Escape also opens it)">Tool ring</button></div>'+
        '<button type="button" class="a3d-hands-sec" data-hv="cam" aria-expanded="false">Camera</button><div class="a3d-hands-cam"></div>'+
        '<button type="button" class="a3d-hands-sec" data-hv="set" aria-expanded="false">Settings</button><div class="a3d-hands-set" hidden>'+
        '<div class="a3d-hands-row"><label>Look <select data-hv="look"><option value="clear">See-through</option><option value="solid">Solid</option>'+
        '<option value="tips">Fingertips</option><option value="hidden">Hidden</option></select></label>'+
        '<label title="Wrist crease to the tip of the middle finger. Sets your hand\'s true size; leave empty to take it from the calibration\'s distance">'+
        'Length <input type="number" data-hv="len" min="14" max="24" step="0.1" inputmode="decimal" placeholder="cm" aria-label="Hand length in centimetres"></label></div>'+
        '<label class="a3d-hands-ck"><input type="checkbox" data-hv="rgg"> Fist opens the tool ring</label>'+
        '<label class="a3d-hands-ck"><input type="checkbox" data-hv="rgd"> Hold still to choose</label>'+
        '<div class="a3d-hands-row"><button type="button" data-hv="cal" title="Learn your hand: hold it open, palm to the camera, 40 cm away, then turn it slowly until its back faces the camera">Calibrate</button>'+
        '<button type="button" data-hv="forget" title="Remove your calibrated hand and everything kept about it from this browser">Forget my hand</button></div>'+
        '<label class="a3d-hands-ck"><input type="checkbox" data-hv="prj"> Save my hand with this project</label>'+
        '<div class="a3d-hands-info"></div></div>';
      p.addEventListener('click',function(ev){
        var t=ev.target&&ev.target.closest?ev.target.closest('[data-hv]'):null,a=t&&t.getAttribute('data-hv');
        if(a)V.pauto=false;   /* C-09: in use, it does not shrink itself */
        if(a==='off')bimHvCommand(false);
        else if(a==='cal')bimHcStart();
        else if(a==='mov')bimHpMovable(!bimHtSettings().movable);
        else if(a==='yes')bimHcConsent(true);
        else if(a==='no')bimHcConsent(false);
        else if(a==='forget')bimHcForget();
        else if(a==='ring'||a==='ringbar')bimRgOpen({by:'button'});
        else if(a==='min')bimHtSetting('panelMin',!V.pmin);
        else if(a==='cam')V.pcam=!V.pcamOn;
        else if(a==='set')bimHtSetting('panelSet',!bimHtSettings().panelSet);
        if(t&&t.tagName==='BUTTON')bimHvPanel();   /* __acad3dV362: a button's answer at once (a checkbox's comes with its change) */
      });
      p.addEventListener('change',function(ev){
        var t=ev.target,a=t&&t.getAttribute&&t.getAttribute('data-hv');
        if(a)V.pauto=false;
        if(a==='look')bimHvLook(t.value);
        else if(a==='len')bimHcLength(t.value);
        else if(a==='prj')t.checked=bimHcProject(t.checked);
        else if(a==='rgg'||a==='rgd')bimHtSetting(a==='rgg'?'ringGesture':'ringDwell',!!t.checked);
      });
      vp.appendChild(p);V.panel=p;
      V.pauto=!bimHtSettings().panelMin;V.pcam=null;V.settled=false;V.since=0;   /* this session's own */
    }
    p=V.panel;s=bimHtSettings();now=performance.now();
    v=p.querySelector('.a3d-hands-cam');
    if(H.video&&v&&!v.firstChild){H.video.className='a3d-hands-video';v.appendChild(H.video);}
    if(!(H.st==='running'&&(H.hands.left||H.hands.right)))V.since=0;else if(!V.since)V.since=now;
    view=bimHvView({min:s.panelMin,auto:V.pauto,seen:V.since?now-V.since:0,settled:V.settled,pcam:V.pcam,cal:!!A3D_HC.st});
    V.settled=view.settled;
    if(view.shrink){V.pauto=false;s=bimHtSetting('panelMin',true);}
    V.pmin=view.min;V.pcamOn=view.cam&&!view.min;
    st=bimHvStatus(H,bimHcText());
    p.classList.toggle('min',view.min);
    if(!(now-(V.clearAt||0)<400)){V.clearAt=now;bimHvClear(p,vp);}
    p.querySelector('.a3d-hands-dot').className='a3d-hands-dot '+st.dot;
    bimHvText(p.querySelector('.a3d-hands-t'),view.min?st.text:'Hands');
    bimHvText(p.querySelector('.a3d-hands-st'),st.text);
    b=p.querySelector('[data-hv="min"]');b.setAttribute('aria-expanded',view.min?'false':'true');
    b.disabled=!!A3D_HC.st;   /* calibrating, at most 7.5 s after the question: it stays open with the camera */
    ti=A3D_HC.st?'Open while calibrating':view.min?'Open the hands panel':'Shrink to one line';
    if(b.title!==ti){b.title=ti;b.setAttribute('aria-label',ti);}
    v.classList.toggle('open',V.pcamOn);   /* closed, it stays drawn 2 px wide (engine-chrome.css): never display:none */
    p.querySelector('[data-hv="cam"]').setAttribute('aria-expanded',V.pcamOn?'true':'false');
    p.querySelector('[data-hv="set"]').setAttribute('aria-expanded',s.panelSet?'true':'false');
    p.querySelector('.a3d-hands-set').hidden=!s.panelSet;
    if(s.panelSet)bimHvText(p.querySelector('.a3d-hands-info'),bimHvInfo(H,s));
    p.querySelector('[data-hv="mov"]').setAttribute('aria-pressed',s.movable?'true':'false');
    p.querySelector('[data-hv="mov"]').classList.toggle('on',s.movable);
    p.querySelector('.a3d-hands-ask').hidden=A3D_HC.st!=='consent';
    v=p.querySelector('[data-hv="look"]');if(v&&document.activeElement!==v&&v.value!==s.look)v.value=s.look;
    v=p.querySelector('[data-hv="len"]');if(v&&document.activeElement!==v)v.value=s.len?(s.len*100).toFixed(1):'';
    v=p.querySelector('[data-hv="prj"]');if(v)v.checked=bimHcProjectOn();
    v=p.querySelector('[data-hv="rgg"]');if(v)v.checked=s.ringGesture;
    v=p.querySelector('[data-hv="rgd"]');if(v)v.checked=s.ringDwell;
    p.querySelector('[data-hv="forget"]').disabled=!s.hand&&!s.consent&&!s.len;
  }
  /* HANDS: on or off */
  function bimHvCommand(on){
    var want=typeof on==='boolean'?on:!A3D_HT.on;
    if(!want){
      bimHcCancel();bimHtStop();bimHpStop();bimRgClose('hands off');
      if(A3D_HV.cv&&A3D_HV.cv.parentNode)A3D_HV.cv.parentNode.removeChild(A3D_HV.cv);
      if(A3D_HV.R){A3D_HV.R.dispose();}
      A3D_HV.R=null;A3D_HV.cv=null;A3D_HV.roots={};A3D_HV.models={};A3D_HV.ready={};A3D_HV.mesh={};A3D_HV.line={};A3D_HV.tips={};A3D_HV.seen={};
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
