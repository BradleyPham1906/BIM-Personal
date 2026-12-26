/* e01-merge.mjs -- V393: every pair of lots in a real place, merged. How many merge, is the area right, and which lie side by side and do not.
     node docs/research/experiments/lots/e01-merge.mjs lots.geojson 39.9415 -75.165      the file is what the lot service answers; the point is near its middle.
   Measured on 2026-12-26 with what Philadelphia (OpenDataPhilly), New York (MapPLUTO) and Amsterdam (PDOK) answered; e01-merge.txt has the results. */
import fs from 'node:fs';const m=await import('../../../../src/js/engine/map/lots-merge.js');
const d=JSON.parse(fs.readFileSync(process.argv[2]));const la0=+process.argv[3],lo0=+process.argv[4],kx=111320*Math.cos(la0*Math.PI/180),ky=111132;
const L=d.features.filter(f=>f.geometry).map(f=>({a:f.properties.address||f.properties.Address||f.id,R:(f.geometry.type==='Polygon'?f.geometry.coordinates[0]:f.geometry.coordinates[0][0]).map(([x,y])=>[(x-lo0)*kx,-(y-la0)*ky])}));
console.log(L.length,'lots');let ok=0,bad=[],hist={};const A=R=>Math.abs(m.bimLjSize(R));
for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const r=m.bimLjMerge(L[i].R,L[j].R);if(!r)continue;const s=A(L[i].R)+A(L[j].R),e=A(r.ring)-r.holes.reduce((t,h)=>t+A(h),0)-s;ok++;if(Math.abs(e)>Math.max(0.5,s*0.01)||r.holes.length)bad.push([L[i].a,L[j].a,s.toFixed(1),e.toFixed(2),r.share.toFixed(2),r.holes.length]);}
console.log('merge',ok,'area off',bad.length);console.log(bad.slice(0,12));
// close neighbours that did not merge: distance between boundaries < .3 over a length
const pd=(p,R)=>{let b=1e9;for(let i=0;i<R.length;i++){const a=R[i],c=R[(i+1)%R.length],dx=c[0]-a[0],dz=c[1]-a[1],n=dx*dx+dz*dz,t=n?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/n)):0;b=Math.min(b,Math.hypot(a[0]+t*dx-p[0],a[1]+t*dz-p[1]));}return b;};
let miss=[];for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){if(m.bimLjMerge(L[i].R,L[j].R))continue;let c=0;const R=L[i].R;for(let k=0;k<R.length;k++){const a=R[k],b=R[(k+1)%R.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let t=0.25;t<l;t+=0.5){if(pd([a[0]+(b[0]-a[0])*t/l,a[1]+(b[1]-a[1])*t/l],L[j].R)<0.6)c++;}}if(c>4)miss.push([L[i].a,L[j].a,c/2]);}
console.log('side by side but not merged',miss.length,miss.slice(0,10));
