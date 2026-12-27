import { A3D } from '../core/state.js';
import { objById } from '../core/app-util.js';
import { meshOf } from '../core/mesh-primitives.js';
import { bimObjOffset } from '../drawing/plan-mode-sketch.js';
import { padMesh, sketchCCW } from '../drawing/drawing-input.js';
import { bimLayerShown } from '../layers/layer-rules.js';
import { bimDbBodies, bimDbCut, bimDbOpen } from './design-bodies.js';
import { bimRayBlocked, bimSolarFaces, bimSolarOccluders } from './simulation.js';
import { bimBldRings, bimBldValid } from '../bim/bim-model.js';

/* design-solids.js -- V366 C-11 (docs/work-orders/v366/SPEC.md): what the sun, solar, shadow, wind and Ladybug studies read.
   A building in BIM is many parts, whose inside faces and floors are not in the weather, so the studies take its closed
   blocks (design-bodies.js, from its level outlines) in their place, as pseudo-solids 'bld:0', 'bld:1'. What stands outside
   the blocks (a balcony, a pitched roof, a garden wall) stays and casts shade; a roof is studied too. A mass made into the
   building is left out. With no outline measured, the parts are studied as before, and the result says so. */
var A3D_DS={levels:null,bodies:[],parts:null,out:null,cut:{}};
function bimDsSolid(o){var m=o&&o.t==='solid'?meshOf(o):null;return !!(m&&m.v&&m.f&&m.v.length&&bimLayerShown(o));}
/* a mesh that is an upright block: {ring, y0, y1} in its own metres, or null */
function bimDsPrism(m){
  var lo=Infinity,hi=-Infinity,i,j,f,E={},key,next={},n=0,ring=[],start,k,bot={},top={},nb=0,nt=0,p;
  if(!m||!m.v||!m.f)return null;
  function at(v){return Math.round(v[0]*1000)+','+Math.round(v[2]*1000);}
  for(i=0;i<m.v.length;i++){lo=Math.min(lo,m.v[i][1]);hi=Math.max(hi,m.v[i][1]);}
  if(!(hi-lo>0.01))return null;
  for(i=0;i<m.v.length;i++){
    p=m.v[i];
    if(p[1]-lo<0.001)bot[at(p)]=p;else if(hi-p[1]<0.001)top[at(p)]=p;else return null;
  }
  for(k in bot)if(bot.hasOwnProperty(k)){nb++;if(!top.hasOwnProperty(k))return null;}
  for(k in top)if(top.hasOwnProperty(k))nt++;
  if(nb!==nt)return null;
  for(i=0;i<m.f.length;i++){
    f=m.f[i];if(!f||!f.every(function(q){return m.v[q][1]-lo<0.001;}))continue;
    for(j=0;j<f.length;j++){
      key=[at(m.v[f[j]]),at(m.v[f[(j+1)%f.length]])];
      if(key[0]===key[1])continue;
      if(E.hasOwnProperty(key[1]+'>'+key[0]))delete E[key[1]+'>'+key[0]];else E[key[0]+'>'+key[1]]=key;
    }
  }
  for(k in E)if(E.hasOwnProperty(k)){if(next.hasOwnProperty(E[k][0]))return null;next[E[k][0]]=E[k][1];start=E[k][0];n++;}
  if(n<3)return null;
  k=start;
  do{ring.push([bot[k][0],bot[k][2]]);k=next[k];}while(k!==undefined&&k!==start&&ring.length<=n);
  return k===start&&ring.length===n?{ring:ring,y0:lo,y1:hi}:null;
}
/* the building's blocks as solids; none when its outlines are not measured */
function bimDsBodies(){
  var L=bimBldRings();
  if(!L){A3D_DS.levels=null;A3D_DS.bodies=[];return A3D_DS.bodies;}
  if(A3D_DS.levels!==L){
    A3D_DS.levels=L;
    A3D_DS.bodies=bimDbBodies(L).map(function(b,i){
      return {id:'bld:'+i,t:'solid',name:'Building',pos:[0,0,0],bld:true,mesh:padMesh(sketchCCW(b.ring),b.y0,b.y1-b.y0)};
    });
  }
  return A3D_DS.bodies;
}
/* the building's parts that stand outside its blocks by more than half a metre */
function bimDsOuter(parts,bodies){
  var P=A3D_DS.parts,B;
  if(P&&A3D_DS.of===bodies&&P.length===parts.length&&P.every(function(o,i){return o===parts[i];}))return A3D_DS.out;
  B=bodies.map(function(b){return bimDsPrism(b.mesh);}).filter(Boolean);
  function near(b,p){
    var R=b.ring,i,j,hit=false,q,r,dx,dz,t,x,z;
    if(p[1]<b.y0-0.5||p[1]>b.y1+0.5)return false;
    for(i=0,j=R.length-1;i<R.length;j=i++){
      q=R[i];r=R[j];dx=r[0]-q[0];dz=r[1]-q[1];
      if((q[1]>p[2])!==(r[1]>p[2])&&p[0]<dx*(p[2]-q[1])/dz+q[0])hit=!hit;
      t=Math.max(0,Math.min(1,((p[0]-q[0])*dx+(p[2]-q[1])*dz)/(dx*dx+dz*dz||1)));x=q[0]+t*dx-p[0];z=q[1]+t*dz-p[2];
      if(x*x+z*z<=0.25)return true;
    }
    return hit;
  }
  A3D_DS.parts=parts.slice();A3D_DS.of=bodies;
  A3D_DS.out=parts.filter(function(o){return meshOf(o).v.some(function(p){return !B.some(function(b){return near(b,p);});});});
  return A3D_DS.out;
}
/* everything there is, the building's parts exchanged for its blocks: {objs, roofs, by: '' no building, 'bodies' or 'parts'} */
function bimDsAll(){
  var made=bimBldValid(A3D.bimModel),rest=[],parts=[],B,out,top=-Infinity,roofs;
  A3D.objs.forEach(function(o){
    if(!o||o.envelope||o.parking||(o.made&&made))return;   /* __acad3dV367: the zoning envelope is not a building */
    if(o.bim&&o.bim.building){if(bimDsSolid(o))parts.push(o);}else rest.push(o);
  });
  if(!parts.length)return {objs:rest,roofs:[],by:''};
  B=bimDsBodies();
  if(!B.length)return {objs:rest.concat(parts),roofs:[],by:'parts'};
  B.forEach(function(b){b.mesh.v.forEach(function(p){top=Math.max(top,p[1]);});});
  out=bimDsOuter(parts,B);
  roofs=out.filter(function(o){return o.bim.type==='roof'||(o.bim.type==='floor'&&meshOf(o).v.some(function(p){return p[1]>top+0.5;}));});
  return {objs:rest.concat(B,out),roofs:roofs,by:'bodies',out:out};
}
/* the solids that cast shade */
function bimDsSolids(){return bimDsAll().objs.filter(bimDsSolid);}
/* the solids studied: of the ids given, else (none, or none of them solid) all. Any part of the building is all of it */
function bimDsTargets(ids){
  var A=bimDsAll(),T=A.objs.filter(function(o){return bimDsSolid(o)&&!(A.by==='bodies'&&o.bim&&o.bim.building&&A.roofs.indexOf(o)<0);}),want={},bld=false,S;
  (ids||[]).forEach(function(id){var o=objById(id);want[id]=1;if(/^bld:/.test(id)||(o&&o.bim&&o.bim.building))bld=true;});
  if(!ids||!ids.length)return T;
  S=T.filter(function(o){return want.hasOwnProperty(o.id)||(bld&&A.by==='bodies'&&(o.bld||(o.bim&&o.bim.building)));});
  return S.length?S:T;
}
/* the project's own among them: not the neighbours of a site context, unless there is nothing else */
function bimDsOwn(T){var D=T.filter(function(o){return !o.context;});return D.length?D:T;}
/* a solid in the world's metres, cut into cells of size; the last cut of each kept */
function bimDsCut(o,size){
  var m=meshOf(o),q=bimObjOffset(o),K=A3D_DS.cut[o.id],at=q.join();
  if(K&&K.m===m&&K.at===at&&K.size===size)return K.r;
  K={m:m,at:at,size:size,r:bimDbCut({v:m.v.map(function(p){return [p[0]+q[0],p[1]+q[1],p[2]+q[2]];}),f:m.f},size,20000)};
  A3D_DS.cut[o.id]=K;
  return K.r;
}
/* the size of the cells: 3 m, larger where many solids would make the rays too many */
function bimDsSize(T,n){
  var a=0,s=3;
  T.forEach(function(o){bimSolarFaces(o).forEach(function(f){a+=f.area;});});
  while(a/(0.2*s*s)*n>2e6&&s<200)s*=1.5;
  return s;
}
/* the study's cells: {T: [{o, mesh, cells: [{i, c, n, area, k}]}], cut: {own, other}, count}; k 'roof' or 'facade' */
function bimDsStudy(ids){
  var T=bimDsTargets(ids),A=bimDsAll(),S=A.objs.filter(bimDsSolid),own=bimDsOwn(T),P=[],cut,n=0,ups;
  cut={own:bimDsSize(own,S.length),other:0};
  cut.other=own.length<T.length?Math.max(cut.own,bimDsSize(T.filter(function(o){return own.indexOf(o)<0;}),S.length)):cut.own;
  S.forEach(function(o){
    var p=bimDsPrism(meshOf(o)),q=bimObjOffset(o),x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    if(!p)return;
    p.ring=p.ring.map(function(r){r=[r[0]+q[0],r[1]+q[2]];x0=Math.min(x0,r[0]);x1=Math.max(x1,r[0]);z0=Math.min(z0,r[1]);z1=Math.max(z1,r[1]);return r;});
    P.push({o:o,ring:p.ring,y0:p.y0+q[1],y1:p.y1+q[1],box:[x0,x1,z0,z1]});
  });
  ups=A.roofs.length?bimSolarOccluders(A.roofs):null;
  return {cut:cut,by:A.by,T:T.map(function(o){
    var m=bimDsCut(o,own.indexOf(o)<0?cut.other:cut.own),b=[Infinity,-Infinity,Infinity,-Infinity],F,Q,me,open,roof=A.roofs.indexOf(o)>=0,cells=[];
    if(!m)return {o:o,mesh:null,cells:cells};
    m.v.forEach(function(p){b[0]=Math.min(b[0],p[0]);b[1]=Math.max(b[1],p[0]);b[2]=Math.min(b[2],p[2]);b[3]=Math.max(b[3],p[2]);});
    F=bimSolarFaces({id:'',t:'solid',mesh:m});
    Q=P.filter(function(p){return p.box[0]<=b[1]+0.1&&p.box[1]>=b[0]-0.1&&p.box[2]<=b[3]+0.1&&p.box[3]>=b[2]-0.1;});
    me=-1;Q.forEach(function(p,i){if(p.o===o)me=i;});
    open=bimDbOpen(F,Q,me);
    F.forEach(function(f,i){
      if(!open[i]||(roof&&f.n[1]<-0.01))return;   /* a pitched roof's underside is indoors */
      if(ups&&o.bld&&f.n[1]>0.99&&bimRayBlocked([f.c[0],f.c[1]+0.01,f.c[2]],[0,1,0],ups))return;   /* under a pitched roof */
      f.k=f.n[1]>0.01?'roof':'facade';cells.push(f);
    });
    n+=cells.length;
    return {o:o,mesh:m,cells:cells};
  }),count:n};
}
export { bimDsAll, bimDsCut, bimDsOwn, bimDsPrism, bimDsSolids, bimDsStudy, bimDsTargets };
