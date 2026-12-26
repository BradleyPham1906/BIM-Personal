import { bimV3Dot } from '../math/math.js';
import { A3D } from '../core/state.js';
import { objById } from '../core/app-util.js';
import { camVecs, meshOf } from '../core/mesh-primitives.js';
import { bimObjOffset, objBBox } from '../drawing/plan-mode-sketch.js';
import { bimSpotElev } from '../terrain/grading.js';
import { bimPropertyGeometry } from '../site/property.js';
import { bimLayerShown } from '../layers/layer-rules.js';
import { bimZn, bimZnHas, bimZnProperty } from '../site-analysis/zoning-envelope.js';
import { bimMnIs, bimMnLoops } from '../site-tools/mass-numbers-run.js';
import { toScreen } from '../io/import-entry.js';
import { BIM_DG } from './drag-snaps.js';
import { BIM_LU, bimLuOver } from './line-up.js';
import { bimLuInk, bimLuRec, bimLuSeg } from './line-up-run.js';
import { BIM_HT, bimHtFlats, bimHtJoin, bimHtPick, bimHtShow } from './heights.js';
import { A3D_OSNAP, bimOsnapDrawMarker } from '../drawing/object-snaps.js';
import { bimMassFtf, bimMeshSliceArea, bimUsageById } from '../bim/usages-live-areas.js';
import { bimObjectVisibleOnLevel } from '../views/saved-views.js';
import { drag } from '../sheets/presentation-panel.js';
import { bimCsInset } from '../ui/clean-screen.js';
import { cvH, cvW } from '../ui/canvas-size.js';

