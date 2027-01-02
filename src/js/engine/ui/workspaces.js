import { bimUiApply, bimUiGet, bimUiSet } from './revit-dock.js';

/* __acad3dV347b: workspaces by stage. The owner, on all eight getcadcraft apps: "a unified system architecture where
   everything talks, understand, no colliding, run smoothly transition". With the seven sister apps' tabs the ribbon has
   sixteen; a workspace is the set a stage of the work needs (Site, Design and build, Model and make, Report and price,
   Issue), and which panels show, as Revit's and AutoCAD's workspaces are. The ribbon shows the chosen workspace's tabs, in
   the ribbon's order; the person can add or take away a tab of a workspace, and the panels shown are kept with it. "All
   tools" is every tab, as before. Kept in this browser (not the project): a workspace is how a person works.
   docs/research/research-workspaces.md. */

var BIM_WS_KEY='a3d-workspace-v1';
/* id, name, the tab it opens on, the left panel it opens (V426: the sheets, for Issue), the tabs (ribbon ids, in no order: the ribbon's is kept), the panels shown (revit-dock.js BIM_UI_ITEMS) */
var BIM_WORKSPACES=[
  {id:'all',name:'All tools',tabs:null,ui:null},
  {id:'site',name:'Site',start:'a3dmassing',tabs:['a3dmassing','civil','a3dinsert','a3dview','a3dmanage'],ui:{props:true,browser:true}},
  {id:'build',name:'Design and build',start:'arch',tabs:['arch','struct','a3dmodify','a3ddraft','a3dannotate','a3dinsert','a3dview','detail'],ui:{props:true,browser:true}},
  {id:'model',name:'Model and make',start:'model',tabs:['model','parts','a3dmodify','a3dinsert','a3dview'],ui:{props:true,browser:false}},
  {id:'price',name:'Report and price',start:'takeoff',tabs:['takeoff','a3dannotate','a3dview','a3dmanage'],ui:{props:false,browser:true}},
  {id:'issue',name:'Issue',start:'a3dannotate',panel:'presentation',tabs:['cad','a3dannotate','a3dinsert','a3dview'],ui:{props:false,browser:true}},
  /* __acad3dV349c: every app's export in one tab (out: only what writes something out) */
  {id:'final',name:'Finalize and export',start:'a3dmanage',tabs:['a3dmanage','civil','cad','parts','takeoff','model','detail'],out:true,ui:{props:false,browser:true}}
];
var A3D_WS={menu:null};

/* ---- pure (tests/unit/workspaces.test.mjs) ---- */
function bimWsOf(id){var i;for(i=0;i<BIM_WORKSPACES.length;i++)if(BIM_WORKSPACES[i].id===id)return BIM_WORKSPACES[i];return null;}
/* what is kept: {cur, own:{<id>:{tabs:[...], ui:{...}}}}; anything else is dropped */
function bimWsParse(s){
  var o=null,out={cur:'all',own:{}},k;
  try{o=typeof s==='string'?JSON.parse(s):s;}catch(e){o=null;}
  if(!o||typeof o!=='object')return out;
  if(typeof o.cur==='string'&&bimWsOf(o.cur))out.cur=o.cur;
  if(o.own&&typeof o.own==='object')for(k in o.own){
    if(!o.own.hasOwnProperty(k)||!bimWsOf(k)||k==='all'||!o.own[k]||typeof o.own[k]!=='object')continue;
    var w=o.own[k],e={};
    if(Array.isArray(w.tabs))e.tabs=w.tabs.filter(function(t){return typeof t==='string'&&t;});
    if(w.ui&&typeof w.ui==='object'){e.ui={};Object.keys(w.ui).forEach(function(u){if(typeof w.ui[u]==='boolean')e.ui[u]=w.ui[u];});}
    out.own[k]=e;
  }
  return out;
}
/* the tabs a workspace shows: the person's own set, else its own; null is every tab */
function bimWsTabs(st,id){
  var w=bimWsOf(id);if(!w||!w.tabs)return null;
  var o=st&&st.own&&st.own[id];
  return (o&&o.tabs?o.tabs:w.tabs).slice();
}
/* the ribbon's model with only those tabs, in the ribbon's order; a sister app's tab on screen is never taken away (it
   stays reachable while it is open), and an empty set falls back to every tab */
function bimWsFilter(model,tabs,cur){
  if(!tabs)return model;
  var out=(model||[]).filter(function(t){return tabs.indexOf(t.id)>=0||(t.id===cur&&!!t.craft);});
  return out.length?out:model;
}
/* a tab added to or taken from a workspace's set; the set is the person's own from then on */
function bimWsToggle(st,id,tab,on){
  if(!bimWsOf(id)||id==='all')return st;
  var t=bimWsTabs(st,id),i=t.indexOf(tab);
  on=on===undefined?i<0:!!on;
  if(on&&i<0)t.push(tab);
  if(!on&&i>=0)t.splice(i,1);
  st.own[id]=st.own[id]||{};st.own[id].tabs=t;
  return st;
}
/* where choosing a workspace opens: its own first tab while the set has it, else the set's first in the ribbon's order */
function bimWsStart(model,tabs,start){
  var i;if(!tabs)return null;
  for(i=0;i<(model||[]).length;i++)if(model[i].id===start&&tabs.indexOf(start)>=0)return start;
  for(i=0;i<(model||[]).length;i++)if(tabs.indexOf(model[i].id)>=0)return model[i].id;
  return null;
}

