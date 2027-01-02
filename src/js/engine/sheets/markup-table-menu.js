import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimAskText, bimAskYes } from '../ui/ask.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimPropRow } from '../properties/palette.js';
import { bimPresData } from './boards.js';
import { bimMoCols, bimMoKeep, bimMoLine, bimMoNext, bimMoStats, bimMoTake } from './markup-own.js';
import { bimMkStat } from './page-markup.js';
import { bimMlChoices, bimMlMove, bimMlOrder } from './markup-table.js';
import {
  A3D_ML, bimMlDraw, bimMlKept, bimMlPut, bimMlRows, bimMlSet, bimMlSort
} from './markup-table-run.js';

/* markup-table-menu.js -- __acad3dV429 (docs/work-orders/v429/SPEC.md): what opens from the markup table: a column's own menu, which columns are shown,
   and the columns and statuses the project adds. */
var A3D_MLM={el:null,what:'',from:null};
var BIM_MLM_T=[['text','Words'],['num','A number, added up'],['pick','One of several choices'],['tick','Yes or no']];
function bimMlMenuShut(back){
  var M=A3D_MLM;
  if(!M.el)return;
  document.removeEventListener('pointerdown',bimMlmOut,true);
  if(M.el.parentNode)M.el.parentNode.removeChild(M.el);
  M.el=null;M.what='';
  if(back&&M.from&&document.contains(M.from))M.from.focus({preventScroll:true});
}
function bimMlmOut(ev){if(A3D_MLM.el&&!A3D_MLM.el.contains(ev.target)&&!(ev.target.closest&&ev.target.closest('#a3d-filedlg')))bimMlMenuShut();}
function bimMlmBtn(a,t,off,bad){return '<button type="button" class="u-row'+(bad?' bad':'')+'" data-mlx="'+a+'"'+(off?' disabled':'')+'>'+bimEsc(t)+'</button>';}
function bimMlmCol(id){
  var c=A3D_ML.all.filter(function(q){return q.id===id;})[0],F=A3D_ML.F,on=F.c[id],L,i;
  if(!c)return '';
  L=bimMlChoices(bimMlRows(),F,A3D_ML.cols,id);i=A3D_ML.cols.indexOf(c);
  return bimMlmBtn('asc','Sort, first to last')+bimMlmBtn('desc','Sort, last to first')+'<hr><div class="hd">Show only</div>'+
    (L.length>8?'<input type="search" class="u-field" data-mlxf="1" placeholder="Find" aria-label="Find a value">':'')+
    '<div class="ls">'+L.map(function(q,k){return '<label><input type="checkbox" data-mlv="'+k+'"'+(!on||on.indexOf(q[0])>=0?' checked':'')+'><span>'+bimEsc(q[0].replace(/\s+/g,' ')||'(empty)')+'</span><small>'+q[1]+'</small></label>';}).join('')+'</div>'+
    bimMlmBtn('every','Show every one',!on)+'<hr>'+bimMlmBtn('left','Move left',i<1)+bimMlmBtn('right','Move right',i>=A3D_ML.cols.length-1)+bimMlmBtn('hide','Hide',A3D_ML.cols.length<2)+
    (c.own?'<hr>'+bimMlmBtn('ren','Rename')+(c.t==='pick'?bimMlmBtn('pick','Its choices'):'')+bimMlmBtn('drop','Delete the column',false,true):'');
}
function bimMlmCols(){
  var on=A3D_ML.cols;
  return '<div class="hd">Columns</div><div class="ls">'+bimMlOrder(A3D_ML.all,bimMlSet()).map(function(c){return '<label><input type="checkbox" data-mlon="'+c.id+'"'+(on.indexOf(c)>=0?' checked':'')+'><span>'+bimEsc(c.nm)+'</span></label>';}).join('')+'</div>'+
    bimMlmBtn('plain','As they were at first')+'<hr><div class="hd">New column, for this project</div>'+BIM_MLM_T.map(function(q){return bimMlmBtn('new:'+q[0],q[1],bimMoCols().length>=20);}).join('');
}
function bimMlmStats(){
  var S=bimMoStats();
  return '<div class="hd">Statuses of this project</div>'+(S.length?'<div class="ls">'+S.map(function(q){return '<div class="r"><span>'+bimEsc(q.nm)+'<small>counts as '+bimMkStat(q.as).toLowerCase()+'</small></span><button type="button" class="u-ib" data-mlx="sren:'+q.id+'" aria-label="Rename '+bimEsc(q.nm)+'" title="Rename">\u270e</button><button type="button" class="u-ib" data-mlx="sdrop:'+q.id+'" aria-label="Delete '+bimEsc(q.nm)+'" title="Delete">\u00d7</button></div>';}).join('')+'</div>':'<p>Open, Accepted, Rejected and Completed are always there.</p>')+
    '<hr><div class="hd">New status, which counts as</div>'+['open','done','acc','rej'].map(function(k){return bimMlmBtn('snew:'+k,bimMkStat(k),S.length>=20);}).join('');
}
function bimMlmHtml(){var w=A3D_MLM.what;return w==='cols'?bimMlmCols():w==='stats'?bimMlmStats():bimMlmCol(w.slice(4));}
function bimMlmDraw(){
  var M=A3D_MLM,a,s,k;
  if(!M.el)return;
  a=document.activeElement;k=a&&M.el.contains(a)?[].indexOf.call(M.el.querySelectorAll('button,input'),a):-1;s=M.el.querySelector('.ls');s=s?s.scrollTop:0;
  M.el.innerHTML=bimMlmHtml();
  a=M.el.querySelector('.ls');if(a)a.scrollTop=s;
  if(k>=0){a=M.el.querySelectorAll('button,input')[k];if(a)a.focus({preventScroll:true});}
}
/* what: 'col:' and its key, 'cols', 'stats'; or 'move:' a column ':' the one it is dropped on. from: the button */
function bimMlMenu(what,from){
  var M=A3D_MLM,e,r,b,q,same=M.el&&M.what===what;
  if(what.indexOf('move:')===0){q=what.split(':');if(bimMlMove(A3D_ML.all,bimMlSet(),q[1],q[2])){bimMlKept();bimMlDraw();}return;}
  bimMlMenuShut();
  if(same)return;
  M.what=what;M.from=from;
  e=M.el=document.createElement('div');e.className='a3d-mlm';e.setAttribute('role','dialog');e.setAttribute('aria-label',what==='cols'?'Columns':what==='stats'?'Statuses':'The column');
  e.innerHTML=bimMlmHtml();document.body.appendChild(e);
  r=from.getBoundingClientRect();b=e.getBoundingClientRect();
  e.style.left=Math.max(8,Math.min(r.left,window.innerWidth-b.width-8))+'px';e.style.top=Math.max(8,r.top-b.height-4>=8?r.top-b.height-4:Math.min(r.bottom+4,window.innerHeight-b.height-8))+'px';
  e.addEventListener('click',function(ev){var t=ev.target.closest('[data-mlx]');if(t)try{bimMlmDo(t.getAttribute('data-mlx'));}catch(er){console.warn('[BIM] The markup table could not do that',er);a3dToast('That did not work: '+(er&&er.message||er));}});
  e.addEventListener('change',bimMlmTick);
  e.addEventListener('input',function(ev){
    var w=ev.target.hasAttribute('data-mlxf')?ev.target.value.toLowerCase():null;
    if(w!==null)[].forEach.call(e.querySelectorAll('.ls label'),function(l){l.hidden=l.querySelector('span').textContent.toLowerCase().indexOf(w)<0;});
  });
  e.addEventListener('keydown',function(ev){ev.stopPropagation();if(ev.key==='Escape'){ev.preventDefault();bimMlMenuShut(true);}});
  document.addEventListener('pointerdown',bimMlmOut,true);
  b=e.querySelector('button:not([disabled]),input');if(b)b.focus({preventScroll:true});
}
function bimMlmTick(ev){
  var t=ev.target,K=bimMlSet(),id=t.getAttribute('data-mlon'),c,L,on,i,F=A3D_ML.F.c;
  if(id){
    c=A3D_ML.all.filter(function(q){return q.id===id;})[0];
    if(!t.checked&&A3D_ML.cols.length<2){t.checked=true;a3dToast('One column has to stay');return;}
    if(c.on){if(t.checked)delete K.h[id];else K.h[id]=1;}else if(t.checked)K.n[id]=1;else delete K.n[id];
    bimMlKept();bimMlDraw();return;
  }
  if(!t.hasAttribute('data-mlv'))return;
  id=A3D_MLM.what.slice(4);L=bimMlChoices(bimMlRows(),A3D_ML.F,A3D_ML.cols,id).map(function(q){return q[0];});i=L[+t.getAttribute('data-mlv')];
  if(!F[id]&&!t.checked)on=[i];   /* the first press with all of them ticked: that one alone */
  else{on=(F[id]||[]).filter(function(s){return s!==i;});if(t.checked)on.push(i);}
  if(!on.length||on.length===L.length)delete F[id];else F[id]=on;
  bimMlDraw();bimMlmDraw();
}
/* the project's own, as they are to be; fn: what that changes in the markups */
function bimMlmOwn(f,fn){
  var p=JSON.parse(JSON.stringify(bimPresData().ml||{}));
  p.c=p.c||[];p.s=p.s||[];f(p);p=bimMoKeep(p);
  bimMlPut(fn?null:[],fn||function(){return false;},function(){if(p)A3D.pres.ml=p;else delete A3D.pres.ml;});
  bimMlDraw();
}
function bimMlmName(title,was,L,got){
  bimAskText(title,was,'Keep',function(s){
    s=bimMoLine(s,40);
    if(!s){a3dToast('It needs a name');return;}
    if(s!==was&&L.some(function(q){return q.toLowerCase()===s.toLowerCase();})){a3dToast(s+' is there already');return;}
    got(s);
  });
}
function bimMlmPicks(c,got){
  bimAskText('The choices, with commas between',(c.o||[]).join(', '),'Keep',function(s){
    var L=s.split(',').map(function(q){return bimMoLine(q,60);}).filter(Boolean);
    if(!L.length){a3dToast('It needs a choice or two');return;}
    got(L);
  });
}
function bimMlmDo(a){
  var id=A3D_MLM.what.slice(4),K=bimMlSet(),q=a.split(':'),names=A3D_ML.all.map(function(c){return c.nm;}),c=bimMoCols().filter(function(x){return x.id===id;})[0],s=bimMoStats().filter(function(x){return x.id===q[1];})[0],stats;
  stats=['open','acc','rej','done'].map(bimMkStat).concat(bimMoStats().map(function(x){return x.nm;}));
  bimMlMenuShut(true);
  if(a==='asc'||a==='desc')bimMlSort(id,a==='desc');
  else if(a==='every'){delete A3D_ML.F.c[id];bimMlDraw();}
  else if(a==='left'||a==='right'){bimMlMove(A3D_ML.all,K,id,a==='left'?-1:1);bimMlKept();bimMlDraw();}
  else if(a==='hide'){if(A3D_ML.all.filter(function(x){return x.id===id;})[0].on)K.h[id]=1;else delete K.n[id];delete A3D_ML.F.c[id];bimMlKept();bimMlDraw();}
  else if(a==='plain'){K.o=[];K.h={};K.n={};K.w={};bimMlKept();bimMlDraw();}
  else if(q[0]==='new')bimMlmName('The new column\'s name','',names,function(nm){
    function make(o){bimMlmOwn(function(p){p.c.push({id:bimMoNext(p.c,'c'),nm:nm,t:q[1],o:o});});}
    if(q[1]==='pick')setTimeout(function(){bimMlmPicks({o:[]},make);},0);else make();
  });
  else if(a==='ren')bimMlmName('The column\'s name',c.nm,names,function(nm){bimMlmOwn(function(p){p.c.forEach(function(x){if(x.id===id)x.nm=nm;});});});
  else if(a==='pick')bimMlmPicks(c,function(L){bimMlmOwn(function(p){p.c.forEach(function(x){if(x.id===id)x.o=L;});});});
  else if(a==='drop')bimAskYes('Delete the column '+c.nm+'?','What the markups have in it goes too. Ctrl+Z brings both back.','Delete',function(){
    bimMlmOwn(function(p){p.c=p.c.filter(function(x){return x.id!==id;});},function(n){if(!n.cv||n.cv[id]===undefined)return false;delete n.cv[id];return true;});
  });
  else if(q[0]==='snew')bimMlmName('The new status','',stats,function(nm){bimMlmOwn(function(p){p.s.push({id:bimMoNext(p.s,'s'),nm:nm,as:q[1]});});});
  else if(q[0]==='sren')bimMlmName('The status',s.nm,stats,function(nm){bimMlmOwn(function(p){p.s.forEach(function(x){if(x.id===s.id)x.nm=nm;});});});
  else if(q[0]==='sdrop')bimAskYes('Delete the status '+s.nm+'?','Markups that have it become '+bimMkStat(s.as)+'. Ctrl+Z brings it back.','Delete',function(){
    bimMlmOwn(function(p){p.s=p.s.filter(function(x){return x.id!==s.id;});},function(n){
      var hit=n.st===s.id;
      if(hit){if(s.as==='open')delete n.st;else n.st=s.as;}
      (n.rp||[]).forEach(function(r){if(r.st===s.id){r.st=s.as;hit=true;}});
      return hit;
    });
  });
}
/* ---- the project's columns beside a markup's comment, in Properties and in the Comments tab ---- */
function bimMlFields(L){
  return bimMoCols().map(function(c){
    var v=function(n){return (n.cv||{})[c.id]||'';},a=v(L[0]),same=L.every(function(n){return v(n)===a;}),at=' data-mkf="cv:'+c.id+'" aria-label="'+bimEsc(c.nm)+'"',O;
    if(c.t==='tick')return '<label class="a3d-vlc"><input type="checkbox"'+at+(same&&a?' checked':'')+'> <span class="nm">'+bimEsc(c.nm)+'</span></label>';
    if(c.t==='pick'){
      O=[''].concat(c.o);if(a&&O.indexOf(a)<0)O.push(a);
      return bimPropRow(bimEsc(c.nm),'<select'+at+'>'+(same?'':'<option value="" selected>Several</option>')+O.map(function(s){return '<option value="'+bimEsc(s)+'"'+(same&&s===a?' selected':'')+'>'+bimEsc(s||'\u2014')+'</option>';}).join('')+'</select>');
    }
    return bimPropRow(bimEsc(c.nm),'<input type="text"'+at+(c.t==='num'?' inputmode="decimal"':'')+' maxlength="200" value="'+bimEsc(same?a:'')+'"'+(same?'':' placeholder="Several"')+'>');
  }).join('');
}
/* t: the field. -> what to do to a markup, or null, said why */
function bimMlField(f,t){
  var c=bimMoCols().filter(function(x){return 'cv:'+x.id===f;})[0],r=c?bimMoTake(c,t.type==='checkbox'?(t.checked?'1':''):t.value):{bad:'That column is gone'};
  if(r.bad){a3dToast(r.bad);return null;}
  return function(n){n.cv=n.cv||{};if(r.v)n.cv[c.id]=r.v;else delete n.cv[c.id];return true;};
}
export { bimMlField, bimMlFields, bimMlMenu, bimMlMenuShut };
