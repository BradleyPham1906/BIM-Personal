import { a3dToast } from '../core/app-util.js';
import { bimOpenProjectFileObj } from './project-file.js';
import { bimFileAsk } from './file-save.js';
import { A3D_CRAFTDOC, bimCraftDocEntry, bimCraftDocOpenFiles } from './craft-docs.js';
import { bimRvtOpen } from './revit-file.js';
import { bimHandleImportFile } from './import-entry.js';
import { bimShellSetTab } from '../ui/tool-palette.js';
import { frPanelOpen } from '../field/fr-panel.js';
import { frReceiveFile } from '../field/fr-share.js';
import { bimPdfOpen } from '../sheets/pdf-place.js';
import { hubCraftApi } from '../hub/hub.js';
import { hubCraftOf } from '../hub/craft-search.js';

/* __acad3dV347a: open any file. A file dropped on the app or chosen in Import goes to the app that reads it: the
   project file to Open, a model or site file to the app's own import, a sister app's own file to that app's tab, through
   its own Open. When more than one app reads it (a DWG, a PDF, an IFC), the person is asked once per kind of file, the
   last choice offered first. docs/research/research-open-any-file.md. */
var BIM_ROUTE_KEY='a3d-route-v1';
/* who reads what: the app's own import (io/import-entry.js), then each sister app's own Open (its page's file inputs) */
var BIM_ROUTE_READS={
  sheets:['pdf'],   /* __acad3dV424: its pages, sheets of the set */
  app:['stl','glb','gltf','skp','dxf','dwg','obj','ifc','xml','landxml','geojson','kml','kmz','cityjson','step','stp','iges','igs'],
  civil:['civilcraft','csv','txt','pnt','xyz','xml','landxml','ifc','dwg','dxf','geojson','kml','kmz','shp','zip','gpkg','tif','tiff','asc','las','laz','pdf'],
  cad:['dwg','dxf','ccsheets','pln','pla','tpl','bpn','las','laz','xyz','pts'],
  parts:['partcraft','step','stp','stl','obj','3mf','3dm','kicad_pcb','dxf','fcstd','sldprt','sldasm','sc','solidcraft'],
  takeoff:['takeoffcraft','pdf','dwg','dxf','ifc','rvt'],
  markup:['pdf','bcf','bcfzip'],
  model:['modelcraft','usd','usda','usdc','usdz','skp','dae','obj','glb','gltf','dwg','dxf','ply','stl','abc','fbx','step','stp','3dm'],
  detail:['detailcraft','ifc'],
  field:['bcf','bcfzip']   /* __acad3dV363: the Field report reads any BCF file and merges it */
};
/* a file only one app writes goes there without a question */
var BIM_ROUTE_OWN={civilcraft:'civil',ccsheets:'cad',partcraft:'parts',sc:'parts',solidcraft:'parts',takeoffcraft:'takeoff',
  modelcraft:'model',detailcraft:'detail',rvt:'revit',rfa:'revit',rte:'revit',rft:'revit'};   /* __acad3dV400: Takeoff's Open lists .rvt and then refuses it */
var BIM_ROUTE_NAMES={sheets:'Present: its pages as sheets',project:'Open as a project',app:'Our model (import)',civil:'Civil',cad:'CAD',parts:'Parts',takeoff:'Takeoff',
  markup:'Markup',model:'Model',detail:'Detail',field:'Field report',revit:'Revit file'};
/* the kind of a file, from its name and, for JSON, its first bytes: [kind, the extension that decides] */
function bimRouteKind(name,head){
  var n=String(name||'').toLowerCase(),h=String(head||'').slice(0,600),m;
  if(/\.acad3d\.json(\.gz)?$/.test(n)||(/\.json$/.test(n)&&/"app"\s*:\s*"acad3d-project"/.test(h)))return 'project';
  if(/\.gz$/.test(n))return /\.acad3d\.json\.gz$/.test(n)||/^\x1f\x8b/.test(h)?'project':'';
  if(/\.civilcraft\.json$/.test(n))return 'civilcraft';
  if(/\.partcraft\.json$/.test(n))return 'partcraft';
  if(/\.city\.json$/.test(n))return 'cityjson';
  if(/\.json$/.test(n)){
    if(/"type"\s*:\s*"CityJSON"/.test(h))return 'cityjson';
    if(/"type"\s*:\s*"(FeatureCollection|Feature)"/.test(h))return 'geojson';
    return 'json';
  }
  m=/\.([a-z0-9_]+)$/.exec(n);
  return m?m[1]:'';
}
/* the apps that read a kind, in the order they are offered: the last one chosen for it, then the app's own, then the
   sister apps' tab order */
