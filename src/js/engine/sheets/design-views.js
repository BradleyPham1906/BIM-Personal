import { A3D } from '../core/state.js';
import { objById } from '../core/app-util.js';
import { camVecs, meshOf } from '../core/mesh-primitives.js';
import { bimObjOffset, objBBox } from '../drawing/plan-mode-sketch.js';
import { bimSunCalc, bimSunNow, bimSunSettings, bimSunTzAt } from '../site/sun-position.js';
import { bimTrueNorthDeg } from '../survey/survey-arithmetic.js';
import { BIM_SETBACK_TYPES, bimPropertyGeometry } from '../site/property.js';
import { A3D_PLOT, bimLayerShown } from '../layers/layer-rules.js';
import { bimZn, bimZnDesign, bimZnHas, bimZnProperty } from '../site-analysis/zoning-envelope.js';
import { bimPkWide } from '../site-tools/parking-lot-run.js';
import { bimBldLevels } from '../bim/bim-model.js';
import { bimBldUseOf } from '../bim/building-areas.js';
import { toScreen } from '../io/import-entry.js';
import { bimLensValue } from '../map/colour-lens.js';
import { bimModelRev } from '../core/objects-save.js';
import { bimLevelAreas } from '../views/schedules.js';
import {
  bimMassFtf, bimUsageById, bimUsageMeasure, bimUsageSummary, bimUsageTarget
} from '../bim/usages-live-areas.js';
import { bimSunVector } from '../site/shadows.js';
import { bimRenderSourceToCanvas } from './sheets.js';
import { bimDfViews } from './design-figures.js';
import { bimRptGet } from './report-build.js';

/* design-views.js -- V367 C-11 (docs/work-orders/v367/SPEC.md): the design's facts and its pictures, for the boards.
   A picture is the model drawn by paint() into a canvas of its own, as a sheet's viewport is, with what only these pictures
   have in A3D.pic: which objects show, their colours, the ground behind them, and a sun for the shadows. A sheet has no
   A3D.pic, so it draws as it always did. Each picture is kept until the model or the picture's own settings change. */
var A3D_DVP={img:{},busy:false,drawn:0,left:null,waits:false};
var BIM_DV_PLAIN='#f6f3ec',BIM_DV_NEAR='#c3c9cf',BIM_DV_NONE='#cfd3d8',BIM_DV_GROUND='#eceae3',BIM_DV_SKY='#f3f7fa';
/* ---- the design ---- */
/* the project's own building elements and masses: not a neighbour, the zoning envelope or a tree */
function bimDvMine(o){
  var k;
  if(!o||o.context||o.envelope||o.asset||(o.made&&A3D.bimModel)||!bimLayerShown(o))return false;
  k=bimUsageTarget(o);
  return !!((k==='mass'||k==='floor'||(o.t==='solid'&&o.bim&&(o.bim.building||BIM_SETBACK_TYPES[o.bim.type])))&&meshOf(o));
}
function bimDvGround(box){
  var P=bimZnProperty();
  if(P)return (P.y||0)+bimObjOffset(P)[1];
  return box&&box.y0>0?box.y0:0;
}
/* the design's block {x0, x1, y0, y1, z0, z1}, null when nothing is drawn */
function bimDvBox(){
  var b=null;
  A3D.objs.forEach(function(o){
    var q,m;
    if(!bimDvMine(o))return;
    m=meshOf(o);q=bimObjOffset(o);
    m.v.forEach(function(p){
      var x=p[0]+q[0],y=p[1]+q[1],z=p[2]+q[2];
      if(!b)b={x0:x,x1:x,y0:y,y1:y,z0:z,z1:z};
      b.x0=Math.min(b.x0,x);b.x1=Math.max(b.x1,x);b.y0=Math.min(b.y0,y);b.y1=Math.max(b.y1,y);b.z0=Math.min(b.z0,z);b.z1=Math.max(b.z1,z);
    });
  });
  return b;
}
/* __acad3dV370 (C-10): the building's masses are used again and it was kept: they count, it does not (mass-remake.js, bimMbBack) */
function bimDvHeld(){
  var b=A3D.bimModel;
  return !!(b&&!b.use&&b.made&&Array.isArray(b.made.ids)&&b.made.ids.some(function(id){var o=objById(id);return !!o&&!o.made;}));
}
/* what the masses and the building's levels with no usage add up to: floor area all the same, counted whole */
function bimDvRest(){
  var t=0,b=A3D.bimModel;
  A3D.objs.forEach(function(o){if(bimUsageTarget(o)==='mass'&&bimDvMine(o)&&!(o.usage&&bimUsageById(o.usage)))t+=bimUsageMeasure(o).GBA;});
  if(!bimDvHeld())(bimBldLevels()||[]).forEach(function(l){if(l.gross>0&&!bimUsageById(bimBldUseOf(b&&b.use,l.guid)))t+=l.gross;});
  return t;
}
/* the floors as storeys, lowest first: [{name, elev, h, gross, col, usage}]. Floors side by side at other heights (two towers)
   count with the storey they share the most height with, so the areas still add up */
