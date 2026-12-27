import { A3D, A3D_DOCS } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { A3D_TYPING, bimSyncStatusHint } from '../drawing/plan-mode-sketch.js';
import { BIM_COORD_TOOLS, bimCanClose } from '../drawing/drawing-input.js';
import { bimTyNext } from '../drawing/type-fields.js';
import { bimRightApply, bimRightDesktop } from '../history/branches-merge.js';
import { bimSelectedGrid } from '../bim/grid-editing.js';
import { bimEsc } from '../layers/layer-manager.js';
import { A3D_UNITS } from '../properties/palette.js';
import { A3D_AW } from '../site-analysis/analysis-workspace.js';
import { bimCdKeySync } from '../map/clear-drawing.js';
import { bimSltFold, bimSltShown } from '../map/site-lots-run.js';
import { paint } from '../map/terrain-3d.js';
import { A3D_MODKEY, bimOpenRailMenu, bimRailAction } from './shortcuts.js';
import { bimSaveViewportPng } from './zoom-window-save-image.js';
import { bimSyHas } from '../gizmo/storey-handle-run.js';
import { bimDcChip } from '../bim/deal-card.js';
import { A3D_SHELL_TIER, bimShellDrawer, bimShellOverlay } from '../assets/library-drag.js';
import { bimShellDockW, bimShellSetTab, bimTPalAct, bimTPalPlace } from './tool-palette.js';
import { bimRtIsOpen, bimRtOpen, bimRtWhole } from '../bim/room-table-run.js';
import { A3D_AR, bimArOpen, bimArTab } from '../bim/area-panel-run.js';
import { bimLtMenuOpen } from '../sheets/layout-tabs.js';
import { drag } from '../sheets/presentation-panel.js';
import { bimRibRender, bimRibWorkspace } from './ribbon.js';
import { bimDockApply, bimUiMenu } from './revit-dock.js';
import { BIM_WORKSPACES, bimWsCur } from './workspaces.js';
import { bimViewById, bimViewCur, bimViewGo } from './view-tabs.js';
import { bimCdockSync } from './craft-docks.js';
import { bimPageTabGo } from './view-split.js';
import { bimPaChips, bimPaSteps } from './path-steps.js';
import { A3D_PA, BIM_PA_SAY, bimPbDraw, bimPbNum, bimPbOpen } from './path-bar.js';
import { bimStwFirst } from './start-window-run.js';
import { bimAsToggle } from '../ai/assist-ui.js';
import { BIM_ROLES } from './roles.js';
import { bimRoNow, bimRoRun, bimRoSet } from './roles-run.js';
import { bimLkLight, bimLkSet } from './light-look.js';
import { bimTbApply, bimTbGrip, bimTbNow, bimTbWire } from './tool-place.js';
import { bimKlHtml, bimKlWire } from './kept-layouts.js';
import {
  BIM_CS_MENU, BIM_CS_SET, BIM_CS_SHOW, BIM_CS_STEPS, BIM_CS_VIEWS, bimCsFor, bimCsKeys, bimCsKind,
  bimCsProps, bimCsReach, bimCsRead, bimCsStep, bimCsTools
} from './clean-tools.js';
import { bimSgBusy, bimSgModel } from './step-go.js';
import { bimFbFit, bimFbRoom } from './fit-bar.js';
import { bimCmdCatalog, bimCmdRun } from '../commands/command-catalogue.js';

/* clean-screen.js -- V377 (docs/work-orders/v377/SPEC.md): the clean screen, a new first screen over the same parts. One bar on top
   (Menu, the project, the five steps of the path, the option, Undo, Find a tool), the drawing to its edges with the design's numbers in
   its corner, one floating bar of the step's tools with All tools at its end, Properties only for what is selected, a thin line below.
   Nothing is taken away: All tools opens the ribbon as it is, and pinned it is the screen of before (V349c). The parts that stood
   round the drawing are hidden by css/shell/clean-screen.css, not removed. A sister app's view keeps its ribbon and panels. */
var BIM_CS_KEY='a3dScreen',BIM_CS_USED=['a3d-role-v1','a3d-workspace-v1','a3dUserInterface','a3dDockSplit','acad3dLeftPanel','acad3dGizSet'];
var A3D_CS={st:null,ready:false,step:'',app:false,all:false,asked:false,shut:'',open:'',sig:'',html:{},has:null,tools:[],toolsFor:'',tab:''};

/* ---- what is kept ---- */
function bimCsGet(){
  var s=null,used=false;
  if(A3D_CS.st)return A3D_CS.st;
  try{s=localStorage.getItem(BIM_CS_KEY);used=BIM_CS_USED.some(function(k){return localStorage.getItem(k)!==null;});}catch(e){}
  A3D_CS.st=bimCsRead(s,used);
  return A3D_CS.st;
}
function bimCsKeep(){try{localStorage.setItem(BIM_CS_KEY,JSON.stringify(bimCsGet()));}catch(e){console.warn('[BIM] The screen chosen could not be kept in this browser',e);}}
function bimCsClean(){return bimCsGet().mode==='clean';}
/* Properties floats over the drawing: on a computer, in the app's own view */
function bimCsFloats(){return bimCsClean()&&!A3D_CS.app&&bimRightDesktop()&&!bimShellOverlay();}
/* the dock at the left holds Properties: on the full screen, and beside a sister app's view */
function bimCsDocks(){return !bimCsClean()||A3D_CS.app;}
/* the left panel's place: none for a tablet's drawer; null: as the shell has it, with the strip of its tabs left when it is shut (V389) */
function bimCsLeft(){return bimCsClean()&&!A3D_CS.app&&A3D_SHELL_TIER!=='phone'&&bimShellOverlay()?'0px':null;}
function bimCsPhone(){return A3D_SHELL_TIER==='phone';}