/* ---- live ---- */
function bimWsGet(){var s=null;try{s=localStorage.getItem(BIM_WS_KEY);}catch(e){}return bimWsParse(s);}
function bimWsPut(st){
  try{localStorage.setItem(BIM_WS_KEY,JSON.stringify(st));}
  catch(e){console.warn('[BIM] The workspace could not be kept',e);}
}
function bimWsCur(){return bimWsGet().cur;}
/* the panels shown, as the workspace has them: the person's own changes, else its own */
function bimWsUiApply(st,id){
  var w=bimWsOf(id),o=st.own[id],ui=(o&&o.ui)||(w&&w.ui),k;
  if(!ui)return;
  for(k in ui)if(ui.hasOwnProperty(k))bimUiSet(k,ui[k]);
  bimUiApply();
}
/* choose a workspace: the panels of the one left kept with it, the new one's applied; returns the tab to open, or null */
function bimWsChoose(id,model){
  var st=bimWsGet();
  if(!bimWsOf(id))return null;
  if(st.cur!=='all'){st.own[st.cur]=st.own[st.cur]||{};st.own[st.cur].ui=bimUiGet();}
  st.cur=id;bimWsPut(st);
  bimWsUiApply(st,id);
  return bimWsStart(model,bimWsTabs(st,id),bimWsOf(id).start);
}
function bimWsTabSet(tab,on){var st=bimWsGet();bimWsPut(bimWsToggle(st,st.cur,tab,on));return st;}
function bimWsReset(id){var st=bimWsGet();delete st.own[id];bimWsPut(st);bimWsUiApply(st,id);return st;}
/* the ribbon's model as the workspace on screen has it */
function bimWsModel(model,cur){var st=bimWsGet();return bimWsFilter(model,bimWsTabs(st,st.cur),cur);}
/* the tab to show when the one asked for is not in the workspace (the page just opened): its start when that is one of
   the app's own tabs, else its first of them, so no sister app is loaded unasked */
function bimWsHere(model,cur){
  var st=bimWsGet(),w=bimWsOf(st.cur),i;
  model=model||[];
  for(i=0;i<model.length;i++)if(model[i].id===cur)return cur;
  for(i=0;i<model.length;i++)if(w&&model[i].id===w.start&&!model[i].craft)return w.start;
  for(i=0;i<model.length;i++)if(!model[i].craft)return model[i].id;
  return model[0]?model[0].id:cur;
}
function bimWsButton(){
  var w=bimWsOf(bimWsCur())||BIM_WORKSPACES[0];
  return '<button type="button" class="a3d-rib-tool" data-ribws="1" aria-haspopup="menu" title="Workspace: the tabs and panels a stage of the work needs"><span>'+
    w.name.replace(/[&<>"]/g,'')+' ▾</span></button>';
}
/* the menu: the workspaces, then the tabs of the one on screen (each to add or take away), then Reset */
function bimWsMenu(anchor,model,after){
  var m=A3D_WS.menu,st=bimWsGet(),h='',w=bimWsOf(st.cur),tabs=bimWsTabs(st,st.cur);
  if(m&&m.parentNode){m.parentNode.removeChild(m);A3D_WS.menu=null;if(m.__from===anchor)return null;}
  m=document.createElement('div');m.className='a3d-uimenu a3d-wsmenu';m.setAttribute('role','menu');m.__from=anchor;
  BIM_WORKSPACES.forEach(function(x){h+='<button type="button" role="menuitemradio" aria-checked="'+(x.id===st.cur)+'" data-ws="'+x.id+'"><i>'+(x.id===st.cur?'✓':'')+'</i>'+x.name+'</button>';});
  if(tabs){
    h+='<div class="a3d-uimenu-sep">Tabs in '+w.name+'</div>';
    (model||[]).forEach(function(t){var on=tabs.indexOf(t.id)>=0;h+='<button type="button" role="menuitemcheckbox" aria-checked="'+on+'" data-wstab="'+t.id+'"><i>'+(on?'✓':'')+'</i>'+String(t.name).replace(/[&<>"]/g,'')+'</button>';});
    if(st.own[st.cur])h+='<div class="a3d-uimenu-sep"></div><button type="button" role="menuitem" data-wsreset="1"><i></i>Reset '+w.name+'</button>';
  }
  m.innerHTML=h;document.body.appendChild(m);A3D_WS.menu=m;
  var r=anchor.getBoundingClientRect();m.style.top=Math.round(r.bottom+2)+'px';m.style.left=Math.round(Math.max(8,Math.min(r.left,window.innerWidth-m.offsetWidth-8)))+'px';
  m.addEventListener('click',function(ev){
    var b=ev.target&&ev.target.closest&&ev.target.closest('button'),open=null;if(!b)return;
    if(b.hasAttribute('data-ws'))open={tab:bimWsChoose(b.getAttribute('data-ws'),model)};
    else if(b.hasAttribute('data-wstab'))bimWsTabSet(b.getAttribute('data-wstab'));
    else if(b.hasAttribute('data-wsreset'))bimWsReset(st.cur);
    if(m.parentNode)m.parentNode.removeChild(m);A3D_WS.menu=null;
    if(after)after(open);
  });
  setTimeout(function(){document.addEventListener('pointerdown',function off(ev){if(m.contains(ev.target)||ev.target===anchor||anchor.contains(ev.target))return;document.removeEventListener('pointerdown',off,true);if(m.parentNode)m.parentNode.removeChild(m);A3D_WS.menu=null;},true);},0);
  return m;
}
export {
  BIM_WORKSPACES, bimWsButton, bimWsChoose, bimWsCur, bimWsGet, bimWsHere, bimWsMenu, bimWsModel, bimWsOf,
  bimWsTabs
};
