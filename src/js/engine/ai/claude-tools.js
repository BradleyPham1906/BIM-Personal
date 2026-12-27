import { A3D } from '../core/state.js';
import { objById } from '../core/app-util.js';
import { bimObjOffset, objBBox } from '../drawing/plan-mode-sketch.js';
import { bimIsLocked } from '../bim/import-compliance.js';
import { bimPolyArea } from '../bim/rooms.js';
import { bimDispNum } from '../properties/palette.js';
import { bimUnAreaOr, bimUnFeet, bimUnLenOr } from '../properties/units-project.js';
import {
  BIM_ZN_FIELDS, bimZn, bimZnCalc, bimZnEdit, bimZnHas, bimZnProperty
} from '../site-analysis/zoning-envelope.js';
import {
  BIM_MN_BY, BIM_MN_MAX, bimMnFits, bimMnLand, bimMnList, bimMnLoops, bimMnNewPlan, bimMnOf, bimMnOver,
  bimMnPut, bimMnSet, bimMnStack, bimMnUsage
} from '../site-tools/mass-numbers-run.js';
import { bimProjectLabel } from '../ui/project-tabs.js';
import { bimUsageById, bimUsages } from '../bim/usages-live-areas.js';
import { bimLvGroup } from '../sheets/live-text.js';
import { bimDvFacts } from '../sheets/design-views.js';
import { bimPbOpen } from '../ui/path-bar.js';
import {
  BIM_CL_FT, BIM_CL_LIMITS, BIM_CL_NOPLACE, bimClFit, bimClOver, bimClReadLimits, bimClReadMass, bimClSource,
  bimClSpan, bimClStoreys, bimClText, bimClUse
} from './claude-link.js';
import { bimSgShow3d } from '../ui/step-go.js';

/* claude-tools.js -- V398 (docs/work-orders/v398/SPEC.md): the four things Claude can do in the open project. bimClRead gives the project as
   plain data; bimClPlan works one change out without making it: {A: what the card shows, go: makes it, one undo step, at: [rings to draw]} or
   {error}. The person's press runs go (claude-link-run.js). The changes are the app's own: the zoning record's one step, the mass drawn and
   the storeys set as the path's cards do. */
