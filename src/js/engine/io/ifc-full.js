import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo, setUndoSuspend } from '../drawing/plan-mode-sketch.js';
import { clampLevelElev, refreshLevels } from '../bim/levels-walls-floors.js';
import { bimLayerById } from '../layers/layer-rules.js';
import { refreshLayers } from '../layers/analysis-data-rows.js';
import { bimPropGroup, bimPropText } from '../properties/palette.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimImportIFC } from './import-ifc.js';
import { bimSkpLayer } from './sketchup-import.js';
import { A3D_TOE, bimToeRead } from './thatopen-runtime.js';
import { bimHandleImportFile } from './import-entry.js';
import { paint } from '../map/terrain-3d.js';
import { fitScene } from '../ui/tool-palette.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshTree } from '../sheets/presentation-panel.js';

/* __acad3dV196: full IFC import. __acad3dV334: through That Open alone (io/thatopen-runtime.js; cc-ifc retired). Every
   element with geometry comes in as one locked solid, in its own colour, with its openings cut, on a layer for its
   IFC class under a layer named after the file; its GlobalId, storey and property sets are kept for Properties; the
   storeys become levels. When That Open cannot be loaded the walls-and-slabs reader (import-ifc.js) is used. */
  var BIM_IFC={maxTris:1500000,warnTris:300000,maxSets:40,maxProps:80,maxText:200};
  function bimIfcVal(v){
    if(v==null)return '';
    if(typeof v==='object'&&v.value!==undefined)v=v.value;
    if(typeof v==='number')return String(Math.abs(v)>=1e-4||v===0?+v.toPrecision(6):v);
    if(typeof v==='boolean')return v?'Yes':'No';
    if(Array.isArray(v))return v.map(bimIfcVal).join(', ');
    return String(v);
  }
  /* every element's meshes, in metres with +Y up, as parts: [{id, type, guid, name, col, opacity, mesh}], each element
     one welded mesh (all its pieces), in the colour that covers most of it; at most maxTris triangles */
  /* the storeys, as levels: [{id, name, elev}] (metres, in the model's frame) */
  /* element id -> the storey (or other spatial element) that holds it */
  /* a property set or quantity set line as {name, rows: [[name, value]]} */
  /* the file read: {parts, storeys, holder, tris, cut, skipped, notes, booleans, schema} (async, for the property sets) */
  /* __acad3dV206 WO-09: the file read through That Open (io/thatopen-runtime.js, the owner's choice of 2026-11-13).
     __acad3dV334: That Open alone; cc-ifc, which read it when That Open could not, is retired (plan-building-handover.md) */
  function bimIfcReadAny(bytes){
    var text='';
    try{text=new TextDecoder('utf-8').decode(bytes.subarray(0,Math.min(bytes.length,4194304)));}catch(eT){text='';}
    return bimToeRead(bytes,text).then(function(D){D.engine='That Open';return D;});
  }
  /* IfcWallStandardCase -> IfcWall: the class an element's layer is named after */
  function bimIfcClass(t){return String(t||'IfcProduct').replace(/StandardCase$|ElementedCase$/,'');}
  var BIM_IFC_KIND={IfcWall:'wall',IfcSlab:'floor'};
  function bimIfcImportBuffer(buf,filename){
    var name=String(filename||'model.ifc'),stem=name.replace(/^.*[\\\/]/,'').replace(/\.ifc$/i,'')||'IFC',t0=Date.now();
    var bytes=buf instanceof Uint8Array?buf:new Uint8Array(buf);
    return bimIfcReadAny(bytes).then(function(D){
      var tRead=Date.now()-t0;
      if(!D.parts.length)throw new Error('no elements with geometry in '+name);
      var made=[],ids=[],byClass={},names={},levels=0,i;
      for(i=0;i<D.storeys.length;i++)names[D.storeys[i].id]=D.storeys[i].name;
      pushUndo();
      setUndoSuspend(true);
      var was=A3D.activeLayer;
      try{
        var fl=bimSkpLayer(stem,'#c7bfae',null,made).ly;
        if(!fl)throw new Error('the layer '+stem+' could not be made');
        for(i=0;i<D.storeys.length;i++){
          var s=D.storeys[i],ln=s.name+' (IFC)';
          if(s.elev==null||A3D.levels.some(function(l){return l.name===ln;}))continue;
          A3D.levels.push({id:'lvl-'+Date.now().toString(36)+'-'+(A3D.seq++),name:ln,elev:clampLevelElev(s.elev),height:3});
          levels++;
        }
        for(i=0;i<D.parts.length;i++){
          var q=D.parts[i],cls=bimIfcClass(q.type),glass=q.opacity<0.99,key=cls+(glass?'|g':'');
          if(!byClass[key]){
            var cl=bimSkpLayer(cls,q.col,fl.id,made);
            if(glass){
              var pct=Math.max(5,Math.min(90,Math.round((1-q.opacity)*20)*5)),sl=bimSkpLayer(cls+' - see-through',q.col,(cl.ly||fl).id,made);
              if(sl.fresh)sl.ly.transparency=pct;
              byClass[key]=sl.ly||cl.ly||fl;
            }else byClass[key]=cl.ly||fl;
          }
          var hold=D.holder[q.id],bim={type:BIM_IFC_KIND[cls]||'ifc',imported:true,ifcType:q.type,guid:q.guid,
            storey:hold!=null&&names[hold]?names[hold]:'',file:name.slice(0,120),psets:q.psets||[]};
          var o={id:'a3d-'+Date.now().toString(36)+'-'+(A3D.seq++),t:'solid',name:(q.name||cls+' '+q.id).slice(0,80),col:q.col,
            pos:[0,0,0],mesh:q.mesh,layer:byClass[key].id,locked:true,bim:bim};
          A3D.objs.push(o);ids.push(o.id);
        }
      }finally{setUndoSuspend(false);}
      if(bimLayerById(was))A3D.activeLayer=was;
      refreshTree();refreshLevels();refreshLayers();refreshProps();fitScene();paint();saveSoon();
      return {ids:ids,layers:made,levels:levels,coord:D.coord,triangles:D.tris,cut:D.cut,skipped:D.skipped,notes:D.notes,booleans:D.booleans,ms:Date.now()-t0,
        engine:D.engine||'',stages:D.ms||null,readMs:tRead,
        text:'IFC'+(D.schema?' ('+D.schema+')':'')+': '+ids.length+' element'+(ids.length===1?'':'s')+' from '+name+', '+levels+' level'+(levels===1?'':'s')+
          ', on the '+stem+' layer by class'+
          (D.booleans?'':'; openings not cut (the geometry library could not be loaded)')+
          (D.cut?'; stopped at '+BIM_IFC.maxTris+' triangles, the rest left out':'')+
          (D.tris>BIM_IFC.warnTris?'; a large model: the project file grows with it':'')+
          (D.notes.length?'; not drawn: '+D.notes.slice(0,2).join('; '):'')};
    });
  }
  /* Import's .ifc: the full reader, or the walls-and-slabs one when the runtime cannot be had */
  function bimImportIFCFull(buf,filename){
    var name=String(filename||'model.ifc');
    a3dToast('Reading '+name+' (the first time loads the IFC engine)...');
    return bimIfcImportBuffer(buf,name).then(function(r){a3dToast(r.text);return r;},function(e){
      var s=String(e&&e.message||e);
      console.warn('[BIM] IFC import: '+s,e);
      if(A3D_TOE.st!=='ready'){
        a3dToast('The IFC engine could not be loaded, so only walls and slabs are read');
        var text='';
        try{text=new TextDecoder('utf-8').decode(buf);}catch(eD){text='';}
        if(text)bimImportIFC(text,name);
        return {error:s,fallback:true};
      }
      a3dToast('IFC import failed: '+s);
      return {error:s};
    });
  }
  /* Properties: the IFC rows of an imported element (class, GlobalId, storey, then each property set as a group) */
  function bimIfcPropsHtml(o){
    var b=o&&o.bim;
    if(!b||!b.ifcType||!b.guid)return '';
    var h='',rows=bimPropText('IFC Class',b.ifcType)+bimPropText('GlobalId',b.guid)+(b.storey?bimPropText('Storey',b.storey):'')+
      (b.file?bimPropText('File',b.file):'');
    h+=bimPropGroup('IFC',rows);
    (b.psets||[]).forEach(function(s){
      h+=bimPropGroup(s.name,s.rows.map(function(r){return bimPropText(r[0],r[1]);}).join(''));
    });
    return h;
  }
  function bimIfcPick(){
    var inp=document.createElement('input');
    inp.type='file';inp.accept='.ifc';
    inp.onchange=function(){var f=inp.files&&inp.files[0];if(f)bimHandleImportFile(f);};
    inp.click();
    return true;
  }
export { BIM_IFC, bimIfcClass, bimIfcImportBuffer, bimIfcPick, bimIfcPropsHtml, bimImportIFCFull };
