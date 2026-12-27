import { A3D } from '../core/state.js';
import { objBBox, pushUndo, setUndoSuspend, undoSuspend } from '../drawing/plan-mode-sketch.js';
import { bimIsLocked } from '../bim/import-compliance.js';
import { bimIntBuilding } from '../bim/interiors-model.js';
import { bimUnFeet } from '../properties/units-project.js';
import { bimMnList, bimMnOf } from '../site-tools/mass-numbers-run.js';
import { bimMassToBuilding } from '../site-tools/mass-building-run.js';
import { bimBldLevels, bimBldValid } from '../bim/bim-model.js';
import { bimFcAll, bimFcStorey, bimTwOthers } from '../editing/floor-copy.js';
import { bimLevelAreas } from '../views/schedules.js';
import { BIM_ST, bimStMore, bimStMoves, bimStOf } from '../bim/storeys.js';
import { bimSpLevel } from '../bim/storey-plan.js';
import { bimStAdd, bimStAll, bimStDrop, bimStHeight, bimStMake } from '../bim/storeys-run.js';
import { bimRtBox } from '../bim/room-table-run.js';
import { bimDvHeld } from '../sheets/design-views.js';
import { BIM_CL_FT, bimClText } from './claude-link.js';
import { bimClAreaIn, bimClStorey } from './claude-program.js';
import { bimClArea, bimClL, bimClLen, bimClOne, bimClRings } from './claude-tools.js';

/* claude-building.js -- V399 (docs/work-orders/v399/SPEC.md): the Building step for Claude: the storeys read, one copied whole to others, added,
   made higher or taken away, and the masses made into a building. The changes are the storeys list's own (bim/storeys-run.js), the floor copy's
   (editing/floor-copy.js) and Make Building's (site-tools/mass-building-run.js), one undo step each. */
