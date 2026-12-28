import { A3D, el } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { bimObjColour } from '../layers/object-rows.js';
import { bimEsc } from '../layers/layer-manager.js';
import { A3D_PROP_GROUPS_OPEN } from './palette.js';
import {
  BIM_PQ_LOOK, BIM_PQ_LOOKS, bimPqFind, bimPqLess, bimPqName, bimPqStart, bimPqSum
} from './props-short.js';
import { BIM_PTABS, bimSetPropTab } from '../analysis/analyze-tab.js';
import { refreshProps } from '../site-analysis/panel.js';
import { paint } from '../map/terrain-3d.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { bimCsClean } from '../ui/clean-screen.js';

/* props-short-run.js -- V414 (docs/work-orders/v414/SPEC.md): Properties on the clean screen, short. The panel is put together as before, every
   group with its rows; here that is brought down to a line a group before it is shown. The rules are in props-short.js. The full screen
   keeps its panel as it was.
   kept: what a person opened and shut, by kind and group, remembered in this browser. A command that opens a group still sets
   A3D_PROP_GROUPS_OPEN: it holds until the group is pressed. */
var BIM_PQ_KEY='acad3dPropShort';
var A3D_PQ={kept:bimPqRead(),more:{},q:'',look:'',kind:'',sel:null};
function bimPqRead(){
  try{var o=JSON.parse(localStorage.getItem(BIM_PQ_KEY));return o&&typeof o==='object'&&!Array.isArray(o)?o:{};}
  catch(eR){return {};}
}
function bimPqKeep(){try{localStorage.setItem(BIM_PQ_KEY,JSON.stringify(A3D_PQ.kept));}catch(eK){console.warn('[BIM] Which groups of Properties are open is not remembered.',eK);}}
function bimPqOn(){return bimCsClean();}
function bimPqKeyOf(name){return A3D_PQ.kind+':'+name;}
function bimPqIsOpen(name,first,rows){
  if(A3D_PROP_GROUPS_OPEN[name]===true)return true;
  var k=A3D_PQ.kept[bimPqKeyOf(name)];
  return typeof k==='boolean'?k:bimPqStart(name,A3D_PQ.kind,first,rows);
}
/* one row of the panel, as the rules read it */
function bimPqRow(e){
  var v=e.querySelector('.a3d-pval'),l=e.querySelector('.a3d-plabel'),b=v?v.querySelectorAll('input[type=checkbox]'):[],
    f=v?v.querySelector('select,textarea,input:not([type=checkbox])'):null,s=v?v.querySelector('.a3d-pstatic'):null,t='';
  if(f)t=f.nodeName==='SELECT'?(f.selectedIndex>=0?f.options[f.selectedIndex].text:''):f.value;
  else if(v&&!b.length)t=(s||(v.querySelector('button')&&!v.querySelector('[data-propsel]')?null:v)||{textContent:''}).textContent;
  return {label:l?l.textContent.trim():'',value:String(t).trim(),field:!!(f||b.length),box:!f&&b.length>0,
    on:[].filter.call(b,function(x){return x.checked;}).length,of:b.length,head:e.classList.contains('a3d-uhead'),
    changed:!!e.querySelector('[data-propgfxreset]'),words:v?[].map.call(v.querySelectorAll('label,button'),function(x){return x.textContent;}).join(' '):''};
}
function bimPqKids(body){return [].slice.call(body.children);}
function bimPqIsRow(e){return e.classList.contains('a3d-prow');}
function bimPqRows(body){return bimPqKids(body).filter(bimPqIsRow).map(bimPqRow);}
/* the two looks of a thing are one group, one look at a time */
function bimPqLook(root){
  var G=BIM_PQ_LOOKS.map(function(l){return root.querySelector('[data-a3dpgrp="'+l.from+'"]');}),at,h,b,n=0,L;
  if(!G[0]||!G[1])return 0;
  at=(A3D_PQ.look||(A3D.presentMode?'presentation':'technical'))==='presentation'?1:0;L=BIM_PQ_LOOKS[at];
  G.forEach(function(g){n+=g.nextElementSibling.querySelectorAll('[data-propgfxreset]').length;});
  h=G[0];b=h.nextElementSibling;
  if(at)b.innerHTML=G[1].nextElementSibling.innerHTML;
  G[1].parentNode.removeChild(G[1].nextElementSibling);G[1].parentNode.removeChild(G[1]);
  h.setAttribute('data-a3dpgrp',BIM_PQ_LOOK);
  b.insertAdjacentHTML('afterbegin','<div class="a3d-pslook" role="group" aria-label="'+BIM_PQ_LOOK+'">'+BIM_PQ_LOOKS.map(function(l,i){
    return '<button type="button" data-pslook="'+l.id+'" aria-pressed="'+(i===at)+'">'+l.name+'</button>';}).join('')+'</div><div class="a3d-propnote">'+L.say+'</div>');
  return n;
}
/* the rows under More, out of sight until it is pressed; what follows a row, such as a note, goes with it. One row is not worth a press */
function bimPqTuck(name,body,rows){
  var i=-1,less=false,std=false,L=[],n=0,open=!!A3D_PQ.more[bimPqKeyOf(name)];
  bimPqKids(body).forEach(function(e){
    if(e.classList.contains('a3d-stdarea')||e.classList.contains('a3d-stdrow'))std=true;
    if(bimPqIsRow(e)){i++;less=std||bimPqLess(name,A3D_PQ.kind,rows[i]);if(less)n++;}
    if(less||std)L.push(e);
  });
  if(n<2)return;
  if(!open)L.forEach(function(e){e.hidden=true;});
  body.insertAdjacentHTML('beforeend','<button type="button" class="a3d-psmore" data-psmore="'+bimEsc(name)+'" aria-expanded="'+open+'">'+(open?'Fewer':'More ('+n+')')+'</button>');
}
function bimPqHead(h,open,title,sum){
  var b=document.createElement('button');
  b.type='button';b.className='a3d-pgrp a3d-psg';b.setAttribute('data-a3dpgrp',h.getAttribute('data-a3dpgrp'));b.setAttribute('aria-expanded',String(open));
  b.innerHTML='<span class="a3d-pgcar" aria-hidden="true">'+(open?'\u25be':'\u25b8')+'</span><span class="a3d-pgname">'+bimEsc(title)+'</span><span class="a3d-pgsum"'+(sum?' title="'+bimEsc(sum)+'"':'')+'>'+bimEsc(sum)+'</span>';
  h.parentNode.replaceChild(b,h);
}
function bimPqAll(root,changed){
  var q=A3D_PQ.kind==='model'||A3D_PQ.kind==='obj'?A3D_PQ.q.trim():'',seen={},any=0;
  [].slice.call(root.querySelectorAll('.a3d-pgrp')).forEach(function(h,at){
    var name=h.getAttribute('data-a3dpgrp'),body=h.nextElementSibling,rows,title,F,i=-1,open,pane,hs,sum;
    if(!body||!body.classList.contains('a3d-pgbody'))return;
    rows=bimPqRows(body);title=seen[name]?name:bimPqName(name,A3D_PQ.kind);seen[name]=1;   /* a file's own set may be called the same */
    if(q){
      F=bimPqFind(q,name,A3D_PQ.kind,rows);
      if(!F.any){body.parentNode.removeChild(body);h.parentNode.removeChild(h);return;}
      any++;
      if(!F.all)bimPqKids(body).forEach(function(e){
        if(bimPqIsRow(e)){i++;if(F.rows.indexOf(i)>=0)return;}
        else if(e.classList.contains('a3d-pslook'))return;
        body.removeChild(e);
      });
      pane=h.closest('[data-ptab]');
      bimPqHead(h,true,title,pane?(BIM_PTABS.filter(function(t){return t.id===pane.getAttribute('data-ptab');})[0]||{label:''}).label:'');
      return;
    }
    open=bimPqIsOpen(name,at===0,rows);
    if(open)bimPqTuck(name,body,rows);
    else{
      hs=body.querySelector('.a3d-histst');
      sum=bimPqSum(name,A3D_PQ.kind,rows,{changed:changed,state:hs?hs.textContent:'',items:body.querySelectorAll('.a3d-histd').length});
      body.parentNode.removeChild(body);
    }
    bimPqHead(h,open,title,open?'':sum);
  });
  return q?any:-1;
}
/* what the panel says, short. kind: 'model', 'obj', or '' for a board's, a grid's or an analysis's, whose groups open as they did */
function bimPqShort(html,kind){
  var t,r,n,hd,o;
  if(!bimPqOn())return html;
  if(A3D_PQ.sel!==A3D.sel||A3D_PQ.kind!==kind)A3D_PQ.q='';   /* a search is of what was shown */
  A3D_PQ.sel=A3D.sel;A3D_PQ.kind=kind;
  try{
    t=document.createElement('template');t.innerHTML=html;r=t.content;
    n=bimPqAll(r,kind==='obj'?bimPqLook(r):0);
    if(!kind)return t.innerHTML;
    hd=r.querySelector('.a3d-ptypehd');o=hd&&objById(A3D.sel);
    if(o){
      hd.insertAdjacentHTML('beforeend','<button type="button" class="a3d-pslet" data-pslet="1" title="Let go of it" aria-label="Let go of '+bimEsc(o.name)+'">\u00d7</button>');
      hd.insertAdjacentHTML('afterbegin','<span class="a3d-pscol" style="background:'+bimEsc(bimObjColour(o))+'" aria-hidden="true"></span>');
    }
    if(n>=0){
      [].forEach.call(r.querySelectorAll('.a3d-ptabpane'),function(p){p.classList.add('on');});
      if(r.querySelector('.a3d-ptabs'))r.querySelector('.a3d-ptabs').remove();
    }
    n='<div class="a3d-psq"><input type="search" data-psq="1" value="'+bimEsc(A3D_PQ.q)+'" placeholder="Find a property, such as offset" aria-label="Find a property" autocomplete="off" spellcheck="false"></div>'+
      (n===0?'<div class="a3d-propnote" role="status">No property has that name.</div>':'');
    if(hd)hd.insertAdjacentHTML('afterend',n);
    else{o=document.createElement('template');o.innerHTML=n;r.insertBefore(o.content,r.firstChild);}
    return t.innerHTML;
  }catch(eS){
    console.warn('[BIM] Properties could not be shortened; every group is shown.',eS);a3dToast('Properties is shown in full - see the console');
    return html;
  }
}
/* a group's name pressed: it opens or shuts. In a search it is gone to: the search ends, the group open where it is */
function bimPqPress(name){
  var h=el.propsbody.querySelector('[data-a3dpgrp="'+(window.CSS&&CSS.escape?CSS.escape(name):name)+'"]'),p=h&&h.closest('[data-ptab]'),found=!!A3D_PQ.q.trim();
  A3D_PQ.kept[bimPqKeyOf(name)]=found||!(h&&h.getAttribute('aria-expanded')==='true');
  delete A3D_PROP_GROUPS_OPEN[name];
  bimPqKeep();
  if(found){A3D_PQ.q='';if(p)bimSetPropTab(p.getAttribute('data-ptab'));}
  refreshProps();
  if(found){h=el.propsbody.querySelector('[data-a3dpgrp="'+(window.CSS&&CSS.escape?CSS.escape(name):name)+'"]');if(h)h.scrollIntoView({block:'nearest'});}
}
/* a command asked for a group: all of it is in view */
function bimPqAsked(name){A3D_PQ.q='';A3D_PQ.more['model:'+name]=true;}
function bimPqClick(ev){
  var b=ev.target.closest('[data-psmore],[data-pslook],[data-pslet]'),k;
  if(!b)return;
  if(b.hasAttribute('data-psmore')){k=bimPqKeyOf(b.getAttribute('data-psmore'));A3D_PQ.more[k]=!A3D_PQ.more[k];}
  else if(b.hasAttribute('data-pslook'))A3D_PQ.look=b.getAttribute('data-pslook');
  else{A3D.sel=null;A3D.sel2=null;A3D.selSet=[];refreshTree();paint();}
  refreshProps();
}
function bimPqWire(){
  var b=el.propsbody;
  if(!b)return;
  b.addEventListener('click',bimPqClick);
  b.addEventListener('input',function(ev){if(ev.target.hasAttribute('data-psq')){A3D_PQ.q=ev.target.value;refreshProps();}});
  b.addEventListener('keydown',function(ev){
    if(!ev.target.hasAttribute('data-psq')||ev.key!=='Escape'||!A3D_PQ.q)return;
    ev.preventDefault();ev.stopPropagation();A3D_PQ.q='';refreshProps();   /* the search first, then the selection */
  });
}
export { bimPqAsked, bimPqOn, bimPqPress, bimPqShort, bimPqWire };
