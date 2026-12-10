

  /* ================= __acad3dV192: LOD-E, facade images rectified onto walls, the pure part =================
     docs/research/research-notion-v190-facades.md and docs/work-orders/v192/SPEC.md. A homography from four or more point
     pairs by the normalised DLT (Hartley), its application and its check-point error. Each function is a work order,
     added below as it is built; none uses another file's names. */

  /* WO-01: x with A x = b, Gaussian elimination with partial pivoting on a copy; null when a pivot is under 1e-14 */
  function bimFacSolve(A,b){
    var n=b.length,M=[],i,j,k,p,t,f,x=[];
    for(i=0;i<n;i++){M.push(A[i].slice());M[i].push(b[i]);}
    for(k=0;k<n;k++){
      p=k;
      for(i=k+1;i<n;i++)if(Math.abs(M[i][k])>Math.abs(M[p][k]))p=i;
      if(!(Math.abs(M[p][k])>=1e-14))return null;
      if(p!==k){t=M[p];M[p]=M[k];M[k]=t;}
      for(i=k+1;i<n;i++){
        f=M[i][k]/M[k][k];
        if(f===0)continue;
        for(j=k;j<=n;j++)M[i][j]-=f*M[k][j];
      }
    }
    for(i=n-1;i>=0;i--){
      t=M[i][n];
      for(j=i+1;j<n;j++)t-=M[i][j]*x[j];
      x[i]=t/M[i][i];
    }
    return x;
  }

  /* WO-02: Hartley's normalising matrix: the centroid to the origin, the mean distance from it sqrt 2 */
  function bimFacNorm(pts){
    var n=pts.length,cx=0,cy=0,d=0,i,s;
    for(i=0;i<n;i++){cx+=pts[i][0];cy+=pts[i][1];}
    if(n){cx/=n;cy/=n;}
    for(i=0;i<n;i++)d+=Math.sqrt((pts[i][0]-cx)*(pts[i][0]-cx)+(pts[i][1]-cy)*(pts[i][1]-cy));
    d=n?d/n:0;
    s=d<1e-15?1:Math.SQRT2/d;
    return [[s,0,-s*cx],[0,s,-s*cy],[0,0,1]];
  }

  /* WO-03: the 3x3 product A B */
  function bimFacMul(A,B){
    var C=[[0,0,0],[0,0,0],[0,0,0]],i,j,k;
    for(i=0;i<3;i++)for(j=0;j<3;j++)for(k=0;k<3;k++)C[i][j]+=A[i][k]*B[k][j];
    return C;
  }

  /* WO-04: a point through a homography, divided by w */
  function bimFacApply(H,p){
    var x=p[0],y=p[1],w=H[2][0]*x+H[2][1]*y+H[2][2];
    return [(H[0][0]*x+H[0][1]*y+H[0][2])/w,(H[1][0]*x+H[1][1]*y+H[1][2])/w];
  }

  /* the inverse of a normalising matrix [[s, 0, a], [0, s, b], [0, 0, 1]] */
  function bimFacNormInv(T){var s=T[0][0];return [[1/s,0,-T[0][2]/s],[0,1/s,-T[1][2]/s],[0,0,1]];}

  /* WO-05: the homography taking src to dst (4 or more pairs): normalised DLT with h22 = 1, its normal equations solved,
     denormalised and divided by H[2][2]; null when there are too few pairs or the solve fails */
  function bimFacHomography(src,dst){
    var n,Ts,Td,AtA=[],Atb=[],i,j,k,r,rows,x,y,u,v,ps,pd,h,Hn,H;
    if(!src||!dst||src.length!==dst.length||src.length<4)return null;
    n=src.length;Ts=bimFacNorm(src);Td=bimFacNorm(dst);
    for(i=0;i<8;i++){AtA.push([0,0,0,0,0,0,0,0]);Atb.push(0);}
    for(k=0;k<n;k++){
      ps=bimFacApply(Ts,src[k]);pd=bimFacApply(Td,dst[k]);
      x=ps[0];y=ps[1];u=pd[0];v=pd[1];
      rows=[[x,y,1,0,0,0,-x*u,-y*u,u],[0,0,0,x,y,1,-x*v,-y*v,v]];
      for(r=0;r<2;r++)for(i=0;i<8;i++){
        Atb[i]+=rows[r][i]*rows[r][8];
        for(j=0;j<8;j++)AtA[i][j]+=rows[r][i]*rows[r][j];
      }
    }
    h=bimFacSolve(AtA,Atb);
    if(!h)return null;
    Hn=[[h[0],h[1],h[2]],[h[3],h[4],h[5]],[h[6],h[7],1]];
    H=bimFacMul(bimFacMul(bimFacNormInv(Td),Hn),Ts);
    if(!(Math.abs(H[2][2])>1e-15))return null;
    for(i=0;i<3;i++)for(j=0;j<3;j++)H[i][j]/=H[2][2];
    H[2][2]=1;
    return H;
  }

  /* WO-06: {rms, max} of the distances between H(src[i]) and dst[i]; zeros for none */
  function bimFacError(H,src,dst){
    var n=Math.min((src||[]).length,(dst||[]).length),s=0,m=0,i,p,d;
    if(!n)return {rms:0,max:0};
    for(i=0;i<n;i++){
      p=bimFacApply(H,src[i]);
      d=Math.sqrt((p[0]-dst[i][0])*(p[0]-dst[i][0])+(p[1]-dst[i][1])*(p[1]-dst[i][1]));
      s+=d*d;if(d>m)m=d;
    }
    return {rms:Math.sqrt(s/n),max:m};
  }
export { bimFacApply, bimFacError, bimFacHomography };
