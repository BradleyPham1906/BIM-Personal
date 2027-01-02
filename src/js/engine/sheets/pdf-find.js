import { a3dToast } from '../core/app-util.js';
import { bimEsc } from '../layers/layer-manager.js';
import { A3D_CLB, bimClbOpen } from '../site-analysis/climate-board.js';
import { bimActivateView } from '../views/saved-views.js';
import { bimBuildSheetSVG } from './viewports.js';
import { bimLyLabel } from './layouts.js';
import { bimLoGo, bimLoLayoutSvg } from './layout-open.js';
import { bimBoardPrintHtml, bimPresSeq } from './boards.js';
import { bimBoardKey, bimBoardLabel, bimBrdRec } from './board-figures.js';
import { bimLdrLook, bimLdrOn } from './layout-view.js';
import { bimLdrOverlay } from './layout-point.js';
import { bimPxObjs } from './page-parents.js';
import { A3D_PDF } from './pdf-store.js';
import { bimPdfOcr, bimPdfOcrEnd, bimPdfWords } from './pdf-words.js';
import { bimPdDraw, bimPdTree } from './pdf-draw.js';
import { bimPmWide } from './pdf-make.js';
import { bimPresPanelRefresh } from './presentation-panel.js';

/* pdf-find.js -- __acad3dV424: a word looked for in the whole set: in what is written on the sheets, in the views and title blocks on them, in the pages of
   the PDFs placed there, and in the scans whose words were read. */
