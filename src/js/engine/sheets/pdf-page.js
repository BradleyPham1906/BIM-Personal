import { a3dToast } from '../core/app-util.js';
import { bimClbE } from '../site-analysis/climate-board.js';
import { bimLmN } from './layout-merge.js';
import { bimBobBox } from './board-objects.js';
import { A3D_BIMG, bimBimgLoad, bimBimgUsed } from './board-images.js';
import { bimBdsAttr, bimBdsComp, bimBdsPos } from './board-design.js';
import { A3D_BMAP } from './board-map.js';
import { A3D_LPR } from './layout-print.js';
import { A3D_PDF, bimPdfAll, bimPdfDoc } from './pdf-store.js';
import { bimCvMix } from './pdf-compare.js';
import { A3D_PRP, bimPresThumbsQueue } from './presentation-panel.js';

/* pdf-page.js -- __acad3dV424: a page of a PDF drawn on a sheet: a picture as fine as it is looked at, made one at a time by pdf.js and put in its place
   when it is ready. In the exported PDF the page itself goes in, not its picture (pdf-set.js). */
var BIM_PDF_PICS=80;
function bimPdfKey(n,f){return [n.src,n.p,f].concat(n.cv&&n.was?[n.was.src,n.was.p,n.dx||0,n.dy||0,Math.round(n.w*10)]:[]).join('|');}
/* the picture for a page looked at f times as large as the paper: that one, or the nearest there is while it is made. {k, u} */
function bimPdfPic(n,f){
  var k=bimPdfKey(n,f),q=A3D_PDF.pic[k],L=[4,2,1,0.5],i;
  if(q){q.at=++A3D_PDF.tick;return {k:k,u:q.u,why:q.why};}
  if(!A3D_PDF.q.some(function(x){return x.k===k;})){A3D_PDF.q.push({k:k,n:JSON.parse(JSON.stringify(n)),f:f});setTimeout(bimPdfNext,0);}
  for(i=0;i<L.length;i++){q=A3D_PDF.pic[bimPdfKey(n,L[i])];if(q&&q.u)return {k:k,u:q.u};}
  return {k:k,u:null};
}
function bimPdfFine(){var d=window.devicePixelRatio>1.4?2:1;return Math.min(4,(A3D_BMAP.f||1)*d);}
function bimPdfNext(){
  var q,P=A3D_PDF;
  if(P.on||!P.q.length)return;
  P.on=true;q=P.q[0];
  bimPdfMake(q.n,q.f).then(function(r){return r;},function(e){
    console.warn('[BIM] A page of a PDF could not be drawn',e);
    return {u:null,why:/not in this browser/.test(e&&e.message)?'This PDF is not in this browser: open the project file it came in':'This page could not be drawn'};
  }).then(function(r){
    r.at=++P.tick;P.pic[q.k]=r;P.q.shift();P.on=false;
    bimPdfShow(q.k,r);bimPdfTrim();
    if(P.q.length)setTimeout(bimPdfNext,0);
  });
}
/* the least lately shown ones let go */
function bimPdfTrim(){
  var L=Object.keys(A3D_PDF.pic),k;
  if(L.length<=BIM_PDF_PICS)return;
  L.sort(function(a,b){return A3D_PDF.pic[a].at-A3D_PDF.pic[b].at;});
  while(L.length>BIM_PDF_PICS){k=L.shift();if(A3D_PDF.pic[k].u)URL.revokeObjectURL(A3D_PDF.pic[k].u);delete A3D_PDF.pic[k];}
}
/* in its place, wherever it is on show: nothing else is drawn again for it */
function bimPdfShow(k,r){
  var D=[document],hit=false;
  [].forEach.call(document.querySelectorAll('iframe[data-prpbframe]'),function(f){try{if(f.contentDocument)D.push(f.contentDocument);}catch(e){}});
  D.forEach(function(d,i){
    [].forEach.call(d.querySelectorAll('[data-pdfk="'+k+'"]'),function(e){
      if(r.u){if(e.tagName.toLowerCase()==='image')e.setAttribute('href',r.u);else{e.style.backgroundImage='url("'+r.u+'")';e.classList.remove('ph');e.textContent='';}}
      else if(e.tagName.toLowerCase()!=='image'){e.classList.add('ph');e.textContent=r.why||'';}
      if(i)hit=true;
    });
  });
  if(hit){A3D_PRP.bthumbs={};bimPresThumbsQueue();}   /* what was kept of the small pages had the place empty */
}
/* one page on a canvas, f times the paper's 96 dots to the inch */
function bimPdfCanvas(src,p,f){return bimPdfDoc(src).then(function(doc){return bimPdfPaint(doc,p,f);});}
/* an open PDF's page; bare (V432): without the comments on it */
function bimPdfPaint(doc,p,f,bare){
  return Promise.resolve().then(function(){
    if(p>doc.numPages)throw new Error('it has '+doc.numPages+' pages');
    return doc.getPage(p);
  }).then(function(pg){
    var V=pg.getViewport({scale:1}),s=f*96/72,c=document.createElement('canvas');
    s=Math.min(s,8000/Math.max(V.width,V.height),Math.sqrt(36e6/(V.width*V.height)));
    V=pg.getViewport({scale:s});c.width=Math.max(1,Math.round(V.width));c.height=Math.max(1,Math.round(V.height));
    return pg.render({canvas:c,viewport:V,background:'#ffffff',annotationMode:bare?0:1}).promise.then(function(){pg.cleanup();return c;});
  });
}
function bimPdfMake(n,f){
  var g=bimPdfCanvas(n.src,n.p,f);
  if(n.cv&&n.was)g=Promise.all([g,bimPdfCanvas(n.was.src,n.was.p,f)]).then(function(R){
    var b=R[0],a=document.createElement('canvas'),x,k,B,O,c;
    a.width=b.width;a.height=b.height;x=a.getContext('2d',{willReadFrequently:true});x.fillStyle='#ffffff';x.fillRect(0,0,a.width,a.height);
    k=b.width/n.w;x.drawImage(R[1],(n.dx||0)*k,(n.dy||0)*k,a.width,Math.round(a.width*R[1].height/R[1].width));
    B=b.getContext('2d').getImageData(0,0,b.width,b.height);O=x.getImageData(0,0,a.width,a.height);
    c=bimCvMix(O.data,B.data,B.data);x.putImageData(B,0,0);a.__c=c;
    return a;
  });
  return g.then(function(c){return new Promise(function(res,rej){c.toBlob(function(b){if(b)res({u:URL.createObjectURL(b),b:b,c:c.__c});else rej(new Error('the browser did not make its picture'));},'image/png');});});
}
/* on the sheet on screen */
function bimPdfHtml(n,ox,oy,ctx){
  var q=bimPdfPic(n,ctx.edit?bimPdfFine():1);
  return '<div'+bimBdsAttr(n,'a3d-clb-dimg pdf'+(q.u?'':' ph'),ctx)+' data-pdfk="'+q.k+'" role="img" aria-label="'+bimClbE((n.fn||'PDF')+', page '+n.p)+'" style="'+bimBdsPos(bimBobBox(n),ox,oy)+bimBdsComp(n,ctx)+
    'background-size:contain;background-repeat:no-repeat;'+(q.u?'background-image:url(\''+q.u+'\');':'')+'">'+(q.u?'':'<span>'+bimClbE(q.why||'Opening the page')+'</span>')+'</div>';
}
/* in its SVG: for the small pages, Present, print, pictures and the exported PDF, which takes the page itself by data-pdfpage */
function bimPdfSvg(n){
  if(A3D_PDF.quiet)return '';   /* only its words are asked for (pdf-find.js) */
  var q=bimPdfPic(n,A3D_LPR.small?0.5:2),r=A3D_PDF.pic[q.k];
  return '<image'+(n.cv&&n.was?'':' data-pdfpage="'+n.src+'/'+n.p+'"')+' data-pdfk="'+q.k+'" href="'+(r&&r.d||q.u||'')+'" x="'+bimLmN(n.x)+'" y="'+bimLmN(n.y)+'" width="'+bimLmN(n.w)+'" height="'+bimLmN(n.h)+'" preserveAspectRatio="xMidYMid meet"/>';
}
/* before a sheet is printed or saved as a picture: its pictures, and its pages, whole and in memory. L: which pages, or all; skip: not the pages that go in as they are */
function bimPageReady(done,L,skip){
  bimBimgLoad(bimBimgUsed(),function(){
    var W=(L||bimPdfAll().map(function(q){return q.n;})).filter(function(n){return !skip||(n.cv&&n.was);}),i=0;
    (function next(){
      var n=W[i++],k,r;
      if(!n){done();return;}
      k=bimPdfKey(n,2);r=A3D_PDF.pic[k];
      if(r&&(r.d||r.why)){next();return;}
      (r?Promise.resolve(r):bimPdfMake(n,2)).then(function(q){
        return new Promise(function(res,rej){
          var fr=new FileReader();
          fr.onload=function(){q.d=fr.result;q.at=++A3D_PDF.tick;A3D_PDF.pic[k]=q;res();};fr.onerror=function(){rej(fr.error);};fr.readAsDataURL(q.b);
        });
      })['catch'](function(e){console.warn('[BIM] A page of a PDF could not be drawn for the print',e);a3dToast((n.fn||'A PDF')+', page '+n.p+', could not be drawn');}).then(next);
    })();
  });
}
/* a board's page with nothing in it that only this window can open */
function bimPdfInline(h){
  var M={},k;
  for(k in A3D_BIMG.url)if(A3D_BIMG.data[k])M[A3D_BIMG.url[k]]=A3D_BIMG.data[k];
  for(k in A3D_PDF.pic)if(A3D_PDF.pic[k].u&&A3D_PDF.pic[k].d)M[A3D_PDF.pic[k].u]=A3D_PDF.pic[k].d;
  return h.replace(/blob:[^"')\s]+/g,function(u){return M[u]||u;});
}
export { bimPageReady, bimPdfCanvas, bimPdfHtml, bimPdfInline, bimPdfKey, bimPdfPaint, bimPdfSvg };
