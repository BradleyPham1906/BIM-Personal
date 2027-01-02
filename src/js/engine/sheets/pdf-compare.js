/* pdf-compare.js -- __acad3dV424: two versions of a page in one picture. Adapted from MarkupCraft's compare.js 0.16.0 (Apache-2.0, Copyright 2026 The Data Design Group, Inc.):
   what is on both is grey, what was only on the old one red, what is only on the new one blue. a, b, out: RGBA of the same size. */
function bimCvMix(a,b,out){
  var i,p,q,c,x,y,r,g,l,gone=0,added=0,same=0;
  for(i=0;i<out.length;i+=4){
    p=(1-(a[i]*0.299+a[i+1]*0.587+a[i+2]*0.114)/255)*(a[i+3]/255);
    q=(1-(b[i]*0.299+b[i+1]*0.587+b[i+2]*0.114)/255)*(b[i+3]/255);
    c=Math.min(p,q);
    x=Math.max(0,p-c-0.06)/0.94;y=Math.max(0,q-c-0.06)/0.94;   /* the soft edge of a line that did not change does not light up */
    r=255+(120-255)*c;g=r;l=r;
    r+=(208-r)*x;g+=(32-g)*x;l+=(32-l)*x;
    r+=(20-r)*y;g+=(90-g)*y;l+=(220-l)*y;
    out[i]=r;out[i+1]=g;out[i+2]=l;out[i+3]=255;
    if(x>0.35)gone++;else if(y>0.35)added++;else if(c>0.35)same++;
  }
  return {gone:gone,added:added,same:same};
}
export { bimCvMix };
