import { bimStd, bimStdCopy } from '../standards/registry.js';
import { bimGeoToModel } from './map-tiles.js';
import { bimSourceDatum } from './cog-datum.js';

  /* ===== __acad3dV202: site context C3, measured (docs/work-orders/v202/SPEC.md) =====
     Measured public data in place of OpenStreetMap's guesses, where it exists: the USGS 3DEP 1 m
     ground, a city's LiDAR building heights (the registry's ctx.heights), and the National Bridge
     Inventory's decks. The pure functions first (WO-01 to WO-05), then the fetches that use them (WO-07 to WO-09). */
  var BIM_3DEP_URL='https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer';
  var BIM_NBI_URL='https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_National_Bridge_Inventory/FeatureServer/0';

  /* WO-01: a single-band, uncompressed, float32 TIFF (strips or tiles, either byte order) as
     {w,h,data:Float32Array}, rows from the top; null for anything it cannot read exactly */
  function bimTiffF32(bytes){
    if(!(bytes instanceof Uint8Array)||bytes.length<8)return null;
    var le=bytes[0]===0x49&&bytes[1]===0x49,dv,n=bytes.length,ifd,cnt,p,tags={},i,id,ty,c,sz,at,j,a,w,h,data,offs,rps,tw,th,nx,ny,tx,tyi,rows,cols,off,x,y;
    if(!le&&!(bytes[0]===0x4D&&bytes[1]===0x4D))return null;
    dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    if(dv.getUint16(2,le)!==42)return null;
    ifd=dv.getUint32(4,le);
    if(ifd<8||ifd>n-2)return null;
    cnt=dv.getUint16(ifd,le);
    if(ifd+2+cnt*12>n)return null;
    for(i=0;i<cnt;i++){
      p=ifd+2+i*12;id=dv.getUint16(p,le);ty=dv.getUint16(p+2,le);c=dv.getUint32(p+4,le);
      if((ty!==3&&ty!==4)||!c)continue;
      sz=ty===3?2:4;at=c*sz>4?dv.getUint32(p+8,le):p+8;
      if(c*sz>n||at>n-c*sz)return null;
      a=[];for(j=0;j<c;j++)a.push(ty===3?dv.getUint16(at+j*sz,le):dv.getUint32(at+j*sz,le));
      tags[id]=a;
    }
    function v(id,def){return tags[id]?tags[id][0]:def}
    w=v(256,0);h=v(257,0);
    if(!w||!h||w*h>16777216||v(258,0)!==32||v(259,1)!==1||v(277,1)!==1||v(339,0)!==3)return null;
    data=new Float32Array(w*h);
    tw=v(322,0);th=v(323,0);offs=tags[324]||[];
    if(tw||th||offs.length){
      if(!tw||!th)return null;
      nx=Math.ceil(w/tw);ny=Math.ceil(h/th);
      if(offs.length!==nx*ny)return null;
      for(i=0;i<offs.length;i++){
        tx=i%nx;tyi=Math.floor(i/nx);rows=Math.min(th,h-tyi*th);cols=Math.min(tw,w-tx*tw);off=offs[i];
        if(off+((rows-1)*tw+cols)*4>n)return null;
        for(y=0;y<rows;y++)for(x=0;x<cols;x++)data[(tyi*th+y)*w+tx*tw+x]=dv.getFloat32(off+(y*tw+x)*4,le);
      }
    }else{
      offs=tags[273]||[];rps=v(278,h);
      if(!rps||offs.length!==Math.ceil(h/rps))return null;
      for(i=0;i<offs.length;i++){
        rows=Math.min(rps,h-i*rps);off=offs[i];
        if(off+w*rows*4>n)return null;
        for(j=0;j<w*rows;j++)data[i*rps*w+j]=dv.getFloat32(off+j*4,le);
      }
    }
    return{w:w,h:h,data:data}
  }
  /* WO-02: the 3DEP exportImage address for an area {w,s,e,n} and a grid of cols x rows (2 to 2000),
     the bbox in Web Mercator (R 6378137, toFixed(2)); null for a missing area or a bad size */
  function bimDep3Url(a,cols,rows){   /* audit 2026-12-08: an area at 0 degrees, and a fractional size */
    if(!a||!isFinite(a.w)||!isFinite(a.s)||!isFinite(a.e)||!isFinite(a.n))return null;
    if(typeof cols!=='number'||typeof rows!=='number'||cols%1||rows%1||cols<2||cols>2000||rows<2||rows>2000)return null;
    return BIM_3DEP_URL+'/exportImage?bbox='+bimMercX(a.w).toFixed(2)+','+bimMercY(a.s).toFixed(2)+','+bimMercX(a.e).toFixed(2)+','+bimMercY(a.n).toFixed(2)+
      '&bboxSR=3857&imageSR=3857&size='+cols+','+rows+'&format=tiff&pixelType=F32&compression=None&interpolation=RSP_BilinearInterpolation&f=image';
  }
  /* Web Mercator, R 6378137 */
  function bimMercX(lon){return 6378137*lon*Math.PI/180;}
  function bimMercY(lat){return 6378137*Math.log(Math.tan(Math.PI/4+lat*Math.PI/360));}
  /* WO-03: the ground in metres at lon, lat from a DEM grid {w,h,data,a}, bilinear between pixel
     centres in Web Mercator; NaN off the grid or on nodata (below -1000). Audit 2026-12-08: in
     Mercator, as the grid's rows are, not in latitude */
  function bimDep3ElevAt(g,lon,lat){
    if(!g||!g.a||!g.data)return NaN;
    var X=bimMercX(lon),Y=bimMercY(lat),X0=bimMercX(g.a.w),X1=bimMercX(g.a.e),Y0=bimMercY(g.a.s),Y1=bimMercY(g.a.n);
    if(!(X>=X0&&X<=X1&&Y>=Y0&&Y<=Y1))return NaN;
    var fx=(X-X0)/(X1-X0)*g.w-0.5,fy=(Y1-Y)/(Y1-Y0)*g.h-0.5,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy;
    function at(i,j){
      var v=g.data[Math.max(0,Math.min(g.h-1,j))*g.w+Math.max(0,Math.min(g.w-1,i))];
      return (isFinite(v)&&v>=-1000)?v:NaN;
    }
    var v00=at(ix,iy),v10=at(ix+1,iy),v01=at(ix,iy+1),v11=at(ix+1,iy+1);
    if(isNaN(v00)||isNaN(v10)||isNaN(v01)||isNaN(v11))return NaN;
    return (v00*(1-tx)+v10*tx)*(1-ty)+(v01*(1-tx)+v11*tx)*ty;
  }
  /* WO-04: the city's measured height for an OSM footprint: the smallest city ring holding the
     footprint's vertex mean, in metres through rec.unit, as {h,top,base,from:'city',id}; else null */
  function bimCityHeightPick(ring,feats,rec){
  if(!ring||!feats||!rec)return null;
  var cx=0,cy=0,n=ring.length,i;for(i=0;i<n;i++){cx+=ring[i][0];cy+=ring[i][1];}
  cx/=n;cy/=n;
  var best=null,bestArea=Infinity,fi;for(fi=0;fi<feats.length;fi++){
    var f=feats[fi];
    if(!f.ring||!f.a)continue;
    var r=f.ring,m=r.length,j,k=m-1,inside=false;
    for(j=0;j<m;j++){if((r[j][1]>cy)!=(r[k][1]>cy)&&cx<(r[k][0]-r[j][0])*(cy-r[j][1])/(r[k][1]-r[j][1])+r[j][0])inside=!inside;k=j;}
    if(!inside)continue;
    var area=0;for(j=0;j<m;j++){var p=r[j],q=r[(j+1)%m];area+=p[0]*q[1]-q[0]*p[1];}
    area=Math.abs(area)/2;
    if(area>=bestArea)continue;
    var h=f.a[rec.roof]*rec.unit;
    if(!isFinite(h)||h<=0)continue;
    h=Math.round(h*100)/100;
    var topV=f.a[rec.top],top=topV==null?null:(isFinite(topV)?Math.round(topV*rec.unit*100)/100:null);
    if(top!==null&&top<=h)top=null;
    var baseV=f.a[rec.base],base=baseV==null?null:(isFinite(baseV)?Math.round(baseV*rec.unit*100)/100:null);
    best={h:h,top:top,base:base,from:'city',id:rec.id};bestArea=area;
  }
  return best;
  }
  /* WO-05: the nearest NBI structure within maxD (30 m by default) of a bridge's centreline, as
     {id,carried,year,width,length,spans,clear,clearRef,dist}; measured numbers only; else null */
  function bimNbiPick(pts,bridges,maxD){
  if(!pts||!bridges)return null;
  if(!maxD||maxD<=0)maxD=30;
  var best=null,bestDist=Infinity,bi,si;
  for(bi=0;bi<bridges.length;bi++){
    var b=bridges[bi],p=b.p;
    if(!p)continue;
    var md=Infinity;
    for(si=0;si<pts.length-1;si++){
      var a=pts[si],bb=pts[si+1],l2=(bb[0]-a[0])*(bb[0]-a[0])+(bb[1]-a[1])*(bb[1]-a[1]);
      var t=l2===0?0:Math.max(0,Math.min(1,((p[0]-a[0])*(bb[0]-a[0])+(p[1]-a[1])*(bb[1]-a[1]))/l2));
      var d=Math.sqrt((p[0]-a[0]-t*(bb[0]-a[0]))*(p[0]-a[0]-t*(bb[0]-a[0]))+(p[1]-a[1]-t*(bb[1]-a[1]))*(p[1]-a[1]-t*(bb[1]-a[1])));
      if(d<md)md=d;
    }
    if(md>maxD||md>=bestDist)continue;
    var a0=b.a;
    var id=String(a0.STRUCTURE_NUMBER_008||'').replace(/\s+/g,'');
    var carried=a0.FACILITY_CARRIED_007;carried=typeof carried==='string'?carried:null;
    var year=a0.YEAR_BUILT_027;year=isFinite(year)?year:null;
    var width=a0.DECK_WIDTH_MT_052;width=isFinite(width)&&width>0?width:null;
    var length=a0.STRUCTURE_LEN_MT_049;length=isFinite(length)&&length>0?length:null;
    var spans=a0.MAIN_UNIT_SPANS_045;spans=isFinite(spans)&&spans>0?spans:null;
    var clear=a0.VERT_CLR_UND_054B;clear=isFinite(clear)&&clear>0&&clear<99?clear:null;
    var clearRef=a0.VERT_CLR_UND_REF_054A;clearRef=typeof clearRef==='string'?clearRef:null;
    best={id:id,carried:carried,year:year,width:width,length:length,spans:spans,clear:clear,clearRef:clearRef,dist:Math.round(md*100)/100};bestDist=md;
  }
  return best;
  }
  /* the city records whose bbox holds a longitude and latitude (D2: the registry's ctx.heights) */
  function bimCityRecs(lon,lat){
    var all=bimStd('ctx.heights','sources')||{},out=[],k,r,b;
    for(k in all)if(all.hasOwnProperty(k)){
      r=all[k];b=r&&r.bbox;
      if(b&&lon>=b[0]&&lon<=b[2]&&lat>=b[1]&&lat<=b[3]){r=bimStdCopy(r);r.id=k;out.push(r);}
    }
    return out;
  }
  /* ---- the fetches (WO-07 to WO-09): each resolves, never rejects; a failure says why ---- */
  var BIM_MC_TIMEOUT=15000,BIM_MC_PAGE=2000,BIM_MC_PAGES=5;
  /* fetch with a time limit: the response, or a rejection {timeout} */
  function bimMcFetch(url){
    var ac=typeof AbortController==='function'?new AbortController():null,t=0;
    return new Promise(function(res,rej){
      t=setTimeout(function(){if(ac)ac.abort();rej({timeout:true});},BIM_MC_TIMEOUT);
      fetch(url,ac?{signal:ac.signal}:undefined).then(function(r){clearTimeout(t);if(!r.ok)rej({http:r.status});else res(r);},function(e){clearTimeout(t);rej(e);});
    });
  }
  /* the grid for an area at a cell size: columns and rows, each 2 to 2000 */
  function bimDep3Size(a,cell){
    var lat=(a.s+a.n)/2,wm=(a.e-a.w)*111320*Math.cos(lat*Math.PI/180),hm=(a.n-a.s)*110574;
    function k(m){return Math.max(2,Math.min(2000,Math.round(m/(cell>0?cell:5))));}
    return {cols:k(wm),rows:k(hm)};
  }
  /* WO-07: 3DEP's ground for the area at cell metres (D1): {ok:true,grid,cell,from:'3dep'}, or {ok:false,err}
     on a failure or when more than half the cells are nodata (outside the United States) */
  function bimDep3Fetch(a,cell){
    var z=bimDep3Size(a,cell),u=bimDep3Url(a,z.cols,z.rows);
    if(!u||typeof fetch!=='function')return Promise.resolve({ok:false,err:{bad:true}});
    return bimMcFetch(u).then(function(r){return r.arrayBuffer();}).then(function(buf){
      var t=bimTiffF32(new Uint8Array(buf)),i,bad=0;
      if(!t)return {ok:false,err:{bad:true}};
      for(i=0;i<t.data.length;i++)if(!(t.data[i]>=-1000))bad++;
      if(bad*2>t.data.length)return {ok:false,err:{outside:true}};
      return {ok:true,grid:{w:t.w,h:t.h,data:t.data,a:{w:a.w,s:a.s,e:a.e,n:a.n}},cell:cell,from:'3dep'};
    }).then(null,function(e){return {ok:false,err:e};});
  }
  /* an ArcGIS feature layer's features in the area, as GeoJSON, page by page (at most BIM_MC_PAGES) */
  function bimMcQuery(url,a,fields,pad){
    var d=pad||0,dy=d/110574,dx=d/(111320*Math.cos((a.s+a.n)/2*Math.PI/180)),out=[];
    var q=url+'/query?where=1%3D1&geometry='+[a.w-dx,a.s-dy,a.e+dx,a.n+dy].map(function(v){return v.toFixed(6);}).join(',')+
      '&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields='+fields.join(',')+'&outSR=4326&f=geojson&resultRecordCount='+BIM_MC_PAGE;
    function page(i){
      return bimMcFetch(q+'&resultOffset='+(i*BIM_MC_PAGE)).then(function(r){return r.json();}).then(function(js){
        if(!js||!js.features)throw {bad:true};
        out=out.concat(js.features);
        if(js.properties&&js.properties.exceededTransferLimit&&i+1<BIM_MC_PAGES&&js.features.length)return page(i+1);
        return out;
      });
    }
    return page(0);
  }
  /* WO-08: the measured footprints of the cities whose records hold the area's centre, in model terms:
     {ok, feats:[{ring,a}], recs, err}; no city there is {ok:true,feats:[],recs:[]} */
  function bimCityFetch(a,org){
    var recs=bimCityRecs((a.w+a.e)/2,(a.s+a.n)/2);
    if(!recs.length)return Promise.resolve({ok:true,feats:[],recs:[]});
    return Promise.all(recs.map(function(r){
      return bimMcQuery(r.url,a,[r.roof,r.top,r.base],0).then(function(fs){
        var out=[];
        fs.forEach(function(f){
          var g=f.geometry,polys=!g?[]:(g.type==='Polygon'?[g.coordinates]:(g.type==='MultiPolygon'?g.coordinates:[]));
          polys.forEach(function(P){if(P&&P[0]&&P[0].length>=4)out.push({ring:P[0].map(function(c){return bimGeoToModel(c[0],c[1],org);}),a:f.properties||{},rec:r.id});});
        });
        return out;
      });
    })).then(function(L){return {ok:true,feats:[].concat.apply([],L),recs:recs};},function(e){return {ok:false,feats:[],recs:recs,err:e};});
  }
  /* WO-09: the NBI structures within the area and 100 m round it, in model terms: {ok, bridges:[{p,a}], err} */
  function bimNbiFetch(a,org){
    var F=['STRUCTURE_NUMBER_008','FACILITY_CARRIED_007','YEAR_BUILT_027','DECK_WIDTH_MT_052','STRUCTURE_LEN_MT_049','MAIN_UNIT_SPANS_045','VERT_CLR_UND_054B','VERT_CLR_UND_REF_054A'];
    return bimMcQuery(BIM_NBI_URL,a,F,100).then(function(fs){
      var out=[];
      fs.forEach(function(f){var g=f.geometry;if(g&&g.type==='Point')out.push({p:bimGeoToModel(g.coordinates[0],g.coordinates[1],org),a:f.properties||{}});});
      return {ok:true,bridges:out};
    },function(e){return {ok:false,bridges:[],err:e};});
  }
  /* a city's height record into a context building's height, in place (D3: the city first) */
  function bimCityApply(c,pick,rec){
    c.height=pick.h;c.heightFrom='city';
    c.heightSource={id:pick.id,name:rec?rec.name:pick.id,read:rec?rec.read:''};
    if(pick.top!==null)c.heightTop=pick.top;
    if(pick.base!==null)c.heightBase=pick.base;
    if(pick.base!==null)c.heightBaseDatum=bimSourceDatum('city');   /* __acad3dV202c: the city's base heights are NAVD88 */
  }
export {
  BIM_3DEP_URL, BIM_NBI_URL, bimCityApply, bimCityFetch, bimCityHeightPick, bimCityRecs, bimDep3ElevAt,
  bimDep3Fetch, bimDep3Url, bimMcFetch, bimNbiFetch, bimNbiPick, bimTiffF32
};
