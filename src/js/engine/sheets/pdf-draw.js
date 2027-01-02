import { frXmlParse } from '../field/fr-bcf.js';

/* pdf-draw.js -- __acad3dV424 (docs/work-orders/v424/SPEC.md): a sheet's SVG as the marks of a PDF page, with no page of the browser in it: lines, areas
   and words stay lines, areas and words. What the app's own SVG uses is read (paths, shapes, words, pictures, groups, clips, hatches), not all of SVG.
   Every point is written where it stands on the paper, in points, y up; the words of the operators are ISO 32000-1's. */
function bimPdMul(a,b){return [a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];}
function bimPdPt(m,x,y){return [m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];}
function bimPdN(v){var x=Math.round(v*1000)/1000;return String(x===0?0:x);}
function bimPdNums(s){return (String(s||'').match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi)||[]).map(Number);}
/* a transform attribute */
function bimPdTrans(s){
  var m=[1,0,0,1,0,0],re=/(matrix|translate|scale|rotate)\s*\(([^)]*)\)/g,q,v,a,c,d;
  while((q=re.exec(s||''))){
    v=bimPdNums(q[2]);
    if(q[1]==='matrix')m=bimPdMul(m,v);
    else if(q[1]==='translate')m=bimPdMul(m,[1,0,0,1,v[0],v[1]||0]);
    else if(q[1]==='scale')m=bimPdMul(m,[v[0],0,0,v.length>1?v[1]:v[0],0,0]);
    else{
      a=v[0]*Math.PI/180;c=Math.cos(a);d=Math.sin(a);
      if(v.length>2)m=bimPdMul(m,[1,0,0,1,v[1],v[2]]);
      m=bimPdMul(m,[c,d,-d,c,0,0]);
      if(v.length>2)m=bimPdMul(m,[1,0,0,1,-v[1],-v[2]]);
    }
  }
  return m;
}
/* a colour as three parts of one, or null for none */
function bimPdCol(s){
  var m,N={white:'#ffffff',black:'#000000',red:'#ff0000',gray:'#808080',grey:'#808080',currentcolor:'#000000'};
  s=String(s||'').trim().toLowerCase();
  if(!s||s==='none'||s==='transparent')return null;
  s=N[s]||s;
  if((m=/^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(s)))return [1,2,3].map(function(i){return parseInt(m[i]+m[i],16)/255;});
  if((m=/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/.exec(s)))return [1,2,3].map(function(i){return parseInt(m[i],16)/255;});
  if(/^rgba?\(/.test(s)){m=bimPdNums(s);if(m.length>3&&m[3]===0)return null;return m.slice(0,3).map(function(v){return v/255;});}
  return [0,0,0];
}
/* an arc of an ellipse, as curves (SVG 1.1, appendix F.6) */
function bimPdArc(x1,y1,rx,ry,rot,big,sw,x2,y2){
  var f=rot*Math.PI/180,c=Math.cos(f),s=Math.sin(f),dx=(x1-x2)/2,dy=(y1-y2)/2,u=c*dx+s*dy,v=-s*dx+c*dy,k,cx,cy,X,Y,a,d,n,i,t,out=[],e,a0,a1,p;
  rx=Math.abs(rx);ry=Math.abs(ry);
  if(!rx||!ry||(x1===x2&&y1===y2))return [['L',x2,y2]];
  k=u*u/(rx*rx)+v*v/(ry*ry);if(k>1){k=Math.sqrt(k);rx*=k;ry*=k;}
  k=Math.sqrt(Math.max(0,(rx*rx*ry*ry-rx*rx*v*v-ry*ry*u*u)/(rx*rx*v*v+ry*ry*u*u)))*(big===sw?-1:1);
  cx=k*rx*v/ry;cy=-k*ry*u/rx;X=c*cx-s*cy+(x1+x2)/2;Y=s*cx+c*cy+(y1+y2)/2;
  a=Math.atan2((v-cy)/ry,(u-cx)/rx);d=Math.atan2((-v-cy)/ry,(-u-cx)/rx)-a;
  if(sw&&d<0)d+=2*Math.PI;if(!sw&&d>0)d-=2*Math.PI;
  n=Math.max(1,Math.ceil(Math.abs(d)/(Math.PI/2)-1e-9));t=d/n;e=4/3*Math.tan(t/4);
  p=function(q,w){return [X+c*rx*q-s*ry*w,Y+s*rx*q+c*ry*w];};
  for(i=0;i<n;i++){
    a0=a+i*t;a1=a0+t;
    out.push(['C'].concat(p(Math.cos(a0)-e*Math.sin(a0),Math.sin(a0)+e*Math.cos(a0)),p(Math.cos(a1)+e*Math.sin(a1),Math.sin(a1)-e*Math.cos(a1)),p(Math.cos(a1),Math.sin(a1))));
  }
  return out;
}
/* a path's d, as M, L, C and Z with whole coordinates */
function bimPdPath(d){
  var out=[],i=0,x=0,y=0,sx=0,sy=0,px=0,py=0,c='',last='',r,X,Y,a,b,g,h;
  d=String(d||'');
  function gap(){while(i<d.length&&/[\s,]/.test(d.charAt(i)))i++;}
  function num(){var m;gap();m=/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/i.exec(d.substr(i,40));if(!m){i=d.length;return NaN;}i+=m[0].length;return +m[0];}
  function flag(){gap();return d.charAt(i++)==='1';}
  while(true){
    gap();if(i>=d.length)break;
    if(/[a-z]/i.test(d.charAt(i)))c=d.charAt(i++);
    else if(!c||/z/i.test(c))break;
    r=c===c.toLowerCase();X=r?x:0;Y=r?y:0;
    switch(c.toUpperCase()){
      case 'M':x=X+num();y=Y+num();sx=x;sy=y;out.push(['M',x,y]);c=r?'l':'L';last='M';continue;
      case 'L':x=X+num();y=Y+num();out.push(['L',x,y]);break;
      case 'H':x=X+num();out.push(['L',x,y]);break;
      case 'V':y=Y+num();out.push(['L',x,y]);break;
      case 'C':a=X+num();b=Y+num();px=X+num();py=Y+num();x=X+num();y=Y+num();out.push(['C',a,b,px,py,x,y]);break;
      case 'S':a=/[CS]/.test(last)?2*x-px:x;b=/[CS]/.test(last)?2*y-py:y;px=X+num();py=Y+num();x=X+num();y=Y+num();out.push(['C',a,b,px,py,x,y]);break;
      case 'Q':case 'T':
        if(c.toUpperCase()==='Q'){a=X+num();b=Y+num();}else{a=/[QT]/.test(last)?2*x-px:x;b=/[QT]/.test(last)?2*y-py:y;}
        g=X+num();h=Y+num();out.push(['C',x+2/3*(a-x),y+2/3*(b-y),g+2/3*(a-g),h+2/3*(b-h),g,h]);px=a;py=b;x=g;y=h;break;
      case 'A':a=num();b=num();g=num();h=flag();last=flag();X+=num();Y+=num();out=out.concat(bimPdArc(x,y,a,b,g,h,last,X,Y));x=X;y=Y;break;
      case 'Z':out.push(['Z']);x=sx;y=sy;break;
      default:i=d.length;
    }
    last=c.toUpperCase();
    if(isNaN(x)||isNaN(y)){while(out.length&&out[out.length-1].some(function(v){return v!==v;}))out.pop();break;}
  }
  return out;
}
function bimPdRound(x,y,w,h,rx,ry){
  var k=0.5522848,a=rx*k,b=ry*k;
  return [['M',x+rx,y],['L',x+w-rx,y],['C',x+w-rx+a,y,x+w,y+ry-b,x+w,y+ry],['L',x+w,y+h-ry],['C',x+w,y+h-ry+b,x+w-rx+a,y+h,x+w-rx,y+h],['L',x+rx,y+h],['C',x+rx-a,y+h,x,y+h-ry+b,x,y+h-ry],
    ['L',x,y+ry],['C',x,y+ry-b,x+rx-a,y,x+rx,y],['Z']];
}
/* a shape as a path, or null */
function bimPdShape(n){
  var a=n.a,f=function(k){return parseFloat(a[k])||0;},P,r;
  if(n.n==='path')return bimPdPath(a.d);
  if(n.n==='rect'){
    if(!(f('width')>0&&f('height')>0))return null;
    r=Math.min(a.rx!==undefined?f('rx'):f('ry'),f('width')/2);P=Math.min(a.ry!==undefined?f('ry'):f('rx'),f('height')/2);
    if(r>0&&P>0)return bimPdRound(f('x'),f('y'),f('width'),f('height'),r,P);
    return [['M',f('x'),f('y')],['L',f('x')+f('width'),f('y')],['L',f('x')+f('width'),f('y')+f('height')],['L',f('x'),f('y')+f('height')],['Z']];
  }
  if(n.n==='circle'||n.n==='ellipse'){r=n.n==='circle'?f('r'):f('rx');P=n.n==='circle'?r:f('ry');return r>0&&P>0?bimPdRound(f('cx')-r,f('cy')-P,2*r,2*P,r,P):null;}
  if(n.n==='line')return [['M',f('x1'),f('y1')],['L',f('x2'),f('y2')]];
  if(n.n==='polygon'||n.n==='polyline'){
    P=bimPdNums(a.points);r=[];
    for(var i=0;i+1<P.length;i+=2)r.push([i?'L':'M',P[i],P[i+1]]);
    if(n.n==='polygon'&&r.length)r.push(['Z']);
    return r.length?r:null;
  }
  return null;
}
/* an SVG as a tree; the pictures' long addresses are taken out first and named "pic:0"... */
function bimPdTree(svg){
  var pics=[],at={},s=String(svg).replace(/(?:xlink:)?href="((?:data|blob):[^"]*)"/g,function(m,u){
    if(at[u]===undefined){at[u]=pics.length;pics.push(u);}
    return 'href="pic:'+at[u]+'"';
  }).replace(/ xmlns(:\w+)?="[^"]*"/g,'');
  return {root:frXmlParse(s,true).c[0],pics:pics};
}
var BIM_PD_KEEP=['fill','stroke','stroke-width','stroke-dasharray','stroke-linecap','stroke-linejoin','fill-opacity','stroke-opacity','fill-rule','font-family','font-size','font-weight','font-style',
  'text-anchor','letter-spacing','word-spacing','paint-order'];
