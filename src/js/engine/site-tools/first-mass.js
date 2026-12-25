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
