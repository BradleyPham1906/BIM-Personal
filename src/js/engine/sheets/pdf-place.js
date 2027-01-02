import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimSyncStatusHint, pushUndo, setUndoSuspend, undoSuspend } from '../drawing/plan-mode-sketch.js';
import { bimAskText, bimAskYes } from '../ui/ask.js';
import { bimLayerById, bimLayerZero } from '../layers/layer-rules.js';
import { bimLayerNew } from '../layers/select-change.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimUnRead } from '../properties/units-text.js';
import { A3D_UNITS, bimPropGroup, bimPropRow, bimPropText } from '../properties/palette.js';
import { bimUnKeyed } from '../properties/units-project.js';
import { A3D_CLB, bimClbOpen } from '../site-analysis/climate-board.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimShellSetTab } from '../ui/tool-palette.js';
import { savePaper } from '../core/objects-save.js';
import { SHEET_SCALES } from './sheets.js';
import { bimRenderLayoutTabs } from './layout-tabs.js';
import { bimLyLabel, bimLyNumberValid } from './layouts.js';
import { bimLoPage } from './layout-open.js';
import { bimPresData, bimPresOpenBoard, bimPresSeq } from './boards.js';
import { bimBrdKeep, bimBrdRec } from './board-figures.js';
import { bimBrdRedraw } from './board-edit.js';
import { bimBobFind } from './board-objects.js';
import { bimPgBoardPage, bimPgCustom } from './page-sizes.js';
import { A3D_BDE, bimBdeAdd, bimBdeSelect, bimBdeSet, bimBdeWork } from './board-design-edit.js';
import { A3D_LDR } from './layout-view.js';
import { bimLdrTool } from './layout-draw-run.js';
import { bimIsGuess } from './issue-match.js';
import { A3D_MK, bimMkLayer, bimMkSync } from './page-markup-run.js';
import { bimPuGive } from './page-punch-run.js';
import {
  A3D_PDF, bimPdfAll, bimPdfDoc, bimPdfIs, bimPdfKeep, bimPdfMax, bimPdfPages, bimPdfRead
} from './pdf-store.js';
import { bimPdfKey } from './pdf-page.js';
import { bimPdfOcr, bimPdfOcrEnd, bimPdfWords } from './pdf-words.js';
import { bimMaOffer } from './markup-across.js';
import { bimBkOffer } from './markup-back-run.js';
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
    function put(L){   /* __acad3dV425: a page somebody marked up */
      if(how==='here')return bimPdfPlace(h,L.slice(0,1),how);
      return bimBkOffer(u,doc,fn).then(function(k){return k?{sheets:k}:bimMaOffer(u,doc,L);}).then(function(R){return R&&R.sheets?R.sheets:bimPdfPlace(R?bimPdfKeep(R.u,fn,doc.numPages):h,L,how,R&&R.M);});
    }
    if(doc.numPages===1)return put([1]);
    return new Promise(function(res){
      bimAskText(how==='here'?'Which page of '+fn+'? It has '+doc.numPages:'Which pages of '+fn+'? It has '+doc.numPages,how==='here'?'1':'1-'+doc.numPages,how==='here'?'Place it':'Add them as sheets',function(s){
        var L=bimPdfPages(s,doc.numPages);
        if(!L){a3dToast('Type pages from 1 to '+doc.numPages+', such as 1-3, 7');res(false);return;}
        put(L).then(res,function(e){console.warn('[BIM] Pages of a PDF could not be added',e);a3dToast(fn+' could not be added: '+bimPdfWhy(e));res(false);});
      });
    });
  })['catch'](function(e){A3D_PDF.busy='';console.warn('[BIM] A PDF could not be opened',e);a3dToast(fn+' could not be opened: '+bimPdfWhy(e));return false;});
}
function bimPdfLayer(){return (bimLayerById(A3D.activeLayer)||bimLayerZero()).id;}
/* the pages of an open PDF, L or all of them: the names the file gives them, then how large each is, in mm */
function bimPdfSizes(doc,L){
  var i;
  if(!L)for(L=[],i=1;i<=doc.numPages;i++)L.push(i);
  return Promise.all([doc.getPageLabels()['catch'](function(){return null;})].concat(L.map(function(p){return doc.getPage(p).then(function(pg){var V=pg.getViewport({scale:1});return {p:p,w:V.width*25.4/72,h:V.height*25.4/72};});})));
}
/* __acad3dV432: the numbers the pages L of a file give themselves: [{p, nums: [by its label, by the corner of its title block]}] */
function bimPdfNums(h,doc,L){
  return doc.getPageLabels()['catch'](function(){return null;}).then(function(T){
    return L.reduce(function(w,p){return w.then(function(out){
      return bimPdfWords(h,p).then(function(q){return bimIsGuess(q.L);},function(e){console.warn('[BIM] The number of a page could not be read',e);return '';}).then(function(g){
        var m=/^([A-Z]{1,3}[-. ]?\d[\w.-]{0,8})(?:\s|$)/i.exec(T&&T[p-1]||'');
        out.push({p:p,nums:[m?m[1]:'',g]});return out;
      });
    });},Promise.resolve([]));
  });
}
/* the sizes of new sheets' pages, as bimPdfSizes has them, a page with no number in its name named by the one on it */
function bimPdfNamed(h,doc,L){
  return bimPdfSizes(doc,L).then(function(R){return bimPdfNums(h,doc,L).then(function(G){
    R[0]=(R[0]||[]).slice();
    G.forEach(function(g){var s=R[0][g.p-1]||'';if(!g.nums[0]&&g.nums[1])R[0][g.p-1]=g.nums[1]+(s&&!/^\d+$/.test(s)?' '+s:'');});
    return R;
  });});
}
/* -> a promise of the sheets' ids, or of the object's id. M: the markups that go on them (markup-across.js) */
function bimPdfPlace(h,L,how,M){
  var fn=A3D_PDF.rec[h].name;
  return bimPdfDoc(h).then(function(doc){return how==='here'?bimPdfSizes(doc,L):bimPdfNamed(h,doc,L);}).then(function(R){
    var B,pg,k;
    if(how==='here'){   /* as large as it is, or as the sheet lets it be */
      R.shift();B=bimBrdRec();pg=B&&bimPgBoardPage(B)||{w:400,h:280};k=Math.min(1,pg.w*0.9/R[0].w,pg.h*0.9/R[0].h);
      return bimBdeAdd('pdf',{src:h,p:R[0].p,fn:fn,w:R[0].w*k,h:R[0].h*k,x:(pg.w-R[0].w*k)/2,y:(pg.h-R[0].h*k)/2});
    }
    k=bimPdfSheets([{h:h,fn:fn,Z:R,M:M||{}}]);
    a3dToast(k.length===1?'The page is a sheet of the set':k.length+' pages are sheets of the set, one after the other');
    return k;
  });
}
/* sheets made of pages, as one step to undo. G: [{h: the file's hash, or u, n: its bytes and pages; fn; Z: bimPdfSizes' answer; M: {page: {objs, rw}}}]; also: done within the step */
function bimPdfSheets(G,also){
  var P=bimPresData(),n=0,order=bimPresSeq().map(function(e){return e.id;}),at=A3D_CLB.open&&A3D_CLB.board?order.indexOf(A3D_CLB.board)+1:0,ids=[],ly=bimPdfLayer(),my='',was=undoSuspend;
  if(!at)at=order.length;
  P.boards.forEach(function(b){var m=/^board-c(\d+)$/.exec(b.id);if(m&&+m[1]>n)n=+m[1];});
  pushUndo();
  if(G.some(function(g){return Object.keys(g.M).some(function(k){return g.M[k].objs.length;});})){
    setUndoSuspend(true);
    try{my=(bimMkLayer()||bimLayerNew({name:'Markup',color:'#d0021b'})||{id:ly}).id;}finally{setUndoSuspend(was);}
  }
  if(also)also();
  G.forEach(function(g){
    var names=g.Z.shift(),fn=g.fn,h=g.h||bimPdfKeep(g.u,fn,g.n);
    g.Z.forEach(function(q){
      var id='board-c'+(++n),nm=names&&names[q.p-1]&&!/^\d+$/.test(names[q.p-1])?names[q.p-1]:'',m=/^([A-Z]{1,3}[-. ]?\d[\w.-]{0,8})\s*(.*)$/i.exec(nm),
        mk=g.M[q.p]||{objs:[]},page=bimLoPage(q)||bimPgCustom(q.w,q.h),r;
      r=bimBrdKeep({id:id,kind:'custom'},{name:(m&&m[2]?m[2]:!m&&nm?nm:fn.replace(/\.pdf$/i,'')+(A3D_PDF.rec[h].n>1?', page '+q.p:'')),num:m?bimLyNumberValid(m[1]):'',figs:[],page:page,drawing:true,
        objs:[{id:'e1',t:'pdf',layer:ly,x:0,y:0,w:q.w,h:q.h,src:h,p:q.p,fn:fn,rw:mk.rw||undefined}].concat(mk.objs.map(function(o,i){o=JSON.parse(JSON.stringify(o));o.id='e'+(i+2);o.layer=my;return o;}))});
      if(r.objs){bimMkSync(r.objs);bimPuGive(r.objs,null);}   /* __acad3dV427 */
      P.boards.push(r);ids.push(id);
    });
  });
  order.splice.apply(order,[at,0].concat(ids));P.order=order;
  savePaper();refreshBrowser();bimPresPanelRefresh();bimRenderLayoutTabs();
  bimShellSetTab('presentation');
  if(bimPresOpenBoard(ids[0])){A3D_CLB.edit=true;bimClbOpen();}
  return ids;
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
/* ---- __acad3dV425: its scale. rw: how far the page reaches across in life, in metres, so that it stays true when the page is made larger ---- */
function bimPdfDen(n){return n&&n.rw?Math.max(1,Math.round(n.rw*1e6/n.w)/1000):0;}
function bimPdfDenSaid(d){return '1:'+(d>=100?Math.round(d):Math.round(d*10)/10);}
function bimPdfScaleHtml(n){
  var d=bimPdfDen(n),hit=false;
  function opts(L){return L.map(function(s){var on=!hit&&d&&Math.abs(d/s[0]-1)<0.002;if(on)hit=true;return '<option value="'+s[0]+'"'+(on?' selected':'')+'>'+bimEsc(s[1])+'</option>';}).join('');}
  var m=opts(SHEET_SCALES.map(function(s){return [s.denom,s.label];})),f=opts([[24,'1/2" = 1\'-0"'],[48,'1/4" = 1\'-0"'],[96,'1/8" = 1\'-0"'],[192,'1/16" = 1\'-0"'],[120,'1" = 10\''],[240,'1" = 20\''],[360,'1" = 30\''],[480,'1" = 40\''],[600,'1" = 50\''],[1200,'1" = 100\'']]);
  return bimPropRow('Scale','<select data-pdff="den"><option value="">Not set</option>'+(d&&!hit?'<option value="own" selected>'+bimPdfDenSaid(d)+'</option>':'')+'<optgroup label="Metric">'+m+'</optgroup><optgroup label="Feet and inches">'+f+'</optgroup></select>')+
    '<div class="a3d-bdeacts">'+bimPdfBtn('cal','Scale from two points\u2026','Click two points you know the distance between, then type it')+'</div>'+
    '<div class="a3d-pnote">'+(d?'Lengths and areas drawn on this page read at its scale.':'Without a scale, lengths drawn on this page read the paper.')+'</div>';
}
function bimPdfCal(n){bimLdrTool('mklen');A3D_MK.cal=n.id;bimSyncStatusHint();a3dToast('Click two points on the page that you know the distance between');}
/* both points are there */
function bimPdfCalAsk(a,b){
  var id=A3D_MK.cal,mm=Math.sqrt(Math.pow(a[0]-b[0],2)+Math.pow(a[1]-b[1],2));
  A3D_LDR.pts=[];bimLdrTool('select');bimBdeSelect([id]);   /* its points first: a tool put down keeps what it has */
  if(mm<1){a3dToast('Those two points are too close together');return;}
  bimAskText('How far apart are they really?','','Set the scale',function(s){
    var m=bimUnRead(bimUnKeyed(s),A3D_UNITS.key),W=bimBdeWork(),f=W&&bimBobFind(W.objs,id);
    if(!f)return;
    if(!(m>0)){a3dToast('Type a distance, such as '+(/^ft/.test(A3D_UNITS.key)?"24' 6\"":'7.5 m'));return;}
    if(m*1000/mm<1){a3dToast('That is less than it measures on the paper: a page is 1:1 or smaller');return;}
    bimBdeSet([id],{rw:m/mm*f.n.w});
    a3dToast('This page is at '+bimPdfDenSaid(m*1000/mm));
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
  g+=bimPdfScaleHtml(n);   /* __acad3dV425 */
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
    if(b.getAttribute('data-pdfa')==='cal')bimPdfCal(n);
    else if(b.getAttribute('data-pdfa')==='newer')bimPdfPick({newer:n.id});else bimPdfReadNow(n);
  });
  body.addEventListener('change',function(ev){
    var t=ev.target,f=t&&t.getAttribute&&t.getAttribute('data-pdff'),n=f&&bimPdfSelf(),v,m;
    if(!n)return;
    if(f==='cv')bimBdeSet(null,{cv:t.checked?true:null});
    else if(f==='den'){if(t.value!=='own')bimBdeSet(null,{rw:t.value?+t.value*n.w/1000:null});}   /* __acad3dV425 */
    else if(f==='was'){
      m=/^(d[0-9a-f]{16})\/(\d+)$/.exec(t.value);
      if(!t.value)bimBdeSet(null,{was:null,cv:null,dx:null,dy:null});
      else if(m)bimBdeSet(null,{was:{src:m[1],p:+m[2],fn:A3D_PDF.rec[m[1]]?A3D_PDF.rec[m[1]].name:''},cv:true,dx:null,dy:null});
    }else{v=parseFloat(t.value);if(isFinite(v)){m={};m[f]=v||null;bimBdeSet(null,m);}}
  },true);
}
export {
  bimPdfCalAsk, bimPdfDen, bimPdfListen, bimPdfNamed, bimPdfNums, bimPdfOpen, bimPdfPick, bimPdfPropsHtml,
  bimPdfSheets, bimPdfSizes, bimPdfWhole, bimPdfWhy
};
