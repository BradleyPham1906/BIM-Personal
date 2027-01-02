import { A3D } from '../core/state.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimAskYes } from '../ui/ask.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimPropRow } from '../properties/palette.js';
import { A3D_CLB } from '../site-analysis/climate-board.js';
import { bimLtMenuOpen } from './layout-tabs.js';
import { bimLoShapeSvg } from './layout-open.js';
import { bimBoardById, bimPresData } from './boards.js';
import { bimBobFind } from './board-objects.js';
import { bimTsLines } from './type-draw.js';
import { bimBdsToday } from './board-design.js';
import { A3D_LDR, bimLdrK, bimLdrStage } from './layout-view.js';
import { bimTbFit, bimTbR } from './title-block.js';
import { bimRvAt, bimRvCells, bimRvDraw, bimRvLine, bimRvNew, bimRvNum, bimRvOn } from './revisions.js';
import { bimTbAsk, bimTbBox, bimTbDesign, bimTbDrawn, bimTbOf } from './title-block-run.js';

/* revisions-run.js -- __acad3dV422 (docs/work-orders/v422/SPEC.md): the revisions on the page: the table drawn in a title block, a value of it clicked
   and typed, a new one on its first empty row, and the number beside the cloud that shows what changed. The record is revisions.js's. */
function bimRvHas(){return (A3D.pres&&A3D.pres.rv)||{l:[]};}
function bimRvData(){var P=bimPresData();if(!P.rv)P.rv={l:[]};return P.rv;}
function bimRvById(id){return bimRvHas().l.filter(function(q){return q.id===id;})[0]||null;}
/* a sheet's, the oldest first; while its title block is edited B is not the sheet itself */
function bimRvOf(B){return B?bimRvOn(bimRvHas(),(bimBoardById(B.id)||B).objs):[];}
function bimRvNow(B){var L=bimRvOf(B);return L.length?L[L.length-1]:null;}
/* the sheets that have it */
function bimRvSheets(id){return bimPresData().boards.filter(function(B){return bimRvOf(B).some(function(q){return q.id===id;});});}

/* ---- drawn ---- */
function bimRvSvg(n,B,screen){
  return bimRvDraw(n,bimRvOf(B)).map(function(o){
    var s=o.s;
    if(o.t==='text')while(s.length>1&&bimTsLines(o).over){s=s.slice(0,-1).replace(/\s+$/,'');o.s=s+'\u2026';}
    return bimLoShapeSvg(o,null,screen);
  }).join('');
}
function bimRvHtml(n,B){var c={},k;for(k in n)c[k]=n[k];c.x=0;c.y=0;return bimRvSvg(c,B,true)+'<rect class="a3d-clb-dhit all" x="0" y="0" width="'+n.w+'" height="'+n.h+'" fill="transparent" stroke="none"/>';}
/* a cloud's revision, in a triangle at its corner */
function bimRvMark(n,B,ox,oy){
  var q=n.k==='cloud'&&n.rv?bimRvOf(B).filter(function(r){return r.id===n.rv;})[0]:null,x,y,z=4.2;
  if(!q)return '';
  x=n.x+n.w-ox+1;y=n.y-oy-1;
  return '<polygon points="'+[[x,y-z],[x+z,y+z*0.75],[x-z,y+z*0.75]].map(function(p){return bimTbR(p[0])+','+bimTbR(p[1]);}).join(' ')+'" fill="#ffffff" stroke="'+n.col+'" stroke-width="0.35"/><text x="'+bimTbR(x)+'" y="'+bimTbR(y+z*0.5)+
    '" text-anchor="middle" font-size="'+(q.no.length>2?2.2:3.2)+'" font-weight="700" fill="'+n.col+'">'+bimEsc(q.no)+'</text>';
}

