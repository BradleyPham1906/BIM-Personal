import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimAskText, bimAskYes } from '../ui/ask.js';
import { bimEsc } from '../layers/layer-manager.js';
import { refreshAssets } from '../assets/library.js';
import { savePaper } from '../core/objects-save.js';
import {
  A3D_FAMLIB, bimFamilyLibraryGet, bimFamilyLibraryRemove, bimLibEntries, bimSaveFamilyLibrary
} from '../assets/family-library.js';
import { bimLtMenuOpen } from './layout-tabs.js';
import { bimBrdRec } from './board-figures.js';
import { bimTsOf } from './type-set.js';
import { A3D_BIMG } from './board-images.js';
import { bimLvTokens } from './live-text.js';
import { bimTsStyles } from './type-draw.js';
import { bimLdrOn } from './layout-view.js';
import { bimVdSheet } from './views-panel-run.js';
import { bimTbDesignValid, bimTbStart, bimTbStarts, bimTbText } from './title-block.js';
import {
  bimTbById, bimTbData, bimTbDrawn, bimTbHas, bimTbPic, bimTbSheets, bimTbUse, bimTbUsedOn
} from './title-block-run.js';
import { bimTbeAdd, bimTbeEnd, bimTbeOn, bimTbeStart } from './title-block-edit.js';
import { bimTfPick } from './title-block-file-run.js';
import { bimPresPanelRefresh } from './presentation-panel.js';

/* title-block-list.js -- V419 (docs/work-orders/v419/SPEC.md): the title blocks to choose from, in Presentation beside the views: this project's,
   the library's, and the ones to start from. Dragged onto a sheet as a view is (views-panel-run.js), or pressed. */
var A3D_TBL={open:false,pics:{}};
function bimTbListPic(k,d,own){
  var key=k+JSON.stringify([d.w,d.h,d.objs,own]);
  if(!A3D_TBL.pics[key]){if(Object.keys(A3D_TBL.pics).length>60)A3D_TBL.pics={};A3D_TBL.pics[key]=bimTbPic(d,own,true);}
  return A3D_TBL.pics[key];
}
function bimTbListHtml(){
  var G=[['In this project',[]],['In your library',[]],['To start from',[]]],h;
  if(A3D_TBL.open){
    bimTbHas().d.forEach(function(d){var u=bimTbUsedOn({d:d.id}).length;G[0][1].push(['d:'+d.id,d.nm,u?'on '+u+(u===1?' sheet':' sheets'):'not used',bimTbListPic('d',d,bimTbHas().f)]);});
    bimLibEntries('tblock').forEach(function(e){var d=bimTbEntry(e);if(d)G[1][1].push(['l:'+e.id,e.name,'',bimTbListPic('l',d,e.f||[])]);});
    bimTbStarts().forEach(function(s){G[2][1].push(['s:'+s[0],s[1],'',bimTbListPic('s',bimTbStart(s[0]),[])]);});
  }
  h='<details class="a3d-tbl"'+(A3D_TBL.open?' open':'')+'><summary>Title blocks</summary><div class="a3d-vdnote">Drag one onto the sheet, or press it.</div>'+
    '<button type="button" class="a3d-pedit a3d-tb-from" title="Your own: a DWG or DXF as lines and fields, a PDF or a picture behind fields">From a file\u2026</button>';   /* __acad3dV422 */
  G.forEach(function(g){
    if(!g[1].length)return;
    h+='<div class="a3d-vdh">'+g[0]+'</div><div class="a3d-tbgrid">';
    g[1].forEach(function(r){h+='<button type="button" class="a3d-tbtile" data-vdsrc="tb:'+bimEsc(r[0])+'" data-vdnm="'+bimEsc(r[1])+'"><span class="pic">'+r[3]+'</span><span>'+bimEsc(r[1])+'</span>'+(r[2]?'<small>'+r[2]+'</small>':'')+'</button>';});
    h+='</div>';
  });
  return h+'</details>';
}
function bimTbListWire(panel){
  panel.addEventListener('click',function(ev){if(ev.target.closest&&ev.target.closest('.a3d-tb-from'))bimTfPick();});
  panel.addEventListener('toggle',function(ev){
    if(!ev.target.classList||!ev.target.classList.contains('a3d-tbl')||A3D_TBL.open===ev.target.open)return;
    A3D_TBL.open=ev.target.open;if(A3D_TBL.open)bimPresPanelRefresh();
  },true);
}
/* a title block pressed: where it goes, and what else can be done with it */
function bimTbListPress(spec,x,y){
  var k=spec.charAt(0),id=spec.slice(2),n=bimTbSheets().length,L=[];
  if(bimLdrOn())L.push(['On this sheet','one']);
  if(n>1||(n&&!L.length))L.push([n===1?'On the sheet':'On all '+n+' sheets, and new ones','all']);
  if(!n&&!L.length)L.push(['On a new sheet','new']);
  if(k==='d'){L.push('-',['Save to the library','save'],['Rename\u2026','name']);if(!bimTbUsedOn({d:id}).length)L.push(['Remove','gone',true]);}
  if(k==='l')L.push('-',['Remove from the library','lgone',true]);
  bimLtMenuOpen(x,y,L,function(a){
    var d;
    if(a==='one')bimTbUse(spec,false);
    else if(a==='all')bimTbUse(spec,true);
    else if(a==='new')bimTbDrop(spec);
    else if(a==='save')bimTbSave(id);
    else if(a==='name'){d=bimTbById(id);if(d)bimAskText('The title block\'s name',d.nm,'Rename',function(v){v=bimTbText(v,60);d=bimTbById(id);if(!v||!d||v===d.nm)return;pushUndo();d.nm=v;bimTbDrawn();});}
    else if(a==='gone'){pushUndo();d=bimTbData();d.d=d.d.filter(function(q){return q.id!==id;});if(d.def===id)delete d.def;bimTbDrawn();}
    else if(a==='lgone'){d=bimFamilyLibraryGet(id);if(d)bimAskYes('Remove '+d.name+' from the library?','The sheets that have it keep it.','Remove',function(){bimFamilyLibraryRemove(id);bimPresPanelRefresh();refreshAssets();});}
  });
  return true;
}
/* let go over a sheet, or beside the panel for a new one */
function bimTbDrop(spec){bimTbeEnd();return bimVdSheet()&&bimTbUse(spec,false);}

