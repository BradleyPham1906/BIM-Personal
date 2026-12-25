/* __acad3dV375: the initial mass and its footprint.
   The near side stays on the front of a convex plate. */

function bimFmFirst(q){
  var foot=q.plate,n=q.most,by='most',h,area,k;
  if(!(foot>0)||!(q.ftf>0)||!(q.maxH>0||q.storeys>0||q.far>0))return null;
  if(q.cover>0)foot=Math.min(foot,q.lot*q.cover/100);
  if(q.maxH!=null){
    h=Math.floor(q.maxH/q.ftf+1e-6);
    if(h<=n){n=h;by='height';}
  }
  if(q.storeys!=null&&q.storeys<n){n=q.storeys;by='storeys';}
  if(n<1||!(foot>0))return null;
  if(q.far>0&&q.ratio>0){
    area=q.far*q.lot/q.ratio;k=Math.max(1,Math.ceil(area/foot-1e-6));
    if(k<=n)return {n:k,foot:Math.min(foot,area/k),by:'far'};
  }
  return {n:n,foot:foot,by:by};
}

function bimFmCut(ring,p,n,area){
  if(!(area>0)||ring.length<3)return null;
  var d=ring.map(function(q){return (q[0]-p[0])*n[0]+(q[1]-p[1])*n[1];});
  var lo=Math.min.apply(null,d),hi=Math.max.apply(null,d),i,mid,result;
  function size(poly){
    return Math.abs(poly.reduce(function(s,a,j){
      var b=poly[(j+1)%poly.length];return s+(a[0]*b[1]-b[0]*a[1]);
    },0))/2;
  }
  function clip(t){
    var out=[];
    ring.forEach(function(a,j){
      var k=(j+1)%ring.length,b=ring[k],u;
      if(d[j]<=t)out.push(a.slice());
      if((d[j]<t&&d[k]>t)||(d[j]>t&&d[k]<t)){
        u=(t-d[j])/(d[k]-d[j]);
        out.push([a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])]);
      }
    });
    return out;
  }
  if(area>=size(ring))return ring.map(function(a){return a.slice();});
  for(i=0;i<60;i++){
    mid=(lo+hi)/2;result=clip(mid);
    if(size(result)<area)lo=mid;else hi=mid;
  }
  /* Match bimPolyArea's order of operations when bracketing the target. */
  return clip(hi);
}
export { bimFmCut, bimFmFirst };
