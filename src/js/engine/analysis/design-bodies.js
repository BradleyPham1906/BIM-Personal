  /* ================= __acad3dV366: The design's bodies, the pure part =================
     docs/research/research-analyze-present.md and docs/work-orders/v366/SPEC.md. A building's level outlines as closed blocks,
     faces cut into cells, the cells the weather reaches, where a roof goes, whether a wind grid can see a building. */
/* one outline, from any first corner and either way round */
function bimDbSame(a,b,tol){
  var n,s,d,i,j,ok;
  if(!Array.isArray(a)||!Array.isArray(b)||a.length<3||a.length!==b.length)return false;
  n=a.length;
  for(d=1;d>=-1;d-=2)for(s=0;s<n;s++){
    ok=true;
    for(i=0;i<n&&ok;i++){j=(((s+d*i)%n)+n)%n;if(!(Math.abs(a[i][0]-b[j][0])<=tol&&Math.abs(a[i][1]-b[j][1])<=tol))ok=false;}
    if(ok)return true;
  }
  return false;
}
/* levels [{elev, h, rings}] as closed blocks [{ring, y0, y1}]: equal outlines on following levels are one block */
function bimDbBodies(levels){
  var L=[],out=[],open=[],i,y1,now;
  if(!Array.isArray(levels))return out;
  levels.forEach(function(l){
    if(!l||typeof l.elev!=='number'||!isFinite(l.elev)||!Array.isArray(l.rings))return;
    var R=l.rings.filter(function(r){return Array.isArray(r)&&r.length>=3;});
    if(R.length)L.push({y:l.elev,h:l.h>0?l.h:0,R:R});
  });
  L.sort(function(a,b){return a.y-b.y;});
  function take(r){
    var p=null;
    open.forEach(function(b){if(!p&&now.indexOf(b)<0&&bimDbSame(b.ring,r,0.005))p=b;});
    if(p)p.y1=y1;else{p={ring:r,y0:L[i].y,y1:y1};out.push(p);}
    now.push(p);
  }
  for(i=0;i<L.length;i++){
    y1=i+1<L.length?L[i+1].y:L[i].y+L[i].h;now=[];
    if(!(y1>L[i].y))continue;
    L[i].R.forEach(take);
    open=now;
  }
  return out;
}
/* a mesh cut into triangles with no edge over size (doubled until max is enough): {v, f, from, size} */
function bimDbCut(mesh,size,max){
  var s=size,n,r;
  if(!mesh||!Array.isArray(mesh.v)||!Array.isArray(mesh.f)||!(size>0)||!(max>0))return null;
  function cut(lim){
    var v=mesh.v.map(function(p){return p.slice();}),F=[],from=[],st,t,i,j,f,a,b,c,k,m,o;
    function len(p,q){var x=v[p][0]-v[q][0],y=v[p][1]-v[q][1],z=v[p][2]-v[q][2];return Math.sqrt(x*x+y*y+z*z);}
    for(i=0;i<mesh.f.length;i++){
      f=mesh.f[i];if(!f||f.length<3)continue;
      st=[];for(j=1;j+1<f.length;j++)st.push([f[0],f[j],f[j+1]]);
      while(st.length){
        t=st.pop();a=len(t[0],t[1]);b=len(t[1],t[2]);c=len(t[2],t[0]);
        k=a>=b&&a>=c?0:(b>=c?1:2);
        if(!(Math.max(a,b,c)>lim)){F.push(t);from.push(i);if(F.length>max)return null;continue;}
        o=[t[k],t[(k+1)%3],t[(k+2)%3]];m=v.length;
        v.push([(v[o[0]][0]+v[o[1]][0])/2,(v[o[0]][1]+v[o[1]][1])/2,(v[o[0]][2]+v[o[1]][2])/2]);
        st.push([o[0],m,o[2]],[m,o[1],o[2]]);
      }
    }
    return {v:v,f:F,from:from,size:lim};
  }
  for(n=0;n<40;n++){r=cut(s);if(r)return r;s*=2;}
  return null;
}
/* which cells [{c, n}] the weather reaches: not those looking down, not those touching another block */
function bimDbOpen(cells,bodies,own){
  function inside(R,x,z){
    var hit=false,j,k,a,b;
    for(j=0,k=R.length-1;j<R.length;k=j++){a=R[j];b=R[k];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit;}
    return hit;
  }
  return (Array.isArray(cells)?cells:[]).map(function(c){
    var x=c.c[0]+0.05*c.n[0],y=c.c[1]+0.05*c.n[1],z=c.c[2]+0.05*c.n[2],i,B=bodies||[];
    if(c.n[1]<-0.99)return false;
    for(i=0;i<B.length;i++)if(i!==own&&y>B[i].y0&&y<B[i].y1&&inside(B[i].ring,x,z))return false;
    return true;
  });
}
/* the parts of bimMbStack's levels with no equal outline on the next: where a roof goes, at the part's own height */
function bimDbRoofs(levels){
  var out=[];
  (Array.isArray(levels)?levels:[]).forEach(function(l,i){
    var up=levels[i+1];
    (l.parts||[]).forEach(function(p,j){
      if(!(up&&(up.parts||[]).some(function(q){return bimDbSame(p.ring,q.ring,0.005);})))out.push({level:i,part:j,h:p.h});
    });
  });
  return out;
}
/* whether a wind grid of dx metres can see a building H high and across wide */
function bimDbWindFit(dx,H,across){
  var n;
  if(!(dx>0)||!(H>0)||!(across>0))return {ok:false,n:0,say:'There is nothing to put in the wind'};
  n=Math.floor(Math.min(H,across)/dx*10)/10;
  if(n<2)return {ok:false,n:n,say:'The building is too slim for the wind grid: '+n+' cells across, 2 at least. The study would miss it, so it is not run'};
  if(n<4)return {ok:true,n:n,say:'A coarse grid: '+n+' cells across the building'};
  return {ok:true,n:n,say:''};
}
export { bimDbBodies, bimDbCut, bimDbOpen, bimDbRoofs, bimDbWindFit };
