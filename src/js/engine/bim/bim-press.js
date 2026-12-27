import { A3D, A3D_DOCS } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimCoreLoad } from './bimcraft-core.js';
import {
  A3D_BCA, bimCraftAppLoad, bimCraftAppPalette, bimCraftAppPanels, bimCraftAppPress, bimCraftAppSend,
  bimCraftAppStatus, bimCraftAppUrl
} from './bimcraft-app.js';
import { bimBldBytes } from './bim-model.js';
import { bimShellDockW, bimShellSetTab } from '../ui/tool-palette.js';
import { bimRibSoon } from '../ui/ribbon.js';
import { bimPwNext, bimPwOff } from '../hub/press-wait.js';
import { HUB_BIM_TOOLS } from '../hub/bim-tools.js';



/* bim-press.js -- V373 C-10 and C-11 (docs/work-orders/v373/SPEC.md): a tool of BimCraft's, pressed from anywhere in the app. The
   press waits while the building opens; with none in the project it starts an empty one with the project's levels and goes on. The
   empty one is only open in BIM: it becomes the project's when something drawn there is applied, as any change is. A tool that opens
   a tab of BimCraft's right panel, which the app keeps shut (bimcraft-app.js, bimCraftAppPalette), has that tab shown. One press
   waits at a time: a later one takes its place, Escape or leaving BIM drops it. */
var A3D_BPR={job:null,t:0,making:null,esc:false,max:30000,step:100,settle:500};
var BIM_BPR_SHUT=/Open an IFC first|Wait for the current operation|open a model or start a new building first/i;   /* BimCraft's words (lang/en.json ws.why.open, ws.why.busy) while nothing is open yet */
/* on a phone BimCraft builds no ribbon: the tool's own button instead, by BimCraft's own map from one to the other (hub/bim-tools.js, V374);
   any without one is the tool of the same name. 1: its Draw mode is turned on first, as BimCraft does */