/* heights-run.js -- V380 (docs/work-orders/v380/SPEC.md): the model read for heights.js, once, when a push or a lift begins; what it caught is drawn here. */
/* a thing's outlines in plan a hair inside its height y: s 1 above it, -1 below */
function bimHtRings(o,y,s,h){return bimMnLoops(o,y+s*Math.min(0.01,h/4));}
function bimHtEdges(R){
  var E=[];
  R.forEach(function(r){r.forEach(function(p,i){E.push([p,r[(i+1)%r.length]]);});});
  return E;
}
function bimHtBox(R){
  var b=[Infinity,Infinity,-Infinity,-Infinity];
  R.forEach(function(r){r.forEach(function(p){b=[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])];});});
  return b;
}
/* does the face lie over (or under) these outlines in plan, by more than a hand */
function bimHtOver(f,R){return R.length>0&&bimLuOver({R:f.R,box:f.box,y0:0,y1:1,line:false},{R:R,box:bimHtBox(R),y0:0,y1:1,line:false},0.05);}
function bimHtMass(o){return !!o&&(!!(o.context&&o.context.kind==='building')||bimMnIs(o));}
function bimHtName(o){var n=String(o.name||'it');return n.length>24?n.slice(0,22).replace(/\s+\S*$/,'')+'...':n;}
/* a neighbour's heights: its base, its top, and the flat parts of a stepped roof */
function bimHtRead(r){
  var o=r.o,m=meshOf(o),q=bimObjOffset(o),y0=Infinity,y1=-Infinity,X;
  if(!m||!m.v||!m.v.length)return null;
  m.v.forEach(function(p){y0=Math.min(y0,p[1]+q[1]);y1=Math.max(y1,p[1]+q[1]);});
  if(!(y1-y0>0.02))return null;
  X={o:o,map:r.map,y0:y0,y1:y1,mass:bimHtMass(o),flats:[]};
  if(X.mass&&m.f.length<=BIM_DG.faces)X.flats=bimHtFlats(m,function(y){return bimMeshSliceArea(o,y+q[1]);}).map(function(y){return y+q[1];});
  return X;
}
/* F the faces that move, each with R its outlines; ids what moves; mass {o, y0, y1} the mass whose storeys count, or null: {F, T, lot} */
function bimHtSetup(F,ids,mass){
  var T=[],V=camVecs(A3D.cam),W=cvW(),H=cvH(),b,size,A=[],B=[],up=null,down=null,own,P,z,ftf,n,h,g,c;
  F.forEach(function(f){f.box=bimHtBox(f.R);if(f.up)up=f;else down=f;});
  b=[0,1,2,3].map(function(i){return Math[i<2?'min':'max'].apply(null,F.map(function(f){return f.box[i];}));});
  if(!isFinite(b[0]+b[1]+b[2]+b[3]))return null;
  size=Math.max(b[2]-b[0],b[3]-b[1]);own=F.every(function(f){return f.mass;});
  function add(k,y,u,w,more){var t={k:k,y:y,up:u,w:w},i;for(i in more)t[i]=more[i];T.push(t);}
  function seen(X,r){
    var p=[Math.max(r.box[0],Math.min(r.box[2],(b[0]+b[2])/2)),Math.max(r.box[1],Math.min(r.box[3],(b[1]+b[3])/2))],m=[(r.box[0]+r.box[2])/2,(r.box[1]+r.box[3])/2];
    return [[p[0],X.y0,p[1]],[p[0],X.y1,p[1]],[m[0],X.y1,m[1]]].some(function(s){
      s=toScreen(s,V,W,H);
      return s[2]>0.5&&s[0]>=0&&s[0]<=W-bimCsInset()&&s[1]>=0&&s[1]<=H;
    });
  }
  /* near first, and of those that are as near the larger: a slab before the columns under it */
  A3D.objs.forEach(function(o){
    var r,x,y;
    if(ids.indexOf(o.id)>=0||!bimLayerShown(o)||!bimObjectVisibleOnLevel(o)||o.t==='opening'||!meshOf(o))return;
    r=bimLuRec(o);
    if(!r||o.t==='sketch')return;
    if(!r.line&&r.size<BIM_LU.small*size)return;
    x=Math.max(0,r.box[0]-b[2],b[0]-r.box[2]);y=Math.max(0,r.box[1]-b[3],b[1]-r.box[3]);r.d=x*x+y*y;
    (r.map?B:A).push(r);
  });
  [A,B].forEach(function(L){L.sort(function(p,q){return p.d-q.d||q.size-p.size;});});
  n=0;
  A.some(function(r){var X=!r.line&&bimHtRead(r);if(X&&seen(X,r))bimHtLevel(X,n++);return n>=BIM_HT.own;});
  n=0;
  B.some(function(r){var X=bimHtRead(r);if(X&&seen(X,r))bimHtLevel(X,n++);return n>=BIM_HT.map;});
  function bimHtLevel(X,i){
    var w=i*0.15+(X.map?1:0),e={map:X.map,X:X,i:i};
    if(up)[X.y1].concat(X.flats).forEach(function(y){add(own&&X.mass?'roof':'top',y,true,w,e);});
    if(down)add('base',X.y0,false,w,e);
  }
  /* what it stands over, and what is over it */
  A.concat(B).filter(function(r){return r.d===0;}).slice(0,60).forEach(function(r){
    var X=r.line&&!r.o.envelope?null:bimHtRead(r),e;
    if(!X)return;
    h=X.y1-X.y0;e={X:X,name:bimHtName(r.o)};
    if(r.o.envelope){if(up&&bimHtOver(up,bimHtRings(r.o,X.y0,1,h)))add('limit',X.y1,true,0,e);return;}
    if(up&&X.y0>=up.y-0.01&&bimHtOver(up,bimHtRings(r.o,X.y0,1,h)))add('touch',X.y0,true,0,e);
    if(down&&bimHtOver(down,bimHtRings(r.o,X.y1,-1,h)))[X.y1].concat(X.flats).forEach(function(y){add('on',y,false,0,e);});
  });
  (A3D.levels||[]).forEach(function(l){[up,down].forEach(function(f){if(f)add('level',l.elev,f.up,0.5,{name:l.name});});});
  P=bimZnProperty();g=P?bimPropertyGeometry(P).ring:null;
  c=[(b[0]+b[2])/2,(b[1]+b[3])/2];
  if(g&&!F.some(function(f){return bimHtOver(f,[g]);}))g=null;
  h=P?(P.y||0)+bimObjOffset(P)[1]:0;
  z=bimZnHas()?bimZn():null;
  if(up&&z&&z.maxH>0&&(g||!P))add('limit',h+z.maxH,true,0,{ring:g});
  if(down){
    if(g)add('ground',h,false,0);
    n=bimSpotElev({pts:[c],pos:[0,0,0]}).h;
    if(n!==null)add('ground',n,false,0);else if(!g)add('ground',0,false,0);
  }
  if(mass&&F.length===1){
    ftf=bimMassFtf(mass.o,mass.o.usage?bimUsageById(mass.o.usage):null);h=mass.y1-mass.y0;n=Math.round(h/ftf);
    if(ftf>0.5&&(mass.o.usage||(mass.o.massing&&mass.o.massing.ftf>0)||(n>=1&&Math.abs(h-n*ftf)<0.01)))
      T.push({k:'storeys',up:F[0].up,y:F[0].up?mass.y0:mass.y1,s:F[0].up?1:-1,step:ftf,w:2});
  }
  return {F:F,T:T};
}
/* a push: cur the face held {o, f, region}. Null for one that is not level. A sketch makes a roof when it is pulled up, and a base when it is pulled down */
function bimHtPush(cur,more){   /* __acad3dV381: more, the ids of what moves with it */
  var o=cur.o,f=cur.f,n=f.N[1],y=cur.region.C[1],R,F,b;
  if(!(Math.abs(n)>0.999))return null;
  R=cur.region.polys.map(function(P){return P.map(function(p){return [p[0],p[2]];});});
  if(f.kind==='sketch')F=[{y:y,up:true,way:1,R:R,mass:true},{y:y,up:false,way:-1,R:R,mass:true}];
  else F=[{y:y,up:n>0,R:R,mass:bimHtMass(o)}];
  F.forEach(function(e){e.E=cur.region.edges.map(function(s){return [[s[0][0],s[0][2]],[s[1][0],s[1][2]]];});});
  b=f.kind!=='sketch'&&bimMnIs(o)?objBBox(o):null;
  return bimHtSetup(F,[o.id].concat(more||[]),b?{o:o,y0:b.mn[1],y1:b.mx[1]}:null);
}
/* a lift of ids: the lowest base of what moves, and its highest top */
function bimHtLift(ids){
  var L=[],lo=Infinity,hi=-Infinity,F,mass;
  ids.forEach(function(id){
    var o=objById(id),q,b,y;
    if(!o||o.t==='terrain'||o.t==='opening')return;
    q=bimObjOffset(o);
    if(o.t==='sketch'){
      if(!o.pts||o.pts.length<2)return;
      y=(o.y||0)+q[1];L.push({y0:y,y1:y,R:[o.pts.map(function(p){return [p[0]+q[0],p[1]+q[2]];})]});
      return;
    }
    b=meshOf(o)&&meshOf(o).v&&meshOf(o).v.length?objBBox(o):null;
    if(b)L.push({o:o,y0:b.mn[1],y1:b.mx[1],B:[[b.mn[0],b.mn[2]],[b.mx[0],b.mn[2]],[b.mx[0],b.mx[2]],[b.mn[0],b.mx[2]]]});
  });
  if(!L.length)return null;
  L.forEach(function(l){lo=Math.min(lo,l.y0);hi=Math.max(hi,l.y1);});
  mass=L.every(function(l){return bimHtMass(l.o);});
  function face(top){
    var R=[];
    L.forEach(function(l){
      var r=l.R;
      if(Math.abs(top?l.y1-hi:l.y0-lo)>0.01)return;
      if(!r){r=meshOf(l.o).f.length<=BIM_DG.faces?bimHtRings(l.o,top?hi:lo,top?-1:1,l.y1-l.y0):[];if(!r.length)r=[l.B];}
      R=R.concat(r);
    });
    return {y:top?hi:lo,up:top,R:R,E:bimHtEdges(R),mass:mass};
  }
  F=[face(false)];
  if(hi-lo>0.02)F.push(face(true));
  return bimHtSetup(F,ids,null);
}
/* what holds it now that it has moved by v: the words, and what is drawn: {say, level, D:[{R the outlines, y, on true for what it touches}],
   J the line across to the nearest {a, b, y}} */
