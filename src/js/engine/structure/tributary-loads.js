  /* __acad3dV333: what is left of V106's tributary areas (BimCraft's analysis replaced them): the half-plane clip
     the terrain and the land and water boards use. */
  /* Keeps the side of nx*x + nz*z = c where the value is <= c (Sutherland-Hodgman, one edge).
     A concave slab stays area-exact, because a half-plane is convex. */
  function bimClipHalfPlane(poly,nx,nz,c){
    var out=[],n=poly.length,i,a,b,da,db,t;
    for(i=0;i<n;i++){
      a=poly[i];b=poly[(i+1)%n];
      da=nx*a[0]+nz*a[1]-c;db=nx*b[0]+nz*b[1]-c;
      if(da<=0)out.push(a);
      if((da<0&&db>0)||(da>0&&db<0)){t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
    }
    return out;
  }
export { bimClipHalfPlane };
