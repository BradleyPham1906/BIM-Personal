/* page-setup.js -- V423 (docs/work-orders/v423/SPEC.md): what a page is set out with, without the page: its margins, columns and guides, its
   number in the set, its bleed, and how what is on a parent page stands on a page of another size. Millimetres on the paper. A sheet keeps
     mp, mpx     its parent page, and the parent's objects it does not show, having its own instead
     mg          margins {t, r, b, l}      gc   columns {n, g}      gd   guides [['v', x] or ['h', y]]
     pn          a numbering that starts here {at, st}: st one of 1 i I a A
   and the set keeps mp, the parent pages, mpd, the one new sheets get, and bl, the bleed {o, m}. Functions only: a project is read before
   this file has run. */
function bimPxNum(v,lo,hi){return typeof v==='number'&&isFinite(v)?Math.max(lo,Math.min(hi,Math.round(v*1000)/1000)):null;}
function bimPxParentId(v){return typeof v==='string'&&/^board-m\d{1,6}$/.test(v);}
/* what a file's page b has of this, good, onto its record r */
function bimPxKeep(r,b){
  var m,L,k;
  if(!b||typeof b!=='object')return r;
  if(b.mg&&typeof b.mg==='object'){m={};['t','r','b','l'].forEach(function(s){m[s]=bimPxNum(b.mg[s],0,2000)||0;});r.mg=m;}
  if(b.gc&&typeof b.gc==='object'){k=bimPxNum(b.gc.n,1,24);if(k)r.gc={n:Math.round(k),g:bimPxNum(b.gc.g,0,500)||0};}
  if(Array.isArray(b.gd)){
    L=[];b.gd.slice(0,200).forEach(function(q){var v=Array.isArray(q)&&(q[0]==='v'||q[0]==='h')?bimPxNum(q[1],-100,20000):null;if(v!==null)L.push([q[0],v]);});
    if(L.length)r.gd=L;
  }
  if(b.pn&&typeof b.pn==='object'){k=bimPxNum(b.pn.at,1,9999);r.pn={at:Math.round(k||1),st:/^[1iIaA]$/.test(b.pn.st)?b.pn.st:'1'};}
  if(bimPxParentId(r.id)){r.pf=bimPxPrefix(b.pf)||'A';return r;}
  if(bimPxParentId(b.mp)){
    r.mp=b.mp;
    if(Array.isArray(b.mpx)){L=b.mpx.filter(function(x,i){return typeof x==='string'&&/^e\d{1,6}$/.test(x)&&b.mpx.indexOf(x)===i;}).slice(0,400);if(L.length)r.mpx=L;}
  }
  return r;
}
function bimPxPrefix(v){v=typeof v==='string'?v.replace(/\s+/g,'').slice(0,4):'';return /^[A-Za-z0-9-]+$/.test(v)?v:'';}
/* the first letter no parent page has */
function bimPxNextPrefix(L){var i=0,p;do{p=bimPxNumText(++i,'A');}while(L.some(function(m){return m.pf===p;}));return p;}
function bimPxBleedKeep(q){
  var o=q&&typeof q==='object'?bimPxNum(q.o,0,50):null;
  return o===null||(!o&&q.m!==true)?null:{o:o,m:q.m===true};
}

/* ---- the numbers ---- */
function bimPxNumText(n,st){
  var s='',R=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']],k=n;
  if(st==='a'||st==='A'){while(k>0){k--;s=String.fromCharCode(65+k%26)+s;k=Math.floor(k/26);}return st==='a'?s.toLowerCase():s;}
  if(st==='i'||st==='I'){R.forEach(function(q){while(k>=q[0]){s+=q[1];k-=q[0];}});return st==='i'?s.toLowerCase():s;}
  return String(n);
}
/* the set's pages in order, [{id, pn}], as {id: its number as it is written}: one that starts a numbering is followed by the next of it */
function bimPxNumbers(seq){
  var out={},n=0,st='1';
  seq.forEach(function(p){if(p.pn){n=p.pn.at;st=p.pn.st;}else n++;out[p.id]=bimPxNumText(n,st);});
  return out;
}

/* ---- from a parent page to a page of another size ---- */
/* one direction: from a to a+w on a page P long, on one Q long. It keeps its distance to the nearer edge; what stands in the middle stays
   there; what is held near both edges (grow) is made longer or shorter. [place, length] */
function bimPxSpan(a,w,P,Q,grow){
  var l=a,r=P-a-w,near=P*0.2;
  if(Math.abs(P-Q)<0.001)return [a,w];
  if(grow&&l<near&&r<near&&Q-l-r>1)return [l,Q-l-r];
  if(Math.abs(l-r)<P*0.01)return [(Q-w)/2+(l-r)/2,w];
  return l<=r?[a,w]:[Q-r-w,w];
}
function bimPxFit(n,M,B){
  var x=n.w<0?n.x+n.w:n.x,y=n.h<0?n.y+n.h:n.y,w=Math.abs(n.w),h=Math.abs(n.h),g=!/^(ellipse|poly|star|north|sbar|tblock|revs|dim)$/.test(n.t),X,Y;
  if(Math.abs(M.w-B.w)<0.001&&Math.abs(M.h-B.h)<0.001)return n;
  X=bimPxSpan(x,w,M.w,B.w,g);Y=bimPxSpan(y,h,M.h,B.h,g);
  n.x=bimPxR(n.w<0?X[0]+X[1]:X[0]);n.y=bimPxR(n.h<0?Y[0]+Y[1]:Y[0]);n.w=bimPxR(n.w<0?-X[1]:X[1]);n.h=bimPxR(n.h<0?-Y[1]:Y[1]);
  return n;
}
function bimPxR(v){return Math.round(v*1000)/1000;}

