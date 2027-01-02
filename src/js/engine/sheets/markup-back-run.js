import { A3D_NO_STORAGE } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo, setUndoSuspend, undoSuspend } from '../drawing/plan-mode-sketch.js';
import { bimFileAsk } from '../io/file-save.js';
import { bimLayerEff } from '../layers/layer-rules.js';
import { bimLayerNew } from '../layers/select-change.js';
import { refreshLayers } from '../layers/analysis-data-rows.js';
import { bimEsc } from '../layers/layer-manager.js';
import { A3D_CLB, bimClbOpen } from '../site-analysis/climate-board.js';
import { refreshProps } from '../site-analysis/panel.js';
import { savePaper } from '../core/objects-save.js';
import { bimLyLabel } from './layouts.js';
import { bimLoGo } from './layout-open.js';
import { bimPresSeq } from './boards.js';
import { bimBoardLabel, bimBrdRec } from './board-figures.js';
import { bimBrdRedraw } from './board-edit.js';
import { bimBobMax, bimBobNewId, bimBobValid } from './board-objects.js';
import { bimPgBoardPage } from './page-sizes.js';
import { A3D_BDE, bimBdeSelect } from './board-design-edit.js';
import { bimIsNum } from './issue-match.js';
import { A3D_MK, bimMkLayer, bimMkSync } from './page-markup-run.js';
import { bimPuGive } from './page-punch-run.js';
import { bimMkGo, bimMkTitle } from './page-markup-panel.js';
import { A3D_PDF, bimPdfIs, bimPdfKeep, bimPdfMax, bimPdfRead } from './pdf-store.js';
import { bimBkDiff, bimBkGone, bimBkName, bimBkPlan, bimBkSay, bimBkTake } from './markup-back.js';
import { bimPdfNums, bimPdfWhy } from './pdf-place.js';
import { bimMaRead } from './markup-across.js';
import { bimPresPanelRefresh } from './presentation-panel.js';

/* markup-back-run.js -- V435 (docs/work-orders/v435/SPEC.md): a marked-up PDF of our sheets come back: each markup onto the sheet it was made on, answers under what
   they answer, in one step to undo; and a list of what was changed or taken off there, to take or to leave. markup-back.js says which is which. */
