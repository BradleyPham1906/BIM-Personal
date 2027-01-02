import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimWithPlotPass } from '../layers/plot-by-layers.js';
import { bimEsc } from '../layers/layer-manager.js';
import { A3D_CLB, bimClbClose, bimClbHtml, bimClbOpen } from '../site-analysis/climate-board.js';
import { bimShellDrawer, bimShellOverlay } from '../assets/library-drag.js';
import { bimShellSetTab } from '../ui/tool-palette.js';
import { saveSoon } from '../core/objects-save.js';
import { bimProjectLabel } from '../ui/project-tabs.js';
import { bimSheetViewRefresh } from './sheets.js';
import { bimSlideshowStart } from './present.js';
import {
  bimLayoutNew, bimLtMenuOpen, bimRenderLayoutTabs, bimSheetMove, bimSheetMoveNear
} from './layout-tabs.js';
import { bimLyNextNumber, bimLyNumberValid } from './layouts.js';
import { bimLoLayoutSvg, bimLoPrint } from './layout-open.js';
import { bimBoardKey, bimBoardKeyLabel, bimBoardLabel, bimBrdKeep, bimClbWhich } from './board-figures.js';
import { bimBrdDupBoard, bimBrdEdit, bimBrdNewUi } from './board-edit.js';
import { bimTsStylesValid } from './type-set.js';
import { bimPxBleedKeep, bimPxParentId } from './page-setup.js';
import { bimPgBoardPage, bimPgValid } from './page-sizes.js';
import { bimLvPrintNote } from './live-text.js';
import { bimLiveStaleItems } from './live-sources.js';
import { bimRptValid } from './report-build.js';
import { bimLprSmall } from './layout-print.js';
import { bimTbKeepAll } from './title-block.js';
import { bimRvKeepAll } from './revisions.js';
import { bimVlSetsValid } from './view-layers.js';
import { bimPuNo } from './page-punch.js';
import { bimMoKeep } from './markup-own.js';
import { bimIsKeepAll } from './issue-match.js';
import { bimMtSet } from './markup-tools.js';
import { bimPxParents, bimPxPick } from './page-parents.js';
import { bimFwMend, bimFwNow } from './type-flow-run.js';
import { bimPageReady } from './pdf-page.js';
import { bimMrKept } from './markup-read.js';
import { bimPdfPick } from './pdf-place.js';
import { bimMaBring, bimMaLeft } from './markup-across.js';
import { A3D_PRP, bimPresPanelRefresh, bimPresRename, refreshBrowser } from './presentation-panel.js';

  /* ================= __acad3dV162: the boards are pages of the set =================
     docs/research/research-one-analyze-boards.md. A board is a page of the presentation beside the
     sheets: in the Presentation panel with its thumbnail, in the main view, in Present and in Print
     set. Analyze fetches the data and links to it. A3D.pres keeps the boards in the set and the
     set's order; the sheets keep their order among themselves (the layout tabs), and a board its
     place among them. */
  /* a function, not a list: a project is read from storage early in the boot, before a list here
     would have been made */
  function bimBoards(){return [['climate','Climate and risk'],['zoning','Zoning and yield'],['access','Access and people']];}
  function bimBoardName(kind){var B=bimBoards(),i;for(i=0;i<B.length;i++)if(B[i][0]===kind)return B[i][1];return '';}
  /* the record as saved: one board of each kind, an order of ids */
  function bimPresValid(p){
    var out={boards:[],order:[]},seen={};
    if(p&&typeof p==='object'){
      if(Array.isArray(p.boards))p.boards.forEach(function(b){
        if(b&&typeof b==='object'&&bimBoardName(b.kind)&&!seen[b.kind]){seen[b.kind]=1;out.boards.push(bimBrdKeep({id:'board-'+b.kind,kind:b.kind},b));}   /* __acad3dV172b: its list, if it has one */
        else if(b&&typeof b==='object'&&b.kind==='custom'&&typeof b.id==='string'&&/^board-c\d{1,6}$/.test(b.id)&&!seen[b.id]){seen[b.id]=1;out.boards.push(bimBrdKeep({id:b.id,kind:'custom'},b));}   /* a board of one's own */
      });
      if(Array.isArray(p.order))out.order=p.order.filter(function(x){return typeof x==='string';});
      if(p.styles){var Ts=bimTsStylesValid(p.styles);if(Ts)out.styles=Ts;}   /* __acad3dV418: the set's text styles */
      if(p.tb){var Tb=bimTbKeepAll(p.tb);if(Tb)out.tb=Tb;}   /* __acad3dV419: its title blocks and their fields */
      if(p.rv){var Rv=bimRvKeepAll(p.rv);if(Rv)out.rv=Rv;}   /* __acad3dV422: its revisions */
      if(p.ls){var Ls=bimVlSetsValid(p.ls);if(Ls)out.ls=Ls;}   /* __acad3dV420: layers for a view, by name */
      if(Array.isArray(p.mp)){   /* __acad3dV423: its parent pages, and the bleed it prints with */
        out.mp=p.mp.filter(function(b){if(!b||!bimPxParentId(b.id)||seen[b.id])return false;seen[b.id]=1;return true;}).slice(0,50).map(function(b){
          return bimBrdKeep({id:b.id,kind:'custom'},{name:b.name,pf:b.pf,drawing:true,figs:[],objs:(Array.isArray(b.objs)?b.objs:[]).filter(function(n){return n&&n.t!=='tblock'&&n.t!=='revs';}),lay:b.lay,page:bimPgValid(b.page)||{key:'iso-A3',o:'l'},mg:b.mg,gc:b.gc,gd:b.gd});
        });
        if(!out.mp.length)delete out.mp;else if(out.mp.some(function(b){return b.id===p.mpd;}))out.mpd=p.mpd;
      }
      if(p.bl){var Bl=bimPxBleedKeep(p.bl);if(Bl)out.bl=Bl;}
      if(p.mkx){var Mx=bimMrKept(p.mkx);if(Mx)out.mkx=Mx;}   /* __acad3dV425: the Markup tab's files that were brought, or not now */
      if(p.mt){var Mt=bimMtSet(p.mt);if(Mt.length)out.mt=Mt;}   /* __acad3dV428: the project's own markup tools */
      if(p.is){var Is=bimIsKeepAll(p.is);if(Is)out.is=Is;}   /* __acad3dV432: what was issued */
      if(p.ml){var Ml=bimMoKeep(p.ml);if(Ml)out.ml=Ml;}   /* __acad3dV429: its own columns and statuses for markups */
      if(bimPuNo(p.pun))out.pun=p.pun;   /* __acad3dV427: the highest number the punch list has given */
      if(p.mkoff===true)out.mkoff=true;   /* __acad3dV421: markups left out of Present and print */
      if(p.report){var Rp=bimRptValid(p.report);if(Rp)out.report=Rp;}   /* __acad3dV178: the report, kept */
    }
    return out;
  }
  function bimPresData(){
    if(!A3D.pres||typeof A3D.pres!=='object'||!Array.isArray(A3D.pres.boards)||!Array.isArray(A3D.pres.order))A3D.pres=bimPresValid(A3D.pres);
    if(A3D.pres.boards.some(function(b){return !b.num;}))bimLyGiveNums(A3D.pres);   /* __acad3dV175c */
    return A3D.pres;
  }
  /* __acad3dV175c (D5, D6): every layout is numbered in one series. A board without a number (each made before
     V175c, and each new one) is given the next, after the sheets', in the set's order. Kept with the board from
     then on; not an undo step, since nothing the owner made changes */
  function bimLyNumbers(){
    var L=A3D.sheets.map(function(s){return String(s.number==null?'':s.number);});
    (A3D.pres&&Array.isArray(A3D.pres.boards)?A3D.pres.boards:[]).forEach(function(b){if(b.num)L.push(b.num);});
    return L;
  }
  function bimLyGiveNums(P){
    var by={},seen={},list=[];
    P.boards.forEach(function(b){by[b.id]=b;});
    P.order.forEach(function(id){if(by[id]&&!seen[id]){seen[id]=1;list.push(by[id]);}});
    P.boards.forEach(function(b){if(!seen[b.id])list.push(b);});
    list.forEach(function(b){if(!b.num)b.num=bimLyNextNumber(bimLyNumbers(),'A');});
  }
  /* a board's number, from its page in Presentation or its tab. One undo step; a number that is not good, or the same, changes nothing */
  function bimBoardSetNum(id,v){
    var b=bimBoardById(id),n=bimLyNumberValid(v);
    if(!b){a3dToast('That board is no longer in the set');return false;}
    if(!n){if(String(v||'').trim())a3dToast('A number is letters, digits, spaces, dots, dashes and underscores, 12 at most');return false;}
    if(n===b.num)return false;
    pushUndo();
    b.num=n;
    saveSoon();bimRenderLayoutTabs();
    return true;
  }
  /* the set as layouts, for the tabs and the panel: [{t, id, num, name}] */
  function bimLyEntries(){
    return bimPresSeq().map(function(e){
      return e.t==='board'?{t:'board',id:e.id,num:e.b.num||'',name:bimBoardLabel(e.b)}:{t:'sheet',id:e.id,num:String(e.s.number==null?'':e.s.number),name:String(e.s.name==null?'':e.s.name)};
    });
  }
  /* + Layout (D5): a drawing sheet, a blank board, or a site analysis board */
  function bimLayoutAddMenu(x,y){
    bimLtMenuOpen(x,y,[['Drawing sheet','sheet'],['Pages of a PDF\u2026','pdf'],['Board','new']].concat(bimMaLeft().length?[['Work from the Markup tab','mktab']]:[],['-']).concat(bimBoards().map(function(k){return [k[1]+' board'+(bimBoardById('board-'+k[0])?' (in the set)':''),k[0]];})),
      function(k){if(k==='sheet')bimLayoutNew();else if(k==='pdf')bimPdfPick('sheets');else if(k==='mktab')bimMaBring();else if(k==='new')bimBrdNewUi();else bimBoardShow(k);});
    return true;
  }
  function bimBoardById(id){var B=bimPxParentId(id)?bimPxParents():bimPresData().boards,i;for(i=0;i<B.length;i++)if(B[i].id===id)return B[i];return null;}
  /* the set in its order, [{t:'sheet',id,s} or {t:'board',id,b}]: each place the order gives a sheet
     is filled by the sheets in their own order; a sheet the order does not have yet comes last */
  function bimPresSeq(){
    var P=bimPresData(),B={},S={},used={},out=[],sh=A3D.sheets,i,id,k=0;
    P.boards.forEach(function(b){B[b.id]=b;});
    sh.forEach(function(s){S[s.id]=1;});
    for(i=0;i<P.order.length;i++){
      id=P.order[i];
      if(used[id])continue;
      if(B[id]){used[id]=1;out.push({t:'board',id:id,b:B[id]});}
      else if(S[id]){used[id]=1;out.push(null);}
    }
    for(i=0;i<out.length;i++)if(out[i]===null){out[i]={t:'sheet',id:sh[k].id,s:sh[k]};k++;}
    for(;k<sh.length;k++)out.push({t:'sheet',id:sh[k].id,s:sh[k]});
    P.boards.forEach(function(b){if(!used[b.id])out.push({t:'board',id:b.id,b:b});});
    return out;
  }
  function bimPresIndex(id){var Q=bimPresSeq(),i;for(i=0;i<Q.length;i++)if(Q[i].id===id)return i;return -1;}
  /* a new order for the set, as its ids: the sheets take the order they have in it. One undo step. */
  function bimPresSetOrder(Q){
    var S={},ord;
    A3D.sheets.forEach(function(s){S[s.id]=s;});
    ord=Q.filter(function(id){return S[id];}).map(function(id){return S[id];});
    if(ord.length!==A3D.sheets.length){console.warn('[BIM] A new order for the set left a sheet out; nothing was moved');return false;}
    pushUndo();
    A3D.sheets.length=0;ord.forEach(function(s){A3D.sheets.push(s);});
    bimPresData().order=Q.slice();
    refreshBrowser();bimSheetViewRefresh();saveSoon();bimPresPanelRefresh();
    return true;
  }
  /* dropped on a page, above or below its middle; with no board in the set, a sheet's move as ever */
  function bimPresMoveNear(id,targetId,after){
    if(!bimPresData().boards.length)return bimSheetMoveNear(id,targetId,after);
    var Q=bimPresSeq().map(function(e){return e.id;}),from=Q.indexOf(id),to=Q.indexOf(targetId);
    if(from<0||to<0)return false;
    if(after)to++;
    if(from<to)to--;
    if(to===from)return true;
    Q.splice(to,0,Q.splice(from,1)[0]);
    return bimPresSetOrder(Q);
  }
  /* a page one place earlier (-1) or later (+1) in the set */
  function bimPresStep(id,d){
    var Q=bimPresSeq().map(function(e){return e.id;}),i=Q.indexOf(id),j=i+d;
    if(i<0||j<0||j>=Q.length)return false;
    if(!bimPresData().boards.length)return bimSheetMove(id,j);
    Q.splice(j,0,Q.splice(i,1)[0]);
    return bimPresSetOrder(Q);
  }
  /* a board into the set, as its last page: one undo step; one of each kind */
  function bimBoardAdd(kind){
    if(!bimBoardName(kind)){a3dToast('There is no such board');return null;}
    var id='board-'+kind,P;
    if(bimBoardById(id))return id;
    pushUndo();
    P=bimPresData();
    P.order=bimPresSeq().map(function(e){return e.id;});
    P.boards.push({id:id,kind:kind});
    P.order.push(id);
    saveSoon();bimPresPanelRefresh();
    return id;
  }
  /* out of the set: one undo step. Its data stays in Analyze. */
  function bimBoardRemove(id){
    var b=bimBoardById(id),P,was;
    if(!b)return false;
    pushUndo();
    was=bimFwNow();   /* __acad3dV423: the text of a page that goes */
    P=bimPresData();
    P.order=bimPresSeq().map(function(e){return e.id;}).filter(function(x){return x!==id;});
    P.boards=P.boards.filter(function(x){return x.id!==id;});
    bimFwMend(was);
    if(A3D_CLB.open&&(b.kind==='custom'?A3D_CLB.cid===b.id:A3D_CLB.kind===b.kind))bimClbClose();   /* __acad3dV172b */
    saveSoon();bimPresPanelRefresh();
    a3dToast(b.kind==='custom'?bimBoardLabel(b)+' is deleted; Ctrl+Z brings it back':bimBoardName(b.kind)+' is out of the set; its data stays in Analyze');
    return true;
  }
  /* a board's page in the main view, the panels beside it; on a phone or a tablet the drawer makes
     way for it */
  function bimPresOpenBoard(id){
    var b=bimBoardById(id);
    if(!b){a3dToast('That board is no longer in the set');return false;}
    bimClbOpen(bimBoardKey(b));   /* __acad3dV172b */
    if(bimShellOverlay())bimShellDrawer(false);
    return true;
  }
  /* from Analyze, or a command: the board in the set if it is not, open, and its page shown in
     Presentation */
  function bimBoardShow(kind){
    if(!bimBoardName(kind)){a3dToast('There is no such board');return false;}
    var had=!!bimBoardById('board-'+kind),id=bimBoardAdd(kind);
    if(!id)return false;
    bimShellSetTab('presentation');
    if(!bimPresOpenBoard(id))return false;
    if(!had)a3dToast(bimBoardName(kind)+' is page '+(bimPresIndex(id)+1)+' of the set, in Presentation: it presents and prints with the sheets');
    return true;
  }
  function bimBoardMenu(btn){
    var r=btn.getBoundingClientRect();
    bimLtMenuOpen(r.left,r.bottom+4,bimBoards().map(function(x){return [x[1]+(bimBoardById('board-'+x[0])?' (in the set)':''),x[0]];}).concat(['-',['New board','new']]),   /* __acad3dV172b: a board of one's own */
      function(k){if(k==='new')bimBrdNewUi();else bimBoardShow(k);});
    return true;
  }
  function bimBoardMenuItems(id){
    var i=bimPresIndex(id),n=bimPresSeq().length,b=bimBoardById(id),c=!!(b&&b.kind==='custom'),it=[['Present from this page','present'],'-',['Open','open'],['Edit','edit'],['Print…','print'],['Number…','renum']].concat(b&&b.drawing&&bimPgBoardPage(b)?[['Parent page\u2026','par']]:[]);   /* __acad3dV389: numbered in the panel, where the pages are */   /* __acad3dV172b: Edit, Duplicate */
    if(i>0||i<n-1)it.push('-');
    if(i>0)it.push(['Move up','earlier']);
    if(i>=0&&i<n-1)it.push(['Move down','later']);
    it.push('-',[c?'Duplicate':'Duplicate as a new board','dup'],'-',[c?'Delete the board':'Remove from the set','remove',true]);
    return it;
  }
  function bimBoardMenuDo(a,id){
    var b=bimBoardById(id);
    if(!b)return false;
    if(a==='present')return bimSlideshowStart(id);
    if(a==='open')return bimPresOpenBoard(id);
    if(a==='edit')return bimPresOpenBoard(id)&&bimBrdEdit(true);   /* __acad3dV172b */
    if(a==='renum')return bimPresRename(id);
    if(a==='par'){setTimeout(function(){var e=document.querySelector('[data-prpitem="'+id+'"]'),r=e?e.getBoundingClientRect():{left:60,top:120};bimPxPick(id,r.left+40,r.top+30);},0);return true;}   /* __acad3dV423: after this menu has closed */
    if(a==='dup')return !!bimBrdDupBoard(id);
    if(a==='print')return bimClbPrint(bimBoardKey(b));
    if(a==='earlier'||a==='later')return bimPresStep(id,a==='earlier'?-1:1);
    if(a==='remove')return bimBoardRemove(id);
    return false;
  }
  /* a board's markup for a kind, drawn for a phone or not, whatever is open */
  function bimBoardHtmlFor(kind,narrow){
    var k=A3D_CLB.kind,n=A3D_CLB.narrow,c=A3D_CLB.cid,o=A3D_CLB.other,B=bimBoardById(kind),h;   /* __acad3dV172b: a board of one's own by its id; nothing of Edit */
    if(B&&B.kind==='custom'){A3D_CLB.kind='custom';A3D_CLB.cid=B.id;}else A3D_CLB.kind=kind;
    A3D_CLB.narrow=!!narrow;A3D_CLB.other=true;
    try{h=bimClbHtml();}finally{A3D_CLB.kind=k;A3D_CLB.narrow=n;A3D_CLB.cid=c;A3D_CLB.other=o;}
    return h;
  }
  /* as it prints: wide, on paper */
  /* __acad3dV174a: built in a plot pass, so a board's objects on a layer set not to plot are left off, as the model's are */
  function bimBoardPrintHtml(kind){return '<div class="a3d-clb prt w-l">'+bimWithPlotPass(A3D.presentMode,function(){return bimBoardHtmlFor(kind,false);})+'</div>';}
  /* the boards' own style rules, out of this page's style sheet, for a print window or a thumbnail */
  var A3D_CLB_CSS='';
  function bimClbCss(){
    if(A3D_CLB_CSS)return A3D_CLB_CSS;
    var re=/a3d-(clb|acc-|zn-)/,out=[],i;
    function take(L){
      var s='',k,r,inner;
      for(k=0;k<L.length;k++){
        r=L[k];
        if(typeof r.selectorText==='string'){if(re.test(r.selectorText))s+=r.cssText;}
        else if(r.cssRules&&r.cssRules.length){inner=take(r.cssRules);if(inner)s+=r.cssText.slice(0,r.cssText.indexOf('{'))+'{'+inner+'}';}
      }
      return s;
    }
    for(i=0;i<document.styleSheets.length;i++){
      try{out.push(take(document.styleSheets[i].cssRules||[]));}
      catch(eC){console.warn('[BIM] A style sheet could not be read for the boards',eC);}
    }
    A3D_CLB_CSS=out.join('');
    return A3D_CLB_CSS;
  }
  /* a board alone, in a print window: A3 landscape, as Print set prints it */
  function bimClbPrint(kind){
    if(!bimBoardName(kind)&&!bimBoardById(kind))kind=bimClbWhich();   /* __acad3dV172b */
    var bL=bimBoardById(kind);if(bL&&bL.drawing&&bimLoPrint(bL))return true;   /* __acad3dV175c: a drawing layout prints as one vector page */
    var w=window.open('','_blank');
    if(!w){a3dToast('The print window was blocked -- allow pop-ups for this page and try again');return false;}
    bimPageReady(function(){   /* __acad3dV174a: its images loaded first */
    try{
      var bB=bimBoardById(kind)||bimBoardById('board-'+kind),bpg=bB&&bB.objs?bimPgBoardPage(bB):null;   /* __acad3dV174c: its own page size */
      w.document.write('<html><head><title>'+bimEsc(bimProjectLabel()+' - '+bimBoardKeyLabel(kind))+'</title><style>'+bimClbCss()+
        (bpg?'@page{size:'+bpg.w+'mm '+bpg.h+'mm;margin:0}':'@page{size:420mm 297mm;margin:10mm}')+'body{margin:0;background:#fff}</style></head><body>'+bimBoardPrintHtml(kind)+
        '<script>window.onload=function(){window.focus();window.print();};<\/script></body></html>');
      w.document.close();
    }catch(eW){console.warn('[BIM] The board could not be put in the print window',eW);a3dToast('The board could not be printed -- see the console');return;}
    a3dToast('Printing '+bimBoardKeyLabel(kind)+' -- Save as PDF in the print dialog makes a PDF');
    var lvNote=bimLvPrintNote(bimLiveStaleItems(bimBoardById(kind)||bimBoardById('board-'+kind)));   /* __acad3dV175a (D4) */
    if(lvNote)a3dToast(lvNote);
    });
    return true;
  }
  /* a board's thumbnail: the board as it prints, written into its frame when the model has moved
     and the board's markup with it */
  /* a page's picture changed: the new one put in once its pictures are ready to be shown */
  function bimPresThumbSwap(doc,html){
    var t=doc.createElement('div'),L=[];
    t.innerHTML=html;doc.__prpHtml=html;
    [].forEach.call(t.querySelectorAll('img,image'),function(e){
      var u=e.getAttribute('src')||e.getAttribute('href'),i=new Image();
      if(!u||!i.decode)return;
      i.src=u;L.push(i.decode().catch(function(){}));   /* one that cannot be shown leaves its place empty, as it would have */
    });
    Promise.all(L).then(function(){
      if(doc.__prpHtml!==html||!doc.body)return;   /* a newer one is on its way */
      doc.body.textContent='';
      while(t.firstChild)doc.body.appendChild(t.firstChild);
    });
  }
  function bimPresBoardThumb(b,doc,key){
    try{
      var T=A3D_PRP.bthumbs[b.id],r;
      if(!T||T.key!==key){
        r=b.drawing?bimLprSmall(function(){return bimLoLayoutSvg(b,'technical');}):null;   /* __acad3dV390: a sheet is its whole page, whatever its shape */
        T=A3D_PRP.bthumbs[b.id]={key:key,html:r&&r.svg?'<style>body{background:#c9ccd1}body>svg{display:block;width:1280px;height:905px}</style>'+r.svg:bimBoardPrintHtml(bimBoardKey(b))};
      }
      if(doc.__prpHtml&&doc.__prpHtml!==T.html&&doc.body)bimPresThumbSwap(doc,T.html);   /* __acad3dV418: never blank between two */
      else if(doc.__prpHtml!==T.html){
        doc.open();
        doc.write('<!doctype html><html><head><meta charset="utf-8"><style>'+bimClbCss()+
          'html,body{margin:0;overflow:hidden;background:#fff}.a3d-clb.prt .a3d-clb-page{padding:28px 32px}.a3d-clb.prt .a3d-clb-arr{zoom:.86364}</style></head><body>'+T.html+'</body></html>');
        doc.close();
        doc.__prpHtml=T.html;
      }
    }catch(eT){
      console.warn('[BIM] The thumbnail of the '+bimBoardLabel(b)+' board could not be drawn',eT);
      a3dToast('A board thumbnail could not be drawn -- see the console');
    }
    doc.__prpKey=key;   /* drawn or failed, not tried again until the model moves */
  }
export {
  bimBoardAdd, bimBoardById, bimBoardHtmlFor, bimBoardMenu, bimBoardMenuDo, bimBoardMenuItems, bimBoardName,
  bimBoardPrintHtml, bimBoardRemove, bimBoardSetNum, bimBoardShow, bimClbCss, bimClbPrint, bimLayoutAddMenu,
  bimLyEntries, bimLyNumbers, bimPresBoardThumb, bimPresData, bimPresIndex, bimPresMoveNear, bimPresOpenBoard,
  bimPresSeq, bimPresStep, bimPresValid
};
