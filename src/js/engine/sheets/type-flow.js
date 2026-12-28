import { bimTsPara, bimTsParts, bimTsPt } from './type-set.js';

/* type-flow.js -- V423 (docs/work-orders/v423/SPEC.md): one story through several frames, and lines that go round what stands in their way;
   without the page. A text keeps
     nx      the frame its words go on in: 'e12' on its own page, 'board-c3:e12' on another. The words and their settings are the first frame's
     iw      it takes no notice of what is in its way
   and an object keeps tw, how text goes round it: {k: 'box', 'shape' or 'jump', o: how far off, mm, s: 'both', 'left', 'right' or 'large', the
   side the text may stand on}. Millimetres from the frame's own corner. */
function bimFwKinds(){return [['','Text runs over it'],['box','Text goes round its box'],['shape','Text goes round its shape'],['jump','Text stops above it and goes on below']];}
function bimFwSides(){return [['both','On both sides'],['large','On the wider side'],['left','On its left only'],['right','On its right only']];}
/* which objects text can go round */
function bimFwCan(t){return /^(image|rect|ellipse|poly|star|pline|map|sched|text|kpi|rchart|legend)$/.test(t);}
function bimFwRef(v){return typeof v==='string'&&/^(board-c\d{1,6}:)?e\d{1,6}$/.test(v);}
/* what a file's object n has of this, good, onto its record r */
function bimFwKeep(n,r){
  var q=n.tw;
  if(q&&typeof q==='object'&&bimFwCan(n.t)&&/^(box|shape|jump)$/.test(q.k))r.tw={k:q.k,o:typeof q.o==='number'&&isFinite(q.o)?Math.max(0,Math.min(200,Math.round(q.o*1000)/1000)):3,s:/^(left|right|large)$/.test(q.s)?q.s:'both'};
  if(typeof n.po==='string'&&/^e\d{1,6}$/.test(n.po))r.po=n.po;   /* the parent page's object it stands for */
  if(n.t!=='text')return r;
  if(n.iw===true)r.iw=true;
  if(bimFwRef(n.nx)&&!r.bind&&!r.ro&&n.nx!==n.id)r.nx=n.nx;
  return r;
}
/* ---- what is in the way ---- */
/* what an object shuts off between the heights y0 and y1: [from, to], or null */
function bimFwBand(o,y0,y1){
  var g=o.o,a,b,d,x,lo=Infinity,hi=-Infinity,Y0=y0-g,Y1=y1+g;
  if(o.k==='shape'&&o.ell){
    a=o.w/2+g;b=o.h/2+g;d=o.y+o.h/2;d=y0<=d&&d<=y1?0:Math.min(Math.abs(y0-d),Math.abs(y1-d));
    if(d>=b)return null;
    x=a*Math.sqrt(1-d*d/(b*b));return [o.x+o.w/2-x,o.x+o.w/2+x];
  }
  if(o.k==='shape'&&o.pts){
    o.pts.forEach(function(p,i,L){
      var q=L[(i+1)%L.length],t0,t1,s;
      if(Math.max(p[1],q[1])<=Y0||Math.min(p[1],q[1])>=Y1)return;
      s=q[1]-p[1];t0=0;t1=1;
      if(Math.abs(s)>1e-9){t0=Math.max(0,Math.min(1,(Y0-p[1])/s));t1=Math.max(0,Math.min(1,(Y1-p[1])/s));}
      [t0,t1].forEach(function(t){var v=p[0]+(q[0]-p[0])*t;lo=Math.min(lo,v);hi=Math.max(hi,v);});
    });
    return hi<lo?null:[lo-g,hi+g];
  }
  if(y1<=o.y-g+1e-6||y0>=o.y+o.h+g-1e-6)return null;
  return o.k==='jump'?[-1e9,1e9]:[o.x-g,o.x+o.w+g];
}
/* the free parts of a column from x0 to x1 between two heights, none narrower than least */
function bimFwRoom(obs,x0,x1,y0,y1,least){
  var L=[[x0,x1]];
  obs.forEach(function(o){
    var b=bimFwBand(o,y0,y1),l,r,out=[];
    if(!b||b[1]<=x0||b[0]>=x1)return;
    l=b[0];r=b[1];
    if(o.s==='left'||(o.s==='large'&&l-x0>=x1-r))r=1e9;
    else if(o.s==='right'||o.s==='large')l=-1e9;
    L.forEach(function(q){if(r<=q[0]||l>=q[1]){out.push(q);return;}if(l>q[0])out.push([q[0],l]);if(r<q[1])out.push([r,q[1]]);});
    L=out;
  });
  return L.filter(function(q){return q[1]-q[0]>=Math.min(least,x1-x0)-1e-6;});
}
/* ---- the lines ---- */
/* n: the words and their settings; F: the frames, [{w, h, cols, gut, fit, obs}]; the rest as bimTsLay has it. {f: [{w, h, lines, from, to}],
   over}: a frame's lines from its own corner, the words it shows, and how many lines are left when the last is full */
