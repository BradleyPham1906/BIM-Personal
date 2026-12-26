import { A3D, el } from '../core/state.js';
import { objById } from '../core/app-util.js';
import { TYPES, camVecs, meshOf } from '../core/mesh-primitives.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimLayerShown } from '../layers/layer-rules.js';
import { bimPropRow } from '../properties/palette.js';
import { bimZnProperty } from '../site-analysis/zoning-envelope.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimAwLook } from '../site-analysis/analysis-workspace.js';
import { bimFlEdges, bimFlFtf, bimFlLines, bimFlShown } from '../site-tools/floor-lines.js';
import { bimBldLevels } from '../bim/bim-model.js';
import { bimBldUseOf } from '../bim/building-areas.js';
import { toScreen } from '../io/import-entry.js';
import { bimHexToRgb } from '../render/webgl.js';
import { bimLensBuilt, bimLensSettings } from './colour-lens.js';
import { bimMapOrigin, bimMapSettings } from './map-tiles.js';
import { A3D_SLT } from './site-lots-run.js';
import { paint } from './terrain-3d.js';
import { bimFrameBounds, bimSafeViewRect, bimWorldBounds } from '../ui/chrome-framing.js';
import { saveSoon } from '../core/objects-save.js';
import { bimUsageById, bimUsageTarget, bimUsages } from '../bim/usages-live-areas.js';
import { bimCsClean } from '../ui/clean-screen.js';


/* clear-drawing.js -- V384 (docs/work-orders/v384/SPEC.md): what makes the design read among its neighbours. Its uses' colours, the
   streets quiet over a map, and what was just made brought into view. */