/* its own settings: a style over an attribute */
function bimPdOwn(n){
  var o={},k,i;
  for(k in n.a)if(n.a.hasOwnProperty(k))o[k]=n.a[k];
  String(n.a.style||'').split(';').forEach(function(q){i=q.indexOf(':');if(i>0)o[q.slice(0,i).trim()]=q.slice(i+1).trim();});
  return o;
}
/* where something w x h stands in a box, as preserveAspectRatio says: [x, y, across, down] in the box's own measure */
function bimPdFit(par,w,h,W,H){
  var m=/x(Min|Mid|Max)Y(Min|Mid|Max)/.exec(par||''),k,A={Min:0,Mid:0.5,Max:1};
  if(/none/.test(par||''))return [0,0,W/w,H/h];
  k=/slice/.test(par||'')?Math.max(W/w,H/h):Math.min(W/w,H/h);
  return [(W-w*k)*(m?A[m[1]]:0.5),(H-h*k)*(m?A[m[2]]:0.5),k,k];
}
/* the page. T: the tree. w, h: its size, mm. X: what the page is given: font(style, text) -> [{res, hex, em, t}], wide(style, text) -> em,
   pic(i) -> {res, w, h} or null, page(key) -> {res, w, h} or null (a page of another PDF, upright), sheet(key) the same (V430: one of the set's own). ->
   {ops, res: {gs, forms, tiles}, marks: [{id, ops, box}], words: [{s, x, y, w, h}]}; words in mm, y down */
