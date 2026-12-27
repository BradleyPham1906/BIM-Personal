import { A3D_BCA } from '../bim/bimcraft-app.js';
import { A3D_CCA } from '../civil/civilcraft-app.js';
import { A3D_KCA } from '../cad/cadcraft-app.js';
import { A3D_PCA } from '../parts/partcraft-app.js';
import { A3D_TCA } from '../takeoff/takeoffcraft-app.js';
import { A3D_MCA } from '../markup/markupcraft-app.js';
import { A3D_MDC } from '../model/modelcraft-app.js';
import { A3D_DTC } from '../detail/detailcraft-app.js';
import { bimSplatStart } from '../render/splat-layer.js';
import { bimSbrStart } from '../map/site-bar.js';
import { bimShellSetTab } from './tool-palette.js';
import { A3D_BROWSER_OPEN, bimBrowserGroup, bimBrowserLeaf } from './project-browser.js';
import { A3D_RIB, bimRibRender, bimRibTab, bimRibWorkspace } from './ribbon.js';
import { BIM_WORKSPACES, bimWsCur, bimWsModel, bimWsOf } from './workspaces.js';
import { bimPageTabsDraw, bimSplitRow, bimSplitToggle } from './view-split.js';
import { bimPbStart } from './path-bar.js';
import { bimSbarDraw, bimSbarStart } from './studio-bar.js';

/* __acad3dV349b: views, not apps. The owner, 2026-12-06, decision D2: tabs and the project browser name the view, by what
   it shows (Site, 2D drawing, Building, 3D model, Sheets and markup, Quantities), as the reference studio does, not the
   app that draws it. A row under the ribbon holds the workspace's name and its views; the one on screen is marked,
   and "Starting up..." shows while its app loads. The project browser lists every workspace with its views.
   docs/research/research-studio-ui.md, rows W1, W8 and D2. */

/* id, name, the ribbon tab that opens it (a sister app's), or the rail it opens on (BimCraft's); 'own' is the app's model */
var BIM_VIEWS=[
  {id:'own',name:'Project model'},
  {id:'building',name:'Building',rail:'bimcraft'},
  {id:'site',name:'Site',tab:'civil'},
  {id:'drawing',name:'2D drawing',tab:'cad'},
  {id:'model3d',name:'3D model',tab:'model'},
  {id:'parts',name:'Parts',tab:'parts'},
  {id:'steel',name:'Steel',tab:'detail'},
  {id:'quantities',name:'Quantities',tab:'takeoff'},
  {id:'sheets',name:'Sheets and markup',tab:'markup'}
];
var A3D_VIEWS={last:''};
/* the browser's Workspaces group and each workspace in it start open */
A3D_BROWSER_OPEN.workspaces=true;
BIM_WORKSPACES.forEach(function(w){if(w.tabs)A3D_BROWSER_OPEN['ws_'+w.id]=true;});

/* ---- pure (tests/unit/view-tabs.test.mjs) ---- */
function bimViewById(id){for(var i=0;i<BIM_VIEWS.length;i++)if(BIM_VIEWS[i].id===id)return BIM_VIEWS[i];return null;}
/* the view on screen: BimCraft's when it is open, a sister app's when its tab is, else the app's own model */
function bimViewOfTab(tab,bimOpen){
  if(bimOpen)return 'building';
  for(var i=0;i<BIM_VIEWS.length;i++)if(BIM_VIEWS[i].tab&&BIM_VIEWS[i].tab===tab)return BIM_VIEWS[i].id;
  return 'own';
}
/* a workspace's views, in BIM_VIEWS's order: the model always; the building in Design and build; each sister app's
   tab it has; every view in All tools (ws null or without tabs) */
function bimViewsFor(ws){
  if(!ws||!ws.tabs)return BIM_VIEWS.map(function(v){return v.id;});
  return BIM_VIEWS.filter(function(v){
    return v.id==='own'||(v.id==='building'&&ws.id==='build')||(v.tab&&ws.tabs.indexOf(v.tab)>=0);
  }).map(function(v){return v.id;});
}
function bimViewsEsc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
/* the row: the workspace's name, its views (the one on screen too, if the workspace lacks it), a note while loading */
function bimViewsRowHtml(ids,cur,wsName,note,extra){
  var list=ids.slice();
  if(cur&&list.indexOf(cur)<0)list.push(cur);
  return '<div class="a3d-vtabs" role="tablist" aria-label="Views"><span class="a3d-vt-ws">'+bimViewsEsc(wsName)+'</span>'+
    list.map(function(id){var v=bimViewById(id);if(!v)return '';
      return '<button type="button" role="tab" class="a3d-vt'+(id===cur?' on':'')+'" aria-selected="'+(id===cur)+'" data-ribview="'+id+'">'+bimViewsEsc(v.name)+'</button>';
    }).join('')+(extra||'')+(note?'<span class="a3d-vt-note" role="status">'+bimViewsEsc(note)+'</span>':'')+'</div>';
}

