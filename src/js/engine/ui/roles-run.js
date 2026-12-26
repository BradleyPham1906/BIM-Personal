import { A3D, A3D_DOCS } from '../core/state.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimBldValid } from '../bim/bim-model.js';
import { bimShellSetTab } from './tool-palette.js';
import { A3D_SPILL } from '../core/idb-store.js';
import { A3D_FR, frPanelOpen } from '../field/fr-panel.js';
import { bimRibWorkspace } from './ribbon.js';
import { bimViewCur, bimViewGo } from './view-tabs.js';
import { bimPbAct } from './path-bar.js';
import { bimStwUp } from './start-window-run.js';
import { BIM_ROLES, BIM_ROLE_WIDE, bimRoKind, bimRoRead, bimRoStart } from './roles.js';
import { bimCsClean } from './clean-screen.js';
import { bimWfOpen } from '../workflow/wf-panel.js';
import { bimCmdCatalog, bimCmdRun } from '../commands/command-catalogue.js';

/* roles-run.js -- V374 part D: the question "What do you do?", asked once, and the start it gives. The question stands in the empty
   row above the drawing (a list where the row is narrow), so it covers nothing and moves nothing. It goes for good at an answer, at
   Not now, or at the first thing drawn. Home shows the start and changes it. Kept in this browser, not in the project. */
var BIM_ROLE_KEY='a3d-role-v1';
var A3D_RO={timer:0,pick:false};

function bimRoGet(){var s=null;try{s=localStorage.getItem(BIM_ROLE_KEY);}catch(e){}return bimRoRead(s,BIM_ROLES);}
function bimRoPut(v){try{localStorage.setItem(BIM_ROLE_KEY,v);}catch(e){console.warn('[BIM] What you do could not be kept in this browser',e);}}
/* V377: what you do, as it is and as it is set from the clean screen's Menu: its tools come first in each step */
function bimRoNow(){var k=bimRoGet();return k&&k!=='no'?k:'no';}
function bimRoSet(id){
  var r=id==='no'?null:bimRoStart(BIM_ROLES,id,function(){return true;});
  bimRoPut(r?id:'no');A3D_RO.pick=false;bimRoOff();
  if(r)bimRibWorkspace(r.ws,r.tab);
  return bimRoNow();
}
function bimRoHas(){
  var by={};
  bimCmdCatalog().forEach(function(c){by[c.id]=1;});
  return function(id){
    if(bimRoKind(id)[0]!=='cmd')return true;
    return !!by[id]&&!(window.innerWidth<760&&BIM_ROLE_WIDE.indexOf(id)>=0);
  };
}
/* for Home: {role: the start or null, list: the roles to choose from or null} */
function bimRoHome(){
  var k=bimRoGet(),r=k&&k!=='no'?bimRoStart(BIM_ROLES,k,bimRoHas()):null;
  return {role:r,list:!r||A3D_RO.pick?BIM_ROLES:null};
}
function bimRoChange(on){A3D_RO.pick=!!on;}
/* a role chosen: its workspace, no sister app opened for it; then Home, where its start is */
function bimRoChoose(id){
  var r=bimRoStart(BIM_ROLES,id,function(){return true;}),t;
  if(!r)return false;
  bimRoPut(id);A3D_RO.pick=false;bimRoOff();
  bimRibWorkspace(r.ws,r.tab);
  t=document.querySelector('#acad-doctabs [data-dt="start"]');
  if(t)t.click();
  t=document.querySelector('#acad-start [data-hmsec="role"]');
  if(t&&t.scrollIntoView)t.scrollIntoView({block:'nearest'});
  return true;
}
/* a button of the start */
function bimRoRun(id){
  var k=bimRoKind(id);
  function go(){
    if(k[0]==='cmd')return bimCmdRun(id);
    if(k[0]==='path')return bimPbAct(k[1]);
    if(k[0]==='wf')return !!bimWfOpen(k[1]);
    if(k[0]==='tab'){bimShellSetTab(k[1]);return true;}
    A3D_FR.view=k[1];A3D_FR.item=null;A3D_FR.day=null;A3D_FR.min=false;
    return frPanelOpen();
  }
  if(id.indexOf('craft:')===0||bimViewCur()==='own')return go();
  bimViewGo('own');   /* the app's own tools work on its own view */
  setTimeout(go,250);
  return true;
}
/* ---- the question ---- */
function bimRoOff(){
  var e=document.getElementById('a3d-role');
  if(e&&e.parentNode)e.parentNode.removeChild(e);
  if(A3D_RO.timer){clearInterval(A3D_RO.timer);A3D_RO.timer=0;}
}
function bimRoAsk(){
  var bar=document.querySelector('#acad3d .a3d-tb'),e=document.createElement('div');
  if(!bar)return false;
  e.id='a3d-role';e.setAttribute('role','group');e.setAttribute('aria-label','What do you do?');
  e.innerHTML='<span class="a3d-role-q">What do you do?</span><span class="a3d-role-all">'+BIM_ROLES.map(function(r){
    return '<button type="button" data-role="'+r.id+'">'+bimEsc(r.name)+'</button>';}).join('')+'</span>'+
    '<select aria-label="What do you do?"><option value="">What do you do?</option>'+BIM_ROLES.map(function(r){return '<option value="'+r.id+'">'+bimEsc(r.name)+'</option>';}).join('')+'</select>'+
    '<button type="button" class="a3d-role-no" data-role="no">Not now</button>';
  e.addEventListener('click',function(ev){
    var b=ev.target.closest&&ev.target.closest('[data-role]'),k=b&&b.getAttribute('data-role');
    if(k==='no'){bimRoPut('no');bimRoOff();}
    else if(k)bimRoChoose(k);
  });
  e.querySelector('select').addEventListener('change',function(ev){if(ev.target.value)bimRoChoose(ev.target.value);});
  bar.insertBefore(e,bar.querySelector('.a3d-hud'));
  return true;
}
/* the buttons where they fit in one line, else the list */
function bimRoFit(e){
  var all=e.querySelector('.a3d-role-all'),w=e.parentNode.clientWidth;
  if(e.__w===w)return;   /* measured once for each width: the list stays open while it is being read */
  e.__w=w;
  e.classList.remove('a3d-role-short');
  if(bimCsClean()||all.scrollWidth>all.clientWidth+1)e.classList.add('a3d-role-short');
}
function bimRoTick(){
  var e=document.getElementById('a3d-role');
  if(document.hidden||A3D_SPILL.loading||!A3D_DOCS.active)return;   /* the project is still being read, or Home is all there is */
  if(bimRoGet()){bimRoOff();return;}
  if(!e&&bimStwUp())return;   /* __acad3dV387: one question at a time */
  if(A3D.objs.length||bimBldValid(A3D.bimModel)){bimRoPut('no');bimRoOff();return;}
  if(!e){if(!bimRoAsk())return;e=document.getElementById('a3d-role');}
  bimRoFit(e);
}
function bimRoBegin(){
  if(A3D_RO.timer||bimRoGet())return;
  A3D_RO.timer=setInterval(bimRoTick,500);
}
export { bimRoBegin, bimRoChange, bimRoChoose, bimRoHome, bimRoNow, bimRoRun, bimRoSet };
