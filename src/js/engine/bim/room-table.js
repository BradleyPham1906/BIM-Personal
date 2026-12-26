/* room-table.js -- V392 (docs/work-orders/v392/SPEC.md): the room table's arithmetic. Pure. A row is one kind of room: what is asked
   for (each, how many) beside what the model has. Areas are square metres. */
var BIM_RT_FT2=0.3048*0.3048,BIM_RT_DEV=0.05;
function bimRtKey(s){return String(s===null||s===undefined?'':s).replace(/\s+/g,' ').replace(/^ | $/g,'').toLowerCase();}
function bimRtHas(o,k){return Object.prototype.hasOwnProperty.call(o,k);}
/* the area asked for each: its own, else the middle of the range */
function bimRtAsk(it){
  if(!it)return null;
  if(it.area>0)return it.area;
  if(it.areaMin!==null&&it.areaMax!==null&&it.areaMax>0)return (it.areaMin+it.areaMax)/2;
  return it.areaMin>0?it.areaMin:it.areaMax>0?it.areaMax:null;
}
/* achieved a against target t: d the difference, p of the target, f 'under' or 'over' outside the deviation */
function bimRtDiff(a,t,dev){
  var d,p;
  if(!(t>0))return {d:null,p:null,f:''};
  d=a-t;p=a/t;dev=dev>=0?dev:BIM_RT_DEV;
  return {d:d,p:p,f:p<1-dev-1e-9?'under':p>1+dev+1e-9?'over':''};
}
/* items: the brief's {id, use, count, area, areaMin, areaMax, group}; rooms {id, use, name, number, dept, levelId, area, type}. o: {find, sort, down, dev, level(id) its name}
   -> {depts: [{name, rows, ask, have}], rows, ask, have, short: rooms still to make}. A row: {key, name, dept, item, rooms, net: those counted, each, count, n, avg, ask, have, d, p, f} */
