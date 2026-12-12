

  /* ================= __acad3dV235: Graph analysis and user paths, the pure part =================
     docs/research/research-program-to-plan.md, its anthropocity-features.md and algorithms.md, and
     docs/work-orders/v235/SPEC.md. The programme read as a network: bridges and articulation points, hubs, depth,
     clusters (Louvain with a resolution), user paths and their coverage, walk-through rooms, the shape of a building's
     rooms. Each function is a work order, added below as it is built; none uses another file's names. */

  /* WO-01: the network's edges: one per pair of known rooms (the first met), weight 3, 2 or 1 for strength 1, 2 or 3 */
  function bimGlEdges(ids,links){
    var K={},E=[],seen={},i,l,a,b,t;
    for(i=0;i<(ids||[]).length;i++)K[ids[i]]=1;
    for(i=0;i<(links||[]).length;i++){
      l=links[i];
      if(!l||typeof l!=='object'||l.status==='rejected')continue;
      a=l.a;b=l.b;
      if(a===b||!K.hasOwnProperty(a)||!K.hasOwnProperty(b))continue;
      if(b<a){t=a;a=b;b=t;}
      if(seen[a+'|'+b])continue;
      seen[a+'|'+b]=1;
      E.push({a:a,b:b,w:l.strength===1?3:l.strength===3?1:2});
    }
    return E;
  }
  /* the sorted neighbours of each id, and the weights */
  function bimGlAdj(ids,links){
    var A={},W={},E=bimGlEdges(ids,links),i,k;
    for(i=0;i<ids.length;i++){A[ids[i]]=[];W[ids[i]]={};}
    for(i=0;i<E.length;i++){A[E[i].a].push(E[i].b);A[E[i].b].push(E[i].a);W[E[i].a][E[i].b]=E[i].w;W[E[i].b][E[i].a]=E[i].w;}
    for(k in A)if(A.hasOwnProperty(k))A[k].sort();
    return {A:A,W:W,E:E};
  }
  function bimGlSorted(ids){return (ids||[]).slice().sort();}
  /* the connected parts, in sorted order of their first member */
  function bimGlParts(S,A){
    var seen={},P=[],i,q,j,v,part;
    for(i=0;i<S.length;i++){
      if(seen[S[i]])continue;
      part=[];q=[S[i]];seen[S[i]]=1;
      while(q.length){v=q.shift();part.push(v);for(j=0;j<A[v].length;j++)if(!seen[A[v][j]]){seen[A[v][j]]=1;q.push(A[v][j]);}}
      P.push(part);
    }
    return P;
  }

  /* WO-02: articulation points and bridges (Tarjan's low-links), each bridge with the rooms on either side */
  function bimGlBlocks(ids,links,minSep){
    var S=bimGlSorted(ids),G=bimGlAdj(S,links),A=G.A,disc={},low={},size={},art={},B=[],t=0,ms=minSep>0?minSep:1,i,P,comp={},cs={};
    P=bimGlParts(S,A);
    for(i=0;i<P.length;i++)P[i].forEach(function(v){comp[v]=i;cs[i]=P[i].length;});
    function dfs(u,parent){
      var ch=0,j,v;
      disc[u]=low[u]=++t;size[u]=1;
      for(j=0;j<A[u].length;j++){
        v=A[u][j];
        if(!disc[v]){
          ch++;dfs(v,u);size[u]+=size[v];
          low[u]=Math.min(low[u],low[v]);
          if(parent!==null&&low[v]>=disc[u])art[u]=1;
          if(low[v]>disc[u]){
            var n=cs[comp[u]],a=u<v?u:v,b=u<v?v:u,s=size[v];
            B.push({a:a,b:b,sides:v===b?[n-s,s]:[s,n-s]});
          }
        }else if(v!==parent)low[u]=Math.min(low[u],disc[v]);
      }
      if(parent===null&&ch>1)art[u]=1;
    }
    for(i=0;i<S.length;i++)if(!disc[S[i]])dfs(S[i],null);
    return {articulation:Object.keys(art).sort(),bridges:B.filter(function(x){return Math.min(x.sides[0],x.sides[1])>=ms;}).sort(function(p,q){var x=p.a+'|'+p.b,y=q.a+'|'+q.b;return x<y?-1:x>y?1:0;})};
  }

  /* WO-03: hub scores: the sum of a room's edge weights */
  function bimGlHubs(ids,links){
    var S=bimGlSorted(ids),E=bimGlEdges(S,links),H={},i,top=null,max=0,sum=0;
    for(i=0;i<(ids||[]).length;i++)H[ids[i]]=0;
    for(i=0;i<E.length;i++){H[E[i].a]+=E[i].w;H[E[i].b]+=E[i].w;}
    for(i=0;i<S.length;i++){sum+=H[S[i]];if(top===null||H[S[i]]>max){top=S[i];max=H[S[i]];}}
    return {hub:H,top:top,max:max,avg:S.length?sum/S.length:0};
  }

  /* WO-04: depth in hops from the centre (least eccentricity) of the largest connected part */
  function bimGlDepth(ids,links){
    var S=bimGlSorted(ids),A=bimGlAdj(S,links).A,P,big=null,i,j,best=null,be=Infinity,D=null,sum=0,max=0,n=0;
    if(!S.length)return {centre:null,depth:{},avg:0,max:0};
    function bfs(s){var d={},q=[s],v,k;d[s]=0;while(q.length){v=q.shift();for(k=0;k<A[v].length;k++)if(!d.hasOwnProperty(A[v][k])){d[A[v][k]]=d[v]+1;q.push(A[v][k]);}}return d;}
    P=bimGlParts(S,A);
    for(i=0;i<P.length;i++)if(!big||P[i].length>big.length)big=P[i];
    big=big.slice().sort();
    for(i=0;i<big.length;i++){
      var d=bfs(big[i]),e=0;
      for(j in d)if(d.hasOwnProperty(j))e=Math.max(e,d[j]);
      if(e<be){be=e;best=big[i];D=d;}
    }
    for(j in D)if(D.hasOwnProperty(j)&&j!==best){sum+=D[j];max=Math.max(max,D[j]);n++;}
    return {centre:best,depth:D,avg:n?sum/n:0,max:max};
  }

  /* WO-05: clusters by Louvain with a resolution, deterministic, each split into its connected parts */
  function bimGlLouvain(ids,links,gamma){
    var g=gamma>0?gamma:1,S=bimGlSorted(ids),N=S.length,ix={},E,m=0,i,j,k,mem=[],adj,sl,n,comm,tot,kk,moved,any,c,best,bg,cand,wc,gain,map,nc,nadj,nsl,key,P,out={},seen,parts,K,In;
    for(i=0;i<N;i++){ix[S[i]]=i;mem.push(i);}
    E=bimGlEdges(S,links);
    for(i=0;i<E.length;i++)m+=E[i].w;
    adj=[];sl=[];
    for(i=0;i<N;i++){adj.push({});sl.push(0);}
    for(i=0;i<E.length;i++){var a=ix[E[i].a],b=ix[E[i].b];adj[a][b]=(adj[a][b]||0)+E[i].w;adj[b][a]=(adj[b][a]||0)+E[i].w;}
    n=N;
    while(n>0&&m>0){
      kk=[];for(i=0;i<n;i++){var s=2*sl[i];for(k in adj[i])if(adj[i].hasOwnProperty(k))s+=adj[i][k];kk.push(s);}
      comm=[];tot=[];for(i=0;i<n;i++){comm.push(i);tot.push(kk[i]);}
      any=false;
      do{
        moved=false;
        for(i=0;i<n;i++){
          c=comm[i];tot[c]-=kk[i];
          wc={};wc[c]=0;
          for(k in adj[i])if(adj[i].hasOwnProperty(k)){j=+k;wc[comm[j]]=(wc[comm[j]]||0)+adj[i][k];}
          cand=Object.keys(wc).map(Number).sort(function(x,y){return x-y;});
          best=null;bg=-Infinity;
          for(j=0;j<cand.length;j++){gain=wc[cand[j]]-g*tot[cand[j]]*kk[i]/(2*m);if(best===null||gain>bg+1e-12){best=cand[j];bg=gain;}}
          comm[i]=best;tot[best]+=kk[i];
          if(best!==c){moved=true;any=true;}
        }
      }while(moved);
      if(!any)break;
      map={};nc=0;
      for(i=0;i<n;i++)if(!map.hasOwnProperty(comm[i]))map[comm[i]]=nc++;
      for(i=0;i<N;i++)mem[i]=map[comm[mem[i]]];
      nadj=[];nsl=[];for(i=0;i<nc;i++){nadj.push({});nsl.push(0);}
      for(i=0;i<n;i++){
        var ci=map[comm[i]];nsl[ci]+=sl[i];
        for(k in adj[i])if(adj[i].hasOwnProperty(k)){j=+k;if(j<i)continue;var cj=map[comm[j]];
          if(ci===cj)nsl[ci]+=adj[i][k];else{nadj[ci][cj]=(nadj[ci][cj]||0)+adj[i][k];nadj[cj][ci]=(nadj[cj][ci]||0)+adj[i][k];}}
      }
      var fell=nc<n;
      adj=nadj;sl=nsl;n=nc;
      if(!fell)break;
    }
    /* each community split into its connected parts, numbered by their earliest sorted member */
    var A=bimGlAdj(S,links).A,num=0;seen={};
    for(i=0;i<N;i++){
      if(seen[S[i]])continue;
      var q=[S[i]],v;seen[S[i]]=1;
      while(q.length){v=q.shift();out[v]=num;for(k=0;k<A[v].length;k++){var u=A[v][k];if(!seen[u]&&mem[ix[u]]===mem[ix[S[i]]]){seen[u]=1;q.push(u);}}}
      num++;
    }
    K={};In={};
    for(i=0;i<N;i++){K[out[S[i]]]=K[out[S[i]]]||0;In[out[S[i]]]=In[out[S[i]]]||0;}
    for(i=0;i<E.length;i++){K[out[E[i].a]]+=E[i].w;K[out[E[i].b]]+=E[i].w;if(out[E[i].a]===out[E[i].b])In[out[E[i].a]]+=E[i].w;}
    var Q=0;
    if(m>0)for(key in K)if(K.hasOwnProperty(key))Q+=In[key]/m-g*Math.pow(K[key]/(2*m),2);
    return {community:out,count:num,modularity:Q};
  }

  /* WO-06: the rooms on at least one path, and those on none, in order */
  function bimGlCoverage(paths,ids){
    var on={},i,j,c=0,miss=[];
    for(i=0;i<(paths||[]).length;i++){var p=paths[i];if(!p||!p.rooms)continue;for(j=0;j<p.rooms.length;j++)on[p.rooms[j]]=1;}
    for(i=0;i<(ids||[]).length;i++){if(on.hasOwnProperty(ids[i]))c++;else miss.push(ids[i]);}
    return {covered:c,total:(ids||[]).length,missing:miss};
  }

  /* WO-07: a walk-through room guessed from its name */
  var BIM_GL_OPEN={lobby:1,foyer:1,waiting:1,reception:1,atrium:1,entrance:1,entry:1,concourse:1,lounge:1,corridor:1,circulation:1,vestibule:1};
  function bimGlOpenGuess(name){
    var W=String(name||'').toLowerCase().split(/[^a-z]+/),i;
    for(i=0;i<W.length;i++)if(W[i]&&BIM_GL_OPEN.hasOwnProperty(W[i]))return 'open';
    return 'closed';
  }

  /* WO-08: the principal axes of points: the long and short extents, their ratio and the long axis's angle */
  function bimGlAxes(points){
    var P=(points||[]).filter(function(p){return p&&isFinite(p[0])&&isFinite(p[1]);}),n=P.length,cx=0,cy=0,sxx=0,syy=0,sxy=0,i,a,c,s,lo1=Infinity,hi1=-Infinity,lo2=Infinity,hi2=-Infinity,u,v,M,m,t;
    if(n<2)return {major:0,minor:0,aspect:null,angle:0};
    for(i=0;i<n;i++){cx+=P[i][0];cy+=P[i][1];}
    cx/=n;cy/=n;
    for(i=0;i<n;i++){u=P[i][0]-cx;v=P[i][1]-cy;sxx+=u*u;syy+=v*v;sxy+=u*v;}
    a=0.5*Math.atan2(2*sxy,sxx-syy);c=Math.cos(a);s=Math.sin(a);
    for(i=0;i<n;i++){u=P[i][0]*c+P[i][1]*s;v=-P[i][0]*s+P[i][1]*c;lo1=Math.min(lo1,u);hi1=Math.max(hi1,u);lo2=Math.min(lo2,v);hi2=Math.max(hi2,v);}
    M=hi1-lo1;m=hi2-lo2;
    if(m>M){t=M;M=m;m=t;a=a>0?a-Math.PI/2:a+Math.PI/2;}
    return {major:M,minor:m,aspect:m>1e-12?M/m:null,angle:a};
  }

  /* WO-09: a path suggested breadth first from a room, its strongest links first */
  function bimGlSuggestPath(ids,links,start){
    var K={},N={},i,l,seen={},out=[],q,v,j;
    for(i=0;i<(ids||[]).length;i++){K[ids[i]]=1;N[ids[i]]=[];}
    if(!K.hasOwnProperty(start))return null;
    for(i=0;i<(links||[]).length;i++){
      l=links[i];
      if(!l||l.status==='rejected'||l.a===l.b||!K.hasOwnProperty(l.a)||!K.hasOwnProperty(l.b))continue;
      var s=l.strength===1||l.strength===2||l.strength===3?l.strength:2;
      N[l.a].push({id:l.b,s:s});N[l.b].push({id:l.a,s:s});
    }
    q=[start];seen[start]=1;
    while(q.length){
      v=q.shift();out.push(v);
      N[v].sort(function(x,y){return x.s-y.s||(x.id<y.id?-1:x.id>y.id?1:0);});
      for(j=0;j<N[v].length;j++)if(!seen[N[v][j].id]){seen[N[v][j].id]=1;q.push(N[v][j].id);}
    }
    return {name:'Suggested from '+start,rooms:out,freq:'primary',status:'suggested'};
  }
export {
  bimGlAxes, bimGlBlocks, bimGlCoverage, bimGlDepth, bimGlHubs, bimGlLouvain, bimGlOpenGuess, bimGlSuggestPath
};
