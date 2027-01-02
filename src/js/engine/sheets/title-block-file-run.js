import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimAskYes } from '../ui/ask.js';
import { bimLayerById, bimLayerZero } from '../layers/layer-rules.js';
import { A3D_CLB } from '../site-analysis/climate-board.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { dxfExpandInserts, dxfTextFromBytes } from '../io/dxf-entities.js';
import { dxfParse } from '../io/import-dxf.js';
import { bimDwgRaw } from '../io/dwg-io.js';
import { TAKEOFF_CRAFT_APP } from '../takeoff/takeoffcraft-app.js';
import { bimLtMenuOpen } from './layout-tabs.js';
import { bimBoardById } from './boards.js';
import { bimPgBoardPage, bimPgDims, bimPgFamilies, bimPgLabel } from './page-sizes.js';
import { bimBimgAdd } from './board-images.js';
import { bimTsLines } from './type-draw.js';
import { bimBdeSelect } from './board-design-edit.js';
import { A3D_LDR } from './layout-view.js';
import { bimTbBring, bimTbDesignValid, bimTbNewId } from './title-block.js';
import { bimTfAt, bimTfDesign, bimTfPage, bimTfSay, bimTfSpaces } from './title-block-file.js';
import { bimTbById, bimTbData, bimTbDrawn, bimTbFollow, bimTbOnto } from './title-block-run.js';
import { bimTbeEnd } from './title-block-edit.js';
import { A3D_TBL } from './title-block-list.js';

/* title-block-file-run.js -- __acad3dV422 (docs/work-orders/v422/SPEC.md): a title block opened from a file on this device: a DWG or DXF as lines, words
   and fields (title-block-file.js), a page of a PDF or a picture behind fields. pdf.js is the one that is with TakeoffCraft, asked for when a PDF is
   opened. The file is read here, in this browser; it goes nowhere. */
var A3D_TBF={inp:null,pdf:null,busy:false};
function bimTfPick(){
  var i=A3D_TBF.inp;
  if(A3D_TBF.busy)return false;
  if(!i){
    i=A3D_TBF.inp=document.createElement('input');i.type='file';i.accept='.dwg,.dxf,.pdf,.png,.jpg,.jpeg,.webp,.gif';i.style.display='none';i.setAttribute('data-tbfile','1');
    i.addEventListener('change',function(){var f=i.files&&i.files[0];i.value='';if(f)bimTfOpen(f);});
    document.body.appendChild(i);
  }
  i.click();
  return true;
}
function bimTfOpen(file){
  var nm=file.name.replace(/\.[^.]+$/,'').slice(0,60)||'Title block',x=(/\.([^.]+)$/.exec(file.name)||['',''])[1].toLowerCase(),p;
  if(x==='rfa'||x==='rvt'){a3dToast('Revit keeps its files private. In Revit, export the sheet as a DWG and open that');return Promise.resolve(false);}
  if(!/^(dwg|dxf|pdf|png|jpe?g|webp|gif)$/.test(x)){a3dToast('A title block comes from a DWG, a DXF, a PDF or a picture');return Promise.resolve(false);}
  A3D_TBF.busy=true;a3dToast('Reading '+file.name+'\u2026');
  if(x==='pdf')p=bimTfPdf(file,nm);
  else if(x==='dwg'||x==='dxf')p=file.arrayBuffer().then(function(b){return x==='dwg'?bimDwgRaw(b):dxfParse(dxfTextFromBytes(b),true);}).then(function(raw){return bimTfCad(raw,nm);});
  else p=new Promise(function(res){
    if(file.size>4*1024*1024){a3dToast('That picture is over 4 MB, the most one can be');res(false);return;}
    bimBimgAdd(file,function(h,w,hh){
      var r=w/hh,at=bimTfAt(r>=1?841:841*r,r>=1?841/r:841),k=at==='p'?841/Math.max(w,hh):at==='b'?390/w:at==='r'?270/hh:180/w,d={nm:nm,w:Math.max(5,w*k),h:Math.max(5,hh*k),at:at,f:[],found:0};
      d.objs=[{id:'e1',t:'image',x:0,y:0,w:d.w,h:d.h,src:h,fit:'fit'}];res(bimTfKeep(d));
    });
  });
  return p['catch'](function(e){console.warn('[BIM] A title block could not be read from '+file.name,e);a3dToast(file.name+' could not be read: '+(e&&e.message||e));return false;}).then(function(v){A3D_TBF.busy=false;return v;});
}
/* one of several, chosen: L: [[name, value]] */
function bimTfAsk(L){
  var r=document.querySelector('.a3d-tb-from'),b=r&&r.getBoundingClientRect();
  if(L.length<2)return Promise.resolve(L.length?L[0][1]:null);
  return new Promise(function(res){
    bimLtMenuOpen(b&&b.width?b.left:80,b&&b.width?b.bottom+4:120,L.slice(0,24).map(function(q,i){return [q[0],String(i)];}),function(k){res(L[+k][1]);});
    /* closed without a choice: nothing is brought in, and the button works again */
    (function wait(){if(document.getElementById('a3d-ltmenu'))setTimeout(wait,200);else setTimeout(function(){res(null);},50);})();
  });
}

