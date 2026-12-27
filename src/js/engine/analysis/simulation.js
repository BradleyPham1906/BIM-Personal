import { A3D } from '../core/state.js';
import { objById } from '../core/app-util.js';
import { meshOf } from '../core/mesh-primitives.js';
import { bimObjOffset } from '../drawing/plan-mode-sketch.js';
import { bimHHMM, bimPad2, bimSunCalc, bimSunNow, bimSunNum, bimSunSettings } from '../site/sun-position.js';
import { bimTerrainTin } from '../terrain/terrain-tin.js';
import { bimTrueNorthDeg } from '../survey/survey-arithmetic.js';
import { bimTinHeightAt } from '../site/alignment-profile.js';
import { bimDsSolids, bimDsStudy, bimDsTargets } from './design-solids.js';
import { bimDesignKeepSolar } from './design-study.js';
import { bimResHolds, bimSimDrawFlow } from './results-layers.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimBldWait } from '../bim/bim-model.js';
import { toScreen } from '../io/import-entry.js';
import { paint } from '../map/terrain-3d.js';
import { saveSoon } from '../core/objects-save.js';
import { bimShadowCasters, bimShadowGround, bimShadowPoint, bimSunVector } from '../site/shadows.js';
import { bimCameraIsPlan } from '../views/saved-views.js';

  /* ================= __acad3dV143: Simulation ================= */
  var A3D_SIM={sun:null,solar:null,rain:null,busy:null};
  var BIM_SIM_RAMP=['#2c3e78','#3a64a8','#3f8fc2','#5fb7b2','#9fd28e','#e7e36b','#f7b545','#f0703a'];
  function bimSimRampCol(f){f=Math.max(0,Math.min(1,f));return BIM_SIM_RAMP[Math.min(BIM_SIM_RAMP.length-1,Math.floor(f*BIM_SIM_RAMP.length))];}
  /* the model's shape, to say when a result is out of date */
  function bimSimStamp(){
    var L=A3D.objs.filter(function(q){return !q.parking;}),s=L.length+':',i,o,m;   /* __acad3dV396: paint on the ground shades nothing */
    for(i=0;i<L.length;i++){o=L[i];m=o.mesh;s+=(m&&m.v?m.v.length:0)+(o.pos?','+o.pos.join(','):'')+(o.survey?'s'+o.survey.length+'r'+(o.rev||0):'')+';';}
    var h=0,j,k;for(i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;
    /* __acad3dV172c: where the vertices are, not only how many: a mesh reshaped with the same count changed nothing above */
    for(i=0;i<L.length;i++){m=L[i].mesh;if(!m||!m.v)continue;
      for(j=0;j<m.v.length;j++)for(k=0;k<3;k++)h=(h*31+Math.round((m.v[j][k]||0)*1000))|0;}
    return h+':'+(bimTrueNorthDeg())+':'+JSON.stringify(bimSunSettings());
  }
  function bimSimStale(r){return !!(r&&r.stamp!==bimSimStamp());}
  /* the site's day, every step minutes: [{t, sun}] with the sun up */
  function bimSimDaySteps(date,step){
    var st=bimSunSettings(),out=[],m,s;
    if(!bimSunNum(st.lat)||!bimSunNum(st.lon)||!bimSunNum(st.tz))return null;
    for(m=step/2;m<1440;m+=step){
      s=bimSunCalc(st.lat,st.lon,st.tz,date,bimHHMM(m));
      if(s&&s.elevation>0)out.push({m:m,sun:s});
    }
    return out;
  }
  /* ---- sun hours on the ground ---- */
  function bimSunHours(o){
    o=o||{};
    var st=bimSunSettings(),miss=bimSunNow().missing;
    if(miss)return {error:'Set the site '+miss.join(', ')+' first (Properties > Site > Location)'};
    var date=o.date||st.date,step=o.step||15,g=bimShadowGround(),list=bimShadowCasters(g,date),i,j,k;
    var steps=bimSimDaySteps(date,step);
    if(!steps)return {error:'The site has no place yet'};
    /* the area: the solids' plan, with room for their shadows */
    var x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity,top=g;
    for(i=0;i<list.length;i++)for(k=0;k<list[i].w.length;k++){var p=list[i].w[k];x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[2]);z1=Math.max(z1,p[2]);top=Math.max(top,p[1]);}
    if(!list.length){x0=-25;x1=25;z0=-25;z1=25;}
    var mg=o.margin!=null?o.margin:Math.min(150,Math.max(10,2*(top-g)));
    x0-=mg;x1+=mg;z0-=mg;z1+=mg;
    var cell=o.cell||Math.max(0.25,Math.max(x1-x0,z1-z0)/(o.res||120));
    var nx=Math.max(1,Math.ceil((x1-x0)/cell)),nz=Math.max(1,Math.ceil((z1-z0)/cell)),N=nx*nz;
    var lit=new Float32Array(N),roof=new Uint8Array(N),shade=new Uint8Array(N);
    function raster(a,b,c,mark,stamp){
      var minx=Math.min(a[0],b[0],c[0]),maxx=Math.max(a[0],b[0],c[0]),minz=Math.min(a[1],b[1],c[1]),maxz=Math.max(a[1],b[1],c[1]);
      var i0=Math.max(0,Math.ceil((minx-x0)/cell-0.5)),i1=Math.min(nx-1,Math.floor((maxx-x0)/cell-0.5));
      var j0=Math.max(0,Math.ceil((minz-z0)/cell-0.5)),j1=Math.min(nz-1,Math.floor((maxz-z0)/cell-0.5));
      if(i0>i1||j0>j1)return;
      var d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
      if(Math.abs(d)<1e-12)return;
      var ii,jj,px,pz,l1,l2;
      for(jj=j0;jj<=j1;jj++){pz=z0+(jj+0.5)*cell;
        for(ii=i0;ii<=i1;ii++){px=x0+(ii+0.5)*cell;
          l1=((px-a[0])*(c[1]-a[1])-(c[0]-a[0])*(pz-a[1]))/d;l2=((b[0]-a[0])*(pz-a[1])-(px-a[0])*(b[1]-a[1]))/d;
          if(l1>=-1e-9&&l2>=-1e-9&&l1+l2<=1+1e-9)mark[jj*nx+ii]=stamp;
        }}
    }
    function each(it,proj,mark,stamp){
      var sp=it.w.map(proj),f,q;
      for(k=0;k<it.f.length;k++){f=it.f[k];if(!f||f.length<3)continue;for(q=1;q+1<f.length;q++)raster(sp[f[0]],sp[f[q]],sp[f[q+1]],mark,stamp);}
    }
    for(i=0;i<list.length;i++)each(list[i],function(p){return [p[0],p[2]];},roof,1);
    for(j=0;j<steps.length;j++){
      var s=bimSunVector(steps[j].sun),stamp=(j%250)+1;
      for(i=0;i<list.length;i++)each(list[i],function(p){return bimShadowPoint(p,s,g);},shade,stamp);
      for(k=0;k<N;k++)if(shade[k]!==stamp)lit[k]+=step/60;
    }
    var lo=Infinity,hi=-Infinity,n6=0,nG=0;
    for(k=0;k<N;k++){if(roof[k])continue;nG++;if(lit[k]<lo)lo=lit[k];if(lit[k]>hi)hi=lit[k];if(lit[k]>=6-1e-9)n6++;}
    var day=steps.length*step/60;
    var r={date:date,step:step,x0:x0,z0:z0,cell:cell,nx:nx,nz:nz,hours:lit,roof:roof,day:day,min:nG?lo:0,max:nG?hi:0,
      sixPlus:nG?n6/nG:0,ground:g,casters:list.length,steps:steps.length,stamp:bimSimStamp()};
    return r;
  }
  /* ---- clear-sky solar on surfaces ---- */
  var BIM_SOLAR_CONST=1361;
  function bimSolarAirMass(el){
    var z=90-el;
    return 1/(Math.cos(z*Math.PI/180)+0.50572*Math.pow(96.07995-z,-1.6364));
  }
  function bimSolarDNI(el){return el>0?BIM_SOLAR_CONST*Math.pow(0.7,Math.pow(bimSolarAirMass(el),0.678)):0;}
  /* the year's sun: the 21st of each month, every half hour, weighted by the days in that month */
  function bimSolarYear(year){
    var st=bimSunSettings(),out=[],mo,m,s,dm=[31,28,31,30,31,30,31,31,30,31,30,31];
    if(!bimSunNum(st.lat)||!bimSunNum(st.lon)||!bimSunNum(st.tz))return null;
    year=year||parseInt(String(st.date).slice(0,4),10)||new Date().getFullYear();
    if((year%4===0&&year%100!==0)||year%400===0)dm[1]=29;
    for(mo=0;mo<12;mo++)for(m=15;m<1440;m+=30){
      s=bimSunCalc(st.lat,st.lon,st.tz,year+'-'+bimPad2(mo+1)+'-21',bimHHMM(m));
      if(s&&s.elevation>0)out.push({sun:s,v:bimSunVector(s),dni:bimSolarDNI(s.elevation),w:dm[mo]*0.5});
    }
    return out;
  }
  /* the faces of the solids, in the world: centre, unit normal, area */
  function bimSolarFaces(o){
    var m=meshOf(o),q=bimObjOffset(o),out=[],i,j,f,nx,ny,nz,cx,cy,cz,a,b,L;
    if(!m||!m.f)return out;
    for(i=0;i<m.f.length;i++){
      f=m.f[i];if(!f||f.length<3)continue;
      nx=ny=nz=cx=cy=cz=0;
      for(j=0;j<f.length;j++){
        a=m.v[f[j]];b=m.v[f[(j+1)%f.length]];
        nx+=(a[1]-b[1])*(a[2]+b[2]);ny+=(a[2]-b[2])*(a[0]+b[0]);nz+=(a[0]-b[0])*(a[1]+b[1]);
        cx+=a[0];cy+=a[1];cz+=a[2];
      }
      L=Math.sqrt(nx*nx+ny*ny+nz*nz);if(L<1e-9)continue;
      out.push({c:[cx/f.length+q[0],cy/f.length+q[1],cz/f.length+q[2]],n:[nx/L,ny/L,nz/L],area:L/2,i:i});   /* __acad3dV172c: i, the face */
    }
    return out;
  }
  /* every solid's world triangles, with its box, for the shading rays */
  function bimSolarOccluders(list){
    var out=[],i,k,o,m,q,w,b,f,j,S=list||bimDsSolids();   /* __acad3dV366: the building as its blocks (design-solids.js) */
    for(i=0;i<S.length;i++){
      o=S[i];m=meshOf(o);
      q=bimObjOffset(o);w=m.v.map(function(p){return [p[0]+q[0],p[1]+q[1],p[2]+q[2]];});
      b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
      for(k=0;k<w.length;k++)for(j=0;j<3;j++){b[j]=Math.min(b[j],w[k][j]);b[j+3]=Math.max(b[j+3],w[k][j]);}
      var T=[];
      for(k=0;k<m.f.length;k++){f=m.f[k];if(!f||f.length<3)continue;for(j=1;j+1<f.length;j++)T.push([w[f[0]],w[f[j]],w[f[j+1]]]);}
      out.push({id:o.id,box:b,tris:T});
    }
    return out;
  }
  function bimRayBox(o,d,b){
    var t0=0,t1=Infinity,k,inv,a,c;
    for(k=0;k<3;k++){
      if(Math.abs(d[k])<1e-12){if(o[k]<b[k]||o[k]>b[k+3])return false;continue;}
      inv=1/d[k];a=(b[k]-o[k])*inv;c=(b[k+3]-o[k])*inv;
      if(a>c){var tt=a;a=c;c=tt;}
      t0=Math.max(t0,a);t1=Math.min(t1,c);if(t0>t1)return false;
    }
    return true;
  }
  /* Moller-Trumbore: does the ray from o along d meet the triangle, ahead of o? */
  function bimRayTri(o,d,T){
    var e1=[T[1][0]-T[0][0],T[1][1]-T[0][1],T[1][2]-T[0][2]],e2=[T[2][0]-T[0][0],T[2][1]-T[0][1],T[2][2]-T[0][2]];
    var p=[d[1]*e2[2]-d[2]*e2[1],d[2]*e2[0]-d[0]*e2[2],d[0]*e2[1]-d[1]*e2[0]],det=e1[0]*p[0]+e1[1]*p[1]+e1[2]*p[2];
    if(Math.abs(det)<1e-12)return false;
    var inv=1/det,s=[o[0]-T[0][0],o[1]-T[0][1],o[2]-T[0][2]],u=(s[0]*p[0]+s[1]*p[1]+s[2]*p[2])*inv;
    if(u<0||u>1)return false;
    var qv=[s[1]*e1[2]-s[2]*e1[1],s[2]*e1[0]-s[0]*e1[2],s[0]*e1[1]-s[1]*e1[0]],v=(d[0]*qv[0]+d[1]*qv[1]+d[2]*qv[2])*inv;
    if(v<0||u+v>1)return false;
    return (e2[0]*qv[0]+e2[1]*qv[1]+e2[2]*qv[2])*inv>1e-6;
  }
  function bimRayBlocked(o,d,occ){
    var i,k;
    for(i=0;i<occ.length;i++){
      if(!bimRayBox(o,d,occ[i].box))continue;
      for(k=0;k<occ[i].tris.length;k++)if(bimRayTri(o,d,occ[i].tris[k]))return true;
    }
    return false;
  }
  /* one face's year: kWh/m2, beam and sky, the sun's steps seen */
  function bimSolarFace(fc,yr,occ,noShade){
    var beam=0,sky=0,seen=0,i,s,c,o,sv=(1+fc.n[1])/2;
    o=[fc.c[0]+fc.n[0]*0.01,fc.c[1]+fc.n[1]*0.01,fc.c[2]+fc.n[2]*0.01];
    for(i=0;i<yr.length;i++){
      s=yr[i];
      sky+=0.1*s.dni*sv*s.w;
      c=fc.n[0]*s.v[0]+fc.n[1]*s.v[1]+fc.n[2]*s.v[2];
      if(c<=0)continue;
      if(!noShade&&bimRayBlocked(o,s.v,occ))continue;
      beam+=s.dni*c*s.w;seen++;
    }
    return {beam:beam/1000,sky:sky/1000,total:(beam+sky)/1000,seen:seen};
  }
  function bimSolarTargets(ids){return bimDsTargets(ids);}
  /* one cell's year added to its solid's sums */
  function bimSolarAdd(r,fc,yr,occ,noShade){
    var e=bimSolarFace(fc,yr,occ,noShade);
    r[fc.k].area+=fc.area;r[fc.k].kwh+=e.total*fc.area;
    r.faces.push({k:fc.k,c:fc.c,n:fc.n,area:fc.area,kwhm2:e.total,beam:e.beam,sky:e.sky});
  }
  /* SOLAR: in slices, so the page stays alive; resolves with the result. __acad3dV366: on cells of about 3 m, those another
     solid covers left out, and the design's totals kept (design-study.js) */
  function bimSolarRun(opts){
    opts=opts||{};
    var miss=bimSunNow().missing,w;
    if(miss)return Promise.resolve({error:'Set the site '+miss.join(', ')+' first (Properties > Site > Location)'});
    if(A3D_SIM.busy)return Promise.resolve({error:'A simulation is already running'});
    w=opts.waited?null:bimBldWait();
    if(w)return w.then(function(){return bimSolarRun({ids:opts.ids,noShade:opts.noShade,year:opts.year,waited:true});});
    var yr=bimSolarYear(opts.year),D=bimDsStudy(opts.ids||(A3D.selSet&&A3D.selSet.length?A3D.selSet:null)),T=D.T;
    if(!T.length)return Promise.resolve({error:'There are no buildings or solids to put the sun on'});
    var occ=bimSolarOccluders(),res={},i=0,c=0,t0=Date.now(),stamp=bimSimStamp();
    T.forEach(function(t){res[t.o.id]={roof:{area:0,kwh:0},facade:{area:0,kwh:0},faces:[]};});
    A3D_SIM.busy='solar';
    return new Promise(function(done){
      function slice(){
        var until=Date.now()+40;
        try{
          while(i<T.length&&Date.now()<until){
            if(c<T[i].cells.length)bimSolarAdd(res[T[i].o.id],T[i].cells[c++],yr,occ,!!opts.noShade);else{i++;c=0;}
          }
        }catch(eS){A3D_SIM.busy=null;console.warn('[BIM] solar',eS);done({error:'The solar simulation failed - see the console'});return;}
        if(i<T.length){setTimeout(slice,0);return;}
        A3D_SIM.busy=null;
        var best=null,sumA=0,sumK=0;
        A3D.objs.forEach(function(o){if(o.solar&&(o.made||(o.bim&&o.bim.building)))delete o.solar;});   /* never counted beside the building */
        T.forEach(function(t){
          var o=t.o,R=res[o.id];
          ['roof','facade'].forEach(function(k){R[k].kwhm2=R[k].area?R[k].kwh/R[k].area:null;});
          if(!o.bld&&!(o.bim&&o.bim.building))o.solar={roof:R.roof.kwhm2===null?null:Math.round(R.roof.kwhm2),facade:R.facade.kwhm2===null?null:Math.round(R.facade.kwhm2),
            roofKwh:Math.round(R.roof.kwh),computed:new Date().toISOString().slice(0,10),shaded:!opts.noShade};
          if(R.roof.area){sumA+=R.roof.area;sumK+=R.roof.kwh;if(!best||R.roof.kwhm2>best.v)best={id:o.id,v:R.roof.kwhm2};}
        });
        A3D_SIM.solar={objects:res,count:T.length,steps:yr.length,roofMean:sumA?sumK/sumA:null,best:best,ms:Date.now()-t0,stamp:stamp,shaded:!opts.noShade,
          cells:D.count,size:D.cut.own,by:D.by};
        if(!opts.noShade)bimDesignKeepSolar(T,A3D_SIM.solar);
        saveSoon();refreshProps();paint();
        done(A3D_SIM.solar);
      }
      setTimeout(slice,0);
    });
  }
  /* ---- rain on a terrain ---- */
  function bimRainHeap(){
    var a=[];
    return {size:function(){return a.length;},
      push:function(x){a.push(x);var i=a.length-1;while(i>0){var p=(i-1)>>1;if(a[p][0]<=x[0])break;a[i]=a[p];i=p;}a[i]=x;},
      pop:function(){var top=a[0],x=a.pop(),i=0,n=a.length;if(n){while(true){var l=2*i+1,r=l+1,m=i,mv=x[0];
        if(l<n&&a[l][0]<mv){m=l;mv=a[l][0];}if(r<n&&a[r][0]<mv){m=r;}if(m===i)break;a[i]=a[m];i=m;}a[i]=x;}return top;}};
  }
  function bimRainTerrain(id){
    var o=id?objById(id):objById(A3D.sel);
    if(o&&o.t==='terrain'&&o.survey)return o;
    for(var i=0;i<A3D.objs.length;i++)if(A3D.objs[i].t==='terrain'&&A3D.objs[i].survey)return A3D.objs[i];
    return null;
  }
  function bimRainFlow(id,opts){
    opts=opts||{};
    var ter=bimRainTerrain(id);
    if(!ter)return {error:'There is no terrain surface: make one with SURVEY, or get the site context'};
    var tin=bimTerrainTin(ter);
    if(!tin||!tin.tris||!tin.tris.length)return {error:ter.name+' has no triangles'};
    var x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity,i,j,k;
    for(i=0;i<tin.P.length;i++){x0=Math.min(x0,tin.P[i][0]);x1=Math.max(x1,tin.P[i][0]);z0=Math.min(z0,tin.P[i][1]);z1=Math.max(z1,tin.P[i][1]);}
    var cell=opts.cell||Math.max(0.25,Math.max(x1-x0,z1-z0)/(opts.res||120));
    var nx=Math.max(2,Math.floor((x1-x0)/cell)),nz=Math.max(2,Math.floor((z1-z0)/cell)),N=nx*nz;
    var H=new Float64Array(N),F=new Float64Array(N),ok=new Uint8Array(N),dir=new Int32Array(N),acc=new Float64Array(N),done=new Uint8Array(N);
    /* the surface, cell by cell (a triangle walk would be faster; the grid is small) */
    for(j=0;j<nz;j++)for(i=0;i<nx;i++){
      var h=bimTinHeightAt(tin,x0+(i+0.5)*cell,z0+(j+0.5)*cell);
      k=j*nx+i;if(h!==null&&isFinite(h)){H[k]=h;ok[k]=1;}
    }
    var DX=[1,1,0,-1,-1,-1,0,1],DZ=[0,1,1,1,0,-1,-1,-1],DL=[1,Math.SQRT2,1,Math.SQRT2,1,Math.SQRT2,1,Math.SQRT2];
    function edge(i,j){
      if(i===0||j===0||i===nx-1||j===nz-1)return true;
      for(var d=0;d<8;d++){var a=i+DX[d],b=j+DZ[d];if(!ok[b*nx+a])return true;}
      return false;
    }
    /* Priority-Flood: from the edge inward, each cell raised to the lowest spill height around it */
    var Q=bimRainHeap(),eps=opts.eps!=null?opts.eps:1e-5,ord=[];
    for(j=0;j<nz;j++)for(i=0;i<nx;i++){k=j*nx+i;if(ok[k]&&edge(i,j)){F[k]=H[k];done[k]=1;dir[k]=-1;Q.push([F[k],k]);}}
    while(Q.size()){
      var e=Q.pop(),c=e[1],ci=c%nx,cj=(c-ci)/nx;
      ord.push(c);
      for(var d=0;d<8;d++){
        var a=ci+DX[d],b=cj+DZ[d];
        if(a<0||b<0||a>=nx||b>=nz)continue;
        var nk=b*nx+a;
        if(!ok[nk]||done[nk])continue;
        done[nk]=1;
        F[nk]=Math.max(H[nk],F[c]+eps*DL[d]);
        dir[nk]=(d+4)%8;   /* toward the cell it was reached from: downhill on the filled surface */
        Q.push([F[nk],nk]);
      }
    }
    /* D8 on the filled surface where it falls; inside a pond, the way the flood came */
    for(k=0;k<N;k++){
      if(!ok[k]||dir[k]===-1)continue;
      var ki=k%nx,kj=(k-ki)/nx,best=-1,bs=0;
      for(d=0;d<8;d++){
        a=ki+DX[d];b=kj+DZ[d];if(a<0||b<0||a>=nx||b>=nz)continue;var q=b*nx+a;if(!ok[q])continue;
        var sl=(F[k]-F[q])/(DL[d]*cell);if(sl>bs+1e-12&&F[k]-H[k]<1e-3){bs=sl;best=d;}
      }
      if(best>=0)dir[k]=best;
    }
    /* accumulation, highest first: each cell's rain (one cell's worth) passed downstream */
    for(k=0;k<N;k++)if(ok[k])acc[k]=1;
    ord.sort(function(p,q){return F[q]-F[p];});
    for(i=0;i<ord.length;i++){
      k=ord[i];if(dir[k]<0)continue;
      var ii=k%nx,jj=(k-ii)/nx,t2=(jj+DZ[dir[k]])*nx+ii+DX[dir[k]];
      if(ok[t2])acc[t2]+=acc[k];
    }
    /* ponds: cells under water deeper than the threshold, joined into pools */
    var pmin=opts.pondMin!=null?opts.pondMin:0.02,pid=new Int32Array(N),ponds=[],stack;
    for(k=0;k<N;k++){
      if(!ok[k]||pid[k]||F[k]-H[k]<pmin)continue;
      var pool={cells:0,volume:0,depth:0,level:-Infinity,low:null};
      stack=[k];pid[k]=ponds.length+1;
      while(stack.length){
        var u=stack.pop(),ui=u%nx,uj=(u-ui)/nx,dd=F[u]-H[u];
        pool.cells++;pool.volume+=dd*cell*cell;if(dd>pool.depth){pool.depth=dd;pool.low=[x0+(ui+0.5)*cell,z0+(uj+0.5)*cell];}
        pool.level=Math.max(pool.level,F[u]);
        for(d=0;d<8;d++){a=ui+DX[d];b=uj+DZ[d];if(a<0||b<0||a>=nx||b>=nz)continue;var v=b*nx+a;
          if(ok[v]&&!pid[v]&&F[v]-H[v]>=pmin){pid[v]=ponds.length+1;stack.push(v);}}
      }
      pool.area=pool.cells*cell*cell;
      ponds.push(pool);
    }
    ponds.sort(function(p,q){return q.volume-p.volume;});
    /* flow lines: cells draining at least the threshold's area */
    var nOk=0;for(k=0;k<N;k++)if(ok[k])nOk++;
    var thr=opts.streamCells||Math.max(8,Math.round(nOk*0.01)),segs=[],outlets=0,maxAcc=0;
    for(k=0;k<N;k++){
      if(!ok[k])continue;
      if(acc[k]>maxAcc)maxAcc=acc[k];
      if(dir[k]===-1&&acc[k]>=thr)outlets++;
      if(acc[k]<thr||dir[k]<0)continue;
      var si=k%nx,sj=(k-si)/nx;
      segs.push([x0+(si+0.5)*cell,z0+(sj+0.5)*cell,x0+(si+DX[dir[k]]+0.5)*cell,z0+(sj+DZ[dir[k]]+0.5)*cell,acc[k]]);
    }
    var vol=0;ponds.forEach(function(p){vol+=p.volume;});
    return {terrain:ter.id,name:ter.name,x0:x0,z0:z0,cell:cell,nx:nx,nz:nz,ok:ok,H:H,F:F,acc:acc,dir:dir,pid:pid,
      ponds:ponds,pondVolume:vol,segs:segs,threshold:thr,outlets:outlets,maxAcc:maxAcc,cells:nOk,stamp:bimSimStamp()};
  }
  /* ---- drawing over the plan ---- */
  function bimSimGridImage(r,colOf){
    var c=document.createElement('canvas');c.width=r.nx;c.height=r.nz;
    var x=c.getContext('2d'),im=x.createImageData(r.nx,r.nz),k,col,d=im.data;
    for(k=0;k<r.nx*r.nz;k++){
      col=colOf(k);if(!col)continue;
      d[k*4]=parseInt(col.slice(1,3),16);d[k*4+1]=parseInt(col.slice(3,5),16);d[k*4+2]=parseInt(col.slice(5,7),16);d[k*4+3]=col.length>7?parseInt(col.slice(7,9),16):255;
    }
    x.putImageData(im,0,0);
    return c;
  }
  function bimSimDrawGrid(ctx,V,W,H,r,img,y,alpha){
    var p0=toScreen([r.x0,y,r.z0],V,W,H),p1=toScreen([r.x0+r.nx*r.cell,y,r.z0],V,W,H),p2=toScreen([r.x0,y,r.z0+r.nz*r.cell],V,W,H);
    if(!p0||!p1||!p2)return;
    ctx.save();
    ctx.globalAlpha=alpha;
    ctx.imageSmoothingEnabled=false;
    ctx.transform((p1[0]-p0[0])/r.nx,(p1[1]-p0[1])/r.nx,(p2[0]-p0[0])/r.nz,(p2[1]-p0[1])/r.nz,p0[0],p0[1]);
    ctx.drawImage(img,0,0);
    ctx.restore();
  }
  function drawSimOverlays(ctx,V,W,H){
    if(!bimCameraIsPlan())return;
    try{
      var s=A3D_SIM.sun;
      if(s&&s.show!==false&&!bimResHolds(s)){   /* __acad3dV148: a run kept as a layer is drawn as the layer */
        if(!s.img)s.img=bimSimGridImage(s,function(k){return s.roof[k]?null:bimSimRampCol(s.day?s.hours[k]/s.day:0);});
        bimSimDrawGrid(ctx,V,W,H,s,s.img,s.ground,0.55);
      }
      var r=A3D_SIM.rain;
      if(r&&r.show!==false&&!bimResHolds(r)){
        if(!r.img)r.img=bimSimGridImage(r,function(k){return r.pid[k]?'#2f7fe0c0':null;});
        bimSimDrawGrid(ctx,V,W,H,r,r.img,0,0.9);
        bimSimDrawFlow(ctx,V,W,H,r.segs,r.maxAcc,1);   /* __acad3dV148: shared with the rain's layers */
      }
    }catch(eD){console.warn('[BIM] simulation overlay',eD);}
  }
export {
  A3D_SIM, BIM_SIM_RAMP, bimRainFlow, bimRainHeap, bimRainTerrain, bimRayBlocked, bimSimDrawGrid,
  bimSimGridImage, bimSimStale, bimSimStamp, bimSolarFaces, bimSolarOccluders, bimSolarRun, bimSolarTargets,
  bimSolarYear, bimSunHours, drawSimOverlays
};
