import { A3D, A3D_DOCS, el } from '../core/state.js';
import { bimRightDesktop } from '../history/branches-merge.js';
import { bimDgState } from '../standards/registry.js';
import { refreshProps } from '../site-analysis/panel.js';
import {
  A3D_AW, bimAwEnter, bimAwFocusNow, bimAwOwns, bimAwSelKey
} from '../site-analysis/analysis-workspace.js';
import { paint } from '../map/terrain-3d.js';
import { bimRtIsOpen, bimRtWhole } from '../bim/room-table-run.js';
import { A3D_AR, bimArTab } from '../bim/area-panel-run.js';
import { A3D_TS } from '../sheets/type-draw.js';
import { bimTsCan, bimTsTabOn } from '../sheets/type-panel.js';
import { A3D_LDR, bimLdrOn } from '../sheets/layout-view.js';
import { A3D_MK } from '../sheets/page-markup-run.js';
import { bimMtTabOn } from '../sheets/markup-tools-run.js';
import { bimMkTabOn } from '../sheets/page-markup-panel.js';
import { bimSplitFit } from './view-split.js';
import { A3D_AS } from '../ai/assist-run.js';
import { bimAsOpen, bimAsShut } from '../ai/assist-ui.js';
import { BIM_RP_FIRST, BIM_RP_LAST, bimRpOrder, bimRpTabs } from './right-tabs.js';
import {
  A3D_CS, bimCsClean, bimCsGet, bimCsKeep, bimCsOne, bimCsPropsSet, bimCsSel
} from './clean-screen.js';
import { cvH, size } from './canvas-size.js';

/* right-tabs-run.js -- V407 (docs/work-orders/v407/SPEC.md): the right side of the clean screen on the page. One panel, #a3d-right, beside
   the drawing and not over it; its tabs, Properties, Areas, Results and the Assistant; a sister app's own Properties in the same tab
   while its view is open. The drawing gets narrower and what is in it stays where it is on the screen, so that nothing moves from under
   the pointer. On a tablet and a phone the panel is the drawer and the sheet it was, and the Assistant has its own; the full screen has
   Properties and Areas in its dock, as before. The rules are right-tabs.js. */
