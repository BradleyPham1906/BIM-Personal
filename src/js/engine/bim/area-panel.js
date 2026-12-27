import { bimRtDiff } from './room-table.js';

/* area-panel.js -- V392 (docs/work-orders/v392/SPEC.md): the Areas panel's arithmetic. Pure. An entry is a room, or one storey of a mass, a floor or
   the building made in BIM: {id, name, dept, use, levelId, elev, level, net, gross, out, gfa, n: rooms}. */
var BIM_AR_VIEWS=[['net','Net area'],['gross','Gross area'],['out','Not counted'],['far','Floor area ratio'],['count','Number of rooms']];
var BIM_AR_BY={net:['dept','name','level','use'],gross:['level','use','name'],out:['name','level'],far:['level','use'],count:['name','dept','level']};
var BIM_AR_WORDS={dept:'Department',name:'Name',level:'Storey',use:'Use'};
var BIM_AR_NONE={dept:'No department',name:'No name',level:'On no storey',use:'No use yet'};
/* the groups of a view that is not offered them fall back to its first */
function bimArBy(view,by){var L=BIM_AR_BY[view]||BIM_AR_BY.net;return L.indexOf(by)>=0?by:L[0];}
/* o: {view, by, dept, level (filters, '' none), dev, site (m2), asks: the brief's [{name, dept, count, ask}] or null}
   -> {rows: [{key, name, v, t, n, ids, d, p, f}], v, t, targets: they can be compared} */
function bimArSum(L,o){
  var by=bimArBy(o.view,o.by),G={},R=[],T=o.asks&&(o.view==='net'||o.view==='count')&&(by==='dept'||by==='name')&&!o.level,k=o.view==='count'?'n':o.view==='far'?'gfa':o.view,out,n;
  function at(name,key){var g=G['k'+key];if(!g){g=G['k'+key]={key:key,name:name||BIM_AR_NONE[by],v:0,t:null,n:0,ids:[],elev:-1e9};R.push(g);}return g;}
  L.forEach(function(e){
    var v=e[k]||0,g;
    if(!v||(o.dept&&e.dept!==o.dept)||(o.level&&(e.levelId||e.level)!==o.level))return;
    if(k==='gfa'){if(!(o.site>0))return;v/=o.site;}
    g=at(e[by],by==='level'?e.levelId||e.level||'':String(e[by]||'').toLowerCase());
    g.v+=v;g.n++;if(e.id&&g.ids.indexOf(e.id)<0)g.ids.push(e.id);
    if(typeof e.elev==='number')g.elev=e.elev;
  });
  if(T)o.asks.forEach(function(a){
    var v=o.view==='count'?a.count:a.ask,g;
    if(!(v>0)||(o.dept&&a.dept!==o.dept))return;
    g=at(a[by],String(a[by]||'').toLowerCase());g.t=(g.t||0)+v;
  });
  R.sort(function(a,b){return by==='level'?b.elev-a.elev:b.v-a.v||(b.t||0)-(a.t||0)||(a.key<b.key?-1:1);});
  out={by:by,rows:R,v:0,t:0,targets:!!T};
  R.forEach(function(r){n=bimRtDiff(r.v,r.t,o.dev);r.d=n.d;r.p=n.p;r.f=n.f;out.v+=r.v;out.t+=r.t||0;});
  n=bimRtDiff(out.v,out.t,o.dev);out.p=n.p;out.f=n.f;
  return out;
}
/* the ring: rows as arcs of a circle of radius R, hole r, at c,c, with a gap of 2 px between them: [{key, d}] */
function bimArRing(rows,c,R,r){
  var sum=rows.reduce(function(s,q){return s+q.v;},0),L=rows.filter(function(q){return q.v>0;}),a=0,out=[];
  function pt(q,w){return (c+q*Math.sin(w)).toFixed(2)+' '+(c-q*Math.cos(w)).toFixed(2);}
  if(L.length===1)return [{key:L[0].key,d:'M'+pt(R,0)+'A'+R+' '+R+' 0 1 1 '+pt(R,Math.PI)+'A'+R+' '+R+' 0 1 1 '+pt(R,0)+'ZM'+pt(r,0)+'A'+r+' '+r+' 0 1 0 '+pt(r,Math.PI)+'A'+r+' '+r+' 0 1 0 '+pt(r,0)+'Z'}];
  L.forEach(function(q){
    var b=a+2*Math.PI*q.v/sum,go=Math.min(1/R,(b-a)/3),gi=Math.min(1/r,(b-a)/3),big=b-a>Math.PI?1:0;
    out.push({key:q.key,d:'M'+pt(R,a+go)+'A'+R+' '+R+' 0 '+big+' 1 '+pt(R,b-go)+'L'+pt(r,b-gi)+'A'+r+' '+r+' 0 '+big+' 0 '+pt(r,a+gi)+'Z'});
    a=b;
  });
  return out;
}
/* rows for the ring: the eight largest, and the rest as one, which has no colour of its own */
function bimArFold(rows,most){
  var L=rows.filter(function(q){return q.v>0;}).slice().sort(function(a,b){return b.v-a.v;}),head=L.slice(0,most),rest=L.slice(most);
  if(rest.length)head.push({key:'\u0000rest',name:rest.length+' more',v:rest.reduce(function(s,q){return s+q.v;},0),ids:[],rest:true});
  return head;
}
export { BIM_AR_BY, BIM_AR_VIEWS, BIM_AR_WORDS, bimArBy, bimArFold, bimArRing, bimArSum };
