/* site-draw.js -- V386 (docs/work-orders/v386/SPEC.md): a lot drawn corner by corner. Pure: the corners as a ring, why a ring is not a
   lot, whether the next side would cross one already drawn, and where to write the area. Corners are [x, z] in the plan's metres. */
var BIM_DL={same:0.05,least:1};   /* metres between two presses taken as one corner; the smallest lot, m2 */
var BIM_DL_WHY={few:'A lot needs 3 corners or more',cross:'Two sides cross: take the last corner back and place it again',small:'That is too small for a lot'};
function bimDlLen(a,b){return Math.sqrt(Math.pow(b[0]-a[0],2)+Math.pow(b[1]-a[1],2));}
/* the corners, none twice in a row, the first not again at the end */
function bimDlRing(pts){
  var R=[];
  (pts||[]).forEach(function(p){if(!R.length||bimDlLen(R[R.length-1],p)>=BIM_DL.same)R.push([p[0],p[1]]);});
  while(R.length>1&&bimDlLen(R[0],R[R.length-1])<BIM_DL.same)R.pop();
  return R;
}
function bimDlTurn(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
/* metres from p to the side a-b */
function bimDlOff(p,a,b){
  var dx=b[0]-a[0],dz=b[1]-a[1],n=dx*dx+dz*dz,t=n?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/n)):0;
  return bimDlLen(p,[a[0]+t*dx,a[1]+t*dz]);
}
/* two sides with no corner in common meet: they cross, or one ends on the other */
function bimDlMeet(a,b,c,d){
  var e=0.01;
  return bimDlTurn(a,b,c)*bimDlTurn(a,b,d)<0&&bimDlTurn(c,d,a)*bimDlTurn(c,d,b)<0||
    bimDlOff(a,c,d)<e||bimDlOff(b,c,d)<e||bimDlOff(c,a,b)<e||bimDlOff(d,a,b)<e;
}
/* the side a-b goes back over the side b-c they share a corner with */
function bimDlBack(a,b,c){
  var n=bimDlLen(a,b)*bimDlLen(b,c);
  return n>0&&((a[0]-b[0])*(c[0]-b[0])+(a[1]-b[1])*(c[1]-b[1]))/n>1-1e-9;
}
/* the side from the last corner to q would cross or run back over one already drawn; closing: q is the first corner */
function bimDlHits(pts,q,closing){
  var n=pts.length,a=pts[n-1],i;
  if(n<2)return false;
  if(bimDlBack(pts[n-2],a,q)||closing&&bimDlBack(a,q,pts[1]))return true;
  for(i=closing?1:0;i<n-2;i++)if(bimDlMeet(a,q,pts[i],pts[i+1]))return true;
  return false;
}
function bimDlArea(R){var s=0,i,b;for(i=0;i<R.length;i++){b=R[(i+1)%R.length];s+=R[i][0]*b[1]-b[0]*R[i][1];}return Math.abs(s)/2;}
/* '' for a lot, or the name of what is wrong with it (BIM_DL_WHY) */
function bimDlWhy(R){
  var n=R.length,i,j;
  if(n<3)return 'few';
  for(i=0;i<n;i++){
    if(bimDlBack(R[i],R[(i+1)%n],R[(i+2)%n]))return 'cross';
    for(j=i+2;j<n;j++)if(!(i===0&&j===n-1)&&bimDlMeet(R[i],R[(i+1)%n],R[j],R[(j+1)%n]))return 'cross';
  }
  return bimDlArea(R)<BIM_DL.least?'small':'';
}
export { BIM_DL_WHY, bimDlArea, bimDlHits, bimDlRing, bimDlWhy };
