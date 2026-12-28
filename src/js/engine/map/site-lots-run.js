import { A3D, A3D_DOCS } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { cancelSketch, pushUndo, setUndoSuspend } from '../drawing/plan-mode-sketch.js';
import { bimUndoLastPoint } from '../drawing/drawing-input.js';
import { bimLegsFromRing, bimTrueNorthDeg } from '../survey/survey-arithmetic.js';
import { bimNewProperty, openPropertyDlg } from '../site/property.js';
import { bimPolyArea } from '../bim/rooms.js';
import { bimFileAsk } from '../io/file-save.js';
import { A3D_PLOT } from '../layers/layer-rules.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispNum, bimLenInputToMetres, bimLenLabel } from '../properties/palette.js';
import { bimUnAreaOr, bimUnLotOr } from '../properties/units-project.js';
import {
  bimGeoImportPick, bimGeoParts, bimGeoPositions, bimMapFind
} from '../properties/map-address-site-data.js';
import { bimSaToday } from '../site-analysis/workspace.js';
import { bimZn, bimZnEdit, bimZnProperty } from '../site-analysis/zoning-envelope.js';
import { bimMbSeed } from '../site-tools/mass-building.js';
import { toScreen } from '../io/import-entry.js';
import { bimGeoToModel, bimMapHost, bimMapOrigin, bimModelToGeo } from './map-tiles.js';
import { bimCtxErr } from './surroundings-3d.js';
import { bimDataParse } from './data-layers.js';
import { bimSlFor, bimSlKeep, bimSlLimits, bimSlPick } from './site-lots.js';
import {
  bimSltDrawFront, bimSltFace, bimSltFrontHtml, bimSltNear, bimSltOver, bimSltOverHtml, bimSltPressSide,
  bimSltRules, bimSltSayHtml
} from './site-lots-rules.js';
import { bimLjApart, bimLjAsk, bimLjMixHtml, bimLjPress, bimLjShapeOf } from './lots-merge-run.js';
import { bimDlCardHtml, bimDlDone, bimDlFollow, bimDlMapTurn, bimDlStart } from './site-draw-run.js';
import { bimSiteSetup, bimStuCardHtml } from './site-setup.js';
import { paint } from './terrain-3d.js';
import { bimFmtLen } from '../gizmo/gizmo-handles.js';
import { bimShadowGround } from '../site/shadows.js';
import { bimLvGroup } from '../sheets/live-text.js';
import { groundPoint } from '../bim/csg-booleans.js';

/* site-lots-run.js -- V370 C-11 and C-13 (docs/work-orders/v370/SPEC.md): a site from an address. The lots around the site's place are
   asked for once from the most local free service, only the fields that are kept; they are drawn over the map and the one the place is
   in is offered, never taken: an address can land in a lot listed under another one (measured, research-site-mass.md). Use this lot
   makes the property line and fills in the limits the service publishes, one undo step; what it does not publish is asked for. */
