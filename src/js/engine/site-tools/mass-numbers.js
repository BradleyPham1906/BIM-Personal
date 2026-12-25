/* mass-numbers.js -- V371 (docs/work-orders/v371/SPEC.md): a mass by its numbers, the pure part. Storeys to build as stacks of equal
   ones, a straight mass made taller or lower, and how many storeys the zoning limits leave room for. */

/* WO-01: storeys [{ring, area, y, h}] as stacks of equal ones {ring, y, h, n, area, sh} */
function bimMnStacks(storeys){
  var out=[];
  storeys.forEach(function(s){
    var t=out[out.length-1];
    if(t&&Math.abs(t.sh-s.h)<=0.001+1e-9&&t.ring.length===s.ring.length&&s.ring.every(function(p,i){return Math.abs(p[0]-t.ring[i][0])<=0.001+1e-9&&Math.abs(p[1]-t.ring[i][1])<=0.001+1e-9;})){
      t.n++;t.h+=s.h;t.area+=s.area;
    }else out.push({ring:s.ring.map(function(p){return [p[0],p[1]];}),y:s.y,h:s.h,n:1,area:s.area,sh:s.h});
  });
  return out;
}
/* WO-02: the mesh with its top moved to h above its base; null when it is not straight up */
function bimMnStretch(mesh,h){
  var lo=Infinity,hi=-Infinity,ok=true,v;
  if(typeof h!=='number'||!isFinite(h)||!(h>0)||!mesh.v.length)return null;
  mesh.v.forEach(function(p){lo=Math.min(lo,p[1]);hi=Math.max(hi,p[1]);});
  if(!(hi-lo>0.001))return null;
  v=mesh.v.map(function(p){
    if(hi-p[1]<=0.001)return [p[0],lo+h,p[2]];
    if(p[1]-lo>0.001)ok=false;
    return [p[0],p[1],p[2]];
  });
  return ok?{v:v,f:mesh.f.map(function(f){return f.slice();})}:null;
}
/* WO-03: the storeys that fit and the limit that stops them: {n, by} */
function bimMnRoom(o){
  var a=null,b=null;
  if(!(o.gfa>0)||!(o.ftf>0))return {n:null,by:'none'};
  if(o.gfaMax>0)a=Math.max(0,Math.floor((o.gfaMax-(o.others||0))/o.gfa+1e-6));
  if(o.heightMax>0)b=Math.max(0,Math.floor((o.heightMax-(o.base||0))/o.ftf+1e-6));
  if(a===null&&b===null)return {n:null,by:'none'};
  return b===null||(a!==null&&a<=b)?{n:a,by:'far'}:{n:b,by:'height'};
}
export { bimMnRoom, bimMnStacks, bimMnStretch };
