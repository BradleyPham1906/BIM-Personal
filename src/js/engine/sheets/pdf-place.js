import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimAskText, bimAskYes } from '../ui/ask.js';
import { bimLayerById, bimLayerZero } from '../layers/layer-rules.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimPropGroup, bimPropRow, bimPropText } from '../properties/palette.js';
import { A3D_CLB, bimClbOpen } from '../site-analysis/climate-board.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimShellSetTab } from '../ui/tool-palette.js';
import { savePaper } from '../core/objects-save.js';
import { bimRenderLayoutTabs } from './layout-tabs.js';
import { bimLyLabel, bimLyNumberValid } from './layouts.js';
import { bimLoPage } from './layout-open.js';
import { bimPresData, bimPresOpenBoard, bimPresSeq } from './boards.js';
import { bimBrdKeep, bimBrdRec } from './board-figures.js';
import { bimBrdRedraw } from './board-edit.js';
import { bimPgBoardPage, bimPgCustom } from './page-sizes.js';
import { A3D_BDE, bimBdeAdd, bimBdeSet } from './board-design-edit.js';
import {
  A3D_PDF, bimPdfAll, bimPdfDoc, bimPdfIs, bimPdfKeep, bimPdfMax, bimPdfPages, bimPdfRead
} from './pdf-store.js';
import { bimPdfKey } from './pdf-page.js';
import { bimPdfOcr, bimPdfOcrEnd, bimPdfWords } from './pdf-words.js';
import { bimPresPanelRefresh, refreshBrowser } from './presentation-panel.js';

/* pdf-place.js -- __acad3dV424: a PDF's pages as sheets of the set, or one of them on this sheet; a newer version in place of an older one, with what
   changed in colour; the words of a scan read (docs/work-orders/v424/SPEC.md). */
