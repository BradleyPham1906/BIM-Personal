import { A3D } from '../core/state.js';
import { objById } from '../core/app-util.js';
import { TYPES } from '../core/mesh-primitives.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimIsLocked } from '../bim/import-compliance.js';
import { A3D_HID, bimHidden, bimLayerLook } from './layer-rules.js';
import { bimLayerChanged } from './select-change.js';
import { A3D_LY, BIM_LY_IC, bimLyTgl } from './layers-panel.js';
import { refreshLayers } from './analysis-data-rows.js';
import { bimEsc } from './layer-manager.js';
import { paint } from '../map/terrain-3d.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshTree } from '../sheets/presentation-panel.js';

  /* ================= __acad3dV413: an object's row has a layer's controls =================
     The owner (2026-12-28): "objects under layer should share same system like layers where i can color, show hide".
     Its colour, its eye and its lock stand in the columns of a layer's row, and a double-click renames it. An object
     hidden by its eye (o.off, saved) is as if its layer were off for it alone: not drawn, not caught, not printed.
     The right-click menu's Hide (A3D_HID) is for this visit; the same eye brings either back. */
  var BIM_LYO_NOCOL={hatch:1,dim:1,roomtag:1,opening:1,diag:1};   /* drawn in a style of their own: a dot, not a colour to change */
  function bimObjColour(o){return o.t==='sketch'?bimLayerLook(o).color:(o.col||(TYPES[o.t]||{}).c||'#7f9db8');}
  function bimObjSetColour(id,v){
    var o=objById(id);
    v=String(v||'').toLowerCase();
    if(!o||BIM_LYO_NOCOL[o.t]||!/^#[0-9a-f]{6}$/.test(v))return false;
    if(String(bimObjColour(o)).toLowerCase()===v)return true;
    pushUndo();
    if(o.t==='sketch')o.color=v;else o.col=v;   /* a line's own colour is o.color (V257) */
    refreshTree();paint();saveSoon();
    return true;
  }
  function bimObjIsOff(o){return !!o.off||bimHidden(o);}
  function bimObjSetShown(id,on){
    var o=objById(id);
    if(!o)return false;
    if(on===!bimObjIsOff(o))return true;
    if(!on||o.off)pushUndo();
    if(on){
      delete o.off;
      if(A3D_HID.ids[o.id]){delete A3D_HID.ids[o.id];A3D_HID.n--;}
    }else o.off=true;
    bimLayerChanged();
    return true;
  }
  function bimObjRename(id,name){
    var o=objById(id);
    name=String(name||'').replace(/^\s+|\s+$/g,'').slice(0,60);
    if(!o||!name||name===o.name)return false;
    pushUndo();
    o.name=name;
    refreshTree();paint();saveSoon();
    return true;
  }
  function bimLyObjHtml(o,depth){
    var sel=(A3D.sel===o.id||(A3D.selSet&&A3D.selSet.indexOf(o.id)>=0)),pin=bimIsLocked(o),off=bimObjIsOff(o);
    var ty=(o.bim&&o.bim.type)||o.t,col=bimObjColour(o),id=bimEsc(o.id),nm=bimEsc(o.name),ck=!BIM_LYO_NOCOL[o.t]&&/^#[0-9a-fA-F]{6}$/.test(col);
    return '<div class="a3d-lyobj'+(sel?' sel':'')+(off?' dim':'')+'" data-lyobj="'+id+'" draggable="true" style="padding-left:'+(22+depth*14)+
      'px" title="'+nm+' -- drag onto a layer to move it there">'+
      (ck?'<input type="color" class="a3d-lysw" data-lyocol="'+id+'" value="'+col.toLowerCase()+'" title="Color of '+nm+'" aria-label="Color of '+nm+'">'
        :'<span class="a3d-lydot" style="background:'+bimEsc(col)+'"></span>')+
      (A3D_LY.oedit===o.id?'<input type="text" class="a3d-lyren" data-lyoren="'+id+'" value="'+nm+'" maxlength="60" aria-label="Name of the object">'
        :'<span class="a3d-lynm" data-lyoname="'+id+'">'+nm+'</span>')+'<span class="a3d-lyty">'+bimEsc(ty)+'</span>'+
      bimLyTgl('lyoon',o.id,off,(off?'Show ':'Hide ')+o.name,BIM_LY_IC.off,BIM_LY_IC.on)+'<span class="a3d-lyi a3d-lyspc" aria-hidden="true"></span>'+
      bimLyTgl('lypin',o.id,pin,pin?'Unlock '+o.name:'Lock '+o.name,BIM_LY_IC.locked,BIM_LY_IC.unlocked)+'</div>';
  }
  /* the name typed: Enter or leaving the field keeps it, Escape does not */
  function bimLyObjEndEdit(inp,cancel){
    var id=inp.getAttribute('data-lyoren');
    if(A3D_LY.oedit!==id)return;
    A3D_LY.oedit=null;
    if(cancel||!bimObjRename(id,inp.value))refreshLayers();
  }
  function bimWireObjRows(panel){
    function fld(ev){var t=ev.target;return t&&t.hasAttribute&&t.hasAttribute('data-lyoren')?t:null;}
    panel.addEventListener('dblclick',function(ev){
      var n=ev.target.closest?ev.target.closest('.a3d-lyp [data-lyoname]'):null,inp;
      if(!n)return;
      A3D_LY.oedit=n.getAttribute('data-lyoname');refreshLayers();
      inp=panel.querySelector('[data-lyoren]');
      if(inp){inp.focus();inp.select();}
    });
    panel.addEventListener('change',function(ev){var t=ev.target;if(t.hasAttribute('data-lyocol'))bimObjSetColour(t.getAttribute('data-lyocol'),t.value);});
    panel.addEventListener('keydown',function(ev){
      var t=fld(ev);
      if(!t||(ev.key!=='Enter'&&ev.key!=='Escape'))return;
      ev.preventDefault();ev.stopPropagation();bimLyObjEndEdit(t,ev.key==='Escape');
    });
    panel.addEventListener('focusout',function(ev){var t=fld(ev);if(t)bimLyObjEndEdit(t,false);});
  }
export { bimLyObjHtml, bimObjColour, bimObjIsOff, bimObjSetShown, bimWireObjRows };