/* ---- in a selected title block ---- */
function bimRvTable(n){return bimTbFit(bimTbDesign(n),bimTbBox(n)).filter(function(o){return o.t==='revs';})[0]||null;}
function bimRvSpots(n){var T=bimRvTable(n),B=bimBoardById(A3D_CLB.cid);return T&&B?bimRvCells(T,bimRvOf(B)):[];}
function bimRvPick(n,p){return bimRvAt(bimRvSpots(n),p);}
/* blue, as the other values are; the first empty row says what it is for */
function bimRvMarks(n,B,u){
  return bimRvSpots(n).map(function(c){
    var z=c.h*0.55;
    return '<rect class="fld" x="'+(c.x+0.3)+'" y="'+(c.y+0.3)+'" width="'+Math.max(0.5,c.w-0.6)+'" height="'+Math.max(0.5,c.h-0.6)+'" stroke-width="'+u+'"/>'+
      (c.key==='rv:new'&&c.w>25?'<text class="fld" x="'+(c.x+c.w-0.8)+'" y="'+(c.y+c.h*0.72)+'" text-anchor="end" font-size="'+z+'">Add a revision</text>':'');
  }).join('');
}
/* the sheet's own list of them; on: true puts it there */
function bimRvOnSheet(B,id,on){
  var T=bimTbOf(B),L=((T&&T.rv)||[]).filter(function(q){return q!==id;});
  if(!T)return;
  if(on)L.push(id);
  if(L.length)T.rv=L;else delete T.rv;
}
function bimRvAdd(B,s){
  var R,id;
  pushUndo();R=bimRvData();id=bimRvNew(R);
  R.l.push({id:id,d:bimBdsToday(),s:bimRvLine(s,200),by:bimRvLine((A3D.titleBlock||{}).drawnBy||'',40)});
  bimRvOnSheet(B,id,true);bimTbDrawn();
  return id;
}
function bimRvPut(id,k,v){
  var q=bimRvById(id);
  v=bimRvLine(v,k==='by'?40:200);
  if(!q||q[k]===v||(k==='d'&&v&&!/^\d{4}-\d\d-\d\d$/.test(v)))return false;
  pushUndo();bimRvById(id)[k]=v;bimTbDrawn();
  return true;
}
/* tb: the title block's id; key: what was pressed */
function bimRvFill(tb,key){
  var B=bimBoardById(A3D_CLB.cid),f=B&&bimBobFind(B.objs||[],tb),n=f&&f.n,C=n?bimRvSpots(n):[],c=C.filter(function(q){return q.key===key;})[0],m=/^rv:(r\d+):(\w+)$/.exec(key),r,S=bimLdrStage(),k=bimLdrK()*A3D_LDR.z,x,y,rest,u,L;
  if(!c||!S)return false;
  r=S.getBoundingClientRect();x=r.left+A3D_LDR.x+c.x*k;y=r.top+A3D_LDR.y+(c.y+c.h)*k+4;
  function open(){
    var made=null;
    bimTbAsk({box:c,type:'text',v:'',name:'What changed',note:'A new revision, on this sheet',put:function(v){if(bimRvLine(v,200))made=bimRvAdd(B,v);},
      next:function(){if(made)bimRvFill(tb,'rv:'+made+':d');}});
  }
  if(!m){
    rest=bimRvHas().l.filter(function(q){return !bimRvOf(B).some(function(o){return o.id===q.id;});});
    if(!rest.length){open();return true;}
    bimLtMenuOpen(x,y,[['New revision\u2026','new'],'-'].concat(rest.slice(-12).reverse().map(function(q){return [(q.d?q.d+'  ':'')+(q.s||'No description'),q.id];})),function(a){
      if(a==='new')setTimeout(open,0);else{pushUndo();bimRvOnSheet(B,a,true);bimTbDrawn();}
    });
    return true;
  }
  if(m[2]==='n'){
    u=bimRvOf(B).filter(function(q){return q.id===m[1];})[0];L=[];
    if(!u.cloud)L.push(['Take it off this sheet','off']);
    L.push(['On every sheet','all'],['Delete the revision\u2026','del',true],'-',[bimRvHas().per==='s'?'Number them through the project':'Number them on each sheet','per'],[bimRvHas().k==='A'?'Numbers: 1, 2, 3':'Letters: A, B, C','abc']);
    bimLtMenuOpen(x,y,L,function(a){bimRvDo(a,m[1],B);});
    return true;
  }
  u=bimRvSheets(m[1]).length;
  bimTbAsk({box:c,type:m[2]==='d'?'date':'text',v:c.v,name:{s:'What changed',d:'Date',by:'By'}[m[2]],note:u>1?'Changes it on '+u+' sheets':'Changes this sheet only',put:function(v){bimRvPut(m[1],m[2],v);},
    next:function(go){var T=C.filter(function(q){return !/:n$|:new$/.test(q.key);}),i=T.indexOf(c);bimRvFill(tb,T[(i+go+T.length)%T.length].key);}});
  return true;
}
function bimRvDo(a,id,B){
  var R,q;
  if(a==='del'){
    q=bimRvById(id);
    bimAskYes('Delete the revision '+(q.s||'without a description')+'?','It goes from every sheet and cloud that has it. Undo brings it back.','Delete',function(){
      pushUndo();R=bimRvData();R.l=R.l.filter(function(x){return x.id!==id;});
      bimPresData().boards.forEach(function(b){bimRvOnSheet(b,id,false);(b.objs||[]).forEach(function(n){if(n.rv===id)delete n.rv;});});
      bimTbDrawn();
    });
    return;
  }
  pushUndo();R=bimRvData();
  if(a==='off')bimRvOnSheet(B,id,false);
  else if(a==='all')bimPresData().boards.forEach(function(b){if(b.drawing)bimRvOnSheet(b,id,true);});
  else if(a==='per'){if(R.per)delete R.per;else R.per='s';}
  else if(a==='abc'){if(R.k)delete R.k;else R.k='A';}
  bimTbDrawn();
}

/* ---- in Properties ---- */
/* a cloud: what it is about; its sheet has that revision too */
function bimRvCloudRow(n){
  var L=bimRvHas().l,R=bimRvHas();
  if(!L.length)return '';
  return bimPropRow('Revision','<select data-mkf="rv" aria-label="Its revision"><option value="">None</option>'+L.map(function(q,i){return '<option value="'+q.id+'"'+(q.id===n.rv?' selected':'')+'>'+bimEsc((R.per==='s'?'':bimRvNum(i,R.k)+'  ')+(q.s||q.d||'No description'))+'</option>';}).join('')+'</select>');
}
/* the table itself, while its title block is edited */
function bimRvProps(n){
  return bimPropRow('Newest','<select data-bdf="up"><option value="1"'+(n.up===false?'':' selected')+'>At the top</option><option value="0"'+(n.up===false?' selected':'')+'>At the bottom</option></select>')+
    bimPropRow('Type (pt)','<input type="number" data-bdf="fs" value="'+n.fs+'" step="0.5" min="3" max="30">')+
    '<div class="a3d-pnote">On a sheet, click a value of the table to change it, or its first empty row to add a revision. When they do not all fit, the oldest are left out.</div>';
}
window.__a3dRevs={data:function(){return JSON.parse(JSON.stringify(bimRvHas()));},of:function(id){return bimRvOf(bimBoardById(id));},fill:function(tb,key){return bimRvFill(tb,key);}};
export {
  bimRvCloudRow, bimRvData, bimRvFill, bimRvHtml, bimRvMark, bimRvMarks, bimRvNow, bimRvOf, bimRvPick,
  bimRvProps, bimRvSvg
};