/* ---- margins, columns, guides ---- */
/* what page B is set out with, the parent M's where it has none of its own; both sizes. {mg, gc, gd: [[way, at, whose, its place in the list]]} */
function bimPxSetOf(B,M,pb,pm){
  var gd=[];
  if(M&&M.gd)M.gd.forEach(function(q,i){gd.push([q[0],bimPxR(q[0]==='v'?bimPxSpan(q[1],0,pm.w,pb.w)[0]:bimPxSpan(q[1],0,pm.h,pb.h)[0]),'parent',i]);});
  (B.gd||[]).forEach(function(q,i){gd.push([q[0],q[1],'own',i]);});
  return {mg:B.mg||(M&&M.mg)||null,gc:B.gc||(M&&M.gc)||null,gd:gd};
}
/* the columns, from the left: [[from, to]]; none when there is one alone */
function bimPxCols(S,pg){
  var m=S.mg||{t:0,r:0,b:0,l:0},n=S.gc?S.gc.n:1,g=S.gc?S.gc.g:0,w=(pg.w-m.l-m.r-g*(n-1))/n,i,L=[];
  if(n<2||w<=0.5)return L;
  for(i=0;i<n;i++)L.push([bimPxR(m.l+i*(w+g)),bimPxR(m.l+i*(w+g)+w)]);
  return L;
}
/* the lines that can be caught: {v: [x], h: [y]} */
function bimPxLines(S,pg,bl){
  var v=[0,pg.w],h=[0,pg.h],m=S.mg;
  if(m){if(pg.w-m.l-m.r>0)v.push(m.l,pg.w-m.r);if(pg.h-m.t-m.b>0)h.push(m.t,pg.h-m.b);}
  bimPxCols(S,pg).forEach(function(c){v.push(c[0],c[1]);});
  S.gd.forEach(function(q){(q[0]==='v'?v:h).push(q[1]);});
  if(bl&&bl.o){v.push(-bl.o,pg.w+bl.o);h.push(-bl.o,pg.h+bl.o);}
  return {v:v,h:h};
}
/* a point put on the nearest line each way, within tol. {p, v, h}: v and h, the lines caught, or null */
function bimPxCatch(p,L,tol){
  function near(x,A){var b=null,d=tol;A.forEach(function(a){if(Math.abs(a-x)<=d){d=Math.abs(a-x);b=a;}});return b;}
  var v=near(p[0],L.v),h=near(p[1],L.h);
  return {p:[v===null?p[0]:v,h===null?p[1]:h],v:v,h:h};
}
/* the marks of a ruler: how many millimetres apart, the long and the short, so that the long are at least px apart */
function bimPxTicks(pxmm,imp,px){
  var L=imp?[[25.4/4,2],[25.4/2,4],[25.4,4],[50.8,4],[127,5],[254,10]]:[[1,2],[5,5],[10,10],[20,4],[50,5],[100,10],[200,4],[500,5]],i;
  for(i=0;i<L.length;i++)if(L[i][0]*pxmm>=px)return {big:L[i][0],small:L[i][0]/L[i][1]};
  return {big:L[i-1][0],small:L[i-1][0]/L[i-1][1]};
}

/* ---- the bleed ---- */
/* a page's drawing for the printer: what runs over its edge is kept as far as the bleed, and marks say where it is cut. {svg, w, h} */
function bimPxBleedSvg(svg,w,h,bl){
  var o,at,e,s='',W,H;
  if(!bl||(!bl.o&&!bl.m))return {svg:svg,w:w,h:h};
  o=bl.o;at=Math.max(2.117,o+0.5);e=bl.m?Math.ceil(at+5):o;W=bimPxR(w+2*e);H=bimPxR(h+2*e);   /* 2.117 mm is 6 points, where the marks start at the least */
  if(bl.m)[[0,-1],[w,-1],[0,1],[w,1]].forEach(function(q){
    var x=q[0],y0=q[1]<0?-at:h+at,y1=q[1]<0?-at-5:h+at+5,y=q[1]<0?0:h,x0=x?w+at:-at,x1=x?w+at+5:-at-5;
    s+='M'+bimPxR(x)+' '+bimPxR(y0)+'V'+bimPxR(y1)+'M'+bimPxR(x0)+' '+bimPxR(y)+'H'+bimPxR(x1);
  });
  return {w:W,h:H,svg:'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="'+[-e,-e,W,H].join(' ')+'" width="'+W+'mm" height="'+H+'mm">'+
    '<defs><clipPath id="a3dbleed"><rect x="'+(-o)+'" y="'+(-o)+'" width="'+bimPxR(w+2*o)+'" height="'+bimPxR(h+2*o)+'"/></clipPath></defs>'+
    '<g clip-path="url(#a3dbleed)">'+svg.replace(/<svg /,'<svg overflow="visible" ').replace(/ width="[\d.]+mm" height="[\d.]+mm"/,' width="'+w+'" height="'+h+'" x="0" y="0"')+'</g>'+
    (s?'<path d="'+s+'" fill="none" stroke="#000000" stroke-width="0.088"/>':'')+'</svg>'};
}
export {
  bimPxBleedKeep, bimPxBleedSvg, bimPxCatch, bimPxCols, bimPxFit, bimPxKeep, bimPxLines, bimPxNextPrefix,
  bimPxNumbers, bimPxParentId, bimPxPrefix, bimPxR, bimPxSetOf, bimPxTicks
};