/* ---- DWG and DXF ---- */
function bimTfCad(raw,nm){
  var seen={},L=[];
  bimTfSpaces(raw,function(e,b){return dxfExpandInserts(e,b,0);}).forEach(function(s){
    var d=bimTfDesign(s,raw.layers),k=d&&JSON.stringify([d.objs,d.w,d.h]);
    if(!d||seen[k])return;
    seen[k]=1;d.nm=s.kind==='layout'?nm:s.kind==='block'?s.nm:nm;L.push([(s.kind==='block'?'Block ':s.kind==='layout'?'Layout ':'')+s.nm+': '+Math.round(d.w)+' x '+Math.round(d.h)+' mm, '+d.found+(d.found===1?' field':' fields'),d]);
  });
  if(!L.length)throw new Error('there is nothing in it to draw');
  return bimTfAsk(L).then(function(d){
    if(!d)return false;
    if(!d.art)return bimTfKeep(d);
    return bimTfArt(d).then(function(h){
      d.objs.forEach(function(o,i){o.id='e'+(i+2);});d.objs.unshift({id:'e1',t:'image',x:0,y:0,w:d.w,h:d.h,src:h,fit:'fit'});
      return bimTfKeep(d);
    });
  });
}
/* a canvas as a picture of the project, smaller until it is one that can be kept */
function bimTfPic(c){
  return new Promise(function(res,rej){
    c.toBlob(function(b){
      var q;
      if(!b){rej(new Error('the browser did not make its picture'));return;}
      if(b.size>4*1024*1024){
        q=document.createElement('canvas');q.width=Math.round(c.width*0.75);q.height=Math.round(c.height*0.75);
        q.getContext('2d').drawImage(c,0,0,q.width,q.height);bimTfPic(q).then(res,rej);return;
      }
      bimBimgAdd(new File([b],'title-block.png',{type:'image/png'}),function(h){res(h);});
    },'image/png');
  });
}
/* pixels in a millimetre: 300 to the inch, less for a large sheet */
function bimTfDots(w,h){return Math.min(300/25.4,6000/Math.max(w,h));}
/* lines too many to keep one by one, drawn */
function bimTfArt(d){
  var c=document.createElement('canvas'),k=bimTfDots(d.w,d.h),g;
  c.width=Math.max(1,Math.round(d.w*k));c.height=Math.max(1,Math.round(d.h*k));g=c.getContext('2d');g.scale(k,k);g.lineCap='round';g.lineJoin='round';
  d.art.forEach(function(o){
    g.beginPath();
    if(o.o)g.ellipse((o.p[0][0]+o.p[1][0])/2,(o.p[0][1]+o.p[1][1])/2,Math.abs(o.p[1][0]-o.p[0][0])/2,Math.abs(o.p[1][1]-o.p[0][1])/2,0,0,Math.PI*2);
    else o.p.forEach(function(p,i){if(i)g.lineTo(p[0],p[1]);else g.moveTo(p[0],p[1]);});
    if(o.cl)g.closePath();
    if(o.fill!=='none'){g.fillStyle=o.fill;g.fill();}
    if(o.sw){g.strokeStyle=o.col;g.lineWidth=o.sw;g.stroke();}
  });
  return bimTfPic(c);
}