var A3D_RP={doc:null,last:'props'};
function bimRpSec(){return document.getElementById('a3d-propssec');}
/* where a sister app's Properties are shown: in this panel, or in the full screen's dock */
function bimRpPane(){return bimCsOne()?bimRpSec():document.getElementById('a3d-dockprops');}
/* the tab that is on now, by what is open: each has its own switch, so a command that opens one needs to know nothing of this file */
function bimRpAsked(){
  return A3D_AS.open&&bimCsOne()?'assistant':A3D_AR.on?'areas':bimTsTabOn()?'styles':bimMkTabOn()?'comments':bimMtTabOn()?'tools':bimLdrOn()?'':A3D_AW.on&&bimAwOwns()&&!A3D_AW.props?'results':'';
}
/* what the panel was shut for: another selection, another analysis or another view opens it again */
function bimRpKey(sel){
  var k=A3D_AW.on&&A3D_AW.pick;
  if(bimLdrOn())return 'sheet|'+A3D_LDR.id;   /* __acad3dV418: beside a sheet it is open, or shut, for the whole sheet */
  return [sel,A3D_AW.on?1:0,k?k.k+':'+k.id:'',A3D_AW.on?bimAwFocusNow()||'':'',A3D_CS.app?1:0].join('|');
}
function bimRpNow(){
  var P=A3D_CS,sel=bimLdrOn()?'sheet':bimRtWhole()?'':bimCsSel(),off=!!P.off&&P.off===bimRpKey(bimCsSel()),asked=bimRpAsked();
  if(off&&(asked==='results'||asked==='styles'||asked==='comments'||asked==='tools'))asked='';   /* shut, Analyze's answer waits behind its button */
  if(!asked&&!off&&(P.asked||bimCsGet().props||A3D_AW.on||P.app))asked='props';
  return bimRpTabs({sheet:bimTsCan(),sel:sel,shut:off?sel:'',asked:asked,
    building:A3D_AR.on||bimRtIsOpen()||A3D.objs.some(function(o){return !o.context&&(o.t==='solid'||o.t==='room'||!!o.bim);}),
    results:!P.app&&(A3D_AW.on||!!bimDgState().last)});
}
function bimRpOn(T){return T.tabs.filter(function(t){return t.on;})[0].id;}
/* the tabs as they are now, and what stands under them */
function bimRpDraw(T){
  var s=bimRpSec(),clean=bimCsClean(),one=A3D_CS.ready&&bimCsOne(),on,e,pane;
  if(!s||!A3D_CS.ready)return;
  T=T||bimRpNow();on=clean?bimRpOn(T):A3D_AR.on?'areas':bimTsTabOn()?'styles':bimMkTabOn()?'comments':bimMtTabOn()?'tools':'props';
  if(one&&document.body.classList.contains('a3d-cs-props'))A3D_RP.last=on;
  document.body.classList.toggle('a3d-rp-one',one);
  [].forEach.call(s.querySelectorAll('[data-rptab]'),function(b){
    var k=b.getAttribute('data-rptab');
    b.hidden=clean?!T.tabs.some(function(t){return t.id===k;}):k!=='props'&&k!=='areas'&&!((k==='styles'||k==='comments'||k==='tools')&&bimTsCan());
    if(k==='assistant'&&k!==on&&bimTsCan())b.hidden=true;   /* __acad3dV434: beside a sheet four tabs fit whole, and the Assistant is at the top of the page */
    b.setAttribute('aria-selected',String(k===on));b.tabIndex=k===on?0:-1;
    if(k===on&&A3D_RP.seen!==on&&b.parentNode.scrollWidth>b.parentNode.clientWidth+1){A3D_RP.seen=on;b.parentNode.scrollLeft=b.offsetLeft-b.parentNode.offsetLeft-b.parentNode.clientWidth/2+b.offsetWidth/2;}   /* __acad3dV428 */
  });
  e=document.getElementById('a3d-assist');
  if(e&&(e.parentNode===s)!==one)(one?s:document.body).appendChild(e);
  pane=bimRpPane();
  ['a3d-bimprops','a3d-craftprops'].forEach(function(id){e=document.getElementById(id);if(e&&pane&&e.parentNode!==pane)pane.appendChild(e);});
  s.classList.toggle('a3d-rp-as',one&&on==='assistant');
  s.classList.toggle('a3d-rp-mir',one&&on==='props'&&A3D_CS.app&&!!s.querySelector(':scope>:is(#a3d-bimprops,#a3d-craftprops):not(:empty)'));
}
/* the numbers over the drawing go on two lines where there is not the width for one; what stands under them moves down as much */
function bimRpNums(){
  var e=document.getElementById('a3d-cnums'),h=e&&e.getClientRects().length?e.offsetHeight-42:0;
  document.body.style.setProperty('--nums-more',(h>8&&!document.body.classList.contains('a3d-tier-phone')?h:0)+'px');
}
/* the page's fixed parts keep clear of it */
function bimRpRoom(){
  var r=document.getElementById('a3d-right'),on=document.body.classList.contains('a3d-cs-props');
  document.documentElement.style.setProperty('--right-w',(on&&r?Math.round(r.getBoundingClientRect().width):0)+'px');
}
/* a change of the drawing's width, with what is drawn left where it is on the screen: the camera looks as much aside as the middle went (camMid) */
function bimRpStill(fn){
  var v=el.cv&&el.cv.parentNode,a,b;
  function mid(){var r=v.getBoundingClientRect();return r.width>0?r.left+r.width/2:null;}
  a=v&&A3D_RP.doc===A3D_DOCS.active?mid():null;A3D_RP.doc=A3D_DOCS.active;   /* another project's view is its own */
  fn();
  bimRpRoom();
  if(!v||!A3D.on)return;
  bimSplitFit();
  try{size();}catch(e){console.warn('[BIM] The drawing could not take its new width',e);}
  b=mid();
  if(a===null||b===null||Math.abs(a-b)<0.01||!(cvH()>0))return;
  A3D.cam.sh=(A3D.cam.sh||0)+(a-b)/cvH();
  paint();
}
/* a tab pressed */
function bimRpGo(t){
  var r=document.getElementById('a3d-right'),one=bimCsOne(),clean=bimCsClean();
  if(t==='assistant'){if(!one&&r)r.classList.remove('open');return bimAsOpen();}
  if(one&&A3D_AS.open)bimAsShut();
  A3D_TS.tab=t==='styles';
  A3D_MK.tab=t==='comments';   /* __acad3dV421 */
  A3D_MK.tools=t==='tools';   /* __acad3dV428 */
  bimArTab(t==='areas');
  if(t==='results'){if(!A3D_AW.on)bimAwEnter();A3D_AW.props=false;A3D_AW.over=bimAwSelKey();}
  else if(clean&&t==='props'&&A3D_AW.on){A3D_AW.over=null;A3D_AW.props=true;}
  refreshProps();
  if(!clean)return true;
  if(!bimCsPropsSet(true)&&r&&!bimRightDesktop())r.classList.add('open');
  return true;
}
/* the button at the bar's right end: shuts it, or brings it back as it was left */
function bimRpToggle(){
  var on=!document.body.classList.contains('a3d-cs-props'),t=A3D_RP.last;
  bimCsGet().props=on;bimCsKeep();
  if(!on)return bimCsPropsSet(false);
  return bimRpGo(bimRpNow().tabs.some(function(x){return x.id===t;})&&t!=='results'?t:'props');
}
function bimRpWire(){
  var s=bimRpSec();
  if(!s)return;
  s.addEventListener('click',function(ev){var b=ev.target.closest('[data-rptab]');if(b)bimRpGo(b.getAttribute('data-rptab'));});
  s.addEventListener('keydown',function(ev){
    var b=ev.target.closest&&ev.target.closest('[data-rptab]'),L,i;
    if(!b||!/^(ArrowLeft|ArrowRight|Home|End)$/.test(ev.key))return;
    ev.preventDefault();ev.stopPropagation();
    L=[].filter.call(s.querySelectorAll('[data-rptab]'),function(x){return !x.hidden;});i=L.indexOf(b);
    i=ev.key==='Home'?0:ev.key==='End'?L.length-1:(i+(ev.key==='ArrowRight'?1:L.length-1))%L.length;
    bimRpGo(L[i].getAttribute('data-rptab'));L[i].focus();
  });
}
/* Properties of a thing, its groups in the order a person changes them; the clean screen's */
function bimRpSort(html){
  var t,G=[],L=[],g=null,first,last,F;
  if(!bimCsClean())return html;
  t=document.createElement('template');t.innerHTML=html;
  [].slice.call(t.content.childNodes).forEach(function(n){
    if(n.nodeType===1&&n.classList.contains('a3d-pgrp')){g={title:n.getAttribute('data-a3dpgrp'),rows:1,n:[n]};G.push(g);}
    else if(g)g.n.push(n);   /* its rows, and a note under them */
  });
  if(g)L=g.n.splice(g.n[1]&&g.n[1].nodeType===1&&g.n[1].classList.contains('a3d-pgbody')?2:1);   /* what ends the panel, the notes and Apply, still ends it */
  first=G.filter(function(x){return BIM_RP_LAST.indexOf(x.title)<0;});last=G.filter(function(x){return BIM_RP_LAST.indexOf(x.title)>=0;});
  F=bimRpOrder(first,BIM_RP_FIRST).concat(bimRpOrder(last,BIM_RP_LAST));
  F.forEach(function(x){x.n.forEach(function(n){t.content.appendChild(n);});});
  L.forEach(function(n){t.content.appendChild(n);});
  return t.innerHTML;
}
export {
  A3D_RP, bimRpDraw, bimRpGo, bimRpKey, bimRpNow, bimRpNums, bimRpOn, bimRpPane, bimRpRoom, bimRpSort,
  bimRpStill, bimRpToggle, bimRpWire
};
