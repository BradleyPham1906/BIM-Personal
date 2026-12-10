  /* ================= __acad3dV276: the hand placed and posed (WO-09, WO-10, WO-12; pure) =================
     docs/work-orders/v276/SPEC.md part 5. From MediaPipe's two answers for a hand (its 21 points in the image, 0 to 1,
     and the same points in metres about the hand's middle) to the hand in front of the camera, then in the model, and
     the 25 joints' orientations the skinned hand needs. Pure: none uses another file's names or changes what it is given.
     The camera frame is [right, up, forward] in metres, the image mirrored first (a selfie view, which is what
     MediaPipe's handedness assumes). The bone axes were measured on the generic hand's bind pose
     (docs/research/experiments/xr-interaction/hand_bone_axes.mjs, 2026-12-10): every bone's -Z points along it toward
     its child; a finger bone's +Y points out of the back of the hand; a thumb bone's +X points out of the palm for the
     left hand and into it for the right. */
  var BIM_HD_PARENT=[-1,0,1,2,3,0,5,6,7,8,0,10,11,12,13,0,15,16,17,18,0,20,21,22,23];
  var BIM_HD_CHILD=[11,2,3,4,-1,6,7,8,9,-1,11,12,13,14,-1,16,17,18,19,-1,21,22,23,24,-1];   /* the wrist looks at the middle knuckle */
  function bimHdSub(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
  function bimHdCross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
  function bimHdDot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
  function bimHdUnit(a){var l=Math.sqrt(bimHdDot(a,a));return l>1e-12?[a[0]/l,a[1]/l,a[2]/l]:null;}
  /* a focal length in pixels from a horizontal field of view (degrees) and the image's width: before a calibration */
  function bimHdFocal(w,fovDeg){
    var f=typeof fovDeg==='number'&&fovDeg>1&&fovDeg<179?fovDeg:60;
    return w>0?(w/2)/Math.tan(f*Math.PI/360):null;
  }
  /* the calibration: the hand's span in metres seen spanPx wide at distM metres gives the focal length in pixels */
  function bimHdCalib(spanM,spanPx,distM){
    return (spanM>0&&spanPx>0&&distM>0)?spanPx*distM/spanM:null;
  }
  /* a hand in front of the camera: img 21 [x, y] in the mirrored image (0 to 1), wld 21 [x, y, z] metres (MediaPipe's
     world points, y down, z away), w and h the image's pixels, f the focal length in pixels. The span is the index knuckle
     to the pinky knuckle (5 to 17), the depth bimHdDepth's rule; the hand's middle (the mean of 0, 5, 9, 13, 17) sits on
     its own ray at that depth. Answers {pts: 21 [right, up, forward], z, spanM, spanPx} or null. */
  function bimHdToCamera(img,wld,w,h,f){
    var K=[0,5,9,13,17],i,cx=0,cy=0,m=[0,0,0],spanM,spanPx,z,X,Y,pts=[];
    if(!img||!wld||img.length!==21||wld.length!==21||!(w>0&&h>0&&f>0))return null;
    spanM=Math.sqrt(bimHdDot(bimHdSub(wld[5],wld[17]),bimHdSub(wld[5],wld[17])));
    spanPx=Math.sqrt(Math.pow((img[5][0]-img[17][0])*w,2)+Math.pow((img[5][1]-img[17][1])*h,2));
    if(!(spanM>0&&spanPx>0))return null;
    z=spanM*f/spanPx;
    for(i=0;i<K.length;i++){cx+=img[K[i]][0];cy+=img[K[i]][1];m[0]+=wld[K[i]][0];m[1]+=wld[K[i]][1];m[2]+=wld[K[i]][2];}
    cx/=K.length;cy/=K.length;m=[m[0]/K.length,m[1]/K.length,m[2]/K.length];
    X=(cx-0.5)*w/f*z;Y=-(cy-0.5)*h/f*z;
    for(i=0;i<21;i++)pts.push([X+(wld[i][0]-m[0]),Y-(wld[i][1]-m[1]),z+(wld[i][2]-m[2])]);
    return {pts:pts,z:z,spanM:spanM,spanPx:spanPx};
  }
  /* camera-frame points into the model: V the view's vectors (camVecs: r, u, d back toward the eye, eye), k the scale
     (a hand at 0.45 m reaches the view's focus: k = the view's distance / 0.45) */
  function bimHdToWorld(pts,V,k){
    var out=[],i,p,s=k>0?k:1;
    if(!pts||!V)return null;
    for(i=0;i<pts.length;i++){
      p=pts[i];
      out.push([V.eye[0]+s*(p[0]*V.r[0]+p[1]*V.u[0]-p[2]*V.d[0]),
                V.eye[1]+s*(p[0]*V.r[1]+p[1]*V.u[1]-p[2]*V.d[1]),
                V.eye[2]+s*(p[0]*V.r[2]+p[1]*V.u[2]-p[2]*V.d[2])]);
    }
    return out;
  }
  /* a rotation matrix's columns x, y, z as a quaternion [x, y, z, w] */
  function bimHdQuat(x,y,z){
    var t=x[0]+y[1]+z[2],s,q;
    if(t>0){s=Math.sqrt(t+1)*2;q=[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,0.25*s];}
    else if(x[0]>y[1]&&x[0]>z[2]){s=Math.sqrt(1+x[0]-y[1]-z[2])*2;q=[0.25*s,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s];}
    else if(y[1]>z[2]){s=Math.sqrt(1+y[1]-x[0]-z[2])*2;q=[(y[0]+x[1])/s,0.25*s,(z[1]+y[2])/s,(z[0]-x[2])/s];}
    else{s=Math.sqrt(1+z[2]-x[0]-y[1])*2;q=[(z[0]+x[2])/s,(z[1]+y[2])/s,0.25*s,(x[1]-y[0])/s];}
    return q;
  }
  /* the 25 joints' orientations [x, y, z, w] for the skinned hand: -Z toward the joint's child (a tip keeps its parent's
     direction), +Y out of the back of the hand on the fingers and the wrist, +X out of the palm (left) or into it (right)
     on the thumb. j the 25 joints in the model, hand 'left' or 'right'. Null unless 25 joints and a palm. */
  function bimHdFrames(j,hand){
    var n,palm,out=[],i,c,dir,z,x,y,ref;
    if(!j||j.length!==25)return null;
    n=bimHdUnit(bimHdCross(bimHdSub(j[6],j[0]),bimHdSub(j[21],j[0])));
    if(!n)return null;
    palm=hand==='left'?[-n[0],-n[1],-n[2]]:n;   /* out of the palm, as bimHdPalmFacing */
    for(i=0;i<25;i++){
      c=BIM_HD_CHILD[i];
      dir=c>=0?bimHdUnit(bimHdSub(j[c],j[i])):bimHdUnit(bimHdSub(j[i],j[BIM_HD_PARENT[i]]));
      if(!dir){out.push(out.length?out[out.length-1].slice():[0,0,0,1]);continue;}
      z=[-dir[0],-dir[1],-dir[2]];
      if(i>=1&&i<=4){
        ref=hand==='left'?palm:[-palm[0],-palm[1],-palm[2]];
        x=bimHdUnit(bimHdSub(ref,[z[0]*bimHdDot(ref,z),z[1]*bimHdDot(ref,z),z[2]*bimHdDot(ref,z)]));
        if(!x){out.push([0,0,0,1]);continue;}
        y=bimHdCross(z,x);
      }else{
        ref=[-palm[0],-palm[1],-palm[2]];
        y=bimHdUnit(bimHdSub(ref,[z[0]*bimHdDot(ref,z),z[1]*bimHdDot(ref,z),z[2]*bimHdDot(ref,z)]));
        if(!y){out.push([0,0,0,1]);continue;}
        x=bimHdCross(y,z);
      }
      out.push(bimHdQuat(x,y,z));
    }
    return out;
  }
  /* the screen point and the ray of a hand's pointer: the index tip's place, toward it from the eye */
  function bimHdPinchPoint(j){
    if(!j||j.length!==25)return null;
    return [(j[4][0]+j[9][0])/2,(j[4][1]+j[9][1])/2,(j[4][2]+j[9][2])/2];
  }
export { bimHdCalib, bimHdFocal, bimHdFrames, bimHdPinchPoint, bimHdToCamera, bimHdToWorld };