var A3D_BK={inp:null,busy:'',R:null,me:null};
var BIM_BK_SAY='Bring in a marked-up PDF\u2026',BIM_BK_TIP='A PDF of these sheets that somebody marked up, here or in Bluebeam or Acrobat: each markup goes onto its sheet';
/* this browser, in the PDFs it makes: a word that says nothing of anybody */
function bimBkMe(){
  if(A3D_BK.me)return A3D_BK.me;
  try{A3D_BK.me=A3D_NO_STORAGE?'':localStorage.getItem('acad3dMarkMaker')||'';}catch(e){A3D_BK.me='';}
  if(!/^[a-z0-9]{6,16}$/.test(A3D_BK.me)){
    A3D_BK.me=Math.random().toString(36).slice(2,12)+'000000';A3D_BK.me=A3D_BK.me.slice(0,10);
    if(!A3D_NO_STORAGE)try{localStorage.setItem('acad3dMarkMaker',A3D_BK.me);}catch(e){console.warn('[BIM] This browser could not keep its name for PDFs: a PDF from here may be taken for somebody else\'s',e);}
  }
  return A3D_BK.me;
}
function bimBkMany(n,a,b){return n+' '+(n===1?a:b);}
function bimBkSheets(){var o={};bimPresSeq().forEach(function(e){if(e.t==='board'&&e.b.drawing&&bimPgBoardPage(e.b))o[e.id]=e.b;});return o;}
function bimBkTitle(b){return bimLyLabel(b.num||'',bimBoardLabel(b));}
/* the sheet a page says it is, or that the markups on it are of; '' when it says nothing we know */
function bimBkSays(E,S){
  var k=E.key,b=k&&S[k.id],c={},best='',L;
  if(b&&((b.num||'')===k.num||bimBoardLabel(b)===k.nm))return k.id;
  E.A.forEach(function(a){
    var m=bimBkName(a.nm),n=m&&S[m[0]]&&(S[m[0]].objs||[]).filter(function(x){return x.id===m[1]&&x.t==='mk'&&(x.at||'')===(a.L[0]&&a.L[0].at||'');})[0];
    if(n)c[m[0]]=(c[m[0]]||0)+1;
  });
  Object.keys(c).forEach(function(id){if(!best||c[id]>c[best])best=id;});
  if(best)return best;
  if(k&&k.num){L=Object.keys(S).filter(function(id){return bimIsNum(S[id].num)===bimIsNum(k.num);});if(L.length===1)return L[0];}
  return '';
}
/* every page with something on it, and its sheet. -> a promise of {on: {page: sheet's id}, lost: [pages]} */
function bimBkWhere(E,S,h,doc){
  var on={},L=[],used={};
  Object.keys(E).forEach(function(p){var id;if(!E[p].A.length&&!E[p].key)return;id=bimBkSays(E[p],S);if(id&&!used[id]){on[p]=id;used[id]=1;}else if(E[p].A.length)L.push(+p);});
  if(!L.length)return Promise.resolve({on:on,lost:[]});
  return bimPdfNums(h,doc,L).then(function(G){
    var lost=[];
    G.forEach(function(g){
      var id=g.nums.reduce(function(a,x){var M;if(a||!bimIsNum(x))return a;M=Object.keys(S).filter(function(i){return !used[i]&&bimIsNum(S[i].num)===bimIsNum(x);});return M.length===1?M[0]:'';},'');
      if(id){on[g.p]=id;used[id]=1;}else lost.push(g.p);
    });
    return {on:on,lost:lost};
  });
}
/* the paper round the sheet on its page; null: the page is not the sheet's size */
function bimBkEdge(E,pg){
  var a=(E.w-pg.w)/2,b=(E.h-pg.h)/2;
  if(E.key&&Math.abs(E.w-2*E.key.e-pg.w)<2&&Math.abs(E.h-2*E.key.e-pg.h)<2)return E.key.e;
  return a>-1&&b>-1&&a<60&&Math.abs(a-b)<1.5?Math.max(0,a):null;
}
/* ---- a file, read and set against the sheets. -> a promise of {fn, P: [{b, p, plan}], who, n: {add, ans, chg, out, old, same}, lost, size, flat} ---- */
function bimBkRead(u,doc,fn,h){
  var S=bimBkSheets();
  return bimMaRead(u,doc,null,true).then(function(R){
    return bimBkWhere(R.E,S,h,doc).then(function(W){
      var out={fn:fn,P:[],who:{},n:{add:0,ans:0,chg:0,out:0,old:0,same:0},lost:W.lost,size:[],full:R.full},any=false,sent=0;
      Object.keys(W.on).forEach(function(p){if(R.E[p].A.some(function(a){return bimBkName(a.nm);}))any=true;if(R.E[p].key)sent+=Object.keys(R.E[p].key.k).length;});
      out.flat=!Object.keys(R.E).some(function(p){return R.E[p].A.length;})&&sent>0;
      Object.keys(W.on).map(Number).sort(function(a,b){return a-b;}).forEach(function(p){
        var b=S[W.on[p]],E=R.E[p],e=bimBkEdge(E,bimPgBoardPage(b)),Q;
        if(e===null){if(E.A.length)out.size.push(bimBkTitle(b));return;}
        E.any=any;Q=bimBkPlan(b.objs||[],b.mx,E,{id:b.id,e:e,me:bimBkMe()});
        out.P.push({b:b,p:p,plan:Q});
        ['add','ans','chg','out'].forEach(function(k){out.n[k]+=Q[k].length;});out.n.old+=Q.old;out.n.same+=Q.same;
        Q.add.forEach(function(L){if(L[0].by)out.who[L[0].by]=1;});Q.ans.forEach(function(a){a.rp.forEach(function(r){if(r.by)out.who[r.by]=1;});});
      });
      return out;
    });
  });
}
function bimBkFrom(R){var L=Object.keys(R.who);return L.length?L.slice(0,3).join(', ')+(L.length>3?' and '+(L.length-3)+' more':''):'';}
/* what the question says */
function bimBkText(R){
  var n=R.n,T=[],A=R.P.filter(function(q){return q.plan.add.length||q.plan.ans.length;}).map(function(q){return q.b.num||bimBoardLabel(q.b);}),by=bimBkFrom(R);
  if(A.length)T.push((by?'From '+by+': ':'')+[n.add?bimBkMany(n.add,'new markup','new markups'):'',n.ans?bimBkMany(n.ans,'markup answered','markups answered'):''].filter(Boolean).join(' and ')+', on '+(A.length>8?A.length+' sheets':'sheet'+(A.length===1?' ':'s ')+A.join(', '))+'.');
  if(n.chg||n.out)T.push([n.chg?bimBkMany(n.chg,'of ours differs','of ours differ')+' there':'',n.out?bimBkMany(n.out,'was taken off','were taken off'):''].filter(Boolean).join(', ')+': the Comments tab lists them, and you choose.');
  if(n.old)T.push(bimBkMany(n.old,'markup you have deleted stays away.','markups you have deleted stay away.'));
  if(R.lost.length)T.push((R.lost.length===1?'Page '+R.lost[0]+' is':'Pages '+R.lost.slice(0,8).join(', ')+' are')+' not a sheet here, and left out.');
  if(R.size.length)T.push(R.size.slice(0,5).join(', ')+': the page has another size than the sheet, so it is left out.');
  return T.join(' ');
}
/* ---- onto the sheets ---- */
function bimBkLayer(){
  var ly=bimMkLayer(),e=ly?bimLayerEff(ly):null;
  if(e&&(!e.on||e.frozen||e.locked)){a3dToast('The layer '+ly.name+' is off or locked: change that in Layers first');return false;}
  return true;
}
function bimBkPut(R){
  var was=undoSuspend,ly,full=0,added=0,L=[],put=[],P;
  if(!bimBkLayer())return false;
  if(R.n.add||R.n.ans){
    pushUndo();setUndoSuspend(true);
    try{
      ly=bimMkLayer()||(R.n.add?bimLayerNew({name:'Markup',color:'#d0021b'}):null);
      R.P.forEach(function(q){
        var b=q.b,objs=JSON.parse(JSON.stringify(b.objs||[])),by={},N=[];
        objs.forEach(function(n){by[n.id]=n;});
        q.plan.ans.forEach(function(a){if(by[a.id])bimBkSay(by[a.id],a.rp);});
        q.plan.add.forEach(function(G){
          if(objs.length+G.length>bimBobMax()){full++;return;}
          G.forEach(function(n){n.id=bimBobNewId(objs);n.layer=ly.id;objs.push(n);if(n.t==='mk')N.push(n);});
          added++;
        });
        b.objs=objs;q.N=N;put=put.concat(N);
      });
      bimPuGive(put,null);   /* ours have their numbers on the punch list already */
      R.P.forEach(function(q){bimMkSync(q.b.objs);q.b.objs=bimBobValid(q.b.objs,q.b.figs||[])||q.b.objs;});
    }finally{setUndoSuspend(was);}
  }
  R.P.forEach(function(q){
    q.plan.ans.forEach(function(a){L.push({k:'ans',b:q.b.id,id:a.id,rp:a.rp});});
    (q.N||[]).forEach(function(n){L.push({k:'new',b:q.b.id,id:n.id});});
    q.plan.chg.forEach(function(c){L.push({k:'chg',b:q.b.id,id:c.id,to:c.to,say:c.say,also:c.also});});
    q.plan.out.forEach(function(id){L.push({k:'out',b:q.b.id,id:id});});
  });
  P=A3D_BK.R;A3D_BK.R={nm:R.fn,by:bimBkFrom(R),L:L.concat(P?P.L.filter(function(x){return (x.k==='chg'||x.k==='out')&&!x.keep&&!L.some(function(y){return y.k===x.k&&y.b===x.b&&y.id===x.id;});}):[])};
  savePaper();bimBrdRedraw();refreshLayers();bimBkShow();
  a3dToast([added?bimBkMany(added,'markup is','markups are')+' on '+(added===1?'its sheet':'their sheets'):'',R.n.ans?bimBkMany(R.n.ans,'is answered','are answered'):'',full?full+' had no room':''].filter(Boolean).join(', ')+(R.n.add||R.n.ans?'. Ctrl+Z takes them off':'Choose about each in the Comments tab'));
  return true;
}
/* the Comments tab, beside a sheet with something on it */
function bimBkShow(){
  var L=A3D_BK.R&&A3D_BK.R.L||[],B=bimBrdRec();
  if(L.length&&(!A3D_CLB.open||!B||!L.some(function(q){return q.b===B.id;}))&&bimLoGo(L[0].b)){A3D_CLB.edit=true;bimClbOpen();}
  A3D_MK.tab=true;A3D_MK.st='';refreshProps();bimPresPanelRefresh();
  B=document.querySelector('#a3d-propsbody .a3d-bk');
  while(B&&(B=B.parentElement)&&B!==document.body)if(B.scrollTop&&B.closest('#a3d-right'))B.scrollTop=0;   /* the list is in sight */
}
/* -> a promise: what the question was answered with, or null when there was nothing to ask. other: a second way, for a file being added as sheets */
function bimBkAsk(R,other){
  var n=R.n,T=bimBkText(R);
  if(R.flat){a3dToast('The markups in '+R.fn+' were made part of its pages: ask for the PDF as it was before it was flattened');return Promise.resolve(null);}
  if(!n.add&&!n.ans&&!n.chg&&!n.out){
    if(!other)a3dToast(R.lost.length||R.size.length||n.old?T:n.same?'Every markup in '+R.fn+' is here already':'There is no markup in '+R.fn);
    return Promise.resolve(null);
  }
  return new Promise(function(res){
    bimFileAsk(other?'Is this your set, marked up?':R.fn,T,[{k:'yes',label:n.add||n.ans?'Put them on their sheets':'Show them',pri:true}].concat(other?[{k:'pages',label:'Add its pages as new sheets'}]:[],[{k:'cancel',label:'Cancel'}]),res);
  });
}
function bimBkOpen(file){
  var fn=file.name.replace(/\s+/g,' ').slice(0,120),u,doc;
  if(file.size>bimPdfMax()){a3dToast(file.name+' is over 60 MB, the most one can be');return Promise.resolve(false);}
  A3D_BK.busy='Reading '+fn+'\u2026';a3dToast(A3D_BK.busy);
  return file.arrayBuffer().then(function(b){u=new Uint8Array(b);if(!bimPdfIs(u))throw new Error('it is not a PDF');return bimPdfRead(u);}).then(function(d){
    var h;doc=d;h=bimPdfKeep(u,fn,d.numPages);if(!A3D_PDF.doc[h])A3D_PDF.doc[h]=Promise.resolve(d);
    return bimBkRead(u,doc,fn,h);
  }).then(function(R){A3D_BK.busy='';return bimBkAsk(R).then(function(k){return k==='yes'&&bimBkPut(R);});})['catch'](function(e){
    A3D_BK.busy='';console.warn('[BIM] A marked-up PDF could not be read',e);a3dToast(fn+' could not be read: '+bimPdfWhy(e));return false;
  });
}
/* one or several, one after the other */
function bimBkPick(){
  var i=A3D_BK.inp;
  if(A3D_BK.busy){a3dToast(A3D_BK.busy);return false;}
  if(!i){
    i=A3D_BK.inp=document.createElement('input');i.type='file';i.multiple=true;i.accept='.pdf,application/pdf';i.style.display='none';i.setAttribute('data-bkfile','1');
    i.addEventListener('change',function(){var L=[].slice.call(i.files||[]);i.value='';L.reduce(function(w,f){return w.then(function(){return bimBkOpen(f);});},Promise.resolve());});
    document.body.appendChild(i);
  }
  i.click();
  return true;
}
/* a PDF being added as sheets that is this set, marked up. -> a promise: false when it goes on as it was, else what was done */
function bimBkOffer(u,doc,fn){
  var S=bimBkSheets(),L=[],i;
  for(i=1;i<=Math.min(doc.numPages,200);i++)L.push(i);
  if(!Object.keys(S).length)return Promise.resolve(false);
  return Promise.all(L.map(function(p){return doc.getPage(p).then(function(q){return q.getAnnotations();});})).then(function(A){
    if(!A.some(function(q){return q.some(function(a){return a.subtype!=='Link'&&a.subtype!=='Widget';});}))return false;
    return bimMaRead(u,doc,null,true).then(function(R){
      if(!Object.keys(R.E).some(function(p){return R.E[p].key&&bimBkSays(R.E[p],S);}))return false;
      return bimBkRead(u,doc,fn,bimPdfKeep(u,fn,doc.numPages)).then(function(Q){return bimBkAsk(Q,true).then(function(k){return k===null||k==='pages'?false:k==='yes'?bimBkPut(Q)||['none']:['none'];});});
    });
  })['catch'](function(e){console.warn('[BIM] Whether a PDF is this set could not be told; its pages are added',e);return false;});
}
/* ---- the list, at the top of the Comments tab ---- */
function bimBkAt(q){var b=bimBkSheets()[q.b],n=b&&(b.objs||[]).filter(function(x){return x.id===q.id&&x.t==='mk';})[0];return {b:b,n:n||null};}
/* how one of them stands: 'taken', 'kept', 'gone' or '' */
function bimBkStands(q,A){
  if(q.k==='out')return !A.n?'taken':q.keep?'kept':'';
  if(!A.n)return 'gone';
  return q.k!=='chg'?'':!bimBkDiff(A.n,Object.assign({},A.n,q.to),q.also).length?'taken':q.keep?'kept':'';
}
function bimBkHtml(){
  var R=A3D_BK.R,h='',last='',wait=0,c={},body='';
  if(!R)return '';
  R.L.forEach(function(q,i){
    var A=bimBkAt(q),s=bimBkStands(q,A),ttl=A.b?bimBkTitle(A.b):'',say;
    if(!A.b||(s==='gone'&&q.k!=='out'))return;
    c[q.k]=(c[q.k]||0)+1;
    if(q.k!=='chg'&&q.k!=='out')return;
    if(!s)wait++;
    if(ttl!==last){last=ttl;body+='<div class="a3d-vlh">'+bimEsc(ttl)+'</div>';}
    say=q.k==='out'?'Taken off in their PDF':'In their PDF: '+q.say.join(', ');
    body+='<div class="a3d-bkrow">'+(A.n?'<button type="button" class="a3d-pfgo" data-bk="go:'+i+'"><b>'+bimEsc(bimMkTitle(A.n))+'</b> '+bimEsc(say)+'</button>':'<div class="a3d-pnote">'+bimEsc(say)+'</div>')+
      (s?'<div class="a3d-pnote" role="status">'+(s==='taken'?q.k==='out'?'Taken off here too':'Theirs is on the sheet':'Ours is kept')+'</div>':
        '<div class="a3d-bdeacts"><button type="button" class="a3d-pedit" data-bk="take:'+i+'">'+(q.k==='out'?'Take it off':'Take theirs')+'</button><button type="button" class="a3d-pedit" data-bk="keep:'+i+'">Keep ours</button></div>')+'</div>';
  });
  h='<section class="a3d-bk" aria-label="What came back"><div class="a3d-vdh">Back from '+bimEsc(R.by||R.nm)+'</div><div class="a3d-pnote" role="status">'+
    [c['new']?bimBkMany(c['new'],'new markup','new markups'):'',c.ans?c.ans+' answered':'',wait?wait+' to choose about':''].filter(Boolean).join(', ')+'</div>';
  if(c['new']||c.ans)h+='<div class="a3d-bdeacts"><button type="button" class="a3d-pedit" data-bk="step:-1">Previous</button><button type="button" class="a3d-pedit" data-bk="step:1">Next</button></div>';
  return h+body+'<div class="a3d-bdeacts"><button type="button" class="a3d-pedit" data-bk="close">Close this list</button></div></section>';
}
/* one of the choices made */
function bimBkChoose(q,take){
  var A=bimBkAt(q),n,L,gone;
  if(!take){q.keep=true;refreshProps();return true;}
  if(!A.n||!bimBkLayer())return false;
  if(A.n.fx){a3dToast('This markup is locked: unlock it first');return false;}
  pushUndo();
  L=JSON.parse(JSON.stringify(A.b.objs));
  if(q.k==='out'){L=L.filter(function(x){return x.id!==q.id;});gone=bimBkGone(A.b.objs,L,A.b.mx);if(gone)A.b.mx=gone;}
  else{n=L.filter(function(x){return x.id===q.id;})[0];bimBkTake(n,Object.assign({},q.to),q.also);if(n.fr){delete n.m;delete n.fs;}bimMkSync(L);}
  A.b.objs=bimBobValid(L,A.b.figs||[])||A.b.objs;delete q.keep;
  if(q.k==='out')A3D_BDE.sel=A3D_BDE.sel.filter(function(id){var B=bimBrdRec();return !B||B.id!==q.b||id!==q.id;});
  savePaper();bimBrdRedraw();refreshLayers();refreshProps();
  return true;
}
/* to the next of the new and answered ones */
function bimBkStep(d){
  var R=A3D_BK.R,L=R?R.L.filter(function(q){return (q.k==='new'||q.k==='ans')&&bimBkAt(q).n;}):[],i;
  if(!L.length)return false;
  i=L.indexOf(R.at);R.at=L[i<0?(d>0?0:L.length-1):(i+d+L.length)%L.length];
  return bimBkGo(R.at);
}
function bimBkGo(q){var B=bimBrdRec();if(B&&B.id===q.b&&A3D_BDE.sel.length===1&&A3D_BDE.sel[0]===q.id)bimBdeSelect([]);return bimMkGo(q.b+'/'+q.id);}
function bimBkListen(body){
  body.addEventListener('click',function(ev){
    var t=ev.target&&ev.target.closest?ev.target.closest('[data-bk]'):null,a=t?t.getAttribute('data-bk').split(':'):null,q;
    if(!a)return;
    ev.stopPropagation();q=A3D_BK.R&&A3D_BK.R.L[+a[1]];
    if(a[0]==='close'){A3D_BK.R=null;refreshProps();}
    else if(a[0]==='step')bimBkStep(+a[1]);
    else if(!q)return;
    else if(a[0]==='go')bimBkGo(q);
    else bimBkChoose(q,a[0]==='take');
  });
}
export { A3D_BK, BIM_BK_SAY, BIM_BK_TIP, bimBkHtml, bimBkListen, bimBkMe, bimBkOffer, bimBkOpen, bimBkPick };
