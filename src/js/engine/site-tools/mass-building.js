

  /* ================= __acad3dV365: Mass to building, the pure part =================
     docs/research/research-mass-to-building.md and docs/work-orders/v365/SPEC.md. A mass's floors as BimCraft's plan rings, wall centre lines, levels and the words shown. Each function is a work order,
     added below as it is built; none uses another file's names. */
/* an outline of the app's plan ([x, z] m, z south) as BimCraft's ([x, y] mm, y north), counter-clockwise; null when too small */
function bimMbRing(ring){
  var P=[],i,n,a,b,c,dx,dy,l,hit=true,A=0;
  if(!Array.isArray(ring))return null;
  for(i=0;i<ring.length;i++){a=ring[i];if(!a||!isFinite(a[0])||!isFinite(a[1]))return null;P.push([Math.round(a[0]*1000)+0,Math.round(-a[1]*1000)+0]);}
  while(hit&&P.length>=3){
    hit=false;n=P.length;
    for(i=0;i<n;i++){
      a=P[(i+n-1)%n];b=P[i];c=P[(i+1)%n];dx=c[0]-a[0];dy=c[1]-a[1];l=Math.sqrt(dx*dx+dy*dy);
      if((a[0]===b[0]&&a[1]===b[1])||l===0||Math.abs(dx*(b[1]-a[1])-dy*(b[0]-a[0]))/l<1){P.splice(i,1);hit=true;break;}
    }
  }
  if(P.length<3)return null;
  for(i=0;i<P.length;i++){a=P[i];b=P[(i+1)%P.length];A+=a[0]*b[1]-b[0]*a[1];}
  if(Math.abs(A)/2<1e6)return null;
  return A<0?P.reverse():P;
}
/* the walls' centre lines: a counter-clockwise ring d mm in; null where the walls do not fit */
function bimMbInset(P,d){
  var out=[],i,n,a,b,p,e,g,k,q;
  function u(s,t){var x=t[0]-s[0],y=t[1]-s[1],l=Math.sqrt(x*x+y*y);return l>0?[x/l,y/l]:null;}
  if(!Array.isArray(P)||P.length<3||typeof d!=='number'||!(d>=0))return null;
  n=P.length;
  for(i=0;i<n;i++){
    p=P[i];e=u(P[(i+n-1)%n],p);g=u(p,P[(i+1)%n]);if(!e||!g)return null;
    k=1+e[0]*g[0]+e[1]*g[1];if(k<0.02)return null;
    out.push([p[0]+(-e[1]-g[1])*d/k,p[1]+(e[0]+g[0])*d/k]);
  }
  for(i=0;i<n;i++){
    a=out[i];b=out[(i+1)%n];q=u(P[i],P[(i+1)%n]);
    if((b[0]-a[0])*q[0]+(b[1]-a[1])*q[1]<100)return null;
  }
  return out;
}
/* a point well inside: the middle of the widest span half way between neighbouring y values */
function bimMbSeed(P){
  var ys=[],i,j,k,y,h,xs,a,b,best=null,s;
  if(!Array.isArray(P)||P.length<3)return null;
  for(i=0;i<P.length;i++)if(ys.indexOf(P[i][1])<0)ys.push(P[i][1]);
  ys.sort(function(m,n){return m-n;});
  for(i=0;i+1<ys.length;i++){
    y=(ys[i]+ys[i+1])/2;h=ys[i+1]-ys[i];xs=[];
    for(j=0;j<P.length;j++){a=P[j];b=P[(j+1)%P.length];if((a[1]>y)!==(b[1]>y))xs.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));}
    xs.sort(function(m,n){return m-n;});
    for(k=0;k+1<xs.length;k+=2){s=Math.min(h,xs[k+1]-xs[k]);if(!best||s>best.s)best={s:s,p:[(xs[k]+xs[k+1])/2,y]};}
  }
  return best?best.p:null;
}
/* the levels the masses' floors need, or the first reason they cannot be made */
function bimMbStack(masses){
  var F=[],i,j,m,f,L=[],l,tol=0.05,use;
  if(Array.isArray(masses))for(i=0;i<masses.length;i++){
    m=masses[i];if(!m||!Array.isArray(m.floors))continue;
    for(j=0;j<m.floors.length;j++){f=m.floors[j];if(f.holes>0)return {error:'courtyard',id:m.id};F.push({y:f.y,h:f.h,ring:f.ring,id:m.id,usage:m.usage||'',k:F.length});}
  }
  if(!F.length)return {error:'none'};
  F.sort(function(a,b){return a.y-b.y||a.k-b.k;});
  for(i=0;i<F.length;i++){
    l=L[L.length-1];
    if(!l||F[i].y-l.y>tol){l={y:F[i].y,h:0,usage:F[i].usage,parts:[]};L.push(l);}
    if(l.usage!==F[i].usage)return {error:'usages',id:F[i].id};
    l.parts.push({id:F[i].id,ring:F[i].ring,h:F[i].h});
  }
  if(L.length>60)return {error:'many',n:L.length};
  for(i=0;i<L.length;i++){
    use=0;for(j=0;j<L[i].parts.length;j++)use=Math.max(use,L[i].parts[j].h);
    if(i+1<L.length){
      if(L[i+1].y-L[i].y<2||use>L[i+1].y-L[i].y+tol)return {error:'levels'};
      L[i].h=L[i+1].y-L[i].y;
    }else L[i].h=use;
  }
  return {levels:L};
}
/* the building's levels to use (within 50 mm) and those to add */
function bimMbFit(have,want){
  var out={guids:[],add:[]},names={},i,j,e,d,near,hit,n=1;
  have=Array.isArray(have)?have:[];
  for(i=0;i<have.length;i++)names['$'+have[i].name]=1;
  for(i=0;i<want.length;i++){
    e=Math.round(want[i].y*1000)+0;hit=null;near=Infinity;
    for(j=0;j<have.length;j++){d=Math.abs(have[j].elevation-e);if(d<near){near=d;hit=have[j];}}
    if(near<=50){out.guids.push(hit.guid);continue;}
    if(near<2000)return {error:'levels',y:want[i].y,name:hit.name};
    while(names['$Level '+n])n++;
    names['$Level '+n]=1;
    out.guids.push('');out.add.push({i:i,name:'Level '+n,elevation:e,height:Math.round(want[i].h*1000)});
  }
  return out;
}
/* what was made, or why not and what to do */
/* area and len: how the project writes an area and a length, or metres */
function bimMbSaid(r,area,len){
  var E={none:'Select a mass first: a solid or a primitive that is not a building element',
    courtyard:'This mass has a courtyard. BIM\'s floors would fill it and count it, so it is not made: split the mass round the courtyard first',
    usages:'Floors at the same height have different usages, and a level holds one: give them one usage, or put them at different heights',
    levels:'The floors do not line up: levels must be at least 2 m apart and no floor may pass the next level',
    many:'More than 60 floors: split the mass and make it in parts',
    shape:'A floor of this mass is too narrow or too sharp for 200 mm walls'},s;
  function n(v,w){return v+' '+w+(v===1?'':'s');}
  r=r||{};
  if(r.error)return Object.prototype.hasOwnProperty.call(E,r.error)?E[r.error]:'The building could not be made: '+r.error;
  s=(r.added?'Added to the building: ':r.again?'Building updated: ':'Building made: ')+n(r.floors,'floor')+', '+n(r.walls,'wall')+', '+(r.roofs?n(r.roofs,'roof')+', ':'')+(area?area(r.area):Math.round(r.area)+' m\u00b2');
  if(r.over>0.05)s+='. The top '+(len?len(r.over):(Math.round(r.over*100)/100)+' m')+' of the mass is less than a floor and was left out';
  return s;
}
export { bimMbFit, bimMbInset, bimMbRing, bimMbSaid, bimMbSeed, bimMbStack };
