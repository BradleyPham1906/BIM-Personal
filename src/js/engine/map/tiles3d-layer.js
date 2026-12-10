import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimTrueNorthDeg } from '../survey/survey-arithmetic.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimGltfGather, bimGltfLoader } from '../io/gltf.js';
import { bimHexToRgb } from '../render/webgl.js';
import { bimRvLin } from '../render/rendered-scene.js';
import { A3D_RV, bimRvLoad } from '../render/rendered-view.js';
import { BIM_D2R, BIM_WGS84_A, BIM_WGS84_E2, bimMapOrigin } from './map-tiles.js';
import { paint } from './terrain-3d.js';
import { bimTilesSelect } from './tiles3d.js';
import { saveSoon } from '../core/objects-save.js';

  /* ================= __acad3dV218: 3D Tiles in the rendered view (WO-04) =================
     docs/research/research-notion-streaming-3d-tiles.md and docs/work-orders/v218/SPEC.md. Site, 3D Tiles: a tileset's
     address (tileset.json, OGC 3D Tiles 1.0 or 1.1) and its credit; the city around the site streams into the rendered
     view (V194), finer as the camera comes closer. The tree is read into the model's frame: sphere, box and region
     volumes, each tile's transform, an Earth-centred (ECEF, EPSG:4978) set turned about the site's place (east, north,
     up; the site's true north), a local one taken as metres east, north and up from the site's origin. Each frame
     bimTilesSelect picks the tiles the camera needs (screen-space error, REPLACE and ADD); their content (glb, or b3dm's
     glb with its RTC_CENTER) is fetched, at most BIM_TIL.flight at once, and read by V195's glTF reader; external
     tilesets are read as they are reached. Read-only reference: nothing is added to the model, the project keeps only
     the source (address, credit, height, shown); tiles seen are cached by the browser, nothing promised offline. Only the
     owner's Add reaches the network. */
  var BIM_TIL={flight:6,keep:400,maxSse:16,maxTris:200000,depth:24,fov:2*Math.atan(1/2.4)};   /* fov: webgl.js's projection, f = 1.2 H */
  var A3D_TIL={sets:{},content:{},flight:0,tick:0,rp:0,open:false,wired:false};
  function bimTilClean(a){
    var out=[],i,x,u;
    if(!Array.isArray(a))return out;
    for(i=0;i<a.length;i++){
      x=a[i];if(!x||typeof x!=='object')continue;
      u=String(x.url||'');if(!/^https?:\/\//i.test(u))continue;
      out.push({id:String(x.id||('tl'+i)),url:u,credit:String(x.credit||'').slice(0,200),on:x.on!==false,hOff:typeof x.hOff==='number'&&isFinite(x.hOff)?x.hOff:null});
    }
    return out;
  }
  function bimTilList(){if(!Array.isArray(A3D.tiles))A3D.tiles=bimTilClean(A3D.tiles);return A3D.tiles;}
  /* ---------- the frames ---------- */
  function bimTilMul(A,B){var C=[],r,c,k,s;for(c=0;c<4;c++)for(r=0;r<4;r++){s=0;for(k=0;k<4;k++)s+=A[k*4+r]*B[c*4+k];C[c*4+r]=s;}return C;}
  function bimTilApply(M,p){return [M[0]*p[0]+M[4]*p[1]+M[8]*p[2]+M[12],M[1]*p[0]+M[5]*p[1]+M[9]*p[2]+M[13],M[2]*p[0]+M[6]*p[1]+M[10]*p[2]+M[14]];}
  function bimTilScale(M){return Math.max(Math.sqrt(M[0]*M[0]+M[1]*M[1]+M[2]*M[2]),Math.sqrt(M[4]*M[4]+M[5]*M[5]+M[6]*M[6]),Math.sqrt(M[8]*M[8]+M[9]*M[9]+M[10]*M[10]));}
  var BIM_TIL_I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
  function bimTilEcef(lon,lat,h){var cl=Math.cos(lat),sl=Math.sin(lat),N=BIM_WGS84_A/Math.sqrt(1-BIM_WGS84_E2*sl*sl);return [(N+h)*cl*Math.cos(lon),(N+h)*cl*Math.sin(lon),(N*(1-BIM_WGS84_E2)+h)*sl];}
  /* the set's frame: Earth-centred about the site's place, or local; null when an Earth-centred set has no site place */
  function bimTilFrame(ecef,org,tnDeg){
    var t=(tnDeg||0)*BIM_D2R;
    if(!ecef)return {ecef:false,c:Math.cos(t),s:Math.sin(t)};
    if(!org)return null;
    var la=org.lat*BIM_D2R,lo=org.lon*BIM_D2R;
    return {ecef:true,O:bimTilEcef(lo,la,0),sla:Math.sin(la),cla:Math.cos(la),slo:Math.sin(lo),clo:Math.cos(lo),c:Math.cos(t),s:Math.sin(t)};
  }
  /* a point of the set's frame in the model's: x, up, z (bimGeoToModel's east and north) */
  function bimTilToModel(F,p){
    var E,N,U,dx,dy,dz;
    if(F.ecef){
      dx=p[0]-F.O[0];dy=p[1]-F.O[1];dz=p[2]-F.O[2];
      E=-F.slo*dx+F.clo*dy;N=-F.sla*F.clo*dx-F.sla*F.slo*dy+F.cla*dz;U=F.cla*F.clo*dx+F.cla*F.slo*dy+F.sla*dz;
    }else{E=p[0];N=p[1];U=p[2];}
    return [E*F.c+N*F.s,U,E*F.s-N*F.c];
  }
  /* a tile's volume as a sphere in the model's frame: [x, y, z, r] */
  function bimTilVolume(bv,M,F){
    var c,r,a,b,d,lo,la,h,P,i,q;
    if(!bv)return null;
    if(Array.isArray(bv.sphere)&&bv.sphere.length===4){
      return bimTilToModel(F,bimTilApply(M,bv.sphere)).concat([bv.sphere[3]*bimTilScale(M)]);
    }
    if(Array.isArray(bv.box)&&bv.box.length===12){
      a=bv.box.slice(3,6);b=bv.box.slice(6,9);d=bv.box.slice(9,12);
      r=Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]+b[0]*b[0]+b[1]*b[1]+b[2]*b[2]+d[0]*d[0]+d[1]*d[1]+d[2]*d[2]);
      return bimTilToModel(F,bimTilApply(M,bv.box.slice(0,3))).concat([r*bimTilScale(M)]);
    }
    if(Array.isArray(bv.region)&&bv.region.length===6&&F.ecef){
      /* radians and ellipsoid heights, not moved by the tile's transform */
      lo=(bv.region[0]+bv.region[2])/2;la=(bv.region[1]+bv.region[3])/2;h=(bv.region[4]+bv.region[5])/2;
      if(bv.region[2]<bv.region[0])lo+=Math.PI;   /* across the antimeridian */
      c=bimTilToModel(F,bimTilEcef(lo,la,h));r=0;
      for(i=0;i<8;i++){
        P=bimTilToModel(F,bimTilEcef(bv.region[i&1?2:0],bv.region[i&2?3:1],bv.region[i&4?5:4]));
        q=Math.sqrt((P[0]-c[0])*(P[0]-c[0])+(P[1]-c[1])*(P[1]-c[1])+(P[2]-c[2])*(P[2]-c[2]));if(q>r)r=q;
      }
      return c.concat([r]);
    }
    return null;
  }
  /* an address against the file it was named in */
  function bimTilUrl(u,base){try{return new URL(String(u),base).href;}catch(e){return null;}}
  /* the tree as bimTilesSelect reads it: spheres in the model's frame, contents as full addresses */
  function bimTilTree(tile,base,M,F,S,depth){
    var T,m,n,i,uri,sp;
    if(!tile||typeof tile!=='object'||depth>BIM_TIL.depth)return null;
    m=Array.isArray(tile.transform)&&tile.transform.length===16?bimTilMul(M,tile.transform):M;
    sp=bimTilVolume(tile.boundingVolume,m,F);
    if(!sp)throw new Error('A tile has a volume this reader does not take'+(F.ecef?'':' (a region needs an Earth-centred set)'));
    n={geometricError:+tile.geometricError||0,boundingVolume:{sphere:sp},children:[]};
    if(tile.refine==='ADD'||tile.refine==='REPLACE'||tile.refine==='add'||tile.refine==='replace')n.refine=String(tile.refine).toUpperCase();
    uri=tile.content&&(tile.content.uri||tile.content.url);
    if(uri){
      uri=bimTilUrl(uri,base);
      if(uri){n.content={uri:uri};S.meta[uri]={M:m,set:S.id};if(/\.json(\?|#|$)/i.test(uri))S.meta[uri].ext=n;}
    }
    for(i=0;i<(tile.children||[]).length;i++){T=bimTilTree(tile.children[i],base,m,F,S,depth+1);if(T)n.children.push(T);}
    return n;
  }
  /* ---------- reading ---------- */
  function bimTilJson(url){return fetch(url).then(function(r){if(!r.ok)throw new Error(url.replace(/^.*\//,'')+': the server answered '+r.status);return r.json();});}
  function bimTilLoadSet(src){
    var S=A3D_TIL.sets[src.id];
    if(S&&S.url===src.url)return S;
    S=A3D_TIL.sets[src.id]={id:src.id,url:src.url,st:'loading',err:'',root:null,meta:{},F:null,tiles:0,auto:null,version:''};
    bimTilJson(src.url).then(function(J){
      var rt=J&&J.root,ctr,F;
      if(!rt)throw new Error('No root tile: this is not a 3D Tiles tileset');
      S.version=String(J.asset&&J.asset.version||'');
      /* Earth-centred when the root sits near the Earth's surface in metres */
      ctr=rt.boundingVolume&&(rt.boundingVolume.sphere||rt.boundingVolume.box);
      var M0=Array.isArray(rt.transform)&&rt.transform.length===16?rt.transform:BIM_TIL_I,p=ctr?bimTilApply(M0,ctr.slice(0,3)):[0,0,0],R=Math.sqrt(p[0]*p[0]+p[1]*p[1]+p[2]*p[2]);
      var ecef=!!(rt.boundingVolume&&rt.boundingVolume.region)||R>6.0e6;
      F=bimTilFrame(ecef,bimMapOrigin(),bimTrueNorthDeg());
      if(!F)throw new Error('This tileset is placed on the Earth: give the site its place first (Properties, Site, Location)');
      S.F=F;S.root=bimTilTree(rt,src.url,BIM_TIL_I,F,S,0);S.st='ok';
      bimTilRepaint();
    }).catch(function(e){S.st='error';S.err=e&&e.message?e.message:String(e);console.warn('[BIM] 3D Tiles: '+src.url,e);bimTilRender();});
    return S;
  }
  /* a tile's content as the rendered view's arrays: the glb inside, turned y-up to the set's z-up, then into the model's frame */
  function bimTilGlb(buf){
    var dv=new DataView(buf),magic=String.fromCharCode(dv.getUint8(0),dv.getUint8(1),dv.getUint8(2),dv.getUint8(3)),ftj,ftb,btj,btb,rtc=null,j;
    if(magic==='glTF')return {glb:buf,rtc:null};
    if(magic!=='b3dm')throw new Error('Not a glb or b3dm tile ('+magic.replace(/[^ -~]/g,'?')+')');
    ftj=dv.getUint32(12,true);ftb=dv.getUint32(16,true);btj=dv.getUint32(20,true);btb=dv.getUint32(24,true);
    if(ftj){try{j=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,28,ftj)));if(Array.isArray(j.RTC_CENTER))rtc=j.RTC_CENTER;}catch(e){}}
    return {glb:buf.slice(28+ftj+ftb+btj+btb),rtc:rtc};
  }
  function bimTilArrays(parts,M,F,rtc){
    var n=0,i,k,G,pos,col,c,L,q,P,o=0;
    for(i=0;i<parts.length;i++)n+=parts[i].pos.length/3;
    pos=new Float32Array(n*3);col=new Float32Array(n*3);
    var lo=Infinity;
    for(i=0;i<parts.length;i++){
      G=parts[i];c=bimHexToRgb(G.col);L=[bimRvLin(c[0]),bimRvLin(c[1]),bimRvLin(c[2])];
      for(k=0;k<G.pos.length;k+=3){
        q=[G.pos[k],-G.pos[k+2],G.pos[k+1]];   /* glTF's y-up to the tileset's z-up (3D Tiles 1.1, 5.3) */
        if(rtc){q[0]+=rtc[0];q[1]+=rtc[1];q[2]+=rtc[2];}
        P=bimTilToModel(F,bimTilApply(M,q));
        pos[o]=P[0];pos[o+1]=P[1];pos[o+2]=P[2];if(P[1]<lo)lo=P[1];
        col[o]=L[0];col[o+1]=L[1];col[o+2]=L[2];o+=3;
      }
    }
    return {op:{pos:pos,col:col,n:n},tr:null,ed:null,lo:lo};
  }
  function bimTilLoadContent(uri){
    var C=A3D_TIL.content[uri],meta,S;
    if(C)return C;
    meta=null;
    for(var id in A3D_TIL.sets)if(A3D_TIL.sets.hasOwnProperty(id)&&A3D_TIL.sets[id].meta[uri]){S=A3D_TIL.sets[id];meta=S.meta[uri];break;}
    if(!meta)return null;
    if(A3D_TIL.flight>=BIM_TIL.flight)return null;
    C=A3D_TIL.content[uri]={st:'loading',used:A3D_TIL.tick};
    A3D_TIL.flight++;
    var done=function(){A3D_TIL.flight--;bimTilRepaint();};
    if(meta.ext){
      /* an external tileset: its root becomes this tile's child */
      bimTilJson(uri).then(function(J){
        var T=J&&J.root?bimTilTree(J.root,uri,meta.M,S.F,S,1):null;
        if(T){meta.ext.children=[T];meta.ext.content=null;meta.ext.geometricError=Number.MAX_VALUE;meta.ext.refine='REPLACE';}   /* it always opens to the external set's root */
        C.st='ok';C.arr=null;done();
      }).catch(function(e){C.st='error';C.err=String(e&&e.message||e);done();});
      return C;
    }
    fetch(uri).then(function(r){if(!r.ok)throw new Error('the server answered '+r.status);return r.arrayBuffer();}).then(function(buf){
      var B=bimTilGlb(buf);
      return bimRvLoad().then(function(T){
        return new Promise(function(res,rej){
          var LD=bimGltfLoader(T);
          try{LD.L.parse(B.glb,uri.replace(/[^\/]*$/,''),function(g){LD.D.dispose();res(bimGltfGather(T,g.scene,BIM_TIL.maxTris));},function(e){LD.D.dispose();rej(e);});}
          catch(eP){LD.D.dispose();rej(eP);}
        });
      }).then(function(G){
        C.arr=bimTilArrays(G.parts,meta.M,S.F,B.rtc);C.st='ok';
        S.tiles++;
        if(S.auto===null&&isFinite(C.arr.lo))S.auto=C.arr.lo;   /* the first tile's lowest point stands on the ground */
        bimTilEvict();done();
      });
    }).catch(function(e){C.st='error';C.err=String(e&&e.message||e);console.warn('[BIM] 3D Tiles: '+uri,e);done();});
    return C;
  }
  /* the cache: the least recently drawn go first */
  function bimTilEvict(){
    var K=Object.keys(A3D_TIL.content).filter(function(k){return A3D_TIL.content[k].st==='ok'&&A3D_TIL.content[k].arr;}),i;
    if(K.length<=BIM_TIL.keep)return;
    K.sort(function(a,b){return A3D_TIL.content[a].used-A3D_TIL.content[b].used;});
    for(i=0;i<K.length-BIM_TIL.keep;i++)delete A3D_TIL.content[K[i]];
  }
  function bimTilRepaint(){
    bimTilRender();
    if(A3D_TIL.rp)return;
    A3D_TIL.rp=setTimeout(function(){A3D_TIL.rp=0;try{if(A3D.on)paint();}catch(eP){console.warn('[BIM] 3D Tiles repaint',eP);}},40);
  }
  /* ---------- the frame's part: the tiles the camera needs, as the plan's items ---------- */
  function bimTilesItems(items,view){
    var L=bimTilList(),i,src,S,U,j,C,eye,shown=[],off,cr=[];
    if(!view||!view.V||!L.length)return items;
    A3D_TIL.tick++;
    eye=view.V.eye;
    for(i=0;i<L.length;i++){
      src=L[i];if(!src.on)continue;
      S=bimTilLoadSet(src);
      if(S.st!=='ok'||!S.root)continue;
      U=bimTilesSelect(S.root,eye,view.H,BIM_TIL.fov,BIM_TIL.maxSse);
      off=src.hOff!==null?src.hOff:(S.auto!==null?S.auto:0);
      for(j=0;j<U.length;j++){
        C=bimTilLoadContent(U[j]);
        if(!C||C.st!=='ok'||!C.arr)continue;
        C.used=A3D_TIL.tick;
        items.push({key:'tl'+bimTilKey(U[j]),sig:'o'+Math.round(off*100),tile:C.arr,off:off});
        shown.push(U[j]);
      }
      if(src.credit)cr.push(src.credit);
      S.drawn=shown.length;
    }
    A3D_TIL.shown=shown;
    bimTilCredit(cr);
    return items;
  }
  function bimTilKey(s){var h=0x811c9dc5,i;for(i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return h.toString(36);}
  /* the arrays the picture takes: the height offset applied to a copy */
  function bimTilBuild(it){
    var A=it.tile,p,i;
    if(!it.off)return A;
    p=new Float32Array(A.op.pos);
    for(i=1;i<p.length;i+=3)p[i]-=it.off;
    return {op:{pos:p,col:A.op.col,n:A.op.n},tr:null,ed:null};
  }
  /* the sources' credits over the rendered view, while their tiles are drawn */
  function bimTilCredit(cr){
    var d=document.getElementById('a3d-til-credit'),t=cr.length&&A3D_RV.on?'3D Tiles: '+cr.join('; '):'';
    if(!t){if(d)d.parentNode.removeChild(d);return;}
    if(!d){d=document.createElement('div');d.id='a3d-til-credit';d.className='a3d-til-credit';document.body.appendChild(d);}
    if(d.textContent!==t)d.textContent=t;
  }
  /* ---------- the panel: Site, 3D Tiles ---------- */
  function bimTilAdd(url,credit){
    var L=bimTilList(),id;
    url=String(url||'').trim();
    if(!/^https?:\/\/\S+$/i.test(url)){a3dToast('A tileset is an http(s) address of its tileset.json');return null;}
    id='tl'+Date.now().toString(36)+L.length;
    pushUndo();L.push({id:id,url:url,credit:String(credit||'').trim().slice(0,200),on:true,hOff:null});saveSoon();
    bimTilRender();bimTilRepaint();
    return id;
  }
  function bimTilSet(id,k,v){
    var L=bimTilList(),i;
    for(i=0;i<L.length;i++)if(L[i].id===id)break;
    if(i===L.length)return false;
    if(k==='on')v=!!v;
    else if(k==='hOff'){v=String(v).trim()===''?null:+v;if(v!==null&&!isFinite(v)){a3dToast('Not a number');bimTilRender();return false;}}
    else if(k==='credit')v=String(v||'').slice(0,200);
    else return false;
    pushUndo();L[i][k]=v;saveSoon();bimTilRender();bimTilRepaint();
    return true;
  }
  function bimTilRemove(id){
    var L=bimTilList(),i;
    for(i=0;i<L.length;i++)if(L[i].id===id){pushUndo();L.splice(i,1);delete A3D_TIL.sets[id];saveSoon();bimTilRender();bimTilRepaint();return true;}
    return false;
  }
  function bimTilStatus(src){
    var S=A3D_TIL.sets[src.id];
    if(!src.on)return 'Hidden';
    if(!S)return A3D_RV.on?'Waiting':'Shown in the rendered view';
    if(S.st==='loading')return 'Reading the tileset...';
    if(S.st==='error')return 'Not read: '+S.err;
    return 'Version '+(S.version||'?')+(S.F&&S.F.ecef?', on the Earth':', local')+'; '+(S.drawn||0)+' tile'+(S.drawn===1?'':'s')+' drawn, '+S.tiles+' read';
  }
  function bimTilRender(){
    var d=document.getElementById('a3d-til'),L=bimTilList(),h;
    if(!A3D_TIL.open){if(d)d.parentNode.removeChild(d);return;}
    if(!d){d=document.createElement('div');d.id='a3d-til';d.className='a3d-fop a3d-pfm a3d-til';d.setAttribute('role','dialog');d.setAttribute('aria-label','3D Tiles');document.body.appendChild(d);}
    h='<div class="a3d-fop-h"><b>3D Tiles</b><span>a city around the site, in the rendered view</span><button type="button" data-tilact="close">Close</button></div>'+
      '<div class="a3d-pfm-sec">Tileset <input data-til="url" placeholder="https://.../tileset.json" style="width:260px" autocomplete="off"> Credit <input data-til="credit" placeholder="source and licence" style="width:160px"><button type="button" data-tilact="add">Add</button></div><table class="a3d-pfm-t">';
    L.forEach(function(s){
      h+='<tr data-tilrow="'+bimEsc(s.id)+'"><td><label><input type="checkbox" data-tilon="'+bimEsc(s.id)+'"'+(s.on?' checked':'')+'> '+bimEsc(s.url.replace(/^https?:\/\//,'').slice(0,48))+'</label><div class="a3d-fop-note" data-tilst="'+bimEsc(s.id)+'">'+bimEsc(bimTilStatus(s))+'</div></td>'+
        '<td>Height <input data-tiloff="'+bimEsc(s.id)+'" value="'+(s.hOff===null?'':s.hOff)+'" placeholder="auto" style="width:60px" inputmode="decimal"> m</td>'+
        '<td><button type="button" data-tildel="'+bimEsc(s.id)+'">Remove</button></td></tr>';
    });
    h+='</table>'+(L.length?'':'<div class="a3d-fop-note">No tileset yet.</div>')+
      '<div class="a3d-fop-note">Shown in the rendered view (View, Rendered), read only: nothing is added to the model. An address you add is fetched from your browser; its server sees your address. Height: the metres taken off the tiles\' heights, auto puts the first tile on the ground.</div>';
    d.innerHTML=h;
  }
  function bimTilOpen(){A3D_TIL.open=true;bimTilWire();bimTilRender();return true;}
  function bimTilClose(){A3D_TIL.open=false;bimTilRender();}
  function bimTilWire(){
    if(A3D_TIL.wired)return;
    A3D_TIL.wired=true;
    document.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('#a3d-til button'):null,d,a;
      if(!b)return;
      if(b.hasAttribute('data-tildel')){bimTilRemove(b.getAttribute('data-tildel'));return;}
      a=b.getAttribute('data-tilact');d=document.getElementById('a3d-til');
      if(a==='close')bimTilClose();
      else if(a==='add')bimTilAdd(d.querySelector('[data-til="url"]').value,d.querySelector('[data-til="credit"]').value);
    });
    document.addEventListener('change',function(ev){
      var t=ev.target;
      if(!t||!t.closest||!t.closest('#a3d-til'))return;
      if(t.hasAttribute('data-tilon'))bimTilSet(t.getAttribute('data-tilon'),'on',t.checked);
      else if(t.hasAttribute('data-tiloff'))bimTilSet(t.getAttribute('data-tiloff'),'hOff',t.value);
    });
  }
export {
  A3D_TIL, BIM_TIL, bimTilAdd, bimTilBuild, bimTilClean, bimTilClose, bimTilCredit, bimTilOpen, bimTilRemove,
  bimTilSet, bimTilesItems
};
