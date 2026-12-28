import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimAskText, bimAskYes } from '../ui/ask.js';
import { bimLayerChain, bimLayerEff, bimWithViewLayers } from '../layers/layer-rules.js';
import { BIM_LY_IC, bimLayerContents, bimLayerTree, bimLyTgl } from '../layers/layers-panel.js';
import { bimResSwatch } from '../layers/analysis-data-rows.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimPropGroup, bimPropRow } from '../properties/palette.js';
import { bimResGone } from '../analysis/results-layers.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimMapSettings } from '../map/map-tiles.js';
import { bimDataList } from '../map/data-layers.js';
import { bimLyLabel } from './layouts.js';
import { bimPresData, bimPresSeq } from './boards.js';
import { bimBoardLabel } from './board-figures.js';
import { A3D_BDE, bimBdeWork } from './board-design-edit.js';
import { bimTbDrawn } from './title-block-run.js';
import {
  bimVlByName, bimVlFind, bimVlFlip, bimVlGive, bimVlHides, bimVlName, bimVlNewId
} from './view-layers.js';


/* view-layers-run.js -- __acad3dV420: Layers in this view, in Properties: an eye for each layer, a set of them under a name, and the same
   given to other views (docs/work-orders/v420/SPEC.md). view-layers.js has what is kept; layers/layer-rules.js hides while a view is drawn. */
