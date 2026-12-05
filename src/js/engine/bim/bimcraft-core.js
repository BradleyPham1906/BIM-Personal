import { bimLbBase } from '../ladybug/runtime.js';
import { bimIfcLoad } from '../io/ifc-full.js';

/* bim/bimcraft-core.js -- V332: BimCraft's source core (vendor/bimcraft, Apache-2.0, unchanged;
   runtime/bimcraft/<rev>/bim-craft.min.js, global BIMCRAFT, pinned by SRI), loaded on demand. Its IfcModel draws the
   project's building into the app's model (bim/bim-model.js). DESIGN, the second building editor that first loaded it
   (V308), is gone: the building is edited in the BIM mode (docs/research/plan-building-handover.md). */

var BIM_CRAFT={rev:'79b603f6',dir:'bimcraft/79b603f6/',file:'bim-craft.min.js',global:'BIMCRAFT',
  sri:'sha256-AYgfAWQmP/QzEQyvNHGem7P/F1n15ncRilTYoO2AfG0=',snapMm:600};
var A3D_BCC={C:null,M:null,load:null,st:''};

function bimCoreSources(protocol,base){
  var p=String(protocol||''),out=[];
  if(p!=='http:'&&p!=='https:')out.push({u:'runtime/'+BIM_CRAFT.dir+BIM_CRAFT.file,sri:false});
  out.push({u:String(base)+BIM_CRAFT.dir+BIM_CRAFT.file,sri:true});
  return out;
}
/* BimCraft's core, and Manifold from the app's IFC runtime (the same 3.5.4 BimCraft pins): a promise of {C, M} */
function bimCoreLoad(){
  var D=A3D_BCC;
  if(D.load)return D.load;
  D.st='loading';
  /* Manifold (openings cut in the 3D meshes) from the app's IFC runtime over http; from a file:// page the browser refuses
     its WebAssembly, and the building is still drawn without it */
  var web=/^https?:$/.test(String(window.location&&window.location.protocol||''));
  D.load=(web?bimIfcLoad().then(null,function(e){console.warn('[BIM] The building engine: Manifold could not be had; openings are not cut in 3D',e);return {M:null};}):Promise.resolve({M:null})).then(function(R){
    D.M=R&&R.M||null;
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
