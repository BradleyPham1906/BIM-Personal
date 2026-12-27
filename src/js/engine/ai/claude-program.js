import { A3D } from '../core/state.js';
import { bimIntBuilding } from '../bim/interiors-model.js';
import { bimUnFeet } from '../properties/units-project.js';
import { bimLevelById } from '../views/schedules.js';
import { bimStOf } from '../bim/storeys.js';
import { BIM_RT_FT2, bimRtKey } from '../bim/room-table.js';
import {
  bimRtA, bimRtDev, bimRtIsOpen, bimRtMake, bimRtNow, bimRtOpen, bimRtPut, bimRtShow, bimRtUnit, bimRtWhere,
  bimRtWhole
} from '../bim/room-table-run.js';
import { bimClText } from './claude-link.js';
import { bimClReadRooms } from './claude-rooms.js';
import { bimClRound } from './claude-tools.js';

/* claude-program.js -- V399 (docs/work-orders/v399/SPEC.md): the Program step for Claude: the room table read, the brief's lines suggested, the
   missing rooms made. The changes are the room table's own (bim/room-table-run.js), one undo step each. */
function bimClAreaIn(v){return v===null||v===undefined?null:bimClRound(bimUnFeet()?v/BIM_RT_FT2:v,bimUnFeet()?0:1);}
function bimClAreaSay(v){return bimRtA(v)+' '+bimRtUnit();}
function bimClStoreyNames(){var b=bimIntBuilding();return b?bimStOf(A3D.levels,b.id).map(function(l){return l.name;}):[];}
function bimClProgram(){
  var T=bimRtNow(true),b=bimIntBuilding(),l=bimLevelById(A3D.activeLevel);
  return {area_units:bimUnFeet()?'sq ft':'m2',building:b?b.name:null,storeys:bimClStoreyNames(),storey_in_use:l?l.name:null,allowed_difference_percent:bimClRound(100*bimRtDev(),1),
    rooms:T.rows.slice(0,300).map(function(r){
      return {name:r.name,department:r.dept||null,asked_for:r.item?{count:r.count,area_each:bimClAreaIn(r.each)}:null,in_model:{count:r.n,area_each:bimClAreaIn(r.avg),area:bimClAreaIn(r.have)},area_is:r.f||(r.ask?'within':null)};
    }),
    departments:T.depts.map(function(d){return {name:d.name||null,asked_for:bimClAreaIn(d.ask),in_model:bimClAreaIn(d.have),area_is:d.f||(d.ask?'within':null)};}),
    totals:{asked_for:bimClAreaIn(T.ask),in_model:bimClAreaIn(T.have)},rooms_still_to_make:T.short};
}
function bimClPlanRooms(a){
  var A=bimClReadRooms(a),T,i,r,q;
  if(A.error)return A;
  T=bimRtNow(true);
  for(i=0;i<A.rows.length;i++){
    r=A.rows[i];q=T.rows.filter(function(x){return x.item&&x.key===r.what;})[0];
    if(r.out&&!q)return {error:'There is no line "'+r.name+'" in the program to take out.'};
    r.now=q?{count:q.count,area:q.each,dept:q.dept}:null;
    if(!r.out&&q){if(!r.dept)r.dept=q.dept;if(!r.area)r.area=q.each;}   /* what the brief leaves out stays as it is */
  }
  A.rows=A.rows.filter(function(x){return !x.out;}).sort(function(x,y){var p=bimRtKey(x.dept),q=bimRtKey(y.dept);return p===q?0:!p?1:!q?-1:p<q?-1:1;}).concat(A.rows.filter(function(x){return x.out;}));
  A.kind='rooms';A.title='Claude suggests this program';A.did='The program, from '+A.source;
  return {A:A,go:function(){
    var L=A.rows.filter(function(x){return !x.off;}),X=L.filter(function(x){return x.out;}),N=L.filter(function(x){return !x.out;}),n;
    if(!bimRtPut(N.map(function(x){return {use:x.name,area:x.area,count:x.count,group:x.dept};}),X.map(function(x){return x.what;})))return {error:'The app did not take it.'};
    if(!bimRtIsOpen())bimRtOpen(true);
    n=bimClProgram();
    return {used:L.length,not_used:A.rows.filter(function(x){return x.off;}).map(function(x){return x.name;}),asked_for:n.totals.asked_for,area_units:n.area_units,rooms_still_to_make:n.rooms_still_to_make};
  }};
}
/* the storey a name means: {l} or {error}; the one in use without a name */
function bimClStorey(name,b){
  var n=bimClText(name,60).toLowerCase(),L=bimStOf(A3D.levels,b.id),l;
  if(!n){l=bimLevelById(A3D.activeLevel);return l&&l.buildingId===b.id?{l:l}:L[0]?{l:L[0]}:{error:'The building has no storey yet.'};}
  l=L.filter(function(x){return x.name.toLowerCase()===n;})[0];
  return l?{l:l}:{error:'There is no storey "'+bimClText(name,60)+'". There '+(L.length===1?'is ':'are ')+L.map(function(x){return x.name;}).join(', ')+'.'};
}
function bimClPlanMake(a){
  var b=bimIntBuilding(),T,s,L=[],want=a&&a.rooms||[],i,r,n,none=[],P,area=0;
  if(!b)return {error:'There is no building.'};
  s=bimClStorey(a&&a.storey,b);
  if(s.error)return s;
  T=bimRtNow(true);
  for(i=0;i<want.length;i++){
    n=bimRtKey(bimClText(want[i],60));r=T.rows.filter(function(x){return x.key===n;})[0];
    if(!r||!r.item)return {error:'There is no line "'+bimClText(want[i],60)+'" in the program. Put it in with suggest_rooms first.'};
    if(L.indexOf(r)<0)L.push(r);
  }
  L=(want.length?L:T.rows).filter(function(x){return x.count>x.n;});
  if(!L.length)return {error:want.length?'Those rooms are all in the model already.':'No room is missing: the model has as many as the program asks for.'};
  none=L.filter(function(x){return !(x.each||x.avg);}).map(function(x){return x.name;});
  if(none.length)return {error:'No area is given for '+none.join(', ')+'. Put one in with suggest_rooms first.'};
  L=L.map(function(x){return {r:x,n:x.count-x.n};});
  P=bimRtWhere(L,s.l);
  if(P.error)return P;
  L.forEach(function(x){area+=x.n*(x.r.each||x.r.avg);});
  return {at:{list:P.P.map(function(R){return {ring:R,y0:s.l.elev,y1:s.l.elev+(s.l.height||3)};})},A:{kind:'make',title:'Claude suggests making '+P.P.length+(P.P.length===1?' room':' rooms'),over:[],
    lines:L.slice(0,12).map(function(x){return x.n+' \u00d7 '+x.r.name+', '+bimClAreaSay(x.r.each||x.r.avg)+(x.n===1?'':' each');}).concat(L.length>12?['and '+(L.length-12)+' more kinds']:[],
      [bimClAreaSay(area)+' in all, on '+s.l.name+', beside the building: drag them into place'])},
    go:function(){
      if(!bimRtMake(L,s.l))return {error:'The app did not take it.'};
      if(bimRtWhole())bimRtShow(A3D.selSet.slice());   /* the drawing comes out from behind the table */
      return {made:P.P.length,storey:s.l.name,rooms_still_to_make:bimRtNow(true).short};
    }};
}
export { bimClAreaIn, bimClPlanMake, bimClPlanRooms, bimClProgram, bimClStorey };
