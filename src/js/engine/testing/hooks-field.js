import { bimFmtStation } from '../site/alignment-profile.js';
import { bimRouteKind, bimRouteTargets } from '../io/file-route.js';
import { frCsv } from '../field/fr-model.js';
import { A3D_FRS, frStructOf } from '../field/fr-struct.js';
import { A3D_FRPIN, frPinWorld } from '../field/fr-pins.js';
import { A3D_FR, frData, frItem } from '../field/fr-panel.js';
import { frBytesB64, frDataUrlBytes, frReceiveBytes, frZipBuild, frZipKey } from '../field/fr-share.js';

  /* __acad3dV363: the field report, for the suite (tests/e2e/bim_phase363_field_report_check.mjs) */
  window.__acad3dV363='record,merge,bcf,zip,pins,struct,day,share,route';
  window.__a3dFieldReport={
    state:function(){return JSON.parse(JSON.stringify(frData()));},
    ui:function(){return {open:A3D_FR.open,min:A3D_FR.min,show:A3D_FR.show,view:A3D_FR.view,item:A3D_FR.item,day:A3D_FR.day,placing:!!A3D_FRPIN.placing,hits:A3D_FRPIN.hits.slice()};},
    world:function(id){var it=frItem(id);return it&&it.pin?frPinWorld(it.pin):null;},
    zipNow:function(){A3D_FR.zip=frZipBuild(frZipKey());return {name:A3D_FR.zip.name,size:A3D_FR.zip.bytes.length,b64:frBytesB64(A3D_FR.zip.bytes)};},
    receive:function(b64,name){return frReceiveBytes(frDataUrlBytes('data:application/zip;base64,'+b64),name||'report.bcfzip');},
    struct:function(){return JSON.parse(JSON.stringify({st:A3D_FRS.st,msg:A3D_FRS.msg,prog:A3D_FRS.prog,res:frData().struct}));},
    structOf:function(g){return frStructOf(g);},
    csv:function(dayId){return frCsv(frData(),dayId||'',bimFmtStation);},
    route:function(name){return bimRouteTargets(bimRouteKind(name,''),null);}
  };
