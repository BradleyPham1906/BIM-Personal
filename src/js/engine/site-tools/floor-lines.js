import { bimV3Dot } from '../math/math.js';
import { faceNormal, meshOf } from '../core/mesh-primitives.js';
import { toScreen } from '../io/import-entry.js';
import { bimMassFtf, bimUsageById } from '../bim/usages-live-areas.js';
import { bimXvPos } from '../views/explode-view.js';


/* floor-lines.js -- V384 (docs/work-orders/v384/SPEC.md): the lines of a mass. A line round it at every storey, and its edges without
   the lines that only cut a flat face into triangles. Worked out once for a shape and kept beside it, never saved. The graphics card
   draws them with the edges (render/gpu-batches.js), the 2D drawing with each face (map/terrain-3d.js). */
var BIM_FL={faces:4000,most:200,px:4};
/* its floor to floor when it shows storeys; 0: a mass without them; -1: no mass */
function bimFlFtf(o){
  if(!o||o.context||o.envelope||o.asset||(o.t==='solid'?!o.mesh||(o.bim&&o.bim.type):!o.prm))return -1;
  if(!o.usage&&!(o.massing&&o.massing.ftf>0))return 0;
  return bimMassFtf(o,o.usage?bimUsageById(o.usage):null);
}
/* kept with the shape, out of what is saved and copied */
function bimFlKept(m){
  if(!m._fl||m._fl.v!==m.v||m._fl.f!==m.f)Object.defineProperty(m,'_fl',{value:{v:m.v,f:m.f,lines:{}},enumerable:false,configurable:true,writable:true});
  return m._fl;
}
/* {soft: for each face which of its sides are drawn, e: those sides once each, six numbers a line}; null when it has too many faces */
function bimFlEdges(m){
  var K=bimFlKept(m),S={},N=[],e=[],soft;
  if(K.edges!==undefined)return K.edges;
  if(m.f.length>BIM_FL.faces)return (K.edges=null);
  function at(p){return Math.round(p[0]*1000)+','+Math.round(p[1]*1000)+','+Math.round(p[2]*1000);}
  function key(f,j){var a=at(m.v[f[j]]),b=at(m.v[f[(j+1)%f.length]]);return a<b?a+'|'+b:b+'|'+a;}
  m.f.forEach(function(f,i){
    N[i]=faceNormal(f.map(function(v){return m.v[v];}));
    f.forEach(function(v,j){var k=key(f,j);(S[k]=S[k]||[]).push(i);});
  });
  soft=m.f.map(function(f,i){
    return f.map(function(v,j){
      var L=S[key(f,j)],q=m.v[f[j]],r=m.v[f[(j+1)%f.length]],flat=L.some(function(o){return o!==i&&Math.abs(bimV3Dot(N[o],N[i]))>0.9999;});
      if(!flat&&L[0]===i)e.push(q[0],q[1],q[2],r[0],r[1],r[2]);
      return !flat;
    });
  });
  return (K.edges={soft:soft,e:e});
}
/* the heights of the floors above the ground floor, of a shape from lo to hi */
function bimFlLevels(lo,hi,ftf){
  var out=[],n=ftf>0?Math.min(BIM_FL.most,Math.floor((hi-lo)/ftf+1e-6)):0,k;
  for(k=1;k<n||(k===n&&hi-lo-n*ftf>0.05);k++)out.push(lo+k*ftf);
  return out;
}
/* where a flat face meets a height: [[a, b], ...]; none for one that lies level */
function bimFlCut(P,y){
  var X=[],i,a,b,t,k,out=[];
  for(i=0;i<P.length;i++){
    a=P[i];b=P[(i+1)%P.length];
    if((a[1]<y)===(b[1]<y))continue;
    t=(y-a[1])/(b[1]-a[1]);
    X.push([a[0]+(b[0]-a[0])*t,y,a[2]+(b[2]-a[2])*t]);
  }
  if(X.length>2){
    k=Math.abs(X[0][0]-X[1][0])>=Math.abs(X[0][2]-X[1][2])?0:2;
    X.sort(function(p,q){return p[k]-q[k];});
  }
  for(i=0;i+1<X.length;i+=2)out.push([X[i],X[i+1]]);
  return out;
}
/* a shape's floor lines, six numbers a line, where the shape is drawn from */
function bimFlLines(m,ftf){
  var K=bimFlKept(m),out=[],lo=Infinity,hi=-Infinity,L;
  if(!(ftf>0)||m.f.length>BIM_FL.faces)return out;
  if(K.lines[ftf])return K.lines[ftf];
  m.v.forEach(function(p){lo=Math.min(lo,p[1]);hi=Math.max(hi,p[1]);});
  L=bimFlLevels(lo,hi,ftf);
  if(L.length)m.f.forEach(function(f){
    var P=f.map(function(v){return m.v[v];});
    L.forEach(function(y){bimFlCut(P,y).forEach(function(s){out.push(s[0][0],s[0][1],s[0][2],s[1][0],s[1][1],s[1][2]);});});
  });
  K.lines={};K.lines[ftf]=out;
  return out;
}
/* far enough apart on the drawing to be told from one another */
function bimFlShown(o,ftf,V,W,H){
  var q=bimXvPos(o),m=meshOf(o),p=m.v[0],a,b;
  if(!(ftf>0)||!W)return false;
  a=toScreen([p[0]+q[0],p[1]+q[1],p[2]+q[2]],V,W,H);b=toScreen([p[0]+q[0],p[1]+q[1]+ftf,p[2]+q[2]],V,W,H);
  return !!a&&!!b&&isFinite(a[1]+b[1])&&Math.sqrt((a[0]-b[0])*(a[0]-b[0])+(a[1]-b[1])*(a[1]-b[1]))>=BIM_FL.px;
}
export { bimFlCut, bimFlEdges, bimFlFtf, bimFlLevels, bimFlLines, bimFlShown };
