/* __acad3dV375: apply recorded limits to a selected parcel.
   Overlays are advisory and never alter the base figures. */

function bimSltNear(l){
  var S=A3D_SLT;
  if(S.own&&S.own.lot===l)return S.own.near;
  var p=bimMbSeed(bimSltOuter(l));
  return S.lots.filter(function(o){return o!==l;}).map(bimSltOuter).filter(function(r){
    return r&&(!p||!bimPointInPoly(p,r));
  });
}
function bimSltRules(L,ring,area,near,front){
  var svc=A3D_SLT.svc;
  if(!ring||!ring.length||!svc.table)return L;
  var T=bimStd(svc.table,'districts'),f=bimLfFront(ring,bimLfOpen(ring,near,2.5),front);
  L.frontLeg=f.front;L.run=f.run;L.corner=f.corner;
  L.sure=f.sure&&(front!=null||!ring.some(function(p){return Math.max(Math.abs(p[0]),Math.abs(p[1]))>=BIM_SL_HALF-2.5;}));
  var d=bimZdLimits(T,L.district,{depth:bimLfDepth(ring,f.front),corner:f.corner});
  if(!d)return L;
  L.base=true;L.missing=[];L.say=d.say;
  if(L.far===null)L.far=d.far;
  if(L.maxH===null)L.maxH=d.maxH;
  L.maxStoreys=d.maxStoreys;L.cover=d.cover;L.front=d.front;L.side=d.side;L.rear=d.rear;
  L.homes=bimZdHomes(T[d.district].homes,area,null);
  return L;
}
function bimSltFace(z,L){
  z.frontLeg=L.frontLeg;z.legRoles=[];
  L.run.forEach(function(i){
    if(i===L.frontLeg)return;
    while(z.legRoles.length<=i)z.legRoles.push('');
    z.legRoles[i]='front';
  });
}
