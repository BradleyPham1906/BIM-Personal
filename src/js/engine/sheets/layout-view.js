import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimSyncStatusHint } from '../drawing/plan-mode-sketch.js';
import { bimFileStem } from '../io/project-file.js';
import { A3D_CLB, bimClbE, bimClbEl, bimClbOpen } from '../site-analysis/climate-board.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimSheetOnScreen } from './present.js';
import { bimNextScale, bimOpenTitleBlockDlg } from './viewports.js';
import { bimLtMenuOpen } from './layout-tabs.js';
import { bimLoDrawKinds, bimLoLayoutSvg } from './layout-open.js';
import { bimBrdEditing, bimBrdRec } from './board-figures.js';
import { bimBrdCatalogue } from './board-edit.js';
import { bimBobFind } from './board-objects.js';
import { bimPgBoardPage } from './page-sizes.js';
import { A3D_TS } from './type-draw.js';
import { bimBdsHtml } from './board-design.js';
import { A3D_BMAP } from './board-map.js';
import {
  A3D_BDE, bimBdeCommit, bimBdeDrawDo, bimBdeDrawKinds, bimBdePickable, bimBdeSelect, bimBdeWork
} from './board-design-edit.js';
import { bimBdePageDlg } from './board-design-tools.js';
import { BIM_LDR_TOOLS, bimLdrFit, bimLdrIn, bimLdrScale, bimLdrZoom } from './layout-draw.js';
import { bimLdrTool } from './layout-draw-run.js';
import { bimLdrOverlay } from './layout-point.js';
import { bimVd3d } from './views-panel.js';
import { A3D_TBE, bimTbeBar, bimTbeCheck, bimTbeOn } from './title-block-edit.js';
import { bimMkRow, bimMkRowBtn, bimMkRowGo, bimMkShapes } from './page-markup-run.js';
import { bimMeMenu } from './measure-run.js';
import { bimMlDim, bimMlSoon } from './markup-table-run.js';
import { bimPxDone, bimPxIs } from './page-parents.js';
import { A3D_PXG, bimPxAddNumber, bimPxRulers, bimPxView, bimPxViewSet } from './page-guides.js';
import { A3D_FW } from './type-flow-run.js';
import { bimPageReady } from './pdf-page.js';
import { bimPdfPick } from './pdf-place.js';
import { bimPsExport } from './pdf-set.js';
import { bimRpGo } from '../ui/right-tabs-run.js';

/* layout-view.js -- a sheet on the screen (docs/work-orders/v390/SPEC.md): the paper on a plain ground, its row of tools, zoom and pan of the
   paper, and the view inside a viewport moved and scaled. The tools themselves are layout-draw-run.js.
   On screen the paper is k = 96/25.4 px to the millimetre, times z. x and y are where its corner stands in the stage, px. */
var A3D_LDR={tool:'select',last:null,pts:[],at:null,snap:null,typed:'',word:'',say:'',down:null,drag:null,grip:null,box:null,pan:null,touch:{},space:false,
  z:1,x:0,y:0,fit:true,id:null,vp:null,pend:null,timer:0,sharp:0,cache:null,edit:null};
function bimLdrK(){return 96/25.4;}
/* a drawing layout is open to draw on */
function bimLdrOn(){var B=A3D_CLB.open&&bimBrdEditing()&&A3D_CLB.kind==='custom'?bimBrdRec():null;return !!(B&&B.drawing&&bimPgBoardPage(B));}
function bimLdrStage(){var b=bimClbEl();return b&&b.querySelector('.a3d-ldr-stage');}
function bimLdrPaper(){var s=bimLdrStage();return s&&s.querySelector('.a3d-clb-dsn');}
function bimLdrPage(){return bimPgBoardPage(bimBrdRec());}

/* ---- the page and its row of tools ---- */
var BIM_LDR_ICONS={select:'M5 3l13 8-6 1.5L9 19z',line:'M4 20L20 4M3 19h3v3H3zM18 3h3v3h-3z',pline:'M3 19l5-12 6 9 7-12',rect:'M4 6h16v12H4z',circle:'M12 4a8 8 0 1 0 .01 0M12 11.5v1',
  arrow:'M5 19L18 6M18 13V6h-7',text:'M5 6V4h14v2M12 4v16M9 20h6',tframe:'M4 4h16v16H4zM8 9V8h8v1M12 8v8M10.5 16h3',dim:'M4 5v14M20 5v14M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3',map:'M3 5h18v14H3zM7 15l3-5 3 4 2-2 2 3z',smark:'M12 4a8 8 0 1 0 .01 0M4 12h16M11.5 7.5h1M11.5 16.5h1'};
