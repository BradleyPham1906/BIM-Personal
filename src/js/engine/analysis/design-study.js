import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimSunNow, bimSunSettings } from '../site/sun-position.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispNum, bimPropRow, bimPropText } from '../properties/palette.js';
import { bimUnAreaOr } from '../properties/units-project.js';
import { bimDsOwn, bimDsTargets } from './design-solids.js';
import { A3D_SIM, bimSimStamp, bimSolarRun, bimSunHours } from './simulation.js';
import { bimResKeyFrom, bimResNow } from './results-layers.js';
import { bimAnalyzeRefresh } from './analyze-tab.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimBldRings, bimBldWait } from '../bim/bim-model.js';
import { bimStuNoZone, bimStuZone } from '../map/site-setup.js';
import { saveSoon } from '../core/objects-save.js';
import { bimPbOpen } from '../ui/path-bar.js';

/* design-study.js -- V366 C-12 (docs/work-orders/v366/SPEC.md): ANALYZEDESIGN, sun hours and solar on the whole design in one
   step, and their kept results (A3D.site.design {solar, sun}), read by Analyze, Properties, the colour lens and the boards.
   Each keeps the model it was made from, so whoever shows it can say when the design has changed since. */
var A3D_DST={busy:false};
function bimDesignStore(){if(!A3D.site)A3D.site={};if(!A3D.site.design||typeof A3D.site.design!=='object')A3D.site.design={};return A3D.site.design;}
function bimDesignStamp(){return bimResKeyFrom(bimSimStamp(),'sunhours');}
/* the solar totals of the project's own solids, when the run took all of them */
function bimDesignKeepSolar(T,r){
  var own=bimDsOwn(bimDsTargets(null)),ids={},all,k={roofKwh:0,roofArea:0,facadeKwh:0,facadeArea:0},b={ra:0,rk:0,fa:0,fk:0};
  T.forEach(function(t){ids[t.o.id]=1;});
  all=own.every(function(o){return ids.hasOwnProperty(o.id);});
  if(!all)return false;
  own.forEach(function(o){
    var R=r.objects[o.id];
    k.roofKwh+=R.roof.kwh;k.roofArea+=R.roof.area;k.facadeKwh+=R.facade.kwh;k.facadeArea+=R.facade.area;
    if(o.bld||(o.bim&&o.bim.building)){b.ra+=R.roof.area;b.rk+=R.roof.kwh;b.fa+=R.facade.area;b.fk+=R.facade.kwh;}
  });
  k.roofKwh=Math.round(k.roofKwh);k.facadeKwh=Math.round(k.facadeKwh);k.roofArea=Math.round(k.roofArea*10)/10;k.facadeArea=Math.round(k.facadeArea*10)/10;
  if(b.ra||b.fa)k.bld={roof:b.ra?Math.round(b.rk/b.ra):null,facade:b.fa?Math.round(b.fk/b.fa):null};
  k.size=r.size;k.by=r.by;k.open=bimDesignOpen();k.stamp=bimResKeyFrom(r.stamp,'sunhours');k.at=bimResNow();
  bimDesignStore().solar=k;
  return true;
}
function bimDesignKeepSun(r){
  bimDesignStore().sun={date:r.date,min:r.min,max:r.max,day:r.day,sixPlus:r.sixPlus,stamp:bimResKeyFrom(r.stamp,'sunhours'),at:bimResNow()};
  saveSoon();
}
/* the building's levels with walls that do not close: they have no block, so they are not studied */
function bimDesignOpen(){
  var L=bimBldRings(),w={};
  if(!L)return 0;
  A3D.objs.forEach(function(o){if(o.bim&&o.bim.building&&o.bim.type==='wall'&&o.bim.level)w['$'+o.bim.level]=1;});
  return L.filter(function(l){return !l.rings.length&&w['$'+l.guid];}).length;
}
/* a kept result: {r, why ('' when it is up to date)} or null */
function bimDesignRec(kind){
  var D=A3D.site&&A3D.site.design,r=D&&D[kind];
  if(!r||typeof r!=='object')return null;
  if(kind==='sun'&&r.date!==bimSunSettings().date)return {r:r,why:'the day studied has changed'};
  return {r:r,why:r.stamp===bimDesignStamp()?'':'the design, its north or the site\'s place has changed'};
}
function bimDesignText(){
  var s=bimDesignRec('sun'),e=bimDesignRec('solar'),t=[],n=function(v){return bimDispNum(v,0);};
  if(e){
    t.push('Roofs '+n(e.r.roofKwh/1000)+' MWh a year on '+bimUnAreaOr(e.r.roofArea,n(e.r.roofArea)+' m\u00b2')+', facades '+n(e.r.facadeKwh/1000)+' MWh on '+bimUnAreaOr(e.r.facadeArea,n(e.r.facadeArea)+' m\u00b2')+' (clear sky)');
    if(e.r.by==='parts')t.push('the building was studied by its parts, inside faces too: its walls do not close');
    else if(e.r.open)t.push(e.r.open+' level'+(e.r.open===1?'':'s')+' of the building left out: the walls do not close');
  }
  if(s)t.push(Math.round(s.r.sixPlus*100)+'% of the ground has 6 h of sun or more on '+s.r.date);
  if((s&&s.why)||(e&&e.why))t.push('out of date: '+((e&&e.why)||s.why));
  return t.join('; ');
}
function bimDesignMiss(){
  var m=bimSunNow().missing;
  if(m&&!bimStuNoZone())   /* __acad3dV373: a time zone alone is fetched when it runs */
    return 'Set the site '+m.join(', ')+' first (Site: Location)';
  return bimDsTargets(null).length?'':'Draw a mass or a building first';
}
/* ANALYZEDESIGN: a promise of {sun, solar} or {error}. quiet: another step runs it, so nothing is opened (V373) */
function bimAnalyzeDesign(quiet){
  var m=bimDesignMiss();
  if(!m&&(A3D_DST.busy||A3D_SIM.busy))m='An analysis is already running';
  if(m){a3dToast('Analyze design: '+m);return Promise.resolve({error:m});}
  if(bimStuNoZone()){
    A3D_DST.busy=true;a3dToast('Getting the site\'s time zone ...');
    return bimStuZone().then(function(why){
      A3D_DST.busy=false;
      if(!why&&!bimStuNoZone())return bimAnalyzeDesign(quiet);
      a3dToast('Analyze design needs the time zone, and '+(why||'it did not come')+'. Type the hours from UTC instead');
      if(!quiet)bimPbOpen('analyze')||bimPbOpen('all');
      return {error:why||'no time zone'};
    });
  }
  A3D_DST.busy=true;
  a3dToast('Analyzing the design ...');
  function done(r){A3D_DST.busy=false;bimAnalyzeRefresh();refreshProps();a3dToast(r.error?'Analyze design: '+r.error:bimDesignText());return r;}
  return Promise.resolve(bimBldWait()).then(function(){
    var s=bimSunHours();
    if(s.error)return s;
    s.show=true;A3D_SIM.sun=s;bimDesignKeepSun(s);
    return bimSolarRun({ids:bimDsTargets(null).map(function(o){return o.id;})}).then(function(e){return e.error?e:{sun:s,solar:e};});
  }).then(done,function(e){console.warn('[BIM] Analyze design',e);return done({error:'it failed: see the console'});});
}
function bimDesignCard(){
  var t=bimDesignText(),m=bimDesignMiss(),s=bimDesignRec('sun'),e=bimDesignRec('solar'),any=!!(s||e),old=(s&&s.why)||(e&&e.why);
  return {id:'design',title:'Analyze design',state:A3D_DST.busy?'busy':any?(old?'stale':'on'):'off',
    status:t||m||'Sun hours on the ground and a year of sun on roofs and facades, in one step',
    acts:[{act:'design:run',label:any?'Run again':'Run',pri:true,off:m||(A3D_DST.busy||A3D_SIM.busy?'Running':'')}]};
}
/* the Analyze list, under the site: the button and the last result */
function bimDesignBoxHtml(){
  var c=bimDesignCard(),off=c.acts[0].off,busy=c.state==='busy';
  return '<div class="a3d-awl-site" data-anzsec="design"><button type="button" class="a3d-anzbtn pri a3d-awl-go" data-anzact="design:run"'+(off?' disabled':'')+'>'+
    (busy?'Analyzing ...':c.state==='off'?'Analyze design':'Analyze design again')+'</button><div class="a3d-awl-run">'+bimEsc(c.status)+'</div></div>';
}
/* Properties, Building: the result, a row each, and the button */
function bimDesignPropsHtml(){
  var s=bimDesignRec('sun'),e=bimDesignRec('solar'),h='',n=function(v){return bimDispNum(v,0);},why=(e&&e.why)||(s&&s.why);
  if(e){
    h+=bimPropText('Sun on roofs',n(e.r.roofKwh/1000)+' MWh a year')+bimPropText('Sun on facades',n(e.r.facadeKwh/1000)+' MWh a year');
    if(e.r.by==='parts')h+=bimPropText('Note','Studied by its parts: its walls do not close');
    else if(e.r.open)h+=bimPropText('Note',e.r.open+' level'+(e.r.open===1?'':'s')+' left out: the walls do not close');
  }
  if(s)h+=bimPropText('Ground with 6 h of sun',Math.round(s.r.sixPlus*100)+'%');
  if(why)h+=bimPropText('Out of date',why);
  return h+bimPropRow('','<button type="button" class="a3d-pedit" data-propusageact="analyzedesign"'+(A3D_DST.busy?' disabled':'')+'>Analyze design</button> <button type="button" class="a3d-pedit" data-propusageact="presentdesign" title="The design\'s sheets, made from the model and shown full screen">Present design</button>');   /* __acad3dV367 */
}
export {
  A3D_DST, bimAnalyzeDesign, bimDesignBoxHtml, bimDesignCard, bimDesignKeepSolar, bimDesignKeepSun,
  bimDesignMiss, bimDesignPropsHtml, bimDesignRec, bimDesignText
};
