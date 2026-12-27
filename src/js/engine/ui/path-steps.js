/* path-steps.js -- V368 (docs/work-orders/v368/SPEC.md): the path from the site to the report, worked out from the project's
   facts. Pure: the steps and which is next, the numbers that fit a width, whether a building's masses have changed. */

/* WO-01: the five steps {id, name, state, say, act, next} */
function bimPaSteps(f){
  var design=f.masses>0||f.building,S=[],i;
  function put(id,name,v){S.push({id:id,name:name,state:v[0],say:v[1],act:v[2],next:false});}
  function after(v){return design?v:['todo','Draw a mass first',''];}
  put('site','Site',!f.place?['todo','Set the location','location']:!f.lot?['todo','Draw the lot','drawlot']:
    ['done',f.limits===false?'No zoning limits yet':'The location and the property line are set','']);
  put('mass','Mass',design?['done','Drawn','mass']:['todo','Draw a mass','mass']);
  put('building','Building',after(!f.building?['todo','Make building','makebuilding']:
    f.changed?['old','A mass has changed: update the building','makebuilding']:['done','Made','building']));
  put('analyze','Analyze',after(f.study==='ok'?['done','Up to date','analyzedesign']:
    f.study==='old'?['old','The design has changed: analyze it again','analyzedesign']:['todo','Analyze design','analyzedesign']));
  put('present','Present',after(!(f.sheets>0)?['todo','Present design','presentdesign']:
    f.missing>0?['part',f.missing===1?'1 sheet still misses something':f.missing+' sheets still miss something','presentdesign']:
    ['done',f.sheets===1?'1 sheet':f.sheets+' sheets','presentdesign']));
  for(i=0;i<S.length;i++)if(S[i].state!=='done'){S[i].next=true;break;}
  return S;
}
/* WO-02: the design's numbers {k, label, v, max, over} that fit W px; one over its limit is the last to go */
var BIM_PA_NUMS=[['gfa','GFA','gfaMax'],['far','FAR','farMax'],['units','Homes','unitsMax'],['height','Height','heightMax'],['cover','Coverage','coverMax'],['storeys','Storeys',''],['spaces','Spaces','']];
function bimPaChips(d,W,width){
  var C=[],keep={},left=W,full=false;
  d=d||{};
  BIM_PA_NUMS.forEach(function(n){
    var v=d[n[0]],m=n[2]&&d[n[2]]>0?d[n[2]]:null;
    if(typeof v==='number'&&isFinite(v)&&v>0)C.push({k:n[0],label:n[1],v:v,max:m,over:m!==null&&v>m*(1+1e-4)});
  });
  C.filter(function(c){return c.over;}).concat(C.filter(function(c){return !c.over;})).forEach(function(c){
    var w=width(c);
    if(full||w>left){full=true;return;}
    left-=w;keep[c.k]=true;
  });
  return C.filter(function(c){return keep[c.k];});
}
/* WO-03: one string for the same masses [{id, usage, ftf, v}], another when one moves, grows or changes use */
function bimPaSig(masses){
  if(!masses.length)return '';
  return JSON.stringify(masses.map(function(m){
    return [String(m.id),String(m.usage||''),Math.round((m.ftf||0)*1000),
      m.v.map(function(p){return p.map(function(x){return Math.round(x*1000)+0;});})];   /* + 0: no minus zero */
  }).sort(function(a,b){return a[0]<b[0]?-1:a[0]>b[0]?1:0;}));
}
/* WO-04: may the building be made again: 'none' (nothing known), 'same', 'replace' (nobody has worked on it) or 'ask' */
function bimPaRemake(o){
  var m=o&&o.made;
  if(!m||!m.sig||!m.text||!o.sig)return 'none';
  if(m.sig===o.sig)return 'same';
  return m.fresh&&m.text===o.text?'replace':'ask';
}
export { bimPaChips, bimPaRemake, bimPaSig, bimPaSteps };
