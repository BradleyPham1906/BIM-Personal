import { A3D } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { bimLayerById, bimLayerOf } from './layer-rules.js';
import { bimLayerDelete, bimLayerPickRefusal } from './select-change.js';
import { A3D_LY } from './layers-panel.js';
import { bimLyListBy } from './list-by.js';
import { refreshLayers } from './analysis-data-rows.js';
import { bimResById, bimResultLayerRemove } from '../analysis/results-layers.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimDataById } from '../map/data-layers.js';
import { bimDataRemove } from '../map/find-open-data.js';
import { paint } from '../map/terrain-3d.js';
import { delSelection } from '../editing/selection-tools.js';
import { A3D_BDE, bimBdeDo, bimBdeOwnsProps, bimBdeSelect } from '../sheets/board-design-edit.js';
import { refreshTree } from '../sheets/presentation-panel.js';

  /* ================= __acad3dV414: one thing picked in the Layers panel =================
     The owner (2026-12-28): "when i tried to delete certain layer or object in the layer, i select both layer and
     object". A layer's row and an object's were lit apart, and the panel's Delete only ever took the layer. Now the
     panel has one pick: what is chosen in the drawing (or on a board), else the opened result or data layer, else
     the layer pressed. Its row alone is lit, and Delete, the button or the key, takes that and nothing else.
     Listed by selection, the rows are the layers of what is chosen, so there a layer is picked beside it. */
  function bimLySelIds(){return (A3D.selSet&&A3D.selSet.length)?A3D.selSet.slice():(A3D.sel?[A3D.sel]:[]);}
  function bimLyPicked(){
    var ids=bimLySelIds(),sig=ids.join(','),s;
    if(ids.length&&A3D_LY.sel&&A3D_LY.selAt!==sig)A3D_LY.sel=null;   /* chosen since the layer was pressed: the last one counts */
    if(ids.length&&!(bimLyListBy()==='selection'&&bimLayerById(A3D_LY.sel)))return {t:'obj',ids:ids};
    if(bimBdeOwnsProps())return {t:'board',ids:A3D_BDE.sel.slice()};
    s=String(A3D_LY.rsel||'');
    if(s&&(s.indexOf('res:')===0?bimResById(s.slice(4)):bimDataById(s.slice(5))))return {t:'res',id:s};
    if(bimLayerById(A3D_LY.sel))return {t:'layer',id:A3D_LY.sel};
    return null;
  }
  function bimLyIsPicked(t,id){var P=bimLyPicked();return !!P&&P.t===t&&P.id===id;}
  function bimLyPickedLayer(){var P=bimLyPicked();return P&&P.t==='layer'?P.id:null;}
  /* the layer the other buttons act on: the one pressed or just made, else the chosen object's, else the current one */
  function bimLyActLayer(){
    var P=bimLyPicked(),o=P&&P.t==='obj'?objById(P.ids[0]):null;
    return bimLayerById(A3D_LY.sel)||(o?bimLayerOf(o):null)||bimLayerById(A3D.activeLayer);
  }
  /* a layer to act on, with what is chosen in the drawing left as it is: a new layer, whose name is being typed */
  function bimLySetLayer(id){A3D_LY.sel=id;A3D_LY.selAt=bimLySelIds().join(',');}
  function bimLyLetGo(){
    var had=bimLySelIds().length>0;
    A3D.sel=null;A3D.sel2=null;A3D.selSet=[];A3D.selGrid=null;
    if(A3D_BDE.sel.length)bimBdeSelect([]);
    if(had){refreshTree();refreshProps();paint();}
  }
  function bimLyPickLayer(id){
    if(bimLyListBy()!=='selection')bimLyLetGo();
    A3D_LY.rsel=null;bimLySetLayer(id);
    refreshLayers();
  }
  /* a result's or a data layer's row: picked and opened; pressed again while it is the pick, shut */
  function bimLyPickRes(k){
    var on=bimLyIsPicked('res',k);
    bimLyLetGo();
    A3D_LY.sel=null;A3D_LY.rsel=on?null:k;
    refreshLayers();
  }
  function bimLyPickObj(id){
    var o=objById(id),why;
    if(!o)return;
    why=bimLayerPickRefusal(o);   /* the one refusal */
    if(why){a3dToast(why);return;}
    A3D_LY.sel=null;A3D_LY.rsel=null;
    A3D.sel=o.id;A3D.sel2=null;A3D.selSet=[o.id];
    refreshTree();refreshProps();paint();
  }
  function bimLyDeletePicked(){
    var P=bimLyPicked();
    if(!P){a3dToast('Press a layer or an object first, then Delete');return false;}
    if(P.t==='obj')return delSelection();
    if(P.t==='board')return bimBdeDo('del',P.ids);
    if(P.t==='res')return P.id.indexOf('res:')===0?bimResultLayerRemove(P.id.slice(4)):bimLyDataRemove(P.id);
    if(!bimLayerDelete(P.id))return false;
    A3D_LY.sel=null;refreshLayers();
    return true;
  }
  function bimLyDataRemove(k){
    var ok=bimDataRemove(k.slice(5));
    if(A3D_LY.rsel===k)A3D_LY.rsel=null;
    refreshLayers();
    return ok;
  }
  /* the Delete key with nothing chosen in the drawing: the pick, while the panel is there to show it */
  function bimLyDeleteKey(){
    var h=document.querySelector('#a3d-leftpanel .a3d-lyp');
    return !!(h&&h.getClientRects().length&&bimLyPicked())&&bimLyDeletePicked();
  }
export {
  bimLyActLayer, bimLyDataRemove, bimLyDeleteKey, bimLyDeletePicked, bimLyIsPicked, bimLyPickLayer,
  bimLyPickObj, bimLyPickRes, bimLyPickedLayer, bimLySetLayer
};
