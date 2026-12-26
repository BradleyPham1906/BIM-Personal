import { A3D, A3D_DOCS } from '../core/state.js';
import { bimEsc } from '../layers/layer-manager.js';
import { A3D_UNITS, bimSetUnits } from '../properties/palette.js';
import { bimMapFind } from '../properties/map-address-site-data.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimTpKind } from '../site-tools/start-kinds.js';
import { bimBldValid } from '../bim/bim-model.js';
import { bimMapOrigin } from '../map/map-tiles.js';
import { bimSltFrom } from '../map/site-lots-run.js';
import { bimDlStart } from '../map/site-draw-run.js';
import { paint } from '../map/terrain-3d.js';
import { bimCleanShell } from '../assets/library-drag.js';
import { saveSoon } from '../core/objects-save.js';
import { A3D_SPILL } from '../core/idb-store.js';
import { bimDocsCreate, bimDocsNotify, bimProjectLabel, bimStartShowing } from './project-tabs.js';
import { bimViewCur, bimViewGo } from './view-tabs.js';
import { A3D_PA, bimPbOpen } from './path-bar.js';
import { bimStwAuto, bimStwDiff, bimStwHtml, bimStwName, bimStwWhy } from './start-window.js';
import { bimCsName } from './clean-screen.js';

/* start-window-run.js -- V387 (docs/work-orders/v387/SPEC.md): the start window on the page. It opens for a project started with New
   project, a tab's plus or one of the three templates, and once on a first visit. The project is there already: the window only fills it in,
   so skipping it, Esc or a press beside it loses nothing. The lot is the Site step's own: a found one (site-lots-run.js) or a drawn one
   (site-draw-run.js). */
