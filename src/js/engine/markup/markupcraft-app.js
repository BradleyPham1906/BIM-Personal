import { A3D } from '../core/state.js';
import { bimBuildSimplePdf, bimGetCanvasRGB } from '../annotation/annotation-pick.js';
import { bimFileStem } from '../io/project-file.js';
import { bimWithPlotPass } from '../layers/plot-by-layers.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { bimCraftDocLeave, bimCraftDocReady, bimCraftDocStale } from '../io/craft-docs.js';
import { paint } from '../map/terrain-3d.js';
import { bimShellDockW, bimShellSetTab } from '../ui/tool-palette.js';
import { bimRibCraft } from '../ui/ribbon.js';
import { hubEmit } from '../hub/hub.js';

/* markupcraft-app.js -- V342: MARKUP, the whole of MarkupCraft (getcadcraft/markupcraft, Apache-2.0) inside the app, as the
   Civil, CAD, Parts and Takeoff modes hold their sister apps. The owner, 2026-12-06 (docs/research/research-eight-apps.md
   D1, D2): the second of the four, its OCR in English only. Its browser edition 0.12.1 is committed under the app's name
   (runtime/markupcraft-app/0.12.1, tools/markupcraft/copy_edition.py).
   - Our plan goes to review: the drawing area, plotted as the PDF export makes it, opens in MarkupCraft as a sheet. It is
     sent by itself the first time the tab is shown with nothing open there; Send sheet sends the plan as it is now, a new
     sheet beside the earlier ones, so MarkupCraft's Compare can show what changed between them.
   - MarkupCraft's own toolbar is the ribbon's Markup tab; its clouds, callouts, stamps, measures, OCR, BCF and the marked-up
     PDF are its own.
   Over http(s) only: ES modules and import maps. research: docs/research/research-markupcraft.md. */
var MARKUP_CRAFT_APP={version:'0.12.1',dir:'markupcraft-app/0.12.1/',page:'index.html',hw:'cc-hw-share',space:'cc-space',
  pages:'https://bradleypham1906.github.io/BIM-Personal/runtime/markupcraft-app/0.12.1/index.html'};
var A3D_MCA={open:false,el:null,frame:null,ready:false,st:'idle',sent:0,prev:'browser',ro:null,auto:true};

