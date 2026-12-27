import { A3D } from '../core/state.js';
import { objById } from '../core/app-util.js';
import { camVecs, meshOf } from '../core/mesh-primitives.js';
import { bimObjOffset } from '../drawing/plan-mode-sketch.js';
import { bimIsProperty, bimPropertyGeometry } from '../site/property.js';
import { bimPolyArea } from '../bim/rooms.js';
import { bimMnLoops } from '../site-tools/mass-numbers-run.js';
import { toScreen } from '../io/import-entry.js';
import { bimSdMeet, bimSdSides } from './side-labels.js';
import { BIM_DG, bimDgOwn, bimDgSolid } from './drag-snaps.js';
import {
  BIM_LU, bimLuAdd, bimLuGaps, bimLuMain, bimLuMid, bimLuMoved, bimLuOver, bimLuPick, bimLuShape, bimLuShow,
  bimLuSides, bimLuSpan
} from './line-up.js';
import { bimFmtLen } from './gizmo-handles.js';
import { A3D_OSNAP, bimOsnapPolyPrims } from '../drawing/object-snaps.js';
import { bimIsCline } from '../drawing/construction-lines.js';
import { drag } from '../sheets/presentation-panel.js';
import { bimCsInset } from '../ui/clean-screen.js';
import { cvH, cvW } from '../ui/canvas-size.js';

/* line-up-run.js -- V379 (docs/work-orders/v379/SPEC.md): the model read for line-up.js, and what it caught drawn. Read once at the start of a drag:
   where everything is; a building's sides only when it comes near. */
