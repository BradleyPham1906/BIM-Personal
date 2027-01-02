import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimTriggerDownload } from '../annotation/annotation-pick.js';
import { bimFileStem } from '../io/project-file.js';
import { bimFileAsk } from '../io/file-save.js';
import { bimProjectLabel } from '../ui/project-tabs.js';
import { bimLyLabel } from './layouts.js';
import { bimLoShapeSvg } from './layout-open.js';
import { bimPresSeq } from './boards.js';
import { bimBoardLabel } from './board-figures.js';
import { bimPgDims } from './page-sizes.js';
import { bimTsWide } from './type-draw.js';
import { bimLdrImp } from './layout-draw-run.js';
import { bimTbFit, bimTbPlace, bimTbStart } from './title-block.js';
import { bimTbAll, bimTbDesign, bimTbFilled, bimTbOf, bimTbSheets } from './title-block-run.js';
import { bimPuCol, bimPuDayText, bimPuLate, bimPuToDo, bimPuToday } from './page-punch.js';
import { bimMoSays } from './markup-own.js';
import { bimMkName, bimMkStat } from './page-markup.js';
import { A3D_MK, bimMkDay, bimMkValue } from './page-markup-run.js';
import { bimPuHead } from './page-punch-run.js';
import { bimMkBy, bimMkListed } from './page-markup-panel.js';
import { bimPdfLoad, bimPdfUsed } from './pdf-store.js';
import { bimPageReady } from './pdf-page.js';
import { bimPsBytes, bimPsPage } from './pdf-set.js';
import { bimMuBox, bimMuCrop, bimMuPages } from './markup-summary.js';

/* markup-summary-run.js -- __acad3dV430 (docs/work-orders/v430/SPEC.md): the Comments tab's list as a PDF: what it shows, in its order, each with a picture
   of its place, on the set's own title block; and after it, when asked, the sheets themselves with their markups, which the pictures go to. */
