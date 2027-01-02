import { A3D, A3D_DOCS } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimTriggerDownload } from '../annotation/annotation-pick.js';
import { bimFileStem } from '../io/project-file.js';
import { bimFileAsk } from '../io/file-save.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { bimCraftDocGet } from '../io/craft-docs.js';
import { bimXsetB64, bimZipStore } from '../io/export-set.js';
import { saveSoon } from '../core/objects-save.js';
import { A3D_SPILL } from '../core/idb-store.js';
import { bimStartShowing } from '../ui/project-tabs.js';
import { A3D_TAB } from '../core/tab-lock.js';
import { bimPresData } from './boards.js';
import { A3D_PDF, bimPdfIs, bimPdfRead } from './pdf-store.js';
import { bimBkPage } from './markup-back.js';
import { bimMrPage, bimMrRec } from './markup-read.js';
import { bimPdfSheets, bimPdfSizes } from './pdf-place.js';
import { bimMlAnswer, bimMlAnswers, bimMlFind, bimMlRef } from './markup-lost.js';
import { bimPmFiles } from './pdf-make.js';

/* markup-across.js -- __acad3dV425 (docs/work-orders/v425/SPEC.md): the Markup tab's marked-up PDFs brought onto the sheets, each page a sheet and its
   markups ours to change; and the same for a PDF somebody else marked up. The PDF they came in is not touched: what goes on the sheet is a copy
   without the marks that are now ours. markup-read.js says what each becomes. */
var A3D_MA={lib:null,tries:0,doc:null};
function bimMaLib(){
  if(!A3D_MA.lib){
    A3D_MA.lib=new Function('u','return import(u);')(new URL(String(bimLbBase())+bimPmFiles()[0],document.baseURI).href);
    A3D_MA.lib['catch'](function(){A3D_MA.lib=null;});
  }
  return A3D_MA.lib;
}
/* the marks of a PDF, and the copy without them. doc: the same file open in pdf.js. -> {u: the copy, M: {page: {objs, rw}}, made, stay, off, full, sealed}.
   apart: each markup on its own, for the sheet it came from (V435): {E: {page: {key, w, h, A}}}, and no copy. own: markup that never went into the file (markup-lost.js); it stands in for what the file has */
