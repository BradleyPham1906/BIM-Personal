

  /* ================= __acad3dV234: The programme graph engine, the pure part =================
     docs/research/research-program-to-plan.md, its anthropocity-features.md and algorithms.md, and
     docs/work-orders/v234/SPEC.md. Bubble-diagram nodes from the programme, links from weighted parameters (Gower),
     building-level links, containment in a building outline, and a deterministic force simulation (the d3-force model
     in our own code). Each function is a work order, added below as it is built; none uses another file's names. */

  /* WO-01: one node per copy of each programme item, sorted by id; the radius from the area; saved, pinned or on the
     phyllotaxis spiral round its building's centre */
  function bimPgNodes(items,opts){
    var o=opts||{},sc=o.scale>0?o.scale:1,N=[],i,c,k,it,a,A0,A1,ok2=function(p){return p&&typeof p[0]==='number'&&typeof p[1]==='number'&&isFinite(p[0])&&isFinite(p[1]);};
    for(i=0;i<(items||[]).length;i++){
      it=items[i];
      if(!it||typeof it.id!=='string'||!it.id)continue;
      A0=typeof it.areaMin==='number'&&isFinite(it.areaMin);A1=typeof it.areaMax==='number'&&isFinite(it.areaMax);
      a=A0&&A1?(it.areaMin+it.areaMax)/2:A0?it.areaMin:A1?it.areaMax:10;
      if(!(a>0))a=10;
      c=Math.floor(+it.count);
      if(c>1){for(k=1;k<=c;k++)N.push({id:it.id+'#'+k,item:it.id,building:typeof it.building==='string'?it.building:'',area:a});}
      else N.push({id:it.id,item:it.id,building:typeof it.building==='string'?it.building:'',area:a});
    }
    N.sort(function(p,q){return p.id<q.id?-1:p.id>q.id?1:0;});
    var m=0,seen={},ang=Math.PI*(3-Math.sqrt(5)),r6=function(v){return Math.round(v*1e6)/1e6;};
    for(i=0;i<N.length;i++){N[i].r=Math.sqrt(N[i].area/Math.PI)*sc;m+=N[i].r;}
    m=N.length?m/N.length:1;
    for(i=0;i<N.length;i++){
      var n=N[i],j=seen[n.building]||0,C=o.centers&&ok2(o.centers[n.building])?o.centers[n.building]:[0,0],s,p;
      seen[n.building]=j+1;
      s=m*Math.sqrt(0.5+j);
      n.x=r6(C[0]+s*Math.cos(j*ang));n.y=r6(C[1]+s*Math.sin(j*ang));
      if(o.saved&&ok2(o.saved[n.id])){n.x=o.saved[n.id][0];n.y=o.saved[n.id][1];}
      n.vx=0;n.vy=0;n.fx=null;n.fy=null;
      p=o.pins&&o.pins[n.id];
      if(ok2(p)){n.fx=p[0];n.fy=p[1];n.x=p[0];n.y=p[1];}
    }
    return N.map(function(n){return {id:n.id,item:n.item,building:n.building,area:n.area,r:n.r,x:n.x,y:n.y,vx:n.vx,vy:n.vy,fx:n.fx,fy:n.fy};});
  }

  /* WO-02: Gower's weighted similarity of two rooms' parameters; null when no key counts */
  function bimPgGower(a,b,weights,ranges){
    var k,w,s=0,W=0,R,fin=function(v){return typeof v==='number'&&isFinite(v);};
    if(!a||!b)return null;
    for(k in weights){
      if(!weights.hasOwnProperty(k))continue;
      w=weights[k];
      if(!(typeof w==='number'&&w>0)||!fin(a[k])||!fin(b[k]))continue;
      R=ranges&&ranges[k];
      s+=R>0?w*(1-Math.abs(a[k]-b[k])/R):w;W+=w;
    }
    return W>0?s/W:null;
  }

  /* WO-03: suggested links from weighted parameters: each room's top k above the floor, then a maximum spanning tree */
  function bimPgParamLinks(items,weights,opts){
    var o=opts||{},K=o.k>0?o.k:2,floor=typeof o.floor==='number'?o.floor:0.7,bands=o.bands||[0.9,0.8],R=[],rg={},i,j,k,P=[],keep={},par={},per={};
    for(i=0;i<(items||[]).length;i++){
      var it=items[i],has=false;
      if(!it||typeof it.id!=='string'||!it.id||!it.params)continue;
      for(k in it.params)if(it.params.hasOwnProperty(k)){has=true;break;}
      if(has)R.push(it);
    }
    R.sort(function(p,q){return p.id<q.id?-1:p.id>q.id?1:0;});
    for(k in weights){
      if(!weights.hasOwnProperty(k))continue;
      var lo=Infinity,hi=-Infinity;
      for(i=0;i<R.length;i++){var v=R[i].params[k];if(typeof v==='number'&&isFinite(v)){lo=Math.min(lo,v);hi=Math.max(hi,v);}}
      rg[k]=hi>lo?hi-lo:0;
    }
    for(i=0;i<R.length;i++)for(j=i+1;j<R.length;j++){
      var S=bimPgGower(R[i].params,R[j].params,weights,rg);
      if(S!==null)P.push({a:R[i].id,b:R[j].id,S:S,key:R[i].id+'|'+R[j].id});
    }
    P.sort(function(p,q){return q.S-p.S||(p.key<q.key?-1:p.key>q.key?1:0);});
    for(i=0;i<P.length;i++){
      if(P[i].S<floor)continue;
      [P[i].a,P[i].b].forEach(function(id){per[id]=per[id]||0;if(per[id]<K){per[id]++;keep[P[i].key]=P[i];}});
    }
    function find(x){while(par[x]!==undefined&&par[x]!==x)x=par[x];return x;}
    for(i=0;i<P.length;i++){
      var ra=find(P[i].a),rb=find(P[i].b);
      if(ra!==rb){par[ra]=rb;par[rb]=par[rb]===undefined?rb:par[rb];keep[P[i].key]=P[i];}
    }
    return Object.keys(keep).sort().map(function(key){
      var p=keep[key];
      return {a:p.a,b:p.b,kind:'desired',rel:'next',nearM:15,strength:p.S>=bands[0]?1:p.S>=bands[1]?2:3,reason:'similar parameters '+p.S.toFixed(2),status:'suggested'};
    });
  }

  /* WO-04: building-level links: one per pair of different buildings, the strongest strength met and the count */
  function bimPgCollapse(relations,buildingOf){
    var M={},i,r,A,B,t,key,s;
    for(i=0;i<(relations||[]).length;i++){
      r=relations[i];
      if(!r||r.status==='rejected')continue;
      A=buildingOf&&buildingOf[r.a];B=buildingOf&&buildingOf[r.b];
      if(typeof A!=='string'||typeof B!=='string'||!A||!B||A===B)continue;
      if(B<A){t=A;A=B;B=t;}
      key=A+'|'+B;s=typeof r.strength==='number'?r.strength:2;
      if(!M[key])M[key]={a:A,b:B,strength:s,count:0};
      M[key].strength=Math.min(M[key].strength,s);M[key].count++;
    }
    return Object.keys(M).sort().map(function(k){return M[k];});
  }

  /* WO-05: p kept inside poly, at least r in from its edges (either winding) */
  function bimPgContain(p,r,poly){
    var n=poly?poly.length:0,i,j,inside=false,a,b,dx,dy,L,t,qx,qy,d,best=Infinity,bi=-1,bq=null,area=0,nx,ny,far=true;
    if(n<3)return [p[0],p[1]];
    for(i=0,j=n-1;i<n;j=i++){
      a=poly[j];b=poly[i];
      if(((b[1]>p[1])!==(a[1]>p[1]))&&(p[0]<(a[0]-b[0])*(p[1]-b[1])/(a[1]-b[1])+b[0]))inside=!inside;
      area+=(a[0]-b[0])*(a[1]+b[1]);
    }
    for(i=0,j=n-1;i<n;j=i++){
      a=poly[j];b=poly[i];dx=b[0]-a[0];dy=b[1]-a[1];L=dx*dx+dy*dy;
      if(Math.sqrt(L)<1e-9)continue;
      t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L));
      qx=a[0]+t*dx;qy=a[1]+t*dy;d=Math.hypot(p[0]-qx,p[1]-qy);
      if(d<r)far=false;
      if(d<best){best=d;bi=i;bq=[qx,qy,dx,dy];}
    }
    if(inside&&far)return [p[0],p[1]];
    if(bi<0)return [p[0],p[1]];
    L=Math.hypot(bq[2],bq[3]);
    if(area>0){nx=-bq[3]/L;ny=bq[2]/L;}else{nx=bq[3]/L;ny=-bq[2]/L;}
    return [bq[0]+nx*r,bq[1]+ny*r];
  }

  /* WO-06: one step of the force simulation (the d3-force model): links, repulsion, the pull to the building, collision,
     then pins and containment. A new sim; nothing given is changed */
  function bimPgTick(sim){
    var O=sim.opts||{},num=function(v,d){return typeof v==='number'&&isFinite(v)?v:d;};
    var charge=num(O.charge,-5),gap=num(O.gap,0.5),pull=num(O.pull,0.05),decay=num(O.decay,0.0228),keep=num(O.keep,0.6);
    var alpha=sim.alpha*(1-decay),N=sim.nodes.map(function(n){var c={},k;for(k in n)if(n.hasOwnProperty(k))c[k]=n[k];return c;});
    var by={},deg={},i,j,a,b,dx,dy,l,s,w,bias,L=[],P=sim.parents||{},S={1:1,2:0.5,3:0.25};
    for(i=0;i<N.length;i++)by[N[i].id]=N[i];
    for(i=0;i<(sim.links||[]).length;i++){
      var lk=sim.links[i];
      if(lk&&by[lk.a]&&by[lk.b]&&lk.a!==lk.b){L.push({lk:lk,i:i});deg[lk.a]=(deg[lk.a]||0)+1;deg[lk.b]=(deg[lk.b]||0)+1;}
    }
    for(j=0;j<L.length;j++){
      a=by[L[j].lk.a];b=by[L[j].lk.b];
      dx=(b.x+b.vx)-(a.x+a.vx);dy=(b.y+b.vy)-(a.y+a.vy);
      if(dx===0&&dy===0){dx=1e-6*(L[j].i+1);dy=0;}
      l=Math.sqrt(dx*dx+dy*dy);
      s=(S.hasOwnProperty(L[j].lk.strength)?S[L[j].lk.strength]:0.5)/Math.min(deg[a.id],deg[b.id]);
      w=(l-(a.r+b.r+gap))/l*alpha*s;
      bias=deg[a.id]/(deg[a.id]+deg[b.id]);
      b.vx-=dx*w*bias;b.vy-=dy*w*bias;a.vx+=dx*w*(1-bias);a.vy+=dy*w*(1-bias);
    }
    if(charge)for(i=0;i<N.length;i++)for(j=0;j<N.length;j++){
      if(i===j)continue;
      a=N[i];b=N[j];dx=b.x-a.x;dy=b.y-a.y;
      if(dx===0&&dy===0){dx=1e-6*(j-i);dy=0;}
      l=Math.max(1,dx*dx+dy*dy);
      a.vx+=dx*charge*alpha/l;a.vy+=dy*charge*alpha/l;
    }
    function centre(q){
      var k,cx=0,cy=0;
      if(q.poly){for(k=0;k<q.poly.length;k++){cx+=q.poly[k][0];cy+=q.poly[k][1];}return [cx/q.poly.length,cy/q.poly.length];}
      return [q.cx,q.cy];
    }
    for(i=0;i<N.length;i++){
      a=N[i];
      if(!P.hasOwnProperty(a.building)||!P[a.building])continue;
      var c=centre(P[a.building]);
      a.vx+=(c[0]-a.x)*pull*alpha;a.vy+=(c[1]-a.y)*pull*alpha;
    }
    for(i=0;i<N.length;i++)for(j=i+1;j<N.length;j++){
      a=N[i];b=N[j];
      dx=(b.x+b.vx)-(a.x+a.vx);dy=(b.y+b.vy)-(a.y+a.vy);
      if(dx===0&&dy===0){dx=1e-6*(j-i);dy=0;}
      l=Math.sqrt(dx*dx+dy*dy);
      if(l>=a.r+b.r)continue;
      var ov=(a.r+b.r-l)/l,rr=a.r*a.r+b.r*b.r,f=rr>0?b.r*b.r/rr:0.5;
      a.vx-=dx*ov*f;a.vy-=dy*ov*f;b.vx+=dx*ov*(1-f);b.vy+=dy*ov*(1-f);
    }
    for(i=0;i<N.length;i++){
      a=N[i];
      if(a.fx!==null&&a.fx!==undefined){a.x=a.fx;a.y=a.fy;a.vx=0;a.vy=0;continue;}
      a.vx*=keep;a.vy*=keep;a.x+=a.vx;a.y+=a.vy;
      var q=P.hasOwnProperty(a.building)?P[a.building]:null,moved=false;
      if(q&&q.poly){var cp=bimPgContain([a.x,a.y],a.r,q.poly);moved=cp[0]!==a.x||cp[1]!==a.y;a.x=cp[0];a.y=cp[1];}
      else if(q&&typeof q.R==='number'){
        var lim=Math.max(0,q.R-a.r),ex=a.x-q.cx,ey=a.y-q.cy,e=Math.sqrt(ex*ex+ey*ey);
        if(e>lim){moved=true;if(e>0){a.x=q.cx+ex/e*lim;a.y=q.cy+ey/e*lim;}else{a.x=q.cx;a.y=q.cy;}}
      }
      if(moved){a.vx=0;a.vy=0;}
    }
    return {nodes:N,links:sim.links,parents:sim.parents,opts:sim.opts,alpha:alpha};
  }

  /* WO-07: tick until alpha is under its minimum or the limit */
  function bimPgSettle(sim,max){
    var M=max>0?Math.floor(max):300,min=sim.opts&&typeof sim.opts.alphaMin==='number'?sim.opts.alphaMin:0.001,t=0;
    while(t<M&&sim.alpha>=min){sim=bimPgTick(sim);t++;}
    return {sim:sim,ticks:t,settled:sim.alpha<min};
  }
export { bimPgCollapse, bimPgNodes, bimPgParamLinks, bimPgSettle, bimPgTick };