var A3D_PF={q:'',L:[],n:0,scans:[],on:0,at:null,t:null,done:''};
/* where q stands in a page's words. W: [{s, x, y, w, h}], in the order they are read -> [{t: with what is around it, b: [[x, y, w, h]]}] */
function bimPfHits(W,q,wide){
  var s='',S=[],out=[],i,j,a,b,p,l,r,n;
  function part(t,k){return wide?wide({'font-family':'Arial,sans-serif'},t.slice(0,k)):k;}
  q=String(q||'').toLowerCase().replace(/\s+/g,' ').trim();
  if(!q)return out;
  W.forEach(function(w,k){
    p=W[k-1];
    if(p&&!/\s$/.test(s)&&!(Math.abs(p.y-w.y)<0.5*w.h&&Math.abs(w.x-(p.x+p.w))<0.12*w.h))s+=' ';   /* a word a PDF has in two pieces is one */
    S.push(s.length);s+=w.s.replace(/\s/g,' ');
  });
  l=s.toLowerCase();if(l.length!==s.length)l=s;
  for(i=l.indexOf(q);i>=0&&out.length<500;i=l.indexOf(q,i+q.length)){
    r=[];
    for(j=0;j<W.length;j++){
      a=Math.max(i,S[j]);b=Math.min(i+q.length,S[j]+W[j].s.length);
      if(b>a){p=W[j];n=part(p.s,p.s.length)||1;r.push(p.h>p.w*1.5&&p.s.length>2?[p.x,p.y,p.w,p.h]:[p.x+p.w*part(p.s,a-S[j])/n,p.y,p.w*(part(p.s,b-S[j])-part(p.s,a-S[j]))/n,p.h]);}
    }
    a=Math.max(0,i-24);b=Math.min(s.length,i+q.length+40);
    out.push({t:(a?'\u2026':'')+s.slice(a,b).trim()+(b<s.length?'\u2026':''),b:r});
  }
  return out;
}
/* one page's words. -> a promise of {W, scans: [[src, p]]} */
function bimPfPage(e){
  var r={W:[],scans:[]},svg=null,w,h;
  if(e.t==='board'&&!e.b.drawing){
    var d=document.createElement('div');d.innerHTML=bimBoardPrintHtml(bimBoardKey(e.b));[].forEach.call(d.querySelectorAll('style,script'),function(x){x.remove();});
    r.W=[{s:(d.textContent||'').replace(/\s+/g,' '),x:0,y:0,w:0,h:0}];r.flat=true;
    return Promise.resolve(r);
  }
  A3D_PDF.quiet=true;
  try{
    if(e.t==='sheet'){svg=bimBuildSheetSVG(e.s,'technical');w=e.s.w;h=e.s.h;}
    else{svg=bimLoLayoutSvg(e.b,'technical');w=svg.w;h=svg.h;svg=svg.svg;}
  }catch(x){console.warn('[BIM] A sheet could not be searched',x);svg=null;}
  A3D_PDF.quiet=false;
  if(svg)r.W=bimPdDraw(bimPdTree(svg),w,h,{font:null,wide:bimPmWide}).words;
  return (e.t==='board'?bimPxObjs(e.b).filter(function(n){return n.t==='pdf';}):[]).reduce(function(q,n){
    return q.then(function(){return bimPdfWords(n.src,n.p);}).then(function(T){
      var z=Math.min(n.w/T.w,n.h/T.h),x=n.x+(n.w-T.w*z)/2,y=n.y+(n.h-T.h*z)/2;
      if(T.scan&&!T.ocr)r.scans.push([n.src,n.p]);
      T.L.forEach(function(t){r.W.push({s:t[0],x:x+t[1]*T.w*z,y:y+t[2]*T.h*z,w:t[3]*T.w*z,h:t[4]*T.h*z});});
    },function(){});
  },Promise.resolve()).then(function(){return r;});
}
function bimPfRun(q){
  var me=++A3D_PF.on,Q=bimPresSeq(),L=[],n=0,scans=[];
  A3D_PF.q=q=String(q||'').replace(/\s+/g,' ').trim().slice(0,80);A3D_PF.at=null;
  if(q.length<2){A3D_PF.L=[];A3D_PF.n=0;A3D_PF.done='';A3D_PF.scans=[];A3D_PF.on++;bimPresPanelRefresh();if(bimLdrOn())bimLdrOverlay();return Promise.resolve([]);}
  A3D_PF.done='';bimPresPanelRefresh();
  return Q.reduce(function(w,e){
    return w.then(function(){return new Promise(function(res){setTimeout(res,0);});}).then(function(){
      if(me!==A3D_PF.on)return null;
      return bimPfPage(e);
    }).then(function(r){
      if(!r)return;
      var H=bimPfHits(r.W,q,bimPmWide);
      n+=H.length;scans=scans.concat(r.scans);
      if(H.length)L.push({id:e.id,t:e.t,ttl:bimLyLabel(e.t==='board'?e.b.num||'':String(e.s.number==null?'':e.s.number),e.t==='board'?bimBoardLabel(e.b):String(e.s.name||'')),H:H,flat:r.flat});
    });
  },Promise.resolve()).then(function(){
    if(me!==A3D_PF.on)return null;
    A3D_PF.L=L;A3D_PF.n=n;A3D_PF.scans=scans;A3D_PF.done=q;bimPresPanelRefresh();if(bimLdrOn())bimLdrOverlay();
    return L;
  });
}
/* above the pages, in the Presentation panel */
function bimPfHtml(){
  var P=A3D_PF,h,left=60,Q=bimPresSeq();
  if(Q.length<1)return '';
  h='<div class="a3d-pf"><input type="search" data-pfq="1" maxlength="80" placeholder="Find in the sheets" aria-label="Find a word in all the sheets" value="'+bimEsc(P.q)+'">';
  if(P.q.length>1&&P.done!==P.q)h+='<div class="a3d-pnote" role="status">Looking\u2026</div>';
  else if(P.done){
    h+='<div class="a3d-pnote" role="status">'+(P.n?P.n+' found on '+P.L.length+' page'+(P.L.length===1?'':'s'):'Not found')+'</div>';
    if(P.scans.length)h+='<div class="a3d-pnote">'+P.scans.length+(P.scans.length===1?' page is a scan':' pages are scans')+' with no words to search yet.</div><button type="button" class="a3d-pedit" data-pfread="1">Read the scans</button>';
    if(P.n)h+='<div class="a3d-pfl">';
    P.L.forEach(function(e,i){
      if(left<=0)return;
      h+='<div class="a3d-vlh">'+bimEsc(e.ttl)+'</div>';
      e.H.slice(0,Math.max(1,Math.min(left,12))).forEach(function(q,j){left--;h+='<button type="button" class="a3d-pfgo'+(P.at&&P.at.id===e.id&&P.at.j===j?' on':'')+'" data-pfgo="'+i+'/'+j+'">'+bimPfBold(q.t,P.done)+'</button>';});
      if(e.H.length>12)h+='<div class="a3d-pnote">and '+(e.H.length-12)+' more on this page</div>';
    });
    if(P.n)h+='</div>';
  }
  return h+'</div>';
}
function bimPfBold(t,q){var i=t.toLowerCase().indexOf(q.toLowerCase());return i<0?bimEsc(t):bimEsc(t.slice(0,i))+'<b>'+bimEsc(t.slice(i,i+q.length))+'</b>'+bimEsc(t.slice(i+q.length));}
/* to one of them: its page open, it in sight and marked */
function bimPfGo(i,j){
  var e=A3D_PF.L[i],q=e&&e.H[j],B=bimBrdRec(),b;
  if(!q)return false;
  A3D_PF.at={id:e.id,j:j};
  if(e.t==='sheet')bimActivateView('sheet',e.id);
  else if(!A3D_CLB.open||!B||B.id!==e.id){if(!bimLoGo(e.id))return false;if(!e.flat){A3D_CLB.edit=true;bimClbOpen();}}
  if(bimLdrOn()&&q.b.length){b=q.b[0];bimLdrLook({x:b[0]-40,y:b[1]-28,w:b[2]+80,h:b[3]+56});}
  bimPresPanelRefresh();
  return true;
}
/* what was found on the sheet on screen, over it */
function bimPfMarks(u){
  var B=bimBrdRec(),h='';
  if(B&&A3D_PF.done)A3D_PF.L.forEach(function(e){
    if(e.id===B.id)e.H.forEach(function(q,j){q.b.forEach(function(b){h+='<rect class="found'+(A3D_PF.at&&A3D_PF.at.id===e.id&&A3D_PF.at.j===j?' at':'')+'" x="'+(b[0]-0.4)+'" y="'+(b[1]-0.4)+'" width="'+(b[2]+0.8)+'" height="'+(b[3]+0.8)+'" stroke-width="'+2*u+'"/>';});});
  });
  return h;
}
function bimPfReadAll(){
  var L=[],seen={},n=0;
  A3D_PF.scans.forEach(function(q){if(!seen[q.join('/')]){seen[q.join('/')]=1;L.push(q);}});
  if(A3D_PDF.busy||!L.length){if(A3D_PDF.busy)a3dToast(A3D_PDF.busy);return Promise.resolve(0);}
  return L.reduce(function(w,q,i){
    return w.then(function(){A3D_PDF.busy='Reading scan '+(i+1)+' of '+L.length+'\u2026';a3dToast(A3D_PDF.busy);return bimPdfOcr(q[0],q[1]);}).then(function(c){n+=c;});
  },Promise.resolve()).then(function(){a3dToast(n+' words read');},function(e){console.warn('[BIM] The scans could not be read',e);a3dToast('The scans could not be read: '+(e&&e.message||e));})
    .then(function(){A3D_PDF.busy='';bimPdfOcrEnd();return bimPfRun(A3D_PF.q);}).then(function(){return n;});
}
/* the panel's own listeners, once */
function bimPfListen(p){
  p.addEventListener('input',function(ev){
    var t=ev.target;
    if(!t||!t.getAttribute||!t.getAttribute('data-pfq'))return;
    clearTimeout(A3D_PF.t);A3D_PF.t=setTimeout(function(){bimPfRun(t.value);},350);
  });
  p.addEventListener('keydown',function(ev){
    var t=ev.target,q;
    if(!t||!t.getAttribute||!t.getAttribute('data-pfq'))return;
    ev.stopPropagation();
    if(ev.key==='Escape'){t.value='';clearTimeout(A3D_PF.t);bimPfRun('');}
    else if(ev.key==='Enter'&&A3D_PF.n){   /* the next one, and round again */
      ev.preventDefault();q=[];A3D_PF.L.forEach(function(e,i){e.H.forEach(function(x,j){q.push([i,j,e.id]);});});
      var at=-1;q.forEach(function(x,k){if(A3D_PF.at&&A3D_PF.at.id===x[2]&&A3D_PF.at.j===x[1])at=k;});
      at=q[(at+(ev.shiftKey?-1:1)+q.length)%q.length];bimPfGo(at[0],at[1]);
    }
  });
  p.addEventListener('click',function(ev){
    var b=ev.target&&ev.target.closest?ev.target.closest('[data-pfgo],[data-pfread]'):null,m;
    if(!b)return;
    if(b.getAttribute('data-pfread')){bimPfReadAll();return;}
    m=b.getAttribute('data-pfgo').split('/');bimPfGo(+m[0],+m[1]);
  });
}
export { A3D_PF, bimPfHtml, bimPfListen, bimPfMarks, bimPfPage, bimPfRun };