var A3D_VLR={copy:false,pick:{}};
function bimVlSets(){return (A3D.pres&&A3D.pres.ls)||[];}
function bimVlOf(n){return bimVlHides(n,bimVlSets());}
/* a view drawn, or read for its points, with its own layers */
function bimVlIn(n,f){return bimWithViewLayers(bimVlOf(n),f);}
/* every view of the set: [{B, n}] */
function bimVlViews(){
  var out=[];
  bimPresSeq().forEach(function(e){if(e.t==='board')(e.b.objs||[]).forEach(function(n){if(n.t==='map')out.push({B:e.b,n:n});});});
  return out;
}
function bimVlUsing(id){return bimVlViews().filter(function(q){return q.n.vs===id;});}
function bimVlCount(k,one){return k+' '+one+(k===1?'':'s');}
/* the selected views, as they are in the record */
function bimVlSel(){
  var W=bimBdeWork(),B=W&&W.B;
  return B&&!B.tbed?(B.objs||[]).filter(function(n){return n.t==='map'&&A3D_BDE.sel.indexOf(n.id)>=0;}):[];
}
/* what a view could show: [{id, nm, d, off, sw}]; off: hidden in the whole project, so no view has it */
function bimVlRows(hid){
  var C=bimLayerContents(),keep={},out=[];
  bimLayerTree().forEach(function(t){
    if(!(C[t.ly.id]||[]).length&&hid.indexOf(t.ly.id)<0)return;
    bimLayerChain(t.ly).forEach(function(l){keep[l.id]=1;});
  });
  bimLayerTree().forEach(function(t){var s;if(keep[t.ly.id]){s=bimLayerEff(t.ly);out.push({id:t.ly.id,nm:t.ly.name,d:t.depth,off:!s.on||s.frozen,sw:t.ly.color,up:bimLayerChain(t.ly).slice(1).some(function(l){return hid.indexOf(l.id)>=0;})});}});
  bimDataList().forEach(function(L){if(L.visible||hid.indexOf(L.id)>=0)out.push({id:L.id,nm:L.name,d:0,off:!L.visible,sw:L.color});});
  (A3D.resultLayers||[]).forEach(function(R){if(!bimResGone(R)&&(R.visible!==false||hid.indexOf(R.id)>=0))out.push({id:R.id,nm:R.name,d:0,off:R.visible===false,sw:bimResSwatch(R)});});
  if(bimMapSettings().style!=='off')out.push({id:'basemap',nm:'Map underneath',d:0,off:false,sw:''});
  return out;
}
function bimVlBtn(a,label,title){return '<button type="button" class="a3d-pedit" data-vla="'+a+'" title="'+bimEsc(title)+'">'+bimEsc(label)+'</button>';}
function bimVlPropsHtml(){
  var L=bimVlSel(),n=L[0],hid,S=bimVlSets(),set,h='',R,same;
  if(!n)return '';
  hid=bimVlOf(n);set=n.vs?bimVlFind(S,n.vs):null;R=bimVlRows(hid);
  same=L.every(function(q){return (q.vs||'')===(n.vs||'')&&bimVlOf(q).slice().sort().join('|')===hid.slice().sort().join('|');});
  if(S.length)h+=bimPropRow('Use','<select data-vls="1" aria-label="Saved layers for this view"><option value="">'+(set?'Its own':'Its own layers')+'</option>'+S.map(function(s){return '<option value="'+s.id+'"'+(set===s?' selected':'')+'>'+bimEsc(s.nm)+'</option>';}).join('')+'</select>');
  if(!same)h+='<div class="a3d-pnote">These views do not show the same layers. A change here is made in all '+L.length+'.</div>';
  h+='<div class="a3d-vl">'+R.map(function(r){
    var on=hid.indexOf(r.id)<0;
    return '<div class="a3d-vlr'+(on&&!r.off&&!r.up?'':' dim')+'" style="padding-left:'+(r.d*14)+'px">'+
      (r.off?'<span class="a3d-vlsp"></span><span class="a3d-vloff">Off in the model</span>':bimLyTgl('vlt',r.id,!on,(on?'Hide ':'Show ')+r.nm+' in this view',BIM_LY_IC.off,BIM_LY_IC.on))+
      '<span class="a3d-lydot"'+(/^#[0-9a-fA-F]{6}$/.test(r.sw||'')?' style="background:'+r.sw+'"':'')+'></span><span class="nm">'+bimEsc(r.nm)+'</span></div>';
  }).join('')+'</div>';
  h+='<div class="a3d-bdeacts">'+(hid.length?bimVlBtn('all','Show all','Every layer the model shows'):'')+bimVlBtn('save','Save as\u2026','Keep these layers under a name, to use in other views')+
    (bimVlViews().length>L.length?bimVlBtn('copy','Copy to\u2026','The same layers in other views'):'')+(set?bimVlBtn('del','Delete \u201c'+set.nm+'\u201d','The views that use it keep their layers'):'')+'</div>';
  if(A3D_VLR.copy)h+=bimVlCopyHtml(L);
  h+='<div class="a3d-pnote">'+(set?'\u201c'+bimEsc(set.nm)+'\u201d is used by '+bimVlCount(bimVlUsing(set.id).length,'view')+'. Hiding or showing a layer here gives this view its own layers.':'Only '+(L.length>1?'these views change':'this view changes')+', on screen and in print. The model stays as it is.')+'</div>';
  return bimPropGroup(L.length>1?'Layers in these views':'Layers in this view',h);
}
function bimVlCopyHtml(L){
  var last='',h='';
  bimVlViews().forEach(function(q){
    var k=q.B.id+'/'+q.n.id;
    if(L.indexOf(q.n)>=0)return;
    if(last!==q.B.id){last=q.B.id;h+='<div class="a3d-vlh">'+bimEsc(bimLyLabel(q.B.num||'',bimBoardLabel(q.B)))+'</div>';}
    h+='<label class="a3d-vlc"><input type="checkbox" data-vlc="'+bimEsc(k)+'"'+(A3D_VLR.pick[k]?' checked':'')+'> <span class="nm">'+bimEsc(q.n.nm||'View')+'</span></label>';
  });
  return '<div class="a3d-vlcopy">'+h+'<div class="a3d-bdeacts">'+bimVlBtn('put','Copy','The views ticked get these layers')+bimVlBtn('shut','Cancel','Nothing is copied')+'</div></div>';
}
/* one undo step: the views given what they hide, all that shows them drawn again */
function bimVlPut(L,set,hide){
  if(!L.length)return false;
  pushUndo();
  L.forEach(function(n){bimVlGive(n,set,hide);});
  bimTbDrawn();
  return true;
}
function bimVlToggle(id){
  var L=bimVlSel(),n=L[0],s=n&&n.vs?bimVlFind(bimVlSets(),n.vs):null;
  if(!n)return false;
  bimVlPut(L,null,bimVlFlip(bimVlOf(n),id));
  if(s)a3dToast('This view has its own layers now. \u201c'+s.nm+'\u201d is as it was: Save as, with the same name, changes it');
  return true;
}
function bimVlSave(nm){
  var L=bimVlSel(),S=bimVlSets(),s,hide,u;
  nm=bimVlName(nm);
  if(!L.length)return false;
  if(!nm){a3dToast('Give it a name first');return false;}
  hide=bimVlOf(L[0]).slice();s=bimVlByName(S,nm);
  function keep(){
    pushUndo();
    if(!s){s={id:bimVlNewId(S),nm:nm};bimPresData().ls=S.concat([s]);}
    s.hide=hide;
    L.forEach(function(n){bimVlGive(n,s.id);});
    bimTbDrawn();
    a3dToast('\u201c'+s.nm+'\u201d is kept. Choose it under Use in any view');
  }
  if(!s){keep();return true;}
  u=bimVlUsing(s.id).filter(function(q){return L.indexOf(q.n)<0;}).length;
  bimAskYes('Replace \u201c'+s.nm+'\u201d?',u?bimVlCount(u,'other view')+' using it will show the same layers.':'No other view uses it.','Replace',keep);
  return true;
}
function bimVlDelete(){
  var n=bimVlSel()[0],s=n&&n.vs?bimVlFind(bimVlSets(),n.vs):null,P=bimPresData();
  if(!s)return false;
  pushUndo();
  bimVlUsing(s.id).forEach(function(q){bimVlGive(q.n,null,s.hide);});
  P.ls=P.ls.filter(function(x){return x!==s;});if(!P.ls.length)delete P.ls;
  bimTbDrawn();
  a3dToast('\u201c'+s.nm+'\u201d is deleted. The views that used it look the same');
  return true;
}
function bimVlDo(a){
  var L=bimVlSel(),n=L[0],T,s;
  if(!n)return;
  if(a==='all')bimVlPut(L,null,[]);
  else if(a==='save'){s=n.vs?bimVlFind(bimVlSets(),n.vs):null;bimAskText('Save these layers as',s?s.nm:'','Save',bimVlSave);}
  else if(a==='del')bimVlDelete();
  else if(a==='copy'||a==='shut'){A3D_VLR.copy=a==='copy'&&!A3D_VLR.copy;A3D_VLR.pick={};refreshProps();}
  else if(a==='put'){
    T=bimVlViews().filter(function(q){return A3D_VLR.pick[q.B.id+'/'+q.n.id];}).map(function(q){return q.n;});
    if(!T.length){a3dToast('Tick the views to copy to');return;}
    A3D_VLR.copy=false;A3D_VLR.pick={};
    bimVlPut(T,n.vs&&bimVlFind(bimVlSets(),n.vs)?n.vs:null,bimVlOf(n));
    a3dToast(bimVlCount(T.length,'view')+(T.length===1?' shows':' show')+' the same layers now');
  }
}
/* once, on the panel's body; a change is read before the panel's own handlers draw it again */
function bimVlListen(el){
  if(!el||el.getAttribute('data-vlwired'))return;
  el.setAttribute('data-vlwired','1');
  el.addEventListener('click',function(ev){
    var t=ev.target&&ev.target.closest?ev.target.closest('[data-vlt],[data-vla]'):null;
    if(!t)return;
    ev.stopPropagation();
    if(t.hasAttribute('data-vlt'))bimVlToggle(t.getAttribute('data-vlt'));else bimVlDo(t.getAttribute('data-vla'));
  });
  el.addEventListener('change',function(ev){
    var t=ev.target,k=t&&t.getAttribute&&t.getAttribute('data-vlc'),L;
    if(k){ev.stopPropagation();if(t.checked)A3D_VLR.pick[k]=1;else delete A3D_VLR.pick[k];return;}
    if(t&&t.hasAttribute&&t.hasAttribute('data-vls')){ev.stopPropagation();L=bimVlSel();if(L.length)bimVlPut(L,t.value||null,t.value?null:bimVlOf(L[0]));}
  },true);
}
export { bimVlIn, bimVlListen, bimVlOf, bimVlPropsHtml };
