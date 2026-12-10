import { A3D, el } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimPropRow } from '../properties/palette.js';
import { refreshProps } from '../site-analysis/panel.js';
import {
  bimHsEyeTan, bimHsHeadQuat, bimHsLayout, bimHsProfileDecode, bimHsRecentre, bimHsSupport, bimHsUrlBytes,
  bimHsYaw
} from './headset.js';
import { A3D_RV, bimRvSetOn } from './rendered-view.js';
import { paint } from '../map/terrain-3d.js';


  /* ===== __acad3dV274 WO-10: the Headset mode of the rendered view (docs/work-orders/v274/SPEC.md part 1) =====
     A phone in a cardboard viewer: the screen split into two eyes on the viewer's lenses, each drawn with the lens
     correction by the rendered view's core (rendered-core.js, stereo), and the view turned by the head (the phone's
     motion sensors: turning only). The walker or the camera moves as before (walk mode's joystick). The viewer's
     settings come from its QR link or default to Google Cardboard v2, kept with this browser's settings. Without motion
     sensors the view is dragged to look around. The camera can show behind the model. A tap at either edge, or
     Escape, ends it. The arithmetic is render/headset.js's (WO-01 to WO-09); this file's own pure parts are below. */
  var BIM_HS_KEY='acad3dHeadsetV1',BIM_HS_EDGE=0.06,BIM_HS_NEAR=0.05,BIM_HS_FAR=20000;
  var BIM_HS_DEFAULT={vendor:'',model:'',sl:0.039,il:0.064,fov:[60,60,60,60],valign:'bottom',tl:0.035,k:[0.34,0.55],button:'magnet'};
  var A3D_HS={on:false,set:null,q:null,yaw0:null,motion:false,events:0,drag:null,look:[0,0],wake:null,video:null,stream:null,
    raf:0,ls:null,last:null};
  /* ---- pure (tests/unit/headset.test.mjs) ---- */
  /* an off-axis projection, column-major, from an eye's field in tangents */
  function bimHsProj(f,n,fa){
    var l=-f.left*n,r=f.right*n,b=-f.bottom*n,t=f.top*n;
    return [2*n/(r-l),0,0,0, 0,2*n/(t-b),0,0, (r+l)/(r-l),(t+b)/(t-b),-(fa+n)/(fa-n),-1, 0,0,-2*fa*n/(fa-n),0];
  }
  /* a quaternion [x, y, z, w] as its rotation's three columns: right, up, back */
  function bimHsAxes(q){
    var x=q[0],y=q[1],z=q[2],w=q[3];
    return {r:[1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w)],u:[2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)],b:[2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)]};
  }
  function bimHsMul(a,b){
    return [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
      a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
  }
  /* the head's turn from a drag (no sensors): yaw about the vertical, then pitch, 'YXZ' as the test page did */
  function bimHsLookQuat(yaw,pitch){
    return bimHsMul([0,Math.sin(yaw/2),0,Math.cos(yaw/2)],[Math.sin(pitch/2),0,0,Math.cos(pitch/2)]);
  }
  /* the two eyes' camera-to-world matrices: the head's turn q after the view's own heading, at the view's eye, each eye
     half the lens spacing to its side */
  function bimHsEyes(eye,heading,q,il){
    var Q=bimHsMul([0,Math.sin(heading/2),0,Math.cos(heading/2)],q),A=bimHsAxes(Q),out=[],s,i,p;
    for(i=0;i<2;i++){
      s=(i?1:-1)*il/2;
      p=[eye[0]+A.r[0]*s,eye[1]+A.r[1]*s,eye[2]+A.r[2]*s];
      out.push([A.r[0],A.r[1],A.r[2],0,A.u[0],A.u[1],A.u[2],0,A.b[0],A.b[1],A.b[2],0,p[0],p[1],p[2],1]);
    }
    return out;
  }
  /* the heading the shaded view looks along: its back vector d turned into a yaw about the vertical */
  function bimHsHeading(d){return Math.atan2(d[0],d[2]);}
  /* this browser's headset settings, cleaned: the viewer's QR link, the screen's pixels an inch, the camera behind */
  function bimHsSetClean(v){
    var o=v&&typeof v==='object'?v:{},ppi=+o.ppi;
    return {url:typeof o.url==='string'?o.url.slice(0,2000):'',ppi:(isFinite(ppi)&&ppi>=100&&ppi<=1000)?ppi:460,cam:o.cam===true};
  }
  /* the viewer's profile from a QR link: {P, note} */
  function bimHsProfileOf(url){
    if(!url)return {P:BIM_HS_DEFAULT,note:'Google Cardboard v2 (the default)'};
    var b=bimHsUrlBytes(url),P=b?bimHsProfileDecode(b):{error:'the viewer settings could not be read'};
    if(!P||P.error)return {P:BIM_HS_DEFAULT,note:'The viewer link could not be read; Google Cardboard v2 is used'};
    return {P:P,note:((P.vendor||'')+' '+(P.model||'')).replace(/^\s+|\s+$/g,'')||'The viewer from its link'};
  }
  /* ---- settings ---- */
  function bimHsSettings(){
    if(A3D_HS.set)return A3D_HS.set;
    var r=null;try{r=JSON.parse(localStorage.getItem(BIM_HS_KEY)||'null');}catch(eS){r=null;}
    A3D_HS.set=bimHsSetClean(r);
    return A3D_HS.set;
  }
  function bimHsSetting(k,v){
    var s=bimHsSettings(),o={url:s.url,ppi:s.ppi,cam:s.cam};
    if(k==='url')o.url=String(v||'').replace(/^\s+|\s+$/g,'');
    else if(k==='ppi')o.ppi=+v;
    else if(k==='cam')o.cam=v===true||v==='1';
    else return false;
    if(k==='url'&&o.url&&!bimHsUrlBytes(o.url)){a3dToast('That link holds no viewer settings: paste the link the viewer\'s QR code opens');return false;}
    A3D_HS.set=bimHsSetClean(o);
    try{localStorage.setItem(BIM_HS_KEY,JSON.stringify(A3D_HS.set));}catch(eW){console.warn('[BIM] Headset: its settings could not be kept',eW);}
    if(k==='cam'&&A3D_HS.on)bimHsCamera(A3D_HS.set.cam);
    A3D_HS.last=null;
    if(A3D.on)paint();
    return true;
  }
  /* ---- the frame: called by bimRvRender while the mode is on ---- */
  function bimHsFrame(V,wD,hD){
    var st=bimHsSettings(),pr=bimHsProfileOf(st.url),P=pr.P,S={w:wD,h:hD,ppi:st.ppi},L=bimHsLayout(P,S),
      q=A3D_HS.motion&&A3D_HS.q?A3D_HS.q:bimHsLookQuat(A3D_HS.look[0],A3D_HS.look[1]),
      tan=[bimHsEyeTan(P,S,L,'left'),bimHsEyeTan(P,S,L,'right')],W=bimHsEyes(V.eye,bimHsHeading(V.d),q,P.il),
      rt=Math.round(Math.min(2048,Math.max(512,hD)));
    A3D_HS.last={P:P,note:pr.note,L:L,tan:tan,q:q};
    return {eyes:[{world:W[0],proj:bimHsProj(tan[0],BIM_HS_NEAR,BIM_HS_FAR)},{world:W[1],proj:bimHsProj(tan[1],BIM_HS_NEAR,BIM_HS_FAR)}],
      tan:tan,lensL:L.lensL,lensR:L.lensR,mpp:L.mpp,sl:P.sl,k:P.k,rt:rt,video:A3D_HS.video&&A3D_HS.video.readyState>=2?A3D_HS.video:null};
  }
  function bimHsOn(){return A3D_HS.on;}
  /* ---- input ---- */
  function bimHsOrient(e){
    var q=bimHsHeadQuat(e.alpha,e.beta,e.gamma,(window.screen&&screen.orientation&&screen.orientation.angle)||window.orientation||0);
    if(!q)return;
    A3D_HS.events++;
    if(A3D_HS.yaw0===null)A3D_HS.yaw0=bimHsYaw(q);
    A3D_HS.q=bimHsRecentre(q,A3D_HS.yaw0);
    A3D_HS.motion=true;
  }
  function bimHsMine(e){return !!el.cv&&e.target===el.cv;}
  function bimHsBlock(e){if(bimHsMine(e))e.stopPropagation();}   /* the shaded view's own orbit and picking wait */
  var BIM_HS_BLOCK=['mousedown','mousemove','mouseup','touchstart','touchmove','wheel','dblclick','contextmenu'];
  function bimHsDown(e){if(!bimHsMine(e))return;e.stopPropagation();A3D_HS.drag={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,moved:false};}
  function bimHsMove(e){
    var d=A3D_HS.drag;if(!d)return;
    e.stopPropagation();
    if(Math.abs(e.clientX-d.x0)+Math.abs(e.clientY-d.y0)>8)d.moved=true;
    if(!A3D_HS.motion){
      A3D_HS.look[0]-=(e.clientX-d.x)*0.005;
      A3D_HS.look[1]=Math.max(-1.4,Math.min(1.4,A3D_HS.look[1]-(e.clientY-d.y)*0.005));
    }
    d.x=e.clientX;d.y=e.clientY;
  }
  function bimHsUp(e){
    var d=A3D_HS.drag,b=el.cv&&el.cv.getBoundingClientRect?el.cv.getBoundingClientRect():{left:0,width:window.innerWidth||1},x;
    A3D_HS.drag=null;
    if(!d)return;
    e.stopPropagation();
    x=(e.clientX-b.left)/(b.width||1);
    if(!d.moved&&(x<BIM_HS_EDGE||x>1-BIM_HS_EDGE))bimHsStop();   /* a tap at either edge of the view */
  }
  function bimHsKey(e){if(e.key==='Escape'&&A3D_HS.on){e.preventDefault();bimHsStop();}}
  function bimHsLoop(){
    A3D_HS.raf=0;
    if(!A3D_HS.on)return;
    if(A3D.on)paint();
    A3D_HS.raf=requestAnimationFrame(bimHsLoop);
  }
  /* ---- the camera behind ---- */
  function bimHsCamera(on){
    if(!on){
      if(A3D_HS.stream){A3D_HS.stream.getTracks().forEach(function(t){t.stop();});A3D_HS.stream=null;}
      A3D_HS.video=null;
      return Promise.resolve(false);
    }
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){a3dToast('This browser cannot show the camera');return Promise.resolve(false);}
    return navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false}).then(function(s){
      if(!A3D_HS.on){s.getTracks().forEach(function(t){t.stop();});return false;}
      var v=document.createElement('video');v.muted=true;v.setAttribute('playsinline','');v.srcObject=s;
      A3D_HS.stream=s;A3D_HS.video=v;
      return v.play().then(function(){return true;});
    }).catch(function(e){
      console.warn('[BIM] Headset: the camera could not start',e);
      a3dToast('The camera could not start: '+String(e&&e.message||e));
      return false;
    });
  }
  /* ---- start and stop ---- */
  /* called from the tap: the motion permission is asked before anything is waited for (web-on-iphone.md F2) */
  function bimHsStart(){
    if(A3D_HS.on)return Promise.resolve(true);
    if(!A3D.on){a3dToast('Open the model (3D) first');return Promise.resolve(false);}
    var sup=bimHsSupport({secure:!!window.isSecureContext,webgl2:typeof WebGL2RenderingContext!=='undefined',
        motion:typeof DeviceOrientationEvent!=='undefined',standalone:!!(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true}),
      ask=window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission,perm;
    if(!sup.ok){a3dToast(sup.notes[0]);return Promise.resolve(false);}
    perm=typeof ask==='function'?ask.call(DeviceOrientationEvent).then(function(s){return s==='granted';},function(){return false;}):Promise.resolve(typeof DeviceOrientationEvent!=='undefined');
    A3D_HS.on=true;A3D_HS.q=null;A3D_HS.yaw0=null;A3D_HS.motion=false;A3D_HS.events=0;A3D_HS.look=[0,0];A3D_HS.last=null;
    window.addEventListener('deviceorientation',bimHsOrient,false);
    window.addEventListener('keydown',bimHsKey,true);
    window.addEventListener('pointerdown',bimHsDown,true);window.addEventListener('pointermove',bimHsMove,true);window.addEventListener('pointerup',bimHsUp,true);
    BIM_HS_BLOCK.forEach(function(n){window.addEventListener(n,bimHsBlock,true);});
    if(navigator.wakeLock&&navigator.wakeLock.request)navigator.wakeLock.request('screen').then(function(l){if(A3D_HS.on)A3D_HS.wake=l;else l.release();},function(){});
    if(bimHsSettings().cam)bimHsCamera(true);
    if(sup.notes.length)a3dToast(sup.notes.join(' '));
    return Promise.all([perm,A3D_RV.on?Promise.resolve(true):bimRvSetOn(true)]).then(function(r){
      if(!A3D_HS.on)return false;
      if(!r[1]){bimHsStop();return false;}
      if(!r[0])a3dToast('Motion sensors not allowed: drag to look around');
      else a3dToast('Headset: put the phone in the viewer. Tap an edge or press Escape to stop.');
      if(!A3D_HS.raf)A3D_HS.raf=requestAnimationFrame(bimHsLoop);
      refreshProps();
      return true;
    });
  }
  function bimHsStop(){
    if(!A3D_HS.on)return false;
    A3D_HS.on=false;
    if(A3D_HS.raf){cancelAnimationFrame(A3D_HS.raf);A3D_HS.raf=0;}
    window.removeEventListener('deviceorientation',bimHsOrient,false);
    window.removeEventListener('keydown',bimHsKey,true);
    window.removeEventListener('pointerdown',bimHsDown,true);window.removeEventListener('pointermove',bimHsMove,true);window.removeEventListener('pointerup',bimHsUp,true);
    BIM_HS_BLOCK.forEach(function(n){window.removeEventListener(n,bimHsBlock,true);});
    if(A3D_HS.wake){try{A3D_HS.wake.release();}catch(eL){console.warn('[BIM] Headset: the screen lock could not be let go',eL);}A3D_HS.wake=null;}
    bimHsCamera(false);
    A3D_RV.sig='';
    if(A3D.on)paint();
    refreshProps();
    a3dToast('Headset off');
    return true;
  }
  function bimHsCommand(){return A3D_HS.on?Promise.resolve(bimHsStop()):bimHsStart();}
  /* the Headset button in Properties: the tap itself starts it, so the motion permission is asked inside it */
  if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('click',function(ev){
    var b=ev.target&&ev.target.closest?ev.target.closest('[data-rvheadset]'):null;
    if(b){ev.preventDefault();bimHsCommand();}
  },false);
  /* Properties > View while the rendered view is on */
  function bimHsPropsHtml(){
    var s=bimHsSettings(),pr=bimHsProfileOf(s.url);
    return bimPropRow('Headset','<button type="button" class="a3d-pbtn" data-rvheadset="1">'+(A3D_HS.on?'Stop the headset view':'Headset view')+'</button>')+
      bimPropRow('Viewer','<input type="url" data-propmodel="rvhsurl" placeholder="The link its QR code opens" value="'+bimEsc(s.url)+'">')+
      bimPropRow('','<span class="a3d-pstatic">'+bimEsc(pr.note)+'</span>')+
      bimPropRow('Screen ppi','<input type="number" min="100" max="1000" step="1" data-propmodel="rvhsppi" value="'+s.ppi+'">')+
      bimPropRow('Camera behind','<select data-propmodel="rvhscam"><option value="1"'+(s.cam?' selected':'')+'>On</option><option value="0"'+(s.cam?'':' selected')+'>Off</option></select>');
  }
export { A3D_HS, bimHsCommand, bimHsFrame, bimHsOn, bimHsPropsHtml, bimHsSetting, bimHsStart, bimHsStop };
