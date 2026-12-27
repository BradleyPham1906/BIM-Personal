/* storeys.js -- V391 (docs/work-orders/v391/SPEC.md): the storeys of a building worked out, nothing drawn. L: levels {id, name, elev, height, buildingId};
   b: the building's id. */
var BIM_ST={most:200,low:0.5,high:100};
/* a building's own storeys, lowest first */
function bimStOf(L,b){return L.filter(function(l){return l.buildingId===b;}).sort(function(p,q){return p.elev-q.elev;});}
function bimStHas(L,name){return L.some(function(l){return l.name===name;});}
/* n more storeys of height h: over the top, or under the ground when down. New ones only, lowest first: [{name, elev, height}] */
function bimStMore(L,b,n,h,down){
  var S=bimStOf(L,b),out=[],y,k,i,nm=null;
  y=!S.length?0:down?S[0].elev:S[S.length-1].elev+S[S.length-1].height;
  if(down){
    k=S.filter(function(l){return /^Basement \d+$/.test(l.name);}).length;
    for(i=1;i<=n;i++)out.unshift({name:'Basement '+(k+i),elev:y-i*h,height:h});
    return out;
  }
  S.forEach(function(l){var m=/^Level (\d+)$/.exec(l.name);if(m)nm=Math.max(nm===null?-1:nm,+m[1]);});
  k=nm===null?S.filter(function(l){return l.elev>=0;}).length:nm+1;
  for(i=0;i<n;i++){
    while(bimStHas(S,'Level '+k))k++;
    out.push({name:'Level '+k,elev:y+i*h,height:h});k++;
  }
  return out;
}
/* a storey set to height h: how far each storey of its building moves, {id: metres}. Those over it move; one wholly under the ground keeps its
   ceiling, and it and those under it move */
function bimStMoves(L,id,h){
  var l=L.filter(function(x){return x.id===id;})[0],d,out={},under;
  if(!l)return out;
  d=h-l.height;
  if(Math.abs(d)<1e-9)return out;
  under=l.elev<-1e-6&&l.elev+l.height<=1e-6;
  bimStOf(L,l.buildingId).forEach(function(x){
    if(under?x.elev<=l.elev+1e-6:x.id!==id&&x.elev>l.elev+1e-6)out[x.id]=under?-d:d;
  });
  return out;
}
/* the storey over (1) or under (-1) this one; null at the end */
function bimStNext(L,id,dir){
  var l=L.filter(function(x){return x.id===id;})[0],S,i;
  if(!l)return null;
  S=bimStOf(L,l.buildingId);i=S.indexOf(l)+dir;
  return S[i]||null;
}
/* the storey a height belongs to: the one it stands on, or null when none is within t */
function bimStAt(L,b,y,t){
  var best=null,d=t===undefined?0.05:t;
  bimStOf(L,b).forEach(function(l){var e=Math.abs(l.elev-y);if(e<=d){d=e;best=l;}});
  return best;
}
/* which storeys show faintly under the plan of id: {id: 'below' | 'above' | 'other'}. eyes {id: true or false} is what a person set; the one below shows
   unless it was put out */
function bimStFaint(L,id,eyes){
  var dn=bimStNext(L,id,-1),up=bimStNext(L,id,1),out={},l=L.filter(function(x){return x.id===id;})[0];
  if(!l)return out;
  bimStOf(L,l.buildingId).forEach(function(x){
    var on=eyes.hasOwnProperty(x.id)?eyes[x.id]:x===dn;
    if(x.id!==id&&on)out[x.id]=x===dn?'below':x===up?'above':x.elev>l.elev?'over':'under';
  });
  return out;
}
export { BIM_ST, bimStAt, bimStFaint, bimStMore, bimStMoves, bimStNext, bimStOf };
