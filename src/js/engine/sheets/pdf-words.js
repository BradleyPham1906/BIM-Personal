import { bimLbBase } from '../ladybug/runtime.js';
import { MARKUP_CRAFT_APP } from '../markup/markupcraft-app.js';
import { A3D_PDF, bimPdfDoc, bimPdfPut } from './pdf-store.js';
import { bimPdfCanvas } from './pdf-page.js';

/* pdf-words.js -- __acad3dV424: the words of a PDF's page, and where they stand: its own text, or for a scan what Tesseract reads in its picture. The
   recogniser and its English are the ones with MarkupCraft; both run in this browser, and the page goes nowhere. */
var A3D_PDW={kept:{},eng:null};
/* pdf.js's piece of text as [words, x, y, w, h], parts of the page from its top left. t: its matrix on the page's picture, W x H */
function bimPwItem(it,t,s,W,H){
  var a=Math.atan2(t[1],t[0]),fs=Math.sqrt(t[2]*t[2]+t[3]*t[3])||1,w=it.width*s,c=Math.cos(a),d=Math.sin(a),X=[],Y=[];
  [[0,0.22],[w,0.22],[0,-0.8],[w,-0.8]].forEach(function(q){var u=q[0],v=q[1]*fs;X.push(t[4]+c*u-d*v);Y.push(t[5]+d*u+c*v);});
  function r(v){return Math.round(v*1e5)/1e5;}
  a=Math.min.apply(null,X);d=Math.min.apply(null,Y);
  return [it.str,r(a/W),r(d/H),r((Math.max.apply(null,X)-a)/W),r((Math.max.apply(null,Y)-d)/H)];
}
/* what Tesseract found, the same way */
function bimPwBlocks(B,W,H){
  var out=[];
  function r(v){return Math.round(v*1e5)/1e5;}
  (B||[]).forEach(function(b){(b.paragraphs||[]).forEach(function(p){(p.lines||[]).forEach(function(l){(l.words||[]).forEach(function(w){
    var q=w.bbox;
    if(/\S/.test(w.text||'')&&(w.confidence===undefined||w.confidence>=30))out.push([w.text,r(q.x0/W),r(q.y0/H),r((q.x1-q.x0)/W),r((q.y1-q.y0)/H)]);
  });});});});
  return out;
}
/* -> a promise of {w, h (mm), L: the words, scan: it has none of its own, ocr: these were read} */
function bimPdfWords(src,p){
  var k=src+'|'+p;
  if(!A3D_PDW.kept[k]){
    A3D_PDW.kept[k]=bimPdfDoc(src).then(function(doc){return doc.getPage(p);}).then(function(pg){
      var V=pg.getViewport({scale:1}),m=V.transform,mm=25.4/72;
      return pg.getTextContent().then(function(T){
        var L=T.items.filter(function(i){return i.str&&/\S/.test(i.str);}).map(function(i){
            var t=i.transform;
            return bimPwItem(i,[m[0]*t[0]+m[2]*t[1],m[1]*t[0]+m[3]*t[1],m[0]*t[2]+m[2]*t[3],m[1]*t[2]+m[3]*t[3],m[0]*t[4]+m[2]*t[5]+m[4],m[1]*t[4]+m[3]*t[5]+m[5]],V.scale,V.width,V.height);
          }),R=A3D_PDF.rec[src],o=R&&R.txt[p];
        return {w:V.width*mm,h:V.height*mm,L:L.length?L:o||[],scan:!L.length,ocr:!L.length&&!!o};
      });
    });
    A3D_PDW.kept[k]['catch'](function(){delete A3D_PDW.kept[k];});
  }
  return A3D_PDW.kept[k];
}
function bimPwEngine(){
  if(!A3D_PDW.eng){
    var at=function(f){return new URL(String(bimLbBase())+MARKUP_CRAFT_APP.dir+'assets/vendor/'+f,document.baseURI).href;};
    A3D_PDW.eng=new Function('u','return import(u);')(at('tesseract/7.0.0/tesseract.esm.min.js')).then(function(M){
      var T=M['default']||M;
      return T.createWorker('eng',T.OEM.LSTM_ONLY,{workerPath:at('tesseract/7.0.0/worker.min.js'),corePath:at('tesseract/7.0.0/core/'),langPath:at('tessdata/4.1.0'),gzip:true,workerBlobURL:false,
        cacheMethod:'write',cachePath:'markupcraft-tessdata-4.1.0',errorHandler:function(){}});
    });
    A3D_PDW.eng['catch'](function(){A3D_PDW.eng=null;});
  }
  return A3D_PDW.eng;
}
/* a scan read: its words kept with the file. -> a promise of how many */
function bimPdfOcr(src,p){
  return Promise.all([bimPwEngine(),bimPdfCanvas(src,p,300/96)]).then(function(Q){
    var c=Q[1];
    return Q[0].recognize(c,{},{blocks:true,text:false}).then(function(r){
      var L=bimPwBlocks(r.data.blocks,c.width,c.height);
      A3D_PDF.rec[src].txt[p]=L;delete A3D_PDW.kept[src+'|'+p];bimPdfPut(src);
      return L.length;
    });
  });
}
/* the recogniser let go when no more is asked of it */
function bimPdfOcrEnd(){var e=A3D_PDW.eng;A3D_PDW.eng=null;if(e)e.then(function(w){w.terminate();},function(){});}
export { bimPdfOcr, bimPdfOcrEnd, bimPdfWords };
