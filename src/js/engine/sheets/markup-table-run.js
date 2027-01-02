import { A3D, A3D_NO_STORAGE } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { camVecs } from '../core/mesh-primitives.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimPointInPoly } from '../bim/rooms.js';
import { bimTriggerDownload } from '../annotation/annotation-pick.js';
import { bimFileStem } from '../io/project-file.js';
import { bimLayerById } from '../layers/layer-rules.js';
import { refreshLayers } from '../layers/analysis-data-rows.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispLen } from '../properties/palette.js';
import { bimUnTail } from '../properties/units-project.js';
import { bimUnQty } from '../properties/units-amounts.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimUtf8 } from '../io/export-set.js';
import { savePaper } from '../core/objects-save.js';
import { frMe } from '../field/fr-panel.js';
import { bimLyLabel } from './layouts.js';
import { bimPresSeq } from './boards.js';
import { bimBoardLabel, bimBrdRec } from './board-figures.js';
import { bimBrdRedraw } from './board-edit.js';
import { bimBobValid } from './board-objects.js';
import { A3D_BDE, bimBdeSelect } from './board-design-edit.js';
import { bimLdrIn, bimLdrPlinePts, bimLdrToView } from './layout-draw.js';
import { bimLdrOn, bimLdrStage } from './layout-view.js';
import { bimLdrCam } from './layout-draw-run.js';
import { bimPuCol, bimPuDay, bimPuDayText, bimPuLate, bimPuToday } from './page-punch.js';
import { bimMoCols, bimMoNum, bimMoTake } from './markup-own.js';
import {
  bimMkCsv, bimMkLine, bimMkLong, bimMkName, bimMkStat, bimMkStats, bimMkWide
} from './page-markup.js';
import { bimMlCols, bimMlLook, bimMlShown, bimMlText, bimMlView } from './markup-table.js';
import { bimMtBounds } from './markup-tools.js';
import { bimMkDay, bimMkValue } from './page-markup-run.js';
import { bimPuNames } from './page-punch-run.js';
import { bimMkAll, bimMkGo, bimMkSaid, bimMkSubjects } from './page-markup-panel.js';
import { bimMlMenu, bimMlMenuShut } from './markup-table-menu.js';

/* markup-table-run.js -- __acad3dV429 (docs/work-orders/v429/SPEC.md): every markup of the set as a table along the bottom of the sheet: sorted, filtered, grouped and
   added up, changed in place, one or several at once. It stands beside the sheet, not in it, so that a sheet drawn again leaves it as it is.
   pick: the rows chosen, {key: 1}; those on the open sheet are what is selected there, both ways. markup-table.js says what it shows. */
