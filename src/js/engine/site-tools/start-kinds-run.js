import { A3D, A3D_PROJECT_DEFAULTS } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimObjOffset } from '../drawing/plan-mode-sketch.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispNum } from '../properties/palette.js';
import { bimUnFeet, bimUnFresh, bimUnLenOr } from '../properties/units-project.js';
import { bimZn, bimZnCalc, bimZnProperty } from '../site-analysis/zoning-envelope.js';
import { BIM_TP, BIM_TP_KINDS, bimTpHeight, bimTpIndustrial, bimTpKind, bimTpUses } from './start-kinds.js';
import { bimMnLand, bimMnList, bimMnNew, bimMnNewPlan, bimMnPut, bimMnWhy } from './mass-numbers-run.js';
import { bimBldValid } from '../bim/bim-model.js';
import { bimDocsAdd, bimNextProjectName } from '../ui/project-tabs.js';
import { bimTemplateUse } from '../assets/templates.js';
import {
  BIM_USAGE_DEFAULTS, bimLevelsFirst, bimUsageFirst, bimUsageNeat, bimUsages
} from '../bim/usages-live-areas.js';
import { A3D_FAMLIB, bimAssetKind } from '../assets/family-library.js';
import { bimDvFacts } from '../sheets/design-views.js';
import { bimPbDraw, bimPbOpen } from '../ui/path-bar.js';
import { bimStwOpen } from '../ui/start-window-run.js';
import { bimSgShow3d } from '../ui/step-go.js';
import { bimCsPick } from '../ui/clean-screen.js';

/* start-kinds-run.js -- V385 (docs/work-orders/v385/SPEC.md): the three ready templates in the app: a new project from Home, and the
   first design from the path's Mass step. The project's kind is kept with its site (A3D.site.start). */