/* ---- the library: this browser's, for every project ---- */
function bimTbEntry(e){var c;if(!e||!e.tb)return null;c=JSON.parse(JSON.stringify(e.tb));c.id='tb1';return bimTbDesignValid(c);}
/* what is kept of a design there: its texts with their settings written out, the fields it has and its pictures */
function bimTbPack(d,own,St){
  var used={},imgs={},r=JSON.parse(JSON.stringify({nm:d.nm,w:d.w,h:d.h,at:d.at,objs:d.objs}));
  r.objs.forEach(function(n){
    var K,k;
    if(n.t==='image'&&n.src&&A3D_BIMG.data[n.src])imgs[n.src]=A3D_BIMG.data[n.src];
    if(n.t!=='text')return;
    K=bimTsOf(n,0,St);for(k in K)if(K.hasOwnProperty(k))n[k]=K[k];
    delete n.ps;delete n.pp;delete n.rr;
    bimLvTokens(n.s).forEach(function(t){used[t.key]=1;});
  });
  return {tb:r,f:own.filter(function(f){return used['tb.'+f.k];}),imgs:imgs};
}
function bimTbSave(id){
  var d=bimTbById(id),had;
  if(!d)return false;
  function keep(old){
    var P=bimTbPack(d,bimTbHas().f,bimTsStyles()),e=old||{id:'fam-'+Date.now().toString(36)+'-'+Math.floor(Math.random()*1e6),kind:'tblock',category:'Title blocks'};
    e.name=d.nm;e.tb=P.tb;e.f=P.f;e.imgs=P.imgs;e.thumb='data:image/svg+xml,'+encodeURIComponent(bimTbPic(d,bimTbHas().f,false));
    if(!old)A3D_FAMLIB.push(e);
    d.from=e.id;delete d.ed;
    bimSaveFamilyLibrary();savePaper();bimPresPanelRefresh();refreshAssets();
    a3dToast(d.nm+' is in the library, for your other projects in this browser');
  }
  had=bimLibEntries('tblock').filter(function(e){return e.name===d.nm;})[0];
  if(!had)keep(null);
  else bimAskYes('Replace '+d.nm+' in the library?','The projects that have it keep the one they have.','Replace',function(){keep(had);});
  return true;
}
window.__a3dTb={
  data:function(){return JSON.parse(JSON.stringify(bimTbHas()));},use:function(s,all){return bimTbUse(s,!!all);},edit:function(id){return bimTbeStart(id);},done:function(){return bimTbeEnd();},
  on:function(){return bimTbeOn();},save:function(id){return bimTbSave(id);},add:function(key){return bimTbeAdd(key);},rec:function(){return JSON.parse(JSON.stringify(bimBrdRec()));}
};
export { A3D_TBL, bimTbDrop, bimTbEntry, bimTbListHtml, bimTbListPress, bimTbListWire, bimTbSave };
