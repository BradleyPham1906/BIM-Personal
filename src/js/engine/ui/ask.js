import { bimFileAsk } from '../io/file-save.js';
import { bimEsc } from '../layers/layer-manager.js';

/* ui/ask.js -- V417 (docs/work-orders/v417/SPEC.md): the app's own yes-or-no and its own box for a name, in place of the browser's grey
   ones: they stop the whole page, look like a warning from somewhere else, and a phone draws them over the address bar. Both stand on
   the question every save already asks in (bimFileAsk). */
/* yes(): only when the button was pressed; no(): on Cancel, Escape or a press outside */
function bimAskYes(title,text,label,yes,no){
  bimFileAsk(title,text,[{k:'yes',label:bimEsc(label),pri:true},{k:'cancel',label:'Cancel'}],function(k){if(k==='yes')yes();else if(no)no();});
  return true;
}
/* one line to type in, with what is in it now chosen; got(text): on the button or Enter */
function bimAskText(title,value,label,got){
  var d,i;
  bimFileAsk(title,'',[{k:'yes',label:bimEsc(label),pri:true},{k:'cancel',label:'Cancel'}],function(k){if(k==='yes')got(i.value);});
  d=document.getElementById('a3d-filedlg');i=document.createElement('input');
  i.type='text';i.className='a3d-filedlg-i';i.autocomplete='off';i.value=value;i.setAttribute('aria-labelledby','a3d-filedlg-t');
  d.querySelector('.a3d-filedlg-x').appendChild(i);
  i.addEventListener('keydown',function(ev){if(ev.key==='Enter'){ev.preventDefault();d.querySelector('.a3d-btn-pri').click();}});
  i.focus();i.select();
  return true;
}
window.__a3dAsk=bimAskYes;   /* the project list's Delete, outside this engine */
export { bimAskText, bimAskYes };