function bimRtBuild(items,rooms,o){
  var R=[],by={},D=[],dn={},out;
  o=o||{};
  function row(name,item){var k=bimRtKey(name),r=by['k'+k];if(!r){r=by['k'+k]={key:k,name:name,item:item||null,rooms:[],net:[]};R.push(r);}return r;}
  items.forEach(function(it){row(it.use,it);});
  rooms.forEach(function(q){var r=row(q.use||q.name||'Room',null);r.rooms.push(q);if(!q.type||q.type==='net')r.net.push(q);});
  R.forEach(function(r){
    var g={},n;
    r.each=bimRtAsk(r.item);r.count=r.item?r.item.count:null;r.n=r.net.length;
    r.have=r.net.reduce(function(s,q){return s+(q.area||0);},0);r.avg=r.n?r.have/r.n:null;
    r.ask=r.each!==null?r.each*r.count:null;
    r.dept=r.item&&r.item.group||'';
    if(!r.dept){r.rooms.forEach(function(q){if(q.dept)g[q.dept]=(g[q.dept]||0)+1;});for(n in g)if(bimRtHas(g,n)&&(!r.dept||g[n]>g[r.dept]))r.dept=n;}
    n=bimRtDiff(r.have,r.ask,o.dev);r.d=n.d;r.p=n.p;r.f=n.f;
    n=bimRtDiff(r.n,r.count,0);r.cf=n.f;
  });
  out={rows:R,short:R.reduce(function(s,r){return s+(r.count>r.n?r.count-r.n:0);},0)};
  if(o.find)R=R.filter(function(r){
    var t=[r.name,r.dept].concat(r.rooms.map(function(q){return [q.name,q.number,q.dept,o.level?o.level(q.levelId):''].join(' ');})).join(' ').toLowerCase();
    return o.find.toLowerCase().split(/\s+/).every(function(w){return t.indexOf(w)>=0;});
  });
  if(o.sort){
    R=R.slice().sort(function(a,b){
      var x=a[o.sort],y=b[o.sort];
      if(o.sort==='name'){x=a.key;y=b.key;}
      if(x===y)return 0;if(x===null)return 1;if(y===null)return -1;   /* no figure: last either way */
      return (x<y?-1:1)*(o.down?-1:1);
    });
  }
  R.forEach(function(r){var k='k'+bimRtKey(r.dept),d=dn[k];if(!d){d=dn[k]={name:r.dept,rows:[],ask:0,have:0};D.push(d);}d.rows.push(r);d.ask+=r.ask||0;d.have+=r.have;});
  D.sort(function(a,b){return !a.name?1:!b.name?-1:bimRtKey(a.name)<bimRtKey(b.name)?-1:1;});
  D.forEach(function(d){var n=bimRtDiff(d.have,d.ask,o.dev);d.d=n.d;d.p=n.p;d.f=n.f;});
  out.depts=D;out.shown=R.length;
  out.ask=D.reduce(function(s,d){return s+d.ask;},0);out.have=D.reduce(function(s,d){return s+d.have;},0);
  D=bimRtDiff(out.have,out.ask,o.dev);out.d=D.d;out.p=D.p;out.f=D.f;
  return out;
}
/* ---- a room's size ---- */
/* along its longest side and across: {l, w, u: the direction of l, at: the corner both start from} */
function bimRtSize(pts){
  var i,p,q,d,best=-1,u=[1,0],a0=Infinity,a1=-Infinity,b0=Infinity,b1=-Infinity,a,b;
  for(i=0;i<pts.length;i++){
    p=pts[i];q=pts[(i+1)%pts.length];d=Math.sqrt((q[0]-p[0])*(q[0]-p[0])+(q[1]-p[1])*(q[1]-p[1]));
    if(d>best+1e-6){best=d;u=[(q[0]-p[0])/d,(q[1]-p[1])/d];}
  }
  if(u[0]<-1e-9||(Math.abs(u[0])<1e-9&&u[1]<0))u=[-u[0],-u[1]];
  pts.forEach(function(p){a=p[0]*u[0]+p[1]*u[1];b=-p[0]*u[1]+p[1]*u[0];a0=Math.min(a0,a);a1=Math.max(a1,a);b0=Math.min(b0,b);b1=Math.max(b1,b);});
  return {l:a1-a0,w:b1-b0,u:u,at:[a0,b0]};
}
/* the outline for a typed area (its width stays), width (its area stays) or length (its width stays); from the same corner. null when it cannot be */
function bimRtResize(pts,k,v,area){
  var s=bimRtSize(pts),m=1,n=1;
  if(!(v>0)||!(s.l>0)||!(s.w>0)||!(area>0))return null;
  if(k==='area')m=v/area;else if(k==='l')m=v/s.l;else if(k==='w'){n=v/s.w;m=1/n;}else return null;
  return pts.map(function(p){
    var a=p[0]*s.u[0]+p[1]*s.u[1],b=-p[0]*s.u[1]+p[1]*s.u[0];
    a=s.at[0]+(a-s.at[0])*m;b=s.at[1]+(b-s.at[1])*n;
    return [a*s.u[0]-b*s.u[1],a*s.u[1]+b*s.u[0]];
  });
}
/* rectangles for areas [m2], in rows beside a box {x0, z0, x1, z1} (null: at the origin), clear of one another */
function bimRtPlace(areas,box){
  var gap=1,x0=box?box.x1+3:0,z=box?box.z0:0,x=x0,deep=0,wide=Math.max(24,areas.reduce(function(s,a){return Math.max(s,Math.sqrt(a)*4.5);},0));
  return areas.map(function(a){
    var w=Math.max(0.5,Math.round(Math.sqrt(a/1.25)*10)/10),l=a/w,p;
    if(x>x0&&x+l-x0>wide){x=x0;z+=deep+gap;deep=0;}
    p=[[x,z],[x+l,z],[x+l,z+w],[x,z+w]];
    x+=l+gap;deep=Math.max(deep,w);
    return p;
  });
}
/* ---- in and out ---- */
/* cells copied from a spreadsheet: rows by lines, cells by tabs */
function bimRtTabs(t){return String(t||'').replace(/\r\n?/g,'\n').replace(/\n+$/,'').split('\n').map(function(l){return l.split('\t').map(function(c){return c.replace(/^"([\s\S]*)"$/,'$1').replace(/""/g,'"');});});}
function bimRtNum(s){var t=String(s===undefined||s===null?'':s).replace(/[,\s]/g,'').replace(/(sq\.?ft|sqft|sf|ft2|ft\u00b2|m2|m\u00b2|sqm)$/i,'');return t!==''&&isFinite(+t)?+t:null;}
/* rows of a sheet as the brief: [{use, area, count, group}]. A header row says which column is which; without one: the name, then the first number is the area and the next the count,
   and other words the department. feet: areas without a unit in their header are square feet */
