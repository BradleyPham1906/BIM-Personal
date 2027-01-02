import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimFileStem } from '../io/project-file.js';
import { bimLayerById } from '../layers/layer-rules.js';
import { bimProjectLabel } from '../ui/project-tabs.js';
import { bimBuildSheetSVG } from './viewports.js';
import { bimLyLabel } from './layouts.js';
import { bimLoLayoutSvg } from './layout-open.js';
import { bimBoardPrintHtml, bimPresSeq } from './boards.js';
import { bimBoardKey, bimBoardLabel, bimBrdRec } from './board-figures.js';
import { bimPxBleedSvg } from './page-setup.js';
import { bimPgBoardPage } from './page-sizes.js';
import { bimRptBoardPng } from './report-build.js';
import { bimLdrImp } from './layout-draw-run.js';
import { bimRvOf } from './revisions-run.js';
import { bimMkValue } from './page-markup-run.js';
import { bimSlkOf } from './sheet-marks.js';
import { bimPxBleed } from './page-guides.js';
import { bimPdfLoad, bimPdfUsed } from './pdf-store.js';
import { bimPageReady } from './pdf-page.js';
import { bimAnOf } from './markup-annot.js';
import { bimBkMe } from './markup-back-run.js';
import { bimPmMake } from './pdf-make.js';

/* pdf-set.js -- __acad3dV424: the whole set, or one sheet, as a PDF file, straight to the device: no print dialog. Sheets are drawn; a board that is a
   web page goes in as a picture of itself, and the message says which. */
