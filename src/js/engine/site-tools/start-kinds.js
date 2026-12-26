/* start-kinds.js -- V385 (docs/work-orders/v385/SPEC.md): the three ready templates, the pure part. What each is, the uses it needs, and
   its first design inside the lot's limits. Lengths in metres, outlines [[x, z], ...]. */
var BIM_TP_KINDS=[
  {id:'homes',name:'Homes',text:'Storeys of homes, as many as the lot\'s limits leave.',draw:'Draw homes'},
  {id:'mixed',name:'Mixed use',text:'Shops at the street, homes above them.',draw:'Draw mixed use'},
  {id:'industrial',name:'Industrial',text:'A warehouse with a yard for trucks on the street side.',draw:'Draw a warehouse'}
];
/* the use the app has no other place for: starting values, a person's to change */
var BIM_TP_WAREHOUSE={id:'use-ind',name:'Warehouse',color:'#4fae9b',gfa:0.95,nsa:0.85,ftf:9,params:[],formulas:[]};
/* yard: 60 ft of apron and 75 ft to turn and park (Atlanta Regional Commission, Freight Design Guidelines, December 2024, p. 40) */
var BIM_TP={yard:135*0.3048,deep:20,low:4.5};
var BIM_TP_USES={homes:[['use-res',/resid|home|dwell/i]],mixed:[['use-res',/resid|home|dwell/i],['use-ret',/retail|shop/i]],
  industrial:[['use-ind',/warehouse|industr/i]]};
function bimTpKind(id){return BIM_TP_KINDS.filter(function(k){return k.id===id;})[0]||null;}
/* the uses a kind needs: {use: its use in each place, add: those the project lacks}. L: the project's; D: the app's own */
function bimTpUses(id,L,D){
  var add=[],use=(BIM_TP_USES[id]||[]).map(function(w){
    var u=L.filter(function(x){return x.id===w[0];})[0]||L.filter(function(x){return w[1].test(x.name);})[0];
    if(!u){u=JSON.parse(JSON.stringify(D.concat([BIM_TP_WAREHOUSE]).filter(function(x){return x.id===w[0];})[0]));add.push(u);}
    return u;
  });
  return {use:use,add:add};
}
/* one storey of another use under the rest. q as bimFmFirst's, and base {ftf, ratio}: {n, foot, by}, n with the base counted */
function bimTpOver(q){
  var foot=q.plate,n=q.most,by='most',h,area,k;
  if(!(foot>0)||!(q.maxH>0||q.storeys>0||q.far>0))return null;
  if(q.cover>0)foot=Math.min(foot,q.lot*q.cover/100);
  if(q.maxH!=null){h=q.maxH+1e-6<q.base.ftf?0:1+Math.floor((q.maxH-q.base.ftf)/q.ftf+1e-6);if(h<=n){n=h;by='height';}}
  if(q.storeys!=null&&q.storeys<n){n=q.storeys;by='storeys';}
  if(n<1)return null;
  if(q.far>0){
    area=q.far*q.lot;
    for(k=Math.min(2,n);k<=n;k++)if(foot*(q.base.ratio+(k-1)*q.ratio)>=area-1e-6)return {n:k,foot:area/(q.base.ratio+(k-1)*q.ratio),by:'far'};
  }
  return {n:n,foot:foot,by:by};
}
function bimTpHeight(n,ftf,base){return base?base.ftf+(n-1)*ftf:n*ftf;}
function bimTpArea(R){return Math.abs(R.reduce(function(s,a,i){var b=R[(i+1)%R.length];return s+a[0]*b[1]-b[0]*a[1];},0))/2;}
/* an outline cut at t from p along n, what is beyond kept: {ring, cuts: how often the line crosses it} */
function bimTpCut(ring,p,n,t){
  var d=ring.map(function(q){var x=(q[0]-p[0])*n[0]+(q[1]-p[1])*n[1]-t;return Math.abs(x)<1e-7?0:x;}),out=[],cuts=0;
  ring.forEach(function(a,i){
    var j=(i+1)%ring.length,b=ring[j],u;
    if(d[i]>=0)out.push(a.slice());
    if((d[i]<0)!==(d[j]<0))cuts++;
    if(d[i]*d[j]<0){u=d[i]/(d[i]-d[j]);out.push([a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])]);}
  });
  return {ring:out,cuts:cuts};
}
/* the same, or null when nothing is there or the line would leave it in pieces */
function bimTpBeyond(ring,p,n,t){
  var c=bimTpCut(ring,p,n,t);
  return c.cuts<=2&&c.ring.length>=3&&bimTpArea(c.ring)>1e-6?c.ring:null;
}
/* the part of an outline nearest p along n with this area: {ring, t: where it ends}, or null */
function bimTpNear(ring,p,n,area){
  var d=ring.map(function(q){return (q[0]-p[0])*n[0]+(q[1]-p[1])*n[1];}),lo=Math.min.apply(null,d),hi=Math.max.apply(null,d),m=[-n[0],-n[1]],i,mid,r;
  if(!(area>0))return null;
  if(area>=bimTpArea(ring)*(1-1e-9))return {ring:ring.map(function(q){return q.slice();}),t:hi};
  for(i=0;i<60;i++){mid=(lo+hi)/2;if(bimTpArea(bimTpCut(ring,p,m,-mid).ring)<area)lo=mid;else hi=mid;}
  r=bimTpBeyond(ring,p,m,-lo);
  return r?{ring:r,t:lo}:null;
}
/* the warehouse and its yard: one use, so that Make building can make it. q: {plate, lot: outlines, front: {a, n}, area, cover, far, maxH,
   ware: {ftf, gfa}}: {house, h, yard, no: why there is no yard}, or null when none fits */
function bimTpIndustrial(q){
  var a=q.front.a,n=q.front.n,h=q.maxH!=null?Math.min(q.ware.ftf,q.maxH):q.ware.ftf,plate=q.plate,yard=null,no='',far,most,cut;
  if(!plate||plate.length<3||h<Math.min(BIM_TP.low,q.ware.ftf)-1e-6)return null;
  far=Math.max.apply(null,plate.map(function(p){return (p[0]-a[0])*n[0]+(p[1]-a[1])*n[1];}));
  if(far-BIM_TP.yard<BIM_TP.deep)no='room';
  else{
    cut=bimTpBeyond(plate,a,n,BIM_TP.yard);yard=bimTpBeyond(q.lot,a,[-n[0],-n[1]],-BIM_TP.yard);
    if(cut&&yard)plate=cut;else{no='shape';yard=null;}
  }
  /* nothing known: as Draw a mass, 60 % of the lot at most */
  most=Math.min(bimTpArea(plate),q.area*(q.cover>0?q.cover:q.far>0?100:60)/100);
  if(q.far>0)most=Math.min(most,q.far*q.area/q.ware.gfa);
  cut=bimTpNear(plate,a,n,most);
  return cut?{house:cut.ring,h:h,yard:yard,no:no}:null;
}
export { BIM_TP, BIM_TP_KINDS, bimTpHeight, bimTpIndustrial, bimTpKind, bimTpOver, bimTpUses };
