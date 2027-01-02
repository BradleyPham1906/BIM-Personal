/* issue-match.js -- __acad3dV432 (docs/work-orders/v432/SPEC.md): the plain part of a new issue: which page is which sheet, where two pages differ, and the
   words that name a sheet. It needs no page. */
var A3D_ISM={num:/^[A-Z]{1,3}[-. ]?\d{1,4}(?:[.-]\d{1,3})?[A-Z]?$/};
/* A-101, A 101 and a101 are one number; A1.1 and A11 are two */
function bimIsNum(s){return String(s||'').toUpperCase().replace(/[\s\u2010-\u2015-]+/g,'');}
/* the set's issues, kept with it: [{id, no, nm, d: the day, src: its PDF, pg: [{id: the sheet, num, nm, e: the paper round it, mm}]}] */
function bimIsKeepAll(L){
  var seen={},out=[];
  (Array.isArray(L)?L:[]).forEach(function(q){
    if(!q||!/^i\d{1,5}$/.test(q.id)||seen[q.id]||!/^d[0-9a-f]{16}$/.test(q.src)||!Array.isArray(q.pg)||out.length>=100)return;
    seen[q.id]=1;
    out.push({id:q.id,no:Math.max(1,Math.round(+q.no)||1),nm:String(q.nm||'Issue').replace(/\s+/g,' ').trim().slice(0,80),d:/^\d{4}-\d\d-\d\d$/.test(q.d)?q.d:'',src:q.src,
      pg:q.pg.filter(function(p){return p&&typeof p.id==='string';}).slice(0,2000).map(function(p){return {id:p.id.slice(0,80),num:String(p.num||'').slice(0,40),nm:String(p.nm||'').slice(0,120),e:Math.max(0,Math.min(200,+p.e||0))};})});
  });
  return out.length?out:null;
}
/* the number a page gives itself: of the words that look like one, the largest, and of those as large the one nearest the corner a title block is in.
   W: [[word, x, y, w, h]], parts of the page */