var BIM_CD={mass:'#9fb7d6',street:0.38,small:0.3};
/* ---- colour by use ---- */
/* its colour is the app's, not one a person chose */
function bimCdAuto(o){
  var c=String(o.col||'').toLowerCase(),T=TYPES[o.t];
  return !c||c===BIM_CD.mass||c==='#9db4c8'||(T&&String(T.c).toLowerCase()===c)||bimUsages().some(function(u){return String(u.color).toLowerCase()===c;});
}
/* a mass that was given a use, or lost it, in that use's colour; true when it changed */
function bimCdUse(o){
  var u=o.usage?bimUsageById(o.usage):null,c;
  if(!o||o.context||o.bim&&o.bim.type||o.t==='room'||!bimCdAuto(o))return false;
  c=u?u.color:BIM_CD.mass;
  if(!c||o.col===c)return false;
  o.col=c;
  return true;
}
/* a use's colour changed from was: its masses follow */
function bimCdUseColour(u,was){
  A3D.objs.forEach(function(o){if(o.usage===u.id&&o.t!=='room'&&String(o.col||'').toLowerCase()===String(was).toLowerCase())o.col=u.color;});
}
function bimCdPale(hex,k){
  var c=bimHexToRgb(hex);
  return '#'+c.map(function(x){return ('0'+Math.round((x+(1-x)*k)*255).toString(16)).slice(-2);}).join('');
}
/* a key at the drawing's top left stands below the clean screen's numbers, not under them */
function bimCdUnder(y){
  var e=document.getElementById('a3d-cnums'),r=e&&e.getBoundingClientRect(),c;
  if(!r||!r.height||!el.cv)return y;
  c=el.cv.getBoundingClientRect();
  return r.top-c.top<c.height/2?Math.max(y,r.bottom-c.top+8):y;
}
/* the numbers came, went or took a second line: the key moves with them */
function bimCdKeySync(){
  var L=A3D.lastRoomLegend&&A3D.lastRoomLegend.box?A3D.lastRoomLegend:A3D.lastLensLegend,sr;
  if(!L||!L.box)return;
  sr=bimSafeViewRect();
  if(Math.abs(L.box[1]-bimCdUnder(sr.y+12))>1)paint();
}
function bimCdUsesOn(){return !(A3D.site&&A3D.site.useColours===false);}
/* a building part's tone for its level's use, or null; keep: this paint's answers, by level */
function bimCdPart(o,keep){
  var k,u,i=o.bim;
  if(!i||!i.building||!/^IFC(WALL|SLAB|ROOF|COVERING)/.test(i.ifcType||'')||!bimCdUsesOn())return null;
  k=(i.level||i.storey||'')+(/^IFCWALL/.test(i.ifcType)?'|w':'|s');
  if(!keep.hasOwnProperty(k)){u=bimLensBuilt(o);u=u?bimUsageById(u):null;keep[k]=u?bimCdPale(u.color,/w$/.test(k)?0.3:0.55):null;}
  return keep[k];
}
/* the key: the uses the design has, when there are two or more: [{col, name, n}] */
function bimCdKey(){
  var by={},L=[];
  if(!bimCdUsesOn())return L;
  A3D.objs.forEach(function(o){
    var u;
    if(o.context||o.made&&A3D.bimModel||!o.usage||bimUsageTarget(o)!=='mass'||!bimLayerShown(o))return;
    u=bimUsageById(o.usage);if(u)by[u.id]=(by[u.id]||0)+1;
  });
  if(A3D.bimModel&&A3D.bimModel.use)(bimBldLevels()||[]).forEach(function(l){var u=bimBldUseOf(A3D.bimModel.use,l.guid);if(u&&bimUsageById(u))by[u]=(by[u]||0)+1;});
  bimUsages().forEach(function(u){if(by[u.id])L.push({col:u.color,name:u.name,n:by[u.id]});});
  return L.length>1?L:[];
}
function bimCdUsesHtml(){
  if(!A3D.bimModel)return '';
  return bimPropRow('Uses on the building','<select data-proplens="uses" aria-label="The building coloured by its uses"><option value="on"'+(bimCdUsesOn()?' selected':'')+'>Shown</option><option value="off"'+(bimCdUsesOn()?'':' selected')+'>Its own colours</option></select>');
}
function bimCdUsesSet(on){
  if(on===bimCdUsesOn())return;
  pushUndo();
  if(!A3D.site||typeof A3D.site!=='object')A3D.site={name:'Site'};
  if(on)delete A3D.site.useColours;else A3D.site.useColours=false;
  refreshProps();paint();saveSoon();
}
/* ---- the streets, over a map ---- */
function bimCdMapOn(){return bimMapSettings().style!=='off'&&!!bimMapOrigin();}
/* the small grid at the origin: a person with nothing drawn has it to go by. It is painted over what is there, so not over a map, nor, on the clean screen, once there is a mass */
function bimCdGrid(){
  var i;
  if(bimCdMapOn())return false;
  if(bimCsClean())for(i=0;i<A3D.objs.length;i++)if(bimFlFtf(A3D.objs[i])>=0)return false;
  return true;
}
/* how much of a street around the site shows: 1 whole, less over a map. lit: it is selected or under the pointer */
function bimCdStreet(o,lit){
  if(!o.context||o.context.kind!=='roads'||lit||bimAwLook()||A3D.presentMode||bimLensSettings().by||!bimCdMapOn())return 1;
  return BIM_CD.street;
}
/* ---- brought into view ---- */
/* the ids framed when any of it is off the drawing or the whole is small on it; true when the view moved */
function bimCdSee(ids){
  var bb=bimWorldBounds(ids),S=bimSafeViewRect(),W=el.cv?el.cv.clientWidth:0,H=el.cv?el.cv.clientHeight:0,V=camVecs(A3D.cam),x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,off=false,k,s,lot,P,b2,n;
  if(!bb||!W)return false;
  for(k=0;k<8;k++){
    s=toScreen([k&1?bb.mx[0]:bb.mn[0],k&2?bb.mx[1]:bb.mn[1],k&4?bb.mx[2]:bb.mn[2]],V,W,H);
    if(!s||!isFinite(s[0]+s[1])||s[0]<0||s[0]>W||s[1]<0||s[1]>H){off=true;continue;}
    x0=Math.min(x0,s[0]);x1=Math.max(x1,s[0]);y0=Math.min(y0,s[1]);y1=Math.max(y1,s[1]);
  }
  if(!off&&Math.max(x1-x0,y1-y0)>=BIM_CD.small*Math.min(S.w,S.h))return false;
  lot=bimZnProperty();P=lot&&bimWorldBounds([lot.id]);
  function size(b){return Math.max(b.mx[0]-b.mn[0],b.mx[2]-b.mn[2]);}
  if(P&&size(P)<=2.5*Math.max(size(bb),bb.mx[1]-bb.mn[1])){   /* with its lot, when that is not much larger */
    b2={mn:[],mx:[]};
    for(n=0;n<3;n++){b2.mn[n]=Math.min(bb.mn[n],P.mn[n]);b2.mx[n]=Math.max(bb.mx[n],P.mx[n]);}
    bb=b2;
  }
  bimFrameBounds(bb);
  return true;
}
window.__acad3dV384='floorlines,colourbyuse,quietstreets,zoomtonew,onecard';
window.__a3dClear=function(id){
  var o=id?objById(id):null,m=o&&meshOf(o),f=o?bimFlFtf(o):-1,V=camVecs(A3D.cam);
  return {key:bimCdKey(),map:bimCdMapOn(),ftf:f,lines:m&&f>0?bimFlLines(m,f).length/6:0,shown:f>0&&bimFlShown(o,f,V,el.cv.clientWidth,el.cv.clientHeight),
    edges:m&&f>=0&&bimFlEdges(m)?bimFlEdges(m).e.length/6:0,street:o?bimCdStreet(o,false):1,part:o?bimCdPart(o,{}):null,card:A3D_SLT.st==='used'?(A3D_SLT.fold?'folded':'open'):A3D_SLT.st};
};
export {
  bimCdGrid, bimCdKey, bimCdKeySync, bimCdPart, bimCdSee, bimCdStreet, bimCdUnder, bimCdUse, bimCdUseColour,
  bimCdUsesHtml, bimCdUsesSet
};
