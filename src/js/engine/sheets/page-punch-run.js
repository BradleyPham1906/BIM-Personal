import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimPropRow } from '../properties/palette.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimPresData, bimPresSeq } from './boards.js';
import { bimBobFind } from './board-objects.js';
import { bimBdeCommit, bimBdeSel, bimBdeSet, bimBdeWork } from './board-design-edit.js';
import {
  bimPuDay, bimPuDayText, bimPuLate, bimPuNext, bimPuPeople, bimPuRenumber, bimPuToday
} from './page-punch.js';
import { bimMkLine, bimMkName } from './page-markup.js';
import { A3D_MK } from './page-markup-run.js';

/* page-punch-run.js -- __acad3dV427 (docs/work-orders/v427/SPEC.md): numbers given in the set, and who and when beside a markup's comment and over the list. */
/* the markups of the set, and of the sheet being changed as it is now. W: its work */
function bimPuAll(W){
  var out=[];
  bimPresSeq().forEach(function(e){if(e.t==='board'&&!(W&&W.B.id===e.b.id))(e.b.objs||[]).forEach(function(n){if(n.t==='mk')out.push(n);});});
  if(W)W.objs.forEach(function(n){if(n.t==='mk')out.push(n);});
  return out;
}
/* numbers for those of add that have one somebody else has; what was given is kept with the set */
function bimPuGive(add,W){
  var P=bimPresData(),L=bimPuAll(W).filter(function(n){return add.indexOf(n)<0;});
  if(add.some(function(n){return n.no;}))P.pun=bimPuRenumber(add,L,P.pun);
  return add;
}
/* the next number for a new one */
function bimPuTake(W){var P=bimPresData();P.pun=bimPuNext(bimPuAll(W),P.pun);return P.pun;}
/* those selected onto the punch list, in the order they are on the sheet, or off it */
function bimPuPut(on){
  var W=bimBdeWork(),S=W?bimBdeSel(W):[],k=0;
  if(!W)return false;
  S.forEach(function(id){
    var n=bimBobFind(W.objs,id).n;
    if(n.t!=='mk'||n.k==='punch'||!!n.no===on)return;
    if(on)n.no=bimPuTake(W);else delete n.no;
    k++;
  });
  return k?bimBdeCommit(W,on?(k>1?k+' punch items':'On the punch list'):'Off the punch list',S):false;
}
/* who it may be for: the project's contacts, then the names used already */
function bimPuNames(){
  var C=((A3D.workflow&&A3D.workflow.contacts)||[]).map(function(c){return {to:c.name};});
  return bimPuPeople(C.concat(bimPuAll(null)));
}
/* For, Due and the punch list, for the markups L */
function bimPuFields(L){
  var a=L[0],same=function(k){return L.every(function(n){return (n[k]||'')===(a[k]||'');});},off=L.filter(function(n){return !n.no;}).length,
    pin=L.every(function(n){return n.k==='punch';}),late=L.length===1&&bimPuLate(a,bimPuToday());
  return bimPropRow('For','<input type="text" data-mkf="to" list="a3d-pu-names" maxlength="80" autocomplete="off" aria-label="Who it is for" value="'+bimEsc(same('to')?a.to||'':'')+'" placeholder="'+(same('to')?'Nobody yet':'Several')+'"><datalist id="a3d-pu-names">'+
      bimPuNames().map(function(s){return '<option value="'+bimEsc(s)+'"></option>';}).join('')+'</datalist>')+
    bimPropRow('Due','<input type="date" data-mkf="due" aria-label="When it is due" value="'+(same('due')?a.due||'':'')+'">')+
    (late?'<div class="a3d-pu-late">Late: it was due '+bimPuDayText(a.due)+'</div>':'')+
    (pin?'':'<label class="a3d-vlc"><input type="checkbox" data-mkf="no"'+(off?'':' checked')+'> <span class="nm">On the punch list'+(L.length===1&&a.no?', number '+a.no:'')+'</span></label>');
}
function bimPuSelect(f,label,now,O){
  return bimPropRow(label,'<select data-mkf="'+f+'" aria-label="'+label+'">'+O.map(function(o){return '<option value="'+bimEsc(o[0])+'"'+(o[0]===now?' selected':'')+'>'+bimEsc(o[1])+'</option>';}).join('')+'</select>');
}
function bimPuTick(f,on,label){return '<label class="a3d-vlc"><input type="checkbox" data-mkf="'+f+'"'+(on?' checked':'')+'> <span class="nm">'+label+'</span></label>';}
/* over the list. L: every markup, {B, n} */
function bimPuFilters(L){
  var N=L.map(function(q){return q.n;}),P=bimPuPeople(N),t=bimPuToday(),late=N.filter(function(n){return bimPuLate(n,t);}).length,pun=N.filter(function(n){return n.no;}).length;
  if(A3D_MK.who&&A3D_MK.who!=='-'&&!P.some(function(s){return s.toLowerCase()===A3D_MK.who.toLowerCase();}))A3D_MK.who='';   /* nobody has that name now */
  if(!pun)A3D_MK.pun=false;if(!late)A3D_MK.late=false;
  return (P.length?bimPuSelect('fwho','For',A3D_MK.who,[['','Everyone']].concat(P.map(function(s){return [s,s];}),[['-','Nobody yet']])):'')+
    bimPuSelect('fsort','Sort by',A3D_MK.sort,[['','Sheet'],['who','Who it is for'],['due','Due date'],['no','Punch number'],['sj','Subject']])+
    (pun?bimPuTick('fpun',A3D_MK.pun,'Punch items only ('+pun+')'):'')+(late?bimPuTick('flate',A3D_MK.late,'Late only ('+late+')'):'');
}
/* the heading a markup of the list stands under. sheet: its sheet's name */
function bimPuHead(n,sheet){return A3D_MK.sort==='who'?n.to||'For nobody yet':A3D_MK.sort==='due'?(n.due?bimPuDayText(n.due):'No due date'):A3D_MK.sort==='no'?(n.no?'Punch list':'Not on the punch list'):A3D_MK.sort==='sj'?bimMkName(n):sheet;}
/* for whom and when, under its name; late said in words */
function bimPuLine(n){
  var late=bimPuLate(n,bimPuToday()),s=[n.to?'For '+n.to:'',n.due?(late?'late, due ':'due ')+bimPuDayText(n.due):''].filter(Boolean).join(', ');
  return s?'<small class="a3d-pu'+(late?' late':'')+'">'+bimEsc(s.charAt(0).toUpperCase()+s.slice(1))+'</small>':'';
}
/* a field of these was changed: true when it was one */
function bimPuField(f,t){
  var v=t.value;
  if(f==='to'){bimBdeSet(null,{to:bimMkLine(v,80)||null});return true;}
  if(f==='due'){   /* a browser tells every digit typed, so a typed day is taken when the field is left or Enter is pressed; one picked, at once */
    if(!t.getAttribute('data-typed')&&(!v||bimPuDay(v)))bimBdeSet(null,{due:v||null});
    return true;
  }
  if(f==='no'){bimPuPut(t.checked);return true;}
  if(f==='fwho')A3D_MK.who=v;else if(f==='fsort')A3D_MK.sort=v;else if(f==='fpun')A3D_MK.pun=t.checked;else if(f==='flate')A3D_MK.late=t.checked;else return false;
  refreshProps();
  return true;
}
/* the keys of the day it is due. box: the panel */
function bimPuListen(box){
  function due(ev){var t=ev.target;return t&&t.getAttribute&&t.getAttribute('data-mkf')==='due'?t:null;}
  function take(t){
    var v=t.value;
    if(!t.getAttribute('data-typed'))return;
    t.removeAttribute('data-typed');
    if(v&&!bimPuDay(v))a3dToast('That is not a day it can be due');
    else if(v||!t.validity.badInput)bimBdeSet(null,{due:v||null});
  }
  box.addEventListener('keydown',function(ev){
    var t=due(ev);
    if(!t||ev.key==='Tab')return;
    if(ev.key==='Enter'){ev.preventDefault();take(t);}else t.setAttribute('data-typed','1');
  },true);
  box.addEventListener('focusout',function(ev){var t=due(ev);if(t)setTimeout(function(){take(t);},0);},true);
}
export {
  bimPuField, bimPuFields, bimPuFilters, bimPuGive, bimPuHead, bimPuLine, bimPuListen, bimPuNames, bimPuTake
};