function bimHtCaught(K,v){
  var S=bimHtShow(K.F,K.T,v),D=[],J=null,had=[];
  S.L.forEach(function(l){
    var t=l.t,near=/^(roof|top|base)$/.test(t.k),R=t.ring?[t.ring]:null,X=t.X;
    if((!X&&!R)||(near&&had.length>=3)||had.indexOf(X||t)>=0)return;
    if(!R)R=t.R||(t.R=bimHtRings(X.o,l.y,t.k==='base'||t.k==='touch'?1:-1,X.y1-X.y0));
    if(!R.length)return;
    had.push(X||t);
    D.push({R:R,y:l.y,on:!near});
    if(near&&!J){J=bimHtJoin(l.f.E,bimHtEdges(R));if(J)J.y=l.y;}
  });
  return {say:S.say,level:S.level,D:D,J:J};
}
/* a lift of v up, ppm pixels a metre: {v, ht} or null */
function bimHtSnap(K,v,ppm){
  var r=!drag.fine&&A3D_OSNAP.hgt!==false?bimHtPick(K.F,K.T,v,ppm,-Infinity,Infinity):null;
  return r&&{v:[0,r.v,0],ht:bimHtCaught(K,r.v)};
}
/* the point of the face, moved by d, that is nearest to a corner it was brought level with */
function bimHtNearest(E,d,P){
  var best=null,least=Infinity;
  E.forEach(function(e){
    var a=[0,1,2].map(function(k){return e[0][k]+d[k];}),u=[0,1,2].map(function(k){return e[1][k]-e[0][k];}),l=bimV3Dot(u,u),w=[P[0]-a[0],P[1]-a[1],P[2]-a[2]],
      t=l>0?Math.max(0,Math.min(1,bimV3Dot(w,u)/l)):0,q=[a[0]+u[0]*t,a[1]+u[1]*t,a[2]+u[2]*t],r=[P[0]-q[0],P[1]-q[1],P[2]-q[2]],m=bimV3Dot(r,r);
    if(m<least){least=m;best=q;}
  });
  return best&&least>0.0025?best:null;
}
/* S what was caught; at a corner, and to the point of the face it is joined to */
function bimHtDraw(ctx,V,W,H,S,at,to){
  var p,q;
  function path(R,y){
    ctx.beginPath();
    R.forEach(function(r){
      var end=null;
      r.forEach(function(a,i){
        var s=bimLuSeg(a,r[(i+1)%r.length],y,V,W,H);
        if(!s){end=null;return;}
        if(!end||Math.abs(end[0]-s[0][0])+Math.abs(end[1]-s[0][1])>0.5)ctx.moveTo(s[0][0],s[0][1]);
        ctx.lineTo(s[1][0],s[1][1]);end=s[1];
      });
    });
  }
  ctx.save();ctx.lineCap='butt';ctx.lineJoin='round';
  if(S){
    S.D.forEach(function(d){path(d.R,d.y);bimLuInk(ctx,d.on?[]:[7,5],d.on?2.4:1.8);});
    if(S.J&&!at){path([[S.J.a,S.J.b]],S.J.y);bimLuInk(ctx,[7,5],1.8);}
  }
  if(at){
    p=toScreen(at,V,W,H);
    if(to){q=toScreen(to,V,W,H);if(p[2]>0.5&&q[2]>0.5){ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);bimLuInk(ctx,[7,5],1.8);}}
    ctx.setLineDash([]);
    if(p[2]>0.5)bimOsnapDrawMarker(ctx,p[0],p[1],'end');
  }
  ctx.restore();
}
window.__acad3dV380='heights,reach,several,spaceevenly';
export { bimHtCaught, bimHtDraw, bimHtLift, bimHtNearest, bimHtPush, bimHtSnap };