var A3D_MU={on:false};
/* the page: a letter in feet, A4 in metres, with the set's own title block when a page so small has room for it, else the small one. i of n: its number. -> {w, h, y1: how low it is free, svg} */
function bimMuPaper(i,of){
  var d=bimPgDims(bimLdrImp()?'ansi-A':'iso-A4','p'),T=null,p,B;
  bimTbSheets().some(function(b){var n=bimTbOf(b);T=n&&n.d?bimTbDesign(n):null;return !!n;});
  if(!T||T.at==='p'||T.at==='r'||T.h>50||(T.w>d.w-20&&T.at!=='b'))T=bimTbStart('small');
  p=bimTbPlace(T,d,null);
  B={id:'markup-summary-'+i,kind:'custom',name:'Markup summary',num:String(i),drawing:true,objs:[{id:'e1',t:'tblock',x:p.x,y:p.y,w:p.w,h:p.h,num:String(i)}]};
  return {w:d.w,h:d.h,y1:p.y-4,svg:bimTbFit(T,p).map(function(o){
    if(o.t==='text')o.s=o.s.replace(/\{\{board\.number[^}]*\}\}/g,i).replace(/\{\{board\.count[^}]*\}\}/g,of);   /* of these pages, not of the set */
    return bimLoShapeSvg(bimTbFilled(o,B,bimTbAll()),B,false);
  }).join('')};
}
/* the rows. Q: {id: a sheet's page as the PDF has it} */
function bimMuRows(L,Q){
  return L.map(function(q){
    var n=q.n,p=Q[q.B.id],name=bimLyLabel(q.B.num||'',bimBoardLabel(q.B)),b=bimMuBox(n),v=bimMkValue(n),e=p.e||0,rest;
    rest=[n.to?'For '+n.to:'',n.due?(bimPuLate(n,bimPuToday())?'late, ':'')+'due '+bimPuDayText(n.due):'',bimMoSays(n)].filter(Boolean).join(', ');
    b.x+=e;b.y+=e;
    return {hd:bimPuHead(n,name),t:bimMkName(n)+(n.no?(n.k==='punch'?' ':', punch item ')+n.no:'')+(v?': '+v:''),st:bimMkStat(n.st),stc:bimPuCol(n),s:(n.s||'').trim(),
      L:[A3D_MK.sort?name:'',rest.charAt(0).toUpperCase()+rest.slice(1),bimMkBy(n)].filter(Boolean),
      A:(n.rp||[]).map(function(r){return {w:bimMkBy(r)+(r.st?' \u00b7 '+bimMkStat(r.st):''),s:r.s||''};}),key:q.B.id,W:p.w,H:p.h,at:bimMuCrop(b,p.w,p.h)};
  });
}
/* -> a promise of {u, note, n: pages of the summary}. all: the sheets after it */
function bimMuBytes(L,all){
  var mode=A3D.presentMode?'presentation':'technical',ids={},seq,Q={},S=[],open=L.filter(function(q){return bimPuToDo(q.n);}).length;
  L.forEach(function(q){ids[q.B.id]=1;});seq=bimPresSeq().filter(function(e){return e.t==='board'&&ids[e.id];});
  A3D_MK.all=true;   /* also when print leaves them out */
  return new Promise(function(res){bimPageReady(function(){bimPdfLoad(bimPdfUsed(),res);},null,true);}).then(function(){
    return seq.reduce(function(w,e){return w.then(function(){return bimPsPage(e,mode);}).then(function(p){p.id=e.id;Q[e.id]=p;S.push(p);});},Promise.resolve());
  }).then(function(){
    var F=bimMuPaper(1,1),by={who:'by person',due:'by day',no:'by number'}[A3D_MK.sort]||'by sheet',T;
    T=bimMuPages(bimMuRows(L,Q),{x0:10,x1:F.w-10,y0:12,y1:F.y1,title:'Markup summary',wide:function(t,pt,b){return bimTsWide(t,{fs:pt,fw:b?700:400,ff:'Arial',ls:0});},
      sub:[bimProjectLabel()+' \u00b7 '+bimMkDay(new Date().toISOString()),L.length+' markup'+(L.length===1?'':'s')+' on '+seq.length+' sheet'+(seq.length===1?'':'s')+', '+by+' \u00b7 '+(open?open+' still to do':'nothing left to do')]});
    return bimPsBytes(all?seq:[],bimProjectLabel()+' - Markup summary',{sheets:S,first:T.map(function(p,i){
      var G=bimMuPaper(i+1,T.length);
      return {svg:'<svg viewBox="0 0 '+G.w+' '+G.h+'">'+p.s+G.svg+'</svg>',w:G.w,h:G.h,id:'markup-summary-'+(i+1),title:'Markup summary'+(T.length>1?', page '+(i+1):''),num:'',links:p.links};
    })}).then(function(r){r.n=T.length;return r;});
  }).then(function(r){A3D_MK.all=false;return r;},function(e){A3D_MK.all=false;throw e;});
}
function bimMuExport(all){
  var L=bimMkListed(),nm=bimFileStem()+'-markup-summary.pdf';
  if(A3D_MU.on){a3dToast('The summary is being made already');return Promise.resolve(null);}
  A3D_MU.on=true;a3dToast('Making the summary\u2026');
  return bimMuBytes(L,all).then(function(r){
    bimTriggerDownload(r.u,nm,'application/pdf');
    a3dToast(nm+', '+L.length+' markup'+(L.length===1?'':'s')+' on '+r.n+' page'+(r.n===1?'':'s')+(all?', and the sheets after them':'')+(r.note.length?'. '+r.note.join('. '):''));
    return r;
  })['catch'](function(e){console.warn('[BIM] The markup summary could not be made',e);a3dToast('The summary could not be made: '+(window.location.protocol==='file:'?'open the app from the web, not from a file':e&&e.message||e));return null;})
    .then(function(r){A3D_MU.on=false;return r;});
}
function bimMuAsk(){
  var n=bimMkListed().length,how={who:'by person',due:'by day',no:'by number'}[A3D_MK.sort]||'sheet by sheet';
  if(!n){a3dToast('The list shows no markups');return;}
  bimFileAsk('Markups as a PDF',n+' markup'+(n===1?'':'s')+' as the list shows '+(n===1?'it':'them')+', '+how+', each with a picture of its place. For others, or another order, set the list first. With the sheets after it, Bluebeam and Acrobat list the markups too.',
    [{k:'all',label:'Summary and sheets',pri:true},{k:'one',label:'Summary only'},{k:'cancel',label:'Cancel'}],function(k){if(k!=='cancel')bimMuExport(k==='all');});
}
export { bimMuAsk, bimMuBytes };