var A3D_STW={doc:null,was:null,busy:0,seq:0,wait:false};
function bimStwEl(){return document.getElementById('a3d-startw');}
/* the window is up, or about to be: "What do you do?" is asked after it */
function bimStwUp(){return A3D_STW.wait||!!bimStwEl();}
function bimStwSay(t){var p=bimStwEl()&&bimStwEl().querySelector('p');if(p)p.textContent=t;}
function bimStwRead(){
  var f=bimStwEl()&&bimStwEl().querySelector('form');
  return f?{address:f.elements.address.value,name:f.elements.project.value,units:f.elements.units.value}:null;
}
function bimStwRename(n){
  A3D.titleBlock.project=n;
  try{bimCleanShell();}catch(e){console.warn('[BIM] The left panel could not be redrawn',e);}
  bimDocsNotify('name',A3D_DOCS.active);bimCsName();refreshProps();paint();saveSoon();   /* the tabs draw the name at once */
}
/* the name and the unit go into the project as they are typed; an address not searched for waits in the Site step's box */
function bimStwKeep(){
  var v=bimStwRead(),d;
  if(!v||A3D_STW.doc!==A3D_DOCS.active)return v;
  d=bimStwDiff(v,A3D_STW.was);
  if(d.name){bimStwRename(d.name);A3D_STW.was.name=d.name;A3D_STW.was.own=true;}
  if(d.units){bimSetUnits(d.units);A3D_STW.was.units=d.units;}
  A3D_PA.addr=v.address;
  return v;
}
function bimStwOff(keep){
  var e=bimStwEl();
  A3D_STW.seq++;A3D_STW.busy=0;
  if(!e)return false;
  if(keep)bimStwKeep();
  if(e.contains(document.activeElement))document.activeElement.blur();   /* the keys go back to the drawing */
  e.parentNode.removeChild(e);
  return true;
}
function bimStwBusy(on){
  var e=bimStwEl();
  A3D_STW.busy=on?1:0;
  if(e)[].forEach.call(e.querySelectorAll('input,select,button:not([data-sw="skip"])'),function(x){x.disabled=!!on;});
}
/* the address found, the project named by it if the person gave no name, then the lots there or the drawing of one */
function bimStwGo(go){
  var v=bimStwKeep(),why,n,p,doc=A3D_STW.doc;
  if(!v||A3D_STW.busy)return false;
  why=bimStwWhy(go,v.address);
  function field(){var i=bimStwEl()&&bimStwEl().querySelector('[name="address"]');if(i)i.focus();}
  if(why){bimStwSay(why);field();return false;}
  if(bimViewCur()!=='own')bimViewGo('own');
  p=bimMapFind(v.address);
  if(!p){bimStwSay('One search a second: press it again.');return false;}
  bimStwBusy(true);bimStwSay('Finding it ...');n=++A3D_STW.seq;
  p.then(function(r){
    if(n!==A3D_STW.seq||doc!==A3D_DOCS.active)return;   /* skipped meanwhile */
    if(!r.found){
      bimStwBusy(false);
      bimStwSay(r.error?'The address search did not answer ('+r.error+'). It needs the internet. Try again, or press Skip.':'Nothing was found for '+r.q+'. Add the town, or press Skip.');
      field();return;
    }
    if(!A3D_STW.was.own&&bimStwAuto(A3D_STW.was.name)){
      r=bimStwName(v.address,A3D_DOCS.docs.map(function(d){return d.id===doc?'':d.name;}));
      if(r)bimStwRename(r);
    }
    bimStwOff(false);A3D_PA.addr='';
    if(go==='draw')bimDlStart();else bimSltFrom(null);
  }).then(null,function(e){
    console.warn('[BIM] The start window',e);
    if(n===A3D_STW.seq){bimStwBusy(false);bimStwSay('That did not work: '+(e&&e.message||e));}
  });
  return true;
}
function bimStwOpen(){
  var e,k=A3D.site?bimTpKind(A3D.site.start):null;
  if(!A3D_DOCS.active)return false;
  bimStwOff(true);bimPbOpen('');
  A3D_STW.doc=A3D_DOCS.active;A3D_STW.was={name:bimProjectLabel(),units:A3D_UNITS.key,own:false};
  e=document.createElement('div');e.id='a3d-startw';e.setAttribute('role','dialog');e.setAttribute('aria-labelledby','a3d-swh');
  e.innerHTML=bimStwHtml({name:A3D_STW.was.name,address:A3D.site&&A3D.site.address||'',units:A3D_UNITS.key,from:k?k.name:''},bimEsc);
  e.addEventListener('submit',function(ev){ev.preventDefault();bimStwGo('find');});
  e.addEventListener('click',function(ev){
    var b=ev.target.closest&&ev.target.closest('[data-sw]'),a=b&&b.getAttribute('data-sw');
    if(a==='skip')bimStwOff(true);else if(a)bimStwGo(a);
  });
  document.body.appendChild(e);
  if(!(typeof window.matchMedia==='function'&&window.matchMedia('(pointer:coarse)').matches))e.querySelector('input').focus();   /* on a phone the keyboard would cover it */
  return true;
}
/* New project, wherever it is pressed: the new project's id */
function bimStwNew(){
  var id=bimDocsCreate(true);
  if(id)bimStwOpen();
  return id;
}
/* once, on a first visit, when the project it opened with is read and has nothing in it */
function bimStwFirst(){
  var n=0;
  A3D_STW.wait=true;
  (function look(){
    if((A3D_SPILL.loading||!A3D_DOCS.active)&&++n<40){setTimeout(look,150);return;}
    A3D_STW.wait=false;
    if(A3D_SPILL.loading||!A3D_DOCS.active||bimStartShowing()||bimStwEl()||A3D.objs.length||bimBldValid(A3D.bimModel)||A3D.site&&A3D.site.address||bimMapOrigin())return;
    bimStwOpen();
  })();
}
window.addEventListener('pointerdown',function(ev){
  if(bimStwEl()&&!A3D_STW.busy&&!(ev.target.closest&&ev.target.closest('#a3d-startw')))bimStwOff(true);
},true);
document.addEventListener('keydown',function(ev){
  if(ev.key==='Escape'&&bimStwEl()){ev.preventDefault();ev.stopPropagation();bimStwOff(true);}
},true);
window.addEventListener('a3ddocs',function(){if(bimStwEl()&&A3D_STW.doc!==A3D_DOCS.active)bimStwOff(false);});
export { bimStwFirst, bimStwNew, bimStwOpen, bimStwUp };
