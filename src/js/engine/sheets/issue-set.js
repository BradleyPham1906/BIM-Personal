import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo, setUndoSuspend, undoSuspend } from '../drawing/plan-mode-sketch.js';
import { bimTriggerDownload } from '../annotation/annotation-pick.js';
import { bimFileStem } from '../io/project-file.js';
import { bimFileAsk } from '../io/file-save.js';
import { bimAskText, bimAskYes } from '../ui/ask.js';
import { bimLayerEff } from '../layers/layer-rules.js';
import { bimLayerNew } from '../layers/select-change.js';
import { refreshLayers } from '../layers/analysis-data-rows.js';
import { bimEsc } from '../layers/layer-manager.js';
import { refreshProps } from '../site-analysis/panel.js';
import { savePaper } from '../core/objects-save.js';
import { bimProjectLabel } from '../ui/project-tabs.js';
import { frMe } from '../field/fr-panel.js';
import { bimLyLabel } from './layouts.js';
import { bimLoGo } from './layout-open.js';
import { bimPresData, bimPresSeq } from './boards.js';
import { bimBoardLabel } from './board-figures.js';
import { bimBrdRedraw } from './board-edit.js';
import { bimBobMax, bimBobValid } from './board-objects.js';
import { bimPgBoardPage } from './page-sizes.js';
import { bimBdsToday } from './board-design.js';
import { bimRvNew } from './revisions.js';
import { bimRvData } from './revisions-run.js';
import { bimIsMatch, bimIsSpots } from './issue-match.js';
import { bimMkLine } from './page-markup.js';
import { bimMtFresh } from './markup-tools.js';
import { bimMkLayer, bimMkNow } from './page-markup-run.js';
import { bimPdfDoc, bimPdfIs, bimPdfKeep, bimPdfMax, bimPdfRead } from './pdf-store.js';
import { bimPdfPaint } from './pdf-page.js';
import { bimPdfNamed, bimPdfNums, bimPdfSheets, bimPdfWhy } from './pdf-place.js';
import { bimPsBytes } from './pdf-set.js';
import { bimPresPanelRefresh, refreshBrowser } from './presentation-panel.js';
import { bimWfIssueAdd, bimWfIssueNext } from '../workflow/wf-store.js';
import { bimWf } from '../workflow/wf-panel.js';

/* issue-set.js -- __acad3dV432 (docs/work-orders/v432/SPEC.md): the set issued, as a PDF that is kept; what changed since, sheet by sheet, and clouds round it;
   a newer set of somebody's PDF sheets, each page to the sheet of its number. */
