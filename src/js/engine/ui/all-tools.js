import { A3DR_TABS, a3drIsUnimpl } from './discipline-tabs.js';

/* all-tools.js -- V408 (docs/work-orders/v408/SPEC.md): All tools on the clean screen has seven tabs, by what a person is doing, in place
   of sixteen: Build, Draw, Modify, Annotate, Site, View, Project. A tool is drawn once on a tab. While a sister app's view is open its own
   tab stands last, and goes with it. A tool that is not built yet is not drawn; Find says so. The full screen keeps the tabs it had, and
   the workspaces that choose among them. */
/* [id, name, the tabs of discipline-tabs.js it is made of] */
var BIM_AT_MAP=[['build','Build',['arch','struct']],['draw','Draw',['a3ddraft']],['modify','Modify',['a3dmodify']],['annotate','Annotate',['a3dannotate']],
  ['site','Site',['a3dmassing']],['view','View',['a3dview']],['project','Project',['a3dinsert','a3dmanage']]];

/* panels of one title become one, where the first stood; a tool met before is not drawn again; a panel left with nothing goes. New lists */
function bimAtPanels(panels){
  var out=[],at={},seen={};
  panels.forEach(function(p){
    var big=(p.big||[]).filter(function(b){if(seen[b.act])return false;seen[b.act]=1;return true;}),
      small=(p.small||[]).filter(function(a){if(seen[a])return false;seen[a]=1;return true;}),q=at.hasOwnProperty(p.t)?at[p.t]:null;
    if(!big.length&&!small.length)return;
    if(!q){q=at[p.t]={t:p.t,big:[],small:[]};out.push(q);}
    q.big=q.big.concat(big);q.small=q.small.concat(small);
  });
  return out;
}
/* tabs: [{id, name, panels, craft}]; view: the sister app's view that is open. [{id, name, panels, now}] */
function bimAtTabs(tabs,map,view){
  var used={},out=[];
  map.forEach(function(m){
    var P=[];
    m[2].forEach(function(id){tabs.forEach(function(t){if(t.id===id){used[id]=1;P=P.concat(t.panels);}});});
    P=bimAtPanels(P);
    if(P.length)out.push({id:m[0],name:m[1],panels:P});
  });
  tabs.forEach(function(t){if(!used[t.id]&&t.craft&&t.craft===view)out.push({id:t.id,name:t.name,panels:t.panels,now:true});});
  return out;
}
/* the tab a tab of before is in now */
function bimAtOf(id){
  for(var i=0;i<BIM_AT_MAP.length;i++)if(BIM_AT_MAP[i][0]===id||BIM_AT_MAP[i][2].indexOf(id)>=0)return BIM_AT_MAP[i][0];
  return id;
}
/* the app's own tools in the seven, those that work, a big tool's other kinds beside it; a tab an add-on registered keeps its own place.
   craft: the sister app's tab that is open, with its panels as the ribbon has them */
function bimAtTools(craft){
  var map=BIM_AT_MAP.slice(),own;
  function works(a){return !a3drIsUnimpl(a);}
  own=A3DR_TABS.map(function(t){
    if(bimAtOf(t.id)===t.id)map.push([t.id,t.name,[t.id]]);
    return {id:t.id,name:t.name,panels:t.panels.map(function(p){
      var big=p.big||[],more=[];
      big.forEach(function(b){(b.menu||[]).forEach(function(m){more.push(m[0]);});});
      return {t:p.t,big:big.filter(function(b){return works(b.act);}),small:(p.small||[]).concat(more).filter(works)};
    })};
  });
  if(craft)own.push({id:craft.id,name:craft.name,craft:craft.id,panels:craft.panels});
  return bimAtTabs(own,map,craft?craft.id:'');
}
export { bimAtOf, bimAtTools };
