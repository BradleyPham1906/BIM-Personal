/* __acad3dV375: district limits and the geometry of a lot.
   Distances are metres except in the source table. */

function bimZdLimits(T,code,lot){
  var k=String(code||'').trim().toUpperCase(),d=lot&&lot.depth,r,s,sh,rear;
  if(!T||!Object.prototype.hasOwnProperty.call(T,k))return null;
  r=T[k];s=r.shallow;
  function metres(v){return v==null?null:Math.round(v*3048)/10000;}
  sh=s&&d!=null&&((s.upto!=null&&d<=s.upto*0.3048)||(s.under!=null&&d<s.under*0.3048));
  rear=metres(sh&&s.rear!=null?s.rear:r.rear);
  if(r.rearPct&&d!=null)rear=Math.max(rear||0,Math.round(d*r.rearPct*100)/10000);
  return {district:k,far:r.far||null,maxH:metres(r.h),maxStoreys:r.st||null,
    cover:sh||!r.occ?null:r.occ[lot&&lot.corner&&r.occ.length>1?1:0],
    front:metres(r.front),side:metres(r.side),rear:rear,say:(r.say||[]).concat(sh&&s.say?s.say:[])};
}

function bimZdHomes(rule,area,height){
  if(!rule||!(area>0))return null;
  if(rule.one!=null)return rule.one;
  var sf=area/0.09290304,per=rule.over&&height>rule.over[0]*0.3048?rule.over[1]:rule.per;
  if(!per)return null;
  var n=rule.first&&sf>rule.first?rule.first/per+(sf-rule.first)/rule.then:sf/per;
  return Math.floor(n+1e-10);
}

function bimLfOpen(ring,others,reach){
  var winding=0;
  ring.forEach(function(a,i){var b=ring[(i+1)%ring.length];winding+=a[0]*b[1]-a[1]*b[0];});
  return ring.map(function(a,i){
    var b=ring[(i+1)%ring.length],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.sqrt(dx*dx+dy*dy);
    if(!len)return false;
    var nx=(winding>0?dy:-dy)/len,ny=(winding>0?-dx:dx)/len;
    function blocked(t){
      var x=a[0]+dx*t,y=a[1]+dy*t;
      return others.some(function(poly){
        return poly.some(function(c,j){
          var d=poly[(j+1)%poly.length],u=d[0]-c[0],v=d[1]-c[1],det=nx*v-ny*u;
          if(Math.abs(det)<1e-12)return false;
          var distance=((c[0]-x)*v-(c[1]-y)*u)/det,f=((c[0]-x)*ny-(c[1]-y)*nx)/det;
          return distance>=-0.3&&distance<=reach&&f>=0&&f<=1;   /* lots as cities draw them overlap by a hand: still beside it (V393) */
        });
      });
    }
    return [0.25,0.5,0.75].filter(blocked).length<2;
  });
}

function bimLfFront(ring,open,chosen){
  var n=ring.length,runs=[],starts=[],pick,corner=false,sure=true;
  var sides=ring.map(function(a,i){
    var b=ring[(i+1)%n],x=b[0]-a[0],y=b[1]-a[1],len=Math.sqrt(x*x+y*y);
    return {len:len,x:x/(len||1),y:y/(len||1)};
  });
  function dot(i,j){return sides[i].x*sides[j].x+sides[i].y*sides[j].y;}
  sides.forEach(function(s,i){
    var prev=(i+n-1)%n;
    if(open[i]!==open[prev]||dot(i,prev)<Math.cos(Math.PI/9)-1e-12)starts.push(i);
  });
  if(!starts.length)starts.push(0);
  starts.forEach(function(i,k){
    var stop=starts[(k+1)%starts.length],r={front:i,len:0,open:open[i],run:[]};
    do{
      r.run.push(i);r.len+=sides[i].len;
      if(sides[i].len>sides[r.front].len)r.front=i;
      i=(i+1)%n;
    }while(i!==stop);
    if(r.run.indexOf(chosen)>=0)pick=r;
    if(r.len>=3)runs.push(r);
  });
  var street=runs.filter(function(r){return r.open;}),best=street.length?street:runs;
  street.forEach(function(a,i){
    for(var j=0;j<i;j++){
      var c=dot(a.front,street[j].front);
      if(c<Math.SQRT1_2-1e-12)sure=false;
      if(Math.abs(c)<Math.SQRT1_2-1e-12)corner=true;
    }
  });
  var r=pick||best.reduce(function(a,b){return !a||b.len<a.len?b:a;},null)||{front:0,run:[0]};
  return {front:r.front,run:r.run,corner:corner,sure:!!pick||(street.length>0&&sure)};
}

function bimLfDepth(ring,i){
  var a=ring[i],b=ring[(i+1)%ring.length],x=b[0]-a[0],y=b[1]-a[1],d=Math.sqrt(x*x+y*y);
  if(!d)return null;
  return ring.reduce(function(m,p){return Math.max(m,Math.abs(x*(p[1]-a[1])-y*(p[0]-a[0]))/d);},0);
}

function bimZdOverlays(rows){
  var seen=Object.create(null),main=[],other=[];
  function text(s,n){return String(s||'').replace(/\s+/g,' ').trim().slice(0,n);}
  (rows||[]).forEach(function(r){
    if(!r)return;
    var name=text(r.overlay_name,160),link=text(r.code_section_link,400);
    if(!name||seen[name])return;
    seen[name]=true;
    var minor=/^\/NIS|child care|\bsigns?\b|signage|marijuana|animal|parking|loading/i.test(name);
    (minor?other:main).push({name:name,section:text(r.code_section,40),link:/^https:\/\//.test(link)?link:'',minor:minor});
  });
  return main.concat(other);
}
export { bimLfDepth, bimLfFront, bimLfOpen, bimZdHomes, bimZdLimits, bimZdOverlays };