function bimFwLay(n,F,S,wide,high,s){
  var words=s===undefined?String(n.s||''):String(s),live=s!==undefined&&s!==n.s,P=[],at=0,lo,hi,mid,i,R;
  words.split('\n').forEach(function(p,pi){
    var Q=bimTsPara(n,S,wide,words,p,pi,at,live),x=at,up=0,dn=0;
    (Q.segs.length?Q.segs:[[0,0,Q.k]]).forEach(function(g){var m=high(g[2]),e=(Q.k.lh*g[2].fs*bimTsPt()-m[0]-m[1])/2;up=Math.max(up,m[0]+e);dn=Math.max(dn,m[1]+e);});
    P.push({q:Q,k:Q.k,a:at,b:at+p.length,H:up+dn,parts:bimTsParts(p).map(function(t){var r=[x,x+t.length,/^\s/.test(t)];x+=t.length;return r;})});
    at+=p.length+1;
  });
  function sum(L){return L.reduce(function(m,q){return m+q.w;},0);}
  /* as many words as go in a room, from place pos of a paragraph. all: the room is a whole column, so something must go in */
  function fill(p,pos,room,cw,all){
    var line=[],lw=0,k=0,t,L,w,j,e;
    while(k<p.parts.length&&p.parts[k][1]<=pos)k++;
    for(;k<p.parts.length;k++){
      t=p.parts[k];L=p.q.pieces(Math.max(t[0],pos),t[1]);w=sum(L);
      if(!t[2]&&lw+w>room+1e-6){
        if(line.some(function(q){return /\S/.test(q.t);})||(!all&&w<=cw))break;
        for(j=pos;j<t[1];j=e){   /* longer than a line by itself: cut where it must be */
          e=/[\ud800-\udbff]/.test(words.charAt(j))&&j+1<t[1]?j+2:j+1;L=p.q.pieces(j,e);w=sum(L);
          if(lw+w>room+1e-6&&(line.length||!all))break;
          line=line.concat(L);lw+=w;
        }
        pos=j;
        if(pos<t[1])break;
        continue;
      }
      line=line.concat(L);lw+=w;pos=t[1];
    }
    return {line:line,pos:pos};
  }
  function set(p,line,x,room,ind,last){
    var runs=[],gaps=0,w=0,ws=0,al=p.k.al;
    if(!last)while(line.length&&/^\s+$/.test(line[line.length-1].t))line.pop();
    line.forEach(function(q){var z=runs[runs.length-1];if(z&&z.k===q.k)z.t+=q.t;else runs.push({t:q.t,k:q.k});});
    runs.forEach(function(r){r.w=wide(r.t,r.k);w+=r.w;gaps+=(r.t.match(/ /g)||[]).length;});
    if(al==='justify'&&!last&&gaps&&room>w)ws=(room-w)/gaps;
    w=0;runs.forEach(function(r){r.x=w;r.w+=ws*(r.t.match(/ /g)||[]).length;w+=r.w;});
    return {x:x+ind+(al==='center'?(room-w)/2:al==='right'?room-w:0),w:w,ws:ws,runs:runs};
  }
  /* all of it set; colh: how high a frame that follows its words lets its columns be */
  function run(colh){
    var G=F.concat([{w:F[F.length-1].w,h:Infinity,cols:F[F.length-1].cols,gut:F[F.length-1].gut,fit:'rest',obs:[]}]),out=G.map(function(){return {lines:[],h:0,from:null,to:null};}),fi=0,c=0,y=0,gap=0,top=true,any=false,over=0;
    P.forEach(function(p){
      var pos=p.a,first=true,yy,f,cw,L,ind,x0,put,up,dn,end,lim,all;
      do{
        yy=top?0:y+gap+(first?p.k.sb*bimTsPt():0);
        for(;;){
          f=G[fi];cw=Math.max(0.5,(f.w-(f.gut||0)*((f.cols||1)-1))/(f.cols||1));lim=f.fit==='fixed'?f.h:f.fit==='rest'?Infinity:colh;
          if(yy+p.H>lim+1e-6&&(yy>0||any||F.length>1)){c++;yy=0;top=true;if(c>=(f.cols||1)){if(f.fit!=='fixed'&&c<50&&f.fit!=='rest')over=1;fi++;c=0;}continue;}
          ind=first?p.k.ti:0;x0=c*(cw+(f.gut||0));
          L=f.obs.length?bimFwRoom(f.obs,x0,x0+cw,yy,yy+p.H,Math.max(3,2.5*p.k.fs*bimTsPt())):[[x0,x0+cw]];
          put=[];end=pos;up=dn=0;
          L.forEach(function(q){
            var d=end===pos?ind:0,r;
            if(put.length&&end>=p.b)return;
            all=q[1]-q[0]>=cw-1e-6;
            r=fill(p,end,q[1]-q[0]-d,cw,all);
            if(r.pos===end&&p.b>end)return;
            put.push([r.line,q[0],q[1]-q[0]-d,d,r.pos>=p.b]);end=r.pos;
          });
          if(put.length)break;
          yy+=0.5;
        }
        if(out[fi].from===null)out[fi].from=pos;
        put=put.map(function(q){return set(p,q[0],q[1],q[2],q[3],q[4]);});
        put.forEach(function(l){(l.runs.length?l.runs:[{k:p.k}]).forEach(function(r){var m=high(r.k),e=(p.k.lh*r.k.fs*bimTsPt()-m[0]-m[1])/2;up=Math.max(up,m[0]+e);dn=Math.max(dn,m[1]+e);});});
        put.forEach(function(l){l.y=yy+up;if(l.runs.length)out[fi].lines.push(l);});
        if(f.fit==='rest')over++;
        y=yy+up+dn;out[fi].h=Math.max(out[fi].h,y);out[fi].to=end;
        pos=end;top=false;any=true;gap=pos>=p.b?p.k.sa*bimTsPt():0;first=false;
      }while(pos<p.b);
    });
    out.pop();
    return {f:out.map(function(o,i){return {w:F[i].w,h:F[i].fit==='fixed'?F[i].h:o.h,lines:o.lines,from:o.from,to:o.to};}),over:over};
  }
  if(F[0].fit==='fixed'||!(F[0].cols>1))return run(Infinity);
  R=run(1e6);lo=0;hi=R.f[0].h;   /* columns as short, and so as level, as they can be */
  for(i=0;i<24&&hi-lo>0.05;i++){mid=(lo+hi)/2;R=run(mid);if(R.over||R.f[0].h>mid+1e-6)lo=mid;else hi=mid;}
  return run(hi+1e-6);
}
/* ---- the chains ---- */
/* the frames of the set's pages in their order, [{id, objs}], as chains: {of: {key: chain}, L: [chain]}, a chain [{b, n}] of two or more and a
   key 'page:object'. A frame has one before it at the most, the first that asks; none goes round in a ring */
