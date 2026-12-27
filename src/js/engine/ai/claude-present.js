import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimUnFeet } from '../properties/units-project.js';
import { bimAnalyzeDesign, bimDesignMiss, bimDesignRec } from '../analysis/design-study.js';
import { bimClbRefresh } from '../site-analysis/climate-board.js';
import {
  bimZn, bimZnCalc, bimZnHas, bimZnProperty, bimZnProposed
} from '../site-analysis/zoning-envelope.js';
import { bimPkAsk, bimPkLayWith, bimPkRec, bimPkSet } from '../site-tools/parking-lot-run.js';
import { saveSoon } from '../core/objects-save.js';
import { bimSheetLabel } from '../sheets/sheets.js';
import { bimPresData, bimPresSeq } from '../sheets/boards.js';
import { bimBoardLabel, bimBrdKeep } from '../sheets/board-figures.js';
import { bimDfViews } from '../sheets/design-figures.js';
import { bimDvBox, bimDvFacts } from '../sheets/design-views.js';
import { bimDbWhy } from '../sheets/design-boards.js';
import { bimPrdNeeds, bimPresentDesign } from '../sheets/design-present.js';
import { BIM_RPT_DA } from '../sheets/report-model.js';
import { bimRptHas, bimRptTokens } from '../sheets/report-build.js';
import { bimPresOpenPage, bimPresPanelRefresh } from '../sheets/presentation-panel.js';
import { bimClText } from './claude-link.js';
import { bimClA, bimClL, bimClRound } from './claude-tools.js';

/* claude-present.js -- V399 (docs/work-orders/v399/SPEC.md): the Analyze and Present steps for Claude: the design beside its limits, its parking and
   the sun's studies read, parking laid out, the studies run, the design's sheets made, and a page of words beside the design's own figures. The work is
   the app's own: site-tools/parking-lot-run.js, analysis/design-study.js, sheets/design-present.js. */