/* ---- PDF ---- */
function bimTfPdfLib(){
  var at;
  if(!A3D_TBF.pdf){
    at=function(f){return new URL(String(bimLbBase())+TAKEOFF_CRAFT_APP.dir+'assets/vendor/pdfjs/6.3.289/'+f,document.baseURI).href;};
    A3D_TBF.pdf=new Function('u','return import(u);')(at('build/pdf.min.js')).then(function(L){
      /* a page from a disk may not start a worker from another address; a small one of its own that asks for it may */
      var w=at('build/pdf.worker.min.js');
      L.GlobalWorkerOptions.workerSrc=w.indexOf(String(window.location.origin))===0?w:URL.createObjectURL(new Blob(['import '+JSON.stringify(w)+';'],{type:'text/javascript'}));
      return {L:L,at:at};
    });
    A3D_TBF.pdf['catch'](function(){A3D_TBF.pdf=null;});
  }
  return A3D_TBF.pdf;
}
function bimTfPdf(file,nm){
  return Promise.all([bimTfPdfLib(),file.arrayBuffer()]).then(function(R){
    return R[0].L.getDocument({data:new Uint8Array(R[1]),isEvalSupported:false,enableScripting:false,wasmUrl:R[0].at('wasm/'),cMapUrl:R[0].at('cmaps/'),cMapPacked:true,standardFontDataUrl:R[0].at('standard_fonts/')}).promise.then(function(doc){
      var L=[],i;
      for(i=1;i<=Math.min(24,doc.numPages);i++)L.push(['Page '+i,i]);
      return bimTfAsk(L).then(function(p){return p?doc.getPage(p):null;}).then(function(pg){
        var mm=25.4/72,V,w,h,k,c;
        if(!pg)return false;
        V=pg.getViewport({scale:1});w=V.width*mm;h=V.height*mm;k=bimTfDots(w,h)*mm;
        c=document.createElement('canvas');V=pg.getViewport({scale:k});c.width=Math.round(V.width);c.height=Math.round(V.height);
        return pg.render({canvas:c,canvasContext:c.getContext('2d'),viewport:V}).promise.then(function(){return Promise.all([bimTfPic(c),pg.getTextContent()]);}).then(function(Q){
          var one=pg.getViewport({scale:mm}),d=bimTfPage(nm,w,h,Q[1].items.map(function(t){
            var a=t.transform,s=Math.sqrt(a[2]*a[2]+a[3]*a[3]),p=one.convertToViewportPoint(a[4],a[5]);
            return {type:'TEXT',text:t.str,p:p,h:s*mm*0.716,rot:(Math.round(Math.atan2(a[1],a[0])*180/Math.PI)+(pg.rotate?360-pg.rotate:0))%360};
          }).filter(function(t){return /\S/.test(t.text)&&t.h>0;}));
          d.objs.unshift({id:'e1',t:'image',x:0,y:0,w:d.w,h:d.h,src:Q[0],fit:'fit'});
          return bimTfKeep(d);
        });
      }).then(function(v){doc.loadingTask.destroy();return v;},function(e){doc.loadingTask.destroy();throw e;});
    });
  });
}

/* ---- kept, and on the sheet ---- */
/* the size of page a title block of a whole one is for: {key, o} or null */
function bimTfSheet(w,h){
  var o=w<h?'p':'l',out=null;
  bimPgFamilies().forEach(function(F){F[3].forEach(function(n){var k=F[0]+'-'+n,d=bimPgDims(k,o);if(!out&&d&&Math.abs(d.w-w)<=w*0.015&&Math.abs(d.h-h)<=h*0.015)out={key:k,o:o};});});
  return out;
}
function bimTfKeep(d){
  var T,B,B1=A3D_CLB.open?bimBoardById(A3D_CLB.cid):null,pg=B1&&B1.drawing?bimPgBoardPage(B1):null,id,to,q;
  /* words that are wider in the page's type than in the file's: a little smaller, so that none is lost */
  d.objs.forEach(function(o){var i;if(o.t==='text'&&!o.bind)for(i=0;i<12&&bimTsLines(o).over;i++){o.lh=1.2;o.fs=Math.max(3,Math.round(o.fs*9.5)/10);}});
  bimTbeEnd();pushUndo();T=bimTbData();
  B=bimTbBring({objs:d.objs},d.f,T.f);
  id=bimTbNewId(T.d,'tb','id');q=bimTbDesignValid({id:id,nm:d.nm,w:d.w,h:d.h,at:d.at,objs:B.objs,ed:true});
  if(!q)throw new Error('its size cannot be a title block\'s');
  T.f=T.f.concat(B.add);T.d.push(q);
  A3D_TBL.open=true;
  if(!pg){bimTbDrawn();a3dToast(bimTfSay(d,d.nm)+'. It is under Title blocks: drag it onto a sheet');return id;}
  bimTbGive(id);
  a3dToast(bimTfSay(d,d.nm));
  to=d.at==='p'?bimTfSheet(d.w,d.h):null;
  if(to&&(to.key!==pg.key||to.o!==pg.o))bimAskYes('Make this sheet '+bimPgLabel(to.key,to.o)+'?','The title block is that size. It is '+(d.w>pg.w?'smaller':'larger')+' on this sheet than it was drawn, to fit '+pg.label+'.','Change the sheet',function(){
    var b=bimBoardById(A3D_CLB.cid);
    if(!b||b!==B1)return;
    pushUndo();b.page=to;bimTbGive(id);
  });
  return id;
}
/* onto the open sheet, in the undo step already taken */
function bimTbGive(id){
  var B=bimBoardById(A3D_CLB.cid),ly=(bimLayerById(A3D.activeLayer)||bimLayerZero()).id;
  B.objs=B.objs||[];bimTbFollow(bimTbOnto(B.objs,bimPgBoardPage(B),bimTbById(id),'iso',ly),B);
  A3D_LDR.fit=true;bimBdeSelect([]);bimTbDrawn();
}
window.__a3dTbFile=function(file){return bimTfOpen(file);};
export { bimTfPdfLib, bimTfPick };
