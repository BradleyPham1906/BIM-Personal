import { A3D_DOCS } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimHfCalibrate, bimHfHandLength, bimHfPlace, bimHfSizeCheck, bimHfTurn } from './hand-fit.js';
import { A3D_HT, bimHtFocal, bimHtSetting, bimHtSettings } from './hand-track.js';

  /* ================= __acad3dV362: the calibration, the profile and its privacy =================
     docs/work-orders/v362/SPEC.md part 6, the owner's D2 to D4 (2026-12-14, all as recommended). Asked once before the
     first calibration (hand geometry is biometric data under Illinois' BIPA: research 4.7). The step: an open hand,
     palm to the camera, held at BIM_HC_DIST for BIM_HC_HOLD ms, then turned slowly until the back of the hand faces the
     camera (half a turn makes the proportions steady: E4), for at most BIM_HC_TURN ms. What is kept, in this browser
     only (localStorage acad3dHandsV1.hand): the 20 bone lengths, one size factor, the hand's length, when. A typed
     hand length (wrist crease to the middle fingertip) sets the size instead of the distance. A project's file carries
     the hand only when the user asked for that project; opening such a file on a device with no hand of its own uses
     it. "Forget my hand" removes all of it. */
  var BIM_HC_DIST=0.4,BIM_HC_HOLD=1500,BIM_HC_TURN=6000,BIM_HC_DONE=150;
  var A3D_HC={st:null,text:'',frames:[],holdZ:[],t0:0,last:-1,timer:0};
  /* the hand being calibrated: whichever one is in view */
  function bimHcHand(){var H=A3D_HT;return H.hands.right||H.hands.left||null;}
  /* the panel's line while it runs */
  function bimHcText(){return A3D_HC.st?A3D_HC.text:'';}
  /* Calibrate: the question first, once */
  function bimHcStart(){
    if(!A3D_HT.on){a3dToast('Turn Hands on first');return false;}
    if(A3D_HC.st)return false;
    if(!bimHtSettings().consent){
      A3D_HC.st='consent';
      A3D_HC.text='Calibrating measures your hand: its bone lengths and size, kept in this browser only and never sent anywhere. Continue?';
      return true;
    }
    return bimHcRun();
  }
  function bimHcConsent(yes){
    if(A3D_HC.st!=='consent')return false;
    A3D_HC.st=null;
    if(!yes){a3dToast('Calibration cancelled: nothing was measured');return false;}
    bimHtSetting('consent',true);
    return bimHcRun();
  }
  function bimHcCancel(){
    if(A3D_HC.timer)clearTimeout(A3D_HC.timer);
    A3D_HC.st=null;A3D_HC.timer=0;
    return true;
  }
  function bimHcRun(){
    var C=A3D_HC;
    C.st='hold';C.frames=[];C.holdZ=[];C.t0=performance.now();C.last=-1;
    C.text='Hold one open hand, palm to the camera, '+(BIM_HC_DIST*100)+' cm away...';
    C.timer=setTimeout(bimHcTake,50);
    return true;
  }
  /* one sample a tracker frame */
  function bimHcTake(){
    var C=A3D_HC,H=A3D_HT,hd=bimHcHand(),now=performance.now(),pl,el;
    C.timer=0;
    if(!C.st||C.st==='consent')return;
    if(!H.on){C.st=null;return;}
    if(hd&&hd.t!==C.last&&hd.wld&&hd.img){
      C.last=hd.t;C.frames.push(hd.wld);
      if(C.st==='hold'){pl=bimHfPlace(hd.img,hd.wld,H.w,H.h,bimHtFocal());if(pl)C.holdZ.push(pl.z);}
    }
    el=now-C.t0;
    if(C.st==='hold'){
      C.text='Hold still: '+C.frames.length+' frames';
      if(el>=BIM_HC_HOLD){C.st='turn';C.t0=now;C.text='Now turn your hand slowly until its back faces the camera';}
    }else if(C.st==='turn'){
      C.text='Turn slowly until the back of your hand faces the camera ('+C.frames.length+' frames)';
      if(el>=BIM_HC_TURN||(C.frames.length>=20&&bimHfTurn(C.frames)>=BIM_HC_DONE)){bimHcFinish();return;}
    }
    C.timer=setTimeout(bimHcTake,50);
  }
  /* the answer kept, or said why not */
  function bimHcFinish(){
    var C=A3D_HC,H=A3D_HT,s=bimHtSettings(),f=bimHtFocal(),r;
    C.st=null;
    r=bimHfCalibrate({frames:C.frames,holdZ:C.holdZ,dist:BIM_HC_DIST,f:f,len:s.len||null});
    if(!r.ok){
      a3dToast(r.why==='frames'?'Calibration needs your hand in view the whole time. Try again.'
        :r.why==='turn'?'Calibration needs the hand turned further: about half a turn, until its back faces the camera. Try again.'
        :r.why==='hold'?'Calibration did not see the open hand at the start. Try again.'
        :'Calibration measured a hand '+Math.round(r.len*1000)+' mm long, outside any adult\'s: check the hand was '+(BIM_HC_DIST*100)+' cm away, or type its length.');
      return false;
    }
    bimHtSetting('hand',{bones:r.bones,k:r.k,len:r.len,check:r.check,frames:r.frames,turn:Math.round(r.turn),when:new Date().toISOString()});
    if(s.len&&r.f){bimHtSetting('f',r.f);bimHtSetting('fw',H.w);}
    a3dToast('Your hand is calibrated: '+Math.round(r.len*1000)+' mm long, '+r.frames+' frames'+
      (r.check==='note'?'. That is outside most adults\' hands: if it looks wrong, type its length and calibrate again':''));
    return true;
  }
  /* a typed hand length in centimetres (wrist crease to the middle fingertip); '' clears it. With a hand already
     calibrated its size follows at once. */
  function bimHcLength(cm){
    var v=String(cm==null?'':cm).replace(',','.').trim(),m,s,ln;
    if(v===''){bimHtSetting('len',null);a3dToast('Hand length cleared: the size comes from the calibration\'s distance');return true;}
    m=parseFloat(v)/100;
    if(!(m>0)||bimHfSizeCheck(m)==='refuse'){a3dToast('A hand length from 14 to 24 cm, please');return false;}
    bimHtSetting('len',m);
    s=bimHtSettings();
    if(s.hand){ln=bimHfHandLength(s.hand.bones);if(ln>0){s.hand.k=m/ln;s.hand.len=m;s.hand.check=bimHfSizeCheck(m);bimHtSetting('hand',s.hand);}}
    a3dToast('Hand length '+(m*100).toFixed(1)+' cm'+(bimHfSizeCheck(m)==='note'?', outside most adults\' hands':'')+(s.hand?': your hand\'s size follows':': calibrate to use it'));
    return true;
  }
  /* Forget my hand: the profile, the typed length, the answer to the question and the projects that carried it */
  function bimHcForget(){
    bimHcCancel();
    bimHtSetting('hand',null);bimHtSetting('len',null);bimHtSetting('consent',null);bimHtSetting('withProjects',null);
    a3dToast('Your hand is forgotten: nothing of it is kept in this browser');
    return true;
  }
  /* Save my hand with this project: on or off for the project on screen */
  function bimHcProject(on){
    var s=bimHtSettings(),id=A3D_DOCS.active,list=s.withProjects.slice(),i=list.indexOf(id);
    if(!id)return false;
    if(on&&!s.hand){a3dToast('Calibrate first: there is no hand to save');return false;}
    if(on&&i<0)list.push(id);
    if(!on&&i>=0)list.splice(i,1);
    bimHtSetting('withProjects',list);
    a3dToast(on?'Your hand will be saved in this project\'s file':'This project\'s file will not carry your hand');
    return !!on;
  }
  function bimHcProjectOn(){return bimHtSettings().withProjects.indexOf(A3D_DOCS.active)>=0;}
  /* the project file's field: the hand, only for a project the user chose */
  function bimHcForFile(){
    var s=bimHtSettings();
    if(!s.hand||s.withProjects.indexOf(A3D_DOCS.active)<0)return null;
    return {bones:s.hand.bones,k:s.hand.k,len:s.hand.len,check:s.hand.check,when:s.hand.when};
  }
  /* a project file's hand: used only where this browser has none of its own */
  function bimHcFromFile(h){
    var s=bimHtSettings();
    if(!h||!h.bones||h.bones.length!==20||!(h.k>0))return false;
    if(s.hand)return false;
    bimHtSetting('hand',{bones:h.bones,k:h.k,len:h.len,check:h.check,when:h.when,fromProject:true});
    a3dToast('Using the hand saved with this project. Forget my hand removes it.');
    return true;
  }
export {
  A3D_HC, bimHcCancel, bimHcConsent, bimHcForFile, bimHcForget, bimHcFromFile, bimHcLength, bimHcProject,
  bimHcProjectOn, bimHcStart, bimHcText
};
