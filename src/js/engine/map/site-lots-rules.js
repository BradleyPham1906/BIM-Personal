import { A3D } from '../core/state.js';
import { camVecs } from '../core/mesh-primitives.js';
import { bimPropertyGeometry } from '../site/property.js';
import { bimPointInPoly } from '../bim/rooms.js';
import { bimEsc } from '../layers/layer-manager.js';
import { BIM_ZD_SAY } from './zoning-table.js';
import { bimStd } from '../standards/registry.js';
import { bimZn, bimZnEdit, bimZnLegs, bimZnProperty } from '../site-analysis/zoning-envelope.js';
import { bimMbSeed } from '../site-tools/mass-building.js';
import { toScreen } from '../io/import-entry.js';
import { bimMapHost, bimMapOrigin, bimModelToGeo } from './map-tiles.js';
import { bimCtxErr } from './surroundings-3d.js';
import {
  bimLfDepth, bimLfFront, bimLfOpen, bimZdHomes, bimZdLimits, bimZdOverlays
} from './zoning-districts.js';
import {
  A3D_SLT, BIM_SL_HALF, BIM_SL_OWN, bimSltAsk, bimSltDraw, bimSltLimits, bimSltOuter
} from './site-lots-run.js';
import { paint } from './terrain-3d.js';
import { bimPointSegDist } from '../render/viewcube.js';
import { bimFmtLen } from '../gizmo/gizmo-handles.js';
import { bimShadowGround } from '../site/shadows.js';
import { cvH, cvW } from '../ui/canvas-size.js';

/* __acad3dV375: apply recorded limits to a selected parcel.
   Overlays are advisory and never alter the base figures. */

function bimSltNear(l){
  var S=A3D_SLT;
  if(S.own&&S.own.lot===l)return S.own.near;
  var p=bimMbSeed(bimSltOuter(l));
  return S.lots.filter(function(o){return o!==l;}).map(bimSltOuter).filter(function(r){
    var q=r&&l.drawn&&bimMbSeed(r);   /* __acad3dV386: the lots a drawn one is made of are not its neighbours */
    return r&&(!p||!bimPointInPoly(p,r))&&!(q&&bimPointInPoly(q,bimSltOuter(l)));
  });
}
function bimSltRules(L,ring,area,near,front){
  var svc=A3D_SLT.svc;
  if(svc===BIM_SL_OWN&&ring){front=front==null?0:front;L.run=bimLfFront(ring,ring.map(function(){return true;}),front).run;L.frontLeg=front;L.sure=true;return L;}   /* __acad3dV386: the first side drawn is the street's */
  if(!ring||!ring.length||!svc.table)return L;
  var T=bimStd(svc.table,'districts'),f=bimLfFront(ring,bimLfOpen(ring,near,2.5),front);
  L.frontLeg=f.front;L.run=f.run;L.corner=f.corner;
  L.sure=f.sure&&(front!=null||!ring.some(function(p){return Math.max(Math.abs(p[0]),Math.abs(p[1]))>=BIM_SL_HALF-2.5;}));
  var d=bimZdLimits(T,L.district,{depth:bimLfDepth(ring,f.front),corner:f.corner});
  if(!d)return L;
  L.base=true;L.missing=[];L.say=d.say;
  if(L.far===null)L.far=d.far;
  if(L.maxH===null)L.maxH=d.maxH;
  L.maxStoreys=d.maxStoreys;L.cover=d.cover;L.front=d.front;L.side=d.side;L.rear=d.rear;
  L.homes=bimZdHomes(T[d.district].homes,area,null);
  return L;
}
function bimSltFace(z,L){
  z.frontLeg=L.frontLeg;z.legRoles=[];
  L.run.forEach(function(i){
    if(i===L.frontLeg)return;
    while(z.legRoles.length<=i)z.legRoles.push('');
    z.legRoles[i]='front';
  });
}