var A3D_SLT={st:'',key:'',doc:'',svc:null,lots:[],zones:null,sel:-1,d:0,err:'',said:'',seq:0,id:'',lim:null,own:null,over:null};
var BIM_SL_SERVICES=[
  {id:'phl',name:'Philadelphia parcels',credit:'City of Philadelphia (OpenDataPhilly)',terms:'As is, with no warranty',box:[-75.29,39.86,-74.95,40.14],kind:'arcgis',
    url:'https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/PWD_PARCELS/FeatureServer/0',
    keep:{id:'parcelid',address:'address',area:'gross_area'},m2:0.09290304,limits:{district:'long_code'},
    /* __acad3dV375: base district and advisory overlays */
    table:'zone.phl',guide:'Zoning Quick Guide, February 2026',
    over:'https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/Zoning_Overlays/FeatureServer/0',
    zone:'https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/Zoning_BaseDistricts/FeatureServer/0'},
  {id:'nyc',name:'New York City MapPLUTO',credit:'NYC Department of City Planning, MapPLUTO',terms:'For information only, with no warranty',box:[-74.26,40.49,-73.69,40.92],kind:'arcgis',
    url:'https://services5.arcgis.com/GfwWNkhOj9bNBqoJ/arcgis/rest/services/MAPPLUTO/FeatureServer/0',
    keep:{id:'BBL',address:'Address',area:'LotArea'},m2:0.09290304,limits:{district:'ZoneDist1',farRes:'ResidFAR',far:'CommFAR'}},
  {id:'nl',name:'Kadastrale Kaart',credit:'Kadaster, through PDOK (CC BY 4.0)',terms:'',box:[3.3,50.7,7.3,53.6],kind:'ogc',
    url:'https://api.pdok.nl/kadaster/brk-kadastrale-kaart/ogc/v1/collections/perceel',
    keep:{id:'identificatie_lokaal_id',area:'kadastrale_grootte_waarde'},m2:1,limits:{}}
];
/* __acad3dV386: a lot drawn by hand where no city's zoning is known */
var BIM_SL_OWN={id:'own',name:'Drawn on the map',credit:'',terms:'',keep:{},m2:1,limits:{}};
var BIM_SL_HALF=120,BIM_SL_REACH=30,BIM_SL_SAY={district:'the district',far:'the floor area ratio',maxH:'the height limit'};
/* ---- the request ---- */
function bimSltFields(s,zone){
  var F=[],k;
  if(zone)return [s.limits.district];
  for(k in s.keep)F.push(s.keep[k]);
  if(!s.zone)for(k in s.limits)if(typeof s.limits[k]==='string')F.push(s.limits[k]);
  return F;
}
function bimSltUrl(s,a,zone){
  var b=[a.w,a.s,a.e,a.n].map(function(v){return v.toFixed(7);}).join(',');
  return s.kind==='ogc'?s.url+'/items?f=json&limit=1000&bbox='+b:
    (zone?s.zone:s.url)+'/query?where=1%3D1&geometry='+encodeURIComponent(b)+'&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields='+
      encodeURIComponent(bimSltFields(s,zone).join(','))+'&returnGeometry=true&outSR=4326&resultRecordCount=2000&f=geojson';
}
/* the square of BIM_SL_HALF metres each way around model 0,0 */
function bimSltArea(org){
  var L=[[-1,-1],[1,-1],[1,1],[-1,1]].map(function(c){return bimModelToGeo(c[0]*BIM_SL_HALF,c[1]*BIM_SL_HALF,org);}),x=L.map(function(p){return p[0];}),y=L.map(function(p){return p[1];});
  return {w:Math.min.apply(null,x),e:Math.max.apply(null,x),s:Math.min.apply(null,y),n:Math.max.apply(null,y)};
}
/* an answer as lots in the plan's metres, each with the asked fields alone: {lots, more} or {error} */
function bimSltRead(js,a,org,fields){
  var r=bimDataParse(js,a);
  if(r.error)return r;
  return {more:!!r.more,lots:r.features.map(function(f,i){
    var p={},R=[];
    fields.forEach(function(k){if(f.p[k]!==undefined)p[k]=f.p[k];});
    bimGeoParts(f.g).forEach(function(q){
      var m,n;
      if(q.kind!=='ring')return;
      m=(bimGeoPositions(q.pts)||[]).map(function(c){return bimGeoToModel(c[0],c[1],org);});n=m.length;
      if(n>1&&Math.abs(m[0][0]-m[n-1][0])<1e-6&&Math.abs(m[0][1]-m[n-1][1])<1e-6)m.pop();
      if(m.length>=3)R.push({pts:m,hole:!!q.hole});
    });
    return {i:i,rings:R,p:p};
  }).filter(function(l){return l.rings.length>0;})};
}
function bimSltAsk(url){
  var ctl=typeof AbortController==='function'?new AbortController():null,t=ctl?setTimeout(function(){ctl.abort();},25000):0;
  function end(){if(t)clearTimeout(t);}
  return fetch(url,ctl?{signal:ctl.signal}:{}).then(function(r){
    if(!r.ok)throw {http:r.status};
    return r.text();
  }).then(function(x){end();try{return JSON.parse(x);}catch(e){throw {bad:true};}},function(e){end();throw e;});
}
function bimSltKey(){var o=bimMapOrigin();return o?o.lat+','+o.lon+','+bimTrueNorthDeg():'';}
function bimSltSet(st,err){A3D_SLT.st=st;A3D_SLT.err=err||'';bimSltDraw();paint();}
/* a service's lots and, where it has them, its zoning districts: a promise of {lots, zones, more, said}; it throws the reason */
function bimSltFetch(s,a,org){
  return Promise.all([bimSltAsk(bimSltUrl(s,a)),s.zone?bimSltAsk(bimSltUrl(s,a,true)).then(null,function(e){return {failed:bimCtxErr(bimMapHost(s.zone),e)};}):null]).then(function(J){
    var r=bimSltRead(J[0],a,org,bimSltFields(s)),z,o;
    if(r.error)throw {said:r.error};
    o={lots:r.lots,zones:null,more:r.more,said:''};
    if(J[1]){
      z=J[1].failed?{error:J[1].failed}:bimSltRead(J[1],a,org,bimSltFields(s,true));
      if(z.error)o.said='The zoning could not be read: '+z.error;else o.zones=z.lots;
    }
    return o;
  });
}
/* the service whose zoning is read district by district here, or null */
function bimSltCity(org){return bimSlFor(BIM_SL_SERVICES,org.lat,org.lon).filter(function(s){return s.zone&&s.table;})[0]||null;}
/* the lots around the site's place: a promise of the state it ends in */
function bimSltGet(){
  var S=A3D_SLT,org=bimMapOrigin(),s,a,n=++S.seq;
  S.lots=[];S.zones=null;S.sel=-1;S.said='';S.id='';S.lim=null;S.own=null;S.over=null;S.key=bimSltKey();S.doc=A3D_DOCS.active;
  s=S.svc=org?bimSlFor(BIM_SL_SERVICES,org.lat,org.lon)[0]||null:null;
  if(!s){bimSltSet('none');return Promise.resolve('none');}
  a=bimSltArea(org);
  bimSltSet('busy');
  return bimSltFetch(s,a,org).then(function(r){
    var k;
    if(n!==S.seq)return S.st;
    if(S.key!==bimSltKey()||S.doc!==A3D_DOCS.active){bimSltClose();return '';}
    S.lots=r.lots;S.zones=r.zones;S.said=r.said;
    if(r.more)S.said='Only the first '+r.lots.length+' lots came. '+S.said;
    if(!r.lots.length){bimSltSet('empty');return S.st;}
    k=bimSlPick(r.lots,[0,0],BIM_SL_REACH);
    S.st='lots';bimSltSelect(k?k.i:-1,k?k.d:0);bimSltAim();
    return S.st;
  }).then(null,function(e){
    if(n!==S.seq)return S.st;
    if(!(e&&(e.http||e.bad||e.said)))console.warn('[BIM] Lots around the site',e);
    bimSltSet('err',e&&e.said?bimMapHost(s.url)+' '+e.said:bimCtxErr(bimMapHost(s.url),e));
    return S.st;
  });
}
/* ---- a lot ---- */
function bimSltLot(i){var L=A3D_SLT.lots.filter(function(l){return l.i===i;});return L[0]||null;}
function bimSltOuter(l){var b=null;l.rings.forEach(function(r){if(!r.hole&&(!b||bimPolyArea(r.pts)>bimPolyArea(b)))b=r.pts;});return b;}
function bimSltSize(l){return l.rings.reduce(function(t,r){return t+(r.hole?-1:1)*bimPolyArea(r.pts);},0);}
/* its limits: the service's own fields, or the zoning district that a point inside the lot is in */
function bimSltLimits(l,front,near){
  var S=A3D_SLT,z=A3D.site&&A3D.site.zoning,p={},k,P,h;
  for(k in l.p)p[k]=l.p[k];
  if(S.zones){
    P=bimSltOuter(l.lead||l);P=P&&bimMbSeed(P);h=P&&bimSlPick(S.zones,P,0);
    if(h)S.zones.forEach(function(q){if(q.i===h.i)for(var f in q.p)p[f]=q.p[f];});
  }
  if(S.own&&S.own.lot===l&&S.lim)p[S.svc.limits.district]=S.lim.district;
  return bimSltRules(bimSlLimits(p,S.svc,z&&typeof z.res==='number'?z.res:100),bimSltOuter(l),bimSltSize(l),near||bimSltNear(l),front);
}
function bimSltSelect(i,d){var S=A3D_SLT;S.join=false;S.sel=i;S.d=d||0;bimSltDraw();paint();}
function bimSltOn(){return A3D_SLT.st==='lots'&&A3D_SLT.key===bimSltKey()&&A3D_SLT.doc===A3D_DOCS.active;}
/* a press on the plan while the lots are offered: true when it chose one */
function bimSltPress(sx,sy){
  if(A3D_SLT.st==='used')return !A3D_SLT.fold&&bimSltPressSide(sx,sy);
  var g=bimSltOn()?groundPoint(sx,sy,bimShadowGround()):null,k=g?bimSlPick(A3D_SLT.lots,[g[0],g[2]],0):null;
  if(!k)return false;
  if(bimLjPress(k.i))return true;   /* __acad3dV393: the one to merge with */
  bimSltSelect(k.i,0);
  return true;
}
/* the view turned down on the lots, wide enough for the chosen one and those beside it */
function bimSltAim(){
  var l=bimSltLot(A3D_SLT.sel),P=l&&bimSltOuter(l),x,z,w=80;
  A3D.cam.tx=0;A3D.cam.tz=0;A3D.cam.sh=0;
  if(P){
    x=P.map(function(p){return p[0];});z=P.map(function(p){return p[1];});
    A3D.cam.tx=(Math.min.apply(null,x)+Math.max.apply(null,x))/2;A3D.cam.tz=(Math.min.apply(null,z)+Math.max.apply(null,z))/2;
    w=Math.max(Math.max.apply(null,x)-Math.min.apply(null,x),Math.max.apply(null,z)-Math.min.apply(null,z));
  }
  A3D.cam.dist=Math.max(100,Math.min(500,w*3));A3D.cam.pitch=Math.max(A3D.cam.pitch,1.1);
  paint();
}
function drawSiteLots(ctx,V,W,H){
  var S=A3D_SLT,y=bimShadowGround();
  bimDlFollow();   /* __acad3dV386 */
  if(S.st==='used'&&!objById(S.id)){bimSltClose();return;}   /* undone, or the lot taken away */
  if(A3D.sheetCapture||A3D_PLOT.on)return;
  if(S.st==='used'){if(!S.fold)bimSltDrawFront(ctx,V,W,H,y);return;}
  if(!bimSltOn())return;
  ctx.save();
  S.lots.concat(S.lots.filter(function(l){return l.i===S.sel;})).forEach(function(l,k){
    var on=k>=S.lots.length;   /* the chosen one again, over its neighbours */
    ctx.beginPath();
    l.rings.forEach(function(r){r.pts.forEach(function(p,j){var q=toScreen([p[0],y,p[1]],V,W,H);if(j)ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1]);});ctx.closePath();});
    ctx.fillStyle=on?'rgba(31,122,224,0.34)':'rgba(224,160,64,0.10)';ctx.strokeStyle=on?'#1f7ae0':'#c98a2b';ctx.lineWidth=on?3:1.2;
    ctx.fill('evenodd');ctx.stroke();
  });
  ctx.restore();
}
/* ---- use it ---- */
function bimSltSource(L){
  var S=A3D_SLT,F=[],l=S.svc.limits,z=A3D.site.zoning;
  if(L.district)F.push(l.district);
  if(L.far!==null&&(l.far||l.farRes))F.push(z.res>=50&&l.farRes?l.farRes:l.far);
  if(L.maxH!==null&&l.maxH)F.push(l.maxH);
  return F.length?(S.svc.name+' ('+S.svc.credit+'), '+F.join(', ')+', '+bimSaToday()+(L.base?'; '+S.svc.guide:'')).slice(0,200):'';
}
function bimSltUse(){
  var S=A3D_SLT,l=bimSltOn()?bimSltLot(S.sel):null,P=l&&bimSltOuter(l),old=bimZnProperty(),legs,pr,L,z;
  if(!P){a3dToast('Choose a lot first');return null;}
  legs=bimLegsFromRing(P);
  if(legs.length<3){a3dToast('That lot has fewer than 3 sides');return null;}
  var near=bimSltNear(l);
  L=bimSltLimits(l,null,near);
  pushUndo();
  if(old)A3D.objs=A3D.objs.filter(function(o){return o!==old;});
  pr=bimNewProperty(P[0],legs);
  if(l.drawn)pr.drawn=true;   /* __acad3dV386 */
  pr.dataSource={layer:l.drawn?BIM_SL_OWN.name:S.svc.name,credit:l.drawn?'':S.svc.credit,date:bimSaToday(),props:bimSlKeep(l.p,S.svc)};
  A3D.objs.push(pr);A3D.sel=null;A3D.sel2=null;A3D.selSet=[];
  z=bimZn();
  setUndoSuspend(true);   /* bimZnEdit ends it */
  bimZnEdit(function(){
    if(old||BIM_SL_SERVICES.some(function(v){return String(z.source).indexOf(v.name)===0;})){z.district='';z.far=null;z.maxH=null;z.maxStoreys=z.cover=z.homes=null;z.front=z.side=z.rear=0;z.source='';z.legRoles=[];z.frontLeg=0;}   /* they were another lot's */
    var src=bimSltSource(L),any=false;
    if(L.district&&!z.district){z.district=L.district.slice(0,40);any=true;}
    if(L.far!==null&&z.far===null){z.far=Math.min(50,L.far);any=true;}
    if(L.maxH!==null&&z.maxH===null){z.maxH=Math.min(1000,L.maxH);any=true;}
    if(L.base){
      ['maxStoreys','cover','homes','front','side','rear'].forEach(function(k){
        if((z[k]==null||z[k]===0)&&L[k]!=null){z[k]=L[k];any=true;}
      });
    }
    if(typeof L.frontLeg==='number'&&!z.legRoles.length)bimSltFace(z,L);
    if(any)z.source=src;
  });
  S.id=pr.id;S.lim=L;S.fold=false;S.st='used';S.own={lot:l,near:near};S.lots=[];S.zones=null;
  bimSltOver(l);
  bimSiteSetup();   /* __acad3dV373: the zone, the ground and the neighbours by themselves */
  bimSltDraw();paint();
  var card=document.getElementById('a3d-lots');if(card)card.scrollTop=0;
  return pr;
}
/* the limits typed in, one undo step */
function bimSltSave(){
  var c=document.getElementById('a3d-lots'),z=bimZn(),v={},bad='';
  c.querySelectorAll('[data-sltf]').forEach(function(i){
    var k=i.getAttribute('data-sltf'),t=i.value.replace(/^\s+|\s+$/g,''),n;
    if(!t)return;
    if(k==='district'){v[k]=t.slice(0,40);return;}
    n=k==='maxH'?bimLenInputToMetres(t):parseFloat(t);
    if(n===null||!isFinite(n)||n<=0||n>(k==='far'?50:1000))bad=BIM_SL_SAY[k];else v[k]=Math.round(n*1000)/1000;
  });
  if(bad){A3D_SLT.err='Check '+bad+'.';c.querySelector('[role=alert]').textContent=A3D_SLT.err;return false;}
  if(Object.keys(v).length)bimZnEdit(function(){for(var k in v)z[k]=v[k];z.source=((z.source?z.source+'; ':'')+'entered by hand: '+Object.keys(v).map(function(q){return BIM_SL_SAY[q].replace('the ','');}).join(', ')).slice(0,200);});
  bimSltClose();
  return true;
}
/* ---- the card ---- */
function bimSltName(l){var k=bimSlKeep(l.p,A3D_SLT.svc);return k.address||(k.id?'Lot '+k.id:'A lot with no number');}
function bimSltM2(v){return bimUnAreaOr(v,bimLvGroup(bimDispNum(v,0))+' m\u00b2');}
/* the service's own record of the lot's area, when it is more than 1 % from the lot as drawn: New York's are 6 % apart at the median */
function bimSltRecord(l){
  var v=parseFloat(bimSlKeep(l.p,A3D_SLT.svc).area)*A3D_SLT.svc.m2,a=bimSltSize(l);
  return v>0&&Math.abs(a/v-1)>0.01?'. Its record says '+bimSltM2(v)+': the areas allowed here follow the lot as drawn':'';
}
function bimSltFound(L){
  var F=[];
  if(L.district)F.push('district '+L.district);
  if(L.far!==null)F.push('FAR '+bimDispNum(L.far,2));
  if(L.maxH!==null)F.push('height '+bimFmtLen(L.maxH));
  if(L.maxStoreys)F.push(L.maxStoreys+' storeys');
  if(L.cover)F.push('coverage '+L.cover+' %');
  if(L.homes!=null)F.push(L.homes+(L.homes===1?' home':' homes'));
  ['front','side','rear'].forEach(function(k){if(L[k]!=null)F.push(k+' yard '+bimFmtLen(L[k]));});
  return F.join(', ');
}
function bimSltList(A){return A.length>1?A.slice(0,-1).join(', ')+' and '+A[A.length-1]:A[0]||'';}
function bimSltHtml(){
  var S=A3D_SLT,s=S.svc,h='',l,L,k,F,near,z;
  function b(act,t,pri,off){return '<button type="button" class="a3d-btn'+(pri?' a3d-btn-pri':'')+'" data-slt="'+act+'"'+(off?' disabled':'')+'>'+t+'</button>';}
  function row(x){return '<div class="a3d-sltb">'+x+'</div>';}
  if(S.st==='draw'||S.st==='zoning')return bimDlCardHtml(b,row);   /* __acad3dV386 */
  var type=b('property','Type its bearings'),other=type+b('import','Open a site file')+b('close','Close');
  if(S.st==='busy')return '<b>Finding the lots</b><p>Asking '+bimEsc(s.name)+' ...</p>'+row(b('close','Cancel'));
  if(S.st==='none')return '<b>No lots here yet</b><p>No free lot service is set up for this place. Draw it on the map: press its corners. Or type its bearings, or open a GeoJSON or KML file of it.</p>'+row(b('draw','Draw the lot',true)+other);
  if(S.st==='empty')return '<b>No lots here</b><p>'+bimEsc(s.name)+' has no lot around this place.</p>'+row(b('draw','Draw the lot',true)+other);
  if(S.st==='nofind')return '<b>'+(S.off?'The address search failed':'The address was not found')+'</b><p>'+bimEsc(S.err)+'</p>'+row(other);
  if(S.st==='err')return '<b>The lots could not be read</b><p>'+bimEsc(S.err)+'.</p>'+row(b('again','Try again',true)+b('draw','Draw the lot')+other);
  if(S.st==='lots'){
    l=bimSltLot(S.sel);
    near=S.lots.map(function(q){return {q:q,d:(bimSlPick([q],[0,0],1e9)||{d:1e9}).d};}).sort(function(x,y){return x.d-y.d;}).slice(0,40);
    if(l&&!near.some(function(x){return x.q===l;}))near.push({q:l});
    h='<b>'+(l?'Is this your lot?':'Choose your lot')+'</b><label class="a3d-slts"><span>Lot</span><select data-slt-pick="1">'+(l?'':'<option value="-1">Press one on the map, or choose here</option>')+
      near.map(function(x){return '<option value="'+x.q.i+'"'+(x.q===l?' selected':'')+'>'+bimEsc(bimSltName(x.q))+'</option>';}).join('')+'</select></label>';
    if(l){
      L=bimSltLimits(l);k=bimSlKeep(l.p,s);
      h+='<p>'+(k.address&&k.id?'Lot '+bimEsc(k.id)+', ':'')+bimSltM2(bimSltSize(l))+' as drawn'+bimSltRecord(l)+(S.d>0?'. The address is '+bimUnLotOr(S.d,bimDispNum(S.d,0)+' m')+' outside it':'')+'.</p>'+
        '<p>'+(bimSltFound(L)?(L.base?'Zoning, before overlays: ':'Zoning: ')+bimEsc(bimSltFound(L))+'. ':'')+(L.missing.length?'Not published here: '+bimSltList(L.missing.map(function(m){return BIM_SL_SAY[m].replace('the ','');}))+'.':'')+'</p>'+bimLjMixHtml(l);
    }
    if(S.join)return h+'<p role="status"><b>Press the lot beside it on the map to merge the two.</b></p>'+row(b('nojoin','Stop merging')+b('close','Cancel'));
    return h+(S.said?'<p>'+bimEsc(S.said)+'</p>':'')+'<p class="a3d-sltn">An address can point at the lot next door: check it, or press another on the map.</p>'+
      row((l?b('use','Use this lot',true):'')+(l?b('join','Merge with the next lot')+(l.parts?b('apart','Take apart'):'')+b('shape','Shape from it'):'')+b('draw','Draw it myself')+b('close','Cancel'))+'<small>'+bimEsc(s.credit)+'.'+(s.terms?' '+bimEsc(s.terms)+'.':'')+'</small>';
  }
  if(S.st==='used'){
    if(S.fold)return '';   /* __acad3dV384: folded away */
    z=bimZn();F=S.lim.base?[]:['district','far','maxH'].filter(function(q){return z[q]===null||z[q]==='';});
    h='<b>The lot is drawn</b><p>'+(bimSltFound(S.lim)?'Filled in from '+bimEsc(s.name)+(S.lim.base?" and the City's "+bimEsc(s.guide)+', for the base district, before overlays':'')+': '+bimEsc(bimSltFound(S.lim))+'.':s===BIM_SL_OWN?'':bimEsc(s.name)+' publishes no limits.')+(S.own&&S.own.lot.drawn?' Traced by hand: a survey decides the real line. Drag a corner to move it.':'')+
      (F.length?' Add what you know; it can wait.':'')+'</p>'+bimLjMixHtml(S.own&&S.own.lot)+bimSltFrontHtml()+bimSltSayHtml(S.lim)+bimSltOverHtml()+F.map(function(q){
        return '<label class="a3d-slts"><span>'+(q==='district'?'District':q==='far'?'Floor area ratio':bimLenLabel('Height limit'))+'</span><input data-sltf="'+q+'"'+(q==='district'?' type="text" maxlength="40"':q==='maxH'?' type="text" data-unlen="1" autocomplete="off"':' type="number" min="0" step="any" inputmode="decimal"')+'></label>';}).join('')+
      '<p role="alert"></p>'+bimStuCardHtml()+row((F.length?b('save','Save the limits',true)+b('close','Later'):b('close','Done',true)))+'<small>Check the limits with the city before you rely on them.</small>';
    return h;
  }
  return '';
}
function bimSltDraw(){
  var c=document.getElementById('a3d-lots'),had=!!(c&&c.contains(document.activeElement)),h=bimSltHtml(),f;
  if(!h){if(c)c.parentNode.removeChild(c);return;}
  if(!c){
    c=document.createElement('div');c.id='a3d-lots';c.setAttribute('role','region');c.setAttribute('aria-label','The lot');c.setAttribute('aria-live','polite');
    c.addEventListener('click',function(ev){var x=ev.target.closest&&ev.target.closest('[data-slt]');if(x)bimSltAct(x.getAttribute('data-slt'));});
    c.addEventListener('change',function(ev){if(ev.target.getAttribute('data-slt-pick'))bimSltSelect(+ev.target.value,0);});
    c.addEventListener('keydown',function(ev){
      if(ev.key==='Escape'){ev.preventDefault();bimSltAct('close');}
      else if(ev.key==='Enter'&&ev.target.getAttribute('data-sltf')){ev.preventDefault();bimSltAct('save');}
      ev.stopPropagation();   /* typed here, not a command */
    });
    document.body.appendChild(c);
  }
  c.innerHTML=h;
  if(had){f=c.querySelector('select')||c.querySelector('input')||c.querySelector('button');if(f)f.focus({preventScroll:true});}
}
/* __acad3dV384: the card of a lot in use folds away for another card, and comes back from the Site step */
function bimSltFold(on){
  var S=A3D_SLT;
  if(S.st!=='used'||!!S.fold===on)return false;
  S.fold=on;bimSltDraw();
  if(!on)paint();
  return true;
}
function bimSltShown(){return A3D_SLT.st==='used'&&!A3D_SLT.fold;}
function bimSltFolded(){return A3D_SLT.st==='used'&&!!A3D_SLT.fold;}
function bimSltClose(){var S=A3D_SLT;S.fold=false;S.join=false;S.seq++;S.st='';S.lots=[];S.zones=null;S.sel=-1;S.id='';S.own=null;S.over=null;S.lim=null;bimSltDraw();}
function bimSltAct(a){
  if(a==='use')return !!bimSltUse();
  if(a==='save')return bimSltSave();
  if(a==='join'||a==='nojoin')return bimLjAsk(a==='join');   /* __acad3dV393 */
  if(a==='apart')return bimLjApart(A3D_SLT.sel);
  if(a==='shape')return !!bimLjShapeOf(A3D_SLT.sel);
  if(a==='again'){bimSltGet();return true;}
  if(a==='close'&&A3D_SLT.st==='used'){bimSltFold(true);paint();return true;}   /* __acad3dV384 */
  if((a==='done'||a==='back'||a==='map')&&document.activeElement)document.activeElement.blur();   /* __acad3dV386: the keys go back to the drawing */
  if(a==='done')return bimDlDone();
  if(a==='map')return bimDlMapTurn();
  if(a==='back')return bimUndoLastPoint();
  if(A3D.sk&&A3D.sk.tool==='lot')cancelSketch();
  bimSltClose();paint();
  if(a==='draw')bimDlStart();
  else if(a==='property')openPropertyDlg(null);
  else if(a==='import')bimGeoImportPick();
  return true;
}
/* ---- from an address: a promise of the state it ends in. A lot already there is replaced only when asked ---- */
function bimSltFrom(q){
  var here=q===null;
  function go(ok){
    var p;
    if(!ok)return '';
    if(here)return bimSltGet();
    bimSltClose();
    p=bimMapFind(q);
    return p?p.then(function(r){
      if(r.found)return bimSltGet();
      A3D_SLT.key=bimSltKey();A3D_SLT.off=!!r.error;
      bimSltSet('nofind',r.error?'The address search did not answer ('+r.error+'). It needs the internet.':'Nothing was found for '+r.q+'. Add the town, or set the latitude and longitude in Properties, Location.');
      return 'nofind';
    }):'';
  }
  if(!here&&!/\S/.test(q)){a3dToast('Type an address or a place to find');return Promise.resolve('');}
  return bimSltReplace('Using another lot','Find another lot').then(go);
}
/* a lot there already is replaced only when asked: a promise of yes or no */
function bimSltReplace(what,label){
  if(!bimZnProperty())return Promise.resolve(true);
  return new Promise(function(res){
    bimFileAsk('The site has a lot already',what+' replaces it and its zoning limits. What is drawn stays where it is on the plan. Undo brings the lot back.',
      [{k:'yes',label:label,pri:true},{k:'cancel',label:'Cancel'}],function(k){res(k==='yes');});
  });
}
export {
  A3D_SLT, BIM_SL_HALF, BIM_SL_OWN, BIM_SL_SERVICES, bimSltAct, bimSltArea, bimSltAsk, bimSltCity,
  bimSltClose, bimSltDraw, bimSltFetch, bimSltFold, bimSltFolded, bimSltFrom, bimSltKey, bimSltLimits,
  bimSltM2, bimSltOn, bimSltOuter, bimSltPress, bimSltReplace, bimSltSelect, bimSltSet, bimSltShown,
  bimSltUse, drawSiteLots
};