function bimMaRead(u,doc,own,apart){
  return bimMaLib().then(function(P){return P.PDFDocument.load(u,{updateMetadata:false}).then(function(D){return [P,D];});}).then(function(R){
    var P=R[0],D=R[1],cx=D.context,out={u:null,M:{},E:{},made:0,stay:0,off:0,full:0,sealed:0,words:0},hid={},pages=D.getPages(),loose={};
    function N(k){return P.PDFName.of(k);}
    function raw(d,k){try{return cx.lookup(d.get(N(k)));}catch(e){return undefined;}}
    function str(v){return v&&v.decodeText?v.decodeText():v&&v.asString?v.asString():'';}
    function nums(v){return v instanceof P.PDFArray?v.asArray().map(function(q){q=cx.lookup(q);return q instanceof P.PDFNumber?q.asNumber():NaN;}):[];}
    function two(L){var o=[],i;for(i=0;i+1<L.length;i+=2)o.push([L[i],L[i+1]]);return o;}
    function name(v){return v instanceof P.PDFName?v.asString().slice(1):'';}
    function json(s){try{return JSON.parse(s);}catch(e){return null;}}
    function colour(v){
      var c=nums(v);if(c.length===1)c=[c[0],c[0],c[0]];
      if(c.length!==3||c.some(function(x){return !(x>=0&&x<=1);}))return '';
      return '#'+c.map(function(x){return ('0'+Math.round(x*255).toString(16)).slice(-2);}).join('');
    }
    (function(){
      var I=cx.trailerInfo.Info?cx.lookup(cx.trailerInfo.Info):null,L=I instanceof P.PDFDict?json(str(raw(I,'World BIM PlatformLayers'))):null,S;
      if(Array.isArray(L))L.forEach(function(q){if(q&&q.hidden===true)hid[String(q.name).toLowerCase()]=1;});
      S=raw(D.catalog,'World BIM PlatformNotes');
      if(S&&P.decodePDFRawStream){
        S=json(new TextDecoder().decode(P.decodePDFRawStream(S).decode()));
        if(S&&Array.isArray(S.sealed))out.sealed=S.sealed.length;
        if(S&&Array.isArray(S.notes))S.notes.forEach(function(d){   /* notes that never print: kept beside the pages */
          var i=d&&d.sheet,r;
          if(typeof i!=='number'||!pages[i])return;
          r=JSON.parse(JSON.stringify(d));r.v=1;delete r.ar;r=bimMrRec(JSON.stringify(r),null);
          if(r)(loose[i]=loose[i]||[]).push({sub:'',rec:r,rp:(Array.isArray(d.replies)?d.replies:[]).map(function(q){return {by:q&&q.author,at:q&&q.date,s:q&&q.text,st:q&&q.status};})});
        });
      }
      D.catalog['delete'](N('World BIM PlatformNotes'));
    })();
    return Promise.all(pages.map(function(pg,i){return doc.getPage(i+1).then(function(q){return q.getViewport(apart&&raw(pg.node,'BIMPage')?{scale:1,rotation:0}:{scale:1});});})).then(function(V){
      pages.forEach(function(pg,i){
        var B=raw(pg.node,'Annots'),all=B instanceof P.PDFArray?B.asArray():[],A=[],at=[],by={},d,r,gone={},part={},c,k=V[i].width;
        function tag(x){return x instanceof P.PDFRef?x.toString():'';}
        function root(x){var n=0,q=cx.lookup(x),up;while(q instanceof P.PDFDict&&(up=q.get(N('IRT'))) instanceof P.PDFRef&&n++<50){x=up;q=cx.lookup(x);}return tag(x);}
        all.forEach(function(x){
          var d=cx.lookup(x),sub,a,bs,be,rec,F;
          if(!(d instanceof P.PDFDict)||d.get(N('IRT')))return;
          sub=name(raw(d,'Subtype'));
          if(!sub||/^(Link|Popup|Widget|FileAttachment|Sound|Movie|Screen|PrinterMark|TrapNet|Watermark|3D|RichMedia)$/.test(sub))return;
          F=raw(d,'F');if(F instanceof P.PDFNumber&&F.asNumber()&2)return;
          rec=raw(d,'World BIM Platform');bs=raw(d,'BS');bs=bs instanceof P.PDFDict?raw(bs,'W'):null;be=raw(d,'BE');
          a={sub:sub,rect:nums(raw(d,'Rect')),rec:rec?bimMrRec(str(rec),nums(raw(d,'Rect'))):null,cloudy:be instanceof P.PDFDict&&name(raw(be,'S'))==='C',col:colour(raw(d,'C')),
            w:bs instanceof P.PDFNumber?bs.asNumber():1,s:str(raw(d,'Contents')),by:str(raw(d,'T')),at:str(raw(d,'CreationDate'))||str(raw(d,'M')),vert:two(nums(raw(d,'Vertices'))),mine:str(raw(d,'BIMSheet')),rp:[]};   /* __acad3dV430: mine, what this app wrote beside it */
          r=two(nums(raw(d,'QuadPoints')));if(r.length>=4){a.quads=[];for(F=0;F+3<r.length;F+=4)a.quads.push(r.slice(F,F+4));}
          r=raw(d,'InkList');if(r instanceof P.PDFArray)a.ink=r.asArray().map(function(q){return two(nums(cx.lookup(q)));});
          if(a.rec&&a.rec.layer&&hid[String(a.rec.layer).toLowerCase()])a.off=true;
          if(apart){   /* __acad3dV435 */
            a.nm=str(raw(d,'NM')).slice(0,80);a.subj=str(raw(d,'Subj'));a.lin=two(nums(raw(d,'L')));a.cl=two(nums(raw(d,'CL')));a.rd=nums(raw(d,'RD'));
            r=raw(d,'LE');a.le=r instanceof P.PDFArray?r.asArray().map(function(q){return name(cx.lookup(q));}):[name(r)];
          }
          if(tag(x))by[tag(x)]=a;
          A.push(a);at.push(tag(x));
        });
        all.forEach(function(x){   /* what was answered */
          var d=cx.lookup(x),a;
          if(!(d instanceof P.PDFDict)||!d.get(N('IRT'))||name(raw(d,'RT'))==='Group'||name(raw(d,'Subtype'))!=='Text'||d.get(N('BIMSheet')))return;
          a=by[root(x)];if(!a)return;
          r=str(raw(d,'State'));
          a.rp.push({by:str(raw(d,'T')),at:str(raw(d,'CreationDate'))||str(raw(d,'M')),s:str(raw(d,'Contents')),st:r&&str(raw(d,'StateModel')).toLowerCase()!=='marked'?r:''});
        });
        if(own){   /* __acad3dV426 */
          c=[A,at];A=[];at=[];
          c[0].forEach(function(a,j){var t=c[1][j];if(t&&(a.rec||own.refs[i+'|'+bimMlRef(t)]))gone[t]=1;else{A.push(a);at.push(t);}});
          (own.marks[i]||[]).forEach(function(q){var c=bimMrRec(q.json,null);if(c)A.push({sub:'',rec:c,rp:q.rp,off:q.off});});
        }else A=A.concat(loose[i]||[]);
        d=at.length;
        r=bimMrPage(A,{T:V[i].transform,rot:((V[i].rotation||0)%360+360)%360,apart:apart,most:apart?2000:0});
        if(apart){out.E[i+1]={key:bimBkPage(str(raw(pg.node,'BIMPage'))),w:k*25.4/72,h:V[i].height*25.4/72,A:r.each};out.full+=r.full;out.off+=r.off;return;}
        r.took.forEach(function(q){if(at[q[0]])(q[1]?part:gone)[at[q[0]]]=1;});
        out.made+=r.made;c=own?r.took.filter(function(q){return q[1]&&q[0]>=d;}).length:0;out.words+=c;out.stay+=r.stay-c;out.off+=r.off;out.full+=r.full;
        c=json(str(raw(pg.node,'World BIM PlatformCal')));c=c&&c.mmPerPt>0&&c.mmPerPt<1e7?c.mmPerPt*k/1000:0;
        if(own)c=own.cal[i]?own.cal[i]*k/1000:0;
        if(r.objs.length||c)out.M[i+1]={objs:r.objs,rw:c};
        d=all.filter(function(x){
          var q=cx.lookup(x),up;
          if(gone[tag(x)])return false;
          if(!(q instanceof P.PDFDict))return true;
          if(q.get(N('IRT'))){up=root(x);return !gone[up]&&!part[up];}
          up=q.get(N('Parent'));
          return !(name(raw(q,'Subtype'))==='Popup'&&up instanceof P.PDFRef&&(gone[tag(up)]||part[tag(up)]));
        });
        if(d.length<all.length)pg.node.set(N('Annots'),cx.obj(d));
      });
      return apart?null:D.save({updateFieldAppearances:false});
    }).then(function(u2){out.u=u2;return out;});
  });
}
function bimMaMany(n,a,b){return n+' '+(n===1?a:b);}
/* what was brought, in one line; more: what was not, and where it still is */
function bimMaSaid(T){
  var L=[];
  if(T.stay)L.push(bimMaMany(T.stay,'mark keeps its look in the page, its words on a note','marks keep their look in the page, their words on notes'));
  if(T.words)L.push(bimMaMany(T.words,'mark has no like here: its words are on a note','marks have no like here: their words are on notes'));
  if(T.off)L.push(bimMaMany(T.off,'is','are')+' on a layer that was off');
  if(T.full)L.push(bimMaMany(T.full,'found','found')+' no room on a sheet and stay in the page');
  if(T.sealed)L.push(bimMaMany(T.sealed,'sealed private note','sealed private notes')+': only its writer can open one, in the PDF kept from the Markup tab');
  return L;
}
/* ---- the project's own work in the Markup tab ---- */
function bimMaFiles(){var c=A3D.crafts,a=c&&c.apps&&c.apps.markup;return a?a.files:[];}
/* what was never saved, found in this browser (V426): in the project it was brought into, the project says so, so that undo gives it back */
function bimMaLost(){var K=A3D.pres&&A3D.pres.mkx||{},A=bimMlAnswers(),id=String(A3D_DOCS.active);return (A3D_MA.lost||[]).filter(function(f){return K[f.h]!==1&&(!A[f.h]||A[f.h]===id);});}
function bimMaLeft(){var K=A3D.pres&&A3D.pres.mkx||{};return bimMaFiles().filter(function(f){return K[f.h]!==1;}).concat(bimMaLost());}
function bimMaMark(L,v){
  var P=bimPresData();P.mkx=P.mkx||{};
  L.forEach(function(f){P.mkx[f.h]=v;if(f.lost)bimMlAnswer(f.h,v?String(A3D_DOCS.active):0);});
}
/* the PDFs the Markup tab kept with the project, as files: one, or several in a zip */
function bimMaSave(){
  return Promise.all(bimMaFiles().map(function(f){return bimCraftDocGet(f.h).then(function(b){return b?{name:f.name,bytes:bimXsetB64(b)}:null;});})).then(function(L){
    var n=L.length,U={},z;
    L=L.filter(Boolean);
    if(!L.length){a3dToast('The PDFs are not in this browser: open the project file they were saved in');return null;}
    L.forEach(function(f){var m=f.name,i=2;while(U[m.toLowerCase()])m=f.name.replace(/(\.[^.]*)?$/,' ('+(i++)+')$1');U[m.toLowerCase()]=1;f.name=m;});
    z=L.length===1?L[0].bytes:bimZipStore(L);
    bimTriggerDownload(z,L.length===1?L[0].name:bimFileStem()+'-marked-up PDFs.zip',L.length===1?'application/pdf':'application/zip');
    a3dToast(bimMaMany(L.length,'PDF','PDFs')+' saved'+(L.length<n?'; '+(n-L.length)+' not in this browser':''));
    return L.length;
  })['catch'](function(e){console.warn('[BIM] The marked-up PDFs could not be saved',e);a3dToast('The PDFs could not be saved: '+(e&&e.message||e));return null;});
}
function bimMaBring(){
  var F=bimMaLeft(),doc=A3D_DOCS.active,bad=[],G=[],done=[],T={made:0,stay:0,off:0,full:0,sealed:0,words:0},i=0;
  if(!F.length){a3dToast('The Markup tab\'s work is on your sheets already');return Promise.resolve(false);}
  if(A3D_PDF.busy){a3dToast(A3D_PDF.busy);return Promise.resolve(false);}
  A3D_PDF.busy='Bringing the Markup tab\'s work\u2026';a3dToast(A3D_PDF.busy);
  function next(){
    var f=F[i++],fn,u,own;
    if(!f)return Promise.resolve();
    fn=f.name.replace(/ \(marked up\)(?=\.pdf$)/i,'').replace(/\s+/g,' ').slice(0,120);
    return (f.lost?f.get():bimCraftDocGet(f.h).then(function(b){
      if(!b)throw new Error('it is not in this browser: open the project file it was saved in');
      return {u:bimXsetB64(b),own:null};
    })).then(function(g){
      u=g.u;own=g.own;if(!bimPdfIs(u))throw new Error('it is not a PDF, or it is over 60 MB');
      return bimPdfRead(u);
    }).then(function(d){
      return bimMaRead(u,d,own)['catch'](function(e){
        if(own)throw e;   /* locked, or not as pdf-lib likes it: its pages still come, marks and all */
        console.warn('[BIM] The markups of a PDF could not be read one by one',e);bad.push(fn+' came with its markups as part of the page');return {u:u,M:{},made:0,stay:0,off:0,full:0,sealed:0,words:0};
      }).then(function(R){return bimPdfSizes(d,null).then(function(Z){G.push({fn:fn,u:R.u,n:d.numPages,Z:Z,M:R.M});done.push(f);['made','stay','off','full','sealed','words'].forEach(function(k){T[k]+=R[k];});});});
    })['catch'](function(e){console.warn('[BIM] A file of the Markup tab could not be brought over',e);bad.push(fn+' did not come: '+(e&&e.message||e));}).then(next);
  }
  return next().then(function(){
    var ids;
    A3D_PDF.busy='';
    if(A3D_DOCS.active!==doc){a3dToast('Another project is open now: the Markup tab\'s work was not brought');return false;}
    if(!G.length){bimFileAsk('The Markup tab\'s work did not come over',bad.join('. ')+'. It is still kept as it was.',[{k:'cancel',label:'Close',pri:true}],function(){});return false;}
    ids=bimPdfSheets(G,function(){bimMaMark(done,1);});
    bad=bimMaSaid(T).concat(bad);
    a3dToast(bimMaMany(ids.length,'sheet','sheets')+' with '+bimMaMany(T.made,'markup','markups')+' to change as you like');
    if(bad.length)bimFileAsk('What came across, and what did not',bimMaMany(ids.length,'sheet','sheets')+' and '+bimMaMany(T.made,'markup','markups')+' came. '+bad.join('. ')+'. What they came from is kept as it was.',[{k:'cancel',label:'Close',pri:true}],function(){});
    return ids;
  },function(e){A3D_PDF.busy='';console.warn('[BIM] The Markup tab\'s work could not be brought over',e);a3dToast('The Markup tab\'s work could not be brought over: '+(e&&e.message||e));return false;});
}
function bimMaAsk(){
  var F=bimMaLeft(),doc=A3D_DOCS.active,n=F.length,N=F.slice(0,3).map(function(f){return f.name;}).join(', ')+(n>3?' and '+(n-3)+' more':''),l=F.filter(function(f){return f.lost;}).length,t;
  t=l===n?'This browser kept '+bimMaMany(n,'marked-up PDF','marked-up PDFs')+' from the Markup tab that '+(n===1?'was':'were')+' never saved: '+N+'. Bring '+(n===1?'it':'them')+' into the project that is open now?'
    :'This project has '+bimMaMany(n-l,'marked-up PDF','marked-up PDFs')+' from the Markup tab'+(l?', and this browser kept '+l+' that '+(l===1?'was':'were')+' never saved':'')+': '+N+'.';
  bimFileAsk('Bring your Markup work onto your sheets?',t+' Each page becomes a sheet, with its markups ready to change. What it comes from stays as it is. It is also under + Layout, whenever you like.',
    [{k:'yes',label:'Bring it',pri:true}].concat(l<n?[{k:'save',label:n-l===1?'Save the PDF':'Save the PDFs'}]:[],[{k:'cancel',label:'Not now'}]),function(k){
      if(A3D_DOCS.active!==doc)return;
      if(k==='yes'){bimMaBring();return;}
      if(k==='save')bimMaSave();
      bimMaMark(F,0);saveSoon();
    });
}
/* a project is on screen: asked once, when nothing else is being asked */
function bimMaLook(){
  var id=A3D_DOCS.active;
  if(A3D_MA.doc!==id){A3D_MA.doc=id;A3D_MA.tries=0;}
  clearTimeout(A3D_MA.t);
  if(!A3D_MA.lost){A3D_MA.lost=[];bimMlFind().then(function(L){A3D_MA.lost=L;if(L.length)bimMaLook();});}
  A3D_MA.t=setTimeout(function go(){
    var K,busy=A3D_SPILL.loading||bimStartShowing()||document.getElementById('a3d-filedlg')||document.getElementById('a3d-startw');
    if(A3D_DOCS.active!==id||A3D_TAB.readOnly||++A3D_MA.tries>600)return;
    if(!A3D_SPILL.loading&&!bimMaFiles().length&&!A3D_MA.lost.length)return;
    if(busy){A3D_MA.t=setTimeout(go,1000);return;}
    K=bimMlAnswers();
    if((bimMaFiles().length&&!(A3D.pres&&A3D.pres.mkx))||bimMaLost().some(function(f){return K[f.h]===undefined;}))bimMaAsk();
  },1200);
}
/* ---- a PDF somebody marked up, being added as sheets. -> a promise of its copy and markups, or null: as it is ---- */
function bimMaOffer(u,doc,L){
  return Promise.all(L.map(function(p){return doc.getPage(p).then(function(q){return q.getAnnotations();});})).then(function(A){
    if(!A.some(function(q){return q.some(function(a){return !a.inReplyTo&&/^(Text|Square|Circle|Polygon|PolyLine|Line|Ink|Highlight|FreeText|Stamp)$/.test(a.subtype);});}))return null;
    return bimMaRead(u,doc).then(function(R){
      var n=0;L.forEach(function(p){n+=R.M[p]?R.M[p].objs.length:0;});
      if(!n)return null;
      return new Promise(function(res){
        bimFileAsk('Make its markups yours to change?',bimMaMany(n,'mark on these pages','marks on these pages')+' can be moved, answered and changed here as your own are. The file itself stays as it is.',
          [{k:'yes',label:'Make them mine to change',pri:true},{k:'cancel',label:'Leave them in the page'}],function(k){res(k==='yes'?R:null);});
      });
    });
  })['catch'](function(e){console.warn('[BIM] The markups in a PDF could not be read one by one; they stay in its pages',e);return null;});
}
try{window.addEventListener('a3ddocs',bimMaLook);setTimeout(bimMaLook,0);}catch(eW){console.warn('[BIM] Work from the Markup tab will not be offered by itself',eW);}
export { bimMaBring, bimMaLeft, bimMaOffer, bimMaRead };
