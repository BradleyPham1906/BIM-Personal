import { A3D, el } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { camMid } from '../core/mesh-primitives.js';
import { selSketch } from '../drawing/plan-mode-sketch.js';
import { doPad, doPocket } from '../drawing/point-node.js';
import { bimLandXmlImport } from '../terrain/breaklines.js';
import { bimOpenProjectFileObj } from './project-file.js';
import { bimGeoImportFile } from '../properties/map-address-site-data.js';
import { dxfTextFromBytes } from './dxf-entities.js';
import { bimImportDXF } from './import-dxf.js';
import { bimImportDWG } from './dwg-io.js';
import { bimOcctImportStep } from '../solids/occt-tools.js';
import { bimImportIGES } from './iges-io.js';
import { bimImportOBJ, bimImportSTL } from './import-obj-stl.js';
import { bimImportSKP } from './sketchup-import.js';
import { bimImportGLTF } from './gltf.js';
import { bimImportIFCFull } from './ifc-full.js';
import { bimSplatImport } from '../render/splat-layer.js';
import { bimCityJsonFile } from '../map/cityjson.js';
import { closeDlg } from '../ui/touch-input.js';

  // ---- Unified import entry point ----
  function bimHandleImportFile(file){
    if(!file)return;
    var name=file.name||'import',ext=(name.split('.').pop()||'').toLowerCase();
    var reader=new FileReader();
    reader.onerror=function(){a3dToast('Failed to read '+name);};
    if(ext==='stl'){
      reader.onload=function(ev){try{bimImportSTL(ev.target.result,name);}catch(eI){console.warn('[BIM] STL import crashed:',eI);a3dToast('STL import failed: '+(eI&&eI.message?eI.message:eI));}};
      reader.readAsArrayBuffer(file);
    }else if(ext==='glb'||ext==='gltf'){   /* __acad3dV195: glTF */
      reader.onload=function(ev){bimImportGLTF(ev.target.result,name);};
      reader.readAsArrayBuffer(file);
    }else if(ext==='skp'){   /* __acad3dV163: SketchUp */
      reader.onload=function(ev){bimImportSKP(ev.target.result,name);};
      reader.readAsArrayBuffer(file);
    }else if(ext==='dxf'){
      /* __acad3dV263: read as bytes, so a binary DXF can be told from an ASCII one */
      reader.onload=function(ev){try{bimImportDXF(dxfTextFromBytes(ev.target.result),name);}catch(eI){console.warn('[BIM] DXF import crashed:',eI);a3dToast('DXF import failed: '+(eI&&eI.message?eI.message:eI));}};
      reader.readAsArrayBuffer(file);
    }else if(ext==='obj'){
      reader.onload=function(ev){try{bimImportOBJ(ev.target.result,name);}catch(eI){console.warn('[BIM] OBJ import crashed:',eI);a3dToast('OBJ import failed: '+(eI&&eI.message?eI.message:eI));}};
      reader.readAsText(file);
    }else if(ext==='ifc'){
      reader.onload=function(ev){bimImportIFCFull(ev.target.result,name);};   /* __acad3dV196: the full reader, walls and slabs when it cannot load */
      reader.readAsArrayBuffer(file);
    }else if(ext==='xml'||ext==='landxml'){   /* __acad3dV144: LandXML */
      reader.onload=function(ev){try{bimLandXmlImport(ev.target.result,name);}catch(eI){console.warn('[BIM] LandXML import crashed:',eI);a3dToast('LandXML import failed: '+(eI&&eI.message?eI.message:eI));}};
      reader.readAsText(file);
    }else if(ext==='geojson'||ext==='kml'||ext==='kmz'){   /* __acad3dV132: site data */
      bimGeoImportFile(file);
    }else if(ext==='cityjson'||(ext==='json'&&/\.city\.json$/i.test(name))){   /* __acad3dV139 */
      bimCityJsonFile(file);
    }else if(ext==='json'||ext==='gz'){   /* __acad3dV172g: a compressed project file too */
      bimOpenProjectFileObj(file);   /* __acad3dV115: the one project-file reader */
    }else if(ext==='dwg'){   /* __acad3dV252: through cc-dwg, loaded now */
      reader.onload=function(ev){bimImportDWG(ev.target.result,name);};
      reader.readAsArrayBuffer(file);
    }else if(ext==='step'||ext==='stp'){   /* __acad3dV264: through OpenCASCADE */
      reader.onload=function(ev){bimOcctImportStep(ev.target.result,name);};
      reader.readAsArrayBuffer(file);
    }else if(ext==='iges'||ext==='igs'){   /* __acad3dV270: through occt-import-js, loaded now */
      reader.onload=function(ev){bimImportIGES(ev.target.result,name);};
      reader.readAsArrayBuffer(file);
    }else if(ext==='splat'){   /* __acad3dV205: a splat capture, a backdrop in the rendered view */
      reader.onload=function(ev){try{bimSplatImport(ev.target.result,name);}catch(eI){console.warn('[BIM] Splat import crashed:',eI);a3dToast('Splat import failed: '+(eI&&eI.message?eI.message:eI));}};
      reader.readAsArrayBuffer(file);
    }else{
      a3dToast('Unsupported file type: .'+ext+' (supported: .dxf, .dwg, .ifc, .obj, .stl, .glb and .gltf, .skp SketchUp, .json project files, .geojson and .kml site data, .city.json CityJSON, .xml LandXML, .step and .iges, .splat captures; point clouds open in BIM mode)');
    }
  }

  function openPadDlg(kind){
    var s=selSketch();
    if(!s){a3dToast((kind==='pad'?'Pad':'Pocket')+' needs a sketch selected: draw one with the Sketch tools first');return;}
    closeDlg();
    var lab=kind==='pad'?'Height':'Depth';
    var d=document.createElement('div');
    d.className='a3d-dlg';
    d.innerHTML='<div class="a3d-dlghd">'+(kind==='pad'?'Pad':'Pocket')+' parameters</div>'+
      '<div class="a3d-dlgbody"><label>'+lab+'</label> <input type="number" step="any" data-a3dp="val" value="'+(kind==='pad'?'5':'2')+'"><div id="a3d-dlgerr" class="a3d-dlgerr"></div></div>'+
      '<div class="a3d-dlgft"><button data-a3dlg="cancel">Cancel</button><button data-a3dlg="ok">OK</button></div>';
    el.root.appendChild(d);
    el.dlg=d;
    var inp=d.querySelector('[data-a3dp="val"]');
    function submit(){
      var v=parseFloat(inp.value);
      if(!isFinite(v)||v<=0){document.getElementById('a3d-dlgerr').textContent=lab+' must be a positive number';return;}
      closeDlg();
      if(kind==='pad')doPad(s,v);else doPocket(s,v);
    }
    d.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('[data-a3dlg]'):null;
      if(!b)return;
      if(b.getAttribute('data-a3dlg')==='ok')submit();else closeDlg();
    });
    d.addEventListener('keydown',function(ev){
      if(ev.key==='Enter'){ev.preventDefault();ev.stopPropagation();submit();}
      else if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();closeDlg();}
    });
    inp.focus();inp.select();
  }

  function toScreen(p,V,W,H){
    var x=p[0]-V.eye[0],y=p[1]-V.eye[1],z=p[2]-V.eye[2];
    var xc=x*V.r[0]+y*V.r[1]+z*V.r[2];
    var yc=x*V.u[0]+y*V.u[1]+z*V.u[2];
    var zc=x*V.d[0]+y*V.d[1]+z*V.d[2];
    if(A3D.flat){
      var k=H*1.2/Math.max(A3D.cam.dist,0.5);
      return [camMid(W,H)+xc*k,H/2-yc*k,Math.max(-zc,0.5)];
    }
    var w=-zc;if(w<0.5)w=0.5;
    var f=H*1.2;
    return [camMid(W,H)+xc*f/w,H/2-yc*f/w,w];
  }
  function shade(hex,k){
    var n=parseInt(hex.slice(1),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;
    r=Math.max(0,Math.min(255,Math.round(r*k)));
    g=Math.max(0,Math.min(255,Math.round(g*k)));
    b=Math.max(0,Math.min(255,Math.round(b*k)));
    return 'rgb('+r+','+g+','+b+')';
  }
export { bimHandleImportFile, openPadDlg, shade, toScreen };
