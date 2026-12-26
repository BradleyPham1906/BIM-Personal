/* heights.js -- V380 (docs/work-orders/v380/SPEC.md): a roof that is pushed, or a building that is lifted, is pulled level with what is near it. Pure:
   heights in, the pull and its words out. The model is read and the lines are drawn in heights-run.js.
   A face that moves: {y where it stood, up true for a roof and false for a base, way 1 or -1 when it is there only that way}. What one could come to: {k, y,
   up the kind of face it is for, w how many pixels it gives way by, map, name}; storeys are {k:'storeys', y what they are counted from, s 1 up or -1 down, step}. */
/* px how near it is pulled from, for the nearest three (near) of the project's; weak for the others and the map's; floor for whole storeys, which are
   everywhere. own and map: how many of each are looked at. Measured: docs/research/experiments/giraffe-snaptrude/e08-push-feel.txt */
var BIM_HT={px:6,weak:3,floor:2,own:6,map:3,near:3,part:0.2,aside:40,lean:0.34,say:3};
/* the height t has near y; null when it has none there */
function bimHtAt(t,y){
  var n;
  if(t.k!=='storeys')return t.y;
  n=Math.round((y-t.y)*t.s/t.step);
  return n>0?t.y+n*t.s*t.step:null;
}
/* how far off it is pulled from, in pixels: storeys never for more than a quarter of the way from one to the next */
function bimHtPull(t,ppm){return t.k==='storeys'?Math.min(BIM_HT.floor,t.step*ppm/8):t.map||t.i>=BIM_HT.near?BIM_HT.weak:BIM_HT.px;}
/* F the faces that move, T what they could come to, v how far it has been moved up, ppm the pixels a metre up the screen, lo and hi how far it can go:
   {v the move that brings it level, s how far off it was, the least first} or null. Never further than it was moved, and where it stood is not a catch */
function bimHtPick(F,T,v,ppm,lo,hi){
  var far=Math.abs(v)*ppm,best=null;
  if(!(far>0))return null;
  F.forEach(function(f){
    if(f.way&&f.way*v<0)return;
    T.forEach(function(t){
      var y=t.up===f.up?bimHtAt(t,f.y+v):null,d=y-f.y,p=Math.abs(d-v)*ppm;
      if(y===null||Math.abs(d)<1e-6||d<lo-1e-9||d>hi+1e-9||(f.way&&f.way*d<0)||p>Math.min(far,bimHtPull(t,ppm)))return;
      if(!best||p+t.w<best.s)best={v:d,s:p+t.w};
    });
  });
  return best;
}
/* all that agrees with where it has landed: {say, level the name of a level or '', L:[{t, y, f the face}]} */
var BIM_HT_SAY=['on','touch','roof','top','base','limit','ground','level','storeys'];
function bimHtShow(F,T,v){
  var L=[],K={},W=[];
  F.forEach(function(f){
    if(f.way&&f.way*v<0)return;
    T.forEach(function(t){
      var y=t.up===f.up?bimHtAt(t,f.y+v):null;
      if(y===null||Math.abs(y-f.y-v)>1e-4)return;
      L.push({t:t,y:y,f:f});
      if(!K[t.k])K[t.k]=t.k==='storeys'?Math.round((y-t.y)*t.s/t.step):t;
    });
  });
  BIM_HT_SAY.forEach(function(k){
    var t=K[k],s;
    if(!t||(k==='level'&&K.ground))return;
    s={on:'On top of '+t.name,touch:'Touching '+t.name,roof:'Roofs level',top:'Tops level',base:'Bases level',limit:'At the height limit',ground:'On the ground',
      level:'On '+t.name,storeys:t+(t===1?' storey':' storeys')}[k];
    if(W.length<BIM_HT.say)W.push(W.length?s.charAt(0).toLowerCase()+s.slice(1):s);
  });
  return {say:W.join(', '),level:K.level?K.level.name:'',L:L};
}
/* the heights of the flat parts of a roof below its top, each a fifth of its plan or more. m its mesh {v, f}, area(y) how much of it there is at a height:
   less above a level face than below it is a roof; more is the underside of what hangs over */
function bimHtFlats(m,area){
  var A={},lo=Infinity,hi=-Infinity,out=[];
  m.v.forEach(function(p){lo=Math.min(lo,p[1]);hi=Math.max(hi,p[1]);});
  m.f.forEach(function(f){
    var y=m.v[f[0]][1],a=0;
    if(y<lo+0.05||y>hi-0.05||!f.every(function(i){return Math.abs(m.v[i][1]-y)<0.002;}))return;
    f.forEach(function(i,k){var p=m.v[i],q=m.v[f[(k+1)%f.length]];a+=p[0]*q[2]-q[0]*p[2];});
    y=Math.round(y*1000)/1000;A[y]=(A[y]||0)+Math.abs(a)/2;
  });
  Object.keys(A).forEach(function(k){
    var y=+k,below;
    if(A[k]<1e-6)return;
    below=area(y-0.02);
    if(A[k]>=BIM_HT.part*below&&below-area(y+0.02)>=BIM_HT.part*below)out.push(y);
  });
  return out.sort(function(a,b){return b-a;});
}
/* the two nearest points of two sets of pieces in plan [[a,b]]: {a, b}; null when they meet */
function bimHtJoin(P,Q){
  var best=null;
  function near(p,s,turn){
    var u=[s[1][0]-s[0][0],s[1][1]-s[0][1]],l=u[0]*u[0]+u[1]*u[1],t=l>0?Math.max(0,Math.min(1,((p[0]-s[0][0])*u[0]+(p[1]-s[0][1])*u[1])/l)):0,
      q=[s[0][0]+u[0]*t,s[0][1]+u[1]*t],d=(q[0]-p[0])*(q[0]-p[0])+(q[1]-p[1])*(q[1]-p[1]);
    if(!best||d<best.d-1e-9)best={d:d,a:turn?q:p,b:turn?p:q};
  }
  P.forEach(function(s){Q.forEach(function(r){near(s[0],r);near(s[1],r);near(r[0],s,true);near(r[1],s,true);});});
  return best&&best.d>0.0025?{a:best.a,b:best.b}:null;
}
/* does the pointer reach to the side for a point, having gone along by so many pixels and aside by so many */
function bimHtReach(along,aside){return aside>BIM_HT.aside&&aside>BIM_HT.lean*Math.abs(along);}
export { BIM_HT, bimHtFlats, bimHtJoin, bimHtPick, bimHtReach, bimHtShow };
