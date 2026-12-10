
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
    var nx=G.nx,nz=G.nz,H=G.H,ok=G.ok,N=nx*nz,out=new Uint8Array(N),
      i,j,k,dc,dist,m,s,f,x,y,h,st,qi,qj,xk,xl,v1,v2,v3,v4,o1,o2,o3,o4,fx,fy,hidden,eye;
    for(k=0;k<N;k++)out[k]=255;
    if(!(oi>=0&&oj>=0&&oi<nx&&oj<nz)||oi!==Math.floor(oi)||oj!==Math.floor(oj)||!ok[oj*nx+oi])return out;   /* audit 2026-12-10: off the grid, nothing */
    eye=H[oj*nx+oi]+eyeH;
    for(j=0;j<nz;j++)for(i=0;i<nx;i++){
      k=j*nx+i;
      if(!ok[k])continue;
      dc=Math.sqrt((i-oi)*(i-oi)+(j-oj)*(j-oj));
      dist=dc*G.cell;
      if(dist>maxR)continue;
      if(i===oi&&j===oj){out[k]=1;continue;}
      st=(H[k]+tgtH-eye)/dc;
      m=Math.ceil(2*dc);
      hidden=0;
      for(s=1;s<m&&!hidden;s++){
        f=s/m;
        x=oi+(i-oi)*f;y=oj+(j-oj)*f;
        qi=Math.floor(x);qj=Math.floor(y);
        xk=qi+1;if(xk>=nx)xk=nx-1;
        xl=qj+1;if(xl>=nz)xl=nz-1;
        if(qi<0)qi=0;if(qj<0)qj=0;
        v1=H[qj*nx+qi];v2=H[qj*nx+xk];v3=H[xl*nx+qi];v4=H[xl*nx+xk];
        o1=ok[qj*nx+qi];o2=ok[qj*nx+xk];o3=ok[xl*nx+qi];o4=ok[xl*nx+xk];
        if(v1!==v1||v2!==v2||v3!==v3||v4!==v4||!o1||!o2||!o3||!o4)continue;
        fx=x-qi;fy=y-qj;
        h=(1-fx)*(1-fy)*v1+fx*(1-fy)*v2+(1-fx)*fy*v3+fx*fy*v4;
        if(h===h&&(h-eye)/(dc*f)>=st)hidden=1;
      }
      if(hidden)out[k]=0;else out[k]=1;
    }
    return out;
  }
export { bimCurvature, bimTri, bimViewshed };