function bimLdrIcon(k){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+BIM_LDR_ICONS[k]+'"/></svg>';}
function bimLdrBar(B){
  var E=B.tbed?bimTbeBar():null,h='<div class="a3d-clb-bar a3d-ldr-bar">'+(E?E[0]:'<input type="text" class="a3d-clb-name" data-brdname="1" maxlength="80" value="'+bimClbE(B.name||'')+'" aria-label="The sheet\'s name" title="The sheet\'s name">'+
    '<span class="a3d-ldr-num">'+bimClbE(bimPxIs(B)?'Parent '+B.pf:B.num||'')+'</span>')+'<div class="a3d-ldr-tools" role="toolbar" aria-label="Draw on the sheet">';
  BIM_LDR_TOOLS.forEach(function(t){
    if(E&&(t[0]==='dim'||t[0]==='map'||t[0]==='smark'))return;   /* __acad3dV419: not in a title block */
    h+='<button type="button" data-ldr="t:'+t[0]+'" aria-pressed="'+(A3D_LDR.tool===t[0])+'" title="'+t[1]+(t[2].length?' ('+t[2][0]+', then Enter)':'')+'">'+bimLdrIcon(t[0])+'<span>'+t[1]+'</span></button>';
  });
  return h+(E?E[1]:'<span class="a3d-ldr-end">'+bimMkRowBtn()+'<button type="button" class="tx" data-brd="draw" aria-haspopup="menu" title="Schedules, north arrow, scale bar, legend, pictures, page and exports">More</button></span>')+'</div>'+
    '<div class="a3d-ldr-zoom"><button type="button" class="tx" data-ldr="fit" title="The whole sheet in view">Fit</button><button type="button" data-ldr="out" aria-label="Zoom out">\u2212</button>'+
    '<span id="a3d-ldr-pc"></span><button type="button" data-ldr="in" aria-label="Zoom in">+</button></div>'+
    (E?E[2]:bimPxIs(B)?'<button type="button" class="a3d-clb-btn pri" data-ldr="pxdone" title="Back to the sheet">Done</button>':'<button type="button" class="a3d-clb-btn" data-clb="print">Print</button><button type="button" class="a3d-clb-btn" data-clb="close" aria-label="Close the sheet">Close</button>')+'</div>';
}
function bimLdrHtml(B){
  var ctx={edit:true,narrow:false,caps:{},no:0,B:B};
  return '<div class="a3d-ldr">'+bimLdrBar(B)+(B.tbed?'':bimMkRow())+'<div class="a3d-ldr-stage"><div class="a3d-ldr-pan">'+bimBdsHtml(B,B.figs||[],ctx)+'</div><div class="a3d-ldr-tip" hidden></div></div>'+
    '<button type="button" class="a3d-clb-btn a3d-ldr-pr" data-ldr="props">Properties</button></div>';   /* __acad3dV420: on a phone, the way to what is selected */
}
/* after the page is drawn, each time: where it stood, or fitted when it is another sheet */
function bimLdrAfter(b){
  var S,d,o;
  if(!bimLdrOn()){
    if(A3D_LDR.id){A3D_LDR.id=null;bimLdrReset();A3D_BMAP.f=1;A3D_TS.page='';A3D_TS.at=null;refreshProps();}
    bimLdrFoot();return;
  }
  if(A3D_LDR.id!==A3D_CLB.cid){bimLdrReset();A3D_LDR.id=A3D_CLB.cid;A3D_LDR.fit=true;A3D_BMAP.f=1;}
  A3D_LDR.cache=null;A3D_LDR.drag=null;
  if(bimTbeCheck()){bimClbOpen();bimBdeSelect([]);return;}   /* __acad3dV419 */
  S=b.querySelector('.a3d-ldr-stage');d=bimLdrPaper();
  if(!S||!d)return;
  o=document.createElementNS('http://www.w3.org/2000/svg','svg');o.setAttribute('class','a3d-ldr-ov');o.setAttribute('aria-hidden','true');
  d.appendChild(o);
  d.setAttribute('aria-label','The sheet: pick a tool to draw, or click something to change it');
  bimLdrPlace();bimLdrFoot();bimLdrOverlay();
  if(A3D_FW.load&&A3D_LDR.tool==='select')bimLdrTool('tframe',true);   /* __acad3dV423: a text in hand goes with one to the next sheet */
  o=[A3D_LDR.id,bimLdrPage().label,bimBrdRec().num,bimBrdRec().name,bimTbeOn()].join('|');   /* __acad3dV418: the panel says which page this is */
  if(o!==A3D_TS.page){A3D_TS.page=o;if(!A3D_BDE.sel.length)refreshProps();}
}
function bimLdrReset(){
  var P=A3D_LDR;
  P.tool='select';P.last=null;P.pts=[];P.at=null;P.snap=null;P.typed='';P.word='';P.say='';P.down=P.drag=P.grip=P.box=P.pan=P.vp=P.pend=P.cache=P.edit=null;P.touch={};P.space=false;
  clearTimeout(P.timer);
  A3D_TBE.id=null;A3D_TBE.rec=null;   /* __acad3dV419 */
}
/* the model's level, coordinates and navigation step aside at the foot, as on a plain sheet */
function bimLdrFoot(){
  var f=document.getElementById('a3d-statusbar');
  if(f)f.classList.toggle('a3d-onsheet',bimSheetOnScreen()||bimLdrOn());
  document.body.classList.toggle('a3d-drafting',bimLdrOn());
  bimMlDim();bimMlSoon();   /* __acad3dV429 */
  bimSyncStatusHint();
}
/* ---- the paper in the stage ---- */
function bimLdrPlace(){
  var P=A3D_LDR,S=bimLdrStage(),d=bimLdrPaper(),pg=bimLdrPage(),p,e,k=bimLdrK();
  if(!S||!d||!pg)return;
  if(P.fit&&S.clientWidth>40){P.z=bimLdrFit(S.clientWidth,S.clientHeight,pg.w,pg.h,k,S.clientWidth<600?10:26);P.x=(S.clientWidth-pg.w*k*P.z)/2;P.y=(S.clientHeight-pg.h*k*P.z)/2;}
  p=d.parentNode;p.style.left=Math.round(P.x)+'px';p.style.top=Math.round(P.y)+'px';
  d.style.setProperty('--z',P.z.toFixed(5));
  e=document.getElementById('a3d-ldr-pc');if(e)e.textContent=Math.round(P.z*100)+'%';
  bimPxRulers();   /* __acad3dV423 */
  bimLdrSharp();
}
/* looked at close up, the views are drawn finer, once the zoom has settled */
function bimLdrSharp(){
  var f=A3D_LDR.z>2.4?4:A3D_LDR.z>1.2?2:1;
  clearTimeout(A3D_LDR.sharp);
  if(f<=A3D_BMAP.f)return;
  A3D_LDR.sharp=setTimeout(function(){if(bimLdrOn()&&!A3D_LDR.drag&&!A3D_LDR.pend&&!A3D_LDR.edit){A3D_BMAP.f=f;bimClbOpen();}},400);
}
function bimLdrZoomAt(f,cx,cy){
  var P=A3D_LDR,S=bimLdrStage(),r,z,pg=bimLdrPage(),k=bimLdrK();
  if(!S||!pg)return;
  r=S.getBoundingClientRect();cx=cx===undefined?r.width/2:cx-r.left;cy=cy===undefined?r.height/2:cy-r.top;
  z=bimLdrZoom(P.z,f,bimLdrFit(r.width,r.height,pg.w,pg.h,k,26));
  P.x=cx-(cx-P.x)*z/P.z;P.y=cy-(cy-P.y)*z/P.z;P.z=z;P.fit=false;
  bimLdrPlace();bimLdrOverlay();
}
/* __acad3dV419: a part of the paper, large in the stage */
function bimLdrLook(b){
  var P=A3D_LDR,S=bimLdrStage(),k=bimLdrK();
  if(!S||S.clientWidth<40)return;
  P.z=Math.max(0.1,Math.min(6,S.clientWidth*0.86/(b.w*k),S.clientHeight*0.8/(b.h*k)));P.fit=false;
  P.x=S.clientWidth/2-(b.x+b.w/2)*k*P.z;P.y=S.clientHeight/2-(b.y+b.h/2)*k*P.z;
  bimLdrPlace();bimLdrOverlay();
}
function bimLdrFitNow(){A3D_LDR.fit=true;bimLdrPlace();bimLdrOverlay();}
/* where the pointer is on the paper, mm */
function bimLdrMm(ev){var r=bimLdrStage().getBoundingClientRect(),q=A3D_LDR.z*bimLdrK();return [(ev.clientX-r.left-A3D_LDR.x)/q,(ev.clientY-r.top-A3D_LDR.y)/q];}
function bimLdrPx(){return 1/(A3D_LDR.z*bimLdrK());}   /* a screen pixel in mm */
/* the window or a panel beside it changed size */
function bimLdrResize(){
  var S=bimLdrStage(),P=A3D_LDR,pg;
  if(!S||!bimLdrOn())return;
  if(!P.fit){pg=bimLdrPage();P.x=Math.min(S.clientWidth-40,Math.max(40-pg.w*P.z*bimLdrK(),P.x));P.y=Math.min(S.clientHeight-40,Math.max(40-pg.h*P.z*bimLdrK(),P.y));}
  bimLdrPlace();bimLdrOverlay();
}

