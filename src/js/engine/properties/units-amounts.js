import { A3D } from '../core/state.js';
import { bimDispNum, bimPropText } from './palette.js';
import { bimUnFeet, bimUnFresh } from './units-project.js';
import { BIM_USAGE_DEFAULTS } from '../bim/usages-live-areas.js';

/* units-amounts.js -- V402 (docs/work-orders/v402/SPEC.md): what units-project.js does for lengths and areas, for volumes, masses, densities and
   the schedules; and the storeys a project in feet starts with. In a metric project each gives back what it was handed. The model stays in metres. */
/* a unit as it is written -> what it is in feet: [times, the unit]. Concrete and earth are in cubic yards, as they are ordered */
var BIM_UN_US={'m':[1/0.3048,'ft'],'m\u00b2':[1/(0.3048*0.3048),'ft\u00b2'],'m\u00b3':[1/Math.pow(0.9144,3),'yd\u00b3'],'kg':[1/0.45359237,'lb'],'kg/m\u00b3':[Math.pow(0.3048,3)/0.45359237,'lb/ft\u00b3']};
/* {label, k}: a label that ends in its unit, and what its value is multiplied by. feet: whether the project is in feet. Pure. */
function bimUnLabelled(label,feet){
  var s=String(label),m=/^(.*) \(([^()]+)\)$/.exec(s),u=feet&&m?BIM_UN_US[m[2]]:null;
  if(!u)return {label:s,k:1};
  if(m[2]==='m\u00b3'&&/^Volume/.test(s))return {label:m[1]+' (ft\u00b3)',k:27*u[0]};
  return {label:m[1]+' ('+u[1]+')',k:u[0]};
}
/* a row of Properties: a quantity whose label ends in its metric unit */
function bimUnQtyRow(label,v,dp){
  var q=bimUnLabelled(label,bimUnFeet());
  return bimPropText(q.label,bimDispNum(v===null||v===undefined?v:v*q.k,dp));
}
/* the same in a sentence: 12.5 m3 */
function bimUnQty(v,unit,dp){
  var u=bimUnFeet()?BIM_UN_US[unit]:null;
  return (v*(u?u[0]:1)).toFixed(dp)+' '+(u?u[1]:unit);
}
/* a number typed in a table, kept in metres or square metres: what is shown, and what is meant by what was typed. As it is in a metric project. */
function bimUnShow(v,unit){return bimUnFeet()&&typeof v==='number'?Math.round(v*BIM_UN_US[unit][0]*100)/100:v;}
function bimUnMean(v,unit){return bimUnFeet()&&typeof v==='number'?v/BIM_UN_US[unit][0]:v;}
function bimUnWord(unit){return bimUnFeet()?BIM_UN_US[unit][1]:unit;}
/* a schedule as the project writes it: {cols, rows} for its columns and rows, which stay as they are */
function bimUnSched(cols,rows){
  if(!bimUnFeet())return {cols:cols,rows:rows};
  var Q=cols.map(function(c){return bimUnLabelled(c.label,true);});
  return {cols:cols.map(function(c,i){return {key:c.key,label:Q[i].label,fmt:c.fmt};}),
    rows:rows.map(function(r){var o={};cols.forEach(function(c,i){var v=r[c.key];o[c.key]=typeof v==='number'&&Q[i].k!==1?v*Q[i].k:v;});return o;})};
}
/* ---- the heights a project starts with ---- */
/* a metric storey as feet are built: to 6 inches, a tall one to 5 feet. Metres. Pure. */
function bimUnStd(m){var s=m>6?1.524:0.1524;return Math.round(Math.max(1,Math.round(m/s))*s*1e4)/1e4;}
function bimUnStorey(){return bimUnFeet()?bimUnStd(3):3;}
/* the app's own uses as this project starts with them: D's copies */
function bimUnUses(D,feet){
  return JSON.parse(JSON.stringify(D)).map(function(u){if(feet&&u.ftf>0)u.ftf=bimUnStd(u.ftf);return u;});
}
function bimUnSwap(v,m){return Math.abs(v-m)<1e-6||Math.abs(v-bimUnStd(m))<1e-6?(bimUnFeet()?bimUnStd(m):m):v;}
/* an empty project whose unit is chosen: its first level and its uses, where nobody has changed them. One with anything drawn is left alone. */
function bimUnStart(){
  var T=A3D.types&&A3D.types.usage,L=A3D.levels;
  if(A3D.objs.length)return;
  if(L&&L.length===1)L[0].height=bimUnSwap(L[0].height,3);
  if(Array.isArray(T))T.forEach(function(u){BIM_USAGE_DEFAULTS.forEach(function(d){if(d.id===u.id)u.ftf=bimUnSwap(u.ftf,d.ftf);});});
}
/* a new project's record, given its unit */
function bimUnNewRec(rec){
  rec.units=bimUnFresh();
  if(/^ft/.test(rec.units.key)&&rec.levels&&rec.levels.length===1&&rec.levels[0].height===3)rec.levels[0].height=bimUnStd(3);
  return rec;
}
export {
  bimUnMean, bimUnNewRec, bimUnQty, bimUnQtyRow, bimUnSched, bimUnShow, bimUnStart, bimUnStd, bimUnStorey,
  bimUnUses, bimUnWord
};
