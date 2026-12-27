import { A3D, el } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimSyncStatusLevel, pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimEnsureBuildings } from './building-site-hierarchy.js';
import { bimFileNotWork } from '../io/file-save.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimUnFeet, bimUnField, bimUnLenOr } from '../properties/units-project.js';
import { bimUnStorey } from '../properties/units-amounts.js';
import { bimRenderInto } from '../site-analysis/panel.js';
import { paint } from '../map/terrain-3d.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshBrowser } from '../sheets/presentation-panel.js';
import { A3D_HUB, hubEmit } from '../hub/hub.js';

  // ---- __acad3dV5: BIM Level Manager + Parametric Wall + Structural Floor ----
  function clampLevelHeight(h){
    h=Number(h);
    if(!isFinite(h))return 3;
    if(h<0.1)h=0.1;
    if(h>100)h=100;
    return h;
  }
  function clampLevelElev(e){
    e=Number(e);
    if(!isFinite(e))return 0;
    if(e<-1000)e=-1000;
    if(e>1000)e=1000;
    return e;
  }
  function bimGetActiveLevel(){
    var i;
    for(i=0;i<A3D.levels.length;i++)if(A3D.levels[i].id===A3D.activeLevel)return A3D.levels[i];
    return A3D.levels[0]||{id:'lvl-0',name:'Level 0',elev:0,height:3};
  }
  function bimSyncActiveGlobal(){
    window.activeBIMLevel=bimGetActiveLevel();
  }
  function setActiveLevel(id){
    var lvl=null,i;
    for(i=0;i<A3D.levels.length;i++)if(A3D.levels[i].id===id)lvl=A3D.levels[i];
    if(!lvl)return;
    A3D.activeLevel=id;
    bimSyncActiveGlobal();
    refreshLevels();
    paint();
    bimFileNotWork();   /* __acad3dV172g: which level is current is kept, but it is not work on the model (D2) */
    saveSoon();
    a3dToast('Active level: '+lvl.name+' (elevation '+bimUnLenOr(lvl.elev,lvl.elev)+')');
  }
  function addLevel(){
    var top=0,i,inBldg=0;
    for(i=0;i<A3D.levels.length;i++){
      if(A3D.levels[i].buildingId!==A3D.activeBuilding)continue;
      inBldg++;
      var t=A3D.levels[i].elev+A3D.levels[i].height;if(t>top)top=t;
    }
    pushUndo();
    var lvl={id:'lvl-'+Date.now().toString(36)+'-'+(A3D.seq++),name:'Level '+inBldg,elev:top,height:bimUnStorey(),buildingId:A3D.activeBuilding};
    A3D.levels.push(lvl);
    A3D.activeLevel=lvl.id;
    bimSyncActiveGlobal();
    refreshLevels();
    saveSoon();
    a3dToast(lvl.name+' added at elevation '+bimUnLenOr(top,top));
  }
  /* V330: the levels panel, from bim/classification.js (plan-building-handover.md) */
  function refreshLevels(){
    if(A3D.activeLevel!==A3D_HUB.level){A3D_HUB.level=A3D.activeLevel;hubEmit('level.changed',{level:A3D.activeLevel});}   /* __acad3dV328 */
    bimSyncStatusLevel();
    if(el.browser)refreshBrowser();
    if(!el.lvlrows)return;
    bimEnsureBuildings();
    var h='',i,j;
    h+='<div class="a3d-lvlrow a3d-siterow" style="background:#20242a;cursor:default">'+
      '<span class="a3d-lvlnm" style="opacity:.7">Site</span>'+
      '<input type="text" data-sitef="name" value="'+bimEsc(A3D.site.name)+'" title="Site name" style="flex:1 1 auto">'+
      '</div>';
    for(i=0;i<A3D.buildings.length;i++){
      var bd=A3D.buildings[i];
      h+='<div class="a3d-lvlrow a3d-bldrow'+(A3D.activeBuilding===bd.id?' active':'')+'" data-a3dbldg="'+bd.id+'">'+
        '<input type="text" class="a3d-bldnm" data-bldf="name" data-bldid="'+bd.id+'" value="'+bimEsc(bd.name)+'" title="Building name">'+
        '<button class="a3d-lvldel" data-blddel="'+bd.id+'" title="Delete building">\u00d7</button></div>';
      for(j=0;j<A3D.levels.length;j++){
        var lv=A3D.levels[j];
        if(lv.buildingId!==bd.id)continue;
        h+='<div class="a3d-lvlrow a3d-lvlsub'+(A3D.activeLevel===lv.id?' active':'')+'" data-a3dlvl="'+lv.id+'">'+
          '<span class="a3d-lvlnm" title="'+bimEsc(lv.name)+'">'+bimEsc(lv.name)+'</span>'+
          (bimUnFeet()?bimUnField('data-lvlf="elev" data-lvlid="'+lv.id+'" title="Elevation"',lv.elev)+bimUnField('data-lvlf="height" data-lvlid="'+lv.id+'" title="Level height"',lv.height):
          '<input type="number" step="any" data-lvlf="elev" data-lvlid="'+lv.id+'" value="'+lv.elev+'" title="Elevation">'+
          '<input type="number" step="any" min="0.1" data-lvlf="height" data-lvlid="'+lv.id+'" value="'+lv.height+'" title="Level height">')+
          '<button class="a3d-lvldel" data-lvldel="'+lv.id+'" title="Delete level">\u00d7</button></div>';
      }
    }
    h+='<div class="a3d-lvlrow" style="background:#20242a;cursor:default">'+
      '<span class="a3d-lvlnm" style="opacity:.7">Grids ('+A3D.grids.length+')</span></div>';
    for(i=0;i<A3D.grids.length;i++){
      var gd=A3D.grids[i];
      h+='<div class="a3d-lvlrow'+(A3D.selGrid===gd.id&&!A3D.sel?' active':'')+'" data-a3dgrid="'+gd.id+'">'+   /* __acad3dV98 */
        '<span class="a3d-lvlnm" title="Grid '+bimEsc(gd.name)+'">Grid '+bimEsc(gd.name)+'</span>'+
        '<button class="a3d-lvldel" data-griddel="'+gd.id+'" title="Delete grid">\u00d7</button></div>';
    }
    bimRenderInto(el.lvlrows,h);   /* __acad3dV118 */
  }
export {
  addLevel, bimGetActiveLevel, bimSyncActiveGlobal, clampLevelElev, clampLevelHeight, refreshLevels,
  setActiveLevel
};