/* where o is in plan, and what kind of thing: {o,box,line,map,size}; null for what nothing lines up with */
function bimLuRec(o){
  var q=bimObjOffset(o),P=null,line=false,m,x,z;
  if(o.t==='opening'||o.asset)return null;
  if(o.t==='sketch'){if(o.context||!o.pts||o.pts.length<2)return null;P=o.pts;line=true;}   /* not the map's streets and water */
  else if(bimIsProperty(o)){P=bimPropertyGeometry(o).ring;q=[0,0,0];line=true;}
  else if(bimIsCline(o)){P=[o.p];line=true;}
  else if(o.bim&&o.bim.centerline)P=o.bim.centerline;
  else if(o.bim&&o.bim.center)P=[o.bim.center];
  else if(bimDgSolid(o)){m=meshOf(o);if(!m.v||!m.f||!m.v.length||m.f.length>BIM_DG.faces)return null;P=m.v.map(function(v){return [v[0],v[2]];});}
  if(!P||!P.length)return null;
  x=bimLuSpan(P,[1,0]);z=bimLuSpan(P,[0,1]);
  if(!isFinite(x[0]+x[1]+z[0]+z[1]))return null;
  return {o:o,line:line||!!o.envelope,map:!!o.context,box:[x[0]+q[0],z[0]+q[2],x[1]+q[0],z[1]+q[2]],size:Math.max(x[1]-x[0],z[1]-z[0])};
}
/* a line's shape: its straight pieces; closed, its middle too */
function bimLuLine(P,B,closed,on){
  var X={L:[],P:P,mid:null,way:null,round:false,arc:false,line:true};
  bimOsnapPolyPrims(P,B,closed,null).forEach(function(p){if(p.k==='L')bimLuAdd(X.L,p.a,p.b,0);else X.arc=true;});
  X.L=bimLuMain(X.L,P,40);
  X.L.forEach(function(l){l.on=on;});
  X.way=X.L.length?X.L[0].u:null;
  if(closed&&!X.arc&&X.way&&P.length>2)X.mid=bimLuMid(P,bimPolyArea(P),X.way);
  X.arc=false;   /* its curves are not lined up with */
  return X.L.length?X:null;
}
/* o's shape, where it stands */
function bimLuRead(o){
  var q=bimObjOffset(o),X=null,m,y0=Infinity,y1=-Infinity,e,R=[[],[]],g,c,u;
  function off(P){return P.map(function(p){return [p[0]+q[0],p[1]+q[2]];});}
  if(o.t==='sketch')return bimLuLine(off(o.pts),o.bulges||null,o.closed!==false&&o.pts.length>2,'');
  if(bimIsProperty(o)){
    g=bimPropertyGeometry(o);X=bimLuLine(g.ring,null,true,'lot');
    c=X&&g.setback&&g.setback.ring?bimLuLine(g.setback.ring,null,true,'setback'):null;
    if(c)X.L=X.L.concat(c.L);
    return X;
  }
  if(bimIsCline(o)){u=[o.dir[0]*1000,o.dir[1]*1000];c=off([o.p])[0];return bimLuLine([o.ray?c:[c[0]-u[0],c[1]-u[1]],[c[0]+u[0],c[1]+u[1]]],null,false,'cline');}
  m=meshOf(o);
  if(!m||!m.v)return null;
  m.v.forEach(function(v){y0=Math.min(y0,v[1]+q[1]);y1=Math.max(y1,v[1]+q[1]);});
  if(o.bim&&o.bim.centerline){X=bimLuLine(off(o.bim.centerline),o.bim.bulges||null,!!o.bim.closed,'');if(X){X.line=false;X.mid=null;}}
  else{
    e=Math.min(0.01,(y1-y0)/4);
    if(!(e>0.004))return null;
    [[y0,y0+e],[y1,y1-e]].forEach(function(h,i){
      var at=m.v.filter(function(v){return Math.abs(v[1]+q[1]-h[0])<0.001;}).map(function(v){return [v[0]+q[0],v[2]+q[2]];});
      bimMnLoops(o,h[1]).forEach(function(r){
        var C=bimSdSides(r).map(function(s){return bimDgOwn(s.a,at)||(i?null:s.a);});
        if(C.length>2&&C.every(Boolean))R[i].push(C);   /* a sloped roof has no outline at its top: its base's is used */
      });
    });
    X=R[0].length||R[1].length?bimLuShape(R[0].length?R[0]:R[1],R[0].length?R[1]:[]):null;
    if(o.bim&&o.bim.center){   /* a column, by its middle, along its own sides and as wide as it is */
      c=off([o.bim.center])[0];u=X&&X.way||[1,0];
      X={L:[u,[-u[1],u[0]]].map(function(w){
        var T=X?bimLuSpan(X.P,w):[0,0],h=(T[1]-T[0])/2;
        return {a:[c[0]-w[0]*h,c[1]-w[1]*h],b:[c[0]+w[0]*h,c[1]+w[1]*h],u:w,o:null,len:2*h};
      }),P:[c],mid:null,way:u,round:false,arc:false,line:false};
    }
    if(X&&o.envelope){X.line=true;X.mid=null;X.L.forEach(function(l){l.on='zone';});}
  }
  if(X){X.y0=y0;X.y1=y1;}
  return X;
}
/* at the start of a drag: ids what moves, O everything else that is shown */
function bimLuSetup(ids,O){
  var S=ids.map(function(id){var o=objById(id),r=o&&bimLuRec(o),X=r&&bimLuRead(o);return X?{r:r,X:X}:null;}).filter(Boolean),K,M,b;
  if(!S.length)return null;
  M=S[0].X;b=S[0].r.box.slice();
  if(S.length>1){
    M={L:[],P:[],R:[],mid:null,way:null,round:false,arc:false,line:S.every(function(s){return s.X.line;}),y0:Infinity,y1:-Infinity};
    S.forEach(function(s){
      M.L=M.L.concat(s.X.L);M.P=M.P.concat(s.X.P);M.R=M.R.concat(s.X.R||[]);M.arc=M.arc||s.X.arc;M.y0=Math.min(M.y0,s.X.y0);M.y1=Math.max(M.y1,s.X.y1);
      b=[Math.min(b[0],s.r.box[0]),Math.min(b[1],s.r.box[1]),Math.max(b[2],s.r.box[2]),Math.max(b[3],s.r.box[3])];
    });
    M.L=M.L.sort(function(p,q){return q.len-p.len;}).slice(0,24);
    if(!M.L.length)return null;
  }
  M.id='';M.box=b;
  K={me:M,size:Math.max(b[2]-b[0],b[3]-b[1]),y:isFinite(M.y0)?M.y0:0,rec:[]};
  O.forEach(function(o){var r=bimLuRec(o);if(r&&(r.line||r.size>=BIM_LU.small*K.size))K.rec.push(r);});
  (A3D.grids||[]).forEach(function(g){
    K.rec.push({o:g,line:true,map:false,size:0,box:[Math.min(g.p1[0],g.p2[0]),Math.min(g.p1[1],g.p2[1]),Math.max(g.p1[0],g.p2[0]),Math.max(g.p1[1],g.p2[1])],X:bimLuLine([g.p1,g.p2],null,false,'grid')});
  });
  return K.rec.length?K:null;
}
/* the shapes nearest to a box, the nearest first: BIM_LU.own of the project's, twice BIM_LU.map of the map's. ok(r) false leaves one out */
function bimLuNear(K,b,ok){
  var A=[],B=[];
  K.rec.forEach(function(r){
    var x=Math.max(0,r.box[0]-b[2],b[0]-r.box[2]),z=Math.max(0,r.box[1]-b[3],b[1]-r.box[3]),L=r.map?B:A,n=r.map?2*BIM_LU.map:BIM_LU.own,d=x*x+z*z,i;
    if(L.length>=n&&d>=L[n-1].d)return;
    if(ok&&!ok(r))return;
    for(i=L.length;i>0&&L[i-1].d>d;i--);
    L.splice(i,0,{r:r,d:d});
    if(L.length>n)L.pop();
  });
  return A.concat(B).map(function(k){
    var r=k.r;
    if(r.X===undefined){
      r.X=null;
      try{r.X=bimLuRead(r.o);}catch(e){console.warn('[BIM] The sides of '+r.o.name+' could not be read to line up with',e);}
    }
    if(r.X){r.X.id=r.o.id;r.X.box=r.box;r.X.map=r.map;}
    return r.X;
  }).filter(Boolean);
}
/* __acad3dV402: how far a catch reaches, as a share of its usual pixels: all of it for a building BIM_LU.full px wide on the screen or more, less for a
   smaller one, never under BIM_LU.low. Seen from far off, 12 px was a quarter of a building, and among others it was never free. Pure. */
