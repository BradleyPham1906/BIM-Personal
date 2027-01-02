/* markup-legend.js -- __acad3dV431 (docs/work-orders/v431/SPEC.md): a legend of the markups that counts itself, and the punch list on a sheet: the part that
   needs no page. {t:'mklg', lk: 'leg' or 'punch', ttl: its title, on: 'all' for the whole set, of: [the names it is about; none: every one], op: only what
   is still to do, fs: pt}. What they say is never kept: it is read again each time they are drawn. */
function bimMgKeep(n,r){
  var L=[];
  r.lk=n.lk==='punch'?'punch':'leg';
  r.ttl=typeof n.ttl==='string'?n.ttl.replace(/\s+/g,' ').slice(0,80):r.lk==='punch'?'Punch list':'Legend';
  if(n.on==='all')r.on='all';
  if(n.op===true&&r.lk==='punch')r.op=true;
  r.fs=typeof n.fs==='number'&&isFinite(n.fs)?Math.max(3,Math.min(30,Math.round(n.fs*10)/10)):7;
  (Array.isArray(n.of)&&r.lk==='leg'?n.of:[]).forEach(function(s){if(typeof s==='string'&&(s=s.replace(/\s+/g,' ').trim().slice(0,60))&&L.indexOf(s)<0&&L.length<200)L.push(s);});
  if(L.length)r.of=L;
}
/* the rows of a legend: what has one name, one colour and one way of being measured is one. L: [{n: a markup, nm: its name, q: what it comes to, or null}] */
function bimMgRows(L,of){
  var M={},out=[];
  L.forEach(function(e){
    var k,r;
    if(of&&of.length&&of.indexOf(e.nm)<0)return;
    k=[e.nm,e.n.col,e.n.k,e.n.sy||'',e.q?e.q.m:''].join('|');r=M[k];
    if(!r){r=M[k]={nm:e.nm,n:e.n,c:0,m:e.q&&/^(len|area|vol)$/.test(e.q.m)?e.q.m:'',v:0,off:0};out.push(r);}
    r.c+=e.q&&e.q.m==='cnt'?e.q.v:1;
    if(r.m){if(e.q.far)r.v+=e.q.v;else r.off++;}   /* measured on the paper: not added to the building's */
  });
  return out.sort(function(a,b){return a.nm.localeCompare(b.nm,'en',{numeric:true,sensitivity:'base'})||(a.n.col<b.n.col?-1:a.n.col>b.n.col?1:0);});
}
/* the columns of each, as parts of its width: [key, name, part, right] */
function bimMgCols(n){
  if(n.lk!=='punch')return [['pic','',0.14],['nm','Markup',0.46],['c','Number',0.16,1],['v','Amount',0.24,1]];
  return n.on==='all'?[['no','No.',0.07],['sheet','Sheet',0.13],['s','What has to be done',0.36],['to','For',0.16],['due','Due',0.14],['st','Status',0.14]]:
    [['no','No.',0.08],['s','What has to be done',0.44],['to','For',0.17],['due','Due',0.15],['st','Status',0.16]];
}
/* a size to start with, in millimetres */
function bimMgWide(lk,on){return lk==='punch'?(on==='all'?170:140):95;}
export { bimMgCols, bimMgKeep, bimMgRows, bimMgWide };
