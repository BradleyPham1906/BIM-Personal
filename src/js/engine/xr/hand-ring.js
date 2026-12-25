  /* ================= __acad3dV372: the tool ring's pure core =================
     docs/work-orders/v372/SPEC.md part 4; the numbers are the research's (docs/research/research-tool-ring.md, E2, E3,
     E5). How open, closed and turned toward the screen a hand is; the opening gesture (a fist opening into a flat palm
     toward the screen, held 0.8 s); a two-axis One Euro filter for the ring's anchor; where the ring and its eight places
     sit; which item the palm's direction lights, with hysteresis; dwell; and the gate that keeps a fist's pinch from
     clicking before the ring opens. Pure: none uses another file's names or changes what it is given; each answers a
     new state. Times in milliseconds unless said; screen points in pixels, y down. */
  var BIM_RG={open:0.9,openMin:0.85,closed:0.75,toward:45,away:60,hold:800,win:600,lit:0.5,clear:0.25,hyst:5,dwell:400,
    drag:32,after:250,euro:{minCutoff:0.5,beta:0.007,dCutoff:1},rFrac:0.7,len:0.178,rMin:120,rMax:0.4,rPtr:140,edge:34,n:8};
  var BIM_RG_FINGERS=[[5,6,7,8],[9,10,11,12],[13,14,15,16],[17,18,19,20]];
  /* the eight with no tool running, clockwise from the top (D7): the four most used on the axes */
  var BIM_RG_DEFAULT=['select','s:rect','s:line','s:circle','m:del','bim:dim','undo','pan'];
  function bimRgSub(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
  function bimRgLen(a){return Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]);}
  /* each finger's straightness, knuckle to tip over the sum of its three segments (1 straight), from MediaPipe's 21 world
     points: {mean, min} of the four fingers, or null */
  function bimRgStraight(w){
    var i,f,s,L,sum=0,min=Infinity;
    if(!w||w.length!==21)return null;
    for(i=0;i<4;i++){
      f=BIM_RG_FINGERS[i];
      L=bimRgLen(bimRgSub(w[f[1]],w[f[0]]))+bimRgLen(bimRgSub(w[f[2]],w[f[1]]))+bimRgLen(bimRgSub(w[f[3]],w[f[2]]));
      if(!(L>0))return null;
      s=bimRgLen(bimRgSub(w[f[3]],w[f[0]]))/L;
      sum+=s;if(s<min)min=s;
    }
    return {mean:sum/4,min:min};
  }
  /* the palm's angle to the camera, degrees (0 facing it squarely): its outward normal (j6 - j0) x (j21 - j0) from the 25
     joints in the camera frame [right, up, forward], reversed for the user's left hand, against the direction from the
     palm's centre (joints 0, 6, 11, 16, 21) to the camera at the origin */
  function bimRgCamDeg(j,user){
    var a,b,n,c=[0,0,0],k,K=[0,6,11,16,21],ln,lc,cs;
    if(!j||j.length!==25)return null;
    a=bimRgSub(j[6],j[0]);b=bimRgSub(j[21],j[0]);
    n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    if(user==='left')n=[-n[0],-n[1],-n[2]];
    for(k=0;k<5;k++){c[0]-=j[K[k]][0]/5;c[1]-=j[K[k]][1]/5;c[2]-=j[K[k]][2]/5;}
    ln=bimRgLen(n);lc=bimRgLen(c);
    if(!(ln>1e-12&&lc>1e-12))return null;
    cs=(n[0]*c[0]+n[1]*c[1]+n[2]*c[2])/ln/lc;
    return Math.acos(Math.max(-1,Math.min(1,cs)))*180/Math.PI;
  }
  /* the opening gesture, one frame f {t, open, closed, toward}: a run of open frames turned toward the screen opens the
     ring at BIM_RG.hold if it began within BIM_RG.win of a closed frame; any other frame ends the run. Answers {st, fire,
     prog} with prog 0 to 1 while an armed run is held. */
  function bimRgBloom(st,f){
    var s={tc:st&&typeof st.tc==='number'?st.tc:null,r0:st&&typeof st.r0==='number'?st.r0:null,armed:!!(st&&st.armed)},el;
    if(!f||typeof f.t!=='number')return {st:s,fire:false,prog:0};
    if(f.closed){s.tc=f.t;s.r0=null;s.armed=false;return {st:s,fire:false,prog:0};}
    if(f.open&&f.toward){
      if(s.r0===null){s.r0=f.t;s.armed=s.tc!==null&&f.t-s.tc<=BIM_RG.win;}
      if(!s.armed)return {st:s,fire:false,prog:0};
      el=f.t-s.r0;
      if(el>=BIM_RG.hold)return {st:{tc:null,r0:null,armed:false},fire:true,prog:1};
      return {st:s,fire:false,prog:el/BIM_RG.hold};
    }
    s.r0=null;s.armed=false;
    return {st:s,fire:false,prog:0};
  }
  /* the One Euro filter (Casiez, Roussel and Vogel 2012) on a point [x, y], one cutoff for both axes from the speed of the
     smoothed derivative; t in seconds; o {minCutoff, beta, dCutoff}. Answers {state, value}. */
  function bimRgEuro2(state,p,t,o){
    var oo=o||BIM_RG.euro,dt,ad,dx,dy,ex,ey,fc,a,x,y;
    function alpha(fc,dt){return 1/(1+(1/(2*Math.PI*fc))/dt);}
    if(!state)return {state:{x:[p[0],p[1]],dx:[0,0],t:t},value:[p[0],p[1]]};
    dt=t-state.t;
    if(!(dt>0))return {state:{x:state.x.slice(),dx:state.dx.slice(),t:state.t},value:state.x.slice()};
    ad=alpha(oo.dCutoff,dt);
    dx=(p[0]-state.x[0])/dt;dy=(p[1]-state.x[1])/dt;
    ex=state.dx[0]+ad*(dx-state.dx[0]);ey=state.dx[1]+ad*(dy-state.dx[1]);
    fc=oo.minCutoff+oo.beta*Math.sqrt(ex*ex+ey*ey);
    a=alpha(fc,dt);
    x=state.x[0]+a*(p[0]-state.x[0]);y=state.x[1]+a*(p[1]-state.x[1]);
    return {state:{x:[x,y],dx:[ex,ey],t:t},value:[x,y]};
  }
  /* the ring's screen radius: at least BIM_RG.rMin, at most BIM_RG.rMax of the view's smaller side, the view winning */
  function bimRgRadius(r,w,h){
    var top=BIM_RG.rMax*Math.min(w,h);
    return Math.min(top,Math.max(BIM_RG.rMin,r>0?r:0));
  }
  /* the centre moved inward so the ring and its icons stay in a w by h view */
  function bimRgCentre(c,R,w,h){
    var m=R+BIM_RG.edge;
    function one(v,size){return size<2*m?size/2:Math.max(m,Math.min(size-m,v));}
    return [one(c[0],w),one(c[1],h)];
  }
  /* item i's angle, degrees on the screen (y down, so clockwise), 0 at the right: the top is -90 */
  function bimRgAngle(i,n){return -90+i*360/(n||BIM_RG.n);}
  function bimRgPlaces(c,R,n){
    var out=[],i,a,k=n||BIM_RG.n;
    for(i=0;i<k;i++){a=bimRgAngle(i,k)*Math.PI/180;out.push([c[0]+R*Math.cos(a),c[1]+R*Math.sin(a)]);}
    return out;
  }
  function bimRgAngDist(a,b){var d=((a-b)%360+540)%360-180;return Math.abs(d);}
  /* which place the palm's direction lights: lit the place lit now (-1 none), d the anchor's offset from the centre, R the
     radius, slots the places (a falsy entry is empty). Cleared inside BIM_RG.clear R; lit from BIM_RG.lit R by the nearest
     place in angle; in between, a lit place stays and still follows. A lit place keeps the light while its angle from d is
     within its nearest rival's plus twice BIM_RG.hyst: for equal sectors, BIM_RG.hyst past their edge. */
  function bimRgPick(lit,d,R,slots){
    var n=slots?slots.length:0,r,phi,best=-1,bd=Infinity,i,ad;
    if(!(R>0)||!n||!d)return -1;
    r=Math.sqrt(d[0]*d[0]+d[1]*d[1]);
    if(r<BIM_RG.clear*R)return -1;
    if(!(lit>=0&&lit<n&&slots[lit])&&r<BIM_RG.lit*R)return -1;
    phi=Math.atan2(d[1],d[0])*180/Math.PI;
    for(i=0;i<n;i++){if(!slots[i])continue;ad=bimRgAngDist(phi,bimRgAngle(i,n));if(ad<bd){bd=ad;best=i;}}
    if(lit>=0&&lit<n&&slots[lit]&&bimRgAngDist(phi,bimRgAngle(lit,n))<=bd+2*BIM_RG.hyst)return lit;
    return best;
  }
  /* hold still to choose: the same place lit for BIM_RG.dwell runs it. Answers {st, run}. */
  function bimRgDwell(st,lit,t){
    if(!(lit>=0))return {st:{lit:-1,t0:null},run:false};
    if(!st||st.lit!==lit||typeof st.t0!=='number')return {st:{lit:lit,t0:t},run:false};
    if(t-st.t0>=BIM_RG.dwell)return {st:{lit:-1,t0:null},run:true};
    return {st:{lit:st.lit,t0:st.t0},run:false};
  }
  /* the gate a hand's pinch passes through while the gesture is on (SPEC 4.2, E5): f {pinch, closed, t, p}. A pinch that
     begins in an open or relaxed hand presses at once. One that begins in a closed hand waits: moved BIM_RG.drag px it was
     a drag, pressed where it began; ended, the gate waits BIM_RG.after for the hand to stay closed (a click, where it began)
     or not (the hand opened, as the gesture does, or relaxed: nothing). Answers {g, out}: the pointer's events, each
     {type: 'down', 'move' or 'up', p}. */
  function bimRgGate(g,f){
    var s=g&&g.ph?{ph:g.ph,t0:g.t0,p0:g.p0,tUp:g.tUp}:{ph:'idle',t0:null,p0:null,tUp:null},out=[],dx,dy,r;
    if(!f||!f.p)return {g:s,out:out};
    if(s.ph==='after'){
      if(!f.closed)return bimRgGate(null,f);   /* the hand opened or relaxed: nothing was pressed, and this frame starts afresh */
      if(f.pinch||f.t-s.tUp>=BIM_RG.after){   /* still closed: it was a click, where the pinch began */
        r=bimRgGate(null,f);
        return {g:r.g,out:[{type:'down',p:s.p0},{type:'up',p:s.p0}].concat(r.out)};
      }
      return {g:s,out:out};
    }
    if(s.ph==='wait'){
      if(f.pinch){
        dx=f.p[0]-s.p0[0];dy=f.p[1]-s.p0[1];
        if(Math.sqrt(dx*dx+dy*dy)>=BIM_RG.drag){out.push({type:'down',p:s.p0},{type:'move',p:f.p});s={ph:'pass',t0:null,p0:null,tUp:null};}
        return {g:s,out:out};
      }
      if(!f.closed)return bimRgGate(null,f);
      return {g:{ph:'after',t0:s.t0,p0:s.p0,tUp:f.t},out:out};
    }
    if(s.ph==='pass'){
      if(f.pinch){out.push({type:'move',p:f.p});return {g:s,out:out};}
      out.push({type:'up',p:f.p});
      return {g:{ph:'idle',t0:null,p0:null,tUp:null},out:out};
    }
    if(f.pinch){
      if(f.closed)return {g:{ph:'wait',t0:f.t,p0:f.p.slice(),tUp:null},out:out};
      out.push({type:'down',p:f.p});
      return {g:{ph:'pass',t0:null,p0:null,tUp:null},out:out};
    }
    out.push({type:'move',p:f.p});
    return {g:s,out:out};
  }
  /* the ring's eight places: run null for the default set, else a running tool's options {close, arc, line, undo}: Finish
     (top), Close (top right), Arc or Line (right), Cancel (bottom), Undo point (left) */
  function bimRgSlots(run){
    if(!run)return BIM_RG_DEFAULT.slice();
    return ['finish',run.close?'close':null,run.arc?'arc':run.line?'line':null,null,'cancel',null,run.undo?'undopt':null,null];
  }
export {
  BIM_RG, bimRgBloom, bimRgCamDeg, bimRgCentre, bimRgDwell, bimRgEuro2, bimRgGate, bimRgPick, bimRgPlaces,
  bimRgRadius, bimRgSlots, bimRgStraight
};
