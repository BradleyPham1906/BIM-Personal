/* options.js -- V369 (docs/work-orders/v369/SPEC.md): design options, the pure part. An option is a branch of the project's history;
   all options stand on one site. */
/* WO-01: an option's kept state as it opens today: its own design on the site, sheets and views on screen now */
function bimOpCarry(own,live,isSite){
  var r={},s={},ids={},k;
  for(k in own)if(own.hasOwnProperty(k))r[k]=own[k];
  ['titleBlock','views','sheets'].forEach(function(p){if(live[p]!==undefined)r[p]=live[p];});
  r.objs=(own.objs||[]).filter(function(o){return !isSite(o);}).concat((live.objs||[]).filter(function(o){return isSite(o);}));
  for(k in live.site||{})if(live.site.hasOwnProperty(k)&&k!=='design')s[k]=live.site[k];
  if(own.site&&own.site.design!==undefined)s.design=own.site.design;
  r.site=s;
  r.layers=(live.layers||[]).slice();
  r.layers.forEach(function(l){ids['$'+l.id]=1;});
  (own.layers||[]).forEach(function(l){if(!ids['$'+l.id])r.layers.push(l);});
  return r;
}
/* WO-02: the next option's name; Option A is main's */
function bimOpNext(names){
  var had={},i,n;
  names.forEach(function(x){had['$'+String(x).toLowerCase()]=1;});
  for(i=2;;i++){
    n='Option '+(i<=26?String.fromCharCode(64+i):i);
    if(!had['$'+n.toLowerCase()])return n;
  }
}
/* WO-03: the options' numbers in rows, one value an option */
function bimOpRows(list){
  return [['gfa','Gross floor area','m\u00b2','gfaMax'],['far','Floor area ratio','','farMax'],['units','Homes','','unitsMax'],['storeys','Storeys','',''],
    ['height','Height','m','heightMax'],['cover','Site coverage','%','coverMax'],
    ['cost','Total cost','$',''],['noi','Income after running costs','$ a year',''],['yield','Yield on cost','%',''],['solar','Sun on roofs','MWh a year','']].map(function(q){
    var max=null,V=list.map(function(o){
      var f=o.f||{},v=f[q[0]],m=q[3]?f[q[3]]:null;
      v=typeof v==='number'&&isFinite(v)&&(v>0||q[0]==='noi'||q[0]==='yield')?v:null;
      m=typeof m==='number'&&isFinite(m)&&m>0?m:null;
      if(max===null)max=m;
      return {v:v,over:v!==null&&m!==null&&v>m*(1+1e-6),old:q[0]==='solar'&&!!f.solarOld};
    });
    return {k:q[0],label:q[1],unit:q[2],max:max,vals:V,differ:V.some(function(x){return x.v!==V[0].v;})};
  }).filter(function(r){return r.vals.some(function(x){return x.v!==null;});});
}
export { bimOpCarry, bimOpNext, bimOpRows };
