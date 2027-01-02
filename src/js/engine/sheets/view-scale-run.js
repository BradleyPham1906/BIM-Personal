import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimSyncStatusHint } from '../drawing/plan-mode-sketch.js';
import { bimAskText } from '../ui/ask.js';
import { bimUnFeet } from '../properties/units-project.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimScOptions, bimScRead, bimScSaid } from './view-scales.js';
import { bimBobFind } from './board-objects.js';
import { A3D_BDE, bimBdeCommit, bimBdeWork } from './board-design-edit.js';
import { A3D_LDR, bimLdrKeepView, bimLdrOn, bimLdrViewNow } from './layout-view.js';
import { bimLdrOverlay } from './layout-point.js';
import { bimVd3d } from './views-panel.js';

/* view-scale-run.js -- V433 (docs/work-orders/v433/SPEC.md): the scale and the lock of the view that is chosen on the sheet, or worked in, in the
   bottom bar, where a drawing program has them; and a scale that is typed. */
var A3D_SCB={key:null};
/* the one view on the sheet the bar is about, or null. A 3D view is a picture and has no scale */
function bimSbOf(){
  var W=bimLdrOn()?bimBdeWork():null,id=W?A3D_LDR.vp||(A3D_BDE.sel.length===1?A3D_BDE.sel[0]:null):null,f=id&&bimBobFind(W.objs,id);
  return f&&f.n.t==='map'&&!bimVd3d(f.n.src,A3D.views)?{W:W,n:f.n}:null;
}
function bimSbDraw(){
  var e=document.getElementById('a3d-stscale'),q,d,feet=bimUnFeet(),key;
  if(!e)return false;
  q=bimSbOf();d=q&&bimLdrViewNow(q.n).den;key=q?q.n.id+'|'+d+'|'+!!q.n.lk+'|'+feet:'';
  if(key===A3D_SCB.key)return false;
  A3D_SCB.key=key;e.hidden=!q;
  e.innerHTML=q?'<label title="The scale of this view. The wheel changes it too, inside the view (double-click it)">Scale <select data-sbden="1"'+(q.n.lk?' disabled':'')+'>'+bimScOptions(d,feet)+'</select></label>'+
    '<button type="button" class="a3d-stbtn'+(q.n.lk?' on':'')+'" data-sblk="1" aria-pressed="'+!!q.n.lk+'" title="'+(q.n.lk?'Locked: its scale and place stay. Press to unlock':'Lock its scale and place')+'">'+(q.n.lk?'Locked':'Lock')+'</button>':'';
  return true;
}
/* {den} or {lk} on the view the bar is about, one step to undo */
function bimSbSet(o){
  var q,k;
  bimLdrKeepView();q=bimSbOf();
  if(!q)return false;
  if(o.den&&q.n.lk){a3dToast('This view is locked');return false;}
  for(k in o)if(o.hasOwnProperty(k)){if(o[k]===null)delete q.n[k];else q.n[k]=o[k];}
  bimBdeCommit(q.W,null,A3D_LDR.vp?[]:[q.n.id]);
  A3D_SCB.key=null;bimSbDraw();bimLdrOverlay();bimSyncStatusHint();
  return true;
}
/* a scale chosen in a list: a number, or own, to type one */
function bimSbPick(v){
  var q;
  if(v!=='own')return bimSbSet({den:+v});
  q=bimSbOf();A3D_SCB.key=null;bimSbDraw();refreshProps();   /* the lists say the scale it has, until one is typed */
  if(!q)return false;
  bimAskText('The view\'s scale: 1:300, or 1/8" = 1\'',bimScSaid(q.n.den,bimUnFeet()),'Set the scale',function(s){
    var d=bimScRead(s);
    if(!d)a3dToast('That is not a scale. Type it like 1:300, or 1/8" = 1\'');
    else bimSbSet({den:d});
  });
  return true;
}
function bimSbWire(bar){
  bar.addEventListener('change',function(ev){if(ev.target.hasAttribute&&ev.target.hasAttribute('data-sbden'))bimSbPick(ev.target.value);});
  bar.addEventListener('click',function(ev){if(ev.target.closest&&ev.target.closest('[data-sblk]')){var q=bimSbOf();if(q)bimSbSet({lk:q.n.lk?null:true});}});
}
export { bimSbDraw, bimSbPick, bimSbWire };
