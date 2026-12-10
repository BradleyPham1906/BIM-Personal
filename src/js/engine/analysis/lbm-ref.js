

  /* ================= __acad3dV221: Wind around buildings, the site's side of BimCraft's lattice Boltzmann solver =================
     docs/research/research-wind-lbm.md and docs/work-orders/v221/SPEC.md (rewritten 2026-12-05). The solver is BimCraft's
     addons/roomair/lib/lbm3d.js (D3Q19), run unchanged; these are the wind frame, the domain, the buildings as cells, the speeds
     read back and the memory it needs. Each function is a work order, added below as it is built; none uses another file's names. */

  /* WO-01: a plan point [x, z] in the wind frame [u, v]: u downwind, v across; dirDeg is where the wind comes FROM,
     clockwise from north (north is -z) */
  function bimWindFrame(p,dirDeg){
    var d=dirDeg*Math.PI/180,t0=-Math.sin(d),t1=Math.cos(d),s0=Math.cos(d),s1=Math.sin(d);
    return [p[0]*t0+p[1]*t1,p[0]*s0+p[1]*s1];
  }

  /* WO-02: the lattice for buildings over ext = {u0, u1, v0, v1} up to H, margins m = {up, down, side, top} in multiples of
     H; coarser by 1.25 until it holds maxCells or fewer. → {dx, nx, ny, nz, u0, v0} or null */
  function bimWindDomain(ext,H,m,dx,maxCells){
    var Lu,Lv,Lz,nx,ny,nz,n=function(L){return Math.max(3,Math.ceil(L/dx));};
    if(!(typeof H==='number'&&H>0&&isFinite(H))||!(typeof dx==='number'&&dx>0&&isFinite(dx))||!(maxCells>=27))return null;
    Lu=(ext.u1-ext.u0)+(m.up+m.down)*H;Lv=(ext.v1-ext.v0)+2*m.side*H;Lz=H*(1+m.top);
    for(;;){
      nx=n(Lu);ny=n(Lv);nz=n(Lz);
      if(nx*ny*nz<=maxCells)break;
      dx*=1.25;
    }
    return {dx:dx,nx:nx,ny:ny,nz:nz,u0:ext.u0-m.up*H,v0:ext.v0-m.side*H};
  }

  /* WO-03: 1 for each cell whose centre a block fills (inside its ring by the even-odd rule, y0 <= y < y1), else 0 */
  function bimWindSolids(dom,blocks){
    var nx=dom.nx,ny=dom.ny,nz=dom.nz,dx=dom.dx,S=new Uint8Array(nx*ny*nz),b,R,i,j,k,u,v,y,inside,a,c,p,q,n,lo,hi,i0,i1,j0,j1;
    for(b=0;b<(blocks||[]).length;b++){
      R=blocks[b].ring;n=R?R.length:0;
      if(n<3)continue;
      lo=[Infinity,Infinity];hi=[-Infinity,-Infinity];
      for(p=0;p<n;p++){lo[0]=Math.min(lo[0],R[p][0]);lo[1]=Math.min(lo[1],R[p][1]);hi[0]=Math.max(hi[0],R[p][0]);hi[1]=Math.max(hi[1],R[p][1]);}
      i0=Math.max(0,Math.floor((lo[0]-dom.u0)/dx-0.5));i1=Math.min(nx-1,Math.ceil((hi[0]-dom.u0)/dx-0.5));
      j0=Math.max(0,Math.floor((lo[1]-dom.v0)/dx-0.5));j1=Math.min(ny-1,Math.ceil((hi[1]-dom.v0)/dx-0.5));
      for(j=j0;j<=j1;j++)for(i=i0;i<=i1;i++){
        u=dom.u0+(i+0.5)*dx;v=dom.v0+(j+0.5)*dx;inside=false;
        for(p=0,q=n-1;p<n;q=p++){
          a=R[p];c=R[q];
          if(((a[1]>v)!==(c[1]>v))&&(u<(c[0]-a[0])*(v-a[1])/(c[1]-a[1])+a[0]))inside=!inside;
        }
        if(!inside)continue;
        for(k=0;k<nz;k++){y=(k+0.5)*dx;if(y>=blocks[b].y0&&y<blocks[b].y1)S[i+nx*(j+ny*k)]=1;}
      }
    }
    return S;
  }

  /* WO-04: the speeds of the layer k, scaled: sqrt(ux^2 + uy^2 + uz^2) scale for each cell i + nx j */
  function bimWindSpeeds(ux,uy,uz,nx,ny,k,scale){
    var out=new Float32Array(nx*ny),o=nx*ny*k,i,a,b,c;
    for(i=0;i<nx*ny;i++){a=ux[o+i];b=uy[o+i];c=uz[o+i];out[i]=Math.sqrt(a*a+b*b+c*c)*scale;}
    return out;
  }

  /* WO-05: the bytes of n^3 cells of q populations of a size, in buffers copies (1 unless positive) */
  function bimLbmBytes(n,q,bytes,buffers){
    return n*n*n*q*bytes*(buffers>0?buffers:1);
  }
export { bimLbmBytes, bimWindDomain, bimWindFrame, bimWindSolids, bimWindSpeeds };
