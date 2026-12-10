  /* ================= __acad3dV220: Water and presentation rendering, the pure part =================
     docs/research/research-notion-later-water-presentation.md and docs/work-orders/v220/SPEC.md. A heightfield wave step,
     a drop, Schlick's Fresnel, a caustic's brightness by area ratio. Each function is a work order; none uses another
     file's names. Audited 2026-12-10: the boundary keeps its heights, damping multiplies the whole velocity, a drop
     reaches every cell (x the column, y the row). */
  function bimWtrStep(h,v,n,damp){
    var N=n*n,nh=new Array(N),nv=new Array(N),i,j,k,mean;
    if(!(damp>0&&damp<=1))damp=0.995;
    for(k=0;k<N;k++)nv[k]=v[k];
    for(j=1;j<n-1;j++)for(i=1;i<n-1;i++){
      k=j*n+i;
      mean=(h[k-1]+h[k+1]+h[k-n]+h[k+n])/4;
      nv[k]=(v[k]+(mean-h[k])*2)*damp;
    }
    for(k=0;k<N;k++)nh[k]=h[k]+nv[k];
    return {h:nh,v:nv};
  }
  function bimWtrDrop(h,n,x,y,r,s){
    var out=[],i,j,k,d;
    for(k=0;k<n*n;k++)out.push(h[k]);
    if(!(r>0))return out;
    for(j=0;j<n;j++)for(i=0;i<n;i++){
      d=Math.sqrt((i-x)*(i-x)+(j-y)*(j-y))/r;
      if(d<1)out[j*n+i]+=s*(0.5+Math.cos(Math.PI*d)/2);
    }
    return out;
  }
  function bimWtrSchlick(n1,n2,cosT){
    var f0=(n1-n2)/(n1+n2);f0*=f0;
    return f0+(1-f0)*Math.pow(1-cosT,5);
  }
  function bimWtrCaustic(oldA,newA){
    if(!(newA>0))return Infinity;
    return oldA/newA;
  }
export { bimWtrDrop, bimWtrSchlick, bimWtrStep };
