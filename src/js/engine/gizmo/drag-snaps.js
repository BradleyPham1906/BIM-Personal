import { A3D } from '../core/state.js';
import { objById } from '../core/app-util.js';
import { camVecs, meshOf } from '../core/mesh-primitives.js';
import { A3D_SNAP, bimObjOffset, bimSnapCandidates } from '../drawing/plan-mode-sketch.js';
import { bimIsProperty, bimPropertyGeometry } from '../site/property.js';
import { bimLayerShown } from '../layers/layer-rules.js';
import { bimMnLoops } from '../site-tools/mass-numbers-run.js';
import { toScreen } from '../io/import-entry.js';
import { bimSdSides } from './side-labels.js';
import { A3D_GIZ } from './transform-gizmo.js';
import { BIM_LU } from './line-up.js';
import { bimLuInside, bimLuReachNow, bimLuSetup, bimLuSnap } from './line-up-run.js';
import { bimHtCaught, bimHtLift, bimHtSnap } from './heights-run.js';
import { A3D_OSNAP } from '../drawing/object-snaps.js';
import { bimObjectVisibleOnLevel } from '../views/saved-views.js';
import { drag } from '../sheets/presentation-panel.js';
import { cvH, cvW } from '../ui/canvas-size.js';

/* drag-snaps.js -- what a drag catches: one point of what moves onto one point of what does not (V112), and since V378 the corners of a
   building and the middles of its sides, at its base and its roof (docs/work-orders/v378/SPEC.md). */
  /* __acad3dV112: OBJECT SNAPPING FOR THE GIZMO.

     Until now a gizmo drag could land on the grid and on nothing else, while every drawing tool in
     the app snapped to real geometry. A drafting program's move lands one point of what is moving
     onto one point of what is not: a wall end onto another wall's end, a column centre onto a grid
     node. That is what this does, and it does it through the freedom the handle allows -- along
     the axis for an arrow, within the plane for a square -- so a constrained drag stays
     constrained.

     Sources are the selection's own plan points; targets are everything else's, at the same
     elevation, from the same function the sketch tools use. Both are gathered once, at the start
     of the drag: they cannot change while it runs, and gathering them per frame was the only way
     this could be slow. */
  /* __acad3dV378: an outline's corners and the middles of its straight sides: {c:[[x,z]], m:[[x,z]]}. The outline is read a little inside
     the shape, so each corner is moved to the shape's own (at: its points at that height) and dropped where it has none. Pure. */
  var BIM_DG={faces:2000,near:0.06};
  function bimDgOwn(p,at){
    var best=null,d=BIM_DG.near*BIM_DG.near;
    at.forEach(function(q){var e=(q[0]-p[0])*(q[0]-p[0])+(q[1]-p[1])*(q[1]-p[1]);if(e<=d){d=e;best=q;}});
    return best;
  }
  function bimDgRing(ring,at){
    var S=bimSdSides(ring),c=[],m=[];
    function put(L,p){if(!L.some(function(q){return Math.abs(q[0]-p[0])+Math.abs(q[1]-p[1])<1e-6;}))L.push([p[0],p[1]]);}
    S.forEach(function(s,i){
      var a=bimDgOwn(s.a,at),b=bimDgOwn(s.b,at);
      if(a&&!(s.arc&&S[(i+S.length-1)%S.length].arc))put(c,a);
      if(a&&b&&!s.arc&&Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])>0.01)put(m,[(a[0]+b[0])/2,(a[1]+b[1])/2]);
    });
    return {c:c,m:m};
  }
  /* a solid's: [[x,y,z,kind,what it is called]], the base first */
  function bimDgPoints(o){
    var m=meshOf(o),q,y0=Infinity,y1=-Infinity,e,out=[];
    if(!m||!m.v||!m.f||m.f.length>BIM_DG.faces)return out;
    q=bimObjOffset(o);
    m.v.forEach(function(v){y0=Math.min(y0,v[1]+q[1]);y1=Math.max(y1,v[1]+q[1]);});
    if(!isFinite(y0+y1)||y1-y0<0.02)return out;
    e=Math.min(0.01,(y1-y0)/4);
    [[y0,y0+e],[y1,y1-e]].forEach(function(h){
      var at=m.v.filter(function(v){return Math.abs(v[1]+q[1]-h[0])<0.001;}).map(function(v){return [v[0]+q[0],v[2]+q[2]];});
      bimMnLoops(o,h[1]).forEach(function(R){
        var r=bimDgRing(R,at);
        r.c.forEach(function(p){out.push([p[0],h[0],p[1],'end','Corner']);});
        r.m.forEach(function(p){out.push([p[0],h[0],p[1],'mid','Midpoint']);});
      });
    });
    return out;
  }
  function bimDgSolid(o){return !!meshOf(o)&&!(o.bim&&o.bim.centerline)&&o.t!=='sketch'&&o.t!=='terrain'&&o.t!=='room';}
  function bimGizmoOwnPoints(ids){
    var out=[],i,j;
    for(i=0;i<ids.length;i++){
      var o=objById(ids[i]);
      if(!o)continue;
      /* a wall is taken by its line and a column by its middle, as before */
      if(bimDgSolid(o)&&!(o.bim&&o.bim.center)){
        var own=bimDgPoints(o);
        for(j=0;j<own.length&&out.length<A3D_GIZ.snapSrc;j++)out.push(own[j]);
        if(own.length)continue;
      }
      var q=bimObjOffset(o),y=null,pts=null;
      if(o.t==='sketch'&&o.pts){y=(o.y||0)+q[1];pts=o.pts;}
      else if(o.bim&&o.bim.centerline){y=(o.bim.baseY||0)+q[1];pts=o.bim.centerline;}
      else if(o.bim&&o.bim.profile){y=(o.bim.baseY||0)+q[1];pts=o.bim.profile;}
      else if(o.bim&&o.bim.center){y=(o.bim.baseY||0)+q[1];pts=[o.bim.center];}
      else if(o.t==='room'&&o.pts){y=(o.y||0)+q[1];pts=o.pts;}
      if(!pts)continue;
      for(j=0;j<pts.length&&out.length<A3D_GIZ.snapSrc;j++)
        out.push([pts[j][0]+q[0],y,pts[j][1]+q[2]]);
    }
    return out;
  }
  /* the middles of what is drawn at this height: a lot's sides, a wall's */
  function bimDgLineMids(o,y0){
    var q=bimObjOffset(o),sk=o.t==='sketch',P=sk?o.pts:o.bim&&o.bim.centerline,B=sk?o.bulges:o.bim&&o.bim.bulges,out=[],i,a,b,n;
    if(!P||P.length<2||Math.abs((sk?(o.y||0):(o.bim.baseY||0))+q[1]-y0)>=0.05)return out;
    n=(sk?o.closed!==false&&P.length>2:!!o.bim.closed)?P.length:P.length-1;
    for(i=0;i<n;i++){
      a=P[i];b=P[(i+1)%P.length];
      if(!(B&&B[i]))out.push([(a[0]+b[0])/2+q[0],y0,(a[1]+b[1])/2+q[2],'mid','Midpoint']);
    }
    return out;
  }
  /* __acad3dV379: a lot found by its address or typed in as bearings (V378 read only one drawn as a line): its corners and the middles of its
     sides, and its setback line's */
  function bimDgLot(o){
    var g=bimPropertyGeometry(o),y=(o.y||0)+bimObjOffset(o)[1],out=[];
    [g.ring,g.setback&&g.setback.ring].forEach(function(R){
      (R||[]).forEach(function(p,i){
        var q=R[(i+1)%R.length];
        out.push([p[0],y,p[1],'end','Corner'],[(p[0]+q[0])/2,y,(p[1]+q[1])/2,'mid','Midpoint']);
      });
    });
    return out;
  }
  /* two buildings in line meet at several points by the one move: the one said and marked is a corner before a middle, then the nearest to
     the eye, which the buildings do not hide, then the nearest to the pointer (xy on the screen; to gives [x, y, depth]). Pure. */
  function bimDgSay(best,all,xy,to){
    var S=all.filter(function(c){return Math.abs(c.v[0]-best.v[0])<1e-6&&Math.abs(c.v[1]-best.v[1])<1e-6&&Math.abs(c.v[2]-best.v[2])<1e-6;}),
        C=S.filter(function(c){return c.kind!=='mid';}),near=Infinity,least=Infinity,pick=null;
    if(C.length)S=C;
    if(!xy)return S.indexOf(best)>=0?best:S[0]||best;
    S=S.map(function(c){var q=to(c.at);near=Math.min(near,q[2]);return {c:c,w:q[2],d:(q[0]-xy[0])*(q[0]-xy[0])+(q[1]-xy[1])*(q[1]-xy[1])};});
    S.forEach(function(k){if(k.w<=near*1.005&&k.d<least){least=k.d;pick=k.c;}});   /* seen from above, a roof's corners are all as near */
    return pick||best;
  }
  /* dir: the one way it may go, for an arrow and a lift: straight up it takes heights (V380), any other way sides and gaps (V379) */
  function bimGizmoSnapSetup(ids,dir){
    var src=bimGizmoOwnPoints(ids),lu=null,ht=null;
    var O=A3D.objs.filter(function(o){return ids.indexOf(o.id)<0&&bimLayerShown(o)&&bimObjectVisibleOnLevel(o);});
    try{if(bimDgUp(dir))ht=bimHtLift(ids);else lu=bimLuSetup(ids,O);}catch(e){console.warn('[BIM] Nothing could be read to line up with',e);}   /* __acad3dV379 */
    if(!src.length)return lu||ht?{src:src,tgt:[],lu:lu,ht:ht}:null;
    var elevs=[],i,j,tg=[],mid=[0,0],map={};
    for(i=0;i<src.length;i++){
      mid[0]+=src[i][0]/src.length;mid[1]+=src[i][2]/src.length;
      for(j=0;j<elevs.length;j++)if(Math.abs(elevs[j]-src[i][1])<0.05)break;
      if(j===elevs.length)elevs.push(src[i][1]);
    }
    function far(x,z){return (x-mid[0])*(x-mid[0])+(z-mid[1])*(z-mid[1]);}
    /* grid lines, drawn ends and construction lines: the nearest, at most half, so a map's streets leave room for the buildings */
    O.forEach(function(o){var q;if(o.t==='sketch'&&o.context&&o.pts){q=bimObjOffset(o);o.pts.forEach(function(p){map[(p[0]+q[0])+','+(p[1]+q[2])]=true;});}});
    for(i=0;i<elevs.length;i++)bimSnapCandidates(elevs[i],ids).forEach(function(c){tg.push([c[0],elevs[i],c[1],c[2],'',!!map[c[0]+','+c[1]]]);});
    if(tg.length>A3D_GIZ.snapTgt/2)tg=tg.sort(function(a,b){return far(a[0],a[2])-far(b[0],b[2]);}).slice(0,A3D_GIZ.snapTgt/2);
    /* __acad3dV378: the buildings and the middles of what is drawn, read from the nearest out until there are enough: a site can have
       thousands around it, and a drag must start at once */
    O.map(function(o){
      var s=bimDgSolid(o),q=bimObjOffset(o),m=s?meshOf(o):null,p=m?m.v&&m.v[0]&&[m.v[0][0],m.v[0][2]]:((o.t==='sketch'?o.pts:o.bim&&o.bim.centerline)||[])[0]||(bimIsProperty(o)?o.start:null);
      return p?{o:o,s:s,d:far(p[0]+q[0],p[1]+q[2])}:null;
    }).filter(Boolean).sort(function(a,b){return a.d-b.d;}).some(function(k){
      var L=[];
      try{
        if(k.s)L=bimDgPoints(k.o);
        else if(bimIsProperty(k.o))L=bimDgLot(k.o);
        else elevs.forEach(function(y){L=L.concat(bimDgLineMids(k.o,y));});
      }catch(e){console.warn('[BIM] The corners of '+k.o.name+' could not be read for a snap',e);}
      L.forEach(function(p){p[5]=!!k.o.context;if(tg.length<A3D_GIZ.snapTgt)tg.push(p);});
      return tg.length>=A3D_GIZ.snapTgt;
    });
    tg=tg.filter(function(p){return A3D_OSNAP[p[3]||'end']!==false;});   /* OSNAP says which are looked for */
    return tg.length||lu||ht?{src:src,tgt:tg,lu:lu,ht:ht,body:ids.every(function(id){var o=objById(id);return !!o&&bimDgSolid(o)&&!(o.bim&&o.bim.center);})}:null;
  }
  /* __acad3dV379: a point of the map's (the sixth is true) pulls half as far: a street of row houses has one every few metres, and a building
     dragged about a lot there was caught on one more than half the time.
     The offset the handle would take if it landed a source point on a target point, tested against
     the offset the cursor is asking for. An arrow may only move along its axis, so the candidate
     offset is the component of (target - source) along it and the rest is residual; a square may
     move anywhere in its plane, so the residual is only what leaves the plane. A candidate counts
     when the point it lands on is within the snap threshold of the target ON SCREEN -- pixels,
     because that is what the user is aiming with -- and when the landing is near where the cursor
     already is, so a snap pulls rather than teleports. */
  function bimDgUp(d){return !!d&&Math.abs(d[1])>0.999999;}
  function bimGizmoSnapVec(v,dirs){
    var sn=drag.snaps,up=dirs.length===1&&bimDgUp(dirs[0]),ht;
    if(!A3D_SNAP.point||!sn||drag.free)return null;   /* __acad3dV379: free, Shift held */
    ht=up&&sn.ht?bimHtSnap(sn.ht,v[1],Math.sqrt(drag.len2)):null;   /* __acad3dV380: straight up, what it comes level with is before a corner beside it */
    if(ht)return ht;
    var V=camVecs(A3D.cam),W=cvW(),H=cvH(),i,j,k,seen={};
    var best=null,px=A3D_SNAP.pxThreshold*bimLuReachNow(sn,v),all=[],near=[];   /* __acad3dV402: less for a building that is small on the screen */
    var T=sn.tgt.map(function(t){return toScreen(t,V,W,H);});   /* __acad3dV378: each once, not once for each source */
    for(i=0;i<sn.src.length;i++){
      var s=sn.src[i],sn2=toScreen([s[0]+v[0],s[1]+v[1],s[2]+v[2]],V,W,H);
      for(j=0;j<sn.tgt.length;j++){
        var t=sn.tgt[j],st=T[j];
        /* the landing is within px of both, so they are within twice that of each other */
        if(!(Math.abs(st[0]-sn2[0])<=2*px&&Math.abs(st[1]-sn2[1])<=2*px))continue;
        var want=[t[0]-s[0],t[1]-s[1],t[2]-s[2]],cand=[0,0,0];
        for(k=0;k<dirs.length;k++){
          var d=dirs[k],a=want[0]*d[0]+want[1]*d[1]+want[2]*d[2];
          cand[0]+=d[0]*a;cand[1]+=d[1]*a;cand[2]+=d[2]*a;
        }
        /* __acad3dV378: where it already stands is not a catch, or two buildings that touch could not be parted by a little */
        if(Math.abs(cand[0])+Math.abs(cand[1])+Math.abs(cand[2])<1e-6)continue;
        var land=[s[0]+cand[0],s[1]+cand[1],s[2]+cand[2]],sl=toScreen(land,V,W,H);
        var res=Math.sqrt((sl[0]-st[0])*(sl[0]-st[0])+(sl[1]-st[1])*(sl[1]-st[1]));
        if(!isFinite(res)||res>px)continue;                 // the handle cannot reach this target
        var pull=Math.sqrt((sl[0]-sn2[0])*(sl[0]-sn2[0])+(sl[1]-sn2[1])*(sl[1]-sn2[1]));
        all.push({v:cand,at:land,tgt:t,kind:t[3]||'end',say:t[4]||''});
        if(pull>(t[5]?px*BIM_LU.weak:px))continue;          // the cursor is not near it yet
        near.push({c:all[all.length-1],d:pull+res});
      }
    }
    /* __acad3dV402: the nearest that does not put it inside another building, as for the sides (V379) */
    near.sort(function(a,b){return a.d-b.d;}).some(function(n){
      var K=n.c.v.map(function(x){return Math.round(x*1e4);}).join();
      if(sn.lu&&sn.body){if(seen[K]===undefined)seen[K]=bimLuInside(sn.lu,n.c.v);if(seen[K])return false;}
      best=n.c;return true;
    });
    if(!best)return up?null:bimLuSnap(v,dirs);   /* __acad3dV379: no corner near: a side, a middle or an equal gap */
    best=bimDgSay(best,all,drag.P0?toScreen([drag.P0[0]+v[0],drag.P0[1]+v[1],drag.P0[2]+v[2]],V,W,H):null,function(p){return toScreen(p,V,W,H);});
    return up?bimDgLevel(best,sn.ht):best;
  }
  /* __acad3dV380: lifted level with a corner that stands beside it on the screen, not onto it: said so, and the mark is on that corner */
  function bimDgLevel(c,K){
    var S=K&&A3D_OSNAP.hgt!==false?bimHtCaught(K,c.v[1]):null,t=c.tgt;
    if(S&&S.say)return {v:c.v,ht:S};
    return Math.abs(c.at[0]-t[0])+Math.abs(c.at[2]-t[2])<0.05?c:{v:c.v,at:[t[0],t[1],t[2]],kind:c.kind,say:'Level with the '+(c.kind==='mid'?'midpoint':'corner')};
  }
  /* what the read-out and the mark show */
  function bimDgCaught(d,sn){
    d.lines=sn&&sn.lines||null;d.ht=sn&&sn.ht||null;d.snapAt=sn&&sn.at||null;d.snapKind=sn&&sn.kind||null;
    d.snapSay=d.lines?d.lines.say:d.ht?d.ht.say:sn&&sn.say||'';
  }
window.__acad3dV378='cornersnap,midpointsnap';
export { BIM_DG, bimDgCaught, bimDgOwn, bimDgPoints, bimDgSolid, bimGizmoSnapSetup, bimGizmoSnapVec };
