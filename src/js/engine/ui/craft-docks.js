import { A3D_CCA } from '../civil/civilcraft-app.js';
import { A3D_KCA } from '../cad/cadcraft-app.js';
import { A3D_PCA } from '../parts/partcraft-app.js';
import { A3D_TCA } from '../takeoff/takeoffcraft-app.js';
import { A3D_MCA } from '../markup/markupcraft-app.js';
import { A3D_MDC } from '../model/modelcraft-app.js';
import { A3D_DTC } from '../detail/detailcraft-app.js';
import { bimMirStart, bimMirStop } from '../bim/bim-mirror.js';
import { bimShellDockW } from './tool-palette.js';
import { bimCsOne } from './clean-screen.js';
import { bimRpDraw, bimRpPane } from './right-tabs-run.js';

/* __acad3dV349d: the docks fed by every app. The owner, 2026-12-06, the reference studio's frame: one left dock and one
   Properties pane whatever app draws the view. When a sister app's view is on screen on a computer, its own left panel
   (its tree: Site, Layers, Feature history, Sheets, Outliner, Model) fills the left dock and its right panel (Properties,
   Items, Markup panels, Entity info) the dock's Properties pane, each a live copy (bim/bim-mirror.js) that does what is
   done in it to the original, as BimCraft's have since V322; the app's own panels give way in its page. Leaving the view
   gives the docks back. A phone or tablet, with no dock, keeps the app's panels in its page.
   docs/research/research-studio-ui.md, rows D1 to D5. */

/* each sister app's state, by its ribbon tab */
var BIM_CDOCK_ST={civil:function(){return A3D_CCA;},cad:function(){return A3D_KCA;},parts:function(){return A3D_PCA;},
  takeoff:function(){return A3D_TCA;},markup:function(){return A3D_MCA;},model:function(){return A3D_MDC;},detail:function(){return A3D_DTC;}};
var A3D_CDOCK={id:'',L:null,R:null};

/* ---- pure (tests/unit/craft-docks.test.mjs) ---- */
/* an app's two side panels in its page, found by their classes (cv-panel cv-left, cc-panel cc-right, ...): its prefix too */
function bimCdockSides(doc){
  var L=doc&&doc.querySelector('aside[class*="-panel"][class*="-left"]'),R=doc&&doc.querySelector('aside[class*="-panel"][class*="-right"]'),
    m=L&&/(?:^|\s)([a-z]+)-left(?:\s|$)/.exec(L.className||'');
  return {left:L||null,right:R||null,pre:m?m[1]:''};
}
/* the rule, in the app's page, that hides the two panels while they are in the docks */
function bimCdockCss(pre){
  if(!/^[a-z]+$/.test(pre||''))return '';
  return 'html.a3d-docked aside.'+pre+'-left,html.a3d-docked aside.'+pre+'-right{display:none!important}';
}
/* the app whose view is on screen and loaded, among [id, state] pairs: the first open and ready one */
function bimCdockPick(list){
  for(var i=0;i<list.length;i++){var D=list[i][1];if(D&&D.open&&D.ready&&D.frame)return list[i][0];}
  return '';
}

/* ---- live ---- */
function bimCdockOn(){var b=document.body;return b.classList.contains('a3d-ribbon')&&(b.classList.contains('a3d-revitdock')||bimCsOne());}   /* __acad3dV407 */
function bimCdockDoc(D){try{return D.frame.contentDocument;}catch(e){return null;}}
/* the icon font the copies' buttons draw with (Bootstrap Icons, MIT), from the app's own copy, once (as Civil's, V337) */
function bimCdockIcons(d){
  var src=d.querySelector('link[href*="bootstrap-icons"]'),l;
  if(document.getElementById('a3d-bi-css')||!src||!/^https?:/.test(String(src.href)))return;
  l=document.createElement('link');l.id='a3d-bi-css';l.rel='stylesheet';l.href=src.href;
  document.head.appendChild(l);
}
/* the docks give back: the copies stop, the app's page shows its own panels again */
function bimCdockStop(){
  var D=A3D_CDOCK.id&&BIM_CDOCK_ST[A3D_CDOCK.id](),d=D&&bimCdockDoc(D);
  bimMirStop(A3D_CDOCK.L);bimMirStop(A3D_CDOCK.R);
  A3D_CDOCK.L=A3D_CDOCK.R=null;A3D_CDOCK.id='';
  if(d&&d.documentElement)d.documentElement.classList.remove('a3d-docked');
  ['a3d-craftleft','a3d-craftprops'].forEach(function(id){var e=document.getElementById(id);if(e)e.innerHTML='';});
  document.body.classList.remove('a3d-craftdock');
}
/* called whenever a sister app's view is shown, loaded or left (ribbon.js bimRibCraft): the docks follow it */
function bimCdockSync(){
  var id=bimCdockOn()?bimCdockPick(Object.keys(BIM_CDOCK_ST).map(function(k){return [k,BIM_CDOCK_ST[k]()];})):'',D,d,S,lp,dock,left,props,st,css,sh,fresh;
  if(!id){if(A3D_CDOCK.id)bimCdockStop();return '';}
  fresh=A3D_CDOCK.id!==id;
  if(A3D_CDOCK.id&&A3D_CDOCK.id!==id)bimCdockStop();
  D=BIM_CDOCK_ST[id]();d=bimCdockDoc(D);
  if(!d)return '';
  S=bimCdockSides(d);
  lp=document.getElementById('a3d-leftpanel');dock=bimRpPane();
  if(!S.left||!lp)return '';
  left=document.getElementById('a3d-craftleft');
  if(!left){left=document.createElement('div');left.id='a3d-craftleft';left.className='a3d-tabbody a3d-craft-left a3d-mir';lp.appendChild(left);}
  if(!A3D_CDOCK.L||A3D_CDOCK.L.src!==S.left){bimMirStop(A3D_CDOCK.L);A3D_CDOCK.L=bimMirStart(S.left,left,D.frame.contentWindow);}
  if(S.right&&dock){
    props=document.getElementById('a3d-craftprops');
    if(!props){props=document.createElement('div');props.id='a3d-craftprops';props.className='a3d-mir';dock.appendChild(props);}
    if(!A3D_CDOCK.R||A3D_CDOCK.R.src!==S.right){bimMirStop(A3D_CDOCK.R);A3D_CDOCK.R=bimMirStart(S.right,props,D.frame.contentWindow);}
  }
  css=bimCdockCss(S.pre);
  if(css&&!d.getElementById('a3d-dock-css')){st=d.createElement('style');st.id='a3d-dock-css';st.textContent=css;d.head.appendChild(st);}
  d.documentElement.classList.add('a3d-docked');
  bimCdockIcons(d);
  A3D_CDOCK.id=id;
  document.body.classList.add('a3d-craftdock');bimRpDraw();
  /* the left panel, which the app shut for its own panels (V337c), opens again when they come in: they are in it now */
  sh=document.getElementById('a3d-shell');
  if(fresh&&sh&&sh.classList.contains('collapsed')){sh.classList.remove('collapsed');try{bimShellDockW();}catch(eW){}}
  return id;
}
export { A3D_CDOCK, bimCdockSync };