function bimClLen(v){return bimUnLenOr(v,bimDispNum(v,2)+' m');}
function bimClArea(v){return bimUnAreaOr(v,bimLvGroup(bimDispNum(v,0))+' m\u00b2');}
function bimClRound(v,n){var k=Math.pow(10,n);return v===null||v===undefined||!isFinite(v)?null:Math.round(v*k)/k;}
/* a length and an area in the project's unit, for Claude */
function bimClL(v){return v===null||v===undefined?null:bimClRound(bimUnFeet()?v/BIM_CL_FT:v,2);}
function bimClA(v){return v===null||v===undefined?null:bimClRound(bimUnFeet()?v/BIM_CL_FT/BIM_CL_FT:v,bimUnFeet()?0:1);}
/* ---- read ---- */
function bimClLimitsNow(){
  var z=bimZnHas()?bimZn():null,out={},k,D,v;
  if(!z)return null;
  for(k in BIM_CL_LIMITS){
    D=BIM_CL_LIMITS[k];v=z[D[1]];
    out[k]=v===undefined||v===null||v===''?null:D[2]==='len'?bimClL(v):bimClRound(v,3);
  }
  out.district=z.district||null;out.source=z.source||null;
  return out;
}
function bimClMassNow(o){
  var M=bimMnOf(o),u=o.usage?bimUsageById(o.usage):null,b=objBBox(o),up=bimMnStack(o,true);
  return {id:o.id,name:o.name||'Mass',use:u?u.name:null,storeys:M.n,storey_height:bimClL(M.ftf),height:bimClL(M.h),base_above_ground:bimClL(b.mn[1]-bimDvFacts().ground),
    floor_area:bimClA(M.gfa),footprint:bimClA(M.m.GBA/Math.max(1,M.n)),stands_on:up.map(function(x){return x.id;}),storeys_can_change:M.straight};
}
/* the outline a building may have at the ground: its size along the front and back from it */
function bimClYard(h){
  var P=bimZnProperty(),L,R,S;
  if(!P)return null;
  L=bimMnLand(P,bimZn(),bimZnCalc());
  R=L.front?L.plate(h||0.01):[];
  if(!R||R.length<3)return null;
  S=bimClSpan(R,L.front.n);
  return {ring:R,n:L.front.n,w:S.w,d:S.d,area:Math.abs(bimPolyArea(R)),y:(P.y||0)+bimObjOffset(P)[1]};
}
function bimClRead(){
  var F=bimDvFacts(),y=bimClYard(0),a=A3D.site&&A3D.site.address;
  return {project:bimProjectLabel(),units:bimUnFeet()?'ft':'m',area_units:bimUnFeet()?'sq ft':'m2',address:a||null,
    lot:F.site?{area:bimClA(F.site),inside_setbacks:y?{width:bimClL(y.w),depth:bimClL(y.d),area:bimClA(y.area)}:null}:null,
    limits:bimClLimitsNow(),masses:bimMnList().slice(0,200).map(bimClMassNow),
    totals:{floor_area:bimClA(F.gfa),floor_area_allowed:bimClA(F.gfaMax),floor_area_ratio:F.gfa&&F.site?bimClRound(F.gfa/F.site,3):null,height:bimClL(F.height),storeys:F.storeys,
      coverage_percent:F.cover&&F.site?bimClRound(100*F.cover/F.site,1):null,homes:F.units},
    uses:bimUsages().map(function(u){return {name:u.name,storey_height:bimClL(u.ftf>0?u.ftf:3)};}),
    app_has_no_place_for:BIM_CL_NOPLACE};
}
/* ---- one change, worked out ---- */
function bimClShow(r,v){
  var t;
  if(v===null||v===undefined||v===''||v===0&&r.kind!=='len')return '';
  if(r.kind!=='len')return r.kind==='pct'?bimClRound(v,2)+'%':String(bimClRound(v,3));
  t=bimClLen(v);
  return t;
}
/* now and next in the project's unit; what Claude gave beside it when that was in the other */
function bimClRowText(r,units){
  var z=bimZnHas()?bimZn():{},next=bimClShow(r,r.v);
  return {now:bimClShow(r,z[r.k]),next:next,given:r.kind==='len'&&(units==='ft')!==bimUnFeet()?' ('+r.given+' '+units+')':''};
}
function bimClPlanLimits(a){
  var A=bimClReadLimits(a,BIM_ZN_FIELDS);
  if(A.error)return A;
  A.kind='limits';A.title='Claude suggests these limits';
  return {A:A,go:function(){
    var L=A.rows.filter(function(r){return !r.off;}),z=bimZn(),kept=false,k,D;
    if(!L.length)return {error:'none'};
    for(k in BIM_CL_LIMITS){D=BIM_CL_LIMITS[k];if(z[D[1]]&&!L.some(function(r){return r.k===D[1];}))kept=true;}
    bimZnEdit(function(){
      z.source=bimClSource(z.source,A.source,kept);
      if(A.district)z.district=A.district;
      L.forEach(function(r){z[r.k]=r.v;});
    });
    return {used:L.map(function(r){return r.what;}),not_used:A.rows.filter(function(r){return r.off;}).map(function(r){return r.what;}),limits:bimClLimitsNow()};
  }};
}
function bimClPlanMass(a){
  var q=bimClReadMass(a,BIM_MN_MAX),z=bimZnHas()?bimZn():{},F=bimDvFacts(),L=bimMnList(),u,p,Y,r,ring,y=0,ftf,g,area,h,k=1,name,first=!L.length,lines;
  if(q.error)return q;
  u=q.use?bimClUse(q.use,bimUsages()):bimMnUsage(z);
  if(q.use&&!u)return {error:'"'+q.use+'" is not a use of this project. It has: '+bimUsages().map(function(x){return x.name;}).join(', ')+'.'};
  ftf=u&&u.ftf>0?u.ftf:3;g=u&&u.gfa>0?u.gfa:1;h=q.n*ftf;
  if(q.w){
    Y=bimClYard(h);
    if(bimZnProperty()&&!Y)return {error:'The setbacks leave no room on this lot at that height.'};
    if(Y){
      r=bimClFit(Y.ring,Y.n,q.w,q.d,function(P){return L.some(function(o){return bimMnLoops(o,objBBox(o).mn[1]+0.01).some(function(Q){return bimMnOver(P,Q)||bimMnOver(Q,P);});});});
      if(!r.ring)return {error:(r.why==='full'?'It fits inside the setbacks, but the masses already there are in the way.':'A footprint of '+bimClLen(q.w)+' by '+bimClLen(q.d)+' does not fit inside the setbacks.')+
        ' The room inside them is '+bimClLen(Y.w)+' along the front by '+bimClLen(Y.d)+' back, '+bimClArea(Y.area)+' in all.'};
      ring=r.ring;y=Y.y;
    }else{
      k=0;L.forEach(function(o){k=Math.max(k,objBBox(o).mx[0]);});
      k=L.length?k+3:-q.w/2;ring=[[k,-q.d/2],[k+q.w,-q.d/2],[k+q.w,q.d/2],[k,q.d/2]];k=1;
    }
  }else{
    p=bimMnNewPlan(u);
    if(!p)return {error:'There is no room left on the lot for another mass.'};
    ring=p.ring;y=p.y;
  }
  area=Math.abs(bimPolyArea(ring));
  name=q.name;
  while(!name||A3D.objs.some(function(x){return x.name===name;}))name=(q.name||'Mass')+' '+(k++);
  lines=[q.n+(q.n===1?' storey':' storeys')+(u?' of '+u.name:'')+', '+bimClLen(h)+' high',(q.w?bimClLen(q.w)+' by '+bimClLen(q.d)+', ':'')+bimClArea(area)+' a floor, '+bimClArea(area*q.n*g)+' of floor in all'];
  if(!bimZnProperty())lines.push('The project has no lot yet, so it stands at the middle of the drawing');
  return {at:{ring:ring,y:y,h:h},A:{kind:'place',title:'Claude suggests a new mass, '+name,lines:lines,
    over:bimClOver({height:y-F.ground+h,storeys:q.n,gfa:(F.gfa||0)+area*q.n*g,cover:(F.cover||0)+area},{heightMax:F.heightMax,storeysMax:z.maxStoreys,gfaMax:F.gfaMax,coverMax:z.cover>0&&F.site?F.site*z.cover/100:0},bimClLen,bimClArea)},
    go:function(){
      var ids=bimMnPut([{name:name,ring:ring,y:y,h:h,u:u}]);
      if(first)bimSgShow3d(ids);
      bimPbOpen('');   /* the path's card stays away: the person asked in Claude, and looks at the building */
      return {mass:bimClMassNow(objById(ids[0]))};
    }};
}
function bimClPlanStoreys(a){
  var L=bimMnList(),id=bimClText(a&&a.mass,80),o=L.filter(function(x){return x.id===id;}),M,up,fits,over=[],n=a&&a.storeys;
  if(!o.length)o=L.filter(function(x){return String(x.name).toLowerCase()===id.toLowerCase();});
  if(!o.length)return {error:'There is no mass "'+id+'". Read the project for the ids it has now.'};
  if(o.length>1)return {error:o.length+' masses have the name "'+id+'". Use the id.'};
  if(!bimClStoreys(n,BIM_MN_MAX))return {error:'storeys is a whole number from 1 to '+BIM_MN_MAX+'.'};
  o=o[0];M=bimMnOf(o);
  if(!M.straight)return {error:'This shape is not straight up, so its storeys follow its height.'};
  if(bimIsLocked(o))return {error:'The person has locked this mass.'};
  if(Math.abs(n*M.ftf-M.h)<1e-6)return {error:'It has '+n+' already.'};
  up=bimMnStack(o,false);fits=bimMnFits(o);
  if(fits.n!==null&&n>fits.n)over.push(fits.n<1?'nothing more fits under '+BIM_MN_BY[fits.by]:fits.n+(fits.n===1?' storey fits':' storeys fit')+' under '+BIM_MN_BY[fits.by]);
  return {at:{of:o,h:n*M.ftf},A:{kind:'storeys',title:'Claude suggests '+n+(n===1?' storey':' storeys')+' for '+bimClText(o.name||'Mass',60),over:over,
    lines:[M.n+' now, '+bimClLen(M.h)+' high',n+' then, '+bimClLen(n*M.ftf)+' high, '+bimClArea(M.gfa/M.n*n)+' of floor'].concat(up.length?[up.length+(up.length===1?' mass that stands on it moves':' masses that stand on it move')+' with it']:[])},
    go:function(){
      return bimMnSet(o.id,n,'claude'+Date.now(),true).then(function(ok){return ok?{mass:bimClMassNow(objById(o.id))}:{error:'The app did not take it.'};});
    }};
}
var BIM_CL_DO={suggest_limits:bimClPlanLimits,place_mass:bimClPlanMass,set_storeys:bimClPlanStoreys};
function bimClPlan(name,args){return Object.prototype.hasOwnProperty.call(BIM_CL_DO,name)?BIM_CL_DO[name](args||{}):{error:'The app does not know "'+bimClText(name,40)+'".'};}
/* the shape a change would make, as rings low and high, in the model's metres */
function bimClRings(at){
  var o=at&&at.of,b;
  if(!at)return [];
  if(!o)return [{ring:at.ring,y0:at.y,y1:at.y+at.h}];
  b=objBBox(o);
  return bimMnLoops(o,b.mn[1]+0.01).map(function(R){return {ring:R,y0:b.mn[1],y1:b.mn[1]+at.h};});
}
export { bimClPlan, bimClRead, bimClRings, bimClRowText };