/* ---- pure helpers (tests/unit/markupcraft-app.test.mjs) ---- */
function markupCraftAppUrl(protocol,base){
  var p=String(protocol||'');
  if(p!=='http:'&&p!=='https:')return null;
  return String(base)+MARKUP_CRAFT_APP.dir+MARKUP_CRAFT_APP.page;
}
/* the sheet's file name: the project, "plan" and the date and time it was sent, so each sending is a sheet of its own */
function markupCraftAppSheetName(stem,when){
  var d=when instanceof Date?when:new Date(when||Date.now()),p=function(n){return (n<10?'0':'')+n;};
  var s=String(stem||'Project').replace(/[\\\/:*?"<>|]+/g,'-').replace(/^\s+|\s+$/g,'')||'Project';
  return s+'-plan-'+d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds())+'.pdf';
}
/* a ribbon id ("act:x" or "tool:x") to MarkupCraft's own button */
function markupCraftAppSel(id){
  var s=String(id||''),i=s.indexOf(':'),kind=s.slice(0,i),v=s.slice(i+1).replace(/"/g,'');
  if(i<1||(kind!=='act'&&kind!=='tool')||!v)return null;
  return '.mc-tools [data-'+kind+'="'+v+'"]';
}

/* ---- the frame ---- */
function markupCraftAppWin(){var D=A3D_MCA,w=null;try{w=D.frame&&D.frame.contentWindow;}catch(e){w=null;}return w;}
function markupCraftAppDoc(){var D=A3D_MCA,d=null;try{d=D.frame&&D.frame.contentDocument;}catch(e){d=null;}return d;}
function markupCraftAppMc(){var w=markupCraftAppWin(),p=null;try{p=w&&w.markupcraft;}catch(e){p=null;}return p||null;}
function markupCraftAppStatus(s){
  var D=A3D_MCA,n=D.el&&D.el.querySelector('.a3d-mca-status'),h=document.getElementById('a3d-sthint');
  if(n)n.textContent=s;
  if(h&&D.open)h.textContent=String(s||'').slice(0,160);
}
function markupCraftAppTheme(){
  var sp=document.body.classList.contains('light-theme')?'paper':'model',doc=markupCraftAppDoc();
  try{window.localStorage.setItem(MARKUP_CRAFT_APP.space,sp);}catch(eS){}
  if(doc&&doc.documentElement)doc.documentElement.setAttribute('data-space',sp);
}
function markupCraftAppLoad(){
  var D=A3D_MCA,url=markupCraftAppUrl(window.location&&window.location.protocol,bimLbBase());
  D.ready=false;D.st='loading';
  try{if(!window.localStorage.getItem(MARKUP_CRAFT_APP.hw))window.localStorage.setItem(MARKUP_CRAFT_APP.hw,'off');}catch(eS){}
  markupCraftAppTheme();
  D.frame.onload=function(){
    var t0=Date.now(),wait=function(){
      var p=markupCraftAppMc(),doc=markupCraftAppDoc();
      if(p&&typeof p.openFiles==='function'&&p.store&&doc&&doc.querySelector('.mc-tools')){
        D.ready=true;D.st='ready';markupCraftAppTheme();markupCraftAppIcons();markupCraftAppEmbed();
        markupCraftAppStatus('Markup is open: its tools are on the ribbon\'s Markup tab. Send sheet puts our plan up for review.');
        bimCraftDocReady('markup',markupCraftAppSyncIn);bimRibCraft('markup',!!A3D_MCA.open);   /* __acad3dV345: the project's work there first; __acad3dV349c: its tab only while its view is still open (it may have been left while it loaded) */
        try{var w=markupCraftAppWin();w.document.addEventListener('click',function(){setTimeout(function(){if(A3D_MCA.open)bimRibCraft('markup',true);},60);},true);
          w.document.addEventListener('keyup',function(){if(A3D_MCA.open)bimRibCraft('markup',true);},true);
          markupCraftAppWatch(w,doc.querySelector('.mc-tools'));}catch(eL){}
        return;}
      if(Date.now()-t0<60000)setTimeout(wait,200);else{D.st='failed';markupCraftAppStatus('Markup did not start');}
    };
    wait();
  };
  D.frame.src=url;
}
/* the ribbon follows MarkupCraft's own toolbar: a tool it turns on or off (a sheet opened, a markup picked) redraws the tab */
function markupCraftAppWatch(w,bar){
  var t=0;
  if(!bar||!w.MutationObserver)return null;
  return new w.MutationObserver(function(){
    clearTimeout(t);t=setTimeout(function(){if(A3D_MCA.open)bimRibCraft('markup',true);},120);
  }).observe(bar,{subtree:true,attributes:true,attributeFilter:['disabled','aria-disabled','aria-pressed','class','hidden']});
}
function markupCraftAppPress(sel){
  var doc=markupCraftAppDoc(),b=doc&&doc.querySelector(sel);
  if(b){b.click();return true;}
  return false;
}
/* our plan, plotted as the PDF export plots it, as PDF bytes; the drawing area is painted back as it was */
function markupCraftAppPlanPdf(){
  var cv;
  try{cv=bimWithPlotPass(A3D.presentMode,function(){paint();return bimGetCanvasRGB();});}
  finally{paint();}
  return bimBuildSimplePdf(cv.w,cv.h,cv.rgb);
}
/* our plan to MarkupCraft as a sheet, through its own open (one more file in its set). → a promise of the sheets open */
function markupCraftAppSend(){
  var D=A3D_MCA,p=markupCraftAppMc(),w=markupCraftAppWin(),bytes,name,f;
  if(!D.ready||!p||!w){markupCraftAppStatus('Markup is not open yet.');return Promise.resolve(0);}
  try{bytes=markupCraftAppPlanPdf();}catch(eP){markupCraftAppStatus('Our plan could not be made into a sheet: '+(eP&&eP.message?eP.message:eP));return Promise.resolve(0);}
  name=markupCraftAppSheetName(bimFileStem(),new Date());
  f=new w.File([bytes],name,{type:'application/pdf'});
  markupCraftAppStatus('Sending our plan to Markup...');
  return Promise.resolve(p.openFiles([f])).then(function(){
    D.sent++;
    var n=(p.sheets||[]).length;
    markupCraftAppStatus('In Markup: '+name+', for review. '+n+' sheet'+(n===1?'':'s')+' open; Send sheet again to compare a later plan.');
    hubEmit('model.changed',{block:'markupcraft',what:'sheet sent',name:name});
    return n;
  },function(eO){markupCraftAppStatus('Markup did not open our plan: '+(eO&&eO.message?eO.message:eO));return 0;});
}
/* the tab shown: our plan sent by itself when MarkupCraft has nothing open and none was sent yet */
function markupCraftAppSyncIn(){
  var D=A3D_MCA,p=markupCraftAppMc();
  if(!D.auto||!D.ready||!p||D.sent)return false;
  if((p.files||[]).length||!(A3D.objs||[]).length)return false;
  markupCraftAppSend();
  return true;
}
/* what MarkupCraft has now: its sheets and its markups */
function markupCraftAppInfo(){
  var p=markupCraftAppMc(),m=[];
  try{m=p&&p.store&&p.store.all?p.store.all():[];}catch(e){m=[];}
  return {sheets:p?(p.sheets||[]).length:0,files:p?(p.files||[]).length:0,markups:m.length,tool:p?p.tool:null};
}
/* MarkupCraft's own toolbar as the ribbon's Markup tab, read from its page each time. Its buttons carry data-act (an
   action) or data-tool (a drawing tool): the ribbon's ids are "act:<name>" and "tool:<name>". */
function markupCraftAppModel(){
  var doc=markupCraftAppDoc(),out=[];
  if(!A3D_MCA.ready||!doc||!doc.querySelector('.mc-tools'))return null;
  [].slice.call(doc.querySelectorAll('.mc-tools .mc-tool-group')).forEach(function(g){
    var p={title:g.getAttribute('aria-label')||'',big:[],small:[]},seen={};
    if(g.hidden||g.closest('[hidden]'))return;
    var one=function(b,big){
      var a=b.getAttribute('data-act'),tl=b.getAttribute('data-tool'),id=a?'act:'+a:'tool:'+tl,ic=b.querySelector('i.bi'),kb=b.querySelector('kbd'),c=(b.querySelector('span')||b).cloneNode(true),lab;
      [].slice.call(c.querySelectorAll('kbd,i')).forEach(function(k){k.parentNode.removeChild(k);});
      lab=c.textContent.replace(/\s+/g,' ').replace(/^\s+|\s+$/g,'');
      if((!a&&!tl)||seen[id])return;
      seen[id]=1;
      (big?p.big:p.small).push({id:id,label:lab||b.getAttribute('title')||id,title:(b.getAttribute('title')||lab)+(kb?' ('+kb.textContent+')':''),icon:ic?ic.outerHTML:'',
        off:b.disabled||b.getAttribute('aria-disabled')==='true',on:b.getAttribute('aria-pressed')==='true'||b.classList.contains('is-active')});
    };
    [].slice.call(g.querySelectorAll('.mc-tool-row > button.mc-tool[data-act],.mc-tool-row > button.mc-tool[data-tool]')).forEach(function(b){one(b,true);});
    [].slice.call(g.querySelectorAll('[role^="menuitem"][data-act],[role^="menuitem"][data-tool]')).forEach(function(b){one(b,false);});
    if(p.big.length||p.small.length)out.push(p);
  });
  return out;
}
function markupCraftAppCmd(id){
  var s=markupCraftAppSel(id);
  return s?markupCraftAppPress(s):false;
}
function markupCraftAppEmbed(){
  var doc=markupCraftAppDoc(),st;
  if(!doc||!doc.documentElement)return;
  if(!doc.getElementById('a3d-embed-css')){st=doc.createElement('style');st.id='a3d-embed-css';st.textContent='html.a3d-embedded .mc-tools{display:none!important}';doc.head.appendChild(st);}
  doc.documentElement.classList.toggle('a3d-embedded',document.body.classList.contains('a3d-ribbon'));
}
function markupCraftAppIcons(){
  var w=markupCraftAppWin(),l;
  if(document.getElementById('a3d-bi-css')||!w||!/^https?:/.test(String(w.location&&w.location.protocol)))return;
  l=document.createElement('link');l.id='a3d-bi-css';l.rel='stylesheet';
  l.href=new URL('assets/vendor/bootstrap-icons/1.13.2/bootstrap-icons.min.css',w.location.href).href;
  document.head.appendChild(l);
}
function markupCraftAppHtml(web){
  if(!web)return '<div class="a3d-rvw-bar a3d-mca-bar" role="toolbar" aria-label="Markup"><strong class="a3d-mca-name">Markup</strong>'+
    '<span class="a3d-rvw-status a3d-mca-status" aria-live="polite">Markup runs in the web version of this app (GitHub Pages, or any web server), not in a file opened from this computer: '+
    'its code is ES modules, which a browser does not load from a file. <a href="'+MARKUP_CRAFT_APP.pages+'" target="_blank" rel="noopener">Open Markup in the web version</a>.</span>'+
    '<button type="button" data-mca="close">Back</button></div>';
  return '<div class="a3d-rvw-bar a3d-mca-bar a3d-mca-web" role="toolbar" aria-label="Markup"><strong class="a3d-mca-name">Markup</strong>'+
    '<button type="button" data-mca="send" title="Send our plan to Markup as a sheet for review: each sending is a sheet of its own, to compare">Send sheet</button>'+
    '<span class="a3d-rvw-status a3d-mca-status" aria-live="polite">Loading Markup...</span>'+
    '<button type="button" data-mca="help">Help</button><button type="button" data-mca="settings">Settings</button>'+
    '<button type="button" data-mca="close">Back</button></div><iframe class="a3d-mca-frame" title="Markup"></iframe>';
}
function markupCraftAppAct(a){
  if(a==='close')bimShellSetTab(A3D_MCA.prev||'browser');
  else if(a==='send')return markupCraftAppSend();
  else if(a==='help')return markupCraftAppPress('[data-help-open]');
  else if(a==='settings')return markupCraftAppPress('[data-settings-open]');
  return null;
}
function markupCraftAppFit(){
  var D=A3D_MCA,c=document.getElementById('a3d-canvas'),v=c&&c.parentElement,r;
  if(!D.el||!D.open||!v)return false;
  r=v.getBoundingClientRect();
  if(!(r.width>0&&r.height>0))return false;
  D.el.style.left=Math.round(r.left)+'px';D.el.style.top=Math.round(r.top)+'px';D.el.style.width=Math.round(r.width)+'px';D.el.style.height=Math.round(r.height)+'px';
  D.el.style.right='auto';D.el.style.bottom='auto';
  if(!D.ro&&window.ResizeObserver){D.ro=new ResizeObserver(function(){if(A3D_MCA.open)markupCraftAppFit();});D.ro.observe(v);}
  return true;
}
function markupCraftAppOpen(){
  var D=A3D_MCA,web=!!markupCraftAppUrl(window.location&&window.location.protocol,'x'),sh=document.getElementById('a3d-shell'),el;
  document.body.classList.add('a3d-mcamode');
  D.open=true;
  if(sh&&document.body.classList.contains('a3d-ribbon')){sh.classList.add('collapsed');bimShellDockW();setTimeout(markupCraftAppFit,260);}
  hubEmit('mode.changed',{mode:'markup'});
  bimRibCraft('markup',true);
  if(D.el){D.el.style.display='';markupCraftAppTheme();markupCraftAppFit();if(!bimCraftDocStale('markup'))markupCraftAppSyncIn();return Promise.resolve(true);}
  el=document.createElement('div');
  el.className='a3d-review a3d-mca';el.setAttribute('role','dialog');el.setAttribute('aria-label','Markup');
  el.innerHTML=markupCraftAppHtml(web);
  document.body.appendChild(el);
  D.el=el;
  el.addEventListener('click',function(ev){
    var b=ev.target&&ev.target.closest&&ev.target.closest('[data-mca]'),a=b&&b.getAttribute('data-mca');
    if(a)markupCraftAppAct(a);
  });
  if(!web)return Promise.resolve(false);
  D.frame=el.querySelector('iframe');
  markupCraftAppFit();
  window.addEventListener('resize',markupCraftAppFit);
  markupCraftAppLoad();
  return Promise.resolve(true);
}
function markupCraftAppClose(){
  var D=A3D_MCA;
  if(!D.el)return;
  bimCraftDocLeave('markup',null);   /* __acad3dV345: its work is kept with the project */
  if(D.frame){D.el.style.display='none';}else{if(D.el.parentNode)D.el.parentNode.removeChild(D.el);D.el=null;}
  D.open=false;
  document.body.classList.remove('a3d-mcamode');
  hubEmit('mode.changed',{mode:'design'});
  bimRibCraft('markup',false);
}
function markupCraftAppTab(t,was){
  var D=A3D_MCA;
  if(t==='markupcraft'){if(was&&was!=='markupcraft')D.prev=was;if(!D.open)markupCraftAppOpen();}
  else if(D.open)markupCraftAppClose();
}
function markupCraftAppCommand(){bimShellSetTab(A3D_MCA.open?(A3D_MCA.prev||'browser'):'markupcraft');}
export {
  A3D_MCA, markupCraftAppAct, markupCraftAppCmd, markupCraftAppCommand, markupCraftAppInfo,
  markupCraftAppLoad, markupCraftAppModel, markupCraftAppPlanPdf, markupCraftAppPress, markupCraftAppSend,
  markupCraftAppTab, markupCraftAppUrl
};