var BIM_CLS_NAME='Summary',BIM_CLS_KEYS=['site.area','far.gfa','gfa','gba','nsa','units','storeys','height','far','cover','rooms','rooms.area'];
/* one check: is v within max. slack: what a rounded number may be over by */
function bimClCheck(what,v,max,slack,say){
  var none=v===null||v===undefined,lim=max>0;
  return {what:what,design:none?null:say(v),limit:lim?say(max):null,within:none||!lim?null:v<=max+slack};
}
function bimClAnalysis(){
  var F=bimDvFacts(),z=bimZnHas()?bimZn():{},C=bimZnHas()&&bimZnProperty()?bimZnCalc():null,out=C&&!C.error?bimZnProposed(C).outside:null,R=bimPkRec(),K=bimPkAsk(),
    s=bimDesignRec('sun'),e=bimDesignRec('solar'),num=function(v){return bimClRound(v,2);},far=F.gfa&&F.site?F.gfa/F.site:null,cov=F.cover&&F.site?100*F.cover/F.site:null;
  return {units:bimUnFeet()?'ft':'m',area_units:bimUnFeet()?'sq ft':'m2',limits_source:z.source||null,
    checks:[bimClCheck('floor area',F.gfa,F.gfaMax,0.5,bimClA),bimClCheck('floor area ratio',far,F.farMax,F.site?0.5/F.site:0,num),bimClCheck('height',F.height,F.heightMax,0.01,bimClL),
      bimClCheck('storeys',F.storeys,z.maxStoreys,0,num),bimClCheck('coverage percent',cov,F.coverMax,0.05,num),bimClCheck('homes',F.units,F.unitsMax,0,num)],
    outside_the_setbacks:out?out.map(function(o){return o.name||'Part';}):null,setbacks_not_checked:out?null:C&&C.error?C.error:'There is no lot, or no limits were given.',
    parking:{asked_for:K.all,in_the_building:K.g,on_the_lot:R?R.park.n:0,accessible_on_the_lot:R?R.park.acc:null,spaces_per_home:z.park||null,spaces_per_area_of_other_floor:z.parkNon?{spaces:bimClRound(bimUnFeet()?z.parkNon*0.9290304:z.parkNon,3),per:bimUnFeet()?'1,000 sq ft':'100 m2'}:null,laid_out:!!R},
    sun:s?{ground_with_6_hours_or_more_percent:Math.round(s.r.sixPlus*100),day:s.r.date,out_of_date:s.why||null}:null,
    sun_on_the_building_a_year:e?{roofs_mwh:Math.round(e.r.roofKwh/1000),facades_mwh:Math.round(e.r.facadeKwh/1000),clear_sky:true,out_of_date:e.why||null}:null,
    studies_need:bimDesignMiss()||null};
}
function bimClPlanPark(a){
  var set={},per={},v,K,now=bimPkRec(),lines=[],z=bimZnHas()?bimZn():{};
  a=a||{};
  if(!bimZnProperty()&&!now)return {error:'There is no lot to park on.'};
  function ok(x,most){return typeof x==='number'&&isFinite(x)&&x>=0&&x<=most;}
  if(a.spaces_per_home!==undefined){if(!ok(a.spaces_per_home,10))return {error:'spaces_per_home is from 0 to 10.'};per.park=bimClRound(a.spaces_per_home,3);}
  if(a.spaces_per_area!==undefined){
    if(a.area_units!=='1,000 sq ft'&&a.area_units!=='100 m2')return {error:'Say area_units: "1,000 sq ft" or "100 m2".'};
    v=a.area_units==='100 m2'?a.spaces_per_area:a.spaces_per_area/0.9290304;
    if(!ok(v,50))return {error:'spaces_per_area is too many.'};
    per.parkNon=bimClRound(v,4);
  }
  if(a.fill==='most')set.most='most';else if(a.fill==='needed')set.most=false;
  if(a.accessible!==undefined){if(!(a.accessible===Math.round(a.accessible)&&ok(a.accessible,500)))return {error:'accessible is a whole number from 0 to 500.'};set.acc=a.accessible;}
  K=bimPkAsk();
  if(per.park!==undefined)lines.push(per.park+' for each home'+(z.park?', '+bimClRound(z.park,3)+' now':''));
  if(per.parkNon!==undefined)lines.push(bimClRound(a.spaces_per_area,3)+' for each '+a.area_units+' of other floor');
  if(!lines.length)lines.push(K.all?K.all+(K.all===1?' space':' spaces')+' asked for'+(K.g?', '+K.g+' of them in the building':''):'No number is asked for yet');
  lines.push(set.most==='most'?'As many as fit on the open ground':'As many as are asked for');
  if(set.acc!==undefined)lines.push(set.acc+' accessible');
  if(!K.all&&!(per.park>0||per.parkNon>0)&&set.most!=='most'&&!bimPkSet().most)return {error:'No spaces are asked for: ask the person how many for each home or area, or fill the open ground with fill "most".'};
  return {A:{kind:'park',title:'Claude suggests '+(now?'laying the parking out again':'laying out parking'),did:'The parking',over:[],lines:lines.concat(['On the open ground round the buildings'])},
    go:function(){return bimPkLayWith(set,per).then(function(r){return r.error?r:{spaces_on_the_lot:r.n,accessible:r.acc,in_the_building:r.in_building,asked_for:r.asked,short_by:Math.max(0,r.asked-r.in_building-r.n)};});}};
}
function bimClPlanSun(){
  var m=bimDesignMiss();
  if(m)return {error:m+'.'};
  return {A:{kind:'study',title:'Claude suggests studying the sun',did:'The sun studied',stays:true,over:[],lines:['The hours of sun on the ground, and a year of sun on roofs and facades','Nothing of the design changes']},
    go:function(){return bimAnalyzeDesign(true).then(function(r){var N=bimClAnalysis();return r.error?{error:r.error+'.'}:{sun:N.sun,sun_on_the_building_a_year:N.sun_on_the_building_a_year};});}};
}
/* ---- the sheets ---- */
function bimClsHas(){return bimPresData().boards.filter(function(b){return b.kind==='custom'&&b.name===BIM_CLS_NAME;})[0]||null;}
function bimClsNeeds(){return bimRptHas()?bimPrdNeeds().map(function(n){return {what:n.say,sheets:n.sheets};}):[];}
function bimClSheets(){
  return {pages:bimPresSeq().slice(0,80).map(function(q){return q.t==='board'?bimBoardLabel(q.b):bimSheetLabel(q.s);}),design_sheets_made:bimRptHas(),still_missing:bimClsNeeds(),summary_made:!!bimClsHas(),
    numbers_for_the_summary:BIM_CLS_KEYS.reduce(function(o,k){o['{{'+k+'}}']=bimRptTokens('{{'+k+'}}',null);return o;},{})};
}
function bimClPlanSheets(){
  var had=bimRptHas();
  if(!bimDfViews(bimDvBox()).length)return {error:'Nothing is drawn yet: there must be a mass or a building.'};
  return {A:{kind:'sheets',title:'Claude suggests '+(had?'bringing the design\'s sheets up to date':'making the design\'s sheets'),did:'The sheets',stays:had,over:[],
    lines:had?['The sheets that show nothing yet are filled, the pictures drawn again','What was changed by hand on a sheet stays']:BIM_RPT_DA.map(function(s){return s.title;}).concat(['Site and sun are studied first where that is still to do'])},
    go:function(){
      return bimPresentDesign(true).then(function(r){
        return r.error?{error:r.error==='busy'?'The sheets are being made already.':'The sheets could not be made.'}:{pages:bimClSheets().pages,still_missing:bimClsNeeds()};
      });
    }};
}
/* the page: words first, then the numbers, the picture and the areas, each only when there is something to show. An A3 sheet on its side holds it */
function bimClsFigs(title,text){
  var F=[{f:'text',x:0,y:0,w:12,h:0.5,o:{t:title,p:2}},{f:'text',x:0,y:0.5,w:12,h:1.3,o:{t:text,p:1}}],y=1.8,L;
  if(!bimDbWhy('mdl.kpis')){F.push({f:'mdl.kpis',x:0,y:y,w:12,h:1.4});y+=1.4;}
  if(!bimDbWhy('mdl.axo'))F.push({f:'mdl.axo',x:0,y:y,w:7,h:4.4});
  L=['mdl.areas','mdl.stack'].filter(function(f){return !bimDbWhy(f);});
  L.forEach(function(f,i){F.push({f:f,x:7,y:y+i*(4.4/L.length),w:5,h:4.4/L.length});});
  return F;
}
function bimClPlanWords(a){
  var title=bimClText(a&&a.title,100),text=bimClText(a&&a.text,900),bad=null,old=bimClsHas(),none;
  if(!title||!text)return {error:'Give a title and the words.'};
  if(text.length>600)return {error:'The words have '+text.length+' letters, and the page has room for 600. Make them shorter.'};
  text.replace(/\{\{([^}]*)\}\}/g,function(m,k){if(BIM_CLS_KEYS.indexOf(k)<0&&!bad)bad=m;return m;});
  if(bad)return {error:bimClText(bad,40)+' is not one of the numbers. There are '+BIM_CLS_KEYS.map(function(k){return '{{'+k+'}}';}).join(', ')+'.'};
  (text.match(/\{\{([^}]*)\}\}/g)||[]).forEach(function(m){if(!none&&/^(Not available|Failed)/.test(bimRptTokens(m,null)))none=m;});
  if(none)return {error:none+' has no value in this project yet: leave it out.'};
  if(!bimDfViews(bimDvBox()).length)return {error:'Nothing is drawn yet: there must be a mass or a building.'};
  return {A:{kind:'words',title:'Claude suggests a one-page summary',did:'The summary page',over:[],lines:[title,bimRptTokens(text,null),'With the key numbers, a picture of the design and its areas',old?'It takes the place of the page called '+BIM_CLS_NAME:'The first page of the set']},
    go:function(){
      var P=bimPresData(),B=bimClsHas(),n=0;
      pushUndo();
      if(B)bimBrdKeep(B,{name:B.name,figs:bimClsFigs(title,text),num:B.num});
      else{
        P.order=bimPresSeq().map(function(q){return q.id;});
        P.boards.forEach(function(x){var m=/^board-c(\d+)$/.exec(x.id);if(m&&+m[1]>n)n=+m[1];});
        B=bimBrdKeep({id:'board-c'+(n+1),kind:'custom'},{name:BIM_CLS_NAME,figs:bimClsFigs(title,text)});
        P.boards.push(B);P.order.unshift(B.id);
      }
      saveSoon();bimPresPanelRefresh();bimPresOpenPage(B.id);bimClbRefresh();
      return {page:BIM_CLS_NAME,place:P.order.indexOf(B.id)+1};
    }};
}
export { bimClAnalysis, bimClPlanPark, bimClPlanSheets, bimClPlanSun, bimClPlanWords, bimClSheets };