function bimDvLevels(){
  var F=[],L=[],end=-Infinity,rest=[],b=A3D.bimModel;
  if(!bimDvHeld())(bimBldLevels()||[]).forEach(function(l){
    var u=bimUsageById(bimBldUseOf(b&&b.use,l.guid));
    if(l.gross>0)F.push({name:l.name||'',elev:l.elev,h:l.h>0?l.h:3,gross:l.gross,col:u?u.color:'',usage:u?u.name:''});
  });
  A3D.objs.forEach(function(o){
    var bb,u,h,ftf,r;
    if(bimUsageTarget(o)!=='mass'||!bimDvMine(o))return;
    bb=objBBox(o);u=o.usage?bimUsageById(o.usage):null;if(!bb)return;
    h=bb.mx[1]-bb.mn[1];ftf=bimMassFtf(o,u);r=bimUsageMeasure(o);
    r.floors.forEach(function(f,k){F.push({name:'',elev:bb.mn[1]+k*ftf,h:Math.min(ftf,h-k*ftf),gross:f.gba,col:u?u.color:'',usage:u?u.name:''});});
  });
  if(!F.length)A3D.levels.forEach(function(l,i){
    var a=bimLevelAreas(l.id),n=A3D.levels[i+1];
    if(a.gross>0)F.push({name:l.name,elev:l.elev||0,h:n&&n.elev>l.elev?n.elev-l.elev:3,gross:a.gross,col:'',usage:''});
  });
  F.sort(function(a,c){return (a.elev+a.h)-(c.elev+c.h)||a.elev-c.elev;});
  F.forEach(function(f){
    if(f.elev>=end-0.05){end=f.elev+f.h;L.push({name:f.name,elev:f.elev,h:f.h,gross:f.gross,col:f.col,usage:f.usage,most:f.gross});}
    else rest.push(f);
  });
  rest.forEach(function(f){
    var best=L[0],d=-Infinity;
    L.forEach(function(l){var o=Math.min(l.elev+l.h,f.elev+f.h)-Math.max(l.elev,f.elev);if(o>d+1e-6){d=o;best=l;}});
    best.gross+=f.gross;
    if(f.gross>best.most){best.most=f.gross;best.col=f.col;best.usage=f.usage;}
    if(!best.name)best.name=f.name;
  });
  return L.map(function(l,i){return {name:l.name||'Floor '+(i+1),elev:l.elev,h:l.h,gross:l.gross,col:l.col,usage:l.usage};});
}
/* what the boards say of the design; a number that is not known is null */
function bimDvFacts(){
  var s=bimUsageSummary(null),box=bimDvBox(),g=bimDvGround(box),L=bimDvLevels(),P=bimZnProperty(),z=bimZnHas()?bimZn():{},G=P?bimPropertyGeometry(P):null,D,rest=s.total.GFA>0?bimDvRest():0,
    F={site:G&&isFinite(G.area)&&Math.abs(G.area)>0?Math.abs(G.area):null,gba:null,gfa:null,nsa:null,units:null,storeys:null,height:null,cover:null,ground:g,use:s.rows.length>0,rest:rest};
  L.forEach(function(l){F.gba=(F.gba||0)+l.gross;});
  if(s.total.GBA>0)F.gba=s.total.GBA+rest;
  F.gfa=s.total.GFA>0?s.total.GFA+rest:F.gba;
  if(s.total.NSA>0)F.nsa=s.total.NSA;
  s.rows.forEach(function(r){if(typeof r.values.units==='number')F.units=(F.units||0)+r.values.units;});
  F.storeys=L.filter(function(l){return l.elev>=g-0.5;}).length||null;
  D=bimZnDesign(g,null);
  F.height=D.height>0?D.height:box&&box.y1>g?Math.round((box.y1-g)*100)/100:null;
  F.cover=D.coverArea>0?D.coverArea:null;
  F.farMax=z.far>0?z.far:null;F.heightMax=z.maxH>0?z.maxH:null;F.unitsMax=z.homes>0?z.homes:null;F.coverMax=z.cover>0?z.cover:null;
  F.gfaMax=F.farMax&&F.site?F.farMax*F.site:null;
  return F;
}
/* ---- cameras ---- */
function bimDvAim(eye,at){
  var x=eye[0]-at[0],y=eye[1]-at[1],z=eye[2]-at[2],d=Math.sqrt(x*x+y*y+z*z);
  return {yaw:Math.atan2(x,z),pitch:Math.asin(y/d),dist:d,tx:at[0],ty:at[1],tz:at[2]};
}
/* a parallel view that holds a block in W by H, or at k, its pixels a metre, when given: the camera, and k */
function bimDvFit(yaw,pitch,b,W,H,k){
  var c=[(b.x0+b.x1)/2,(b.y0+b.y1)/2,(b.z0+b.z1)/2],V=camVecs({yaw:yaw,pitch:pitch,dist:1,tx:0,ty:0,tz:0}),w=0,h=0,i,p;
  for(i=0;i<8;i++){
    p=[(i&1?b.x1:b.x0)-c[0],(i&2?b.y1:b.y0)-c[1],(i&4?b.z1:b.z0)-c[2]];
    w=Math.max(w,Math.abs(p[0]*V.r[0]+p[1]*V.r[1]+p[2]*V.r[2]));h=Math.max(h,Math.abs(p[0]*V.u[0]+p[1]*V.u[1]+p[2]*V.u[2]));
  }
  k=k||Math.min(W*0.46/Math.max(w,0.5),H*0.46/Math.max(h,0.5));
  return {k:k,cam:{yaw:yaw,pitch:pitch,dist:1.2*H/k,tx:c[0],ty:c[1],tz:c[2]}};
}
/* ---- drawing ---- */
/* view: {id, cam, flat, section, back(ctx, V, W, H), show(o), col(o), sun, sig}. -> a data URL, or '' when it could not be drawn */
function bimDvPicture(view,w,h){
  var key=[bimModelRev(),w,h,view.sig||'',view.flat?1:0,bimTrueNorthDeg()].concat([view.cam.yaw,view.cam.pitch,view.cam.dist,view.cam.tx,view.cam.ty,view.cam.tz].map(function(v){return Math.round(v*1e4);})).join('|'),
    K=A3D_DVP.img[view.id],cv,u,keep;
  if(K&&K.key===key)return K.url;
  if(A3D_DVP.busy)return '';
  if(typeof A3D_DVP.left==='number'){if(A3D_DVP.left<1){A3D_DVP.waits=true;return '';}A3D_DVP.left--;}   /* drawn ahead one at a time (design-present.js) */
  A3D_DVP.busy=true;
  keep={pm:A3D.presentMode,on:A3D_PLOT.on,sh:A3D.lastShadows,polys:A3D.lastPolys};
  A3D.presentMode=false;A3D_PLOT.on=false;   /* one picture, on the screen and on paper */
  try{
    cv=bimRenderSourceToCanvas({label:'',cam:view.cam,fixed:true,persp:!view.flat,levelId:null,levelFilter:false,section:view.section||null,
      pic:{lot:!!view.lot,show:view.show||null,col:view.col||null,back:view.back||null,sun:view.sun||null}},w,h,96/25.4,'ratio',100,null,2);
    u=cv.toDataURL('image/png');A3D_DVP.drawn++;
  }catch(eP){console.warn('[BIM] A picture of the design could not be drawn: '+view.id,eP);u='';}
  finally{A3D.presentMode=keep.pm;A3D_PLOT.on=keep.on;A3D.lastShadows=keep.sh;A3D.lastPolys=keep.polys;A3D_DVP.busy=false;}
  if(u)A3D_DVP.img[view.id]={key:key,url:u};
  return u;
}
function bimDvShow(o){return !o.envelope;}
function bimDvPlain(o){return o.parking?o.col:o.context||!bimDvMine(o)?BIM_DV_NEAR:BIM_DV_PLAIN;}
function bimDvUsageCol(o){
  var u;
  if(!bimDvMine(o))return o.parking?o.col:BIM_DV_NEAR;   /* __acad3dV396 */
  u=bimLensValue(o,{by:'usage'});
  return u&&u.col?u.col:BIM_DV_NONE;
}
/* the ground at height y, seen level: a parallel view's from its line down, a perspective's from the horizon down */
function bimDvBack(y){
  return function(ctx,V,W,H){
    var l=y===null?H*0.5-V.d[1]*H*1.2/Math.sqrt(Math.max(1e-6,1-V.d[1]*V.d[1])):toScreen([A3D.cam.tx,y,A3D.cam.tz],V,W,H)[1];
    if(y===null){ctx.fillStyle=BIM_DV_SKY;ctx.fillRect(0,0,W,H);}
    l=Math.max(0,Math.min(H,l));
    ctx.fillStyle=BIM_DV_GROUND;ctx.fillRect(0,l,W,H-l);
  };
}
/* ---- the shadow study's day and times ---- */
function bimDvTime(t){var m=/^([01]?\d|2[0-3]):([0-5]\d)$/.exec(t);return m?('0'+m[1]).slice(-2)+':'+m[2]:'';}
function bimDvStudyValid(s){
  var T;
  if(!s||typeof s!=='object')return null;
  T=(Array.isArray(s.times)?s.times:[]).map(function(t){return typeof t==='string'?bimDvTime(t):'';}).filter(Boolean).slice(0,3);
  if(T.length!==3)return null;
  return {date:typeof s.date==='string'&&/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s.date)?s.date:'',times:T};
}
function bimDvStudy(){
  var R=bimRptGet(),s=bimDvStudyValid(R&&R.study);
  return {date:s&&s.date||bimSunSettings().date,times:s?s.times:['09:00','12:00','15:00']};
}
function bimDvSun(date,time){
  var st=bimSunSettings();
  if(bimSunNow(true).missing)return null;
  return bimSunCalc(st.lat,st.lon,bimSunTzAt(st,date,time),date,time);
}
/* ---- the pictures of each figure: [{id, cap, url, w, h, k: pixels a metre, or 0, sub, north}] ---- */
function bimDvAxo(w,h,box,id){   /* box, id: another frame and its name (design-options.js) */
  var b=box||bimPkWide(bimDvBox()),v=bimDfViews(b)[0],a,f;   /* __acad3dV396: its parking in the picture */
  if(!v)return [];
  a=bimDvAim(v.eye,v.at);f=bimDvFit(a.yaw,a.pitch,b,w,h);
  return [{id:'axo',cap:'From the south-east',w:w,h:h,k:0,url:bimDvPicture({id:(id||'axo')+'|'+w,cam:f.cam,flat:true,lot:true,show:bimDvShow,col:bimDvUsageCol,sig:'use'},w,h)}];
}
var BIM_DV_SIDES=[['South',0],['East',Math.PI/2],['North',Math.PI],['West',-Math.PI/2]];
function bimDvElev(w,h){
  var b=bimDvBox(),g,k=Infinity;
  if(!bimDfViews(b).length)return [];
  g=bimDvGround(b);b.y0=Math.min(b.y0,g)-0.04*(b.y1-b.y0);
  BIM_DV_SIDES.forEach(function(s){k=Math.min(k,bimDvFit(s[1],0,b,w,h).k);});
  return BIM_DV_SIDES.map(function(s){
    var f=bimDvFit(s[1],0,b,w,h,k);
    return {id:'elev-'+s[0],cap:s[0]+' elevation',w:w,h:h,k:k,url:bimDvPicture({id:'elev-'+s[0]+'|'+w,cam:f.cam,flat:true,show:bimDvMine,col:bimDvPlain,back:bimDvBack(g),sig:'el'},w,h)};
  });
}
/* the street view's camera, stepped back until the whole design is in the picture */
function bimDvStand(v,b,w,h){
  var n,i,c,V,p,q,ok,e=v.eye.slice();
  for(n=0;n<24;n++){
    c=bimDvAim(e,v.at);V=camVecs(c);ok=true;
    for(i=0;i<8&&ok;i++){
      p=[(i&1?b.x1:b.x0)-e[0],(i&2?b.y1:b.y0)-e[1],(i&4?b.z1:b.z0)-e[2]];
      q=[V.r,V.u,V.d].map(function(a){return p[0]*a[0]+p[1]*a[1]+p[2]*a[2];});
      ok=q[2]<-0.5&&Math.abs(q[0]/q[2])*h*1.2<w*0.48&&Math.abs(q[1]/q[2])*1.2<0.47;
    }
    if(ok)break;
    e[0]=v.at[0]+(e[0]-v.at[0])*1.08;e[2]=v.at[2]+(e[2]-v.at[2])*1.08;
  }
  return c;
}
/* a saved view in place of one of ours, when it is still there */
function bimDvSaved(id){return A3D.views.filter(function(v){return v.id===id;})[0]||null;}
function bimDvStreet(w,h,o){
  var b=bimDvBox(),V=bimDfViews(b),g;
  if(!V.length)return [];
  g=bimDvGround(b);b.y0=Math.max(b.y0,g);V=bimDfViews(b);
  return V.slice(1).map(function(v,i){
    var S=o&&bimDvSaved(i?o.vb:o.va);
    if(S)return {id:v.k,cap:S.name,w:w,h:h,k:0,sub:S.flat?'Saved view':'Saved view, not to scale',
      url:bimDvPicture({id:v.k+'|'+w,cam:S.cam,flat:!!S.flat,section:S.section,show:bimDvShow,col:bimDvUsageCol,back:S.flat?null:bimDvBack(null),sig:'sv'+S.id+JSON.stringify(S.section||'')},w,h)};
    return {id:v.k,cap:'From the '+(i?'south-west':'south-east'),w:w,h:h,k:0,sub:'Eye 1.6 m above the ground, not to scale',
      url:bimDvPicture({id:v.k+'|'+w,cam:bimDvStand(v,b,w,h),flat:false,show:bimDvShow,col:bimDvPlain,back:bimDvBack(null),sig:'st'},w,h)};
  });
}
/* the shadows at three times, to one scale: the frame holds the design, its lot and every shadow up to three times its height */
function bimDvShadow(w){
  var S=bimDvStudy(),b=bimDvBox(),g,P,tall,f,T,h;
  if(!bimDfViews(b).length||bimSunNow(true).missing)return [];
  g=bimDvGround(b);tall=b.y1-g;P=bimZnProperty();
  T=S.times.map(function(t){return {t:t,sun:bimDvSun(S.date,t)};});
  T.forEach(function(q){
    var s,l;
    if(!q.sun||!(q.sun.elevation>0))return;
    s=bimSunVector(q.sun);l=Math.min(tall/s[1],3*tall/Math.sqrt(s[0]*s[0]+s[2]*s[2]));
    q.dx=-s[0]*l;q.dz=-s[2]*l;
  });
  f={x0:b.x0,x1:b.x1,y0:0,y1:0,z0:b.z0,z1:b.z1};
  T.forEach(function(q){if(q.dx===undefined)return;f.x0=Math.min(f.x0,b.x0+q.dx);f.x1=Math.max(f.x1,b.x1+q.dx);f.z0=Math.min(f.z0,b.z0+q.dz);f.z1=Math.max(f.z1,b.z1+q.dz);});
  if(P)bimPropertyGeometry(P).ring.forEach(function(p){f.x0=Math.min(f.x0,p[0]);f.x1=Math.max(f.x1,p[0]);f.z0=Math.min(f.z0,p[1]);f.z1=Math.max(f.z1,p[1]);});
  h=Math.round(w*Math.max(0.55,Math.min(1.2,(f.z1-f.z0)/Math.max(1,f.x1-f.x0))));
  f=bimDvFit(0,1.5707,f,w,h);
  return T.map(function(q,i){
    var up=q.dx!==undefined;
    return {id:'shadow-'+i,cap:q.t,w:w,h:h,k:f.k,north:bimTrueNorthDeg(),sun:q.sun,sub:up?'Sun '+Math.round(q.sun.elevation)+'\u00b0 up':'The sun is down',
      url:up?bimDvPicture({id:'shadow-'+i+'|'+w,cam:f.cam,flat:true,lot:true,show:bimDvShow,col:bimDvPlain,sun:q.sun,sig:'sh'+S.date+q.t+[q.sun.elevation,q.sun.azimuth].map(function(v){return v.toFixed(3);}).join()},w,h):''};
  });
}
export {
  A3D_DVP, BIM_DV_NEAR, BIM_DV_NONE, bimDvAxo, bimDvBox, bimDvElev, bimDvFacts, bimDvFit, bimDvGround,
  bimDvHeld, bimDvLevels, bimDvMine, bimDvRest, bimDvShadow, bimDvStreet, bimDvStudy, bimDvStudyValid,
  bimDvTime
};