function bimPdDraw(T,w,h,X){
  var K=72/25.4,ids={},R={gs:{},forms:[],tiles:[]},out=[],marks=[],words=[],box=null,vb=bimPdNums(T.root.a.viewBox),base,depth=0;
  vb=vb.length===4?vb:[0,0,w,h];
  base=[K*w/vb[2],0,0,-K*h/vb[3],-vb[0]*K*w/vb[2],(h+vb[1]*h/vb[3])*K];
  (function find(n){if(n.a.id)ids[n.a.id]=n;n.c.forEach(find);})(T.root);
  function see(p){if(!box)box=[p[0],p[1],p[0],p[1]];else{box[0]=Math.min(box[0],p[0]);box[1]=Math.min(box[1],p[1]);box[2]=Math.max(box[2],p[0]);box[3]=Math.max(box[3],p[1]);}}
  function trace(P,m){
    P.forEach(function(q){
      var L=[],i,p;
      if(q[0]==='Z'){out.push('h');return;}
      for(i=1;i<q.length;i+=2){p=bimPdPt(m,q[i],q[i+1]);see(p);L.push(bimPdN(p[0]),bimPdN(p[1]));}
      out.push(L.join(' ')+(q[0]==='M'?' m':q[0]==='L'?' l':' c'));
    });
  }
  function gs(fo,so,bm){
    var k='G'+Math.round(fo*1000)+'_'+Math.round(so*1000)+(bm||'');
    R.gs[k]={ca:Math.round(fo*1000)/1000,CA:Math.round(so*1000)/1000,BM:bm||null};
    return '/'+k+' gs';
  }
  function rgb(c,op){return c.map(bimPdN).join(' ')+' '+op;}
  function num(s,k,d){var v=parseFloat(s[k]);return isFinite(v)?v:d;}
  /* a hatch: its tile drawn once, laid by the page from where the drawing has it */
  function tile(id,m){
    var n=ids[id],o,k,key,was,wb,t;
    if(!n||n.n!=='pattern')return null;
    k=bimPdMul(m,bimPdTrans(n.a.patternTransform));k=bimPdMul(k,[1,0,0,1,num(n.a,'x',0),num(n.a,'y',0)]);
    key=id+'|'+k.map(bimPdN).join(' ');
    for(o=0;o<R.tiles.length;o++)if(R.tiles[o].key===key)return R.tiles[o].res;
    t={key:key,res:'T'+R.tiles.length,m:k,w:num(n.a,'width',1),h:num(n.a,'height',1),ops:''};R.tiles.push(t);
    was=out;wb=box;out=[];
    n.c.forEach(function(q){node(q,{fill:'#000000'},[1,0,0,1,0,0]);});
    t.ops=out.join('\n');out=was;box=wb;
    return t.res;
  }
  function paint(P,s,m){
    var fc=bimPdCol(/^url/.test(s.fill||'')?'none':s.fill===undefined?'#000000':s.fill),sc=bimPdCol(s.stroke),sw=num(s,'stroke-width',1)*Math.sqrt(Math.abs(m[0]*m[3]-m[1]*m[2])),u=/^url\(#([^)]+)\)/.exec(s.fill||''),pt=u?tile(u[1],m):null,
      fo=num(s,'fill-opacity',1),so=num(s,'stroke-opacity',1),L=[],k=Math.sqrt(Math.abs(m[0]*m[3]-m[1]*m[2]));
    if(!(sw>0))sc=null;
    if(!fc&&!pt&&!sc)return;
    L.push('q');
    if(fo<1||so<1)L.push(gs(fo,so));
    if(pt)L.push('/Pattern cs /'+pt+' scn');else if(fc)L.push(rgb(fc,'rg'));
    if(sc){
      L.push(rgb(sc,'RG'),bimPdN(sw)+' w');
      u=bimPdNums(s['stroke-dasharray']);if(u.length&&!/none/.test(s['stroke-dasharray'])&&u.some(function(v){return v>0;}))L.push('['+(u.length%2?u.concat(u):u).map(function(v){return bimPdN(v*k);}).join(' ')+'] 0 d');
      if(/round|square/.test(s['stroke-linecap']||''))L.push(s['stroke-linecap']==='round'?'1 J':'2 J');
      if(/round|bevel/.test(s['stroke-linejoin']||''))L.push(s['stroke-linejoin']==='round'?'1 j':'2 j');
    }
    out.push(L.join(' '));
    trace(P,m);
    u=/evenodd/.test(s['fill-rule']||'')?'*':'';
    out.push((fc||pt?sc?'B'+u:'f'+u:'S')+' Q');
  }
  /* words: each stands where the screen has it, as wide as the screen has it, whatever the font of the page is */
  function text(n,s,o,m){
    var t=n.t,fs=num(s,'font-size',16),ls=num(s,'letter-spacing',0),ws=num(s,'word-spacing',0),x=num(o,'x',0),y=num(o,'y',0)+num(o,'dy',0),fc=bimPdCol(s.fill===undefined?'#000000':s.fill),sc=bimPdCol(s.stroke),W,at,x0,fo=num(s,'fill-opacity',1),p,sw,under=false,q;
    if(o['xml:space']!=='preserve'&&o.space!=='preserve'&&!/pre/.test(o['white-space']||''))t=t.replace(/\s+/g,' ').replace(/^ | $/g,'');
    if(!/\S/.test(t)||(!fc&&!sc)||!(fs>0))return;
    function wide(a){return X.wide(s,a)*fs+a.length*ls+(a.split(' ').length-1)*ws;}
    W=wide(t);x0=x-(s['text-anchor']==='middle'?W/2:s['text-anchor']==='end'?W:0);
    if(/^(middle|central)$/.test(o['dominant-baseline']||''))y+=0.26*fs;else if(/hanging/.test(o['dominant-baseline']||''))y+=0.72*fs;
    [[x0,y-0.75*fs],[x0+W,y-0.75*fs],[x0+W,y+0.22*fs],[x0,y+0.22*fs]].forEach(function(c){see(bimPdPt(m,c[0],c[1]));});
    p=[[x0,y-0.75*fs],[x0+W,y+0.22*fs],[x0+W,y-0.75*fs],[x0,y+0.22*fs]].map(function(c){return bimPdPt(m,c[0],c[1]);});
    q={s:t,x:Math.min(p[0][0],p[1][0],p[2][0],p[3][0])/K,y:h-Math.max(p[0][1],p[1][1],p[2][1],p[3][1])/K};
    q.w=Math.max(p[0][0],p[1][0],p[2][0],p[3][0])/K-q.x;q.h=h-Math.min(p[0][1],p[1][1],p[2][1],p[3][1])/K-q.y;words.push(q);
    if(!X.font)return;
    sw=num(s,'stroke-width',1)*Math.sqrt(Math.abs(m[0]*m[3]-m[1]*m[2]));under=/^\s*stroke/.test(s['paint-order']||'');
    function run(mode){
      out.push('BT'+(mode||under?' '+mode+' Tr':''));   /* __acad3dV430: said again after the halo: it stays as it was from one text to the next (ISO 32000-1, 9.3.1) */at=0;
      (t.match(/\s*\S+\s*/g)||[]).forEach(function(c){
        var x1=x0+wide(t.slice(0,at)),L=X.font(s,c),em=0,to=X.wide(s,c),z;
        at+=c.length;
        L.forEach(function(r){em+=r.em;});
        z=em>0&&to>0?Math.max(0.4,Math.min(2.5,to/em)):1;
        L.forEach(function(r){
          var k=bimPdMul(m,[1,0,0,-1,x1,y]);
          out.push('/'+r.res+' '+bimPdN(fs)+' Tf '+bimPdN(z*100)+' Tz '+(ls?bimPdN(ls/z):'0')+' Tc '+k.map(function(v){return String(Math.round(v*1e5)/1e5);}).join(' ')+' Tm '+(r.ops||'<'+r.hex+'> Tj'));
          x1+=r.em*z*fs+r.t.length*ls;
        });
      });
      out.push('ET');
    }
    out.push('q'+(fo<1?' '+gs(fo,1):'')+(fc?' '+rgb(fc,'rg'):'')+(sc?' '+rgb(sc,'RG')+' '+bimPdN(sw)+' w 1 j':''));
    if(sc&&under&&fc){run(1);run(0);}else run(sc?fc?2:1:0);
    if(fc&&/underline/.test(o['text-decoration']||''))paint([['M',x0,y+0.12*fs],['L',x0+W,y+0.12*fs]],{fill:'none',stroke:s.fill||'#000000','stroke-width':0.06*fs},m);
    out.push('Q');
  }
  function image(o,m){
    var x=num(o,'x',0),y=num(o,'y',0),W=num(o,'width',0),H=num(o,'height',0),I=o['data-pdfpage']&&X.page?X.page(o['data-pdfpage']):o['data-sheet']&&X.sheet?X.sheet(o['data-sheet']):null,F,k,ps=!!I,c=/^pic:(\d+)$/.exec(o.href||'');
    if(!I&&c&&X.pic)I=X.pic(+c[1]);
    if(!I||!(W>0&&H>0))return;
    F=ps?bimPdFit('xMidYMid meet',I.w,I.h,W,H):bimPdFit(o.preserveAspectRatio,I.w,I.h,W,H);
    out.push('q');trace([['M',x,y],['L',x+W,y],['L',x+W,y+H],['L',x,y+H],['Z']],m);out.push('W n');
    k=bimPdMul(m,[I.w*F[2],0,0,-I.h*F[3],x+F[0],y+F[1]+I.h*F[3]]);
    if(ps)k=bimPdMul(k,[1/I.w,0,0,1/I.h,0,0]);   /* a page is drawn in its own points, a picture as a square of one */
    out.push(k.map(function(v){return String(Math.round(v*1e6)/1e6);}).join(' ')+' cm /'+I.res+' Do Q');
  }
  function kids(n,s,m){n.c.forEach(function(q){node(q,s,m);});}
  function node(n,up,m){
    var o,s={},P,op,bm,was,wb,f,c,v,F,cl;
    if(/^(defs|clipPath|pattern|title|desc|style|metadata|foreignObject|script)$/.test(n.n)||++depth>60){if(depth>60)depth--;return;}
    o=bimPdOwn(n);
    if(o.display==='none'||o.visibility==='hidden'){depth--;return;}
    BIM_PD_KEEP.forEach(function(k){if(up[k]!==undefined)s[k]=up[k];if(o[k]!==undefined&&o[k]!=='inherit')s[k]=o[k];});
    if(o.transform)m=bimPdMul(m,bimPdTrans(o.transform));
    op=Math.max(0,Math.min(1,num(o,'opacity',1)));
    bm=o['mix-blend-mode']&&o['mix-blend-mode']!=='normal'?o['mix-blend-mode'].split('-').map(function(q){return q.charAt(0).toUpperCase()+q.slice(1);}).join(''):null;
    if(op===0){depth--;return;}
    f=op<1||bm||o['data-mk'];
    if(f){was=out;wb=box;out=[];box=null;}
    cl=/^url\(#([^)]+)\)/.exec(o['clip-path']||'');cl=cl&&ids[cl[1]];
    if(cl){out.push('q');cl.c.forEach(function(q){P=bimPdShape(q);if(P)trace(P,q.a.transform?bimPdMul(m,bimPdTrans(q.a.transform)):m);});out.push('W n');}
    if(n.n==='g'||n.n==='a')kids(n,s,m);
    else if(n.n==='svg'){
      if(n===T.root)kids(n,s,m);
      else{
        v=bimPdNums(o.viewBox);c=[num(o,'x',0),num(o,'y',0),num(o,'width',v[2]||0),num(o,'height',v[3]||0)];
        if(c[2]>0&&c[3]>0){
          if(o.overflow!=='visible'){out.push('q');trace([['M',c[0],c[1]],['L',c[0]+c[2],c[1]],['L',c[0]+c[2],c[1]+c[3]],['L',c[0],c[1]+c[3]],['Z']],m);out.push('W n');}
          if(v.length===4&&v[2]>0&&v[3]>0){F=bimPdFit(o.preserveAspectRatio,v[2],v[3],c[2],c[3]);P=bimPdMul(m,[F[2],0,0,F[3],c[0]+F[0]-v[0]*F[2],c[1]+F[1]-v[1]*F[3]]);}
          else P=bimPdMul(m,[1,0,0,1,c[0],c[1]]);
          kids(n,s,P);
          if(o.overflow!=='visible')out.push('Q');
        }
      }
    }
    else if(n.n==='text')text(n,s,o,m);
    else if(n.n==='image')image(o,m);
    else if((P=bimPdShape(n))){if(n.n==='line')s.fill='none';paint(P,s,m);}
    if(cl)out.push('Q');
    if(f){
      c=out;v=box;out=was;box=wb;
      if(v){
        see([v[0],v[1]]);see([v[2],v[3]]);
        F={res:'F'+R.forms.length,ops:c.join('\n')};
        if(o['data-mk']){marks.push({id:o['data-mk'],ops:F.ops,box:[v[0]-2,v[1]-2,v[2]+2,v[3]+2],a:op,bm:bm});}
        else{R.forms.push(F);out.push('q '+gs(op,op,bm)+' /'+F.res+' Do Q');}
      }
    }
    depth--;
  }
  node(T.root,{},base);
  return {ops:out.join('\n'),res:R,marks:marks,words:words};
}
export { bimPdDraw, bimPdN, bimPdTree };
