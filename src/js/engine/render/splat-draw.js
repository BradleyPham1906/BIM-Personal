import { bimSplatOrderFast } from './splats.js';


  /* ================= __acad3dV205 WO-06: splats drawn in the rendered view =================
     docs/work-orders/v205/SPEC.md. A capture's splats as one instanced square each, stretched on the screen to the
     splat's spread seen from the camera and faded as a Gaussian, drawn back to front over the model (depth tested,
     not written), never casting a shadow. The method is antimatter15's splat viewer's (github.com/antimatter15/splat,
     MIT): the spread projected through the camera's Jacobian, the square sized by its two axes; written here for
     three.js and this app's camera, which looks down -z.

     Each splat's centre, spread and colour sit in four textures; the one attribute per square is which splat it
     draws, so a new order is 4 bytes a splat. The order is bimSplatOrderFast's (render/splats.js), in a worker when
     the capture is large (the frame goes on with the last order until it comes back), here when it is small. */
  var BIM_SPLAT_TW=2048,BIM_SPLAT_SYNC=300000;
  var BIM_SPLAT_VS='uniform highp sampler2D tP; uniform highp sampler2D tA; uniform highp sampler2D tB; uniform sampler2D tC;\n'+
    'uniform vec2 vp; uniform vec2 fo; uniform float persp;\n'+
    'attribute float sidx; varying vec4 vCol; varying vec2 vPos;\n'+
    'void main(){\n'+
    '  int i=int(sidx+0.5); ivec2 uv=ivec2(i-(i/'+BIM_SPLAT_TW+')*'+BIM_SPLAT_TW+', i/'+BIM_SPLAT_TW+');\n'+
    '  vec3 c=texelFetch(tP,uv,0).xyz; vec4 cam=modelViewMatrix*vec4(c,1.0); vec4 p=projectionMatrix*cam;\n'+
    '  float clip=1.2*p.w;\n'+
    '  if(p.w<=0.0||p.z<-clip||p.x<-clip||p.x>clip||p.y<-clip||p.y>clip){ gl_Position=vec4(0.0,0.0,2.0,1.0); return; }\n'+
    '  vec4 a=texelFetch(tA,uv,0); vec4 b=texelFetch(tB,uv,0);\n'+
    '  mat3 V=mat3(a.x,a.y,a.z, a.y,a.w,b.x, a.z,b.x,b.y); mat3 W=mat3(modelViewMatrix); mat3 S=W*V*transpose(W);\n'+
    '  float z=cam.z; vec3 j1=persp>0.5?vec3(-fo.x/z,0.0,fo.x*cam.x/(z*z)):vec3(fo.x,0.0,0.0);\n'+
    '  vec3 j2=persp>0.5?vec3(0.0,-fo.y/z,fo.y*cam.y/(z*z)):vec3(0.0,fo.y,0.0);\n'+
    '  float sa=dot(j1,S*j1)+0.3, sb=dot(j1,S*j2), sd=dot(j2,S*j2)+0.3;\n'+
    '  float mid=0.5*(sa+sd), rad=length(vec2(0.5*(sa-sd),sb)), l1=mid+rad, l2=max(mid-rad,0.1);\n'+
    '  vec2 dg=abs(sb)<1e-12&&abs(l1-sa)<1e-12?vec2(1.0,0.0):normalize(vec2(sb,l1-sa));\n'+
    '  vec2 ma=min(sqrt(2.0*l1),1024.0)*dg, mi=min(sqrt(2.0*l2),1024.0)*vec2(dg.y,-dg.x);\n'+
    '  vec4 col=texelFetch(tC,uv,0); vCol=vec4(pow(col.rgb,vec3(2.2)),col.a); vPos=position.xy;\n'+
    '  gl_Position=vec4(p.xy/p.w+(position.x*ma+position.y*mi)*2.0/vp, p.z/p.w, 1.0);\n'+
    '}';
  var BIM_SPLAT_FS='varying vec4 vCol; varying vec2 vPos;\n'+
    'void main(){ float A=-dot(vPos,vPos); if(A<-4.0) discard; float B=exp(A)*vCol.a; gl_FragColor=vec4(vCol.rgb*B,B); }';
  /* one capture's mesh, from {n, pos, cov, rgba} (positions and spreads in the model); rec.own takes what it holds */
  function bimRvSplatMesh(T,A,rec){
    var n=A.n,tw=BIM_SPLAT_TW,th=Math.max(1,Math.ceil(n/tw)),P=new Float32Array(tw*th*4),CA=new Float32Array(tw*th*4),
      CB=new Float32Array(tw*th*4),C=new Uint8Array(tw*th*4),i,g,idx,mat,m,tx;
    for(i=0;i<n;i++){
      P[i*4]=A.pos[i*3];P[i*4+1]=A.pos[i*3+1];P[i*4+2]=A.pos[i*3+2];
      CA[i*4]=A.cov[i*6];CA[i*4+1]=A.cov[i*6+1];CA[i*4+2]=A.cov[i*6+2];CA[i*4+3]=A.cov[i*6+3];
      CB[i*4]=A.cov[i*6+4];CB[i*4+1]=A.cov[i*6+5];
      C[i*4]=A.rgba[i*4];C[i*4+1]=A.rgba[i*4+1];C[i*4+2]=A.rgba[i*4+2];C[i*4+3]=A.rgba[i*4+3];
    }
    function tex(a,type){
      var t=new T.DataTexture(a,tw,th,T.RGBAFormat,type);
      t.minFilter=T.NearestFilter;t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.flipY=false;t.needsUpdate=true;
      rec.own.push(t);
      return t;
    }
    tx={tP:tex(P,T.FloatType),tA:tex(CA,T.FloatType),tB:tex(CB,T.FloatType),tC:tex(C,T.UnsignedByteType)};
    g=new T.InstancedBufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(new Float32Array([-2,-2,0, 2,-2,0, 2,2,0, -2,2,0]),3));
    g.setIndex([0,1,2,0,2,3]);
    idx=new Float32Array(n);
    for(i=0;i<n;i++)idx[i]=i;
    g.setAttribute('sidx',new T.InstancedBufferAttribute(idx,1));
    g.instanceCount=n;
    mat=new T.ShaderMaterial({vertexShader:BIM_SPLAT_VS,fragmentShader:BIM_SPLAT_FS,
      uniforms:{tP:{value:tx.tP},tA:{value:tx.tA},tB:{value:tx.tB},tC:{value:tx.tC},vp:{value:new T.Vector2(1,1)},fo:{value:new T.Vector2(1,1)},persp:{value:1}},
      transparent:true,depthTest:true,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide,   /* the square's axes may run either way round */
      blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
      blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor});
    rec.own.push(mat);
    m=new T.Mesh(g,mat);
    m.frustumCulled=false;m.castShadow=false;m.receiveShadow=false;m.renderOrder=2;
    rec.sp={n:n,pos:A.pos,mesh:m,eye:null,want:null,seq:0};
    return m;
  }
  /* the camera's numbers each splat mesh needs for a picture of w by h pixels: the projection's focal lengths in
     pixels and whether it is a perspective */
  function bimRvSplatView(rec,proj,w,h){
    var u=rec.sp.mesh.material.uniforms,persp=Math.abs(proj[11])>0.5;
    u.vp.value.set(w,h);
    u.fo.value.set(proj[0]*w/2,proj[5]*h/2);
    u.persp.value=persp?1:0;
  }
  /* the worker the large captures are ordered in, made once from bimSplatOrderFast's own text; null where the browser
     will not make one (the order is then found here) */
  var A3D_SPLAT_W={w:null,tried:false,seq:0,wait:{}};
  function bimRvSplatWorker(){
    var W=A3D_SPLAT_W,src,url;
    if(W.tried)return W.w;
    W.tried=true;
    try{
      src='var bimSplatOrderFast='+bimSplatOrderFast.toString()+';\n'+
        'onmessage=function(e){var o=bimSplatOrderFast(e.data.pos,e.data.eye);postMessage({id:e.data.id,order:o},[o.buffer]);};';
      url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
      W.w=new Worker(url);
      URL.revokeObjectURL(url);
      W.w.onmessage=function(ev){
        var f=W.wait[ev.data.id];
        delete W.wait[ev.data.id];
        if(f)f(ev.data.order);
      };
      W.w.onerror=function(ev){
        console.warn('[BIM] Splats: the ordering worker failed; ordering here instead',ev&&ev.message);
        W.w=null;W.wait={};
      };
    }catch(eW){
      console.warn('[BIM] Splats: no ordering worker in this browser; ordering here instead',eW);
      W.w=null;
    }
    return W.w;
  }
  function bimRvSplatSet(rec,order){
    var a=rec.sp.mesh.geometry.getAttribute('sidx'),i;
    for(i=0;i<order.length;i++)a.array[i]=order[i];
    a.needsUpdate=true;
  }
  /* the mesh put back to front for an eye; done() is called when an order that came later has been put in */
  function bimRvSplatSort(rec,eye,done){
    var sp=rec.sp,W,id,e;
    if(sp.eye&&Math.abs(sp.eye[0]-eye[0])+Math.abs(sp.eye[1]-eye[1])+Math.abs(sp.eye[2]-eye[2])<1e-6)return;
    if(sp.want&&Math.abs(sp.want[0]-eye[0])+Math.abs(sp.want[1]-eye[1])+Math.abs(sp.want[2]-eye[2])<1e-6)return;
    W=sp.n>BIM_SPLAT_SYNC?bimRvSplatWorker():null;
    if(!W){bimRvSplatSet(rec,bimSplatOrderFast(sp.pos,eye));sp.eye=eye.slice();sp.want=null;return;}
    if(sp.want){sp.want=eye.slice();return;}   /* one in flight: the latest eye is asked for when it comes back */
    sp.want=eye.slice();
    function ask(){
      id=++A3D_SPLAT_W.seq;e=sp.want.slice();
      A3D_SPLAT_W.wait[id]=function(order){
        if(rec.gone)return;
        bimRvSplatSet(rec,order);sp.eye=e;
        if(sp.want&&(sp.want[0]!==e[0]||sp.want[1]!==e[1]||sp.want[2]!==e[2])){ask();return;}
        sp.want=null;
        if(done)done();
      };
      W.postMessage({id:id,pos:sp.pos,eye:e});
    }
    ask();
  }
export { A3D_SPLAT_W, bimRvSplatMesh, bimRvSplatSort, bimRvSplatView };