/* ---- live ---- */
var BIM_VIEW_ST={site:function(){return A3D_CCA;},drawing:function(){return A3D_KCA;},model3d:function(){return A3D_MDC;},parts:function(){return A3D_PCA;},
  steel:function(){return A3D_DTC;},quantities:function(){return A3D_TCA;},sheets:function(){return A3D_MCA;},building:function(){return A3D_BCA;}};
function bimViewCur(){return bimViewOfTab(A3D_RIB.tab,!!(A3D_BCA&&A3D_BCA.open));}
/* "Starting up..." while the view's app is loading */
function bimViewNote(id){var f=BIM_VIEW_ST[id],D=f&&f();return D&&D.el&&!D.ready?'Starting up...':'';}
function bimViewsRow(){
  var w=bimWsOf(bimWsCur())||BIM_WORKSPACES[0],cur=bimViewCur();
  A3D_VIEWS.last=cur;
  setTimeout(function(){bimPageTabsDraw();bimSbarStart();bimSbarDraw();bimPbStart();bimSbrStart();bimSplatStart();},0);   /* __acad3dV349e: the page tabs follow the view; __acad3dV349f: the status bar and the prompt line too */
  return bimViewsRowHtml(bimViewsFor(w),cur,w.name,bimViewNote(cur),bimSplitRow(cur)+'<span class="a3d-vt-prompt" aria-live="polite"></span>');
}
/* open a view: BimCraft by its rail, a sister app by its tab, the model by leaving both for the workspace's own tab */
function bimViewGo(id){
  var v=bimViewById(id),i,t=null,m;
  if(id==='split'){bimSplitToggle();bimRibRender();return true;}   /* __acad3dV349e */
  if(!v)return false;
  if(v.rail){bimShellSetTab(v.rail);return true;}
  if(A3D_BCA&&A3D_BCA.open)bimShellSetTab(A3D_BCA.prev&&A3D_BCA.prev!=='bimcraft'?A3D_BCA.prev:'browser');
  if(v.tab){bimRibTab(v.tab);return true;}
  m=bimWsModel(A3D_RIB.full||[],null);
  for(i=0;i<m.length;i++)if(!m[i].craft){t=m[i].id;break;}
  bimRibTab(t||'arch');
  return true;
}
/* the project browser's Workspaces group: each workspace, its views under it */
function bimViewsBrowserHtml(){
  var h=bimBrowserGroup('workspaces','Workspaces',null,0),cur=bimViewCur(),wc=bimWsCur();
  if(!A3D_BROWSER_OPEN.workspaces)return h;
  /* __acad3dV402: the app's own model once, over the workspaces: it is the same one in each */
  h+=bimBrowserLeaf(bimViewById('own').name,{data:'data-a3dbvw="own"',sel:cur==='own',ico:'▢',title:'Open the project\'s own model'},1);
  BIM_WORKSPACES.forEach(function(w){
    if(!w.tabs)return;
    var key='ws_'+w.id;
    h+=bimBrowserGroup(key,w.name,null,1);
    if(!A3D_BROWSER_OPEN[key])return;
    bimViewsFor(w).forEach(function(id){
      var v=bimViewById(id);
      if(id==='own')return;
      h+=bimBrowserLeaf(v.name,{data:'data-a3dbvw="'+id+'" data-a3dbws="'+w.id+'"',sel:(w.id===wc&&id===cur),ico:'▢',title:'Open '+v.name+' in '+w.name},2);
    });
  });
  return h;
}
/* a view chosen in the browser: its workspace first, then the view */
function bimViewsBrowserPick(id,ws){
  if(ws&&ws!==bimWsCur())bimRibWorkspace(ws);
  return bimViewGo(id);
}
export {
  bimViewById, bimViewCur, bimViewGo, bimViewNote, bimViewOfTab, bimViewsBrowserHtml, bimViewsBrowserPick,
  bimViewsRow
};
