import { bimEsc } from '../layers/layer-manager.js';
import { bimUnNew, bimUnRead, bimUnStar, bimUnStarOf, bimUnText } from './units-text.js';
import {
  A3D_UNITS, bimDispLen, bimDispNum, bimLenInputToMetres, bimLenLabel, bimPropText, bimUnitLabel
} from './palette.js';
import { bimFmtLen } from '../gizmo/gizmo-handles.js';
import { bimLvGroup } from '../sheets/live-text.js';

/* units-project.js -- V374 C-12 (docs/work-orders/v374/SPEC.md): the project's unit where it is read and typed. In a project
   in metres, centimetres or millimetres every number is as it was: the functions named ...Or are handed today's text and give
   it back unless the project is in feet. The model is in metres throughout. A lot's lines are in decimal feet, as a survey
   gives them. The project's unit is told to the sister apps through the key they all read, cc-units: a browser tells the open
   frames itself (its storage event). */
function bimUnFeet(){return A3D_UNITS.key==='ft'||A3D_UNITS.key==='ft-in';}
/* after a number already written: nothing after feet and inches, which carry their marks */
function bimUnTail(){return A3D_UNITS.key==='ft-in'?'':' '+bimUnitLabel();}
function bimUnLenOr(v,t){return bimUnFeet()?bimFmtLen(v):t;}
function bimUnLotOr(v,t){return bimUnFeet()?bimUnText(v,'ft',2):t;}
function bimUnSq(v){return typeof v==='number'&&isFinite(v)?bimLvGroup(bimDispNum(v/(0.3048*0.3048),0)):'\u2014';}
function bimUnAreaOr(v,t){return bimUnFeet()?bimUnSq(v)+' ft\u00b2':t;}
function bimUnAreaRow(label,v){return bimPropText(label+(bimUnFeet()?' (ft\u00b2)':' (m\u00b2)'),bimUnFeet()?bimUnSq(v):bimDispNum(v,2));}
/* ---- typing ---- */
/* as AutoCAD writes it, 12'6-1/2": the dash before the fraction is a space */
function bimUnKeyed(s){return String(s===null||s===undefined?'':s).replace(/(\d)-(\d+\/\d)/,'$1 $2');}
/* one part of a point or a handle's value: metres, or NaN */
function bimUnPart(s){var v=bimUnRead(bimUnKeyed(s).replace(/^\s*\+/,''),A3D_UNITS.key);return v===null?NaN:v;}
/* what is being typed, as it will be read: '' when it cannot be yet. A list by commas, a length < an angle. */
function bimUnSay(buf){
  var P=String(buf).replace(/^\s*[@#]/,'').split(','),out=[],i,q,v;
  for(i=0;i<P.length;i++){
    q=P[i].split('<');v=bimUnPart(q[0]);
    if(!isFinite(v))return '';
    out.push(bimFmtLen(v)+(q.length>1?' < '+q[1]+'\u00b0':''));
  }
  return out.join(', ');
}
function bimUnTyped(buf){var s=bimUnFeet()?bimUnSay(buf.replace(/_$/,'')):'';return buf+(s?'  =  '+s:'');}
/* the marks a length in feet is typed with, taken only after a figure */
function bimUnMark(k,buf){return bimUnFeet()&&!!buf&&(k==="'"||k==='"'||k==='/');}
/* ---- fields ---- */
/* a field for a length in metres: attrs its own attributes. Left alone, it gives the length back exactly. */
function bimUnField(attrs,metres){
  return '<input type="text" inputmode="'+(bimUnFeet()?'text':'decimal')+'" autocomplete="off" spellcheck="false" data-unlen="1" data-unm="'+metres+'" '+attrs+' value="'+bimEsc(bimDispLen(metres))+'">';
}
function bimUnGet(i){
  var v=i.value===i.defaultValue&&i.getAttribute('data-unm')!==null?parseFloat(i.getAttribute('data-unm')):bimLenInputToMetres(i.value);
  return v===null?NaN:v;
}
function bimUnRow(label,attrs,metres){return '<div class="a3d-dlgrow"><label>'+bimEsc(bimLenLabel(label))+'</label>'+bimUnField(attrs,metres)+'</div>';}
/* a dialog's suggestion: 1 m is 3'-6", not 3'-3 3/8" */
function bimUnNice(m){return bimUnFeet()&&m?bimUnHalf(m):m;}
/* the nearest half foot: 3.1 m is 10'-0", not 10'-2 1/16" */
function bimUnHalf(m){return Math.round(Math.max(1,Math.round(m/0.1524))*0.1524*1e6)/1e6;}
/* under the field, while it is typed in: how it will be read (D4: a bare number is inches) */
function bimUnHint(ev){
  var i=ev.target,d=document.getElementById('a3d-unhint'),t='',r,s;
  if(i&&i.getAttribute&&i.getAttribute('data-unlen')!==null&&ev.type==='input'&&i.value!==i.defaultValue){
    s=i.value.replace(/^\s+|\s+$/g,'');
    if(s&&(bimUnFeet()||!/^-?[\d.,]*$/.test(s))){t=i.getAttribute('data-unlen')==='list'?bimUnSay(s):isFinite(r=bimUnPart(s.replace(/,/g,'x')))?bimFmtLen(r):'';t=t?'= '+t:'Not a length yet';}
  }
  if(!t){if(d)d.parentNode.removeChild(d);return;}
  if(!d){d=document.createElement('div');d.id='a3d-unhint';d.setAttribute('role','status');document.body.appendChild(d);}
  d.textContent=t;
  r=i.getBoundingClientRect();
  d.style.left=Math.max(4,Math.min(r.left,(window.innerWidth||1200)-d.offsetWidth-4))+'px';
  d.style.top=(r.bottom+d.offsetHeight+6>(window.innerHeight||800)?r.top-d.offsetHeight-3:r.bottom+3)+'px';
}
document.addEventListener('input',bimUnHint,true);
document.addEventListener('change',bimUnHint,true);
document.addEventListener('focusout',bimUnHint,true);
document.addEventListener('keydown',function(ev){if(ev.key==='Enter'||ev.key==='Escape')bimUnHint(ev);else bimUnArrow(ev);},true);
/* __acad3dV417: the arrows step a length again, as they did in a field of numbers: an inch, or a hundredth of a metre (10 mm); with Shift a
   foot, or a tenth. What is typed so waits for Enter or the next field, as anything typed there does */
function bimUnStep(m,up,big){
  var s=bimUnFeet()?(big?0.3048:0.0254):(big?0.1:0.01),n=m/s;
  return Math.round((up?Math.floor(n+1e-6)+1:Math.ceil(n-1e-6)-1)*s*1e6)/1e6;
}
function bimUnArrow(ev){
  var i=ev.target,v,up=ev.key==='ArrowUp';
  if(!up&&ev.key!=='ArrowDown'||ev.altKey||ev.ctrlKey||ev.metaKey||!i||!i.getAttribute||i.getAttribute('data-unlen')!=='1'||i.readOnly||i.disabled)return;
  v=bimUnGet(i);
  if(!isFinite(v))return;
  v=bimUnStep(v,up,ev.shiftKey);
  if(v<0&&!/^\s*-/.test(i.value)&&up===false&&bimUnGet(i)>=0)v=0;   /* a size does not go under nothing; one below zero already may */
  i.value=bimDispLen(v);i.setAttribute('data-unm',v);
  ev.preventDefault();ev.stopPropagation();
  i.dispatchEvent(new Event('input',{bubbles:true}));
}
/* ---- the project and the sister apps ---- */
function bimUnRaw(){
  try{return localStorage.getItem('cc-units');}
  catch(e){console.warn('[BIM] The unit the sister apps use could not be read.',e);return null;}
}
function bimUnTell(key){
  var raw=bimUnRaw();
  if(bimUnStarOf(raw)===key)return false;
  /* BimCraft reads a unit once chosen in its own bar before the shared one: the project's is the later choice */
  try{localStorage.setItem('cc-units',bimUnStar(raw,key));localStorage.removeItem('bimcraft.model.units');return true;}
  catch(e){console.warn('[BIM] The sister apps could not be told the project\'s unit.',e);return false;}
}
function bimUnFresh(){return bimUnNew(bimUnRaw(),typeof navigator==='undefined'?'':navigator.language);}
export {
  bimUnAreaOr, bimUnAreaRow, bimUnFeet, bimUnField, bimUnFresh, bimUnGet, bimUnHalf, bimUnKeyed, bimUnLenOr,
  bimUnLotOr, bimUnMark, bimUnNice, bimUnPart, bimUnRow, bimUnSq, bimUnTail, bimUnTell, bimUnTyped
};
