import { A3D } from '../core/state.js';
import { meshOf } from '../core/mesh-primitives.js';
import { bimObjOffset } from '../drawing/plan-mode-sketch.js';
import { bimLayerShown } from '../layers/layer-rules.js';
import { paint } from './terrain-3d.js';
import { bimFacApply, bimFacError, bimFacHomography } from './facade-rectify.js';

  /* ================= __acad3dV192: a facade's wall faces and its rectified picture (WO-07) =================
     docs/work-orders/v192/SPEC.md. An object's flat upright faces as walls in metres (s along, t up, from the face's
     lower left as seen from outside); a photo rectified onto one by the homography of its control points (WO-05), the
     error read on the independent check points in metres (WO-06); the picture shown on that face in the rendered view.
     Above 5 cm RMS, or with no check point, it is a picture only, not for measuring (SPEC 1). */
  var BIM_FAC_LIMIT=0.05;
  /* the object's upright faces of 1 m2 or more, the coplanar ones merged: [{key, n:[x,0,z], r:[x,0,z], d, s0, s1, t0,
     t1, w, h, area, polys:[[[s,t]...]...]}] in the object's own frame (its mesh, before its position), largest first */
  function bimFacFaces(o){
    var m,groups=[],i,k,fc,a,b,c,nx,ny,nz,L,g,G,j,p,d,ar,u,tv,out=[];
    try{m=meshOf(o);}catch(eM){m=null;}
    if(!m||!m.v||!m.f)return [];
    for(i=0;i<m.f.length;i++){
      fc=m.f[i];if(!fc||fc.length<3)continue;
      nx=0;ny=0;nz=0;
      for(k=0;k<fc.length;k++){a=m.v[fc[k]];b=m.v[fc[(k+1)%fc.length]];nx+=(a[1]-b[1])*(a[2]+b[2]);ny+=(a[2]-b[2])*(a[0]+b[0]);nz+=(a[0]-b[0])*(a[1]+b[1]);}
      L=Math.sqrt(nx*nx+ny*ny+nz*nz);
      if(!(L>1e-9))continue;
      ar=L/2;nx/=L;ny/=L;nz/=L;
      if(Math.abs(ny)>0.05)continue;
      L=Math.sqrt(nx*nx+nz*nz);nx/=L;nz/=L;
      d=nx*m.v[fc[0]][0]+nz*m.v[fc[0]][2];
      G=null;
      for(j=0;j<groups.length;j++){g=groups[j];if(g.n[0]*nx+g.n[2]*nz>0.9995&&Math.abs(g.d-d)<0.01){G=g;break;}}
      if(!G){G={n:[nx,0,nz],d:d,area:0,faces:[]};groups.push(G);}
      G.area+=ar;G.faces.push(fc);
    }
    for(j=0;j<groups.length;j++){
      g=groups[j];
      if(g.area<1)continue;
      /* seen from outside, looking along -n: right is (-n) x up */
      u=[g.n[2],0,-g.n[0]];
      g.r=u;g.s0=Infinity;g.s1=-Infinity;g.t0=Infinity;g.t1=-Infinity;
      for(i=0;i<g.faces.length;i++)for(k=0;k<g.faces[i].length;k++){
        p=m.v[g.faces[i][k]];tv=u[0]*p[0]+u[2]*p[2];
        if(tv<g.s0)g.s0=tv;if(tv>g.s1)g.s1=tv;if(p[1]<g.t0)g.t0=p[1];if(p[1]>g.t1)g.t1=p[1];
      }
      g.polys=g.faces.map(function(f){return f.map(function(ix){var q=m.v[ix];return [u[0]*q[0]+u[2]*q[2]-g.s0,q[1]-g.t0];});});
      out.push({key:Math.round(Math.atan2(g.n[0],g.n[2])*1800/Math.PI)+':'+Math.round(g.d*100),n:g.n,r:u,d:g.d,s0:g.s0,s1:g.s1,t0:g.t0,t1:g.t1,
        w:g.s1-g.s0,h:g.t1-g.t0,area:g.area,polys:g.polys});
    }
    out.sort(function(x,y){return y.area-x.area;});
    return out;
  }
  /* a wall point (s, t) of a face as a point of the object's frame */
  function bimFacWallPt(F,s,t){var a=F.s0+s;return [F.r[0]*a+F.n[0]*F.d,F.t0+t,F.r[2]*a+F.n[2]*F.d];}
  /* the solve and its error: control pairs give the wall-to-photo homography (to draw) and the photo-to-wall one (to
     measure); the check pairs' error in metres. → {H, Hi, rms, max, checks, measurable, why} or {error} */
  function bimFacSolveSet(pairs){
    var C=(pairs||[]).filter(function(p){return !p.check;}),K=(pairs||[]).filter(function(p){return p.check;}),H,Hi,E;
    if(C.length<4)return {error:'Four control pairs or more are needed ('+C.length+' so far)'};
    H=bimFacHomography(C.map(function(p){return p.wall;}),C.map(function(p){return p.photo;}));
    Hi=bimFacHomography(C.map(function(p){return p.photo;}),C.map(function(p){return p.wall;}));
    if(!H||!Hi)return {error:'These points do not fix the picture: spread them out, not three in a line'};
    E=K.length?bimFacError(Hi,K.map(function(p){return p.photo;}),K.map(function(p){return p.wall;})):null;
    return {H:H,Hi:Hi,rms:E?E.rms:null,max:E?E.max:null,checks:K.length,
      measurable:!!(E&&E.rms<=BIM_FAC_LIMIT),
      why:!E?'no check point: a picture only, not for measuring':E.rms>BIM_FAC_LIMIT?'check points '+(E.rms*100).toFixed(1)+' cm RMS, over 5 cm: not for measuring':'check points '+(E.rms*100).toFixed(1)+' cm RMS'};
  }
  /* the rectified picture of a face: each texel's wall point through H into the photo (nearest pixel); grey where the
     photo does not reach. → a canvas, at most 1024 px and 100 px a metre */
  function bimFacTexture(F,H,img){
    var ppm=Math.min(100,1024/Math.max(F.w,F.h,0.01)),tw=Math.max(1,Math.round(F.w*ppm)),th=Math.max(1,Math.round(F.h*ppm)),
      src=document.createElement('canvas'),dst=document.createElement('canvas'),sx,sd,dd,iw,ih,i,j,q,x,y,o,s;
    iw=img.naturalWidth||img.width;ih=img.naturalHeight||img.height;
    src.width=iw;src.height=ih;sx=src.getContext('2d');sx.drawImage(img,0,0);sd=sx.getImageData(0,0,iw,ih).data;
    dst.width=tw;dst.height=th;dd=dst.getContext('2d').createImageData(tw,th);
    for(j=0;j<th;j++)for(i=0;i<tw;i++){
      q=bimFacApply(H,[(i+0.5)/ppm,F.h-(j+0.5)/ppm]);x=Math.floor(q[0]);y=Math.floor(q[1]);o=(j*tw+i)*4;
      if(x>=0&&y>=0&&x<iw&&y<ih){s=(y*iw+x)*4;dd.data[o]=sd[s];dd.data[o+1]=sd[s+1];dd.data[o+2]=sd[s+2];}
      else{dd.data[o]=128;dd.data[o+1]=128;dd.data[o+2]=128;}
      dd.data[o+3]=255;
    }
    dst.getContext('2d').putImageData(dd,0,0);
    return dst;
  }
  /* ---- the rendered view: each facade a textured quad 5 mm out from its face ---- */
  var A3D_FACIMG={};
  function bimFacImage(o){
    var f=o.facade,c=A3D_FACIMG[o.id],im;
    if(!f||!f.tex)return null;
    if(c&&c.src===f.tex)return c.ok?c.img:null;
    im=new Image();c={src:f.tex,img:im,ok:false};A3D_FACIMG[o.id]=c;
    im.onload=function(){c.ok=true;try{paint();}catch(eP){console.warn('[Facade] The view could not be drawn again',eP);}};
    im.onerror=function(){console.warn('[Facade] The rectified picture of '+o.id+' could not be read');};
    im.src=f.tex;
    return null;
  }
  function bimFacItems(items){
    var i,o,f,im,q,a,b,c,d,e,n,h,k;
    for(i=0;i<A3D.objs.length;i++){
      o=A3D.objs[i];f=o&&o.facade;
      if(!f||!f.face||!bimLayerShown(o))continue;
      im=bimFacImage(o);if(!im)continue;
      q=bimObjOffset(o);n=f.face.n;e=0.005;
      k=function(s,t){var p=bimFacWallPt(f.face,s,t);return [p[0]+q[0]+n[0]*e,p[1]+q[1],p[2]+q[2]+n[2]*e];};
      a=k(0,0);b=k(f.face.w,0);c=k(f.face.w,f.face.h);d=k(0,f.face.h);
      h=f.tex.length+':'+f.tex.slice(-24)+':'+a.concat(c).map(function(x){return Math.round(x*1000);}).join(',');
      items.push({key:'fac'+o.id,sig:h,facade:{pos:new Float32Array([].concat(a,b,c,a,c,d)),uv:new Float32Array([0,1,1,1,1,0,0,1,1,0,0,0]),img:im}});
    }
  }
  function bimFacBuild(it){
    var im=it.facade.img,w=im.naturalWidth||im.width,h=im.naturalHeight||im.height,s=Math.max(w,h);
    return {map:{flat:false,pos:it.facade.pos,uv:it.facade.uv,n:6,atlas:{layout:{cell:s,cols:1,rows:1,draws:[{img:im,sx:0,sy:0,sw:w,sh:h,cx:0,cy:0}]},bg:'#808080',alpha:1,grey:0}}};
  }
export { bimFacBuild, bimFacFaces, bimFacItems, bimFacSolveSet, bimFacTexture };
