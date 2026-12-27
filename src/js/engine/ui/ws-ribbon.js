import { a3dToast } from '../core/app-util.js';
import { BIM_WORKSPACES, bimWsCur, bimWsGet, bimWsOf, bimWsTabs } from './workspaces.js';
import { bimViewById, bimViewCur, bimViewGo, bimViewOfTab } from './view-tabs.js';
import { HUB_CRAFT_TOOLS } from '../hub/craft-tools.js';
import { hubCraftToolOff, hubCraftToolRun } from '../hub/craft-search.js';

/* __acad3dV349c: workspaces as ribbon tabs. The owner, 2026-12-06, decision D4: as the reference studio has it, in a
   workspace the ribbon's tabs are the workspaces, and the one chosen holds every tool its stage needs, from the app and
   from each sister app, in named groups ("Quantities: Takeoff", "2D drawing: Draw"). A sister app's tool runs as Ctrl+K
   runs it (hub/craft-search.js): its view opens first when it is not on screen. Finalize and export holds every app's
   export. "All tools" keeps the sixteen tabs as before. docs/research/research-studio-ui.md, rows W2 to W4 and 4.5. */

/* the groups of a sister app's toolbar a stage leaves out: its own file and edit menus (the app's are on top) */
var BIM_WSR_SKIP=/^(file|edit)$/i;
/* a tool that writes something out, for Finalize and export */
var BIM_WSR_OUT=/export|output|plot|print|publish|pdf|step|stl|3mf|ifc|dxf|dwg|gltf|glb|obj|bcf|csv|xlsx|landxml|bill of materials|report/i;

/* ---- pure (tests/unit/ws-ribbon.test.mjs) ---- */
/* the panels a sister app gives a stage, from its toolbar's rows [tab, group, id, label, title]: one per group, in the
   toolbar's order, titled "<view>: <group>"; out keeps only what writes something out */
function bimWsrCraftPanels(rows,tab,view,out){
  var by={},order=[];
  (rows||[]).forEach(function(r){
    if(r[0]!==tab)return;
    var g=r[1],keep=out?(BIM_WSR_OUT.test(g)||BIM_WSR_OUT.test(r[3])):!BIM_WSR_SKIP.test(g);
    if(!keep)return;
    var key=out?'Export':g;
    if(!by[key]){by[key]={title:view+': '+key,big:[],small:[],seen:{}};order.push(key);}
    if(by[key].seen[r[2]])return;
    by[key].seen[r[2]]=1;
    by[key].small.push({id:tab+'|'+r[2],label:r[3],title:r[4]||r[3],attr:'data-ribcraft',off:false});
  });
  return order.map(function(k){var p=by[k];delete p.seen;return p;});
}
/* the app's own panels a stage takes from one of its tabs; out keeps only the Export panel */
function bimWsrOwnPanels(tab,out){
  return (tab.panels||[]).filter(function(p){return !out||/export/i.test(p.title);}).map(function(p){
    var f=function(t){var o={};for(var k in t)if(t.hasOwnProperty(k))o[k]=t[k];o.attr='data-ribact';return o;};
    return {title:p.title,big:(p.big||[]).map(f),small:(p.small||[]).map(f)};
  });
}
/* the ribbon in a workspace: one tab per workspace; the chosen one's panels from its tabs, in the ribbon's order; mine: the
   chosen one's tabs as the person has them (workspaces.js, bimWsTabs), its own while there are none, so it is never empty */
function bimWsrModel(list,full,rows,cur,viewName,mine){
  var w=null;
  list.forEach(function(x){if(x.id===cur)w=x;});
  return list.filter(function(x){return !!x.tabs;}).map(function(x){
    var m={id:'ws:'+x.id,name:x.name,panels:[]};
    if(x!==w)return m;
    (full||[]).forEach(function(t){
      if((mine&&mine.length?mine:x.tabs).indexOf(t.id)<0)return;
      m.panels=m.panels.concat(t.craft?bimWsrCraftPanels(rows,t.id,viewName(t.id)||t.name,!!x.out):bimWsrOwnPanels(t,!!x.out));
    });
    return m;
  });
}

/* ---- live ---- */
function bimWsrOn(){var c=bimWsCur(),w=bimWsOf(c);return !!(w&&w.tabs);}
/* the ribbon's tabs and panels in a workspace, each sister app's tool marked when it cannot run now */
function bimWsrBuild(full){
  var m=bimWsrModel(BIM_WORKSPACES,full,typeof HUB_CRAFT_TOOLS!=='undefined'?HUB_CRAFT_TOOLS:[],bimWsCur(),function(tab){
    var v=bimViewById(bimViewOfTab(tab,false));return v&&v.tab===tab?v.name:'';},bimWsTabs(bimWsGet(),bimWsCur()));
  m.forEach(function(t){t.panels.forEach(function(p){p.small.forEach(function(x){
    if(x.attr!=='data-ribcraft')return;
    var i=x.id.indexOf('|'),why=hubCraftToolOff(x.id.slice(0,i),x.id.slice(i+1));
    if(why){x.off=true;x.title=x.label+': '+why;}
  });});});
  return m;
}
/* a sister app's tool pressed in a workspace's tab */
function bimWsrCraft(v){
  var i=v.indexOf('|'),tab=v.slice(0,i),tid=v.slice(i+1),why=hubCraftToolOff(tab,tid);
  if(why){a3dToast(why);return false;}
  return hubCraftToolRun(tab,tid);
}
/* one of the app's own tools pressed while a sister app's view is on screen: the model comes back first */
function bimWsrOwn(act,run){
  if(bimViewCur()==='own'){run(act);return;}
  bimViewGo('own');
  setTimeout(function(){run(act);},250);
}
export { bimWsrBuild, bimWsrCraft, bimWsrOn, bimWsrOwn };
