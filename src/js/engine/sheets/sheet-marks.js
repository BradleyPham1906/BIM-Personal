import { bimEsc } from '../layers/layer-manager.js';
import { bimPropRow } from '../properties/palette.js';
import { bimLtMenuOpen } from './layout-tabs.js';
import { bimLyLabel } from './layouts.js';
import { bimLoGo } from './layout-open.js';
import { bimPresSeq } from './boards.js';
import { bimBoardLabel, bimBrdRec } from './board-figures.js';
import { bimBobFind, bimBobNum } from './board-objects.js';
import { A3D_BDE, bimBdeSelect, bimBdeSet, bimBdeWork } from './board-design-edit.js';
import { A3D_LDR, bimLdrK, bimLdrStage } from './layout-view.js';
import { bimLdrKeep } from './layout-draw-run.js';
import { bimVtList } from './view-titles.js';
import { bimIsNamed, bimIsNums } from './issue-match.js';
import { bimPxObjs } from './page-parents.js';
import { bimPmWide } from './pdf-make.js';
import { bimPfPage } from './pdf-find.js';

/* sheet-marks.js -- __acad3dV432 (docs/work-orders/v432/SPEC.md): a section, elevation or detail mark that knows its sheet, so that its number is always that
   sheet's; and the places on a page that lead to another one: those marks, and the words that name a sheet.
   {t:'smk', st: 'sec', 'elev' or 'det', to: the sheet, vn: the number of the view on it, dir: 0, 90, 180 or 270, the way a section or an elevation looks} */
