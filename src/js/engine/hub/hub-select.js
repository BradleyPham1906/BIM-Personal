

  /* ================= __acad3dV364: One selection, the pure part =================
     docs/research/research-mass-to-building.md and docs/work-orders/v364/SPEC.md. The building's elements between the model's object ids and IFC GlobalIds. Each function is a work order,
     added below as it is built; none uses another file's names. */
/* the building's elements among the selected objects, by GlobalId */
function bimSelGuids(objs,ids){
  var out=[],seen={},by={},i,o,g;
  if(!Array.isArray(objs)||!Array.isArray(ids))return out;
  for(i=0;i<objs.length;i++)if(objs[i])by['$'+objs[i].id]=objs[i];
  for(i=0;i<ids.length;i++){o=by['$'+ids[i]];g=o&&o.bim&&o.bim.building===true?o.bim.guid:'';if(typeof g==='string'&&g&&!seen['$'+g]){seen['$'+g]=1;out.push(g);}}
  return out;
}
/* every object an element is drawn as, by GlobalId */
function bimSelIds(objs,guids){
  var out=[],want={},i,o;
  if(!Array.isArray(objs)||!Array.isArray(guids))return out;
  for(i=0;i<guids.length;i++)if(typeof guids[i]==='string'&&guids[i])want['$'+guids[i]]=1;
  for(i=0;i<objs.length;i++){o=objs[i];if(o&&o.bim&&o.bim.building===true&&want['$'+o.bim.guid])out.push(o.id);}
  return out;
}
/* the same set, whatever the order: two selections that agree do not answer each other */
function bimSelSame(a,b){
  var A={},B={},k,i;
  a=Array.isArray(a)?a:[];b=Array.isArray(b)?b:[];
  for(i=0;i<a.length;i++)A['$'+a[i]]=1;
  for(i=0;i<b.length;i++)B['$'+b[i]]=1;
  for(k in A)if(!B[k])return false;
  for(k in B)if(!A[k])return false;
  return true;
}
export { bimSelGuids, bimSelIds, bimSelSame };