var A3D_ML={key:'acad3dMarkList',got:null,F:{find:'',c:{}},sort:'',down:false,pick:{},from:'',at:null,edit:null,V:null,cols:[],most:300,t:0,html:'',show:null};
function bimMlSet(){
  var q=null;
  if(A3D_ML.got)return A3D_ML.got;
  if(!A3D_NO_STORAGE)try{q=JSON.parse(localStorage.getItem(A3D_ML.key)||'null');}catch(e){console.warn('[BIM] How the markup table was set out could not be read',e);}
  return (A3D_ML.got=bimMlLook(q));
}
function bimMlKept(){if(!A3D_NO_STORAGE)try{localStorage.setItem(A3D_ML.key,JSON.stringify(bimMlSet()));}catch(e){console.warn('[BIM] How the markup table is set out could not be kept',e);}}
function bimMlOn(){var B=bimBrdRec();return bimMlSet().on&&bimLdrOn()&&!!B&&!B.tbed;}
function bimMlEl(){return document.getElementById('a3d-marklist');}
/* ---- the rows ---- */
/* the room a markup is in, from the plan under it: where a callout points, else the middle of it */
function bimMlRoom(B,n,C){
  var b=bimMtBounds([n]),p=n.k==='call'?[n.x,n.y]:[b.x+b.w/2,b.y+b.h/2],L=B.objs||[],i,F=null,S,V,q,x,z,R;
  for(i=L.length-1;i>=0&&!F;i--)if(L[i].t==='map'&&bimLdrIn(L[i],p))F=L[i];
  if(!F)return '';
  i=B.id+'/'+F.id;
  if(C[i]===undefined){
    S=bimLdrCam(F);
    C[i]=S&&Math.abs(Math.sin(S.cam.pitch))>0.99?{S:S,V:camVecs({yaw:S.cam.yaw,pitch:S.cam.pitch,dist:1,tx:S.cam.tx,ty:S.cam.ty,tz:S.cam.tz}),R:A3D.objs.filter(function(o){return o.t==='room'&&o.pts&&(!S.levelId||!o.levelId||o.levelId===S.levelId);})}:null;
  }
  if(!C[i])return '';
  S=C[i].S.cam;V=C[i].V;q=bimLdrToView(F,p);x=S.tx+q[0]*V.r[0]+q[1]*V.u[0];z=S.tz+q[0]*V.r[2]+q[1]*V.u[2];
  R=C[i].R.filter(function(o){return bimPointInPoly([x,z],o.pts);}).sort(function(a,b){return (a.area||0)-(b.area||0);})[0];
  return R?[R.number,R.name].filter(Boolean).join(' '):'';
}
function bimMlRows(){
  var at={},C={},own=bimMoCols(),today=bimPuToday();
  bimPresSeq().forEach(function(e,i){if(e.t==='board')at[e.b.id]=i;});
  return bimMkAll().map(function(q){
    var n=q.n,B=q.B,ly=bimLayerById(n.layer),P,v=null,r={key:B.id+'/'+n.id,q:q,c:{},v:{},m:{}},far=n.fr||n.den>1;
    if(n.k==='cnt'){v=n.pts.length;r.m.cnt=v;}
    else if(n.k==='len'||n.k==='area'){P=bimLdrPlinePts(n);v=(n.k==='len'?bimMkLong:bimMkWide)(P,far?n.den:1,far?n.ky:1);if(far)r.m[n.k]=v;}   /* on the paper: shown, not added up with the building's */
    r.c={sheet:bimLyLabel(B.num||'',bimBoardLabel(B)),kind:bimMkName({k:n.k,sy:n.sy}),sj:n.sj||'',s:(n.s||'').trim(),val:bimMkValue(n),room:bimMlRoom(B,n,C),to:n.to||'',due:n.due?bimPuDayText(n.due):'',st:bimMkStat(n.st),
      no:n.no||'',by:n.by||'',at:bimMkDay(n.at),rp:(n.rp||[]).filter(function(x){return x.s;}).map(function(x){return (x.by?x.by+': ':'')+x.s;}).join('\n'),lay:ly?ly.name:''};
    r.v={sheet:at[B.id],due:n.due||'',at:n.at||'',val:v===null?'':v,no:n.no||''};
    r.late=bimPuLate(n,today);
    own.forEach(function(c){var s=(n.cv||{})[c.id]||'';r.c[c.id]=c.t==='tick'?(s?'Yes':''):s;if(c.t==='num')r.v[c.id]=bimMoNum(s)===null?'':bimMoNum(s);});
    return r;
  });
}
/* the totals, in words */
function bimMlSays(T,cols){
  var L=[T.n+(T.n===1?' markup':' markups')];
  if(T.len)L.push(bimDispLen(T.len)+bimUnTail());
  if(T.area)L.push(bimUnQty(T.area,'m\u00b2',2));
  if(T.cnt)L.push(T.cnt+' counted');
  cols.forEach(function(c){if(T.c[c.id]!==undefined)L.push(c.nm+' '+(Math.round(T.c[c.id]*100)/100).toLocaleString('en-US'));});
  return L.join(' \u00b7 ');
}
/* ---- drawn ---- */
function bimMlFiltered(){var k;if(A3D_ML.F.find)return true;for(k in A3D_ML.F.c)return true;return false;}
function bimMlPicked(){return A3D_ML.V?A3D_ML.V.R.filter(function(r){return A3D_ML.pick[r.key];}).map(function(r){return r.key;}):[];}
function bimMlBar(V,all){
  var K=bimMlSet(),n=bimMlPicked().length;
  function b(a,t,title,on){return '<button type="button" class="u-btn" data-mla="'+a+'"'+(title?' title="'+bimEsc(title)+'"':'')+(on===undefined?'':' aria-haspopup="true"')+'>'+t+'</button>';}
  return '<div class="a3d-ml-bar"><b>Markups</b><input type="search" class="u-field" data-mlf="find" aria-label="Find in the table" placeholder="Find" value="'+bimEsc(A3D_ML.F.find)+'">'+
    '<label>Group by <select class="u-field" data-mlf="by">'+[['','Nothing']].concat(A3D_ML.all.map(function(c){return [c.id,c.nm];})).map(function(c){return '<option value="'+c[0]+'"'+(c[0]===K.by?' selected':'')+'>'+bimEsc(c[1])+'</option>';}).join('')+'</select></label>'+
    b('cols','Columns','Which columns are shown, and new ones',1)+b('stats','Statuses','The project\'s own statuses',1)+b('csv','Export','What is shown, for a spreadsheet (CSV)')+(bimMlFiltered()?b('clear','Show all','Take the filters off'):'')+
    '<span class="say" role="status">'+(n>1?n+' chosen: a change in one changes all':V.R.length<all?V.R.length+' of '+all+' shown; the others are faint on the sheet':'')+'</span>'+(n>1?b('del','Delete '+n,'Ctrl+Z brings them back'):'')+
    '<button type="button" class="u-ib" data-mla="shut" aria-label="Close the table" title="Close">\u00d7</button></div>';
}
function bimMlCellHtml(r,c){
  var s=bimMlText(r,c.id),n=r.q.n,h=bimEsc(s);
  if(c.id==='kind')h='<span class="a3d-lydot" style="background:'+(n.no?bimPuCol(n):n.col)+'"></span>'+h;
  else if(c.id==='st')h='<span class="a3d-lydot" style="background:'+bimPuCol(n)+'"></span>'+h;
  else if(c.t==='tick')h=s?'\u2713':'';
  return '<td role="gridcell" tabindex="-1" data-mlc="'+c.id+'"'+(c.ed?' class="ed'+(c.id==='due'&&r.late?' late':'')+(c.t==='num'?' n':'')+'"':c.id==='val'||c.id==='no'?' class="n"':'')+(s?' title="'+bimEsc((c.id==='due'&&r.late?'Late: ':'')+s)+'"':'')+'>'+h+'</td>';
}
function bimMlHtml(V,all){
  var K=bimMlSet(),cols=A3D_ML.cols,W=function(c){return K.w[c.id]||c.w;},h=bimMlBar(V,all),left=A3D_ML.most;
  h+='<div class="a3d-ml-sc"><table role="grid" aria-label="The markups" aria-rowcount="'+V.R.length+'" style="width:'+cols.reduce(function(s,c){return s+W(c);},36)+'px"><colgroup><col style="width:36px">'+cols.map(function(c){return '<col style="width:'+W(c)+'px">';}).join('')+'</colgroup><thead><tr><th class="c"><input type="checkbox" data-mlall="1" aria-label="Choose all that are shown"'+(V.R.length&&bimMlPicked().length===V.R.length?' checked':'')+'></th>'+
    cols.map(function(c){
      var on=A3D_ML.sort===c.id,f=!!A3D_ML.F.c[c.id];
      return '<th scope="col" draggable="true" data-mlh="'+c.id+'"'+(on?' aria-sort="'+(A3D_ML.down?'descending':'ascending')+'"':'')+'><div><button type="button" class="nm" data-mls="'+c.id+'" title="Sort by '+bimEsc(c.nm)+'">'+bimEsc(c.nm)+(on?A3D_ML.down?' \u2193':' \u2191':'')+'</button><button type="button" class="mn'+(f?' on':'')+'" data-mlm="'+c.id+'" aria-haspopup="true" aria-label="'+bimEsc(c.nm)+(f?', filtered':'')+': filter, move, hide" title="Filter, move, hide">'+(f?'\u25bc':'\u25be')+'</button><i data-mlw="'+c.id+'"></i></div></th>';
    }).join('')+'</tr></thead><tbody>';
  V.G.forEach(function(g){
    if(g.hd!==null&&left>0)h+='<tr class="g"><th colspan="'+(cols.length+1)+'" scope="rowgroup"><span><b>'+bimEsc(g.hd||'Nothing in '+(A3D_ML.all.filter(function(c){return c.id===K.by;})[0]||{nm:''}).nm)+'</b> '+bimEsc(bimMlSays(g.T,cols))+'</span></th></tr>';
    g.R.forEach(function(r){
      var on=!!A3D_ML.pick[r.key];
      if(left--<=0)return;
      h+='<tr data-mlr="'+bimEsc(r.key)+'" aria-selected="'+on+'"'+(on?' class="on"':'')+'><td class="c"><input type="checkbox" data-mlp="1" tabindex="-1" aria-label="Choose it"'+(on?' checked':'')+'></td>'+cols.map(function(c){return bimMlCellHtml(r,c);}).join('')+'</tr>';
    });
  });
  h+='</tbody></table>';
  if(!V.R.length)h+='<p>'+(all?'None of the '+all+' markups is like that.':'No markups yet. Press Markup in the row of tools, then a cloud, a note or a punch item.')+'</p>';
  else if(left<0)h+='<p><button type="button" class="u-btn" data-mla="more">'+(-left)+' more</button></p>';
  return h+'</div><div class="a3d-ml-ft">'+bimEsc(bimMlSays(V.T,cols))+'</div>';
}
/* what is selected on the sheet is what is chosen of it here */
function bimMlFrom(rows){
  var B=bimBrdRec(),by={},now,had;
  rows.forEach(function(r){by[r.key]=r;});
  Object.keys(A3D_ML.pick).forEach(function(k){if(!by[k])delete A3D_ML.pick[k];});
  if(!B)return;
  now=A3D_BDE.sel.map(function(id){return B.id+'/'+id;}).filter(function(k){return by[k];});
  had=Object.keys(A3D_ML.pick).filter(function(k){return by[k].q.B.id===B.id;});
  if(now.slice().sort().join()===had.sort().join())return;
  if(now.length){A3D_ML.pick={};now.forEach(function(k){A3D_ML.pick[k]=1;});A3D_ML.show=now[0];}
  else had.forEach(function(k){delete A3D_ML.pick[k];});
}
function bimMlDraw(){
  var e=bimMlEl(),host=document.querySelector('.a3d-vp'),on=bimMlOn(),K=bimMlSet(),R,V,h,a,f,s,x,y,c;
  if(!host)return;
  host.classList.toggle('a3d-mlon',on);
  if(!on){if(e)e.parentNode.removeChild(e);A3D_ML.html='';A3D_ML.edit=null;A3D_ML.V=null;bimMlMenuShut();bimMlDim();return;}
  if(!e){e=document.createElement('section');e.id='a3d-marklist';e.setAttribute('aria-label','Every markup of the set, as a table');e.innerHTML='<div class="a3d-ml-grip" role="separator" aria-orientation="horizontal" tabindex="0" aria-label="How high the table is"></div><div class="a3d-ml-in"></div>';host.appendChild(e);bimMlWire(e);}
  bimMlHigh();
  if(A3D_ML.edit)return;
  A3D_ML.all=bimMlCols(bimMoCols());
  A3D_ML.cols=bimMlShown(A3D_ML.all,K);
  if(K.by&&!A3D_ML.all.some(function(q){return q.id===K.by;}))K.by='';
  Object.keys(A3D_ML.F.c).forEach(function(k){if(!A3D_ML.all.some(function(q){return q.id===k;}))delete A3D_ML.F.c[k];});
  R=bimMlRows();bimMlFrom(R);
  V=A3D_ML.V=bimMlView(R,A3D_ML.cols,{F:A3D_ML.F,sort:A3D_ML.sort,down:A3D_ML.down,by:K.by});
  h=bimMlHtml(V,R.length);
  if(h!==A3D_ML.html){
    a=document.activeElement;a=a&&e.contains(a)?a:null;
    if(a){f=a.getAttribute('data-mlf')?'[data-mlf="'+a.getAttribute('data-mlf')+'"]':a.getAttribute('data-mla')?'[data-mla="'+a.getAttribute('data-mla')+'"]':a.getAttribute('data-mls')?'[data-mls="'+a.getAttribute('data-mls')+'"]':'';if(a.type==='search')c=a.selectionStart;}
    s=e.querySelector('.a3d-ml-sc');x=s?s.scrollLeft:0;y=s?s.scrollTop:0;
    e.lastChild.innerHTML=h;A3D_ML.html=h;
    s=e.querySelector('.a3d-ml-sc');s.scrollLeft=x;s.scrollTop=y;
    if(a){
      if(f&&(f=e.querySelector(f))){f.focus({preventScroll:true});if(c!==undefined)f.setSelectionRange(c,c);}
      else if(a.closest('.a3d-ml-sc'))bimMlFocus();
    }
  }
  if(!e.querySelector('td[tabindex="0"]')){f=bimMlTd(A3D_ML.at)||e.querySelector('td[data-mlc]');if(f)f.tabIndex=0;}
  if(A3D_ML.show){f=e.querySelector('tr.on');if(f)bimMlSee(f);A3D_ML.show=null;}
  bimMlDim();
}
function bimMlSoon(){
  if(A3D_ML.t||typeof setTimeout!=='function'||(!bimMlSet().on&&!bimMlEl()))return;
  A3D_ML.t=setTimeout(function(){A3D_ML.t=0;try{bimMlDraw();}catch(e){console.warn('[BIM] The markup table could not be drawn',e);}},20);
}
/* those the table leaves out are faint on the sheet; on the screen alone, never on paper */
function bimMlDim(){
  var S=bimLdrStage(),B=bimBrdRec(),V=A3D_ML.V,on={},f=!!V&&bimMlFiltered();
  if(!S||!B)return;
  if(f)V.R.forEach(function(r){on[r.key]=1;});
  (B.objs||[]).forEach(function(n){var q=n.t==='mk'&&S.querySelector('[data-bde="'+n.id+'"]');if(q)q.classList.toggle('a3d-mldim',f&&!on[B.id+'/'+n.id]);});
}
function bimMlHigh(){
  var host=document.querySelector('.a3d-vp'),H=host?host.clientHeight:600,v=Math.round(Math.max(130,Math.min(H*0.75,bimMlSet().ht||H*0.38)));
  if(host&&host.style.getPropertyValue('--ml-h')!==v+'px')host.style.setProperty('--ml-h',v+'px');
  return v;
}
function bimMlTable(on){
  var K=bimMlSet();
  K.on=on===undefined?!K.on:!!on;bimMlKept();bimMlDraw();
  if(K.on&&!bimLdrOn())a3dToast('Open a sheet: the table stands under it');
  return K.on;
}
/* ---- what it does ---- */
function bimMlTd(at){
  var e=bimMlEl(),L=e&&at?e.querySelectorAll('tr[data-mlr]'):[],i;
  for(i=0;i<L.length;i++)if(L[i].getAttribute('data-mlr')===at[0])return L[i].querySelector('[data-mlc="'+at[1]+'"]');
  return null;
}
/* in sight, clear of the head that stays */
function bimMlSee(t){
  var s=bimMlEl().querySelector('.a3d-ml-sc'),a=s.getBoundingClientRect(),b=t.getBoundingClientRect(),hd=s.querySelector('thead').offsetHeight;
  if(b.top<a.top+hd)s.scrollTop-=a.top+hd-b.top;else if(b.bottom>a.top+s.clientHeight)s.scrollTop+=b.bottom-a.top-s.clientHeight;
  if(t.tagName==='TD'){if(b.left<a.left)s.scrollLeft-=a.left-b.left;else if(b.right>a.left+s.clientWidth)s.scrollLeft+=b.right-a.left-s.clientWidth;}
}
function bimMlFocus(at){
  var t,o;
  if(at)A3D_ML.at=at;
  t=bimMlTd(A3D_ML.at);
  if(!t)return false;
  o=bimMlEl().querySelector('td[tabindex="0"]');if(o)o.tabIndex=-1;
  t.tabIndex=0;t.focus({preventScroll:true});bimMlSee(t);
  return true;
}
/* a row chosen: alone, which goes to it on its sheet; with Ctrl, as well; with Shift, all from the last one */
function bimMlPick(key,ev){
  var B,L=A3D_ML.V.R.map(function(r){return r.key;}),i,j,k,was=bimMlPicked(),B0=bimBrdRec();
  if(ev&&ev.shiftKey&&L.indexOf(A3D_ML.from)>=0){
    i=L.indexOf(A3D_ML.from);j=L.indexOf(key);A3D_ML.pick={};
    for(k=Math.min(i,j);k<=Math.max(i,j);k++)A3D_ML.pick[L[k]]=1;
  }else if(ev&&(ev.ctrlKey||ev.metaKey||ev.add)){if(A3D_ML.pick[key])delete A3D_ML.pick[key];else A3D_ML.pick[key]=1;A3D_ML.from=key;}
  else{
    A3D_ML.from=key;
    if(was.length===1&&was[0]===key&&B0&&key.indexOf(B0.id+'/')===0)return false;
    if(B0&&A3D_BDE.sel.length)bimBdeSelect([]);   /* bimMkGo lets go of what is selected already */
    A3D_ML.pick={};A3D_ML.pick[key]=1;
    if(!bimMkGo(key))a3dToast('Its sheet could not be opened');
    bimMlDraw();return true;
  }
  B=bimBrdRec();
  bimBdeSelect(Object.keys(A3D_ML.pick).filter(function(q){return B&&q.indexOf(B.id+'/')===0;}).map(function(q){return q.slice(B.id.length+1);}));
  bimMlDraw();
  return true;
}
/* markups changed, on whatever sheets they are, in one undo step. keys: null, all of them; fn(n): false leaves it, null deletes it. also(): done in the same step */
function bimMlPut(keys,fn,also){
  var H={},T={},k=0,on={};
  (keys||[]).forEach(function(q){on[q]=1;});
  bimMkAll().forEach(function(q){
    var c,r;
    if(keys&&!on[q.B.id+'/'+q.n.id])return;
    c=JSON.parse(JSON.stringify(q.n));r=fn(c);
    if(r===false)return;
    if(!T[q.B.id])T[q.B.id]=q.B;
    H[q.B.id+'/'+q.n.id]=r===null?0:c;k++;
  });
  if(!k&&!also)return 0;
  pushUndo();
  Object.keys(T).forEach(function(id){
    var B=T[id],L=B.objs.map(function(n){var c=H[id+'/'+n.id];return c===undefined?n:c;}).filter(Boolean);
    B.objs=bimBobValid(L,B.figs||[])||[];
  });
  if(also)also();
  savePaper();bimBrdRedraw();refreshLayers();refreshProps();bimMlSoon();
  return k;
}
function bimMlDel(keys){
  var fx=0,n=bimMlPut(keys,function(q){if(q.fx){fx++;return false;}return null;});
  a3dToast((n?n+(n===1?' markup':' markups')+' deleted':'')+(n&&fx?'. ':'')+(fx?fx+(fx===1?' is':' are')+' locked and stayed':''));
}
/* one value into a column of the rows: true when something changed */
function bimMlGive(keys,c,v){
  var me=bimMkLine(frMe(),80),t=c.own?bimMoTake(c,v):null;
  if(t&&t.bad){a3dToast(t.bad);return false;}
  if(c.id==='due'&&v&&!bimPuDay(v)){a3dToast('That is not a day it can be due');return false;}
  return bimMlPut(keys,function(n){
    var w,f=c.id;
    if(f==='st')return bimMkSaid(n,{st:v},me);
    if(c.own){if(((n.cv||{})[f]||'')===t.v)return false;n.cv=n.cv||{};if(t.v)n.cv[f]=t.v;else delete n.cv[f];return true;}
    w=f==='s'?(v.trim()?v:''):f==='due'?v:bimMkLine(v,f==='to'?80:60);
    if((n[f]||'')===w)return false;
    if(w)n[f]=w;else delete n[f];
    return true;
  })>0;
}
function bimMlColOf(id){return A3D_ML.all.filter(function(c){return c.id===id;})[0];}
/* the rows a change in this one goes to: all that are chosen, when it is one of them; words of a comment are each one's own */
function bimMlFor(key,c){var P=bimMlPicked();return c.id!=='s'&&P.length>1&&P.indexOf(key)>=0?P:[key];}
function bimMlEdit(key,id){
  var c=bimMlColOf(id),t=bimMlTd([key,id]),r=A3D_ML.V.R.filter(function(q){return q.key===key;})[0],n=r&&r.q.n,v,h,i,done=false,O,ks;
  if(!c||!c.ed||!t||!n)return false;
  ks=bimMlFor(key,c);
  if(c.t==='tick'){A3D_ML.at=[key,id];bimMlGive(ks,c,(n.cv||{})[id]?'':'1');return true;}
  v=id==='st'?n.st||'open':c.own?(n.cv||{})[id]||'':n[id]||'';
  O=id==='st'?bimMkStats():c.t==='pick'?[['','\u2014']].concat(c.o.map(function(s){return [s,s];})):null;
  if(O&&!O.some(function(q){return q[0]===v;}))O.push([v,id==='st'?'Open':v]);
  h=O?'<select>'+O.map(function(q){return '<option value="'+bimEsc(q[0])+'"'+(q[0]===v?' selected':'')+'>'+bimEsc(q[1])+'</option>';}).join('')+'</select>':
    id==='s'?'<textarea rows="3" maxlength="2000">'+bimEsc(v)+'</textarea>':'<input type="'+(id==='due'?'date':'text')+'"'+(c.t==='num'?' inputmode="decimal"':'')+' maxlength="200" autocomplete="off" value="'+bimEsc(v)+'"'+(id==='to'||id==='sj'?' list="a3d-ml-names"':'')+'>'+
      (id==='to'||id==='sj'?'<datalist id="a3d-ml-names">'+(id==='to'?bimPuNames():bimMkSubjects()).map(function(s){return '<option value="'+bimEsc(s)+'"></option>';}).join('')+'</datalist>':'');
  A3D_ML.at=[key,id];A3D_ML.edit=[key,id];
  t.classList.add('in');t.innerHTML=h;i=t.firstChild;i.setAttribute('aria-label',c.nm+(ks.length>1?', of '+ks.length+' markups':''));
  i.focus({preventScroll:true});bimMlSee(t);if(i.select)i.select();
  /* keep: take what is in it; go: 'down' or 1, -1, the next cell */
  function end(keep,go){
    var was=i.value;
    if(done)return;
    done=true;A3D_ML.edit=null;A3D_ML.html='';
    if(keep&&was!==v)bimMlGive(ks,c,was);
    if(go)bimMlStep(go==='down'?[1,0]:[0,go],go!=='down');
    bimMlDraw();if(go!==undefined)bimMlFocus();
  }
  i.addEventListener('keydown',function(ev){
    ev.stopPropagation();
    if(ev.key==='Escape'){ev.preventDefault();end(false,0);}
    else if(ev.key==='Enter'&&!(id==='s'&&ev.shiftKey)){ev.preventDefault();end(true,'down');}
    else if(ev.key==='Tab'){ev.preventDefault();end(true,ev.shiftKey?-1:1);}
  });
  if(O)i.addEventListener('change',function(){end(true,0);});
  i.addEventListener('blur',function(){setTimeout(function(){end(true);},0);});
  return true;
}
/* the cell a step on from the one in hand. d: [rows, columns]; ed: only those that can be changed */
function bimMlStep(d,ed){
  var at=A3D_ML.at,R=A3D_ML.V?A3D_ML.V.R.slice(0,A3D_ML.most):[],C=A3D_ML.cols.filter(function(c){return !ed||c.ed||(at&&c.id===at[1]);}),i=-1,j=-1,G=[];
  A3D_ML.V&&A3D_ML.V.G.forEach(function(g){G=G.concat(g.R);});R=G.slice(0,R.length);
  R.forEach(function(r,k){if(at&&r.key===at[0])i=k;});C.forEach(function(c,k){if(at&&c.id===at[1])j=k;});
  if(i<0||j<0)return;
  i+=d[0];j+=d[1];
  if(ed&&j>=C.length&&i<R.length-1){j=0;i++;}
  if(ed&&j<0&&i>0){j=C.length-1;i--;}
  i=Math.max(0,Math.min(R.length-1,i));j=Math.max(0,Math.min(C.length-1,j));
  A3D_ML.at=[R[i].key,C[j].id];
}
function bimMlCsv(){
  var C=A3D_ML.cols,L=[C.map(function(c){return c.nm;})],nm=bimFileStem()+'-markups.csv';
  A3D_ML.V.G.forEach(function(g){g.R.forEach(function(r){L.push(C.map(function(c){return c.id==='due'||c.id==='at'?String(r.v[c.id]).slice(0,10):bimMlText(r,c.id);}));});});
  bimTriggerDownload(bimUtf8('\ufeff'+bimMkCsv(L)),nm,'text/csv');
  a3dToast('Exported '+(L.length-1)+' markup'+(L.length===2?'':'s')+' as '+nm);
}
function bimMlDo(a,t){
  if(a==='shut')bimMlTable(false);
  else if(a==='csv')bimMlCsv();
  else if(a==='more'){A3D_ML.most+=300;bimMlDraw();}
  else if(a==='clear'){A3D_ML.F={find:'',c:{}};bimMlDraw();}
  else if(a==='del')bimMlDel(bimMlPicked());
  else bimMlMenu(a,t);
}
function bimMlSort(id,down){
  if(down===undefined){if(A3D_ML.sort===id&&A3D_ML.down){A3D_ML.sort='';A3D_ML.down=false;}else{A3D_ML.down=A3D_ML.sort===id;A3D_ML.sort=id;}}
  else{A3D_ML.sort=id;A3D_ML.down=down;}
  bimMlDraw();
}
function bimMlKey(ev){
  var t=ev.target,r=t.closest('tr[data-mlr]'),k=ev.key,c=t.getAttribute('data-mlc'),d={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1],Home:[0,-99],End:[0,99],PageDown:[10,0],PageUp:[-10,0]}[k];
  if(t.type==='search'){if(k!=='Escape'||t.value)ev.stopPropagation();return;}
  if(!c||!r)return;
  A3D_ML.at=[r.getAttribute('data-mlr'),c];
  if(d&&!ev.ctrlKey&&!ev.metaKey){bimMlStep(d);bimMlFocus();}
  else if(k==='Enter'||k==='F2'){if(!bimMlEdit(A3D_ML.at[0],c)){bimMlPick(A3D_ML.at[0]);bimMlFocus();}}
  else if(k===' '){bimMlPick(A3D_ML.at[0],{add:true});bimMlFocus();}
  else if(k==='Delete')bimMlDel(bimMlPicked().length?bimMlPicked():[A3D_ML.at[0]]);
  else return;
  ev.preventDefault();ev.stopPropagation();
}
/* dragged: the edge of the table, or of a column. f(dx, dy) as it goes */
function bimMlDrag(ev,f){
  var x=ev.clientX,y=ev.clientY,t=ev.target;
  ev.preventDefault();ev.stopPropagation();
  try{t.setPointerCapture(ev.pointerId);}catch(e){}
  function mv(e){f(e.clientX-x,e.clientY-y);}
  function up(){t.removeEventListener('pointermove',mv);t.removeEventListener('pointerup',up);t.removeEventListener('pointercancel',up);bimMlKept();A3D_ML.html='';bimMlDraw();}
  t.addEventListener('pointermove',mv);t.addEventListener('pointerup',up);t.addEventListener('pointercancel',up);
}
function bimMlWire(e){
  var grip=e.firstChild,drag=null;
  grip.addEventListener('pointerdown',function(ev){var h=bimMlHigh();bimMlDrag(ev,function(dx,dy){bimMlSet().ht=Math.max(130,h-dy);bimMlHigh();});});
  grip.addEventListener('keydown',function(ev){if(ev.key!=='ArrowUp'&&ev.key!=='ArrowDown')return;ev.preventDefault();ev.stopPropagation();bimMlSet().ht=bimMlHigh()+(ev.key==='ArrowUp'?20:-20);bimMlHigh();bimMlKept();});
  e.addEventListener('pointerdown',function(ev){
    var w=ev.target.getAttribute('data-mlw'),K=bimMlSet(),c,b;
    if(!w)return;
    c=bimMlColOf(w);b=K.w[w]||c.w;
    bimMlDrag(ev,function(dx){var i=A3D_ML.cols.indexOf(c)+1,C=e.querySelectorAll('col'),s=0;K.w[w]=Math.max(50,Math.min(900,Math.round(b+dx)));C[i].style.width=K.w[w]+'px';[].forEach.call(C,function(q){s+=parseFloat(q.style.width);});e.querySelector('table').style.width=s+'px';});
  });
  e.addEventListener('click',function(ev){
    var t=ev.target,a=t.closest('[data-mla],[data-mls],[data-mlm]'),r,c,key,was;
    if(t.closest('select,textarea,input:not([type="checkbox"])'))return;
    if(a){
      if(a.hasAttribute('data-mla'))bimMlDo(a.getAttribute('data-mla'),a);
      else if(a.hasAttribute('data-mls'))bimMlSort(a.getAttribute('data-mls'));
      else bimMlMenu('col:'+a.getAttribute('data-mlm'),a);
      return;
    }
    if(t.hasAttribute('data-mlall')){A3D_ML.pick={};if(t.checked)A3D_ML.V.R.forEach(function(q){A3D_ML.pick[q.key]=1;});c=bimBrdRec();bimBdeSelect(t.checked?A3D_ML.V.R.filter(function(q){return q.q.B.id===c.id;}).map(function(q){return q.q.n.id;}):[]);bimMlDraw();return;}
    r=t.closest('tr[data-mlr]');if(!r)return;
    key=r.getAttribute('data-mlr');
    if(t.closest('.c')){if(t.hasAttribute('data-mlp'))bimMlPick(key,{add:true,shiftKey:ev.shiftKey});return;}
    c=t.closest('[data-mlc]');c=c?c.getAttribute('data-mlc'):A3D_ML.cols[0].id;
    was=!!A3D_ML.pick[key];A3D_ML.at=[key,c];
    if(ev.ctrlKey||ev.metaKey||ev.shiftKey){bimMlPick(key,ev);bimMlFocus();return;}
    if(was&&bimMlEdit(key,c))return;   /* a click in a row that is chosen changes what was clicked */
    bimMlPick(key);bimMlFocus();
  });
  e.addEventListener('dblclick',function(ev){var t=ev.target.closest('td[data-mlc]');if(t&&!A3D_ML.edit)bimMlEdit(t.parentNode.getAttribute('data-mlr'),t.getAttribute('data-mlc'));});
  e.addEventListener('contextmenu',function(ev){var h=ev.target.closest('th[data-mlh]');if(h){ev.preventDefault();bimMlMenu('col:'+h.getAttribute('data-mlh'),h);}});
  e.addEventListener('keydown',bimMlKey);
  e.addEventListener('input',function(ev){if(ev.target.getAttribute('data-mlf')==='find'){A3D_ML.F.find=ev.target.value;bimMlDraw();}});
  e.addEventListener('change',function(ev){if(ev.target.getAttribute('data-mlf')==='by'){bimMlSet().by=ev.target.value;bimMlKept();bimMlDraw();}});
  /* a column dragged by its head onto another */
  e.addEventListener('dragstart',function(ev){var h=ev.target.closest&&ev.target.closest('th[data-mlh]');if(!h)return;drag=h.getAttribute('data-mlh');ev.dataTransfer.effectAllowed='move';ev.dataTransfer.setData('text/plain',bimMlColOf(drag).nm);});
  e.addEventListener('dragover',function(ev){if(drag&&ev.target.closest('th[data-mlh]'))ev.preventDefault();});
  e.addEventListener('drop',function(ev){var h=ev.target.closest('th[data-mlh]');if(!drag||!h)return;ev.preventDefault();ev.stopPropagation();bimMlMenu('move:'+drag+':'+h.getAttribute('data-mlh'),h);drag=null;});
  e.addEventListener('dragend',function(){drag=null;});
}
export {
  A3D_ML, bimMlDim, bimMlDraw, bimMlKept, bimMlPut, bimMlRows, bimMlSet, bimMlSoon, bimMlSort, bimMlTable
};
