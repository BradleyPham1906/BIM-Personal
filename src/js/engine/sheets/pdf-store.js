import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimXsetB64 } from '../io/export-set.js';
import { bimIdbGet, bimIdbPut, bimIdbPutMany } from '../core/idb-store.js';
import { frBytesB64 } from '../field/fr-share.js';
import { bimPresData } from './boards.js';
import { bimTfPdfLib } from './title-block-file-run.js';

/* pdf-store.js -- __acad3dV424 (docs/work-orders/v424/SPEC.md): the PDF files whose pages are on the sheets, each kept once, as the boards' pictures are
   (board-images.js): in this browser's database under 'pdf:<hash>', in the project file as "pdfs", never in a sheet's own record. A page on a
   sheet is {t:'pdf', src: the hash, p: the page, fn: the file's name, was: {src, p, fn} the version before it, cv: shown with what changed,
   dx, dy: how far the one before is moved, mm, rw: how many metres the page reaches across in life, when its scale is set}. */
var A3D_PDF={rec:{},doc:{},miss:{},wait:{},pic:{},q:[],on:false,tick:0,inp:null,how:null,busy:'',quiet:false,say:null};
function bimPdfMax(){return 60*1024*1024;}
function bimPdfHashIs(h){return typeof h==='string'&&/^d[0-9a-f]{16}$/.test(h);}
/* a name for a file's bytes: two 32-bit FNV-1a passes, as a picture's */
function bimPdfHash(u){
  var a=0x811c9dc5,b=0x01000193^u.length,i;
  for(i=0;i<u.length;i++){a^=u[i];a=Math.imul(a,16777619);b^=u[i];b=Math.imul(b,2246822519|0);}
  function hx(v){return ('0000000'+(v>>>0).toString(16)).slice(-8);}
  return 'd'+hx(a)+hx(b);
}
function bimPdfIs(u){
  var i,n;
  if(!u||!(u.length>8)||u.length>bimPdfMax())return false;
  n=Math.min(1024,u.length-4);
  for(i=0;i<n;i++)if(u[i]===37&&u[i+1]===80&&u[i+2]===68&&u[i+3]===70&&u[i+4]===45)return true;   /* %PDF- in its first 1024 bytes */
  return false;
}
/* one page on a sheet, as its record keeps it; false: not one */
function bimPdfKeepOn(n,r){
  function pg(q){return q&&bimPdfHashIs(q.src)&&q.p>=1&&q.p<=9999?{src:q.src,p:Math.round(q.p),fn:String(typeof q.fn==='string'?q.fn:'').replace(/\s+/g,' ').trim().slice(0,120)}:null;}
  var a=pg(n),b=pg(n.was);
  if(!a)return false;
  r.src=a.src;r.p=a.p;r.fn=a.fn;
  if(typeof n.rw==='number'&&n.rw>1e-4&&n.rw<1e7)r.rw=Math.round(n.rw*1e6)/1e6;   /* __acad3dV425: metres across */
  if(b){
    r.was=b;if(n.cv===true)r.cv=true;
    ['dx','dy'].forEach(function(k){if(typeof n[k]==='number'&&isFinite(n[k])&&n[k])r[k]=Math.max(-2000,Math.min(2000,Math.round(n[k]*1000)/1000));});
  }
  return true;
}
/* "1-3, 7" of n pages, in the order typed; null when it is not that */
function bimPdfPages(s,n){
  var out=[],bad=false;
  String(s||'').split(/[,;]/).forEach(function(q){
    var m=/^\s*(\d+)\s*(?:[-\u2013]\s*(\d+)?\s*)?$/.exec(q),a,b,i;
    if(!q.trim())return;
    if(!m){bad=true;return;}
    a=+m[1];b=m[2]?+m[2]:/[-\u2013]/.test(q)?n:a;
    if(a<1||b>n||a>n||b<a){bad=true;return;}
    for(i=a;i<=b;i++)if(out.indexOf(i)<0)out.push(i);
  });
  return bad||!out.length?null:out;
}
/* every page on the sheets: [{B, n}] */
function bimPdfAll(){
  var P=bimPresData(),out=[];
  P.boards.concat(P.mp||[]).forEach(function(B){(B.objs||[]).forEach(function(n){if(n.t==='pdf')out.push({B:B,n:n});});});
  return out;
}
function bimPdfUsed(){
  var out=[];
  if(!A3D.pres)return out;
  bimPdfAll().forEach(function(q){[q.n.src,q.n.was&&q.n.was.src].forEach(function(h){if(h&&out.indexOf(h)<0)out.push(h);});});
  (A3D.pres.is||[]).forEach(function(q){if(out.indexOf(q.src)<0)out.push(q.src);});   /* __acad3dV432: what was issued */
  return out;
}
function bimPdfPut(h){
  var R=A3D_PDF.rec[h];
  bimIdbPut('pdf:'+h,{u:R.u,name:R.name,n:R.n,txt:R.txt,saved:Date.now(),v:1},function(err){
    if(err){console.warn('[BIM] A PDF could not be kept in the browser\'s database',err);a3dToast('The PDF is on the sheet, but the browser would not keep it: save the project as a file, or it is lost at the next reload');}
  });
}
/* a file's bytes, kept; its hash */
function bimPdfKeep(u,name,n){
  var h=bimPdfHash(u);
  if(!A3D_PDF.rec[h]){A3D_PDF.rec[h]={u:u,name:name,n:n,txt:{}};delete A3D_PDF.miss[h];bimPdfPut(h);}
  return h;
}
/* the files, from the database when they are not in memory; done() when all are here or known not to be */
function bimPdfLoad(hs,done){
  var need=hs.filter(function(h){return h&&!A3D_PDF.rec[h]&&!A3D_PDF.miss[h];}),left=need.length;
  if(!left){if(done)done();return;}
  function fin(){left--;if(!left&&done)done();}
  need.forEach(function(h){
    if(A3D_PDF.wait[h]){A3D_PDF.wait[h].push(fin);return;}
    A3D_PDF.wait[h]=[fin];
    bimIdbGet('pdf:'+h,function(err,v){
      var W=A3D_PDF.wait[h]||[];
      delete A3D_PDF.wait[h];
      if(!err&&v&&v.u&&bimPdfIs(v.u))A3D_PDF.rec[h]={u:v.u,name:v.name||'',n:v.n||1,txt:v.txt||{}};
      else{A3D_PDF.miss[h]=1;console.warn('[BIM] A PDF is not in this browser\'s database: '+h,err||'');}
      W.forEach(function(f){f();});
    });
  });
}
/* opened by pdf.js, once. -> a promise of the document */
function bimPdfDoc(h){
  if(!A3D_PDF.doc[h]){
    A3D_PDF.doc[h]=new Promise(function(res,rej){
      bimPdfLoad([h],function(){if(A3D_PDF.rec[h])bimPdfRead(A3D_PDF.rec[h].u).then(res,rej);else rej(new Error('it is not in this browser'));});
    });
    A3D_PDF.doc[h]['catch'](function(){delete A3D_PDF.doc[h];});
  }
  return A3D_PDF.doc[h];
}
function bimPdfRead(u){
  return bimTfPdfLib().then(function(Q){
    return Q.L.getDocument({data:u.slice(),isEvalSupported:false,enableScripting:false,wasmUrl:Q.at('wasm/'),cMapUrl:Q.at('cmaps/'),cMapPacked:true,standardFontDataUrl:Q.at('standard_fonts/')}).promise;
  });
}
/* for the project file: each once, with the words read from its scans */
function bimPdfForFile(){
  var out={},lost=0,L=bimPdfUsed();
  L.forEach(function(h){var R=A3D_PDF.rec[h];if(R)out[h]={name:R.name,n:R.n,txt:R.txt,data:frBytesB64(R.u)};else lost++;});
  if(lost)a3dToast(lost+' PDF'+(lost===1?' is':'s are')+' not in this browser and not in the file');
  return L.length?out:null;
}
function bimPdfFromFile(map){
  var puts={},n=0,h,u,q;
  if(!map||typeof map!=='object')return 0;
  for(h in map)if(map.hasOwnProperty(h)&&bimPdfHashIs(h)&&map[h]&&typeof map[h].data==='string'){
    q=map[h];
    try{u=bimXsetB64(q.data);}catch(e){console.warn('[BIM] A PDF in the project file could not be read',e);continue;}
    if(!bimPdfIs(u)||bimPdfHash(u)!==h)continue;
    A3D_PDF.rec[h]={u:u,name:String(q.name||'').slice(0,120),n:Math.max(1,Math.round(+q.n)||1),txt:bimPdfTxtValid(q.txt)};delete A3D_PDF.miss[h];
    puts['pdf:'+h]={u:u,name:A3D_PDF.rec[h].name,n:A3D_PDF.rec[h].n,txt:A3D_PDF.rec[h].txt,saved:Date.now(),v:1};n++;
  }
  if(n)bimIdbPutMany(puts,function(err){if(err)console.warn('[BIM] The project file\'s PDFs could not be kept in the browser\'s database',err);});
  return n;
}
/* words read from a scan: {page: [[word, x, y, w, h]]}, parts of the page */
function bimPdfTxtValid(t){
  var out={},k;
  if(t&&typeof t==='object')for(k in t)if(t.hasOwnProperty(k)&&/^\d{1,4}$/.test(k)&&Array.isArray(t[k]))out[k]=t[k].filter(function(q){
    return Array.isArray(q)&&q.length===5&&typeof q[0]==='string'&&q[0].length<=1000&&q.slice(1).every(function(v){return typeof v==='number'&&isFinite(v);});}).slice(0,50000);
  return out;
}
export {
  A3D_PDF, bimPdfAll, bimPdfDoc, bimPdfForFile, bimPdfFromFile, bimPdfHash, bimPdfIs, bimPdfKeep,
  bimPdfKeepOn, bimPdfLoad, bimPdfMax, bimPdfPages, bimPdfPut, bimPdfRead, bimPdfUsed
};
