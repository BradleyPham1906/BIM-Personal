import { bimGeoDatums } from '../standards/registry.js';
import {
  bimLandGround, bimLandHa, bimLandNone, bimLandPct, bimLandRings
} from '../site-analysis/land-water.js';
import { bimMapOrigin, bimModelToGeo } from './map-tiles.js';
import { A3D_CTX } from './site-context.js';
import { bimCogRead, bimDatumShift, bimGeoidAt, bimGeoidFetch, bimProjectDatum } from './cog-datum.js';
import { bimUtmFwd, bimUtmInv, bimUtmZone } from './cityjson.js';


  /* ===== __acad3dV202c: the surface model (docs/work-orders/v202/SPEC.md, part C) =====
     GEM-15's 15 m DSM (with its 5th, 50th, 95th percentiles and spread) and DTM, levelled to the local ground,
     and the heights of buildings and trees from them where nothing better gives one. */
  /* WO-24: the GEM-15 cell holding lon, lat: {group, cell, dsm, dtm}, the two COGs' addresses; null outside
     61 S to 84 N or off the globe */
  /* audit 2026-12-08: a number only (isFinite(null) is true, so null passed as 0) */
  function bimGemNum(v){return typeof v==='number'&&isFinite(v);}
  function bimGemCell(lon,lat){
  if(!bimGemNum(lon)||!bimGemNum(lat)||lat<-61||lat>=84||lon<-180||lon>=180)return null;
  var x=Math.floor(lon),y=Math.floor(lat),gx=Math.floor(lon/10)*10,gy=Math.floor(lat/10)*10;
  var s=function(v){return v<0?'m'+(-v):'p'+v;};
  var c=function(v){return v<0?'m'+(-v):''+v;};
  var group=s(gy)+'_'+s(gx),cell='w'+c(x)+'s'+c(y);
  return{group:group,cell:cell,dsm:'https://storage.googleapis.com/climate-and-sustainability/gem-15/'+group+'/'+cell+'/dsm/zall/mosaic.tif',dtm:'https://storage.googleapis.com/climate-and-sustainability/gem-15/'+group+'/'+cell+'/dtm/zall/mosaic.tif'};
  }
  /* WO-25: GEM-15's DTM levelled to a local ground: the median of ref - dtm over open cells (|dsm - dtm| <= 1 m
     and std <= 1 m), as {offset, n, mad}; null under five open cells */
  function bimSurfaceOffset(pairs){
  if(!pairs)return null;
  var ok=bimGemNum,kept=[],i,p;for(i=0;i<pairs.length;i++){p=pairs[i];if(!p)continue;
    if(!ok(p.ref)||!ok(p.dtm)||!ok(p.dsm)||!ok(p.std))continue;
    if(Math.abs(p.dsm-p.dtm)>1||p.std>1)continue;
    kept.push(p.ref-p.dtm);
  }
  if(kept.length<5)return null;
  kept.sort(function(a,b){return a-b;});
  var n=kept.length,m=Math.floor(n/2);
  var offset=n%2?kept[m]:(kept[m-1]+kept[m])/2;
  var devs=[];for(i=0;i<n;i++)devs.push(Math.abs(kept[i]-offset));
  devs.sort(function(a,b){return a-b;});
  var mad=n%2?devs[m]:(devs[m-1]+devs[m])/2;
  return{offset:Math.round(offset*100)/100,n:n,mad:Math.round(mad*100)/100};
  }
  /* WO-26: a footprint's height from GEM-15: the median of its cells' p95 less the ground, as {h, n, spread,
     from:'gem15'}; null under three cells, under 2 m, or without ground */
  function bimFootprintHeight(cells,ground){
  if(!cells||!bimGemNum(ground))return null;
  var vals=[],i;for(i=0;i<cells.length;i++){if(cells[i]&&bimGemNum(cells[i].p95))vals.push(cells[i].p95);}
  if(vals.length<3)return null;
  vals.sort(function(a,b){return a-b;});
  var n=vals.length,m=Math.floor(n/2);
  var med=n%2?vals[m]:(vals[m-1]+vals[m])/2;
  var h=Math.round((med-ground)*10)/10;
  if(h<2)return null;
  var devs=[];for(i=0;i<n;i++)devs.push(Math.abs(vals[i]-med));
  devs.sort(function(a,b){return a-b;});
  var spread=n%2?devs[m]:(devs[m-1]+devs[m])/2;
  return{h:h,n:n,spread:Math.round(spread*10)/10,from:'gem15'};
  }
  /* ---- WO-29 (Claude): GEM-15 fetched over the area, moved to the project's datum, levelled, sampled ---- */
  var BIM_GEM_CREDIT='GEM-15: This dataset is produced by Google (CC BY 4.0)';
  var BIM_GEOID_CREDIT='Geoid grids: NOAA NGS (GEOID18), NGA (EGM96, EGM2008), via PROJ';
  var BIM_GEM_TALL=15;   /* storeys: a building OpenStreetMap gives more keeps its levels (GEM-15 misses tall ones) */
  var BIM_GEM_TREE_STD=1;   /* a tree cell: spread over 1 m */
  /* the GEM-15 cells an area {w, s, e, n} touches, each once */
  function bimGemCells(area){
    var out=[],seen={},i,c,P=[[area.w,area.s],[area.e,area.s],[area.w,area.n],[area.e,area.n]];
    for(i=0;i<P.length;i++){c=bimGemCell(P[i][0],P[i][1]);if(c&&!seen[c.cell]){seen[c.cell]=1;c.lon0=Math.floor(P[i][0]);c.lat0=Math.floor(P[i][1]);out.push(c);}}
    return out;
  }
  /* the box in a zone's eastings and northings that holds an area */
  function bimGemUtmBox(area,zone,south){
    var P=[[area.w,area.s],[area.e,area.s],[area.w,area.n],[area.e,area.n]],b=[Infinity,Infinity,-Infinity,-Infinity],i,q;
    for(i=0;i<4;i++){q=bimUtmFwd(P[i][0],P[i][1],zone,south);b[0]=Math.min(b[0],q[0]);b[1]=Math.min(b[1],q[1]);b[2]=Math.max(b[2],q[0]);b[3]=Math.max(b[3],q[1]);}
    return b;
  }
  /* GEM-15 over an area: each cell's DTM and five DSM bands (mean, p5, p50, p95, std), the heights moved from EGM96
     to the project's datum by the geoids at the area's middle. {ok, tiles, shift, to, err} */
  function bimGemFetch(area){
    var cells=bimGemCells(area),mid=[(area.w+area.e)/2,(area.s+area.n)/2],to=bimProjectDatum(mid[1],mid[0]);
    if(!cells.length)return Promise.resolve({ok:false,err:'outside GEM-15 (61 S to 84 N)'});
    var reads=cells.map(function(c){
      var zone=bimUtmZone(c.lon0+0.5),south=c.lat0<0,box=bimGemUtmBox(area,zone,south);
      return Promise.all([bimCogRead(c.dtm,box,[0],1),bimCogRead(c.dsm,box,[0,1,2,3,4],1)]).then(function(r){
        if(!r[0].ok||!r[1].ok)return {ok:false,err:(r[0].err||r[1].err)};
        return {ok:true,cell:c.cell,zone:zone,south:south,grid:r[0].grid,dtm:r[0].bands[0],mean:r[1].bands[0],p5:r[1].bands[1],p50:r[1].bands[2],p95:r[1].bands[3],std:r[1].bands[4]};
      });
    });
    var ga={w:mid[0]-0.01,s:mid[1]-0.01,e:mid[0]+0.01,n:mid[1]+0.01};
    var pN=to==='egm96'?Promise.resolve([{ok:true}]):Promise.all([bimGeoidFetch('egm96',ga),bimGeoidFetch(to,ga)]);
    return Promise.all([Promise.all(reads),pN]).then(function(r){
      var T=r[0].filter(function(t){return t.ok;}),shift=0,N={};
      if(!T.length)return {ok:false,err:r[0][0].err||'no GEM-15 data'};
      if(to!=='egm96'){
        if(!r[1][0].ok||!r[1][1].ok)return {ok:false,err:'the geoid grids could not be read, so GEM-15 cannot be moved to '+to};
        N.egm96=bimGeoidAt(r[1][0].grid,mid[0],mid[1]);N[to]=bimGeoidAt(r[1][1].grid,mid[0],mid[1]);
        shift=bimDatumShift(0,'egm96',to,N);
        if(!bimGemNum(shift))return {ok:false,err:'the geoids are not known here'};
      }
      return {ok:true,tiles:T,shift:Math.round(shift*1000)/1000,from:'egm96',to:to,offset:0,level:null};
    },function(e){return {ok:false,err:String(e&&e.message||e)};});
  }
  /* each node of the fetched tiles: fn(lon, lat, tile, index); stride thins a big read */
  function bimGemEach(G,fn,stride){
    var t,i,j,k,g,ll,st=stride>1?Math.floor(stride):1;
    for(t=0;t<G.tiles.length;t++){
      g=G.tiles[t].grid;
      for(j=0;j<g.h;j+=st)for(i=0;i<g.w;i+=st){
        k=j*g.w+i;ll=bimUtmInv(g.x0+i*g.dx,g.y0+j*g.dy,G.tiles[t].zone,G.tiles[t].south);
        fn(ll[0],ll[1],G.tiles[t],k);
      }
    }
  }
  /* a node's values on the project's datum, levelled: {dtm, dsm, p95, std} */
  function bimGemAt(G,T,k){
    var d=G.shift+(G.offset||0);
    return {dtm:T.dtm[k]+d,dsm:T.mean[k]+d,p95:T.p95[k]+d,std:T.std[k]};
  }
  /* the nearest node to a point, or null */
  function bimGemSample(G,lon,lat){
    var t,T,g,q,i,j;
    if(!G||!G.ok)return null;
    for(t=0;t<G.tiles.length;t++){
      T=G.tiles[t];g=T.grid;q=bimUtmFwd(lon,lat,T.zone,T.south);
      i=Math.round((q[0]-g.x0)/g.dx);j=Math.round((q[1]-g.y0)/g.dy);
      if(i>=0&&j>=0&&i<g.w&&j<g.h)return bimGemAt(G,T,j*g.w+i);
    }
    return null;
  }
  /* levelled to a local ground: refAt(lon, lat) gives it, on the project's datum; G.offset and G.level set */
  function bimGemLevel(G,refAt){
    var pairs=[],n=0;
    if(!G||!G.ok)return null;
    G.tiles.forEach(function(T){n+=T.grid.w*T.grid.h;});
    bimGemEach(G,function(lon,lat,T,k){
      var v=bimGemAt({shift:G.shift,offset:0},T,k),r=refAt(lon,lat);
      pairs.push({ref:r,dtm:v.dtm,dsm:v.dsm,std:v.std});
    },Math.max(1,Math.ceil(Math.sqrt(n/4000))));
    var L=bimSurfaceOffset(pairs);
    G.level=L;G.offset=L?L.offset:0;
    return L;
  }
  function bimGemInRing(x,y,R){
    var inside=false,i,j;
    for(i=0,j=R.length-1;i<R.length;j=i++){
      if(((R[i][1]>y)!==(R[j][1]>y))&&(x<(R[j][0]-R[i][0])*(y-R[i][1])/(R[j][1]-R[i][1])+R[i][0]))inside=!inside;
    }
    return inside;
  }
  /* a footprint's height from GEM-15 (ring in longitudes and latitudes): bimFootprintHeight over its nodes, the
     ground the median of their levelled DTM */
  function bimGemFootprint(G,ring){
    var cells=[],gr=[],b=[Infinity,Infinity,-Infinity,-Infinity],i;
    if(!G||!G.ok||!ring||ring.length<3)return null;
    for(i=0;i<ring.length;i++){b[0]=Math.min(b[0],ring[i][0]);b[1]=Math.min(b[1],ring[i][1]);b[2]=Math.max(b[2],ring[i][0]);b[3]=Math.max(b[3],ring[i][1]);}
    G.tiles.forEach(function(T){
      var g=T.grid,q0=bimUtmFwd(b[0],b[1],T.zone,T.south),q1=bimUtmFwd(b[2],b[3],T.zone,T.south),q2=bimUtmFwd(b[0],b[3],T.zone,T.south),q3=bimUtmFwd(b[2],b[1],T.zone,T.south);
      var e0=Math.min(q0[0],q2[0]),e1=Math.max(q1[0],q3[0]),n0=Math.min(q0[1],q3[1]),n1=Math.max(q1[1],q2[1]);
      var i0=Math.max(0,Math.floor((e0-g.x0)/g.dx)),i1=Math.min(g.w-1,Math.ceil((e1-g.x0)/g.dx)),j0=Math.max(0,Math.floor((n1-g.y0)/g.dy)),j1=Math.min(g.h-1,Math.ceil((n0-g.y0)/g.dy)),ii,jj,k,ll,v;
      for(jj=j0;jj<=j1;jj++)for(ii=i0;ii<=i1;ii++){
        ll=bimUtmInv(g.x0+ii*g.dx,g.y0+jj*g.dy,T.zone,T.south);
        if(!bimGemInRing(ll[0],ll[1],ring))continue;
        k=jj*g.w+ii;v=bimGemAt(G,T,k);
        if(bimGemNum(v.p95))cells.push({p95:v.p95});
        if(bimGemNum(v.dtm))gr.push(v.dtm);
      }
    });
    if(!gr.length)return null;
    gr.sort(function(x,y){return x-y;});
    var m=Math.floor(gr.length/2),ground=gr.length%2?gr[m]:(gr[m-1]+gr[m])/2;
    return bimFootprintHeight(cells,ground);
  }
  /* the toast's words for GEM-15 */
  function bimGemToastText(G,nb,nt){
    if(!G)return '';
    if(!G.ok)return 'GEM-15 not read ('+G.err+')';
    var D=bimGeoDatums(),s=[];
    if(G.to!=='egm96')s.push('GEM-15 moved from EGM96 to '+((D[G.to]&&D[G.to].name)||G.to)+' ('+(G.shift>=0?'+':'')+G.shift.toFixed(2)+' m here)');
    s.push(G.level?'levelled to 3DEP by '+(G.level.offset>=0?'+':'')+G.level.offset.toFixed(2)+' m over '+G.level.n+' open cells':'GEM-15 not levelled');
    if(nb)s.push(nb+' building height'+(nb===1?'':'s')+' from GEM-15');
    if(nt)s.push(nt+' tree height'+(nt===1?'':'s')+' from GEM-15');
    return s.join('; ');
  }
  /* ---- WO-30 (Claude): Analyze's Surface and canopy layer: the height above the ground, and the spread ---- */
  var BIM_CANOPY=[[2,'Under 2 m','the ground, paving, water','#d8d2c4'],[10,'2 to 10 m','low buildings, small trees','#c2b0e0'],
    [25,'10 to 25 m','mid-rise buildings, tall trees','#9a7fcf'],[60,'25 to 60 m','high-rise','#7052b0'],[1e9,'Over 60 m','towers','#4a3285']];
  var BIM_CANOPY_ROUGH='#ff9f43';
  function bimCanopyClass(h){var i;if(!bimGemNum(h))return -1;for(i=0;i<BIM_CANOPY.length;i++)if(h<BIM_CANOPY[i][0])return i;return BIM_CANOPY.length-1;}
  function bimDgCanopyRun(S){
    var G=A3D_CTX.gem,D=bimLandGround(S),org=bimMapOrigin();
    if(!G||!G.ok)return {E:[],run:{note:'No surface model yet: Get Context with Surface (GEM-15) ticked fetches it'}};
    if(!D||!org)return bimLandNone();
    var N=D.nx*D.nz,cls=new Int8Array(N),rough=new Uint8Array(N),cnt=[0,0,0,0,0],nR=0,tot=0,i,j,k,ll,v,E=[],a2=D.cell*D.cell;
    for(j=0;j<D.nz;j++)for(i=0;i<D.nx;i++){
      k=j*D.nx+i;cls[k]=-1;
      ll=bimModelToGeo(D.x0+i*D.cell,D.z0+j*D.cell,org);v=ll?bimGemSample(G,ll[0],ll[1]):null;
      if(!v)continue;
      cls[k]=bimCanopyClass(v.p95-v.dtm);if(cls[k]<0)continue;
      cnt[cls[k]]++;tot++;
      if(bimGemNum(v.std)&&v.std>BIM_GEM_TREE_STD){rough[k]=1;nR++;}
    }
    if(!tot)return {E:[],run:{note:'GEM-15 has no values over this ground'}};
    var src=BIM_GEM_CREDIT+(G.to!=='egm96'?', moved to '+G.to.toUpperCase():'')+(G.level?', levelled to 3DEP ('+G.level.offset+' m)':', not levelled');
    for(i=0;i<BIM_CANOPY.length;i++){
      if(!cnt[i])continue;
      var C=BIM_CANOPY[i],mask=new Uint8Array(N);
      for(k=0;k<N;k++)if(cls[k]===i)mask[k]=1;
      var rings=bimLandRings(D,mask,0.04);
      if(!rings.length)continue;
      E.push({k:'class:'+i,name:'Above the ground: '+C[1],g:{kind:'line',pts:[],bands:[{lv:i,col:C[3],rings:rings}]},s:{fill:C[3],fop:0.5},
        info:{title:C[1]+' above the ground: '+C[2],rows:[['Of the area',bimLandPct(cnt[i],tot)+' ('+bimLandHa(cnt[i]*a2)+')']],
          method:'GEM-15\'s 95th percentile surface less its terrain, at each '+D.cell+' m cell (the nearest 15 m node)',source:src}});
    }
    if(nR){
      var rr=bimLandRings(D,rough,0.06);
      if(rr.length)E.push({k:'rough',name:'Rough: trees, edges',g:{kind:'line',pts:[],bands:[{lv:9,col:BIM_CANOPY_ROUGH,rings:rr}]},s:{fill:BIM_CANOPY_ROUGH,fop:0.3},
        info:{title:'Rough surface: trees and the edges of buildings',rows:[['Rough',bimLandPct(nR,tot)],['Smooth: roofs, paving',bimLandPct(tot-nR,tot)]],
          method:'GEM-15\'s spread (the standard deviation of the 0.5 m heights in each 15 m cell) over '+BIM_GEM_TREE_STD+' m',source:src}});
    }
    return {E:E,run:{legend:BIM_CANOPY.map(function(C){return {name:C[1]+': '+C[2],short:C[1],col:C[3],kind:'fill'};}).concat([{name:'Rough: trees, edges',short:'Rough',col:BIM_CANOPY_ROUGH,kind:'fill'}]),
      source:'GEM-15 (Google, CC BY 4.0)',note:''}};
  }
export {
  BIM_GEM_CREDIT, BIM_GEM_TALL, BIM_GEM_TREE_STD, BIM_GEOID_CREDIT, bimDgCanopyRun, bimFootprintHeight,
  bimGemCell, bimGemFetch, bimGemFootprint, bimGemLevel, bimGemSample, bimGemToastText, bimSurfaceOffset
};
