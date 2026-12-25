import { bimCraftAppUrl } from '../bim/bimcraft-app.js';
import { bimBprGo } from '../bim/bim-press.js';
import { HUB_CRAFTS } from './manifests.js';
import { hubCraftApi, hubCraftPress, hubEmit } from './hub.js';
import { HUB_CRAFT_TOOLS } from './craft-tools.js';
import { HUB_BIM_TOOLS } from './bim-tools.js';

/* __acad3dV346: one search over every tool. Each sister app's toolbar (HUB_CRAFT_TOOLS, written from its own page by
   tools/craft_tools.py) joins the app's own commands in the command catalogue, so Ctrl+K finds a Detail base plate or a
   CAD fillet as it finds WALL. A tool runs as its ribbon button does: its app's tab is opened if it is not, and the tool
   is pressed in its page once that is ready. When it cannot run now, the search says why. docs/research/
   research-one-search.md. */
var HUB_CRAFT_BAR={civil:'cv',cad:'cc',parts:'pc',takeoff:'tc',markup:'mc',model:'mc',detail:'dc'};
var A3D_CRAFTSEARCH={items:null,bim:null};
function hubCraftOf(tab){
  var i;for(i=0;i<HUB_CRAFTS.length;i++)if(HUB_CRAFTS[i].id===tab)return HUB_CRAFTS[i];
  return null;
}
/* the control a tool is in its app's page: the toolbar's button or menu item with that data attribute */
function hubCraftToolSel(tab,tid){
  var p=HUB_CRAFT_BAR[tab],s=String(tid||''),i=s.indexOf(':'),kind=s.slice(0,i),v=s.slice(i+1).replace(/"/g,'');
  if(!p||i<1||!/^(cmd|act|tool|export)$/.test(kind)||!v)return null;
  return '.'+p+'-tools [data-'+kind+'="'+v+'"]';
}
/* the catalogue's entries, one per tool, made once (the index does not change while the page runs) */
function hubCraftToolItems(){
  if(A3D_CRAFTSEARCH.items)return A3D_CRAFTSEARCH.items;
  var out=[],seen={};
  (typeof HUB_CRAFT_TOOLS!=='undefined'?HUB_CRAFT_TOOLS:[]).forEach(function(r){
    var c=hubCraftOf(r[0]),id='craft:'+r[0]+':'+r[2],w=c&&c.name+' \u203a '+r[1];
    if(!c)return;
    if(seen[id]){if(seen[id].where.indexOf(w)<0)seen[id].where.push(w);return;}   /* one tool in two groups: both places */
    out.push(seen[id]={id:id,name:r[3],aliases:[],desc:r[4]||r[3],cad:null,act:null,where:[c.name+' › '+r[1]],keys:null,
      terms:c.name+' '+c.block,craft:{tab:r[0],tid:r[2],block:c.block,name:c.name}});
  });
  A3D_CRAFTSEARCH.items=out;
  return out;
}
/* __acad3dV374: BimCraft's ribbon tools (HUB_BIM_TOOLS, read from its running page by tools/bim_tools.mjs), as the others */
function hubBimToolItems(){
  if(A3D_CRAFTSEARCH.bim)return A3D_CRAFTSEARCH.bim;
  A3D_CRAFTSEARCH.bim=HUB_BIM_TOOLS.rows.map(function(r){
    return {id:'craft:bim:'+r[3],name:r[4],aliases:[],desc:r[4]+(r[2]&&r[2]!==r[4]?', under '+r[2]:'')+' in BIM',cad:null,act:null,where:['BIM \u203a '+r[1]+' \u203a '+r[2]],keys:null,
      terms:'BIM BimCraft building',craft:{tab:'bim',tid:r[3],ws:r[0],block:'bimcraft',name:'BIM'}};
  });
  return A3D_CRAFTSEARCH.bim;
}
function hubBimToolOff(){
  return bimCraftAppUrl(window.location&&window.location.protocol,'x')?'':'BIM opens only when the app is served over the web (http or https), not from a file';
}
/* pressed as its ribbon button is: the press waits for the building, and starts an empty one when there is none (bim/bim-press.js) */
function hubBimToolRun(it){
  if(hubBimToolOff())return false;
  return bimBprGo({label:it.name,sel:'[data-ws-block="ribbon"][data-ws-command="'+it.craft.tid+'"]',tab:it.craft.ws,
    done:function(ok){hubEmit('hub.ran',{cap:'tool:'+it.craft.tid,domain:'building',block:'bimcraft',ok:ok});}});
}
/* why a tool cannot run now, or '' (it runs: its tab opens first when it is not open) */
function hubCraftToolOff(tab,tid){
  var c=hubCraftOf(tab),a=c&&hubCraftApi(c.block),st,doc=null,b,sel=hubCraftToolSel(tab,tid);
  if(!a||!sel)return 'not a tool of a sister app';
  if(!a.url(window.location&&window.location.protocol,'x'))return a.name+' opens only when the app is served over the web (http or https), not from a file';
  st=a.st;
  if(st.st==='failed')return a.name+' did not start: reload the page to try again';
  if(!st.ready)return '';
  try{doc=st.frame&&st.frame.contentDocument;}catch(e){doc=null;}
  if(!doc)return '';
  b=doc.querySelector(sel);
  if(!b)return 'not in '+a.name+'\'s toolbar now';
  if(b.disabled||b.getAttribute('aria-disabled')==='true'){
    var why=b.getAttribute('title')||'';
    return 'greyed out in '+a.name+' now'+(why?' ('+why.replace(/\s+/g,' ').slice(0,120)+')':'');
  }
  if(b.closest&&b.closest('[hidden]')&&!(b.getAttribute('role')||'').match(/^menuitem/))return 'hidden in '+a.name+' now';
  return '';
}
/* run it as its ribbon button: the tab opened if need be, then the tool pressed when the page is ready */
function hubCraftToolRun(tab,tid){
  var c=hubCraftOf(tab),sel=hubCraftToolSel(tab,tid);
  if(!c||!sel||hubCraftToolOff(tab,tid))return false;
  hubEmit('hub.ran',{cap:'tool:'+tid,domain:c.domain,block:c.block,ok:true});
  return hubCraftPress(c.block,sel);
}
export {
  hubBimToolItems, hubBimToolOff, hubBimToolRun, hubCraftOf, hubCraftToolItems, hubCraftToolOff,
  hubCraftToolRun, hubCraftToolSel
};