function bimSmkKeep(n,r){
  r.st=/^(sec|elev|det)$/.test(n.st)?n.st:'det';
  r.to=typeof n.to==='string'?n.to.slice(0,80):'';
  r.vn=typeof n.vn==='string'?n.vn.replace(/\s+/g,' ').trim().slice(0,6):'';
  if(typeof n.vw==='string'&&/^[\w-]{1,24}$/.test(n.vw))r.vw=n.vw;   /* __acad3dV434: the view it leads to, whose number it then shows */
  r.dir=[0,90,180,270].indexOf(+n.dir)>=0?+n.dir:0;
  r.w=r.h=bimBobNum(Math.min(r.w,r.h),5,100,12);
}
function bimSmkOf(id){var q=bimPresSeq().filter(function(e){return e.id===id;})[0];return q?{num:String(q.t==='board'?q.b.num||'':q.s.number==null?'':q.s.number),nm:q.t==='board'?bimBoardLabel(q.b):String(q.s.name||'')}:null;}
/* __acad3dV434: the views on the sheet it leads to, and the number it shows */
function bimSmkViews(id){return bimVtList(bimPresSeq().filter(function(e){return e.id===id;})[0]);}
function bimSmkNo(n){var v=n.vw?bimSmkViews(n.to).filter(function(q){return q.id===n.vw;})[0]:null;return v?v.no:n.vw?'':n.vn;}
/* drawn, the corner of its box at x, y */
function bimSmkSvg(n,x,y){
  var r=n.w/2,cx=x+r,cy=y+r,k=r*0.74,S=bimSmkOf(n.to),h='',a;
  function f(v){return Math.round(v*1000)/1000;}
  function words(s,dy,z){
    var w=s?bimPmWide({'font-family':'Arial,sans-serif','font-weight':'700'},s):0;
    if(w*z>k*1.75)z=k*1.75/w;
    if(s)h+='<text x="'+f(cx)+'" y="'+f(cy+dy+z*0.36)+'" text-anchor="middle" font-size="'+f(z)+'" font-family="Arial,sans-serif" font-weight="700" fill="#0b0b0b">'+bimEsc(s)+'</text>';
  }
  if(n.st!=='det'){   /* a filled corner on the side it looks to */
    a=n.dir*Math.PI/180;
    h+='<polygon points="'+[[a-Math.PI/4,1],[a,Math.SQRT2],[a+Math.PI/4,1]].map(function(q){return f(cx+k*q[1]*Math.cos(q[0]))+','+f(cy+k*q[1]*Math.sin(q[0]));}).join(' ')+'" fill="#0b0b0b"/>';
  }
  h+='<circle cx="'+f(cx)+'" cy="'+f(cy)+'" r="'+f(k)+'" fill="#ffffff" stroke="#0b0b0b" stroke-width="0.35"/><line x1="'+f(cx-k)+'" y1="'+f(cy)+'" x2="'+f(cx+k)+'" y2="'+f(cy)+'" stroke="#0b0b0b" stroke-width="0.25"/>';
  words(bimSmkNo(n)||'\u2013',-k*0.45,k*0.62);words(S&&S.num||'\u2013',k*0.45,k*0.55);
  return h;
}
function bimSmkHtml(n){return bimSmkSvg(n,0,0)+'<rect class="a3d-clb-dhit all" x="0" y="0" width="'+n.w+'" height="'+n.h+'" fill="transparent" stroke="none"/>';}
/* placed: its sheet is asked for where it was put down */
function bimSmkPlace(p){
  var B=bimBrdRec(),L=bimPresSeq().filter(function(e){return !B||e.id!==B.id;}),S=bimLdrStage(),r=S.getBoundingClientRect(),q=A3D_LDR.z*bimLdrK();
  function put(k){
    var to=String(k).split('|'),vw=to[1],m={t:'smk',st:'det',to:to[0],vn:vw?'':'1',dir:0,x:Math.round((p[0]-6)*1000)/1000,y:Math.round((p[1]-6)*1000)/1000,w:12,h:12},M;
    if(vw)m.vw=vw;
    M=bimLdrKeep([m],vw?'Mark placed: its number follows the view\'s. Its kind is in Properties':'Mark placed: its number and its kind are in Properties');
    if(M)bimBdeSelect(M);
  }
  if(!L.length){put('');return;}
  bimLtMenuOpen(r.left+A3D_LDR.x+p[0]*q+8,r.top+A3D_LDR.y+p[1]*q+8,L.reduce(function(O,e){
    var V=bimVtList(e);
    return O.concat(V.length?V.map(function(v){return ['To '+v.no+', '+v.nm+' on '+bimSmkLabel(e.id),e.id+'|'+v.id];}):[['To '+bimSmkLabel(e.id),e.id]]);
  },[]).slice(0,200),put);
}
function bimSmkLabel(id){var S=bimSmkOf(id);return S?bimLyLabel(S.num,S.nm):'a sheet that is not in the set';}
function bimSmkProps(n){
  var B=bimBrdRec(),V=bimSmkViews(n.to);
  function sel(f,l,O,now){return bimPropRow(l,'<select data-mkf="sm:'+f+'" aria-label="'+l+'">'+O.map(function(o){return '<option value="'+bimEsc(o[0])+'"'+(String(now)===o[0]?' selected':'')+'>'+bimEsc(o[1])+'</option>';}).join('')+'</select>');}
  return sel('st','Kind',[['det','Detail'],['sec','Section'],['elev','Elevation']],n.st)+
    sel('to','On sheet',[['','None yet']].concat(bimPresSeq().filter(function(e){return !B||e.id!==B.id;}).map(function(e){return [e.id,bimSmkLabel(e.id)];})),bimSmkOf(n.to)?n.to:'')+
    (V.length?sel('vw','View there',[['','Type its number']].concat(V.map(function(v){return [v.id,v.no+'  '+v.nm];})),n.vw||''):'')+   /* __acad3dV434 */
    (n.vw&&bimSmkNo(n)?'':bimPropRow('Its number there','<input type="text" data-mkf="sm:vn" maxlength="6" aria-label="Its number on that sheet" value="'+bimEsc(n.vn)+'">'))+
    (n.st==='det'?'':sel('dir','Looks',[['0','Right'],['90','Down'],['180','Left'],['270','Up']],n.dir))+
    (bimSmkOf(n.to)?'<div class="a3d-bdeacts"><button type="button" class="a3d-pedit" data-smgo="1">Go to '+bimEsc(bimSmkLabel(n.to))+'</button></div>':'')+
    '<div class="a3d-pnote">The numbers follow when the sheet or the view is given another. In Present and in the PDF, pressing it goes there.</div>';
}
function bimSmkField(f,t){
  var o={};
  o[f]=f==='dir'?+t.value:f==='vw'?t.value||null:t.value;
  if(f==='to')o.vw=null;   /* __acad3dV434 */
  bimBdeSet(null,o);
}
function bimSmkGo(id){
  var W=bimBdeWork(),n=W&&bimBobFind(W.objs,id||A3D_BDE.sel[0]);
  return !!(n&&n.n.t==='smk'&&bimSmkOf(n.n.to)&&bimLoGo(n.n.to));
}
/* ---- places on a page that lead to another. e: as bimPresSeq has it -> a promise of [{to, x, y, w, h}], mm ---- */
function bimSlkOf(e){
  var M=bimIsNums(bimPresSeq().map(function(q){return {id:q.id,num:q.t==='board'?q.b.num:q.s.number};})),O=e.t==='board'&&e.b.drawing?bimPxObjs(e.b):[],
    K=O.filter(function(n){return n.t==='smk'&&n.to!==e.id&&bimSmkOf(n.to);}),no=K.concat(O.filter(function(n){return n.t==='tblock'||n.t==='revs';}));   /* what a title block says is about its own sheet */
  if(e.t==='board'&&!e.b.drawing)return Promise.resolve([]);
  return bimPfPage(e).then(function(r){
    return bimIsNamed(r.W,M,e.id,function(s){return bimPmWide({'font-family':'Arial,sans-serif'},s);}).filter(function(q){
      return !no.some(function(n){return q.x+q.w/2>n.x&&q.x+q.w/2<n.x+n.w&&q.y+q.h/2>n.y&&q.y+q.h/2<n.y+n.h;});
    }).concat(K.map(function(n){return {to:n.to,x:n.x,y:n.y,w:n.w,h:n.h};}));
  })['catch'](function(x){console.warn('[BIM] The sheets a page names could not be found',x);return [];});
}
/* over a sheet in Present: svg is the page, go(id) turns to it */
function bimSlkOver(e,svg,go){
  bimSlkOf(e).then(function(L){
    var V=svg&&svg.isConnected&&svg.viewBox&&svg.viewBox.baseVal;
    if(!V)return;
    L.forEach(function(q){
      var r=document.createElementNS('http://www.w3.org/2000/svg','rect'),t=document.createElementNS('http://www.w3.org/2000/svg','title');
      r.setAttribute('class','a3d-sl');r.setAttribute('x',q.x-0.6);r.setAttribute('y',q.y-0.6);r.setAttribute('width',q.w+1.2);r.setAttribute('height',q.h+1.2);
      r.setAttribute('data-slto',q.to);r.setAttribute('role','link');t.textContent='Go to '+bimSmkLabel(q.to);r.appendChild(t);
      r.addEventListener('click',function(ev){ev.stopPropagation();go(q.to);});
      svg.appendChild(r);
    });
  });
}
export {
  bimSlkOf, bimSlkOver, bimSmkField, bimSmkGo, bimSmkHtml, bimSmkKeep, bimSmkPlace, bimSmkProps, bimSmkSvg
};