var A3D_IU={open:false,busy:'',R:null,inp:null,dots:3};   /* dots: to the mm, when two pages are compared */
function bimIuAll(){return A3D.pres&&A3D.pres.is||[];}
function bimIuTitle(e){return bimLyLabel(e.t==='board'?e.b.num||'':String(e.s.number==null?'':e.s.number),e.t==='board'?bimBoardLabel(e.b):String(e.s.name||''));}
function bimIuBusy(s){A3D_IU.busy=s;if(s)a3dToast(s);bimPresPanelRefresh();}
function bimIuFail(what,e){console.warn('[BIM] '+what,e);bimIuBusy('');a3dToast(what+': '+(window.location.protocol==='file:'?'open the app from the web, not from a file':bimPdfWhy(e)));return null;}
/* ---- issued ---- */
function bimIuAsk(){
  if(A3D_IU.busy){a3dToast(A3D_IU.busy);return false;}
  if(!bimPresSeq().length){a3dToast('There are no pages to issue yet');return false;}
  return bimAskText('What is this issue called?','Issue '+bimWfIssueNext(bimWf()),'Issue the set',function(s){bimIuMake(s);});
}
function bimIuMake(nm){
  var Q=bimPresSeq(),w=bimWf(),no=bimWfIssueNext(w);
  nm=bimMkLine(nm,80)||'Issue '+no;
  bimIuBusy('Making '+nm+'\u2026');
  return bimPsBytes(Q,bimProjectLabel()+' - '+nm).then(function(r){
    var fn=bimFileStem()+'-'+nm.replace(/[^\w.-]+/g,'_')+'.pdf',P,m=0,sz;
    pushUndo();P=bimPresData();if(!P.is)P.is=[];
    P.is.forEach(function(q){m=Math.max(m,+q.id.slice(1));});
    P.is.push({id:'i'+(m+1),no:no,nm:nm,d:bimBdsToday(),src:bimPdfKeep(r.u,fn,Q.length),pg:Q.map(function(e){
      return {id:e.id,num:e.t==='board'?e.b.num||'':String(e.s.number==null?'':e.s.number),nm:e.t==='board'?bimBoardLabel(e.b):String(e.s.name||''),e:r.edge[e.id]||0};})});
    bimWfIssueAdd(w,{title:nm,to:'',point:'',files:[fn],left:0},Date.now());
    A3D_IU.R=null;savePaper();bimTriggerDownload(r.u,fn,'application/pdf');sz=r.u.length/1048576;
    bimIuBusy('');a3dToast(fn+', '+Q.length+' page'+(Q.length===1?'':'s')+', is kept with the project'+(sz>5?' ('+Math.round(sz)+' MB)':'')+': later, see what changed since');
    return r;
  })['catch'](function(e){return bimIuFail('The set could not be issued',e);});
}
function bimIuForget(id){
  var q=bimIuAll().filter(function(x){return x.id===id;})[0];
  if(q)bimAskYes('Forget '+q.nm+'?','Its PDF leaves the project, and what changed since can no longer be seen. The file you saved stays yours.','Forget it',function(){
    var P=bimPresData();
    pushUndo();P.is=P.is.filter(function(x){return x.id!==id;});if(!P.is.length)delete P.is;
    if(A3D_IU.R&&A3D_IU.R.of===id)A3D_IU.R=null;
    savePaper();bimPresPanelRefresh();
  });
}
/* ---- two pages compared ---- */
/* A, B: {doc, p, e: the paper round the sheet, mm}; w: how wide the sheet is, mm; skip: boxes that are not compared -> a promise of [[x, y, w, h]], mm, or null when the page has another shape */
function bimIuDiff(A,B,w,skip){
  function one(q){return bimPdfPaint(q.doc,q.p,A3D_IU.dots*25.4/96,true);}
  return Promise.all([A.doc.getPage(A.p),B.doc.getPage(B.p)]).then(function(G){
    var a=G[0].getViewport({scale:1}),b=G[1].getViewport({scale:1}),ea=2*(A.e||0)*72/25.4,eb=2*(B.e||0)*72/25.4;
    if(Math.abs((a.width-ea)/(a.height-ea)/((b.width-eb)/(b.height-eb))-1)>0.01)return null;
    return one(A).then(function(ca){return one(B).then(function(cb){
      var real=b.width*25.4/72,k=cb.width/real,W=Math.round(cb.width-2*(B.e||0)*k),H=Math.round(cb.height-2*(B.e||0)*k),z=w/(W/k);   /* z: the sheet's mm to the page's own */
      function data(c,q,v){
        var n=document.createElement('canvas'),x,s=c.width/(v.width*25.4/72),o=(q.e||0)*s;
        n.width=W;n.height=H;x=n.getContext('2d',{willReadFrequently:true});x.fillStyle='#ffffff';x.fillRect(0,0,W,H);
        x.drawImage(c,o,o,c.width-2*o,c.height-2*o,0,0,W,H);
        return x.getImageData(0,0,W,H).data;
      }
      return bimIsSpots(data(ca,A,a),data(cb,B,b),W,H,{near:2,cell:Math.max(4,Math.round(3*k)),most:30,skip:(skip||[]).map(function(q){return q.map(function(v){return v*k/z;});})}).map(function(q){return q.map(function(v){return v*z/k;});});
    });});
  });
}
/* ---- the set now, against an issue ---- */
function bimIuSince(id){
  var I=bimIuAll().filter(function(q){return q.id===id;})[0],Q=bimPresSeq(),L=[],now,was;
  if(!I)return Promise.resolve(null);
  if(A3D_IU.busy){a3dToast(A3D_IU.busy);return Promise.resolve(null);}
  bimIuBusy('Comparing with '+I.nm+'\u2026');
  return bimPdfDoc(I.src).then(function(d){was=d;return Q.length?bimPsBytes(Q,'now'):null;}).then(function(r){
    if(!r)return null;
    return bimPdfRead(r.u).then(function(d){now=d;return Q.reduce(function(w,e,i){
      var j=-1,num=e.t==='board'?e.b.num:String(e.s.number),pg=e.t==='board'?bimPgBoardPage(e.b):null;
      I.pg.forEach(function(q,k){if(q.id===e.id)j=k;});
      if(j<0)I.pg.forEach(function(q,k){if(j<0&&num&&q.num===num&&!Q.some(function(x){return x.id===q.id;}))j=k;});
      return w.then(function(){
        if(i%4===3)a3dToast('Comparing: page '+(i+1)+' of '+Q.length);
        if(j<0){L.push({id:e.id,ttl:bimIuTitle(e),st:'new'});return null;}
        I.pg[j].seen=true;
        return bimIuDiff({doc:was,p:j+1,e:I.pg[j].e},{doc:now,p:i+1,e:r.edge[e.id]||0},pg?pg.w:e.t==='sheet'?e.s.w:420,
          e.t==='board'&&e.b.drawing?(e.b.objs||[]).filter(function(n){return /^(tblock|revs|mklg)$/.test(n.t);}).map(function(n){return [n.x-1,n.y-1,n.w+2,n.h+2];}):[]).then(function(B){
          L.push({id:e.id,ttl:bimIuTitle(e),st:!B?'size':B.length?'chg':'same',B:B||[]});
        });
      });
    },Promise.resolve());});
  }).then(function(){
    I.pg.forEach(function(q){if(!q.seen)L.push({ttl:bimLyLabel(q.num,q.nm),st:'gone'});delete q.seen;});
    if(now&&now.loadingTask)now.loadingTask.destroy();
    A3D_IU.R={of:id,nm:I.nm,L:L};bimIuDone(L);
    return L;
  })['catch'](function(e){I.pg.forEach(function(q){delete q.seen;});return bimIuFail('The sheets could not be compared',e);});
}
function bimIuDone(L){
  var n=L.filter(function(q){return q.st!=='same';}).length;
  A3D_IU.open=true;bimIuBusy('');a3dToast(n?n+(n===1?' sheet is':' sheets are')+' not as '+(n===1?'it was':'they were'):'Nothing changed');
}
/* ---- clouds round what changed, and a revision for them ---- */
function bimIuCloudAsk(){
  var R=A3D_IU.R;
  if(!R)return false;
  return bimAskText('What is this revision called?','Changed since '+R.nm,'Draw the clouds',function(s){bimIuCloud(s);});
}
function bimIuCloud(s){
  var R=A3D_IU.R,was=undoSuspend,ly,e,n=0,on=0,full=0,who={by:bimMkLine(frMe(),80),at:bimMkNow()},rv,V,by={},T;
  if(!R||R.done)return 0;
  bimPresSeq().forEach(function(q){if(q.t==='board'&&q.b.drawing)by[q.id]=q.b;});
  T=R.L.filter(function(q){return q.st==='chg'&&by[q.id];});
  if(!T.length){a3dToast('Clouds go on sheets that are drawn on: none of those changed');return 0;}
  ly=bimMkLayer();e=ly?bimLayerEff(ly):null;
  if(e&&(!e.on||e.frozen||e.locked)){a3dToast('The layer '+ly.name+' is off or locked: change that in Layers first');return 0;}
  pushUndo();setUndoSuspend(true);
  try{
    if(!ly)ly=bimLayerNew({name:'Markup',color:'#d0021b'});
    V=bimRvData();rv=bimRvNew(V);V.l.push({id:rv,d:bimBdsToday(),s:bimMkLine(s,200)||'Changed since '+R.nm,by:bimMkLine((A3D.titleBlock||{}).drawnBy||'',40)});
    T.forEach(function(q){
      var b=by[q.id],objs=b.objs||[],pg=bimPgBoardPage(b),N;
      if(objs.length+q.B.length>bimBobMax()){full++;return;}
      N=bimMtFresh(q.B.map(function(c){
        var x=Math.max(1,c[0]-3),y=Math.max(1,c[1]-3);
        return {t:'mk',k:'cloud',x:x,y:y,w:Math.max(8,Math.min(pg.w-1,c[0]+c[2]+3)-x),h:Math.max(8,Math.min(pg.h-1,c[1]+c[3]+3)-y),layer:ly.id};
      }),objs,0,0,false,who);
      N.forEach(function(c){c.rv=rv;c.layer=ly.id;});
      b.objs=bimBobValid(objs.concat(N),b.figs||[])||b.objs;n+=N.length;on++;
    });
  }finally{setUndoSuspend(was);}
  R.done=true;savePaper();bimBrdRedraw();refreshLayers();refreshProps();bimPresPanelRefresh();
  a3dToast(n+' cloud'+(n===1?'':'s')+' on '+on+' sheet'+(on===1?'':'s')+', and a revision for them'+(full?'. '+full+' had no room':'')+'. Ctrl+Z takes them off');
  return n;
}
/* ---- a newer set of PDF sheets ---- */
function bimIuPick(){
  var i=A3D_IU.inp;
  if(A3D_IU.busy){a3dToast(A3D_IU.busy);return false;}
  if(!i){
    i=A3D_IU.inp=document.createElement('input');i.type='file';i.accept='.pdf,application/pdf';i.style.display='none';i.setAttribute('data-iufile','1');
    i.addEventListener('change',function(){var f=i.files&&i.files[0];i.value='';if(f)bimIuNewer(f);});
    document.body.appendChild(i);
  }
  i.click();
  return true;
}
/* the sheets that are a page of a PDF: {id, b, n: the page on it} */
function bimIuPdfs(){
  var out=[];
  bimPresSeq().forEach(function(e){
    var pg=e.t==='board'&&e.b.drawing?bimPgBoardPage(e.b):null,L=pg?(e.b.objs||[]).filter(function(n){return n.t==='pdf'&&n.w*n.h>=0.5*pg.w*pg.h;}):[];
    if(L.length)out.push({id:e.id,b:e.b,n:L[0]});
  });
  return out;
}
function bimIuUpTo(n){var L=[],i;for(i=1;i<=n;i++)L.push(i);return L;}
function bimIuSay(n,a,b){return n+' '+(n===1?a:b);}
function bimIuNames(L){return L.slice(0,8).join(', ')+(L.length>8?' and '+(L.length-8)+' more':'');}
function bimIuNewer(file){
  var S=bimIuPdfs(),fn=file.name.replace(/\s+/g,' ').slice(0,120),u,doc,h,G;
  if(!S.length){a3dToast('No sheet is a page of a PDF yet: + Layout, Pages of a PDF adds them');return Promise.resolve(null);}
  if(file.size>bimPdfMax()){a3dToast(file.name+' is over 60 MB, the most one can be');return Promise.resolve(null);}
  bimIuBusy('Reading '+fn+'\u2026');
  return file.arrayBuffer().then(function(b){u=new Uint8Array(b);if(!bimPdfIs(u))throw new Error('it is not a PDF');return bimPdfRead(u);}).then(function(d){
    doc=d;h=bimPdfKeep(u,fn,d.numPages);
    if(S.every(function(s){return s.n.src===h;}))throw new Error('it is the same file as the one on the sheets');
    return bimPdfNums(h,d,bimIuUpTo(d.numPages));
  }).then(function(g){
    var F={};
    G=g;S.forEach(function(s){(F[s.n.src]=F[s.n.src]||[]).push(s);});
    return Object.keys(F).reduce(function(w,k){return w.then(function(){return bimPdfDoc(k);}).then(function(d){return bimPdfNums(k,d,F[k].map(function(s){return s.n.p;}));}).then(function(N){
      F[k].forEach(function(s,i){s.nums=N[i].nums[0]||N[i].nums[1]?N[i].nums:[s.b.num||'',''];});   /* what its page says it is; its number here may be one we gave it */
    });},Promise.resolve());
  }).then(function(){
    var M=bimIsMatch(S.map(function(s){return {id:s.id,nums:s.nums,p:s.n.p};}),G),on=Object.keys(M.on).length,T=[],by={};
    S.forEach(function(s){by[s.id]=s;});
    function name(p){var g=G[p-1];return g.nums[0]||g.nums[1]||'page '+p;}
    bimIuBusy('');
    if(!on)throw new Error('none of its pages is one of the sheets here');
    T.push(bimIuSay(on,'page goes to its sheet','pages go to their sheets')+(M.how==='num'?', by number':'. No numbers could be read, so page 1 goes where page 1 was')+'.');
    if(M['new'].length)T.push(bimIuSay(M['new'].length,'is a new sheet: ','are new sheets: ')+bimIuNames(M['new'].map(name))+'.');
    if(M.gone.length)T.push(bimIuSay(M.gone.length,'sheet is not in it, and stays as it is: ','sheets are not in it, and stay as they are: ')+bimIuNames(M.gone.map(function(id){return bimLyLabel(by[id].b.num||'',bimBoardLabel(by[id].b));}))+'.');
    T.push('What you drew on the sheets stays.');
    return new Promise(function(res){
      bimFileAsk(fn,T.join(' '),[{k:'yes',label:'Put them in place',pri:true},{k:'cancel',label:'Cancel'}],function(k){if(k==='yes')bimIuPut(M,by,h,fn,doc).then(res);else res(null);});
    });
  })['catch'](function(e){return bimIuFail(fn+' could not be used',e);});
}
function bimIuPut(M,by,h,fn,doc){
  var K=Object.keys(M.on).map(Number),L=[],old={};
  function put(){K.forEach(function(p){var n=by[M.on[p]].n;old[p]={src:n.src,p:n.p};n.was={src:n.src,p:n.p,fn:n.fn||''};n.src=h;n.p=p;n.fn=fn;delete n.cv;delete n.dx;delete n.dy;});}
  bimIuBusy('Putting '+fn+' in place\u2026');
  return (M['new'].length?bimPdfNamed(h,doc,M['new']):Promise.resolve(null)).then(function(Z){
    var ids;
    if(!Z){pushUndo();put();savePaper();refreshBrowser();return;}
    ids=bimPdfSheets([{h:h,fn:fn,Z:Z,M:{}}],put);
    ids.forEach(function(id){var e=bimPresSeq().filter(function(q){return q.id===id;})[0];if(e)L.push({id:id,ttl:bimIuTitle(e),st:'new'});});
  }).then(function(){
    return K.reduce(function(w,p,i){
      var s=by[M.on[p]],e={t:'board',b:s.b};
      return w.then(function(){return bimPdfDoc(old[p].src);}).then(function(d){
        if(i%4===3)a3dToast('Comparing: page '+(i+1)+' of '+K.length);
        return bimIuDiff({doc:d,p:old[p].p},{doc:doc,p:p},s.n.w,[]);
      }).then(function(B){L.push({id:s.id,ttl:bimIuTitle(e),st:!B?'size':B.length?'chg':'same',B:(B||[]).map(function(q){return [q[0]+s.n.x,q[1]+s.n.y,q[2],q[3]];})});},
        function(x){console.warn('[BIM] A page could not be compared with the one before',x);L.push({id:s.id,ttl:bimIuTitle(e),st:'no'});});
    },Promise.resolve());
  }).then(function(){
    M.gone.forEach(function(id){L.push({id:id,ttl:bimLyLabel(by[id].b.num||'',bimBoardLabel(by[id].b)),st:'gone'});});
    L.sort(function(a,b){return a.ttl.localeCompare(b.ttl,'en',{numeric:true});});
    A3D_IU.R={of:'pdf',nm:'the last set',L:L};bimBrdRedraw();refreshProps();bimIuDone(L);
    return L;
  })['catch'](function(e){return bimIuFail(fn+' could not be put in place',e);});
}
/* ---- in the Presentation panel ---- */
function bimIuHtml(){
  var I=bimIuAll(),R=A3D_IU.R,h,SAY={same:'No change','new':'New',gone:R&&R.of==='pdf'?'Not in the new set':'No longer in the set',size:'The page has another size',no:'Could not be compared'};
  h='<details class="a3d-tbl a3d-iu"'+(A3D_IU.open?' open':'')+'><summary>Issues of the set</summary><div class="a3d-vdnote">Issue the set and its PDF is kept, to see later what changed.</div>'+
    '<div class="a3d-bdeacts"><button type="button" class="a3d-pedit" data-iu="make">Issue the set\u2026</button>'+
    (bimIuPdfs().length?'<button type="button" class="a3d-pedit" data-iu="newer" title="A newer PDF of drawings you were sent: each page goes to the sheet of its number, and what you drew stays">Newer PDF set\u2026</button>':'')+'</div>';
  if(A3D_IU.busy)h+='<div class="a3d-vdnote" role="status">'+bimEsc(A3D_IU.busy)+'</div>';
  I.slice().reverse().forEach(function(q){
    h+='<div class="a3d-iurow"><b>'+bimEsc(q.nm)+'</b><small>'+bimEsc(q.d)+', '+bimIuSay(q.pg.length,'page','pages')+'</small><span class="a3d-bdeacts"><button type="button" class="a3d-pedit" data-iu="since:'+q.id+'">What changed since</button>'+
      '<button type="button" class="a3d-pedit" data-iu="save:'+q.id+'">PDF</button><button type="button" class="a3d-pedit" data-iu="forget:'+q.id+'">Forget</button></span></div>';
  });
  if(R){
    h+='<div class="a3d-vdh">Against '+bimEsc(R.nm)+'</div>';
    R.L.forEach(function(q,i){
      var s=q.st==='chg'?bimIuSay(q.B.length,'change','changes'):SAY[q.st];
      h+=q.id?'<button type="button" class="a3d-pfgo" data-iu="go:'+i+'"><b>'+bimEsc(q.ttl)+'</b> '+s+'</button>':'<div class="a3d-vdnote">'+bimEsc(q.ttl)+': '+s+'</div>';
    });
    h+='<div class="a3d-bdeacts">'+(!R.done&&R.L.some(function(q){return q.st==='chg';})?'<button type="button" class="a3d-pedit" data-iu="cloud">Cloud the changes\u2026</button>':'')+'<button type="button" class="a3d-pedit" data-iu="clear">Close the list</button></div>'+
      '<div class="a3d-vdnote">'+(R.of==='pdf'?'Show what changed, in a page\'s Properties, colours the old and the new.':'Title blocks, revision tables and markups are not compared.')+'</div>';
  }
  return h+'</details>';
}
function bimIuWire(panel){
  panel.addEventListener('toggle',function(ev){if(ev.target.classList&&ev.target.classList.contains('a3d-iu'))A3D_IU.open=ev.target.open;},true);
  panel.addEventListener('click',function(ev){
    var b=ev.target.closest&&ev.target.closest('[data-iu]'),a=b?b.getAttribute('data-iu').split(':'):null,q;
    if(!a)return;
    if(a[0]==='make')bimIuAsk();
    else if(a[0]==='newer')bimIuPick();
    else if(a[0]==='since')bimIuSince(a[1]);
    else if(a[0]==='forget')bimIuForget(a[1]);
    else if(a[0]==='cloud')bimIuCloudAsk();
    else if(a[0]==='clear'){A3D_IU.R=null;bimPresPanelRefresh();}
    else if(a[0]==='go'){q=A3D_IU.R&&A3D_IU.R.L[+a[1]];if(q)bimLoGo(q.id);}
    else if(a[0]==='save'){q=bimIuAll().filter(function(x){return x.id===a[1];})[0];if(q)bimPdfDoc(q.src).then(function(d){return d.getData();}).then(function(u){bimTriggerDownload(u,bimFileStem()+'-'+q.nm.replace(/[^\w.-]+/g,'_')+'.pdf','application/pdf');})['catch'](function(e){bimIuFail('The PDF could not be saved',e);});}
  });
}
export { bimIuHtml, bimIuWire };