function bimPdfWhy(e){return e&&e.name==='PasswordException'?'It is locked with a password: save a copy without one, and add that':e&&e.message||String(e);}
/* asked for from this device. how: 'sheets', 'here', or {newer: the object's id} */
function bimPdfPick(how){
  var i=A3D_PDF.inp;
  if(A3D_PDF.busy){a3dToast(A3D_PDF.busy);return false;}
  if(!i){
    i=A3D_PDF.inp=document.createElement('input');i.type='file';i.accept='.pdf,application/pdf';i.style.display='none';i.setAttribute('data-pdffile','1');
    i.addEventListener('change',function(){var f=i.files&&i.files[0];i.value='';if(f)bimPdfOpen(f,A3D_PDF.how);});
    document.body.appendChild(i);
  }
  A3D_PDF.how=how;i.click();
  return true;
}
function bimPdfOpen(file,how){
  var fn=file.name.replace(/\s+/g,' ').slice(0,120),u;
  if(file.size>bimPdfMax()){a3dToast(file.name+' is over 60 MB, the most one can be');return Promise.resolve(false);}
  A3D_PDF.busy='Reading '+fn+'\u2026';a3dToast(A3D_PDF.busy);
  return file.arrayBuffer().then(function(b){
    u=new Uint8Array(b);
    if(!bimPdfIs(u))throw new Error('it is not a PDF');
    return bimPdfRead(u);
  }).then(function(doc){
    var h=bimPdfKeep(u,fn,doc.numPages);
    if(!A3D_PDF.doc[h])A3D_PDF.doc[h]=Promise.resolve(doc);
    A3D_PDF.busy='';
    if(how&&how.newer)return bimPdfNewer(how.newer,h,fn,doc.numPages);
    if(doc.numPages===1)return bimPdfPlace(h,[1],how);
    return new Promise(function(res){
      bimAskText(how==='here'?'Which page of '+fn+'? It has '+doc.numPages:'Which pages of '+fn+'? It has '+doc.numPages,how==='here'?'1':'1-'+doc.numPages,how==='here'?'Place it':'Add them as sheets',function(s){
        var L=bimPdfPages(s,doc.numPages);
        if(!L){a3dToast('Type pages from 1 to '+doc.numPages+', such as 1-3, 7');res(false);return;}
        bimPdfPlace(h,how==='here'?L.slice(0,1):L,how).then(res,res);
      });
    });
  })['catch'](function(e){A3D_PDF.busy='';console.warn('[BIM] A PDF could not be opened',e);a3dToast(fn+' could not be opened: '+bimPdfWhy(e));return false;});
}
function bimPdfLayer(){return (bimLayerById(A3D.activeLayer)||bimLayerZero()).id;}
/* -> a promise of the sheets' ids, or of the object's id */
function bimPdfPlace(h,L,how){
  var fn=A3D_PDF.rec[h].name;
  return bimPdfDoc(h).then(function(doc){
    return Promise.all([doc.getPageLabels()['catch'](function(){return null;})].concat(L.map(function(p){return doc.getPage(p).then(function(pg){var V=pg.getViewport({scale:1});return {p:p,w:V.width*25.4/72,h:V.height*25.4/72};});})));
  }).then(function(R){
    var names=R.shift(),P,n=0,order,at,ids=[],ly=bimPdfLayer(),B,pg,k;
    if(how==='here'){   /* as large as it is, or as the sheet lets it be */
      B=bimBrdRec();pg=B&&bimPgBoardPage(B)||{w:400,h:280};k=Math.min(1,pg.w*0.9/R[0].w,pg.h*0.9/R[0].h);
      return bimBdeAdd('pdf',{src:h,p:R[0].p,fn:fn,w:R[0].w*k,h:R[0].h*k,x:(pg.w-R[0].w*k)/2,y:(pg.h-R[0].h*k)/2});
    }
    P=bimPresData();order=bimPresSeq().map(function(e){return e.id;});at=A3D_CLB.open&&A3D_CLB.board?order.indexOf(A3D_CLB.board)+1:0;if(!at)at=order.length;
    P.boards.forEach(function(b){var m=/^board-c(\d+)$/.exec(b.id);if(m&&+m[1]>n)n=+m[1];});
    pushUndo();
    R.forEach(function(q){
      var id='board-c'+(++n),nm=names&&names[q.p-1]&&!/^\d+$/.test(names[q.p-1])?names[q.p-1]:'',m=/^([A-Z]{1,3}[-. ]?\d[\w.-]{0,8})\s*(.*)$/i.exec(nm),
        page=bimLoPage(q)||bimPgCustom(q.w,q.h),r;
      r=bimBrdKeep({id:id,kind:'custom'},{name:(m&&m[2]?m[2]:!m&&nm?nm:fn.replace(/\.pdf$/i,'')+(A3D_PDF.rec[h].n>1?', page '+q.p:'')),num:m?bimLyNumberValid(m[1]):'',figs:[],page:page,drawing:true,
        objs:[{id:'e1',t:'pdf',layer:ly,x:0,y:0,w:q.w,h:q.h,src:h,p:q.p,fn:fn}]});
      P.boards.push(r);ids.push(id);
    });
    order.splice.apply(order,[at,0].concat(ids));P.order=order;
    savePaper();refreshBrowser();bimPresPanelRefresh();bimRenderLayoutTabs();
    bimShellSetTab('presentation');
    if(bimPresOpenBoard(ids[0])){A3D_CLB.edit=true;bimClbOpen();}
    a3dToast(ids.length===1?'The page is a sheet of the set':ids.length+' pages are sheets of the set, one after the other');
    return ids;
  });
}
/* ---- a newer version ---- */
function bimPdfSelf(){var B=bimBrdRec(),id=A3D_BDE.sel.length===1&&A3D_BDE.sel[0],L=(B&&B.objs||[]).filter(function(n){return n.id===id&&n.t==='pdf';});return L[0]||null;}
function bimPdfNewer(id,h,fn,pages){
  var B=bimBrdRec(),n=(B&&B.objs||[]).filter(function(q){return q.id===id&&q.t==='pdf';})[0],old,L;
  if(!n)return false;
  old=n.src;
  if(old===h){a3dToast('That is the same file as the one on the sheet');return false;}
  L=bimPdfAll().filter(function(q){return q.n.src===old&&q.n.p<=pages;}).map(function(q){return q.n;});
  function go(M){
    pushUndo();
    M.forEach(function(q){q.was={src:q.src,p:q.p,fn:q.fn||''};q.src=h;q.fn=fn;q.p=Math.min(q.p,pages);q.cv=true;delete q.dx;delete q.dy;});
    savePaper();bimBrdRedraw();bimPresPanelRefresh();refreshProps();
    a3dToast('The newer version is in place'+(M.length>1?' on '+M.length+' sheets':'')+': red is gone, blue is new');
    return true;
  }
  if(L.length<2||L.indexOf(n)<0)return go([n]);
  return new Promise(function(res){
    bimAskYes('Use it on every sheet?',L.length+' sheets show pages of '+(n.fn||'the old file')+'. Page 1 goes where page 1 was, and so on. What you drew on them stays.','On all '+L.length,function(){res(go(L));},function(){res(go([n]));});
  });
}
/* ---- in Properties ---- */
/* a page that is the ground of its sheet: its id, or null */
function bimPdfWhole(id){
  var B=bimBrdRec(),pg=B&&bimPgBoardPage(B),n=pg&&(B.objs||[]).filter(function(q){return q.id===id&&q.t==='pdf';})[0];
  return n&&A3D_BDE.sel.indexOf(id)<0&&n.w*n.h>=0.8*pg.w*pg.h?id:null;
}
function bimPdfBtn(a,label,title){return '<button type="button" class="a3d-pedit" data-pdfa="'+a+'"'+(title?' title="'+bimEsc(title)+'"':'')+'>'+bimEsc(label)+'</button>';}
function bimPdfPropsHtml(n){
  var R=A3D_PDF.rec[n.src],k=n.src+'|'+n.p,g,o,c,q=A3D_PDF.say;
  g=bimPropText('File',n.fn||'PDF',true)+bimPropRow('Page','<input type="number" data-bdf="p" min="1" max="'+(R?R.n:9999)+'" step="1" value="'+n.p+'">'+(R?' of '+R.n:''));
  o=bimPdfAll().filter(function(x){return x.n.src!==n.src||x.n.p!==n.p;}).slice(0,200);
  g+='<div class="a3d-bdeacts">'+bimPdfBtn('newer','Newer version\u2026','The file they sent since: it takes this one\'s place, and what you drew stays')+'</div>';
  if(o.length||n.was)g+=bimPropRow('Compare with','<select data-pdff="was"><option value="">Nothing</option>'+(n.was?'<option value="keep" selected>'+bimEsc((n.was.fn||'The one before')+', page '+n.was.p)+'</option>':'')+
    o.map(function(x){return '<option value="'+x.n.src+'/'+x.n.p+'">'+bimEsc((x.B.num||x.B.name?bimLyLabel(x.B.num||'',x.B.name||'')+': ':'')+(x.n.fn||'PDF')+', page '+x.n.p)+'</option>';}).join('')+'</select>');
  if(n.was){
    g+='<label class="a3d-vlc"><input type="checkbox" data-pdff="cv"'+(n.cv?' checked':'')+'> <span class="nm">Show what changed</span></label>';
    if(n.cv){
      c=A3D_PDF.pic[bimPdfKey(n,2)]||A3D_PDF.pic[bimPdfKey(n,1)]||A3D_PDF.pic[bimPdfKey(n,4)];c=c&&c.c;
      g+='<div class="a3d-pnote"><span class="a3d-pdfold">Red</span> is only on the old one, <span class="a3d-pdfnew">blue</span> only on the new one.'+(c&&!c.gone&&!c.added?' Nothing changed.':'')+'</div>'+
        bimPropRow('Old one across','<input type="number" data-pdff="dx" step="0.5" value="'+(n.dx||0)+'">')+bimPropRow('Old one down','<input type="number" data-pdff="dy" step="0.5" value="'+(n.dy||0)+'">');
    }
  }
  if(q&&q.k===k)g+='<div class="a3d-pnote" role="status">'+bimEsc(q.s)+'</div>'+(q.scan?'<div class="a3d-bdeacts">'+bimPdfBtn('read','Read its words','Finds the English words in the picture, here in your browser, so that they can be searched')+'</div>':'');
  else bimPdfWords(n.src,n.p).then(function(w){A3D_PDF.say={k:k,s:w.ocr?w.L.length+' words read from this scan: they can be searched':w.scan?'A picture with no words in it: it cannot be searched yet':'Its words can be searched',scan:w.scan&&!w.ocr};refreshProps();},function(){});
  return bimPropGroup('PDF page',g);
}
function bimPdfReadNow(n){
  var k=n.src+'|'+n.p;
  if(A3D_PDF.busy){a3dToast(A3D_PDF.busy);return;}
  A3D_PDF.busy='Reading the words of page '+n.p+'\u2026';A3D_PDF.say={k:k,s:A3D_PDF.busy};refreshProps();
  bimPdfOcr(n.src,n.p).then(function(c){a3dToast(c?c+' words read':'No words were found on this page');},function(e){console.warn('[BIM] The words of a page could not be read',e);a3dToast('The words could not be read: '+(e&&e.message||e));}).then(function(){
    A3D_PDF.busy='';A3D_PDF.say=null;bimPdfOcrEnd();refreshProps();savePaper();
  });
}
function bimPdfListen(body){
  body.addEventListener('click',function(ev){
    var b=ev.target&&ev.target.closest?ev.target.closest('[data-pdfa]'):null,n=b&&bimPdfSelf();
    if(!n)return;
    if(b.getAttribute('data-pdfa')==='newer')bimPdfPick({newer:n.id});else bimPdfReadNow(n);
  });
  body.addEventListener('change',function(ev){
    var t=ev.target,f=t&&t.getAttribute&&t.getAttribute('data-pdff'),n=f&&bimPdfSelf(),v,m;
    if(!n)return;
    if(f==='cv')bimBdeSet(null,{cv:t.checked?true:null});
    else if(f==='was'){
      m=/^(d[0-9a-f]{16})\/(\d+)$/.exec(t.value);
      if(!t.value)bimBdeSet(null,{was:null,cv:null,dx:null,dy:null});
      else if(m)bimBdeSet(null,{was:{src:m[1],p:+m[2],fn:A3D_PDF.rec[m[1]]?A3D_PDF.rec[m[1]].name:''},cv:true,dx:null,dy:null});
    }else{v=parseFloat(t.value);if(isFinite(v)){m={};m[f]=v||null;bimBdeSet(null,m);}}
  },true);
}
export { bimPdfListen, bimPdfOpen, bimPdfPick, bimPdfPropsHtml, bimPdfWhole };
