/* design-figures.js -- V367 WO-01 to WO-05 (docs/work-orders/v367/SPEC.md, part 4): the figures of the design, the pure part.
   Its key numbers, its areas by usage, the boxes of its storeys, where to look at it from, and what a report still waits for.
   Nothing here reads the model or draws. */
function bimDfNum(v){return typeof v==='number'&&isFinite(v)&&v>0?v:null;}
/* the six key numbers, each with its limit: null where it is not known, never 0 */
function bimDfKpis(d){
  var gfa,site,cover,far,pct;
  d=d||{};
  gfa=bimDfNum(d.gfa);site=bimDfNum(d.site);cover=bimDfNum(d.cover);
  far=gfa&&site?Math.round(gfa/site*100)/100:null;
  pct=cover&&site?Math.round(cover/site*1000)/10:null;
  function row(k,label,v,max){
    max=bimDfNum(max);
    return {k:k,label:label,v:v,max:max,over:v!==null&&max!==null&&v>max};
  }
  return [row('gfa','Gross floor area',gfa,d.gfaMax),row('units','Homes',bimDfNum(d.units)),row('storeys','Storeys',bimDfNum(d.storeys)),
    row('height','Height',bimDfNum(d.height),d.heightMax),row('far','Floor area ratio',far,d.farMax),row('cover','Site coverage',pct,d.coverMax)];
}
/* the areas by usage, with whole shares that add up to 100 */
function bimDfRows(rows){
  var L=(Array.isArray(rows)?rows:[]).filter(function(r){return r&&r.GBA>0;}),T={GBA:0,GFA:0,NSA:0,units:null},left=100,out;
  L.forEach(function(r){
    T.GBA+=r.GBA;T.GFA+=r.GFA||0;T.NSA+=r.NSA||0;
    if(typeof r.units==='number')T.units=(T.units||0)+r.units;
  });
  out=L.map(function(r,i){
    var x=r.GBA/T.GBA*100,whole=Math.floor(x+1e-9);
    left-=whole;
    return {lost:x-whole,i:i,row:{name:r.name,col:r.col,GBA:r.GBA,GFA:r.GFA||0,NSA:r.NSA||0,units:typeof r.units==='number'?r.units:null,share:whole}};
  });
  out.slice().sort(function(a,b){return b.lost-a.lost||a.i-b.i;}).slice(0,left).forEach(function(o){o.row.share++;});
  return {rows:out.map(function(o){return o.row;}),total:T};
}
/* the storeys as boxes in a drawing W by H, y down: one scale of height, one of area */
function bimDfStack(levels,W,H){
  var L=(Array.isArray(levels)?levels:[]).filter(function(l){return l&&l.gross>0&&l.h>0;}),lo=Infinity,hi=-Infinity,most=0;
  if(!L.length||!(W>0)||!(H>0))return [];
  L.forEach(function(l){lo=Math.min(lo,l.elev);hi=Math.max(hi,l.elev+l.h);most=Math.max(most,l.gross);});
  function r2(v){return Math.round(v*100)/100;}
  return L.slice().sort(function(a,b){return a.elev-b.elev;}).map(function(l){
    var w=l.gross/most*W;
    return {name:l.name,col:l.col||'',gross:l.gross,x:r2((W-w)/2),y:r2(H-(l.elev+l.h-lo)/(hi-lo)*H),w:r2(w),h:r2(l.h/(hi-lo)*H)};
  });
}
/* an axonometric from the south-east and two street views at eye height, each an eye and what it looks at */
function bimDfViews(b){
  var c,H,p,s=Math.SQRT1_2,A,up=35*Math.PI/180,D,at;
  if(!b||!(b.x1>b.x0)||!(b.y1>b.y0)||!(b.z1>b.z0))return [];
  c=[(b.x0+b.x1)/2,(b.y0+b.y1)/2,(b.z0+b.z1)/2];H=b.y1-b.y0;
  p=Math.sqrt(Math.pow(b.x1-b.x0,2)+Math.pow(b.z1-b.z0,2))/2;
  A=3*Math.sqrt(p*p+H*H/4);D=p+Math.max(10,1.2*H);at=[c[0],b.y0+0.4*H,c[2]];
  return [{k:'axo',flat:true,eye:[c[0]+A*Math.cos(up)*s,c[1]+A*Math.sin(up),c[2]+A*Math.cos(up)*s],at:c},
    {k:'street-se',flat:false,eye:[c[0]+D*s,b.y0+1.6,c[2]+D*s],at:at},
    {k:'street-sw',flat:false,eye:[c[0]-D*s,b.y0+1.6,c[2]+D*s],at:at}];
}
/* what a report waits for: each thing once, with the sheets it is for */
function bimDfNeeds(sheets){
  var out=[],by={};
  (Array.isArray(sheets)?sheets:[]).forEach(function(s){
    (s.figs||[]).forEach(function(f){
      var k='$'+f.say;
      if(f.ok||!f.say)return;
      if(!by[k]){by[k]={say:f.say,sheets:[]};out.push(by[k]);}
      if(by[k].sheets.indexOf(s.id)<0)by[k].sheets.push(s.id);
    });
  });
  return out;
}
export { bimDfKpis, bimDfNeeds, bimDfRows, bimDfStack, bimDfViews };