function bimFwChains(pages){
  var at={},nx={},pv={},out={of:{},L:[]};
  pages.forEach(function(B){(B.objs||[]).forEach(function(n){if(n.t==='text'&&!n.bind&&!n.ro)at[B.id+':'+n.id]={b:B.id,n:n};});});
  pages.forEach(function(B){(B.objs||[]).forEach(function(n){
    var a=B.id+':'+n.id,z,k;
    if(!n.nx||!at[a])return;
    z=n.nx.indexOf(':')<0?B.id+':'+n.nx:n.nx;
    if(!at[z]||pv[z]||z===a)return;
    for(k=z;k;k=nx[k])if(k===a)return;
    nx[a]=z;pv[z]=a;
  });});
  Object.keys(nx).forEach(function(a){
    var k=a,C=[];
    if(pv[a])return;
    for(;k;k=nx[k]){C.push(at[k]);out.of[k]=C;}
    out.L.push(C);
  });
  return out;
}
/* the name frame b:n goes by from a frame on page a */
function bimFwTo(a,b,id){return a===b?id:b+':'+id;}
/* words added to a story's end, with the styles they have; the settings to put on it */
function bimFwJoin(a,b){
  var s=String(a.s||''),t=String(b.s||''),glue=s&&t?'\n':'',np=s?s.split('\n').length:0,o={s:s+glue+t},d=s.length+glue.length,L,q;
  if(!t)return {s:s,pp:a.pp||null,rr:a.rr||null};
  L=(a.rr||[]).concat((b.rr||[]).map(function(r){return [r[0]+d,r[1]+d,r[2]];}));o.rr=L.length?L:null;
  L=[];for(q=0;q<np;q++)L.push((a.pp&&a.pp[q])||'');
  t.split('\n').forEach(function(x,i){L.push((b.pp&&b.pp[i])||(s&&b.ps&&b.ps!==a.ps?b.ps:''));});
  o.pp=L.some(function(v){return v;})?L:null;
  return o;
}
/* some of a text's words, from place a to b, as a text of its own: what to set on a copy */
function bimFwPart(n,a,b){
  var s=String(n.s||''),p0,rr,pp;
  a=a||0;b=Math.max(a,b===undefined||b===null?s.length:b);
  p0=s.slice(0,a).split('\n').length-1;
  rr=(n.rr||[]).map(function(r){return [Math.max(a,r[0])-a,Math.min(b,r[1])-a,r[2]];}).filter(function(r){return r[1]>r[0];});
  pp=n.pp?n.pp.slice(p0,p0+s.slice(a,b).split('\n').length):[];
  return {s:s.slice(a,b),rr:rr.length?rr:null,pp:pp.some(function(v){return v;})?pp:null};
}
export { bimFwCan, bimFwChains, bimFwJoin, bimFwKeep, bimFwKinds, bimFwLay, bimFwPart, bimFwSides, bimFwTo };