function bimLuReach(px){return px>0?Math.max(BIM_LU.low,Math.min(1,px/BIM_LU.full)):1;}
/* the same for this drag, moved by v; only a building's: a column is small and still finds its grid */
function bimLuReachNow(sn,v){
  var K=sn&&sn.lu,b,V,W,H,y,c,a,p,q,x,z;
  if(!K||!sn.body)return 1;
  b=K.me.box;V=camVecs(A3D.cam);W=cvW();H=cvH();y=K.y+v[1];x=(b[0]+b[2])/2+v[0];z=(b[1]+b[3])/2+v[2];
  a=toScreen([x,y,z],V,W,H);p=toScreen([x+K.size/2,y,z],V,W,H);q=toScreen([x,y,z+K.size/2],V,W,H);
  c=2*Math.max(Math.sqrt((p[0]-a[0])*(p[0]-a[0])+(p[1]-a[1])*(p[1]-a[1])),Math.sqrt((q[0]-a[0])*(q[0]-a[0])+(q[1]-a[1])*(q[1]-a[1])));
  return isFinite(c)?bimLuReach(c):1;
}
/* __acad3dV402: whether what moves, moved by v, stands in another of the project's buildings; one it stood in at the start does not count, nor the map's */
function bimLuInside(K,v){
  var Y=bimLuMoved(K.me,[v[0],v[2]]);
  Y.box=[K.me.box[0]+v[0],K.me.box[1]+v[2],K.me.box[2]+v[0],K.me.box[3]+v[2]];Y.y0+=v[1];Y.y1+=v[1];
  return bimLuNear(K,Y.box).some(function(t){
    if(t.map||(t.was===undefined?(t.was=bimLuOver(K.me,t)):t.was))return false;
    return bimLuOver(Y,t);
  });
}
/* the drag's move v [x,y,z] along dirs, brought into line: {v, lines}, or null */
function bimLuSnap(v,dirs){
  var K=drag.snaps&&drag.snaps.lu,side=A3D_OSNAP.line!==false,gap=A3D_OSNAP.gap!==false,H=[],p=[v[0],v[2]],V,W,Hh,at,M,T,w,s,n=0,e,k=bimLuReachNow(drag.snaps,v);
  if(!K||drag.fine||(!side&&!gap)||!dirs.every(function(d){if(Math.abs(d[1])<1e-6){H.push([d[0],d[2]]);return true;}return Math.abs(d[1])>0.999999;})||!H.length)return null;
  V=camVecs(A3D.cam);W=cvW();Hh=cvH();
  at=drag.P0||[(K.me.box[0]+K.me.box[2])/2,K.y,(K.me.box[1]+K.me.box[3])/2];
  function scr(x,z){return toScreen([at[0]+v[0]+x,at[1]+v[1],at[2]+v[2]+z],V,W,Hh);}
  function px(d){var a=scr(0,0),b=scr(d[0],d[1]);return Math.sqrt((a[0]-b[0])*(a[0]-b[0])+(a[1]-b[1])*(a[1]-b[1]));}
  function far(d){return px([-d[0],-d[1]]);}
  function moved(d){
    var Y=bimLuMoved(K.me,d);
    Y.box=[K.me.box[0]+d[0],K.me.box[1]+d[1],K.me.box[2]+d[0],K.me.box[3]+d[1]];Y.y0+=v[1];Y.y1+=v[1];
    return Y;
  }
  function near(Y){return bimLuNear(K,Y.box);}
  function free(d,C){   /* never into another building; one it stood in at the start does not count, nor does the map's, but for its own lines */
    var Y=moved([p[0]+d[0],p[1]+d[1]]);
    return !T.some(function(t){
      if(t.map?!C.some(function(c){return c.y===t;}):t.was===undefined?(t.was=bimLuOver(K.me,t)):t.was)return false;
      return bimLuOver(Y,t);
    });
  }
  function pulls(Y){return (side?bimLuSides(Y,T):[]).concat(gap?bimLuGaps(Y,T,near):[]);}
  M=moved(p);
  T=bimLuNear(K,M.box,function(r){   /* what is seen: its point nearest to the one that moves */
    var x=(M.box[0]+M.box[2])/2,z=(M.box[1]+M.box[3])/2,q=toScreen([Math.max(r.box[0],Math.min(r.box[2],x)),K.y+v[1],Math.max(r.box[1],Math.min(r.box[3],z))],V,W,Hh);
    return q[2]>0.5&&q[0]>=0&&q[0]<=W-bimCsInset()&&q[1]>=0&&q[1]<=Hh;
  });
  e=BIM_LU.px/Math.min(px([1,0]),px([0,1]));
  T=T.filter(function(t){return !t.map||(n<BIM_LU.map&&!bimLuOver(M,t,e)&&++n);});   /* not the old building it is to replace */
  w=bimLuPick(pulls(M),p,H.length>1?null:H[0],function(d){return (d===p?far(d):px(d))/k;},free);
  if(!w)return null;
  p=[p[0]+w.d[0],p[1]+w.d[1]];
  M=moved(p);s=bimLuShow(pulls(M),w.C);s.y=K.y+v[1];s.c=[(M.box[0]+M.box[2])/2,(M.box[1]+M.box[3])/2];
  return {v:[p[0],v[1],p[1]],lines:s};
}
/* ---- drawn ---- */
/* a level line's two ends on the screen, cut where it passes behind the eye; null when none of it is in front */
function bimLuSeg(a,b,y,V,W,H){
  function deep(p){return A3D.flat?1:-((p[0]-V.eye[0])*V.d[0]+(y-V.eye[1])*V.d[1]+(p[1]-V.eye[2])*V.d[2]);}
  function cut(p,q,k){return [p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];}
  var e=0.6,p=deep(a),q=deep(b);
  if(p<e&&q<e)return null;
  if(p<e)a=cut(a,b,(e-p)/(q-p));else if(q<e)b=cut(b,a,(e-q)/(p-q));
  return [toScreen([a[0],y,a[1]],V,W,H),toScreen([b[0],y,b[1]],V,W,H)];
}
/* the path just made, in the colour of what holds */
function bimLuInk(ctx,dash,wide,faint){
  if(!faint){ctx.setLineDash([]);ctx.strokeStyle='rgba(13,17,23,0.5)';ctx.lineWidth=wide+2.4;ctx.stroke();}
  ctx.globalAlpha=faint?0.4:1;ctx.setLineDash(dash);ctx.strokeStyle='#4ea1ff';ctx.lineWidth=wide;ctx.stroke();ctx.globalAlpha=1;
}
/* D the lines and the gaps; box: where the read-out will be, which a length keeps clear of */
function bimLuDraw(ctx,V,W,H,box,D){
  var used=box?[box]:[],low=!A3D.flat&&V.d[1]<0.9,B;
  if(!D)return;
  function line(s,dash,wide,faint){ctx.beginPath();ctx.moveTo(s[0][0],s[0][1]);ctx.lineTo(s[1][0],s[1][1]);bimLuInk(ctx,dash,wide,faint);}
  /* seen from low down, a line on the far side of the building that moves is behind it: faint */
  function behind(g){
    var n=[-g.u[1],g.u[0]],e=(V.eye[0]-g.a[0])*n[0]+(V.eye[2]-g.a[1])*n[1],c=(D.c[0]-g.a[0])*n[0]+(D.c[1]-g.a[1])*n[1];
    return low&&g.k==='side'&&Math.abs(c)>0.05&&e*c>0;
  }
  ctx.save();ctx.lineCap='butt';
  D.G.forEach(function(g){
    var s=bimLuSeg(g.a,g.b,D.y,V,W,H),x,y,L,on=g.k!=='side'&&g.k!=='mid';
    if(!s)return;
    x=s[1][0]-s[0][0];y=s[1][1]-s[0][1];L=Math.sqrt(x*x+y*y)||1;x*=14/L;y*=14/L;
    line(on?s:[[s[0][0]-x,s[0][1]-y],[s[1][0]+x,s[1][1]+y]],on?[]:g.k==='mid'?[10,4,2,4]:[7,5],on?3:1.8,behind(g));
  });
  B=D.B.map(function(b){   /* from low down, at the near end of the sides that face, where it can be seen */
    var k=low?((V.eye[0]-b.a[0])*b.u[0]+(V.eye[2]-b.a[1])*b.u[1]>0?b.w:-b.w):0,s=bimLuSeg([b.a[0]+b.u[0]*k,b.a[1]+b.u[1]*k],[b.b[0]+b.u[0]*k,b.b[1]+b.u[1]*k],D.y,V,W,H),x,y,L;
    if(!s)return null;
    x=s[1][0]-s[0][0];y=s[1][1]-s[0][1];L=Math.sqrt(x*x+y*y);
    if(!(L>4))return null;
    x/=L;y/=L;
    line(s,[],2.4);
    s.forEach(function(p){line([[p[0]-y*6,p[1]+x*6],[p[0]+y*6,p[1]-x*6]],[],2.4);});
    return {d:b.d,m:[(s[0][0]+s[1][0])/2,(s[0][1]+s[1][1])/2],n:x>0||(x===0&&y<0)?[-y,x]:[y,-x]};   /* n: down the screen */
  }).filter(Boolean);
  ctx.setLineDash([]);ctx.font='600 12px "Segoe UI",Inter,system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  B.forEach(function(b){
    var t=bimFmtLen(b.d),w=ctx.measureText(t).width+12;
    [1,-1].some(function(k){
      var f=k*(Math.abs(b.n[0])*w/2+Math.abs(b.n[1])*9+9),r=[b.m[0]+b.n[0]*f-w/2,b.m[1]+b.n[1]*f-9,w,18];
      if(!isFinite(r[0]+r[1])||used.some(function(q){return bimSdMeet(r,q);}))return false;
      used.push(r);
      ctx.fillStyle='rgba(31,122,224,0.96)';ctx.strokeStyle='rgba(13,17,23,0.45)';ctx.lineWidth=1;
      ctx.beginPath();if(ctx.roundRect)ctx.roundRect(r[0],r[1],r[2],r[3],4);else ctx.rect(r[0],r[1],r[2],r[3]);ctx.fill();ctx.stroke();
      ctx.fillStyle='#ffffff';ctx.fillText(t,r[0]+w/2,r[1]+9.5);
      return true;
    });
  });
  ctx.restore();
}
window.__acad3dV379='lineup,equalgaps,lotsnap,shiftfree';
export {
  bimLuDraw, bimLuInk, bimLuInside, bimLuNear, bimLuReachNow, bimLuRead, bimLuRec, bimLuSeg, bimLuSetup,
  bimLuSnap
};