function bimTpOf(){return A3D.site?bimTpKind(A3D.site.start):null;}
/* nothing of the project's own is drawn yet */
function bimTpEmpty(){return !bimMnList().length&&!(bimDvFacts().gfa>0)&&!bimBldValid(A3D.bimModel);}
/* a name nothing else has */
function bimTpName(t){
  var k=1,n=t;
  while(A3D.objs.some(function(o){return o.name===n;}))n=t+' '+(++k);
  return n;
}
/* what a kind draws: {L: its masses, yard: {ring, y} or null, say}, or {no: why nothing can be drawn} */
function bimTpPlan(id,U){
  var z=bimZn(),P=bimZnProperty(),p,u=U[0],b=U[1],base,D,G,ring,r,y,w=100,s,m;
  if(id!=='industrial'){
    base=id==='mixed'?{ftf:b.ftf>0?b.ftf:3,ratio:b.gfa>0?b.gfa:1}:null;
    p=bimMnNewPlan(u,base);
    m=bimDvFacts().heightMax;
    if(!p||(m>0&&bimTpHeight(p.n,p.ftf,base)>m+0.001))return {no:'Not one storey fits inside the lot\'s limits'};
    if(!base)return {L:[{name:bimTpName('Homes'),ring:p.ring,y:p.y,h:p.n*p.ftf,u:u}],p:p,say:''};
    r=[{name:bimTpName('Shops'),ring:p.ring,y:p.y,h:base.ftf,u:b}];
    if(p.n>1)r.push({name:bimTpName('Homes'),ring:p.ring,y:p.y+base.ftf,h:(p.n-1)*p.ftf,u:u});
    return {L:r,p:p,say:p.n>1?'':'Only the shops fit'};
  }
  if(P){
    D=bimMnLand(P,z,bimZnCalc());G=D.G;y=(P.y||0)+bimObjOffset(P)[1];
    if(!D.front)return {no:'The lot has no side on a street'};
  }else{
    s=(BIM_TP.yard+50)/2;y=0;ring=[[-w/2,s],[w/2,s],[w/2,-s],[-w/2,-s]];
    D={top:null,front:{a:[-w/2,s],n:[0,-1]},plate:function(){return ring;}};G={ring:ring,area:w*2*s};z={cover:100};
  }
  r=bimTpIndustrial({plate:D.plate(D.top==null?u.ftf:Math.min(u.ftf,D.top)),lot:G.ring,front:D.front,area:G.area,cover:z.cover,far:z.far,maxH:D.top,ware:u});
  if(!r)return {no:'No warehouse fits inside the lot\'s limits'};
  p=[{name:bimTpName('Warehouse'),ring:r.house,y:y,h:r.h,u:u}];
  m=bimUnLenOr(BIM_TP.yard,bimDispNum(BIM_TP.yard,1)+' m');
  return {L:p,yard:r.yard?{ring:r.yard,y:y}:null,say:r.no==='room'?'No room for a truck yard '+m+' deep: the warehouse is drawn without one':
    r.no?'The lot\'s shape leaves no yard in one piece: the warehouse is drawn without one':'With a truck yard '+m+' deep on the street side'};
}
/* the first design of a kind: its masses' ids, or null with the reason said */
function bimTpDraw(id){
  var S,p,ids;
  if(!bimTpKind(id))return null;
  if(!bimTpEmpty()){a3dToast('There is a design here already. Start a new option with an empty site, and use the template there');return null;}
  S=bimTpUses(id,bimUsages(),BIM_USAGE_DEFAULTS);bimUsageNeat(S.add,bimUnFeet());   /* __acad3dV402 */
  p=bimTpPlan(id,S.use);
  if(p.no){a3dToast(p.no);return null;}
  ids=bimMnPut(p.L,function(){
    if(!p.yard)return;
    A3D.counts.sketch=(A3D.counts.sketch||0)+1;
    A3D.objs.push({id:'a3d-'+Date.now().toString(36)+'-'+(A3D.seq++),t:'sketch',name:bimTpName('Truck yard'),col:'#8a9099',pos:[0,0,0],pts:p.yard.ring,y:p.yard.y,on:null,layer:A3D.activeLayer});
  },S.add);
  bimSgShow3d(ids);   /* __acad3dV389 */
  if(p.say)a3dToast(p.say);else bimMnWhy(p.p);
  return ids;
}
/* Draw a mass, wherever it is pressed: the project's template first, while nothing is drawn */
function bimTpMass(){
  var k=bimTpOf();
  if(k&&bimTpEmpty())return bimTpDraw(k.id);
  return bimMnNew();
}
/* the command: the Mass step's card, where the three are */
function bimTpOpen(){
  if(!bimTpEmpty()){a3dToast('There is a design here already. Start a new option with an empty site, and use the template there');return false;}
  bimCsPick('mass');bimPbDraw();
  return bimPbOpen(document.querySelector('#a3d-path [data-pa="mass"]')?'mass':'all');
}
/* the row in the Mass card, while nothing is drawn */
function bimTpRowHtml(){
  var own=bimTpOf();
  return '<div class="a3d-tp"><span id="a3d-tph">'+(own?'Or something else':'Or start from a template')+'</span><div class="a3d-pacb" role="group" aria-labelledby="a3d-tph">'+BIM_TP_KINDS.filter(function(k){return k!==own;}).map(function(k){
    return '<button type="button" class="a3d-btn" data-paact="kind:'+k.id+'" title="'+bimEsc(k.text)+'">'+k.name+'</button>';}).join('')+
    (own?'<button type="button" class="a3d-btn" data-paact="plain">A plain mass</button>':'')+'</div><small>A template does not check that the zoning allows the use.</small></div>';
}
/* a new project of a kind: its id, or null */
function bimTpProject(id){
  var k=bimTpKind(id),rec,S,doc,feet;
  if(!k)return null;
  rec=JSON.parse(A3D_PROJECT_DEFAULTS);
  rec.titleBlock.project=bimNextProjectName();rec.units=bimUnFresh();
  rec.site=rec.site||{};rec.site.name=rec.site.name||'Site';rec.site.start=id;
  S=bimTpUses(id,BIM_USAGE_DEFAULTS,BIM_USAGE_DEFAULTS);feet=/^ft/.test(rec.units.key);bimLevelsFirst(rec.levels,feet);
  if(S.add.length){rec.types=rec.types||{};rec.types.usage=bimUsageFirst(feet).concat(bimUsageNeat(JSON.parse(JSON.stringify(S.add)),feet));}
  doc=bimDocsAdd(rec,'create');
  if(!doc)return null;
  bimStwOpen();   /* __acad3dV387: its address, name and unit */
  return doc;
}
/* Home's cards: the three, and the person's own */
function bimTpHome(){
  return {kinds:BIM_TP_KINDS,own:A3D_FAMLIB.filter(function(e){return bimAssetKind(e)==='template';}).map(function(e){return {id:e.id,name:e.name,objs:e.count|0};})};
}
function bimTpHomeAct(k){
  var e;
  if(k.indexOf('own:')!==0)return !!bimTpProject(k);
  e=A3D_FAMLIB.filter(function(x){return x.id===k.slice(4);})[0];
  if(!e){a3dToast('That template is no longer in the library');return false;}
  return !!bimTemplateUse(e);
}
export { bimTpDraw, bimTpHome, bimTpHomeAct, bimTpMass, bimTpOf, bimTpOpen, bimTpRowHtml };