function bimIsGuess(W){
  var best='',top=0;
  (W||[]).forEach(function(w){
    var s=String(w[0]).trim().toUpperCase(),v;
    if(!A3D_ISM.num.test(s)||w[1]<0.6&&w[2]<0.75)return;
    v=w[4]*100+0.6*(w[1]+w[3]/2)+0.6*(w[2]+w[4]/2);
    if(v>top){top=v;best=s;}
  });
  return best;
}
/* S: [{id, nums: what it may be called, best first, p: its page in the file it has}], G: [{p, nums}] -> {on: {page: sheet's id}, new: [pages], gone: [ids], how: 'num' or 'order'} */
function bimIsMatch(S,G){
  var on={},used={},n=0,k,most=0;
  function pass(a,b){
    S.forEach(function(s){
      var x=bimIsNum(s.nums[a]),L;
      if(!x||used[s.id])return;
      L=G.filter(function(g){return !on[g.p]&&bimIsNum(g.nums[b])===x;});
      if(L.length===1){on[L[0].p]=s.id;used[s.id]=1;n++;}
    });
  }
  S.concat(G).forEach(function(q){most=Math.max(most,q.nums.length);});
  for(k=0;k<most*most;k++)pass(k%most,Math.floor(k/most));
  if(!n){   /* no numbers to go by: page 1 is page 1 */
    S.forEach(function(s){if(!used[s.id]&&G.some(function(g){return g.p===s.p&&!on[g.p];})){on[s.p]=s.id;used[s.id]=1;}});
  }
  return {on:on,'new':G.filter(function(g){return !on[g.p];}).map(function(g){return g.p;}),gone:S.filter(function(s){return !used[s.id];}).map(function(s){return s.id;}),how:n?'num':'order'};
}
/* ---- where two pictures of a page differ. a, b: RGBA, W by H; o: {near: dots a line may have moved, cell: dots, skip: [[x, y, w, h]], most} -> [[x, y, w, h]] ---- */
function bimIsDark(a,n){var d=new Uint8Array(n),i,j;for(i=0,j=0;i<n;i++,j+=4)d[i]=Math.round((255-(a[j]*0.299+a[j+1]*0.587+a[j+2]*0.114))*a[j+3]/255);return d;}
/* the darkest within r dots, across then down */
function bimIsWide(d,W,H,r){
  var t=new Uint8Array(d.length),o=new Uint8Array(d.length),x,y,k,m,i;
  for(y=0;y<H;y++)for(x=0;x<W;x++){m=0;i=y*W+x;for(k=Math.max(0,x-r);k<=Math.min(W-1,x+r);k++)if(d[i+k-x]>m)m=d[i+k-x];t[i]=m;}
  for(y=0;y<H;y++)for(x=0;x<W;x++){m=0;for(k=Math.max(0,y-r);k<=Math.min(H-1,y+r);k++)if(t[k*W+x]>m)m=t[k*W+x];o[y*W+x]=m;}
  return o;
}
function bimIsSpots(a,b,W,H,o){
  var n=W*H,A=bimIsDark(a,n),B=bimIsDark(b,n),Aw=bimIsWide(A,W,H,o.near),Bw=bimIsWide(B,W,H,o.near),c=o.cell,cw=Math.ceil(W/c),ch=Math.ceil(H/c),C=new Uint16Array(cw*ch),x,y,i,g,R;
  for(y=0;y<H;y++)for(x=0;x<W;x++){i=y*W+x;if(A[i]-Bw[i]>64||B[i]-Aw[i]>64)C[Math.floor(y/c)*cw+Math.floor(x/c)]++;}
  (o.skip||[]).forEach(function(q){
    var x1=Math.min(cw,Math.ceil((q[0]+q[2])/c)),y1=Math.min(ch,Math.ceil((q[1]+q[3])/c)),u,v;
    for(v=Math.max(0,Math.floor(q[1]/c));v<y1;v++)for(u=Math.max(0,Math.floor(q[0]/c));u<x1;u++)C[v*cw+u]=0;
  });
  for(g=2;;g=g*2+1){   /* too many to read: those near each other are one */
    R=bimIsJoin(C,cw,ch,g);
    if(R.length<=(o.most||30)||g>Math.max(cw,ch))break;
  }
  return R.map(function(q){return [q[0]*c,q[1]*c,Math.min(W,q[2]*c)-q[0]*c,Math.min(H,q[3]*c)-q[1]*c];});
}
/* cells with something in them, and those g cells from them, as one box; boxes that overlap as one */
function bimIsJoin(C,cw,ch,g){
  var seen=new Uint8Array(C.length),R=[],i,Q,q,x,y,u,v,j,b,k,hit;
  for(i=0;i<C.length;i++){
    if(C[i]<2||seen[i])continue;
    Q=[i];seen[i]=1;b=[cw,ch,0,0];
    while(Q.length){
      q=Q.pop();x=q%cw;y=(q-x)/cw;b=[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x+1),Math.max(b[3],y+1)];
      for(v=Math.max(0,y-g);v<=Math.min(ch-1,y+g);v++)for(u=Math.max(0,x-g);u<=Math.min(cw-1,x+g);u++){j=v*cw+u;if(C[j]>1&&!seen[j]){seen[j]=1;Q.push(j);}}
    }
    R.push(b);
  }
  do{
    hit=false;
    for(j=0;j<R.length&&!hit;j++)for(k=j+1;k<R.length&&!hit;k++)if(R[j][0]<=R[k][2]&&R[k][0]<=R[j][2]&&R[j][1]<=R[k][3]&&R[k][1]<=R[j][3]){
      R[j]=[Math.min(R[j][0],R[k][0]),Math.min(R[j][1],R[k][1]),Math.max(R[j][2],R[k][2]),Math.max(R[j][3],R[k][3])];R.splice(k,1);hit=true;
    }
  }while(hit);
  return R.sort(function(p,q){return p[1]-q[1]||p[0]-q[0];});
}
/* ---- the words that name a sheet. W: [{s, x, y, w, h}], M: {number, as bimIsNum has it: the sheet}, me: the sheet they are on, wide(s): how long it is -> [{to, x, y, w, h}] ---- */
function bimIsNamed(W,M,me,wide){
  var out=[];
  W.forEach(function(w){
    var s=String(w.s),r=/[^\s\/(),;:"'\[\]]+/g,m,t,to,z;
    while((m=r.exec(s))){
      t=m[0].replace(/[.!?]+$/,'');
      if(t.length<2||!/\d/.test(t)||!/^[A-Za-z]/.test(t))continue;
      to=M.hasOwnProperty(bimIsNum(t))?M[bimIsNum(t)]:null;
      if(!to||to===me)continue;
      if(w.h>w.w*1.5&&s.length>2){out.push({to:to,x:w.x,y:w.y,w:w.w,h:w.h});continue;}   /* it reads upwards: the whole of it */
      z=wide(s)||1;
      out.push({to:to,x:w.x+w.w*wide(s.slice(0,m.index))/z,y:w.y,w:w.w*wide(t)/z,h:w.h});
    }
  });
  return out;
}
/* every number in the set that one sheet alone has */
function bimIsNums(L){
  var M={},two={};
  L.forEach(function(q){var k=bimIsNum(q.num);if(k.length<2||!/\d/.test(k))return;if(M.hasOwnProperty(k))two[k]=1;else M[k]=q.id;});
  Object.keys(two).forEach(function(k){delete M[k];});
  return M;
}
export { bimIsGuess, bimIsKeepAll, bimIsMatch, bimIsNamed, bimIsNum, bimIsNums, bimIsSpots };
