import { A3D } from '../core/state.js';
import { camVecs } from '../core/mesh-primitives.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { bimHdEuro, bimHdFrom21, bimHdPalmFacing, bimHdPinch } from './hand-model.js';
import { bimHdFocal, bimHdToCamera, bimHdToWorld } from './hand-pose.js';

  /* ================= __acad3dV276: hands from the camera (WO-09) =================
     docs/work-orders/v276/SPEC.md part 5. MediaPipe Tasks Vision 1.2.3 and its float16 hand model, vendored under
     runtime/mediapipe/1.2.3/ (Apache-2.0, pinned in runtime/MANIFEST.json, built by tools/hands), loaded only when hands
     are turned on. It runs in a worker made from this file's own text (GPU, the CPU when the GPU will not start); where a
     worker cannot load it (a copy opened from the disk), on the page itself. Each camera frame is mirrored (a selfie
     view: MediaPipe's handedness assumes it) and sent as an ImageBitmap, one at a time. Each answer becomes the 25-joint
     skeleton (bimHdFrom21) in front of the camera (bimHdToCamera), every coordinate through the One Euro filter
     (bimHdEuro; minCutoff 1 Hz, beta 0.5 s/m, dCutoff 1 Hz: Casiez's starting values with beta set for metres, to retune
     on the phone), then into the model (bimHdToWorld). Pinch: in under 2.5 cm, out over 4 cm (one camera's wider pair,
     research-xr-interaction/devices.md); never while the palm faces the user (bimHdPalmFacing toward an eye 0.6 m in
     front of the camera). A hand not seen for 0.3 s is gone, and lets go. */
  var BIM_HT_VER='1.2.3',BIM_HT_DIR='mediapipe/'+BIM_HT_VER;
  var BIM_HT_SRI='sha256-agZ1ohqZ9jd3KSEzj9ugLqm8gLt2gvpk620M7kOHl9Q=';   /* bim-mediapipe.min.js's SHA-256, as runtime/MANIFEST.json pins it */
  var BIM_HT_EURO={minCutoff:1,beta:0.5,dCutoff:1},BIM_HT_PIN={enter:0.025,exit:0.04},BIM_HT_EYE=[0,0,0.6],BIM_HT_LOST=300;
  var A3D_HT={on:false,st:'off',err:'',mode:'',delegate:'',stream:null,video:null,cv:null,worker:null,main:null,busy:false,
    raf:0,w:0,h:0,hands:{left:null,right:null},filt:{},seen:{},fps:0,n:0,t0:0,subs:[]};
  /* the settings kept in this browser: f the calibrated focal length in pixels at image width fw */
  function bimHtSettings(){
    var s={};
    try{s=JSON.parse(localStorage.getItem('acad3dHandsV1')||'{}')||{};}catch(eS){s={};}
    return {f:s.f>0?s.f:null,fw:s.fw>0?s.fw:null,movable:!!s.movable};
  }
  function bimHtSetting(k,v){
    var s=bimHtSettings();s[k]=v;
    try{localStorage.setItem('acad3dHandsV1',JSON.stringify(s));}catch(eW){console.warn('[BIM] Hands: the setting could not be kept',eW);}
    return s;
  }
  /* the focal length for the image now: the calibrated one scaled to this width, else a 60 degree field of view */
  function bimHtFocal(){
    var s=bimHtSettings(),w=A3D_HT.w||640;
    return (s.f&&s.fw)?s.f*w/s.fw:bimHdFocal(w,60);
  }
  /* the runtime's folder, absolute: the page's own over http(s), else the Pages copy */
  function bimHtBase(){return String(bimLbBase())+BIM_HT_DIR;}
  /* the worker's whole program, made from this function's own text */
  function bimHtWorkerMain(){
    var HL=null,DEL='';
    function say(m){self.postMessage(m);}
    function make(base,del){
      return self.BIMMP.FilesetResolver.forVisionTasks(base).then(function(fs){
        return self.BIMMP.HandLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:base+'/hand_landmarker.task',delegate:del},
          runningMode:'VIDEO',numHands:2});
      });
    }
    self.onmessage=function(ev){
      var m=ev.data||{},r,out=[],i;
      if(m.type==='init'){
        try{self.importScripts(m.base+'/bim-mediapipe.min.js');}catch(eI){say({type:'fail',error:'MediaPipe could not be loaded: '+(eI&&eI.message||eI)});return;}
        make(m.base,'GPU').then(function(h){DEL='GPU';return h;},function(){DEL='CPU';return make(m.base,'CPU');})
          .then(function(h){HL=h;say({type:'ready',delegate:DEL});},function(e){say({type:'fail',error:String(e&&e.message||e)});});
        return;
      }
      if(m.type==='frame'){
        if(!HL){if(m.bitmap&&m.bitmap.close)m.bitmap.close();say({type:'hands',hands:[],t:m.t});return;}
        try{
          r=HL.detectForVideo(m.bitmap,m.t);
          for(i=0;i<(r.landmarks||[]).length;i++)out.push({hand:String(((r.handedness||r.handednesses||[])[i]||[{}])[0].categoryName||'').toLowerCase(),
            img:r.landmarks[i].map(function(p){return [p.x,p.y];}),wld:r.worldLandmarks[i].map(function(p){return [p.x,p.y,p.z];})});
        }catch(eD){say({type:'fail',error:String(eD&&eD.message||eD)});}
        if(m.bitmap&&m.bitmap.close)m.bitmap.close();
        say({type:'hands',hands:out,t:m.t});
      }
    };
  }
  /* MediaPipe on the page itself (a worker would not load it): the same answers through the same door */
  function bimHtMainThread(base){
    var H=A3D_HT;
    return new Promise(function(res,rej){
      if(window.BIMMP&&window.BIMMP.HandLandmarker){res(window.BIMMP);return;}
      var tag=document.createElement('script');
      tag.src=base+'/bim-mediapipe.min.js';
      if(/^https?:/.test(base)){tag.integrity=BIM_HT_SRI;tag.crossOrigin='anonymous';}
      tag.onload=function(){if(window.BIMMP&&window.BIMMP.HandLandmarker)res(window.BIMMP);else rej(new Error('MediaPipe did not start'));};
      tag.onerror=function(){rej(new Error('MediaPipe could not be loaded from '+base));};
      document.head.appendChild(tag);
    }).then(function(MP){
      function make(del){return MP.FilesetResolver.forVisionTasks(base).then(function(fs){return MP.HandLandmarker.createFromOptions(fs,
        {baseOptions:{modelAssetPath:base+'/hand_landmarker.task',delegate:del},runningMode:'VIDEO',numHands:2});});}
      return make('GPU').then(function(h){H.delegate='GPU';return h;},function(){H.delegate='CPU';return make('CPU');});
    }).then(function(hl){
      H.main=hl;H.mode='page';
      return true;
    });
  }
  /* a frame to the tracker, one at a time */
  function bimHtSend(){
    var H=A3D_HT,v=H.video,c,t;
    if(!H.on||H.busy||!v||v.readyState<2||!v.videoWidth)return;
    if(!H.cv){H.cv=document.createElement('canvas');}
    c=H.cv;if(c.width!==v.videoWidth){c.width=v.videoWidth;c.height=v.videoHeight;}
    H.w=c.width;H.h=c.height;
    var g=c.getContext('2d');
    g.setTransform(-1,0,0,1,c.width,0);g.drawImage(v,0,0,c.width,c.height);g.setTransform(1,0,0,1,0,0);   /* mirrored */
    t=performance.now();H.busy=true;
    if(H.worker){
      createImageBitmap(c).then(function(bm){if(H.worker)H.worker.postMessage({type:'frame',bitmap:bm,t:t},[bm]);else{bm.close();H.busy=false;}},
        function(e){H.busy=false;console.warn('[BIM] Hands: a camera frame could not be read',e);});
    }else if(H.main){
      var r=null,out=[],i;
      try{r=H.main.detectForVideo(c,t);}catch(eD){console.warn('[BIM] Hands: tracking failed on a frame',eD);}
      if(r)for(i=0;i<(r.landmarks||[]).length;i++)out.push({hand:String(((r.handedness||r.handednesses||[])[i]||[{}])[0].categoryName||'').toLowerCase(),
        img:r.landmarks[i].map(function(p){return [p.x,p.y];}),wld:r.worldLandmarks[i].map(function(p){return [p.x,p.y,p.z];})});
      H.busy=false;
      bimHtFeed(out,t);
    }else H.busy=false;
  }
  function bimHtLoop(){
    var H=A3D_HT;
    if(!H.on){H.raf=0;return;}
    bimHtSend();
    bimHtExpire(performance.now());
    H.raf=requestAnimationFrame(bimHtLoop);
  }
  /* a hand not seen for a while is gone */
  function bimHtExpire(now){
    var H=A3D_HT,k,gone=false;
    for(k in H.hands)if(H.hands.hasOwnProperty(k)&&H.hands[k]&&now-H.hands[k].t>BIM_HT_LOST){H.hands[k]=null;delete H.filt[k];gone=true;}
    if(gone)bimHtTell();
  }
  /* one tracker answer: hands [{hand, img 21, wld 21}], t its time in ms. Also the browser check's door (w, h given). */
  function bimHtFeed(hands,t,w,h){
    var H=A3D_HT,i,a,side,cam,f,pts,j,jc,V,k,prev,d,palm,F,q,c;
    if(w>0){H.w=w;H.h=h;}
    f=bimHtFocal();V=camVecs(A3D.cam);k=Math.max(0.05,(A3D.cam.dist||5)/0.45);
    H.n++;if(!H.t0)H.t0=t;if(t-H.t0>=1000){H.fps=Math.round(H.n*1000/(t-H.t0));H.n=0;H.t0=t;}
    for(i=0;i<(hands||[]).length;i++){
      a=hands[i];side=a.hand==='left'?'left':'right';
      if(H.hands[side]&&H.hands[side].t===t)continue;   /* two of one side in a frame: the first */
      cam=bimHdToCamera(a.img,a.wld,H.w,H.h,f);
      if(!cam)continue;
      F=H.filt[side]||(H.filt[side]=[]);pts=[];
      for(j=0;j<21;j++){
        pts.push([0,0,0]);
        for(c=0;c<3;c++){q=bimHdEuro(F[j*3+c]||null,cam.pts[j][c],t/1000,BIM_HT_EURO);F[j*3+c]=q.state;pts[j][c]=q.value;}
      }
      jc=bimHdFrom21(pts);
      if(!jc)continue;
      prev=H.hands[side];
      d=Math.sqrt(Math.pow(jc[4][0]-jc[9][0],2)+Math.pow(jc[4][1]-jc[9][1],2)+Math.pow(jc[4][2]-jc[9][2],2));
      palm=bimHdPalmFacing(jc,side,BIM_HT_EYE);
      H.hands[side]={side:side,t:t,cam:jc,j:bimHdToWorld(jc,V,k),k:k,z:cam.z,span:cam.spanM,spanPx:cam.spanPx,d:d,palm:palm,
        pinch:!palm&&bimHdPinch(prev?prev.pinch:false,d,BIM_HT_PIN.enter,BIM_HT_PIN.exit)};
    }
    for(side in H.hands)if(H.hands.hasOwnProperty(side)&&H.hands[side]&&t-H.hands[side].t>BIM_HT_LOST){H.hands[side]=null;delete H.filt[side];}   /* on the tracker's clock */
    bimHtTell();
    return H.hands;
  }
  function bimHtTell(){
    var H=A3D_HT,i;
    for(i=0;i<H.subs.length;i++){try{H.subs[i](H.hands);}catch(eT){console.warn('[BIM] Hands: a listener failed',eT);}}
  }
  /* a listener for every update: fn(hands) */
  function bimHtListen(fn,first){if(A3D_HT.subs.indexOf(fn)<0){if(first)A3D_HT.subs.unshift(fn);else A3D_HT.subs.push(fn);}}
  /* the camera and the tracker; a promise of true when both run */
  function bimHtStart(){
    var H=A3D_HT,base;
    if(H.on)return Promise.resolve(true);
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){H.err='this browser gives no camera to the page';H.st='failed';return Promise.reject(new Error(H.err));}
    H.on=true;H.st='starting';H.err='';base=bimHtBase();
    return navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false}).then(function(stream){
      if(!H.on){stream.getTracks().forEach(function(tr){tr.stop();});throw new Error('hands were turned off');}
      H.stream=stream;
      H.video=document.createElement('video');H.video.muted=true;H.video.playsInline=true;H.video.setAttribute('playsinline','');
      H.video.srcObject=stream;
      return H.video.play().then(function(){return bimHtTracker(base);});
    }).then(function(){
      H.st='running';
      if(!H.raf)H.raf=requestAnimationFrame(bimHtLoop);
      return true;
    },function(e){
      var s=String(e&&e.message||e);
      bimHtStop();H.st='failed';H.err=s;
      throw e;
    });
  }
  /* the tracker: a worker, else the page */
  function bimHtTracker(base){
    var H=A3D_HT,txt,w;
    return new Promise(function(res){
      txt='('+bimHtWorkerMain.toString()+')();';
      try{w=new Worker(URL.createObjectURL(new Blob([txt],{type:'text/javascript'})));}catch(eW){w=null;}
      if(!w){res(false);return;}
      w.onmessage=function(ev){
        var m=ev.data||{};
        if(m.type==='ready'){H.worker=w;H.mode='worker';H.delegate=m.delegate;res(true);}
        else if(m.type==='fail'&&!H.worker){w.terminate();res(false);}
        else if(m.type==='fail'){console.warn('[BIM] Hands: '+m.error);}
        else if(m.type==='hands'){H.busy=false;bimHtFeed(m.hands,m.t);}
      };
      w.onerror=function(){if(!H.worker){w.terminate();res(false);}};
      w.postMessage({type:'init',base:base});
    }).then(function(ok){return ok?true:bimHtMainThread(base);});
  }
  function bimHtStop(){
    var H=A3D_HT;
    H.on=false;H.st='off';
    if(H.raf){cancelAnimationFrame(H.raf);H.raf=0;}
    if(H.worker){H.worker.terminate();H.worker=null;}
    if(H.main){try{H.main.close();}catch(eC){console.warn('[BIM] Hands: the tracker could not be closed',eC);}H.main=null;}
    if(H.stream){H.stream.getTracks().forEach(function(tr){tr.stop();});H.stream=null;}
    if(H.video){H.video.srcObject=null;H.video=null;}
    H.busy=false;H.hands={left:null,right:null};H.filt={};H.mode='';
    bimHtTell();
  }
export {
  A3D_HT, bimHtBase, bimHtFeed, bimHtFocal, bimHtListen, bimHtSetting, bimHtSettings, bimHtStart, bimHtStop,
  bimHtTracker
};
