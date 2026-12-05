import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { padMesh, sketchCCW } from '../drawing/drawing-input.js';
import { paint } from '../map/terrain-3d.js';
import { bimAfterWallRebuild, bimCloneRegion } from './region-dependents.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshHud } from './region-regenerate.js';
import { refreshTree } from '../sheets/presentation-panel.js';

  // Ceiling: same geometry as Floor but extruded UPWARD from a height offset below the level
  // above, rather than downward from the level datum. Reuses bimBuildFloorGeometry entirely.
  function bimBuildFloorGeometry(profPts,y,thickness){
    var m;
    try{m=padMesh(profPts,y-thickness,thickness);}
    catch(eF){console.warn('[BIM] Floor solid build failed: ',eF);return {error:'Floor build failed: '+(eF&&eF.message?eF.message:eF)};}
    if(!m||!m.f||m.f.length<4)return {error:'Floor produced an empty solid: check the source profile'};
    return {mesh:m};
  }
  /* __acad3dV99: the profile a floor is built from, from a traced boundary. */
  function bimFloorProfileFrom(b){
    return {pts:sketchCCW(b.pts),y:b.y,sourceType:b.sourceType,sourceId:b.sourceId,
            region:b.region?bimCloneRegion(b.region):null};
  }
  function buildFloorSolid(prof,thickness,material,lvl){
    var res=bimBuildFloorGeometry(prof.pts,prof.y,thickness);
    if(res.error){a3dToast(res.error);return null;}
    pushUndo();
    A3D.counts.floor=(A3D.counts.floor||0)+1;
    var o={id:'a3d-'+Date.now().toString(36)+'-'+(A3D.seq++),t:'solid',name:'Floor_'+A3D.counts.floor,col:'#9aa79a',pos:[0,0,0],mesh:res.mesh,
      bim:{type:'floor',thickness:thickness,material:material,levelId:lvl.id,baseY:prof.y,profile:prof.pts.slice()}};
    if(prof.sourceId&&(prof.sourceType==='sketch'||prof.sourceType==='wall')){   /* __acad3dV97 */
      o.sourceId=prof.sourceId;o.sourceType=prof.sourceType;
    }else if(prof.region){   /* __acad3dV99 */
      o.region=bimCloneRegion(prof.region);o.sourceType=prof.sourceType;o.sourceId=null;
    }
    A3D.objs.push(o);
    A3D.sel=o.id;A3D.sel2=null;
    refreshTree();refreshHud();paint();saveSoon();
    a3dToast(o.name+' created ('+material+')');
    return o;
  }
  function bimRebuildFloor(o,newThickness,newMaterial){
    if(!o||!o.bim||o.bim.type!=='floor'||!o.bim.profile)return false;
    var res=bimBuildFloorGeometry(o.bim.profile,o.bim.baseY,newThickness);
    if(res.error){a3dToast(res.error);return false;}
    pushUndo();
    o.mesh=res.mesh;
    o.bim.thickness=newThickness;
    o.bim.material=newMaterial;
    bimAfterWallRebuild(o);   // __acad3dV53: sync any linked clone of this floor
    refreshTree();paint();saveSoon();
    a3dToast(o.name+' updated');
    return true;
  }
export { bimBuildFloorGeometry, bimFloorProfileFrom, bimRebuildFloor, buildFloorSolid };
