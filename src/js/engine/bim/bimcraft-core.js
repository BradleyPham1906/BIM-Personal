import { bimLbBase } from '../ladybug/runtime.js';
import { BIM_CRAFT_APP } from './bimcraft-app.js';

/* bim/bimcraft-core.js -- V332: BimCraft's source core (vendor/bimcraft, Apache-2.0, unchanged;
   runtime/bimcraft/<rev>/bim-craft.min.js, global BIMCRAFT, pinned by SRI), loaded on demand. Its IfcModel draws the
   project's building into the app's model (bim/bim-model.js). DESIGN, the second building editor that first loaded it
   (V308), is gone: the building is edited in the BIM mode (docs/research/plan-building-handover.md). */

var BIM_CRAFT={rev:'60cc5666',dir:'bimcraft/60cc5666/',file:'bim-craft.min.js',global:'BIMCRAFT',
  sri:'sha256-fTjYkNjH9gWlPAgu4wg++bdmW4P9PyjMjfmevNo1NpQ=',snapMm:600,
  manifold:'assets/vendor/manifold-3d/3.5.4/manifold.js'};
var A3D_BCC={C:null,M:null,load:null,st:''};

function bimCoreSources(protocol,base){
  var p=String(protocol||''),out=[];
  if(p!=='http:'&&p!=='https:')out.push({u:'runtime/'+BIM_CRAFT.dir+BIM_CRAFT.file,sri:false});
  out.push({u:String(base)+BIM_CRAFT.dir+BIM_CRAFT.file,sri:true});
  return out;
}
/* Manifold (openings cut in the 3D meshes): BimCraft's own copy, manifold-3d 3.5.4 in its browser edition (V334: cc-ifc's
   copy retired). An ES module; a dynamic import made through the Function constructor keeps this file ES5, as the
   OpenCASCADE adapter does. A promise of the set-up module, or null: from a file:// page the browser refuses it, and
   the building is still drawn, its openings not cut. */
var bimCoreImport=null;
function bimCoreManifold(){
  var web=/^https?:$/.test(String(window.location&&window.location.protocol||''));
  if(!web)return Promise.resolve(null);
  if(!bimCoreImport)bimCoreImport=new Function('u','return import(u);');
  var u=new URL(String(bimLbBase())+BIM_CRAFT_APP.dir+BIM_CRAFT.manifold,document.baseURI).href;
  return Promise.resolve().then(function(){return bimCoreImport(u);}).then(function(mod){return mod.default();})
    .then(function(M){M.setup();return M;},function(e){console.warn('[BIM] The building engine: Manifold could not be had from '+u+'; openings are not cut in 3D',e);return null;});
}
/* BimCraft's core and Manifold: a promise of {C, M} */
function bimCoreLoad(){
  var D=A3D_BCC;
  if(D.load)return D.load;
  D.st='loading';
  D.load=bimCoreManifold().then(function(M){
    D.M=M;
    if(window[BIM_CRAFT.global])return window[BIM_CRAFT.global];
    var src=bimCoreSources(window.location&&window.location.protocol,bimLbBase()),i=0;
    return new Promise(function(res,rej){
      function next(){
        if(i>=src.length){rej(new Error('the design engine could not be loaded from '+src.map(function(s){return s.u;}).join(' or ')));return;}
        var s=src[i++],tag=document.createElement('script');
        tag.src=s.u;
        if(s.sri){tag.integrity=BIM_CRAFT.sri;tag.crossOrigin='anonymous';}
        tag.onload=function(){if(window[BIM_CRAFT.global])res(window[BIM_CRAFT.global]);else next();};
        tag.onerror=function(){if(tag.parentNode)tag.parentNode.removeChild(tag);next();};
        document.head.appendChild(tag);
      }
      next();
    });
  }).then(function(C){D.C=C;D.st='ready';return D;},function(e){D.st='failed';D.load=null;throw e;});
  return D.load;
}
export { A3D_BCC, bimCoreLoad };