/* ---- inside a viewport: its view moved and scaled. What a run of the wheel or a drag does is shown at once and kept as one undo step ---- */
function bimLdrFrame(id){var W=bimBdeWork(),f=W&&bimBobFind(W.objs,id);return f&&f.n.t==='map'?f.n:null;}
function bimLdrEnter(id){
  var F=bimLdrFrame(id);
  if(!F)return false;
  if(bimVd3d(F.src,A3D.views)){a3dToast('A 3D view is a picture: go to the view, turn it, and save it again');return false;}   /* __acad3dV394 */
  if(!bimBdePickable(bimBdeWork(),id)){a3dToast('Its layer is locked');return false;}
  bimLdrTool('select');bimBdeSelect([]);
  A3D_LDR.vp=id;bimLdrOverlay();bimSyncStatusHint();
  return true;
}
function bimLdrLeave(){
  if(!A3D_LDR.vp)return false;
  bimLdrKeepView();A3D_LDR.vp=null;bimLdrOverlay();bimSyncStatusHint();
  return true;
}
function bimLdrViewNow(F){var p=A3D_LDR.pend;return p&&p.id===F.id?{id:F.id,t:'map',src:F.src,x:F.x,y:F.y,w:F.w,h:F.h,den:p.den,px:p.px,py:p.py}:F;}
function bimLdrViewShow(F,V){
  var d=bimLdrPaper(),im=d&&d.querySelector('[data-bde="'+F.id+'"] img'),s=F.den/V.den,k=bimLdrK()*1000/V.den;
  A3D_LDR.pend={id:F.id,den:V.den,px:V.px,py:V.py};
  if(im)im.style.transform='translate('+(((F.px||0)-V.px)*k)+'px,'+((V.py-(F.py||0))*k)+'px) scale('+s+')';
  bimLdrOverlay();bimSyncStatusHint();
  clearTimeout(A3D_LDR.timer);
}
function bimLdrKeepView(){
  var p=A3D_LDR.pend,W,f;
  clearTimeout(A3D_LDR.timer);
  if(!p)return;
  A3D_LDR.pend=null;
  W=bimBdeWork();f=W&&bimBobFind(W.objs,p.id);
  if(!f)return;
  f.n.den=p.den;f.n.px=p.px;f.n.py=p.py;
  bimBdeCommit(W,null,[]);
}
function bimLdrWheel(ev){
  var F,V,p,den;
  if(!bimLdrOn()||!ev.target.closest('.a3d-ldr-stage'))return;
  ev.preventDefault();
  if(ev.target.closest('textarea,.a3d-tb-fill')||!ev.deltaY)return;
  F=A3D_LDR.vp?bimLdrFrame(A3D_LDR.vp):null;p=bimLdrMm(ev);
  if(F&&!F.lk&&bimLdrIn(F,p)&&!ev.ctrlKey){
    if(A3D_LDR.wheelAt&&ev.timeStamp-A3D_LDR.wheelAt<90)return;   /* a touch pad's flood of small steps is one step of scale at a time */
    A3D_LDR.wheelAt=ev.timeStamp;
    V=bimLdrViewNow(F);den=bimNextScale(V.den,ev.deltaY<0?-1:1);
    if(den!==V.den)bimLdrViewShow(F,bimLdrScale(V,den,p));
    A3D_LDR.timer=setTimeout(bimLdrKeepView,500);
    return;
  }
  bimLdrZoomAt(Math.pow(1.0015,-Math.max(-240,Math.min(240,ev.deltaY*(ev.deltaMode===1?30:1)*(ev.ctrlKey?4:1)))),ev.clientX,ev.clientY);
}