function bimRtRead(rows,feet){
  var H,col={},i,j,out=[],unit=feet?BIM_RT_FT2:1,h,r,it,n;
  rows=(rows||[]).filter(function(r){return r.some(function(c){return /\S/.test(c);});});
  if(!rows.length)return [];
  H=rows[0].map(function(c){return String(c).toLowerCase().replace(/\u00b2/g,'2');});
  if(!H.some(function(c){return bimRtNum(c)!==null;}))for(j=0;j<H.length;j++){
    h=H[j].replace(/[^a-z0-9#]+/g,' ').replace(/^ | $/g,'');
    if(!h)continue;
    if(/\b(department|dept|group|zone)\b/.test(h)){if(col.group===undefined)col.group=j;}
    else if(/^(#|no|nr|qty)$|\b(count|quantity|number of|how many)\b/.test(h)){if(col.count===undefined)col.count=j;}
    else if(/\b(area|size|nsf|sf|sqft|sqm|m2|ft2)\b/.test(h)&&!/\b(total|difference|model)\b/.test(h)){if(col.area===undefined){col.area=j;if(/\b(m2|sqm|sq m)\b/.test(h))unit=1;else if(/\b(ft2|sf|nsf|sqft|sq ft)\b/.test(h))unit=BIM_RT_FT2;}}
    else if(/\b(name|use|room|space|label|type)\b/.test(h)&&col.use===undefined)col.use=j;
  }
  for(i=col.use===undefined?0:1;i<rows.length;i++){
    r=rows[i];it={use:'',area:null,count:1,group:''};
    if(col.use!==undefined){
      it.use=r[col.use]||'';
      if(col.area!==undefined)it.area=bimRtNum(r[col.area]);
      if(col.count!==undefined)it.count=bimRtNum(r[col.count])||1;
      if(col.group!==undefined)it.group=r[col.group]||'';
    }else for(j=0,h=0;j<r.length;j++){
      n=bimRtNum(r[j]);
      if(n!==null){if(h===0)it.area=n;else if(h===1)it.count=n;h++;}
      else if(!it.use)it.use=r[j];else if(!it.group)it.group=r[j];
    }
    it.use=it.use.replace(/\s+/g,' ').replace(/^ | $/g,'').slice(0,60);
    it.group=it.group.replace(/\s+/g,' ').replace(/^ | $/g,'').slice(0,60);
    if(!it.use)continue;
    it.area=it.area>0?it.area*unit:null;it.count=Math.max(1,Math.min(500,Math.round(it.count)));
    out.push(it);
  }
  return out;
}
/* the table as a CSV file: u {name of the unit, k: square metres in one} */
function bimRtCsv(T,u){
  function q(v){v=v===null||v===undefined?'':typeof v==='number'?String(Math.round(v*100)/100):String(v);if(/^[=+\-@]/.test(v)&&isNaN(+v))v="'"+v;return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}
  function a(v){return v===null?null:v/u.k;}
  var L=[['Department','Name','Area each ('+u.name+')','Count','Area each in the model ('+u.name+')','Count in the model','Total asked for','Total in the model','Difference','Difference %']];
  T.depts.forEach(function(d){d.rows.forEach(function(r){L.push([r.dept,r.name,a(r.each),r.count,a(r.avg),r.n,a(r.ask),a(r.have),a(r.d),r.p===null?null:(r.p-1)*100]);});});
  L.push(['','Total',null,null,null,null,a(T.ask),a(T.have),a(T.d),T.p===null?null:(T.p-1)*100]);
  return L.map(function(r){return r.map(q).join(',');}).join('\r\n')+'\r\n';
}
export {
  BIM_RT_DEV, BIM_RT_FT2, bimRtBuild, bimRtCsv, bimRtDiff, bimRtKey, bimRtNum, bimRtPlace, bimRtRead,
  bimRtResize, bimRtSize, bimRtTabs
};