function bimRouteTargets(kind,last){
  var out=[],k;
  if(kind==='project')return ['project'];
  if(BIM_ROUTE_OWN[kind])return [BIM_ROUTE_OWN[kind]];
  for(k in BIM_ROUTE_READS)if(BIM_ROUTE_READS.hasOwnProperty(k)&&BIM_ROUTE_READS[k].indexOf(kind)>=0)out.push(k);
  if(last&&out.indexOf(last)>0){out.splice(out.indexOf(last),1);out.unshift(last);}
  return out;
}
function bimRouteLast(kind){
  try{var s=JSON.parse(localStorage.getItem(BIM_ROUTE_KEY)||'{}');return (s&&typeof s[kind]==='string')?s[kind]:null;}catch(e){return null;}
}
function bimRouteRemember(kind,target){
  try{var s=JSON.parse(localStorage.getItem(BIM_ROUTE_KEY)||'{}')||{};s[kind]=target;localStorage.setItem(BIM_ROUTE_KEY,JSON.stringify(s));}
  catch(e){console.warn('[BIM] The choice of app for this kind of file could not be kept',e);}
}
/* the file to one app */
function bimRouteGo(target,file){
  if(target==='project'){bimOpenProjectFileObj(file);return true;}
  if(target==='app'){bimHandleImportFile(file);return true;}
  if(target==='sheets')return bimPdfOpen(file,'sheets');   /* __acad3dV424 */
  if(target==='revit')return bimRvtOpen(file);   /* __acad3dV400 */
  if(target==='field'){frPanelOpen();return frReceiveFile(file);}   /* __acad3dV363 */
  var E=bimCraftDocEntry(target),c=hubCraftOf(target),a=c&&hubCraftApi(c.block);
  if(!E||!a){a3dToast(file.name+': no app here opens it');return false;}
  if(!a.url(window.location&&window.location.protocol,'x')){a3dToast(a.name+' opens only when the app is served over the web (http or https), not from a file');return false;}
  if(!a.st.open)bimShellSetTab(a.rail);
  return new Promise(function(res,rej){
    var r=new FileReader();
    r.onload=function(){res(new Uint8Array(r.result));};
    r.onerror=function(){rej(r.error||new Error('it could not be read'));};
    r.readAsArrayBuffer(file);
  }).then(function(bytes){
    var t0=Date.now();
    return new Promise(function(res,rej){
      var go=function(){
        if(a.st.ready&&!A3D_CRAFTDOC.busy[target]){res();return;}
        if(Date.now()-t0<60000)setTimeout(go,200);else rej(new Error(a.name+' did not open in time'));
      };
      go();
    }).then(function(){return bimCraftDocOpenFiles(target,[{name:file.name,bytes:bytes}]);});
  }).then(function(){a3dToast(file.name+' opened in '+a.name);return true;},function(e){
    console.warn('[BIM] '+file.name+' could not be opened in '+a.name,e);
    a3dToast(file.name+' could not be opened in '+a.name+': '+(e&&e.message?e.message:e));
    return false;
  });
}
/* the file: its kind read, the one app that reads it, or the person asked */
function bimRouteFile(file){
  if(!file)return false;
  var slice=file.slice?file.slice(0,600):null;
  var withHead=function(head){
    var kind=bimRouteKind(file.name,head),L=bimRouteTargets(kind,bimRouteLast(kind));
    if(!L.length){a3dToast(file.name+': no app here opens .'+(kind||'this kind of file'));return false;}
    if(L.length===1)return bimRouteGo(L[0],file);
    bimFileAsk('Open '+file.name,'More than one app here opens .'+kind+' files. Which one should open it? The one you choose is offered first next time.',
      L.map(function(t,i){return {k:t,label:BIM_ROUTE_NAMES[t]||t,pri:i===0};}).concat([{k:'cancel',label:'Cancel'}]),
      function(k){if(k&&k!=='cancel'&&L.indexOf(k)>=0){bimRouteRemember(kind,k);bimRouteGo(k,file);}});
    return true;
  };
  if(slice&&/\.(json|gz)$/i.test(file.name||'')&&typeof FileReader!=='undefined'){
    var r=new FileReader();
    r.onload=function(){withHead(String(r.result||''));};
    r.onerror=function(){withHead('');};
    r.readAsBinaryString(slice);
    return true;
  }
  return withHead('');
}
/* files dropped on the app (not on a sister app's own page, which takes its own drops) */
function bimRouteDropInit(){
  var hasFiles=function(ev){var t=ev.dataTransfer&&ev.dataTransfer.types;return !!t&&[].indexOf.call(t,'Files')>=0;};
  window.addEventListener('dragover',function(ev){if(hasFiles(ev)){ev.preventDefault();try{ev.dataTransfer.dropEffect='copy';}catch(e){}}});
  window.addEventListener('drop',function(ev){
    if(!hasFiles(ev)||ev.defaultPrevented)return;
    ev.preventDefault();
    var fs=ev.dataTransfer.files,i;
    for(i=0;i<fs.length;i++)bimRouteFile(fs[i]);
  });
}
try{bimRouteDropInit();}catch(eD){console.warn('[BIM] Files dropped on the app will not open',eD);}
export { bimRouteFile, bimRouteGo, bimRouteKind, bimRouteTargets };
