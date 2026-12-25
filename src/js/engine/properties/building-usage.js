import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispNum, bimPropGroup, bimPropRow, bimPropText } from './palette.js';
import { bimUnAreaOr } from './units-project.js';
import { bimDesignPropsHtml } from '../analysis/design-study.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimMbUpdateBtn } from '../site-tools/mass-remake.js';
import { A3D_BLD, bimBldLevels, bimBldValid } from '../bim/bim-model.js';
import { bimBldUseGroups, bimBldUseSet } from '../bim/building-areas.js';
import { paint } from '../map/terrain-3d.js';
import { saveSoon } from '../core/objects-save.js';
import { bimUsageById, bimUsages } from '../bim/usages-live-areas.js';
import { refreshTree } from '../sheets/presentation-panel.js';



/* building-usage.js -- V364 C-12 (docs/work-orders/v364/SPEC.md): the BIM building's usage in Properties: one for the whole
   building, and any level its own (bim/building-areas.js), with each level's area to the outside of its walls and inside
   them. Shown with an element of the building selected and on the project's own page. Its masses, if it was made from some
   (V365), are named here too: they are hidden, so this is where they are found again. */
function bimBldArea(v){return bimUnAreaOr(v,bimDispNum(v,2)+' m\u00b2');}
function bimBldUseOptions(cur,level){
  var h=level?'<option value="as"'+(cur===null?' selected':'')+'>As the building</option>':'';
  h+='<option value=""'+(cur===''?' selected':'')+'>None</option>';
  if(cur==='__level')h+='<option value="__level" selected disabled>By level</option>';
  bimUsages().forEach(function(u){h+='<option value="'+bimEsc(u.id)+'"'+(u.id===cur?' selected':'')+'>'+bimEsc(u.name)+'</option>';});
  return h;
}
function bimBldUsageHtml(){
  var b=A3D.bimModel,L,use,r='',drawn={},made;
  if(!bimBldValid(b))return '';
  L=bimBldLevels();use=b.use||null;
  r+=bimPropRow('Usage','<select data-propusage="bld:" aria-label="Usage of the building">'+bimBldUseOptions(use&&use.all||(use&&use.lv&&Object.keys(use.lv).length?'__level':''),false)+'</select>');
  if(!L)r+=bimPropText('Levels',A3D_BLD.meas==='failed'?'Could not be measured':'Measuring...');
  else{
    A3D.objs.forEach(function(o){if(o.bim&&o.bim.building&&o.bim.type==='wall')drawn['$'+o.bim.storey]=1;});
    L.forEach(function(l){
      var own=use&&use.lv&&Object.prototype.hasOwnProperty.call(use.lv,l.guid)?use.lv[l.guid]:null;
      r+=bimPropRow(l.name||'Level','<select data-propusage="bld:'+bimEsc(l.guid)+'" aria-label="Usage of '+bimEsc(l.name||'the level')+'">'+bimBldUseOptions(own,true)+'</select>'+
        '<span class="a3d-pstatic">'+(l.gross>0?bimBldArea(l.gross)+(l.net>0?', '+bimBldArea(l.net)+' inside the walls':''):drawn['$'+l.name]?'Could not be measured: its walls do not close':'No closed walls')+'</span>');
    });
    if(L.length>1)r+=bimPropText('All Levels',bimBldArea(L.reduce(function(t,l){return t+l.gross;},0)));
    if(!bimBldUseGroups(L,use).length)r+=bimPropText('Counted','Not yet: give it a usage, and its floors count in the areas, FAR and the pro forma');
  }
  made=A3D.objs.filter(function(o){return !!o.made;});
  if(made.length)r+=bimPropText('Made from',made.map(function(o){return o.name;}).join(', '))+bimPropRow('',bimMbUpdateBtn()+'<button type="button" class="a3d-pedit" data-propusageact="unmake:'+bimEsc(made[0].id)+'">'+(made.length===1?'Use the mass again':'Use the masses again')+'</button>');   /* __acad3dV368: they come back together */
  return bimPropGroup('Building',r+bimDesignPropsHtml());
}
/* the usage chosen: guid '' for the building, v 'as' to follow it. One undo step */
function bimBldUseChange(guid,v){
  var b=A3D.bimModel;
  if(!bimBldValid(b)){a3dToast('There is no building yet');return false;}
  if(v&&v!=='as'&&!bimUsageById(v)){a3dToast('There is no such usage');refreshProps();return false;}
  pushUndo();
  b.use=bimBldUseSet(b.use,guid,v==='as'?null:v);
  refreshTree();refreshProps();paint();saveSoon();
  return true;
}
/* a usage taken out of the library leaves the building too. -> whether the building had it */
function bimBldUseDrop(id){
  var b=A3D.bimModel,u=b&&b.use,k,hit=false;
  if(!u)return false;
  if(u.all===id){u.all='';hit=true;}
  for(k in u.lv||{})if(Object.prototype.hasOwnProperty.call(u.lv,k)&&u.lv[k]===id){delete u.lv[k];hit=true;}
  return hit;
}
export { bimBldUsageHtml, bimBldUseChange, bimBldUseDrop };
