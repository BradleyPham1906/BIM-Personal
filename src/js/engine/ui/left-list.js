/* left-list.js -- V406: the Project panel's one list, as rows: five heads and, under an open one, its things, each once. Never a third level.
   Pure (tests/unit/v406.test.mjs); ui/left-list-run.js draws it. docs/work-orders/v406/SPEC.md. */
/* each head: its id, its name, what its Add makes */
var BIM_LL_HEADS=[['storeys','Storeys','storey'],['views','Views','view'],['sheets','Sheets','sheet'],['schedules','Schedules',''],['families','Families','family']];
function bimLlTree(d,open){
  var out=[];
  BIM_LL_HEADS.forEach(function(k){
    var seen={},items=(d[k[0]]||[]).filter(function(x){if(seen['i:'+x.id])return false;seen['i:'+x.id]=1;return true;}),is=!!(open&&open[k[0]]);
    out.push({id:k[0],name:k[1],depth:0,count:items.length,add:k[2],open:is});
    if(is)items.forEach(function(x){out.push({id:x.id,name:x.name,depth:1,kind:k[0]});});
  });
  return out;
}
/* the rows whose name holds what was typed, each group after its head */
function bimLlSeek(rows,q){
  var s=String(q===null||q===undefined?'':q).trim().toLowerCase(),out=[],head=null;
  if(!s)return rows;
  rows.forEach(function(r){
    if(r.depth===0){head=r;return;}
    if(String(r.name).toLowerCase().indexOf(s)<0)return;
    if(head){out.push(head);head=null;}
    out.push(r);
  });
  return out;
}
export { bimLlSeek, bimLlTree };