var A3D_PDS={on:false};
function bimPsTall(id){   /* a board with no page of its own is as long as it is */
  var d=document.createElement('div'),h;
  d.style.cssText='position:fixed;left:-20000px;top:0;width:1488px;padding:28px 32px;box-sizing:border-box;visibility:hidden';d.innerHTML=bimBoardPrintHtml(id);
  document.body.appendChild(d);h=d.scrollHeight;document.body.removeChild(d);
  return Math.max(1052,Math.min(12000,Math.ceil(h)));
}
function bimPsBoard(e){
  return new Promise(function(res,rej){
    var id=bimBoardKey(e.b),pg=e.b.objs?bimPgBoardPage(e.b):null,h=pg?null:bimPsTall(id);
    bimRptBoardPng(e.id,function(ok,v){
      var w=pg?pg.w:420,H=pg?pg.h:h*420/1488;
      if(!ok){rej(new Error(v));return;}
      res({svg:'<svg viewBox="0 0 '+w+' '+H+'"><image href="'+v+'" x="0" y="0" width="'+w+'" height="'+H+'" preserveAspectRatio="none"/></svg>',w:w,h:H,pic:true});
    },{k:h&&h>4000?1.25:2,h:h});
  });
}
function bimPsPage(e,mode){
  var r,w,h,bl;
  if(e.t==='sheet')return Promise.resolve({svg:bimBuildSheetSVG(e.s,mode),w:e.s.w,h:e.s.h});
  r=e.b.drawing?bimLoLayoutSvg(e.b,mode):{why:'a board'};
  if(!r.svg)return bimPsBoard(e);
  bl=bimPxBleed();w=r.w;h=r.h;r=bimPxBleedSvg(r.svg,w,h,bl);
  return Promise.resolve({svg:r.svg,w:r.w,h:r.h,e:(r.w-w)/2,bl:bl?bl.o:0});
}
/* __acad3dV430: what the PDF says of a sheet's markups. p: its page, as it is drawn */
function bimPsMarks(e,p,marks){
  p.key={v:1,id:e.id,num:e.b.num||'',nm:bimBoardLabel(e.b),e:p.e||0,k:{},o:bimBkMe()};   /* __acad3dV435 */
  var R=bimRvOf(e.b);
  (e.b.objs||[]).forEach(function(n){
    var ly=n.t==='mk'&&bimLayerById(n.layer),r=n.t==='mk'&&n.rv?R.filter(function(q){return q.id===n.rv;})[0]:null,q;
    if(n.t!=='mk')return;
    q=marks[e.id+'/'+n.id]=bimAnOf(n,{h:p.h,e:p.e||0,v:bimMkValue(n),rv:r?r.no:'',imp:bimLdrImp(),key:e.id+'/'+n.id});
    q.layer=ly?ly.name:'';p.key.k[n.id]=n.at||'';
  });
}
/* the bytes. Q: the pages of the set asked for; x (V430): {first: pages before them, sheets: those drawn inside the first}, as bimPmMake has them. -> a promise of {u, note} */
function bimPsBytes(Q,title,x){
  var mode=A3D.presentMode?'presentation':'technical',marks={},L=x&&x.first||[],pics=[];
  return new Promise(function(res){bimPageReady(function(){bimPdfLoad(bimPdfUsed(),res);},null,true);}).then(function(){
    return Q.reduce(function(w,e){
      return w.then(function(){return bimPsPage(e,mode);}).then(function(p){
        p.id=e.id;p.num=e.t==='board'?e.b.num||'':String(e.s.number==null?'':e.s.number);
        p.title=bimLyLabel(p.num,e.t==='board'?bimBoardLabel(e.b):String(e.s.name||''));
        if(p.pic)pics.push(p.title);
        if(e.t==='board')bimPsMarks(e,p,marks);
        L.push(p);
        return p.pic||Q.length<2?null:bimSlkOf(e).then(function(K){p.links=K.map(function(q){return {box:{x:q.x+(p.e||0)-0.6,y:q.y+(p.e||0)-0.6,w:q.w+1.2,h:q.h+1.2},to:q.to};});});   /* __acad3dV432 */
      });
    },Promise.resolve());
  }).then(function(){
    return bimPmMake(L,{title:title,marks:marks,sheets:x&&x.sheets,say:function(i){if(L.length>3&&i%5===0)a3dToast('Making the PDF: page '+(i+1)+' of '+L.length);}});
  }).then(function(r){r.edge={};L.forEach(function(p){if(p.e)r.edge[p.id]=p.e;});   /* __acad3dV432: the paper round each sheet */
    if(pics.length)r.note.push(pics.length===1?pics[0]+' is a board, and went in as a picture':pics.length+' boards went in as pictures');return r;});
}
/* one: the sheet on screen; else every page */
function bimPsExport(one){
  var Q=bimPresSeq(),B=bimBrdRec(),nm=bimFileStem();
  if(A3D_PDS.on){a3dToast('The PDF is being made already');return Promise.resolve(null);}
  if(one){Q=Q.filter(function(e){return B&&e.id===B.id;});if(Q[0])nm+='-'+(Q[0].b.num||'sheet').replace(/[^\w.-]+/g,'_');}
  if(!Q.length){a3dToast('There are no pages to export yet');return Promise.resolve(null);}
  A3D_PDS.on=true;a3dToast('Making the PDF\u2026');
  return bimPsBytes(Q,one?bimProjectLabel()+' - '+bimLyLabel(Q[0].b.num||'',bimBoardLabel(Q[0].b)):bimProjectLabel()).then(function(r){
    var u=URL.createObjectURL(new Blob([r.u],{type:'application/pdf'})),a=document.createElement('a');
    a.href=u;a.download=nm+'.pdf';document.body.appendChild(a);a.click();document.body.removeChild(a);setTimeout(function(){URL.revokeObjectURL(u);},20000);
    a3dToast(nm+'.pdf, '+Q.length+' page'+(Q.length===1?'':'s')+(r.note.length?'. '+r.note.join('. '):''));
    return r;
  })['catch'](function(e){console.warn('[BIM] The PDF could not be made',e);a3dToast('The PDF could not be made: '+(window.location.protocol==='file:'?'open the app from the web, not from a file. Print set still works':e&&e.message||e));return null;})
    .then(function(r){A3D_PDS.on=false;return r;});
}
export { bimPsBytes, bimPsExport, bimPsPage };