var BIM_CLB_KIND={wall:'walls',column:'columns',door:'doors',window:'windows',slab:'slabs'};
function bimClbOn(id){return A3D.objs.filter(function(o){return bimSpLevel(o)===id&&o.t!=='roomtag';});}
/* what stands on a storey: {walls: 4, rooms: 2, other: 1} */
function bimClbHolds(id){
  var n={};
  bimClbOn(id).forEach(function(o){
    var k=o.t==='room'?'rooms':BIM_CLB_KIND[o.bim&&o.bim.type]||'other';
    if(o.t==='opening')return;
    n[k]=(n[k]||0)+1;
    A3D.objs.forEach(function(x){if(x.t==='opening'&&x.bim&&x.bim.hostWallId===o.id){k=BIM_CLB_KIND[x.bim.type]||'other';n[k]=(n[k]||0)+1;}});   /* a door is on its wall's storey, and goes with it */
  });
  return n;
}
function bimClbSay(n){
  var out=[],k;
  for(k in n)out.push(n[k]+' '+(k==='other'?n[k]===1?'other thing':'other things':n[k]===1?k.slice(0,-1):k));
  return out.join(', ');
}
function bimClBuilding(){
  var b=bimIntBuilding(),L=b?bimStOf(A3D.levels,b.id):[],made=bimDvHeld()?null:bimBldLevels();
  return {units:bimUnFeet()?'ft':'m',area_units:bimUnFeet()?'sq ft':'m2',building:b?b.name:null,
    storeys:L.map(function(l){
      var a=bimLevelAreas(l.id),h=bimClbHolds(l.id);
      return {name:l.name,floor_level:bimClL(l.elev),height:bimClL(l.height),floor_area:a.gross?bimClAreaIn(a.gross):null,room_area:a.net?bimClAreaIn(a.net):null,holds:h,linked_copies:bimClbOn(l.id).filter(function(o){return bimTwOthers(o).length>0;}).length};
    }),
    made_from_masses:made&&made.length?{storeys:made.length,note:'This building was made from masses. Its walls and floors are changed in the app itself, not with these tools.'}:null,
    masses_not_yet_a_building:bimMnList().filter(function(o){return !o.made;}).map(function(o){return {id:o.id,name:o.name||'Mass',storeys:bimMnOf(o).n};})};
}
/* a storey's outline, for the drawing: the box round what stands on it */
function bimClbBox(id){
  var b=null;
  bimClbOn(id).forEach(function(o){
    var q=o.t==='room'?bimRtBox(o):objBBox(o);
    if(q&&isFinite(q.mn[0]))b=b?[Math.min(b[0],q.mn[0]),Math.min(b[1],q.mn[2]),Math.max(b[2],q.mx[0]),Math.max(b[3],q.mx[2])]:[q.mn[0],q.mn[2],q.mx[0],q.mx[2]];
  });
  return b?[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]]:null;
}
function bimClbHigh(h){return !(h>=BIM_ST.low&&h<=BIM_ST.high)?'A storey is from '+bimClLen(BIM_ST.low)+' to '+bimClLen(BIM_ST.high)+' high.':'';}
function bimClPlanCopy(a){
  var b=bimIntBuilding(),f,T=[],L=(a&&a.to)||[],more=(a&&a.new_storeys)||0,i,s,h,N,ring,lines,locked,linked=a&&a.linked!==false,clear=!!(a&&a.replace),full;
  if(!b)return {error:'There is no building.'};
  if(!bimClText(a&&a.storey,60))return {error:'Say which storey to copy.'};
  f=bimClStorey(a.storey,b);if(f.error)return f;f=f.l;
  h=bimClbHolds(f.id);
  if(!bimFcAll(f.id).length)return {error:'Nothing on '+f.name+' can be copied.'};
  for(i=0;i<L.length;i++){
    if(!bimClText(L[i],60))return {error:'A storey in "to" has no name.'};
    s=bimClStorey(L[i],b);if(s.error)return s;
    if(s.l===f)return {error:f.name+' cannot be copied to itself.'};
    if(T.indexOf(s.l)<0)T.push(s.l);
  }
  if(!(more===Math.round(more)&&more>=0&&more<=60))return {error:'new_storeys is a whole number from 0 to 60.'};
  if(!(T.length+more))return {error:'Say where to: storeys there are, new ones on top, or both.'};
  if(clear){
    locked=T.filter(function(t){return bimClbOn(t.id).some(bimIsLocked);});
    if(locked.length)return {error:'Something on '+locked[0].name+' is locked by the person, so it cannot be replaced.'};
  }
  N=bimStMore(A3D.levels,b.id,more,f.height,false);ring=bimClbBox(f.id);
  full=T.filter(function(t){return bimClbOn(t.id).length;});
  lines=[bimClbSay(h)+' on '+f.name,'Copied to '+T.map(function(t){return t.name;}).concat(N.map(function(n){return n.name+' (new)';})).join(', ')];
  full.forEach(function(t){lines.push((clear?'Taken out first: ':'Stays there too: ')+bimClbSay(bimClbHolds(t.id))+' on '+t.name);});
  lines.push(linked?'Linked: a change to one floor changes the others':'Each floor is changed on its own');
  return {at:{list:ring?T.map(function(t){return {ring:ring,y0:t.elev,y1:t.elev+t.height};}).concat(N.map(function(n){return {ring:ring,y0:n.elev,y1:n.elev+n.height};})):[]},
    A:{kind:'copy',title:'Claude suggests copying '+f.name+' to '+(T.length+more)+(T.length+more===1?' storey':' storeys'),lines:lines,over:[]},
    go:function(){
      var held,out;
      pushUndo();held=undoSuspend;setUndoSuspend(true);
      try{
        N=bimStMake(N,b.id);
        out=bimFcStorey(f,T.concat(N),linked,clear);
      }finally{setUndoSuspend(held);}
      bimStAll();
      return {copied:out.length,to:T.concat(N).map(function(t){return t.name;}),linked:linked};
    }};
}
function bimClPlanAdd(a){
  var b=bimIntBuilding(),u=a&&a.units==='ft'?BIM_CL_FT:a&&a.units==='m'?1:0,n=a&&a.count,h,S,N,down=!!(a&&a.under),bad;
  if(!b)return {error:'There is no building.'};
  if(!u)return {error:'Say units: "ft" or "m".'};
  if(!(n===Math.round(n)&&n>=1&&n<=60))return {error:'count is a whole number from 1 to 60.'};
  S=bimStOf(A3D.levels,b.id);h=a.height?a.height*u:S.length?S[S.length-1].height:3;
  bad=bimClbHigh(h);if(bad)return {error:bad};
  N=bimStMore(A3D.levels,b.id,n,h,down);
  return {A:{kind:'add',title:'Claude suggests '+n+(n===1?' new storey':' new storeys')+(down?' under the building':' on top'),over:[],
    lines:[N.map(function(x){return x.name;}).join(', '),bimClLen(h)+(n===1?' high':' high each'),'Empty until something is drawn or copied there']},
    go:function(){return bimStAdd(b.id,n,h,down)?{added:N.map(function(x){return x.name;})}:{error:'The app did not take it.'};}};
}
function bimClPlanHigh(a){
  var b=bimIntBuilding(),u=a&&a.units==='ft'?BIM_CL_FT:a&&a.units==='m'?1:0,l,h,k,bad;
  if(!b)return {error:'There is no building.'};
  if(!u)return {error:'Say units: "ft" or "m".'};
  if(!bimClText(a.storey,60))return {error:'Say which storey.'};
  l=bimClStorey(a.storey,b);if(l.error)return l;l=l.l;
  h=a.height*u;bad=bimClbHigh(h);if(bad)return {error:bad};
  if(Math.abs(l.height-h)<1e-6)return {error:l.name+' is that high already.'};
  k=Object.keys(bimStMoves(A3D.levels,l.id,h)).length;
  return {A:{kind:'high',title:'Claude suggests another height for '+l.name,over:[],lines:[bimClLen(l.height)+' now, '+bimClLen(h)+' then','Walls and columns that fill the storey follow']
    .concat(k?[k+(k===1?' other storey moves':' other storeys move')+' with it']:[])},
    go:function(){return bimStHeight(l.id,h)?{storey:l.name,height:bimClL(l.height)}:{error:'The app did not take it.'};}};
}
function bimClPlanLess(a){
  var b=bimIntBuilding(),l,n;
  if(!b)return {error:'There is no building.'};
  if(!bimClText(a&&a.storey,60))return {error:'Say which storey.'};
  l=bimClStorey(a.storey,b);if(l.error)return l;l=l.l;
  if(bimStOf(A3D.levels,b.id).length<2)return {error:'One storey must stay.'};
  if(bimClbOn(l.id).some(bimIsLocked))return {error:'Something on '+l.name+' is locked by the person.'};
  n=bimClbOn(l.id).length;
  return {A:{kind:'remove',title:'Claude suggests taking '+l.name+' away',over:[],lines:[n?'With what is on it: '+bimClbSay(bimClbHolds(l.id)):'Nothing is on it']},
    go:function(){bimStDrop(l.id,true);return {taken_away:l.name};}};
}
function bimClPlanBuild(a){
  var L=bimMnList().filter(function(o){return !o.made;}),want=(a&&a.masses)||[],M=[],i,o,n=0,g=0,add=bimBldValid(A3D.bimModel);
  if(!L.length)return {error:'There is no mass to make a building from.'};
  for(i=0;i<want.length;i++){o=bimClOne(want[i]);if(o.error)return o;if(o.o.made)return {error:(o.o.name||'That mass')+' is a building already.'};if(M.indexOf(o.o)<0)M.push(o.o);}
  if(!M.length)M=L;
  M.forEach(function(x){var m=bimMnOf(x);n=Math.max(n,m.n);g+=m.gfa;});
  return {at:{list:M.reduce(function(s,x){return s.concat(bimClRings({of:x,h:bimMnOf(x).h}));},[])},A:{kind:'building',title:'Claude suggests making '+(M.length===1?bimClText(M[0].name||'the mass',60):M.length+' masses')+' into a building',over:[],
    lines:['Levels, outer walls, floors and flat roofs, from the mass'+(M.length===1?'':'es')+' as '+(M.length===1?'it is':'they are'),(M.length===1?n+(n===1?' storey, ':' storeys, '):'')+bimClArea(g)+' of floor','The mass'+(M.length===1?' is':'es are')+' kept, hidden']
      .concat(add?['Added to the building that is there']:[])},
    go:function(){return bimMassToBuilding(M.map(function(x){return x.id;})).then(function(r){return r.error?{error:r.said||'the building could not be made.'}:{floors:r.floors,walls:r.walls,floor_area:bimClAreaIn(r.area)};});}};
}
export { bimClBuilding, bimClPlanAdd, bimClPlanBuild, bimClPlanCopy, bimClPlanHigh, bimClPlanLess };
