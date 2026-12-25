/* site-lots.js -- V370 (docs/work-orders/v370/SPEC.md): the lot an address is in, worked out from what a free parcel service
   answered. Pure: which services cover a place, which lot holds a point, what of a lot is kept (never its owner), and the limits
   the service publishes with the ones it does not. */

/* WO-01: the services whose box holds a place, the most local first */
function bimSlFor(table,lat,lon){
  if(typeof lat!=='number'||typeof lon!=='number'||!isFinite(lat)||!isFinite(lon))return [];
  return table.filter(function(s){return lon>=s.box[0]&&lon<=s.box[2]&&lat>=s.box[1]&&lat<=s.box[3];}).sort(function(a,b){
    return (a.box[2]-a.box[0])*(a.box[3]-a.box[1])-(b.box[2]-b.box[0])*(b.box[3]-b.box[1]);
  });
}
/* WO-02: the smallest lot that holds p, else the nearest within reach metres: {i, d} or null */
function bimSlPick(lots,p,reach){
  var best=null,near=null;
  lots.forEach(function(L){
    var odd=false,area=0,d=Infinity;
    L.rings.forEach(function(r){
      var P=r.pts,i,a,b,s=0,dx,dz,t;
      for(i=0;i<P.length;i++){
        a=P[i];b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1];
        if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<a[0]+(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1]))odd=!odd;
        dx=b[0]-a[0];dz=b[1]-a[1];t=dx*dx+dz*dz;t=t>0?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/t)):0;
        d=Math.min(d,Math.sqrt(Math.pow(a[0]+t*dx-p[0],2)+Math.pow(a[1]+t*dz-p[1],2)));
      }
      area+=(r.hole?-1:1)*Math.abs(s)/2;
    });
    if(odd){if(!best||area<best.area)best={i:L.i,area:area};}
    else if(d<=reach&&(!near||d<near.d))near={i:L.i,d:d};
  });
  return best?{i:best.i,d:0}:near;
}
/* WO-03: the lot's number, address and area as text, and nothing else */
function bimSlKeep(props,service){
  var out={},k,v,keep=service&&service.keep;
  if(!props||!keep)return out;
  for(k in keep)if(keep.hasOwnProperty(k)){
    v=props[keep[k]];
    v=v===null||v===undefined?'':String(v).replace(/\s+/g,' ').replace(/^ | $/g,'').slice(0,120);
    if(v)out[k]=v;
  }
  return out;
}
/* WO-04: the limits a service publishes for a lot, and which of them it does not */
function bimSlLimits(props,service,res){
  var L=service&&service.limits||{},p=props||{},out={district:'',far:null,maxH:null,missing:[]},a,b;
  function num(f){
    var s=f?p[f]:null,v;
    if(s===null||s===undefined||s==='')return null;
    v=Number(String(s).replace(/,/g,''));
    return isFinite(v)&&v>0?v:null;
  }
  if(L.district&&p[L.district]!==null&&p[L.district]!==undefined)out.district=String(p[L.district]).replace(/\s+/g,' ').replace(/^ | $/g,'');
  a=num(L.farRes);b=num(L.far);
  out.far=res>=50?(a!==null?a:b):(b!==null?b:a);
  a=num(L.maxH);
  if(a!==null)out.maxH=Math.round(a*(L.feet?0.3048:1)*100)/100;
  if(!out.district)out.missing.push('district');
  if(out.far===null)out.missing.push('far');
  if(out.maxH===null)out.missing.push('maxH');
  return out;
}
export { bimSlFor, bimSlKeep, bimSlLimits, bimSlPick };
