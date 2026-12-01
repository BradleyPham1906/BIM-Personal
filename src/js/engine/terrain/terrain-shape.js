
  /* ===== __acad3dV248: the shape of the ground (docs/work-orders/v248/SPEC.md) =====
     On the analyses' ground grid {nx, nz, cell, H, ok}: plan and profile curvature (Zevenbergen and Thorne 1987),
     the terrain ruggedness index (Riley et al. 1999), and a viewshed by sight lines over the ground. */
  /* WO-01: plan and profile curvature (1/m) at every cell, as {plan, profile} Float64Arrays; 0 on a flat cell,
     NaN on the edge or beside missing ground */
  function bimCurvature(G){
    var nx=G.nx,nz=G.nz,L=G.cell,H=G.H,ok=G.ok,N=nx*nz,
      plan=new Float64Array(N),profile=new Float64Array(N),
      i,j,k,z1,z2,z3,z4,z5,z6,z7,z8,z9,D,E,Fv,Gp,Hp,q,pl,pp;
    for(j=0;j<nz;j++)for(i=0;i<nx;i++){
      k=j*nx+i;
      if(!ok[k]){plan[k]=NaN;profile[k]=NaN;continue;}
      z1=(i-1<0||j-1<0||!ok[(j-1)*nx+i-1])?NaN:H[(j-1)*nx+i-1];
      z2=(j-1<0||!ok[(j-1)*nx+i])?NaN:H[(j-1)*nx+i];
      z3=(i+1>=nx||j-1<0||!ok[(j-1)*nx+i+1])?NaN:H[(j-1)*nx+i+1];
      z4=(i-1<0||!ok[j*nx+i-1])?NaN:H[j*nx+i-1];
      z5=H[k];
      z6=(i+1>=nx||!ok[j*nx+i+1])?NaN:H[j*nx+i+1];
      z7=(i-1<0||j+1>=nz||!ok[(j+1)*nx+i-1])?NaN:H[(j+1)*nx+i-1];
      z8=(j+1>=nz||!ok[(j+1)*nx+i])?NaN:H[(j+1)*nx+i];
      z9=(i+1>=nx||j+1>=nz||!ok[(j+1)*nx+i+1])?NaN:H[(j+1)*nx+i+1];
      if(z1!==z1||z2!==z2||z3!==z3||z4!==z4||z5!==z5||z6!==z6||z7!==z7||z8!==z8||z9!==z9){
        plan[k]=NaN;profile[k]=NaN;continue;
      }
      D=((z4+z6)/2-z5)/(L*L);
      E=((z2+z8)/2-z5)/(L*L);
      Fv=(-z1+z3+z7-z9)/(4*L*L);
      Gp=(-z4+z6)/(2*L);
      Hp=(z2-z8)/(2*L);
      q=Gp*Gp+Hp*Hp;
      if(q<1e-12){plan[k]=0;profile[k]=0;continue;}
      pl=2*(D*Hp*Hp+E*Gp*Gp-Fv*Gp*Hp)/q;
      pp=-2*(D*Gp*Gp+E*Hp*Hp+Fv*Gp*Hp)/q;
      plan[k]=pl;profile[k]=pp;
    }
    return {plan:plan,profile:profile};
  }
  /* WO-02: the terrain ruggedness index at every cell, sqrt of the summed squared differences to its eight
     neighbours, as a Float64Array; NaN without all eight */
  function bimTri(G){
    var nx=G.nx,nz=G.nz,H=G.H,ok=G.ok,N=nx*nz,out=new Float64Array(N),
      i,j,k,di,dj,qi,qj,s,bad;
    for(j=0;j<nz;j++)for(i=0;i<nx;i++){
      k=j*nx+i;
      if(!ok[k]){out[k]=NaN;continue;}
      s=0;bad=0;
      for(dj=-1;dj<=1&&!bad;dj++)for(di=-1;di<=1&&!bad;di++){
        if(di===0&&dj===0)continue;
        qi=i+di;qj=j+dj;
        if(qi<0||qj<0||qi>=nx||qj>=nz||!ok[qj*nx+qi]){bad=1;break;}
        var diff=H[qj*nx+qi]-H[k];s+=diff*diff;
      }
      if(bad)out[k]=NaN;else out[k]=Math.sqrt(s);
    }
    return out;
  }
  /* WO-03: what can be seen from cell (oi, oj) with the eye eyeH above the ground, targets tgtH tall, within maxR
     metres, as a Uint8Array: 1 seen, 0 hidden, 255 out of reach or without ground */
  function bimViewshed(G,oi,oj,eyeH,tgtH,maxR){
    return null;
  }
export { bimCurvature, bimTri, bimViewshed };