function bimBprBare(d,sel){
  var R=HUB_BIM_TOOLS.rows,i,m=/data-ws-command="([a-z0-9.-]+)"/.exec(sel);
  if(!m||!d.documentElement.classList.contains('cc-phone')||d.querySelector('[data-ws-tab]'))return null;
  for(i=0;i<R.length;i++)if(R[i][3]===m[1]&&R[i][5])return [R[i][5],R[i][6]];
  return ['[data-mtool="'+m[1]+'"]',1];
}
/* does the tool draw, by its row there: such a tool needs a building open. One with no button of its own (Wall) draws, as above */
function bimBprDraws(sel){
  var R=HUB_BIM_TOOLS.rows,i,m=/data-ws-command="([a-z0-9.-]+)"/.exec(sel);
  if(m)for(i=0;i<R.length;i++)if(R[i][3]===m[1])return !R[i][5]||!!R[i][6];
  return false;
}
function bimBprDoc(){var d=null;try{d=A3D_BCA.frame&&A3D_BCA.frame.contentDocument;}catch(e){d=null;}return d;}
/* the tool's own words for why it is off, without its name; '' when it is on */
function bimBprOff(b,label){
  var s;
  if(!b.disabled&&b.getAttribute('aria-disabled')!=='true')return '';
  s=String(b.getAttribute('title')||'').replace(/\s+/g,' ').replace(/^\s|\s$/g,'');
  return (s.toLowerCase().indexOf(label.toLowerCase()+': ')===0?s.slice(label.length+2):s.replace(/^[^:.]{1,40}: /,''))||'it is off now';
}
/* what press-wait.js decides by; J.at: since when a building has been open, so that a page still filling in is not taken as settled */
function bimBprState(J){
  var D=A3D_BCA,d=bimBprDoc(),b=null,c,off='',now=Date.now(),ready=!!(D.ready&&d),bare=ready?bimBprBare(d,J.sel):null;
  if(ready&&J.doc!==d){J.doc=d;J.at=0;J.tabbed=false;}
  J.draw=!!(bare&&bare[1]);
  if(bare)b=d.querySelector(bare[0]);
  if(ready&&!bare&&J.tab&&!J.tabbed)J.tabbed=bimCraftAppPress('[role="tab"][data-ws-tab="'+J.tab+'"]');
  if(ready&&!bare&&(!J.tab||J.tabbed))b=d.querySelector(J.sel);
  c=ready?d.querySelector('[data-close-model]'):null;
  if(b)off=bimPwOff(bimBprOff(b,J.label),!bare&&bimBprDraws(J.sel),!!c&&!c.disabled);else if(bare)off='it needs a wider screen than this one';
  if(!c||c.disabled||BIM_BPR_SHUT.test(off))J.at=0;else if(!J.at)J.at=now;
  c=!!J.at&&now-J.at>=A3D_BPR.settle;   /* its own buttons are on before a building is open, so with no ribbon they wait for it */
  return {ready:ready,there:bare?c:!!b,off:off,open:c||(!!off&&!J.at&&!BIM_BPR_SHUT.test(off)),
    building:!!bimBldBytes(),started:!!(A3D_BPR.making||D.blank),ms:now-J.t0,max:A3D_BPR.max,b:b};
}
/* o: {label, sel: the tool in BimCraft's page, tab: the ribbon tab it is on, done(ok)}. True when it was pressed or is on its way */
function bimBprGo(o){
  var P=A3D_BPR,D=A3D_BCA,J;
  if(!bimCraftAppUrl(window.location&&window.location.protocol,'x')){bimShellSetTab('bimcraft');a3dToast(o.label+': BIM runs in the web version of this app, not in a file opened from this computer');return false;}
  bimBprDrop();
  D.hold=!D.frame&&!bimBldBytes();   /* its first opening in a project with none: straight to an empty building, not the empty page before it */
  if(!D.open)bimShellSetTab('bimcraft');
  bimBprClear();
  J={label:o.label,sel:o.sel,tab:o.tab||'',done:o.done||null,t0:Date.now(),at:0,doc:null,tabbed:false,again:false};
  P.job=J;
  if(!P.esc){P.esc=true;window.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&A3D_BPR.job)bimBprDrop();},true);}
  if(D.hold){D.hold=false;bimBprBlank(J);}
  bimBprTick();
  return true;
}
function bimBprDrop(){var P=A3D_BPR;clearTimeout(P.t);if(P.job){P.job=null;bimCraftAppStatus('');}}
function bimBprTick(){
  var P=A3D_BPR,J=P.job,s,n;
  if(!J)return;
  if(!A3D_BCA.open){bimBprDrop();return;}   /* left meanwhile */
  s=bimBprState(J);n=bimPwNext(s);
  if(n==='press'){
    P.job=null;
    if(J.said)bimCraftAppStatus('');
    if(J.draw)bimBprDraw(J,s.b,0);else bimBprPress(J.doc,s.b);
    if(J.done)J.done(true);
    return;
  }
  if(n==='stop'){
    bimBprDrop();
    a3dToast(J.label+': '+(s.off&&s.open?s.off:s.building||s.started?'the building did not open in time. Try again, or choose Load in the BIM ribbon':'BIM did not open in time'));
    if(J.done)J.done(false);
    return;
  }
  if(n==='new')bimBprBlank(J);
  else if(s.ready&&!s.open&&s.building&&!s.started&&!J.again&&!J.at&&A3D_BCA.shut){J.again=true;bimCraftAppSend();}   /* its file was closed there */
  J.said=J.label+': '+(A3D_BCA.blank||P.making?'starting an empty building...':'opening the building...');
  bimCraftAppStatus(J.said);
  P.t=setTimeout(bimBprTick,P.step);
}
/* the project's levels as BimCraft's, in mm, the lowest first; two of 3 m when it has one or none */
function bimBprLevels(L){
  var seen={},out=(L||[]).filter(function(l){return l&&isFinite(l.elev);}).slice().sort(function(a,b){return a.elev-b.elev;}).map(function(l,i){
    var n=String(l.name||'Level '+i).slice(0,60),k=n,q=2;
    while(seen[k])k=n+' ('+(q++)+')';
    seen[k]=1;
    return {name:k,elevation:Math.round(l.elev*1000),height:l.height>=0.1?Math.round(l.height*1000):3000};
  });
  return out.length>1?out:[{name:out.length?out[0].name:'Level 0',elevation:out.length?out[0].elevation:0,height:3000},{name:'Level 1',elevation:(out.length?out[0].elevation:0)+3000,height:3000}];
}
function bimBprBlank(J){
  var P=A3D_BPR,name=String(A3D.titleBlock&&A3D.titleBlock.project||'Building').slice(0,80),doc=A3D_DOCS.active;
  P.making=bimCoreLoad().then(function(D){
    var t;
    if(P.job===null||!A3D_BCA.open||A3D_DOCS.active!==doc||bimBldBytes()){if(!A3D_BCA.frame.getAttribute('src'))bimCraftAppLoad('');return null;}   /* called off, or no longer wanted */
    t=D.C.newModel.newBuilding({name:name,siteName:'Site',levels:bimBprLevels(A3D.levels),now:new Date()});
    return bimCraftAppSend({text:t,name:name});
  }).then(function(){P.making=null;},function(e){
    P.making=null;console.warn('[BIM] An empty building',e);
    if(A3D_BCA.frame&&!A3D_BCA.frame.getAttribute('src'))bimCraftAppLoad('');
    if(P.job){bimBprDrop();a3dToast(J.label+': an empty building could not be started ('+String(e&&e.message||e)+')');}
  });
}
/* on a phone or a tablet the side panel lies over the drawing: shut, so what was pressed can be seen */
function bimBprClear(){
  var sh=document.getElementById('a3d-shell');
  if(sh&&document.body.classList.contains('a3d-tier-overlay')&&!sh.classList.contains('collapsed')){sh.classList.add('collapsed');bimShellDockW();}
}
function bimBprDraw(J,b,n){
  var t=J.doc.querySelector('[data-model-toggle]'),on=!t||t.getAttribute('aria-pressed')==='true';
  if(!A3D_BCA.open||bimBprDoc()!==J.doc||A3D_BPR.job)return;
  if(on||n>40){bimBprPress(J.doc,b);return;}
  if(!n)t.click();
  setTimeout(function(){bimBprDraw(J,b,n+1);},50);
}
/* the press itself, and the tab of the right panel it opened, shown */
function bimBprTab(d){var t=d.querySelector('aside.bc-right .bc-rtab[aria-selected="true"]');return t?t.getAttribute('data-rtab'):'';}
function bimBprPress(d,b){
  var was=bimBprTab(d),hit='',n=0;
  function on(ev){var t=ev.target&&ev.target.closest&&ev.target.closest('aside.bc-right .bc-rtab[data-rtab]');if(t)hit=t.getAttribute('data-rtab');}
  function look(){
    var now=hit||bimBprTab(d);
    if((hit||now!==was)&&now&&now!=='props'){   /* its Properties are in the app's own panel already */
      d.removeEventListener('click',on,true);
      if(A3D_BCA.open&&bimBprDoc()===d){bimCraftAppPanels();bimCraftAppPalette(now,true);}
    }else if(++n<12)setTimeout(look,70);else d.removeEventListener('click',on,true);
  }
  d.addEventListener('click',on,true);
  b.click();bimRibSoon();
  setTimeout(look,30);
}
export { bimBprGo };