/* ---- More, and what the row's buttons do ---- */
function bimLdrMore(x,y){
  var L=bimLoDrawKinds(bimBdeDrawKinds(),true).filter(function(k){return k==='-'||!/^(rect|ellipse|line|arrow|text)$/.test(k[0]);}).map(function(k){return k==='-'?k:[k[1],k[0]];});
  while(L[0]==='-')L.shift();
  L=[['Ellipse','ellipse']].concat(L,['-',['Add a figure\u2026','x:fig'],['Page size and title block\u2026','x:page'],['Title block words\u2026','x:tb'],['Page number','x:num'],'-',[(bimPxView().rul?'\u2713 ':'')+'Rulers','x:rul'],[(A3D_PXG.show?'\u2713 ':'')+'Margins and guides','x:show'],'-',['A page of a PDF\u2026','x:pdfin'],['Export PDF','x:pdf'],['Export PNG','x:png'],['Export SVG','x:svg']]);
  bimLtMenuOpen(x,y,L,function(k){
    if(k==='x:fig')bimBrdCatalogue();
    else if(k==='x:page')bimBdePageDlg();
    else if(k==='x:tb')bimOpenTitleBlockDlg();
    else if(k==='x:num')bimPxAddNumber();   /* __acad3dV423 */
    else if(k==='x:rul'||k==='x:show')bimPxViewSet(k.slice(2));
    else if(k==='x:png')bimLdrExport(true);
    else if(k==='x:svg')bimLdrExport(false);
    else if(k==='x:pdf')bimPsExport(true);   /* __acad3dV424 */
    else if(k==='x:pdfin')bimPdfPick('here');
    else bimBdeDrawDo(k,x,y);
  });
  return true;
}
function bimLdrSave(url,name){var a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();document.body.removeChild(a);a3dToast('Exported '+name);}
function bimLdrExport(png){bimPageReady(function(){bimLdrExportNow(png);});return true;}   /* __acad3dV423: with its pictures */
function bimLdrExportNow(png){
  var B=bimBrdRec(),r=bimLoLayoutSvg(B,A3D.presentMode?'presentation':'technical'),nm=bimFileStem()+'-'+(B.num||'sheet'),url,im;
  if(r.why){a3dToast('Not exported: '+r.why);return false;}
  url=URL.createObjectURL(new Blob([r.svg],{type:'image/svg+xml'}));
  if(!png){bimLdrSave(url,nm+'.svg');setTimeout(function(){URL.revokeObjectURL(url);},5000);return true;}
  im=new Image();
  im.onload=function(){
    var c=document.createElement('canvas'),g;
    c.width=Math.round(r.w*6);c.height=Math.round(r.h*6);g=c.getContext('2d');g.fillStyle='#ffffff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);
    URL.revokeObjectURL(url);
    try{bimLdrSave(c.toDataURL('image/png'),nm+'.png');}catch(e){console.warn('[BIM] The sheet could not be made a picture',e);a3dToast('The picture could not be made: try Export SVG');}
  };
  im.onerror=function(){URL.revokeObjectURL(url);a3dToast('The picture could not be made: try Export SVG');};
  im.src=url;
  return true;
}
function bimLdrClick(ev){
  var b=ev.target&&ev.target.closest?ev.target.closest('[data-ldr]'):null,k,d;
  if(!b)return false;
  k=b.getAttribute('data-ldr');
  if(k==='props'){d=document.getElementById('a3d-right');if(d)d.classList.toggle('open');return true;}   /* __acad3dV420 */
  if(k==='pxdone'){bimPxDone();return true;}   /* __acad3dV423 */
  if(k==='mkrow'){bimMkRowGo();return true;}   /* __acad3dV421 */
  if(k==='mklist'){bimRpGo('comments');return true;}
  if(k==='mktools'){bimRpGo('tools');return true;}   /* __acad3dV428 */
  if(k==='mkshape'){bimMkShapes(b);return true;}
  if(k==='mkmeas'){bimMeMenu(b);return true;}   /* __acad3dV431 */
  if(k.indexOf('t:')===0)bimLdrTool(k.slice(2));
  else if(k==='fit')bimLdrFitNow();
  else if(k==='in'||k==='out')bimLdrZoomAt(k==='in'?1.25:0.8);
  d=bimLdrPaper();if(d)try{d.focus({preventScroll:true});}catch(e){}
  return true;
}
export {
  A3D_LDR, bimLdrAfter, bimLdrClick, bimLdrEnter, bimLdrFitNow, bimLdrFrame, bimLdrHtml, bimLdrK,
  bimLdrKeepView, bimLdrLeave, bimLdrLook, bimLdrMm, bimLdrMore, bimLdrOn, bimLdrPage, bimLdrPaper,
  bimLdrPlace, bimLdrPx, bimLdrResize, bimLdrStage, bimLdrViewNow, bimLdrViewShow, bimLdrWheel, bimLdrZoomAt
};