function bimSltOver(l){
  var S=A3D_SLT,url=S.svc.over,seq=S.seq;
  if(!url)return;
  var p=bimMbSeed(bimSltOuter(l)),geo=bimModelToGeo(p[0],p[1],bimMapOrigin());
  S.over={st:'busy',list:[],why:''};
  function current(){return seq===S.seq&&S.st==='used'&&S.own&&S.own.lot===l;}
  return bimSltAsk(url+'/query?where=1%3D1&geometry='+encodeURIComponent(geo[0].toFixed(7)+','+geo[1].toFixed(7))+
    '&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields='+
    encodeURIComponent('overlay_name,code_section,code_section_link')+'&returnGeometry=false&f=json').then(function(js){
    if(!current())return;
    if(!js||!Array.isArray(js.features))throw {bad:true};
    S.over={st:'ok',list:bimZdOverlays(js.features.map(function(f){return f&&f.attributes;})),why:''};
  }).catch(function(e){
    if(!current())return;
    console.warn('[BIM] Zoning overlays',e);
    S.over={st:'err',list:[],why:bimCtxErr(bimMapHost(url),e)};
  }).then(function(){if(current())bimSltDraw();});
}
function bimSltOverHtml(){
  var O=A3D_SLT.over,main=[],minor=[];
  if(!O)return '';
  if(O.st==='busy')return '<p>Looking for overlays ...</p>';
  if(O.st==='err')return '<p>The overlays could not be read: '+bimEsc(O.why)+'. They may change these limits.</p>';
  if(!O.list.length)return '<p>No overlay was found here.</p>';
  O.list.forEach(function(r){
    var name=bimEsc(r.name);
    if(r.minor){minor.push(name);return;}
    if(r.link)name='<a href="'+bimEsc(r.link)+'" target="_blank" rel="noopener noreferrer">'+name+'</a>';
    main.push('<li>'+name+' <span>'+bimEsc(r.section)+'</span></li>');
  });
  return '<p>Overlays here may change these limits:</p>'+(main.length?'<ul>'+main.join('')+'</ul>':'')+
    (minor.length?'<p>About uses or signs: '+minor.join('; ')+'</p>':'');
}

function bimSltFrontHtml(){
  var L=A3D_SLT.lim,P=bimZnProperty();
  if(!P||!L||!L.run)return '';
  var legs=bimZnLegs(P,bimZn().frontLeg,[]).legs;
  var len=L.run.reduce(function(sum,i){return sum+(legs[i]?legs[i].len:0);},0);
  return '<p>Front: the thick side, '+bimFmtLen(len)+(L.corner?', a corner lot':'')+
    (L.sure?'':' (not sure)')+'. Press another side on the plan to change it.</p>';
}
function bimSltSayHtml(L){
  if(!L||!L.say||!L.say.length)return '';
  return '<ul>'+L.say.map(function(k){return '<li>'+bimEsc(BIM_ZD_SAY[k])+'</li>';}).join('')+'</ul>';
}

function bimSltFront(i){
  var S=A3D_SLT,P=bimZnProperty(),z,old=S.lim,L;
  if(S.st!=='used'||!P||P.id!==S.id||!S.own||!old||!old.run)return false;
  if(i<0||i>=bimSltOuter(S.own.lot).length||i!==Math.floor(i))return false;
  if(P.drawn)S.own.lot.rings=[{pts:bimPropertyGeometry(P).ring,hole:false}];   /* __acad3dV386: its corners may have moved */
  z=bimZn();L=bimSltLimits(S.own.lot,i);
  bimZnEdit(function(){
    bimSltFace(z,L);
    if(!L.base)return;
    ['far','maxH','maxStoreys','cover','homes','front','side','rear'].forEach(function(k){
      var empty=(k==='front'||k==='side'||k==='rear')?0:null;
      if(z[k]===(old[k]==null?empty:old[k]))z[k]=L[k]==null?empty:L[k];
    });
  });
  S.lim=L;bimSltDraw();paint();return true;
}
function bimSltScreenLegs(V,W,H,y,visit){
  var S=A3D_SLT,P=bimZnProperty();
  if(!P||P.id!==S.id||!S.lim||!S.lim.run)return;
  bimZnLegs(P,bimZn().frontLeg,[]).legs.forEach(function(l,i){
    var a=toScreen([l.a[0],y,l.a[1]],V,W,H),b=toScreen([l.b[0],y,l.b[1]],V,W,H);
    if(a&&b)visit(i,a,b);
  });
}
function bimSltDrawFront(ctx,V,W,H,y){
  ctx.save();ctx.strokeStyle='#1f7ae0';ctx.lineWidth=6;ctx.lineCap='round';
  bimSltScreenLegs(V,W,H,y,function(i,a,b){
    if(A3D_SLT.lim.run.indexOf(i)<0)return;
    ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
  });
  ctx.restore();
}
function bimSltPressSide(sx,sy){
  var hit=-1,best=14;
  bimSltScreenLegs(camVecs(A3D.cam),cvW(),cvH(),bimShadowGround(),function(i,a,b){
    var d=bimPointSegDist(sx,sy,a[0],a[1],b[0],b[1]);
    if(d<=best){best=d;hit=i;}
  });
  return hit>=0&&A3D_SLT.lim.run.indexOf(hit)<0&&bimSltFront(hit);
}
export {
  bimSltDrawFront, bimSltFace, bimSltFront, bimSltFrontHtml, bimSltNear, bimSltOver, bimSltOverHtml,
  bimSltPressSide, bimSltRules, bimSltSayHtml
};
