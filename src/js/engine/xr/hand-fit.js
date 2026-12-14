  /* ================= __acad3dV362: the user's own hand, calibrated and fitted (pure) =================
     docs/research/research-hand-calibration.md and docs/work-orders/v362/SPEC.md. MediaPipe's world points have no
     place and a size of their own that drifts as the hand turns (E3: 0.68 to 1.18 of the true size), and the knuckle
     span the depth came from shrinks when the hand turns side-on (E1, E3: metres off). So the hand's place comes from
     all 21 points at once (a linear least-squares solve, independent of the turn); its shape keeps the bone lengths a
     calibration measured (the median over a half turn, E4), with each joint's bend held within the hand's real range
     (Lee and Jung 2015, Table 3, plus a 10 degree margin); its size is one number (Meta's MEgATrack and UmeTrack
     calibrate one scale) from a known distance or a typed hand length. Labels stay with the hand that is tracked.
     Pure: none uses another file's names or changes what it is given. Points are [x, y, z]: MediaPipe's world points
     (metres, y down, about the hand's middle), its image points (0 to 1, the mirrored frame), the camera frame
     [right, up, forward] in metres. */
  /* MediaPipe's 20 bones, [from, to], in the order the profile keeps their lengths */
  var BIM_HF_BONES=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[0,9],[9,10],[10,11],[11,12],
    [0,13],[13,14],[14,15],[15,16],[0,17],[17,18],[18,19],[19,20]];
  /* the most a joint bends, degrees, at MediaPipe's point: the thumb's CMC 1, MCP 2, IP 3; each finger's MCP, PIP, DIP.
     Lee and Jung 2015 Table 3's largest mean for the joint, plus 10 (research part 7) */
  var BIM_HF_LIMIT={1:59,2:71,3:91,5:97,9:97,13:97,17:97,6:117,10:117,14:117,18:117,7:80,11:80,15:80,19:80};
  /* hand length, metres: refused outside every ANSUR II adult, a note outside its p1 to p99 (research 4.5) */
  var BIM_HF_LEN={min:0.14,max:0.24,lo:0.16,hi:0.22};
  function bimHfSub(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
  function bimHfDot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
  function bimHfLen(a){return Math.sqrt(bimHfDot(a,a));}
  function bimHfUnit(a){var l=bimHfLen(a);return l>1e-12?[a[0]/l,a[1]/l,a[2]/l]:null;}
  function bimHfOk21(p){
    var i;
    if(!p||p.length!==21)return false;
    for(i=0;i<21;i++)if(!p[i]||!isFinite(p[i][0])||!isFinite(p[i][1])||!isFinite(p[i][2]===undefined?0:p[i][2]))return false;
    return true;
  }
  /* the 20 bone lengths of 21 points, in BIM_HF_BONES' order; null unless 21 points */
  function bimHfBones(p){
    var out=[],i;
    if(!bimHfOk21(p))return null;
    for(i=0;i<BIM_HF_BONES.length;i++)out.push(bimHfLen(bimHfSub(p[BIM_HF_BONES[i][1]],p[BIM_HF_BONES[i][0]])));
    return out;
  }
  /* the hand's length: the wrist to the middle finger's tip along its bones (0-9, 9-10, 10-11, 11-12) */
  function bimHfHandLength(bones){
    return bones&&bones.length===20?bones[8]+bones[9]+bones[10]+bones[11]:null;
  }
  /* 'refuse', 'note' or 'ok' for a hand length in metres */
  function bimHfSizeCheck(len){
    if(!(len>0)||len<BIM_HF_LEN.min||len>BIM_HF_LEN.max)return 'refuse';
    if(len<BIM_HF_LEN.lo||len>BIM_HF_LEN.hi)return 'note';
    return 'ok';
  }
  /* the palm's normal of 21 points: (index knuckle - wrist) x (pinky knuckle - wrist), unit, or null */
  function bimHfPalm(p){
    var a=bimHfSub(p[5],p[0]),b=bimHfSub(p[17],p[0]);
    return bimHfUnit([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]);
  }
  /* how far a hand turned over frames (each 21 world points): the largest angle, degrees, between the first frame's
     palm normal and a later one's */
  function bimHfTurn(frames){
    var n0=null,best=0,i,n,c;
    for(i=0;i<(frames||[]).length;i++){
      if(!bimHfOk21(frames[i]))continue;
      n=bimHfPalm(frames[i]);if(!n)continue;
      if(!n0){n0=n;continue;}
      c=Math.max(-1,Math.min(1,bimHfDot(n0,n)));
      best=Math.max(best,Math.acos(c)*180/Math.PI);
    }
    return best;
  }
  function bimHfMedian(a){
    var s=a.slice().sort(function(x,y){return x-y;}),m=s.length>>1;
    return s.length?(s.length%2?s[m]:(s[m-1]+s[m])/2):null;
  }
  /* The calibration (SPEC 4 WO-04). c: {frames: world points of every frame (the hold and the turn), holdZ: the hand's
     depth at size 1 in each frame of the hold (bimHfPlace's t[2]), dist: the hold's distance in metres, f: the focal
     length the depths were found with, len: a typed hand length in metres or null}. Answers {ok: true, bones: the 20
     medians at MediaPipe's size, k: the size factor, f: the focal length (changed only with a typed length), len: the
     hand's length in metres, check: 'ok' or 'note', frames, turn} or {ok: false, why}. */
  function bimHfCalibrate(c){
    var fr=[],i,j,b,bones=[],med=[],turn,z,k,f,len,lenMP,chk;
    c=c||{};
    for(i=0;i<(c.frames||[]).length;i++){b=bimHfBones(c.frames[i]);if(b){fr.push(c.frames[i]);bones.push(b);}}
    if(fr.length<20)return {ok:false,why:'frames',frames:fr.length};
    turn=bimHfTurn(fr);
    if(turn<90)return {ok:false,why:'turn',turn:turn};
    for(j=0;j<20;j++)med.push(bimHfMedian(bones.map(function(r){return r[j];})));
    lenMP=bimHfHandLength(med);
    z=bimHfMedian((c.holdZ||[]).filter(function(v){return v>0&&isFinite(v);}));
    f=c.f>0?c.f:null;
    if(c.len>0){
      k=c.len/lenMP;
      if(z&&c.dist>0&&f)f=f*c.dist/(k*z);   /* the depth grows with the size and the focal length together (research 7) */
    }else{
      if(!(z&&c.dist>0))return {ok:false,why:'hold'};
      k=c.dist/z;
    }
    len=k*lenMP;chk=bimHfSizeCheck(len);
    if(chk==='refuse')return {ok:false,why:'size',len:len};
    return {ok:true,bones:med,k:k,f:f,len:len,check:chk,frames:fr.length,turn:turn};
  }
  /* The shape (SPEC 4 WO-05): 21 world points with the calibration's bone lengths (or their own, given none) along
     the measured bone directions, each joint's bend at most BIM_HF_LIMIT, all times k. A bone of no length keeps its
     parent's direction. New arrays; null unless 21 points. */
  function bimHfShape(p,bones,k){
    var out=[],i,a,b,d,prev,lim,c,perp,ang,L,s=k>0?k:1,dir={};
    if(!bimHfOk21(p))return null;
    out[0]=p[0].slice();
    for(i=0;i<BIM_HF_BONES.length;i++){
      a=BIM_HF_BONES[i][0];b=BIM_HF_BONES[i][1];
      d=bimHfUnit(bimHfSub(p[b],p[a]));
      prev=a===0?null:dir[a];
      if(!d)d=prev?prev.slice():[0,-1,0];
      lim=BIM_HF_LIMIT[a];
      if(prev&&lim){
        c=Math.max(-1,Math.min(1,bimHfDot(prev,d)));ang=Math.acos(c);
        if(ang>lim*Math.PI/180){
          perp=bimHfUnit(bimHfSub(d,[prev[0]*c,prev[1]*c,prev[2]*c]));
          if(perp){ang=lim*Math.PI/180;d=[prev[0]*Math.cos(ang)+perp[0]*Math.sin(ang),prev[1]*Math.cos(ang)+perp[1]*Math.sin(ang),
            prev[2]*Math.cos(ang)+perp[2]*Math.sin(ang)];}
        }
      }
      dir[b]=d;
      L=bones&&bones[i]>0?bones[i]:bimHfLen(bimHfSub(p[b],p[a]));
      out[b]=[out[a][0]+d[0]*L,out[a][1]+d[1]*L,out[a][2]+d[2]*L];
    }
    for(i=0;i<21;i++)out[i]=[out[i][0]*s,out[i][1]*s,out[i][2]*s];   /* about the world points' own origin, the hand's middle */
    return out;
  }
  /* The place (SPEC 4 WO-06): the translation T that best lays the shape s (21 world points, y down) on the image
     points img (0 to 1) of a w by h picture with focal length f in pixels, every point at once: for each point
     f(X + Tx) - u(Z + Tz) = 0 and f(Y + Ty) - v(Z + Tz) = 0 with X, Y, Z the point in [right, up, forward] and u, v
     its pixels from the picture's middle (right, up). A 3 by 3 normal system. Answers {t, pts: the 21 points in the
     camera frame, z: the palm's mean depth} or null. */
  function bimHfPlace(img,s,w,h,f){
    var A=[[0,0,0],[0,0,0],[0,0,0]],r=[0,0,0],i,X,Y,Z,u,v,D,t=[],c,M,pts=[],z=0,K=[0,5,9,13,17];
    function add(q,y){var a,b;for(a=0;a<3;a++){r[a]+=q[a]*y;for(b=0;b<3;b++)A[a][b]+=q[a]*q[b];}}
    function det(m){return m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]);}
    if(!img||img.length!==21||!bimHfOk21(s)||!(w>0&&h>0&&f>0))return null;
    for(i=0;i<21;i++){
      if(!img[i]||!isFinite(img[i][0])||!isFinite(img[i][1]))return null;
      X=s[i][0];Y=-s[i][1];Z=s[i][2];u=(img[i][0]-0.5)*w;v=-(img[i][1]-0.5)*h;
      add([f,0,-u],u*Z-f*X);add([0,f,-v],v*Z-f*Y);
    }
    D=det(A);
    if(!(Math.abs(D)>1e-12))return null;
    for(c=0;c<3;c++){M=A.map(function(row,a){return row.map(function(x,b){return b===c?r[a]:x;});});t.push(det(M)/D);}
    if(!(t[2]>0))return null;
    for(i=0;i<21;i++)pts.push([s[i][0]+t[0],-s[i][1]+t[1],s[i][2]+t[2]]);
    for(i=0;i<K.length;i++)z+=pts[K[i]][2]/K.length;
    return {t:t,pts:pts,z:z};
  }
  /* The labels (SPEC 4 WO-07): which side each found hand is. prev {left, right}: each tracked hand's image centre
     [x, y] (0 to 1) or null; cands [{hand: MediaPipe's 'left' or 'right', score, c: [x, y]}]. A hand within near
     (default 0.15 of the picture) of a tracked one keeps that one's side, whatever MediaPipe says this frame; two hands
     take the pairing nearest the tracks; untracked hands take MediaPipe's label, the higher score first. Answers the
     sides, in cands' order. */
  function bimHfAssign(prev,cands,near){
    var P=prev||{},n=(cands||[]).length,lim=near>0?near:0.15,d=function(a,b){return Math.sqrt(Math.pow(a[0]-b[0],2)+Math.pow(a[1]-b[1],2));};
    var L=P.left||null,R=P.right||null,i,best,out,other,s0,s1;
    function own(c){return c&&c.hand==='left'?'left':'right';}
    if(!n)return [];
    if(n===1){
      best=null;
      if(L&&d(L,cands[0].c)<=lim)best='left';
      if(R&&d(R,cands[0].c)<=lim&&(!best||d(R,cands[0].c)<d(L,cands[0].c)))best='right';
      return [best||own(cands[0])];
    }
    out=[];
    if(L&&R){
      s0=d(L,cands[0].c)+d(R,cands[1].c);s1=d(R,cands[0].c)+d(L,cands[1].c);
      out=s0<=s1?['left','right']:['right','left'];
    }else if(L||R){
      other=L?'right':'left';i=d(L||R,cands[0].c)<=d(L||R,cands[1].c)?0:1;
      out[i]=L?'left':'right';out[1-i]=other;
    }else{
      out=[own(cands[0]),own(cands[1])];
      if(out[0]===out[1]){
        if((cands[1].score||0)>(cands[0].score||0))out[0]=out[0]==='left'?'right':'left';
        else out[1]=out[1]==='left'?'right':'left';
      }
    }
    for(i=2;i<n;i++)out.push(own(cands[i]));
    return out;
  }
  /* the user's own hand for a label of the mirrored frame: MediaPipe Tasks names the subject's own hand in an
     unmirrored image (hand_landmarker_result.d.ts; E3), and the app mirrors the frame first */
  function bimHfUser(side){return side==='left'?'right':side==='right'?'left':null;}
export {
  bimHfAssign, bimHfCalibrate, bimHfHandLength, bimHfPlace, bimHfShape, bimHfSizeCheck, bimHfTurn, bimHfUser
};
