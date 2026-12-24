

  /* ================= __acad3dV364: The building's floor areas by usage, the pure part =================
     docs/research/research-mass-to-building.md and docs/work-orders/v364/SPEC.md. BimCraft's level outlines as areas, the building's usage by level, the levels grouped by usage. Each function is a work order,
     added below as it is built; none uses another file's names. */
/* BimCraft's levels (mm) and their loops (mm2, the same order) as areas in m2, lowest level first */
function bimBldLevelAreas(levels,loops){
  var out=[],i,L,l;
  function num(v){return typeof v==='number'&&isFinite(v)?v:0;}
  function sum(A){var t=0,n=0,j,a;if(Array.isArray(A))for(j=0;j<A.length;j++){a=A[j]&&num(A[j].area);if(a>0){t+=a;n++;}}return {t:Math.round(t/1e6*1e4)/1e4,n:n};}
  if(!Array.isArray(levels))return out;
  for(i=0;i<levels.length;i++){
    L=levels[i];if(!L||typeof L.guid!=='string'||!L.guid)continue;
    l=(Array.isArray(loops)&&loops[i])||{};
    var g=sum(l.outlines),r=sum(l.rooms);
    out.push({guid:L.guid,name:typeof L.name==='string'?L.name:'',elev:num(L.elevation)/1000,h:num(L.height)/1000,gross:g.t,net:r.t,rooms:r.n,k:i});
  }
  out.sort(function(a,b){return a.elev-b.elev||a.k-b.k;});
  out.forEach(function(o){delete o.k;});
  return out;
}
/* a level's usage: its own, even none (''), else the building's */
function bimBldUseOf(use,guid){
  var lv=use&&typeof use==='object'?use.lv:null;
  if(lv&&typeof lv==='object'&&Object.prototype.hasOwnProperty.call(lv,guid)&&typeof lv[guid]==='string')return lv[guid];
  return use&&typeof use.all==='string'?use.all:'';
}
/* a new usage record: guid '' sets the building and clears its levels; id null gives a level back to the building */
function bimBldUseSet(use,guid,id){
  var out={all:use&&typeof use.all==='string'?use.all:'',lv:{}},k,lv=use&&use.lv;
  if(!guid){out.all=typeof id==='string'?id:'';return out;}
  if(lv&&typeof lv==='object')for(k in lv)if(Object.prototype.hasOwnProperty.call(lv,k)&&typeof lv[k]==='string')out.lv[k]=lv[k];
  if(typeof id==='string')out.lv[guid]=id;else delete out.lv[guid];
  return out;
}
/* the measured levels by usage, one group a usage, so units are counted once over all its floors */
function bimBldUseGroups(levels,use){
  var out=[],by={},i,L,u,g;
  if(!Array.isArray(levels))return out;
  for(i=0;i<levels.length;i++){
    L=levels[i];if(!L||!(L.gross>0))continue;
    u=bimBldUseOf(use,L.guid);if(!u)continue;
    g=Object.prototype.hasOwnProperty.call(by,u)?by[u]:null;
    if(!g){g=by[u]={usage:u,floors:[],GBA:0,net:0,levels:0,height:0,footprint:L.gross};out.push(g);}
    g.floors.push({guid:L.guid,name:L.name,elev:L.elev,gba:L.gross});g.GBA+=L.gross;g.net+=L.net>0?L.net:0;g.levels++;g.height+=L.h>0?L.h:0;
  }
  return out;
}
export { bimBldLevelAreas, bimBldUseGroups, bimBldUseOf, bimBldUseSet };
