import { bimSunSettings } from '../site/sun-position.js';
import { bimGeoDatums } from '../standards/registry.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { BIM_RV_FILE, bimRvSources } from '../render/rendered-view.js';


  /* ===== __acad3dV202c: heights on one datum (docs/work-orders/v202/SPEC.md, part C) =====
     Cloud-optimised GeoTIFFs (GEM-15, PROJ's geoid grids) are read by geotiff.js 3.0.5 (MIT, runtime/geotiff,
     loaded only when a fetch needs it; the owner, 2026-11-21) through bimCogRead (WO-28). The geoids put every
     source's heights on the project's datum: NAVD88 in CONUS, EGM96 elsewhere, by the project's location. */
  /* WO-22: a geoid grid {w,h,x0,y0,dx,dy,data} bilinear at lon, lat (x0, y0 the first node; longitudes taken round
     by 360 to the grid); NaN off the grid, at a NaN node, or for bad input */
  /* audit 2026-12-08: a number only (isFinite(null) is true, so null passed as 0) */
  function bimDatumNum(v){return typeof v==='number'&&isFinite(v);}
  function bimGeoidAt(g,lon,lat){
  if(!g||!g.data||!bimDatumNum(lon)||!bimDatumNum(lat))return NaN;
  while(lon<g.x0)lon+=360;while(lon>=g.x0+360)lon-=360;
  var fx=(lon-g.x0)/g.dx,fy=(lat-g.y0)/g.dy,i=Math.floor(fx),j=Math.floor(fy);
  if(i<0||i>=g.w||j<0||j>=g.h)return NaN;
  var tx=fx-i,ty=fy-j;
  var i2=i+1>=g.w&&tx===0?i:i+1;if(i+1>=g.w&&tx!==0)return NaN;
  var j2=j+1>=g.h&&ty===0?j:j+1;if(j+1>=g.h&&ty!==0)return NaN;
  var v00=g.data[j*g.w+i],v10=g.data[j*g.w+i2],v01=g.data[j2*g.w+i],v11=g.data[j2*g.w+i2];
  if(!bimDatumNum(v00)||!bimDatumNum(v10)||!bimDatumNum(v01)||!bimDatumNum(v11))return NaN;
  return (1-tx)*(1-ty)*v00+tx*(1-ty)*v10+(1-tx)*ty*v01+tx*ty*v11;
  }
  /* WO-23: a height moved from one datum to another, h + N[from] - N[to], N the geoid heights at the point
     ('ellipsoid' is 0); NaN for an unknown datum or a bad height */
  function bimDatumShift(h,from,to,N){
  if(!bimDatumNum(h)||!N)return NaN;
  var nf=from==='ellipsoid'?0:N[from],nt=to==='ellipsoid'?0:N[to];
  if(!bimDatumNum(nf)||!bimDatumNum(nt))return NaN;
  return h+nf-nt;
  }
  /* ---- WO-28 (Claude): the adapter to geotiff.js, the geoid grids, and the project's datum ---- */
  var BIM_GT_FILE='geotiff/3.0.5/geotiff.min.js',BIM_GT_SRI='sha256-jPwB/8lFkEdm2PuJ8Z2nr7eZ40KDRFT1WS+88Lz+LbU=';   /* runtime/MANIFEST.json's SHA-256 */
  var BIM_COG_TIMEOUT=20000;
  var A3D_GT={load:null,geoid:{}};
  /* geotiff.js, asked for once, as three.js is (bimRvSources: a copy on a disk tries its runtime folder first) */
  function bimGeotiffLoad(){
    if(A3D_GT.load)return A3D_GT.load;
    if(window.GeoTIFF&&window.GeoTIFF.fromUrl){A3D_GT.load=Promise.resolve(window.GeoTIFF);return A3D_GT.load;}
    var src=bimRvSources(window.location&&window.location.protocol,bimLbBase()).map(function(x){return {u:x.u.replace(BIM_RV_FILE,BIM_GT_FILE),sri:x.sri};}),i=0;
    A3D_GT.load=new Promise(function(res,rej){
      function next(){
        if(i>=src.length){rej(new Error('geotiff.js could not be loaded from '+src.map(function(x){return x.u;}).join(' or ')));return;}
        var x=src[i++],tag=document.createElement('script');
        tag.src=x.u;
        if(x.sri){tag.integrity=BIM_GT_SRI;tag.crossOrigin='anonymous';}
        tag.onload=function(){if(window.GeoTIFF&&window.GeoTIFF.fromUrl)res(window.GeoTIFF);else next();};
        tag.onerror=function(){if(tag.parentNode)tag.parentNode.removeChild(tag);next();};
        document.head.appendChild(tag);
      }
      next();
    }).then(null,function(e){A3D_GT.load=null;throw e;});
    return A3D_GT.load;
  }
  /* the pixel window [x0, y0, x1, y1) of a file's grid that holds box [w, s, e, n] (in the file's own units) and pad
     nodes more all round, clamped to the file; null when the box misses it. grid: {w, h, x0, y0, dx, dy}, the first
     node and the step (dy < 0: rows from the north) */
  function bimCogWindow(grid,box,pad){
    if(!grid||!box||!(grid.dx>0)||!(grid.dy<0))return null;
    var p=pad>0?Math.floor(pad):0;
    var i0=Math.floor((box[0]-grid.x0)/grid.dx)-p,i1=Math.ceil((box[2]-grid.x0)/grid.dx)+p+1;
    var j0=Math.floor((box[3]-grid.y0)/grid.dy)-p,j1=Math.ceil((box[1]-grid.y0)/grid.dy)+p+1;
    i0=Math.max(0,i0);j0=Math.max(0,j0);i1=Math.min(grid.w,i1);j1=Math.min(grid.h,j1);
    if(!(i1>i0&&j1>j0))return null;
    return [i0,j0,i1,j1];
  }
  /* a COG's grid as geotiff.js reads it: the first node (a pixel's centre, or the tie point for PixelIsPoint) */
  function bimCogGrid(img){
    var o=img.getOrigin(),r=img.getResolution(),k=img.getGeoKeys()||{},pt=k.GTRasterTypeGeoKey===2;
    return {w:img.getWidth(),h:img.getHeight(),dx:r[0],dy:r[1],x0:o[0]+(pt?0:r[0]/2),y0:o[1]+(pt?0:r[1]/2),
      nodata:(function(){var n=img.getGDALNoData();return typeof n==='number'?n:null;})()};
  }
  /* a box of a COG: {ok:true, grid:{w, h, x0, y0, dx, dy, data}, bands:[Float32Array...]} with nodata as NaN;
     {ok:false, err} on failure or after 20 s. box in the file's units; bands the samples wanted (default [0]) */
  function bimCogRead(url,box,bands,pad){
    var ac=typeof AbortController==='function'?new AbortController():null,tm=null;
    var run=bimGeotiffLoad().then(function(G){return G.fromUrl(url,{allowFullFile:false});}).then(function(tf){return tf.getImage();}).then(function(img){
      var g=bimCogGrid(img),win=bimCogWindow(g,box,pad||0),smp=bands&&bands.length?bands:[0];
      if(!win&&g.x0>=0&&box[0]<0)win=bimCogWindow(g,[box[0]+360,box[1],box[2]+360,box[3]],pad||0);   /* a grid in 0 to 360 east (GEOID18: 230 to 300) */
      if(!win)return {ok:false,err:'outside'};
      return img.readRasters({window:win,samples:smp,interleave:false,signal:ac?ac.signal:undefined}).then(function(R){
        var out=[],b,i,a;
        for(b=0;b<smp.length;b++){
          a=new Float32Array(R[b].length);
          for(i=0;i<a.length;i++){var v=R[b][i];a[i]=(g.nodata!==null&&v===g.nodata)||!isFinite(v)?NaN:v;}
          out.push(a);
        }
        return {ok:true,grid:{w:win[2]-win[0],h:win[3]-win[1],x0:g.x0+win[0]*g.dx,y0:g.y0+win[1]*g.dy,dx:g.dx,dy:g.dy,data:out[0]},bands:out};
      });
    });
    var timer=new Promise(function(res){tm=setTimeout(function(){if(ac)ac.abort();res({ok:false,err:'timeout'});},BIM_COG_TIMEOUT);});
    return Promise.race([run,timer]).then(function(r){clearTimeout(tm);return r;},function(e){
      clearTimeout(tm);console.warn('[BIM] A GeoTIFF could not be read: '+url,e);return {ok:false,err:String(e&&e.message||e)};
    });
  }
  /* a datum's geoid grid over area {w, s, e, n} (degrees) and one node all round, for bimGeoidAt; cached for the
     session. A grid whose longitudes run 0 to 360 (GEOID18: 230 to 300) is met by bimCogRead; bimGeoidAt wraps. */
  function bimGeoidFetch(id,area){
    var D=bimGeoDatums()[id];
    if(!D||!D.grid||!area)return Promise.resolve({ok:false,err:'no grid for '+id});
    var w=area.w,e=area.e,key=id+':'+[w,area.s,e,area.n].map(function(v){return Math.round(v*1e4);}).join(',');
    if(A3D_GT.geoid[key])return A3D_GT.geoid[key];
    var p=bimCogRead(D.grid,[w,area.s,e,area.n],[0],1).then(function(r){if(!r.ok)delete A3D_GT.geoid[key];return r;});
    A3D_GT.geoid[key]=p;
    return p;
  }
  /* D3: the project's datum by where it is: NAVD88 inside the conterminous United States (the registry's box), else
     EGM96. Pure. */
  function bimProjectDatum(lat,lon){
    var D=bimGeoDatums(),b=D.navd88&&D.navd88.project;
    if(!bimDatumNum(lat)||!bimDatumNum(lon))return 'egm96';
    return (b&&lon>=b[0]&&lat>=b[1]&&lon<=b[2]&&lat<=b[3])?'navd88':'egm96';
  }
  /* the datum a fetched height arrives on: 3DEP and the city's base heights NAVD88; Terrarium NED's NAVD88 in the
     United States, SRTM's EGM96 elsewhere; GEM-15 EGM96 (research-terrain-surface.md, part 5) */
  function bimSourceDatum(src,lat,lon){
    if(src==='3dep'||src==='city')return 'navd88';
    if(src==='terrarium')return bimProjectDatum(lat,lon);
    if(src==='gem15')return 'egm96';
    return null;
  }
  /* the project's datum, as Properties shows it */
  function bimProjectDatumName(){
    var s=bimSunSettings(),D=bimGeoDatums(),id=bimProjectDatum(s.lat,s.lon);
    return {id:id,name:(D[id]&&D[id].name)||id,set:bimDatumNum(s.lat)&&bimDatumNum(s.lon)};
  }
export {
  bimCogRead, bimDatumShift, bimGeoidAt, bimGeoidFetch, bimProjectDatum, bimProjectDatumName, bimSourceDatum
};