/* ---- the bar ---- */
var BIM_CS_IC={undo:'<path d="M8 5 4 9l4 4M4 9h9a6 6 0 0 1 0 12h-3"/>',redo:'<path d="m16 5 4 4-4 4M20 9h-9a6 6 0 0 0 0 12h3"/>',ask:'<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4V16A2.5 2.5 0 0 1 4 13.5z"/>',left:'<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M9 5v14"/>',right:'<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M15 5v14"/>',
  share:'<path d="M12 14V4M8.5 7.5 12 4l3.5 3.5M6 11v8h12v-8"/>',set:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',find:'<circle cx="11" cy="11" r="6"/><path d="m15.5 15.5 4 4"/>'};
function bimCsIc(k){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+BIM_CS_IC[k]+'</svg>';}
function bimCsBtn(attr,t,more){return '<button type="button" '+attr+(more||'')+'>'+t+'</button>';}
function bimCsBuild(){
  var sh=document.getElementById('acad-shell'),vp=document.querySelector('#acad3d .a3d-vp'),sb=document.getElementById('a3d-statusbar'),tb=document.querySelector('#acad3d .a3d-tb'),b,e;
  if(!sh||!vp||!sb||!tb)return false;
  if(document.getElementById('a3d-cbar'))return true;
  b=document.createElement('div');b.id='a3d-cbar';
  b.innerHTML=bimCsBtn('data-cs="panel" class="a3d-cb a3d-cic a3d-cpan" aria-label="The left panel"',bimCsIc('left'),' title="Project, Layers, Library, Analyze, Present and Settings"')+
    bimCsBtn('data-cs="menu" class="a3d-cb"','Menu',' aria-haspopup="dialog" aria-expanded="false"')+
    bimCsBtn('data-cs="projects" class="a3d-cb a3d-cname"','',' aria-haspopup="menu" title="Projects"')+
    bimCsBtn('data-cs="view:own" class="a3d-cb a3d-cback"','Back to the model')+'<span class="a3d-csp"></span><span class="a3d-csp"></span>'+
    bimCsBtn('data-cs="undo" class="a3d-cb a3d-cic" aria-label="Undo"',bimCsIc('undo'),' title="Undo ('+A3D_MODKEY+' Z)"')+   /* __acad3dV404: beside each other */
    bimCsBtn('data-cs="redo" class="a3d-cb a3d-cic" aria-label="Redo"',bimCsIc('redo'),' title="Redo ('+A3D_MODKEY+' Y)"')+
    bimCsBtn('data-cs="assist" class="a3d-cb a3d-cas"',bimCsIc('ask')+'<span class="a3d-cwide">Assistant</span>',' aria-pressed="false" aria-label="Assistant" title="Ask the assistant, beside the drawing"')+   /* __acad3dV398 */
    bimCsBtn('data-cs="find" class="a3d-cb" aria-label="Find a tool"',bimCsIc('find')+'<span class="a3d-cwide">Find a tool</span>',' title="Find any tool, in every app ('+A3D_MODKEY+' K)"')+
    bimCsBtn('data-cs="share" class="a3d-cb a3d-cic a3d-cshare" aria-label="Share"',bimCsIc('share'),' title="Share: a link others open to look at the design"')+
    bimCsBtn('data-cs="props" class="a3d-cb a3d-cic a3d-cright" aria-label="Properties" aria-pressed="false"',bimCsIc('right'),' title="Show or hide Properties"');
  e=document.querySelector('#a3d-rail');if(e&&!document.getElementById('a3d-cset'))e.insertAdjacentHTML('beforeend','<button type="button" id="a3d-cset" class="a3d-railbtn a3d-cset" data-cs="settings" data-short="Settings" title="Settings" aria-label="Settings" aria-haspopup="dialog" aria-expanded="false">'+bimCsIc('set')+'</button>');
  sh.insertBefore(b,sh.firstChild);
  e=document.createElement('div');e.id='a3d-ctools';e.setAttribute('role','toolbar');vp.appendChild(e);bimTbWire(e);bimTbApply();   /* __acad3dV394 */
  if(window.ResizeObserver)new ResizeObserver(bimCsFit).observe(vp);   /* __acad3dV402 */
  window.addEventListener('resize',bimCsFit);
  e=document.createElement('div');e.id='a3d-cnums';e.addEventListener('click',function(ev){var t=ev.target.closest('[data-pa]'),k=t&&t.getAttribute('data-pa');if(k)bimPbOpen(A3D_PA.open===k?'':k);});
  tb.insertBefore(e,tb.firstChild);
  e=document.createElement('span');e.id='a3d-ckeys';e.className='a3d-ckeys';
  sb.insertBefore(e,document.getElementById('a3d-sthint').nextSibling);
  e=document.createElement('button');e.type='button';e.id='a3d-cunit';e.className='a3d-stbtn';e.title='Units';e.setAttribute('data-cs','rail:units');sb.appendChild(e);
  document.addEventListener('click',bimCsClick);
  /* a tool of the ribbon chosen from All tools: the ribbon goes; a tab, a view, a menu or a folded panel is still choosing. Heard first: the ribbon draws itself again on a press */
  document.addEventListener('click',function(ev){
    var x=A3D_CS.all&&ev.target.closest&&ev.target.closest('#a3d-ribbon button');
    if(x&&!x.closest('[role="tab"],[data-ribtab],[data-ribws],[data-ribui],[data-ribdrop],[data-cs]')&&x.getAttribute('aria-disabled')!=='true')setTimeout(function(){bimCsAll(false);},0);
  },true);
  ['pointerup','pointercancel'].forEach(function(n){window.addEventListener(n,function(){if(A3D_CS.late)setTimeout(function(){bimCsSync(true);},0);});});
  document.addEventListener('pointerdown',function(ev){
    var t=ev.target;
    if(!t.closest)return;
    if(A3D_CS.open&&!t.closest('#a3d-cmenu')&&!t.closest('#a3d-cbar [data-cs="menu"],#a3d-cbar [data-cs="projects"],#a3d-cset'))bimCsMenu('');
    if(A3D_CS.all&&!t.closest('#a3d-ribbon')&&!t.closest('.a3d-uimenu')&&!t.closest('#a3d-ctools [data-cs="all"]'))bimCsAll(false);
  },true);
  document.addEventListener('keydown',function(ev){
    if(ev.key!=='Escape'||!(A3D_CS.open||A3D_CS.all))return;
    ev.preventDefault();ev.stopImmediatePropagation();bimCsMenu('');bimCsAll(false);
  },true);
  /* the panel's own buttons shut it: that is remembered */
  document.addEventListener('click',function(ev){
    if(ev.target.closest&&ev.target.closest('#a3d-shell [data-toggle]'))setTimeout(function(){var s=document.getElementById('a3d-shell');if(!A3D_CS.app&&!bimShellOverlay()){bimCsGet().panel=!s.classList.contains('collapsed');bimCsKeep();}},0);
  });
  return true;
}
/* the projects open, from their tabs: [{id, name, on, dot}] */
function bimCsDocs(){
  return [].map.call(document.querySelectorAll('#acad-doctabs [data-dt="doc"]'),function(t){
    var n=t.querySelector('.dt-name');
    return {id:t.getAttribute('data-doc'),name:n?n.textContent:'',on:t.classList.contains('active')||t.getAttribute('data-doc')===A3D_DOCS.active,dot:t.querySelector('.dt-dot')?t.querySelector('.dt-dot').title:''};
  });
}
function bimCsPut(id,h){
  var e=document.getElementById(id);
  if(!e||A3D_CS.html[id]===h)return false;
  A3D_CS.html[id]=h;e.innerHTML=h;
  return true;
}
/* ---- the steps ---- */
function bimCsNow(S){return bimCsStep(A3D_CS.step,S);}
/* the path in the bar: the five steps and the option; one button, the step in use, where they do not fit */
function bimCsPathHtml(S,W,option){
  var cur=bimCsNow(S),i,n=null;
  for(i=0;i<S.length;i++)if(S[i].id===cur)n=S[i];
  var prog=bimRtIsOpen();   /* __acad3dV392: Program, the room table, is a place of its own: first of the steps */
  if(prog)cur='';
  if(W<1000&&prog)return '<button type="button" class="a3d-pa a3d-cstep prog" aria-current="page" data-pa="all" aria-haspopup="dialog" aria-label="Program: the steps from the site to the report"><i></i>Program \u25be</button>';
  if(W<1000)return '<button type="button" class="a3d-pa a3d-cstep '+n.state+'" aria-current="step" data-pa="all" aria-haspopup="dialog" aria-label="Step '+n.name+': the steps from the site to the report"><i></i>'+n.name+' \u25be</button>';
  return '<div class="a3d-pasteps" role="group" aria-label="From the site to the report"><button type="button" class="a3d-pa a3d-cstep prog"'+(prog?' aria-current="page"':'')+' data-pa="program" title="The rooms: what is asked for, and what is in the model"><i></i>Program</button>'+S.map(function(s){
    return '<button type="button" class="a3d-pa a3d-cstep '+s.state+(s.next?' next':'')+'"'+(s.id===cur?' aria-current="step"':'')+' data-pa="'+s.id+'" aria-haspopup="dialog" title="'+bimEsc(s.say)+'" aria-label="'+s.name+': '+BIM_PA_SAY[s.state]+(s.next?', next':'')+'"><i></i>'+s.name+'</button>';
  }).join('')+'</div>'+option;
}
function bimCsPick(id){
  if(!bimCsClean()||!BIM_CS_STEPS[id])return false;
  A3D_CS.step=id;A3D_CS.tab='';bimPbDraw();
  return true;
}
/* the views a step works in, in its card */
function bimCsViewsHtml(id){
  var L=bimCsClean()?BIM_CS_VIEWS[id]||[]:[];
  return L.length?'<div class="a3d-pacb a3d-cviews">'+L.map(function(v){return '<button type="button" class="a3d-btn" data-paact="view:'+v+'">'+bimEsc(bimViewById(v).name)+'</button>';}).join('')+'</div>':'';
}
/* ---- the step's tools ---- */
function bimCsToolsNow(step){
  var role=bimRoNow(),touch=bimShellOverlay(),k=step+'|'+role+'|'+touch;
  if(A3D_CS.toolsFor===k)return A3D_CS.tools;
  if(!A3D_CS.has){
    var by={};
    bimCmdCatalog().forEach(function(c){by[c.id]=1;if(c.ribbon)by['act:'+c.ribbon]=1;});
    if(!by['cmd:WALL'])return bimCsTools(step,role,null,touch);   /* the commands are still being read */
    A3D_CS.has=function(id){return !/^(cmd|act|craft):/.test(id)||!!by[id];};
  }
  A3D_CS.toolsFor=k;A3D_CS.tools=bimCsTools(step,role,A3D_CS.has,touch);
  return A3D_CS.tools;
}
/* __acad3dV402: the toolbar stands in the room between what is at its two ends, and shows the tools that fit; the rest are under More. Its lit tool always shows */
function bimCsFit(){
  var bar=document.getElementById('a3d-ctools'),vp=bar&&bar.parentNode,up=/^(left|right)$/.test(bimTbNow())&&!bimCsPhone(),B,r,n,m,more,room,g=2,z,a,sizes,F,on,end;
  if(!A3D_CS.ready||!bimCsClean()||A3D_CS.app||!bar.getClientRects().length)return;
  B=[].slice.call(bar.querySelectorAll('[data-csm]'));more=bar.querySelector('[data-cs="more"]');
  if(!more)return;
  B.concat(more).forEach(function(b){b.hidden=false;});
  r=vp.getBoundingClientRect();z=document.getElementById('a3d-navbar');n=z&&z.getClientRects().length?z.getBoundingClientRect():null;
  a=document.getElementById('a3d-assist');a=a&&a.getClientRects().length?a.getBoundingClientRect():null;if(a&&(a.left<=r.left+60||a.left>=r.right))a=null;   /* a narrow window has the Assistant over the drawing */
  if(up){room={x:0,w:r.height-(bimTbNow()==='left'?140:n?290:160)};bar.style.left=bar.style.maxWidth='';}
  else{
    m=bar.getBoundingClientRect();
    room=bimFbRoom({w:r.width,left:0,right:Math.max(bimCsInset(),a?r.right-a.left:0),nav:n&&n.bottom>m.top&&n.top<m.bottom?n.width:0,gap:bimCsPhone()?8:12});
    bar.style.left=Math.round(room.x+room.w/2)+'px';bar.style.maxWidth=Math.round(room.w)+'px';
  }
  sizes=B.map(function(b){return up?b.offsetHeight:b.offsetWidth;});
  end=[].slice.call(bar.children).reduce(function(s,b){return B.indexOf(b)<0&&b!==more&&b.getClientRects().length?s+(up?b.offsetHeight:b.offsetWidth)+g+4:s;},12);
  F=bimFbFit(sizes,room.w-end,g,(up?more.offsetHeight:more.offsetWidth)+g);
  on=B.map(function(b){return b.classList.contains('on');}).indexOf(true);
  B.forEach(function(b,i){b.hidden=F.more&&(on>=F.n?i>=F.n-1&&i!==on:i>=F.n);});
  more.hidden=!F.more;
  document.body.style.setProperty('--tb-w',up&&bimTbNow()==='right'?bar.offsetWidth+10+'px':'0px');   /* __acad3dV404: the view buttons stand clear of a toolbar at the right */
}
function bimCsMore(b){
  var L=[].filter.call(document.querySelectorAll('#a3d-ctools [data-csm]'),function(x){return x.hidden;}),r=b.getBoundingClientRect();
  bimLtMenuOpen(r.left,Math.max(60,r.top-L.length*34-14),L.map(function(x){return [x.textContent,x.getAttribute('data-csm')];}),function(id){bimCsRun(id);});
}
function bimCsDraw(F){
  var S=bimPaSteps(F.p),sh=document.getElementById('a3d-shell'),step=bimCsFor(bimCsNow(S),sh&&!sh.classList.contains('collapsed')?A3D_CS.tab:''),T=bimCsToolsNow(step),C,d,deal;
  if(!A3D_CS.ready)return;
  bimCsPut('a3d-ctools',bimTbGrip()+T.map(function(t){
    return '<button type="button" data-csm="'+t[1]+'"'+(t[2]?' data-csk="'+t[2]+'"':'')+(/^cs:(select|pan)$/.test(t[1])?' aria-pressed="false"':'')+'>'+bimEsc(t[0])+'</button>';}).join('')+
    '<button type="button" data-cs="more" aria-haspopup="menu" title="The step\'s other tools" hidden>More</button>'+
    '<button type="button" class="a3d-call" data-cs="all" aria-expanded="'+A3D_CS.all+'">All tools</button>');
  document.getElementById('a3d-ctools').setAttribute('aria-label','Tools: '+step);
  C=bimPaChips(F.d,bimCsPhone()?3:7,function(){return 1;});
  deal=F.deal?bimDcChip(F.deal):'';
  bimCsPut('a3d-cnums',(C.length?'<button type="button" class="a3d-cnum" data-pa="nums" aria-haspopup="dialog" aria-label="The design\'s numbers">'+C.map(function(c){
    return '<span'+(c.over?' class="over" title="Over the limit of '+bimPbNum(c.k,c.max)+'"':'')+'><small>'+c.label+'</small><b>'+bimEsc(bimPbNum(c.k,c.v))+'</b></span>';}).join('')+'</button>':'')+
    (deal?'<button type="button" class="a3d-cnum a3d-cdeal" data-pa="deal" aria-haspopup="dialog" title="What it costs and earns">'+bimEsc(deal)+'</button>':''));
  d=document.getElementById('a3d-cunit');if(d&&d.textContent!==A3D_UNITS.key)d.textContent=A3D_UNITS.key;
  bimCsFlip();bimCsNote();bimCsSync(true);bimCsFit();bimSyncStatusHint();bimCdKeySync();
}
/* the project's name in the bar, and what of it is not in a file yet */
function bimCsName(){
  var D=bimCsDocs(),i,h='Projects',home=document.body.classList.contains('acad-startpage'),b=document.querySelector('#a3d-cbar .a3d-cname');
  for(i=0;i<D.length;i++)if(D[i].on)h=bimEsc(D[i].name)+(D[i].dot?' <i title="'+bimEsc(D[i].dot)+'"></i>':'');
  if(home)h='Home';
  if(b&&A3D_CS.html.name!==h){A3D_CS.html.name=h;b.innerHTML=h;}
}
/* one line, once, for a person who knew the screen of before */
function bimCsNote(){
  var vp=document.querySelector('#acad3d .a3d-vp'),e=document.getElementById('a3d-cnote');
  if(bimCsGet().told||!bimCsClean()){if(e)e.parentNode.removeChild(e);return;}
  if(e||!vp)return;
  e=document.createElement('div');e.id='a3d-cnote';e.setAttribute('role','status');
  e.innerHTML='<span>'+(bimCsPhone()?'A cleaner screen. Every tool is under All tools and Menu.':'A cleaner screen. The ribbon is under All tools; Pin keeps it open, as before.')+'</span><button type="button" data-cs="told">Got it</button>';
  vp.appendChild(e);
}
/* ---- what follows the tool in use and the selection: called on every paint, so it leaves at once when nothing changed ---- */
function bimCsSel(){return A3D.sel||A3D.selSet&&A3D.selSet[0]||(bimSelectedGrid()?'grid':'');}
function bimCsSync(force){
  var P=A3D_CS,sk=A3D.sk,sel,f,sig,K,on,slide=drag&&drag.moved?drag.pp||(drag.body&&drag.gk!=='plane')?'move':drag.body?'slide':'':'';
  if(!P.ready||!bimCsClean())return;
  sel=bimCsSel();f=!!A3D.face||!!A3D.facePick;
  sig=[sk?sk.tool:'',sk&&sk.pts?sk.pts.length:0,sel,f,P.asked,P.shut,P.app,A3D_AW.on,A3D.navMode,slide,A3D_PA.open,bimSltShown(),A3D_TYPING.active?'t'+A3D_TYPING.at:''].join('|');
  if(sig===P.sig&&!force)return;
  if(P.shut&&P.shut!==sel)P.shut='';
  P.sig=sig;
  K=bimCsKeys({tool:sk&&sk.tool,n:sk&&sk.pts?sk.pts.length:0,types:!!(sk&&BIM_COORD_TOOLS[sk.tool]),tab:A3D_TYPING.active?bimTyNext(A3D_TYPING,sk).slice(8):'',runs:!!(sk&&/^(line|poly|lot|wall|stair)$/.test(sk.tool)),closes:!!(sk&&sk.pts&&bimCanClose(sk)),face:f,sel:!!sel,storeys:!!sel&&bimSyHas(),slide:slide},A3D_MODKEY);
  bimCsPut('a3d-ckeys',K.map(function(k){return '<span><kbd>'+bimEsc(k[0])+'</kbd> '+k[1]+'</span>';}).join(''));
  [].forEach.call(document.querySelectorAll('#a3d-ctools [data-csk],#a3d-ctools [data-csm="cs:select"],#a3d-ctools [data-csm="cs:pan"],#a3d-ctools [data-csm="cmd:PRESSPULL"]'),function(b){
    var id=b.getAttribute('data-csm');
    on=id==='cs:select'?!sk&&!f&&A3D.navMode!=='pan':id==='cs:pan'?A3D.navMode==='pan':id==='cmd:PRESSPULL'?f&&!sk:!!sk&&b.getAttribute('data-csk')===sk.tool;
    b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));
  });
  bimCsFit();
  if(sel&&sel!==P.was)bimSltFold(true);   /* __acad3dV384: something else is selected: the lot's card makes room */
  P.was=sel;
  P.late=A3D_PA.down;   /* Properties waits for the pointer: it does not open under a drag */
  if(!P.late)bimCsRight(sel);
}
/* Properties over the drawing, or not; the compass makes room for it */
function bimCsRight(sel){
  var P=A3D_CS,on=bimCsFloats()&&bimCsProps({keep:bimCsGet().props,asked:P.asked||A3D_AW.on,sel:bimRtWhole()?'':sel,shut:P.shut})&&!BIM_CS_STEPS[A3D_PA.open]&&!bimSltShown(),b=document.body,was=b.classList.contains('a3d-cs-props');
  if(on===was)return;
  b.classList.toggle('a3d-cs-props',on);
  was=document.querySelector('#a3d-cbar [data-cs="props"]');if(was)was.setAttribute('aria-pressed',String(on));
  P.inset=on?Math.round(document.getElementById('a3d-right').getBoundingClientRect().width)+12:0;
  document.documentElement.style.setProperty('--cs-props',P.inset+'px');
  bimCsFit();
  setTimeout(paint,0);
}
function bimCsInset(){return A3D_CS.inset||0;}
/* Properties asked for with nothing selected (a card, a command), or shut by its own button; false when it does not float */
function bimCsPropsSet(on){
  if(!bimCsFloats())return false;
  if(on===undefined)on=!document.body.classList.contains('a3d-cs-props');
  A3D_CS.asked=!!on;A3D_CS.shut=on?'':bimCsSel();
  if(!on&&bimCsGet().props){bimCsGet().props=false;bimCsKeep();}
  bimCsSync(true);
  return true;
}
/* the prompt with nothing going on: the path's next step */
function bimCsIdle(){
  var f=bimCsClean()&&A3D_PA.f,S,i;
  if(!f||bimCsPhone())return '';
  S=bimPaSteps(f.p);
  for(i=0;i<S.length;i++)if(S[i].next)return 'Next, '+S[i].name+': '+S[i].say.charAt(0).toLowerCase()+S[i].say.slice(1);
  return '';
}
/* ---- a view opened or left (bimShellSetTab, and the light timer) ---- */
function bimCsView(tab){
  var P=A3D_CS,app=bimViewCur()!=='own',sh=document.getElementById('a3d-shell'),st=bimCsGet();
  if(!P.ready||!bimCsClean()||!sh)return;
  if(tab&&!app&&!bimSgBusy()&&P.tab!==tab){P.tab=tab;bimPbDraw();}   /* __acad3dV402: Analyze and Presentation bring their steps' tools */
  if(app!==P.app){
    P.app=app;document.body.classList.toggle('a3d-cs-app',app);
    bimCsAll(false);
    if(!app&&!bimShellOverlay())sh.classList.toggle('collapsed',!st.panel);   /* the panel as it was before the app */
    bimDockApply();
    if(app)bimCdockSync();
    bimShellDockW();bimCsSync(true);
    try{window.dispatchEvent(new Event('resize'));}catch(e){}
  }else if(tab&&!app&&!bimShellOverlay()&&!st.panel&&!bimSgBusy()){st.panel=true;bimCsKeep();}   /* a panel asked for stays open next time */
}
/* ---- All tools ---- */
function bimCsAll(on){
  var b=document.querySelector('#a3d-ctools [data-cs="all"]');
  if(on===undefined)on=!A3D_CS.all;
  if(on&&bimCsPhone()){bimTPalAct('more');return true;}   /* a phone has no ribbon: the tools' own sheet, as before */
  if(on===A3D_CS.all)return on;
  A3D_CS.all=on;document.body.classList.toggle('a3d-cs-all',on);
  if(b)b.setAttribute('aria-expanded',String(on));
  if(on)bimRibRender();   /* its panels fold to the width they have now */
  return on;
}
/* at the ribbon's right end: pin it, or go back to the clean screen */
function bimCsPin(){
  return bimCsClean()?'<button type="button" class="a3d-rib-tool a3d-cpin" data-cs="full" title="Keep the ribbon and the panels open, as before"><span>Pin</span></button>':
    '<button type="button" class="a3d-rib-tool a3d-cpin" data-cs="clean" title="One bar on top and the step\'s tools; every tool stays under All tools"><span>Clean screen</span></button>';
}
/* ---- the Menu ---- */
function bimCsMenuHtml(M){
  var st=bimCsGet(),sh=document.getElementById('a3d-shell'),tab=sh&&!sh.classList.contains('collapsed')?sh.getAttribute('data-tab'):'',cur=bimViewCur(),role=bimRoNow(),ws=bimWsCur(),h='';
  function on(id){return id==='cs:props'?document.body.classList.contains('a3d-cs-props')&&!A3D_AR.on:id==='cs:areas'?document.body.classList.contains('a3d-cs-props')&&A3D_AR.on:id==='cs:program'?bimRtIsOpen():id==='cs:line'?st.line:id==='tab:'+tab&&!A3D_CS.app||id==='view:'+cur;}
  function pick(id,label,first,L,v){return '<label>'+label+'<select data-cssel="'+id+'">'+first+L.map(function(r){return '<option value="'+r.id+'"'+(r.id===v?' selected':'')+'>'+bimEsc(r.name)+'</option>';}).join('')+'</select></label>';}
  h=M.map(function(g){
    return '<section><h3>'+g[0]+'</h3>'+g[1].map(function(t){
      if(t[1]==='cs:full'&&bimCsPhone())t=['Every tool in view','cs:full'];
      return '<button type="button" data-csm="'+t[1]+'"'+(on(t[1])?' class="on" aria-pressed="true"':'')+'>'+t[0]+'</button>';}).join('')+
      (g[0]==='Screen'?pick('role','Your work','<option value="no">Any</option>',BIM_ROLES,role)+pick('ws','Workspace','',BIM_WORKSPACES,ws):'')+'</section>';
  }).join('');
  return '<div class="a3d-cgrid">'+h+'</div>';
}
function bimCsProjectsHtml(){
  return '<div class="a3d-clist">'+bimCsDocs().map(function(d){return '<button type="button" data-csdoc="'+bimEsc(d.id)+'"'+(d.on?' class="on" aria-current="true"':'')+'>'+bimEsc(d.name)+(d.dot?' <small>'+bimEsc(d.dot)+'</small>':'')+'</button>';}).join('')+
    '<hr><button type="button" data-csm="cs:details">Name and details</button></div>';
}
/* the button a list hangs from: Settings' on the rail where that is in view, else the Menu's */
function bimCsOpener(k){
  var s=document.getElementById('a3d-cset');
  return (k==='settings'||k==='layouts')&&s&&s.getBoundingClientRect().width?s:document.querySelector('#a3d-cbar [data-cs="'+(/^(layouts|settings)$/.test(k)?'menu':k)+'"]');
}
/* the view buttons say where 2D or 3D leads, as the bottom line's does */
function bimCsFlip(){
  var a=document.getElementById('a3d-flip'),b=document.querySelector('#a3d-navbar [data-nav="flip"]');
  if(a&&b&&b.textContent!==a.textContent){b.textContent=a.textContent;b.title=a.title;b.setAttribute('aria-label',a.title);}
}
function bimCsShow(b){
  var r=b.getBoundingClientRect();
  bimLtMenuOpen(r.left-180,r.top,BIM_CS_SHOW.concat([['Zoom to fit','zoom:extents'],['Zoom to what is selected','zoom:selection'],['Zoom to a window','zoom:window']]),function(id){if(id.indexOf('zoom:')===0)bimRailAction(id);else bimCsRun(id);});
}
function bimCsMenu(k){
  var m=document.getElementById('a3d-cmenu'),b,r,had;
  if(!k||A3D_CS.open===k){
    if(!m)return false;
    had=m.contains(document.activeElement);
    m.parentNode.removeChild(m);
    b=bimCsOpener(A3D_CS.open);A3D_CS.open='';
    if(b){b.setAttribute('aria-expanded','false');if(had)b.focus();}
    return false;
  }
  if(m)bimCsMenu('');
  b=bimCsOpener(k);
  m=document.createElement('div');m.id='a3d-cmenu';m.setAttribute('role','dialog');m.setAttribute('aria-label',k==='menu'?'Menu':k==='settings'?'Settings':k==='layouts'?'Panel layouts':'Projects');
  m.innerHTML=k==='menu'?bimCsMenuHtml(BIM_CS_MENU):k==='settings'?bimCsMenuHtml(BIM_CS_SET):k==='layouts'?bimKlHtml():bimCsProjectsHtml();
  if(k==='layouts')bimKlWire(m);
  m.addEventListener('change',function(ev){
    var s=ev.target.getAttribute('data-cssel'),v=ev.target.value;
    if(!s)return;
    bimCsMenu('');
    if(s==='role')bimRoSet(v);else bimRibWorkspace(v,'arch');
    A3D_CS.toolsFor='';bimPbDraw();
  });
  document.body.appendChild(m);A3D_CS.open=k;
  r=b.getBoundingClientRect();
  if(b.id==='a3d-cset'){   /* beside the rail; over it where the rail is a phone's row at the foot */
    m.style.left=Math.round(Math.max(8,Math.min(bimCsPhone()?r.left:r.right+8,window.innerWidth-m.offsetWidth-8)))+'px';m.style.top=Math.round(Math.max(8,(bimCsPhone()?r.top-8:r.bottom)-m.offsetHeight))+'px';
  }else{m.style.top=Math.round(r.bottom+4)+'px';m.style.left=Math.round(Math.max(8,Math.min(r.left,window.innerWidth-m.offsetWidth-8)))+'px';}
  b.setAttribute('aria-expanded','true');
  m.querySelector('button').focus({preventScroll:true});
  return true;
}
/* ---- the two screens ---- */
function bimCsMode(mode){
  var st=bimCsGet();
  st.mode=mode==='full'?'full':'clean';st.told=true;bimCsKeep();
  bimCsApply();
  return st.mode;
}
/* the path stands in the bar, between its two springs; on the full screen where it stood */
function bimCsSeat(box){
  var bar=document.getElementById('a3d-cbar'),clean=!!bar&&A3D_CS.ready&&bimCsClean();
  (clean?bar:document.getElementById('acad-shell')).insertBefore(box,clean?bar.querySelector('.a3d-csp').nextSibling:null);
  A3D_PA.last='';
}
function bimCsApply(){
  var b=document.body,st=bimCsGet(),clean=st.mode==='clean',P=A3D_CS,sh=document.getElementById('a3d-shell'),box=document.getElementById('a3d-path');
  if(!P.ready&&!bimCsBuild())return false;
  P.ready=true;P.sig='';P.asked=false;P.shut='';
  bimCsAll(false);bimCsMenu('');bimPbOpen('');
  P.app=clean&&bimViewCur()!=='own';
  b.classList.toggle('a3d-cs',clean);b.classList.toggle('a3d-cs-app',P.app);b.classList.toggle('a3d-cs-line',clean&&st.line);
  if(!clean){b.classList.remove('a3d-cs-props');P.inset=0;}
  if(sh&&!bimShellOverlay()&&!P.app)sh.classList.toggle('collapsed',clean&&!st.panel);
  if(box)bimCsSeat(box);
  bimDockApply();bimRightApply();bimShellDockW();bimRibRender();bimTPalPlace();
  bimPbDraw();
  try{window.dispatchEvent(new Event('resize'));}catch(e){}
  return true;
}
/* ---- a press ---- */
function bimCsRun(id,menu){
  var k=bimCsKind(id),b;
  if(k[0]==='view'){if(k[1]==='own')bimSgModel();bimViewGo(k[1]);return true;}   /* __acad3dV389: off a page of the set too */
  if(k[0]==='page')return bimPageTabGo(k[1]);
  if(k[0]==='rail'){
    if(k[1]==='capture'){bimSaveViewportPng();return true;}
    b=document.querySelector('[data-a3drumenu="'+k[1]+'"]');
    return bimOpenRailMenu(k[1],document.querySelector('#a3d-cunit:focus')||(b&&b.getBoundingClientRect().width?b:bimCsOpener('settings')));
  }
  if(k[0]==='tab'){
    b=document.getElementById('a3d-shell');
    if(menu&&b&&!A3D_CS.app&&!b.classList.contains('collapsed')&&b.getAttribute('data-tab')===k[1]&&!bimShellOverlay()){   /* shown already: shut */
      if(k[1]==='analyze')bimShellSetTab('browser');
      b.classList.add('collapsed');bimCsGet().panel=false;bimCsKeep();bimShellDockW();return true;
    }
    return bimRoRun(id);
  }
  if(k[0]!=='cs')return bimRoRun(id);
  k=k[1];
  if(k==='select'){bimTPalAct('select');if(A3D.face||A3D.facePick)document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));}
  else if(k==='pan')bimTPalAct('pan');
  if(k==='select'||k==='pan')bimCsSync();   /* __acad3dV379: lit now, not at the next redraw, which could be half a second later */
  else if(k==='address'){bimPbOpen(document.querySelector('#a3d-path [data-pa="site"]')?'site':'all');}
  else if(k==='home'){b=document.querySelector('#acad-doctabs [data-dt="start"]');if(b)b.click();}
  else if(k==='props'){
    if(!bimCsFloats()){b=document.getElementById('a3d-right');if(b)b.classList.toggle('open');return true;}
    b=!document.body.classList.contains('a3d-cs-props')||A3D_AR.on;bimArTab(false);   /* __acad3dV392 */
    bimCsPropsSet(b);bimCsGet().props=b;bimCsKeep();bimCsSync(true);
  }
  else if(k==='areas')bimArOpen();   /* __acad3dV392 */
  else if(k==='program')bimRtOpen(true);
  else if(k==='line'){bimCsGet().line=!bimCsGet().line;bimCsKeep();document.body.classList.toggle('a3d-cs-line',bimCsGet().line);}
  else if(k==='light')bimLkSet(!bimLkLight());
  else if(k==='layouts')bimCsMenu('layouts');   /* __acad3dV394 */
  else if(k==='ui')setTimeout(function(){bimUiMenu(bimCsOpener('settings'));},0);
  else if(k==='panel')bimShellDrawer();
  else if(k==='details'){bimArTab(false);if(!bimCsPropsSet(true))document.getElementById('a3d-right').classList.add('open');}
  else if(k==='full'||k==='clean')bimCsMode(k);
  return true;
}
function bimCsClick(ev){
  var t=ev.target.closest?ev.target.closest('[data-cs],[data-csm],[data-csdoc]'):null,k,x;
  if(!t)return;
  k=t.getAttribute('data-cs');
  if(k==='menu'||k==='projects'||k==='settings'){bimCsMenu(k);return;}
  if(k==='all'){bimCsAll();return;}
  if(k==='more'){bimCsMore(t);return;}   /* __acad3dV402 */
  if(k==='told'){bimCsGet().told=true;bimCsKeep();bimCsNote();return;}
  if(k==='find'){if(window.openPalette)window.openPalette();return;}
  if(k==='share'){bimCmdRun('cmd:LOOKLINK');return;}
  if(k==='undo'||k==='redo'){bimCmdRun('cmd:'+k.toUpperCase());return;}
  if(k==='assist'){bimAsToggle();return;}   /* __acad3dV398 */
  if(/^(line|full|clean|panel|props)$/.test(k))k='cs:'+k;
  x=t.getAttribute('data-csdoc');
  bimCsMenu('');
  if(x){x=[].filter.call(document.querySelectorAll('#acad-doctabs [data-dt="doc"]'),function(e){return e.getAttribute('data-doc')===x;})[0];if(x)x.click();return;}
  try{bimCsRun(k||t.getAttribute('data-csm'),!!t.closest('#a3d-cmenu'));}
  catch(e){console.warn('[BIM] The clean screen could not run '+(k||t.getAttribute('data-csm')),e);a3dToast('That did not start: '+(e&&e.message||e));}
}
function bimCsStart(){
  try{
    if(!bimCsBuild()){console.warn('[BIM] The clean screen found no page to stand on; the full screen stays');return;}
    A3D_CS.ready=true;bimCsApply();
    if(localStorage.getItem(BIM_CS_KEY)===null){bimCsKeep();if(bimCsClean()&&bimCsGet().told)bimStwFirst();}   /* __acad3dV387: a first visit */
  }catch(e){document.body.classList.remove('a3d-cs');bimCsGet().mode='full';console.warn('[BIM] The clean screen could not start; the full screen stays',e);a3dToast('The clean screen could not start; every tool is on the full one');}
}
window.__a3dScreen=function(mode){if(mode)bimCsMode(mode);return {mode:bimCsGet().mode,step:A3D_PA.f?bimCsNow(bimPaSteps(A3D_PA.f.p)):'',app:A3D_CS.app,all:A3D_CS.all,kept:JSON.parse(JSON.stringify(bimCsGet())),reach:bimCsReach()};};
export {
  A3D_CS, bimCsClean, bimCsDocks, bimCsDraw, bimCsFit, bimCsFlip, bimCsFloats, bimCsGet, bimCsIdle,
  bimCsInset, bimCsKeep, bimCsLeft, bimCsMenu, bimCsMode, bimCsName, bimCsPathHtml, bimCsPick, bimCsPin,
  bimCsPropsSet, bimCsRun, bimCsSeat, bimCsSel, bimCsShow, bimCsStart, bimCsSync, bimCsView, bimCsViewsHtml
};
