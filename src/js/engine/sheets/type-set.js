/* type-set.js -- V418 (docs/work-orders/v418/SPEC.md): a text's settings, its styles, and its lines, without the page. Millimetres on the
   paper; a size in points. A text object keeps, beside its words (s):
     ps          its paragraph style; the settings kept on the object itself go over it
     pp          a style for some of its paragraphs, by their order: ['', 'heading', ...]; such a paragraph is as its style says
     rr          character styles: [[from, to, id], ...], places in the words, in order, none over another
     cols, gut   columns and the gap between them
   The styles are the set's (A3D.pres.styles): {p:[{id, nm, ...}], c:[...]}. Functions only: a project is read before this file has run. */
function bimTsPt(){return 0.352778;}   /* a point in mm, as the boards have it */
/* the settings: [key, kind, least, most, what it is when nothing says, a character style has it too] */
function bimTsKeys(){
  return [['ff','font',0,0,'',1],['fs','num',4,400,14,1],['fw','bold',0,0,400,1],['it','on',0,0,false,1],['un','on',0,0,false,1],['up','on',0,0,false,1],['lh','num',0.7,4,1.25,0],
    ['ls','num',-200,1000,0,1],['al','al',0,0,'left',0],['ti','num',-100,200,0,0],['sb','num',0,400,0,0],['sa','num',0,400,0,0],['col','col',0,0,'#0b0b0b',1]];
}
/* [name, the families asked for in turn] */
function bimTsFonts(){
  return [['','Inter,system-ui,sans-serif'],['Arial','Arial,Helvetica,sans-serif'],['Helvetica','Helvetica Neue,Helvetica,Arial,sans-serif'],['Verdana','Verdana,DejaVu Sans,sans-serif'],
    ['Trebuchet MS','Trebuchet MS,sans-serif'],['Futura','Futura,Century Gothic,Jost,sans-serif'],['Gill Sans','Gill Sans,Gill Sans MT,Calibri,sans-serif'],['Georgia','Georgia,serif'],
    ['Times New Roman','Times New Roman,Times,Liberation Serif,serif'],['Garamond','Garamond,EB Garamond,Baskerville,Georgia,serif'],['Palatino','Palatino,Palatino Linotype,Book Antiqua,serif'],
    ['Courier New','Courier New,Courier,Liberation Mono,monospace']];
}
/* a font's name from a file or a person: no mark that could end a style or a tag */
function bimTsFont(v){return typeof v==='string'&&v.length<=60&&/^[^"'<>;:{}\\&,()\n\r\t]+$/.test(v)&&v.trim()?v.replace(/\s+/g,' ').trim():null;}
function bimTsStack(ff){
  var L=bimTsFonts(),i,s=null;
  for(i=0;i<L.length;i++)if(L[i][0].toLowerCase()===String(ff||'').toLowerCase())s=L[i][1];
  if(!s)s=ff+',Inter,system-ui,sans-serif';
  return s.split(',').map(function(f){return / /.test(f)||/^\d/.test(f)?"'"+f+"'":f;}).join(',');
}
/* one setting, good, or undefined */
function bimTsVal(K,v){
  if(K[1]==='font')return v===''?'':bimTsFont(v)||undefined;
  if(K[1]==='num')return typeof v==='number'&&isFinite(v)?Math.max(K[2],Math.min(K[3],Math.round(v*1000)/1000)):undefined;
  if(K[1]==='bold')return v===700||v===400?v:undefined;
  if(K[1]==='on')return typeof v==='boolean'?v:undefined;
  if(K[1]==='al')return /^(left|center|right|justify)$/.test(v)?v:undefined;
  return typeof v==='string'&&/^#[0-9a-fA-F]{6}$/.test(v)?v.toLowerCase():undefined;
}
function bimTsId(v){return typeof v==='string'&&/^[a-z][a-z0-9]{0,15}$/.test(v);}
/* the good settings of o; chars: only those a character style has */
function bimTsTake(o,chars){
  var r={};
  bimTsKeys().forEach(function(K){var v;if(chars&&!K[5])return;v=bimTsVal(K,o[K[0]]);if(v!==undefined)r[K[0]]=v;});
  return r;
}
/* ---- the styles ---- */
function bimTsFirst(){
  return {p:[{id:'title',nm:'Title',fs:28,fw:700,lh:1.1,sa:8},{id:'heading',nm:'Heading',fs:16,fw:700,lh:1.2,sb:6,sa:4},{id:'subheading',nm:'Subheading',fs:12,fw:700,lh:1.25,sb:4,sa:2},
    {id:'body',nm:'Body',fs:10,lh:1.4,sa:5},{id:'caption',nm:'Caption',fs:8,lh:1.3,col:'#52514e'}],
    c:[{id:'strong',nm:'Strong',fw:700},{id:'emphasis',nm:'Emphasis',it:true}]};
}
/* the styles of a file, good, or null when it has none */
function bimTsStylesValid(S){
  var out={p:[],c:[]};
  if(!S||typeof S!=='object'||!Array.isArray(S.p)||!Array.isArray(S.c))return null;
  ['p','c'].forEach(function(k){
    var seen={};
    S[k].forEach(function(q){
      var r;
      if(!q||typeof q!=='object'||!bimTsId(q.id)||seen[q.id]||out[k].length>=100)return;
      seen[q.id]=1;r=bimTsTake(q,k==='c');r.id=q.id;
      r.nm=(typeof q.nm==='string'?q.nm.replace(/\s+/g,' ').trim().slice(0,60):'')||'Style';
      out[k].push(r);
    });
  });
  return out;
}
function bimTsFind(S,k,id){var L=S[k],i;for(i=0;i<L.length;i++)if(L[i].id===id)return L[i];return null;}
function bimTsNewId(S,k){var i=1;while(bimTsFind(S,k,'s'+i))i++;return 's'+i;}
/* a name no other style has: Heading, Heading 2 */
function bimTsNewName(S,k,nm){var i=2,t=nm;function has(x){return S[k].some(function(q){return q.nm.toLowerCase()===x.toLowerCase();});}while(has(t))t=nm+' '+(i++);return t;}
function bimTsOver(a,b){var r={},k;for(k in a)if(a.hasOwnProperty(k))r[k]=a[k];for(k in b)if(b.hasOwnProperty(k)&&b[k]!==undefined&&k!=='id'&&k!=='nm')r[k]=b[k];return r;}
function bimTsBase(){var r={};bimTsKeys().forEach(function(K){r[K[0]]=K[4];});return r;}
/* the whole settings of a text's paragraph i */
function bimTsOf(n,i,S){
  var own=n.pp&&n.pp[i]?bimTsFind(S,'p',n.pp[i]):null;
  if(own)return bimTsOver(bimTsBase(),own);
  return bimTsOver(bimTsOver(bimTsBase(),(n.ps&&bimTsFind(S,'p',n.ps))||{}),bimTsTake(n));
}
/* the settings a text has of its own over its style */
function bimTsOwn(n){return n.ps?Object.keys(bimTsTake(n)):[];}
/* a text the composer sets; any other is drawn as it always was */
function bimTsIs(n){return !!(n&&n.t==='text'&&(n.ps||n.pp||n.rr||n.cols>1||n.al==='justify'||n.ff||n.it||n.un||n.up||n.lh||n.ls||n.ti||n.sb||n.sa||n.ro));}
/* a text's settings, from what a file has (n) onto its good record (r) */
function bimTsKeep(n,r){
  var T=bimTsTake(n),k,np=String(r.s).split('\n').length,L=[],at=0,len=String(r.s).length;
  for(k in T)if(T.hasOwnProperty(k))r[k]=T[k];
  if(bimTsId(n.ps))r.ps=n.ps;
  if(!r.ps){if(r.fs===undefined)r.fs=14;if(!r.fw)r.fw=400;if(!r.al)r.al='left';if(!r.col)r.col='#0b0b0b';}
  if(Array.isArray(n.pp)){L=n.pp.slice(0,np).map(function(v){return bimTsId(v)?v:'';});if(L.some(function(v){return v;}))r.pp=L;}
  if(Array.isArray(n.rr)){
    L=[];
    n.rr.slice(0,1000).forEach(function(q){
      if(!Array.isArray(q)||!bimTsId(q[2])||q[0]!==Math.floor(q[0])||q[1]!==Math.floor(q[1])||q[0]<at||q[1]<=q[0]||q[0]>=len)return;
      at=Math.min(len,q[1]);L.push([q[0],at,q[2]]);
    });
    if(L.length)r.rr=L;
  }
  if(n.ro===90||n.ro===270)r.ro=n.ro;   /* __acad3dV422: turned, to be read upwards or downwards; its box is as it stands on the page */
  if(typeof n.cols==='number'&&n.cols>1)r.cols=Math.min(6,Math.floor(n.cols))||1;
  if(r.cols>1)r.gut=typeof n.gut==='number'&&isFinite(n.gut)?Math.max(0,Math.min(200,Math.round(n.gut*1000)/1000)):5;
  return r;
}
/* the words changed: the styles of paragraphs and of words stay on what they were on. {s, pp, rr}, null for none */
function bimTsEdit(n,s){
  var a=String(n.s||''),b=String(s),p=0,q=0,d=b.length-a.length,A,B,i,j,L,rr=null,pp=null;
  while(p<a.length&&p<b.length&&a.charAt(p)===b.charAt(p))p++;
  while(q<a.length-p&&q<b.length-p&&a.charAt(a.length-1-q)===b.charAt(b.length-1-q))q++;
  if(n.rr){
    rr=[];
    n.rr.forEach(function(r){
      var x=r[0]>=a.length-q?r[0]+d:r[0]<=p?r[0]:b.length-q,y=r[1]<=p?r[1]:r[1]>=a.length-q?r[1]+d:p;
      if(y>x)rr.push([x,y,r[2]]);
    });
    if(!rr.length)rr=null;
  }
  if(n.pp){
    A=a.split('\n');B=b.split('\n');i=0;j=0;L=[];
    while(i<A.length&&i<B.length&&A[i]===B[i])i++;
    while(j<A.length-i&&j<B.length-i&&A[A.length-1-j]===B[B.length-1-j])j++;
    B.forEach(function(t,k){L.push((k<i?n.pp[k]:k>=B.length-j?n.pp[k-B.length+A.length]:n.pp[A.length-j>i?Math.min(k,A.length-j-1):Math.max(0,i-1)])||'');});   /* one put in is as the one before it */
    if(L.some(function(v){return v;}))pp=L;
  }
  return {s:b,pp:pp,rr:rr};
}
/* a character style on the words from a to b; '' takes one off. The new list, or null */
function bimTsMark(rr,a,b,id){
  var L=[],out=[];
  (rr||[]).forEach(function(r){
    if(r[1]<=a||r[0]>=b){L.push(r.slice());return;}
    if(r[0]<a)L.push([r[0],a,r[2]]);
    if(r[1]>b)L.push([b,r[1],r[2]]);
  });
  if(id&&b>a)L.push([a,b,id]);
  L.sort(function(x,y){return x[0]-y[0];});
  L.forEach(function(r){var z=out[out.length-1];if(z&&z[2]===r[2]&&z[1]===r[0])z[1]=r[1];else out.push(r);});
  return out.length?out:null;
}
/* the paragraphs from place a to place b: [first, last] */
function bimTsParas(s,a,b){function n(x){return String(s).slice(0,x).split('\n').length-1;}return [n(a),n(b)];}
/* a paragraph style on a text: all of it, or its paragraphs from i to j. What to set; null takes a setting off */
function bimTsGive(n,id,i,j){
  var o={},np=String(n.s||'').split('\n').length,L,k;
  if(i===undefined||(i<=0&&j>=np-1)){
    bimTsKeys().forEach(function(K){o[K[0]]=null;});
    o.ps=id;o.pp=null;
    return o;
  }
  L=[];for(k=0;k<np;k++)L.push(k>=i&&k<=j?id:(n.pp&&n.pp[k])||'');
  return {pp:L};
}
/* a style about to go: a text that has it, with its look kept as its own settings; the same text when it does not */
function bimTsLose(n,k,id,S){
  var c,q,L,own;
  if(n.t!=='text')return n;
  if(k==='c'){
    if(!n.rr||!n.rr.some(function(r){return r[2]===id;}))return n;
    c=JSON.parse(JSON.stringify(n));c.rr=c.rr.filter(function(r){return r[2]!==id;});if(!c.rr.length)delete c.rr;
    return c;
  }
  if(n.ps!==id&&!(n.pp&&n.pp.indexOf(id)>=0))return n;
  c=JSON.parse(JSON.stringify(n));
  if(n.ps===id){q=bimTsOver(bimTsFind(S,'p',id)||{},bimTsTake(n));own=bimTsOver(bimTsBase(),q);delete c.ps;delete q.id;delete q.nm;for(L in q)if(q.hasOwnProperty(L))c[L]=q[L];['fs','fw','al','col'].forEach(function(x){c[x]=own[x];});}
  if(c.pp){c.pp=c.pp.map(function(v){return v===id?'':v;});if(!c.pp.some(function(v){return v;}))delete c.pp;}
  return c;
}
/* ---- the lines ---- */
/* the places a line can break, as parts of the words: a word, the spaces after it; after a dash or a slash; between letters written without spaces */
function bimTsParts(t){return t.match(/\s+|[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef]|[^\s\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef]+?[-\u2013\u2014\/](?=[^\s\d])|[^\s\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef]+/g)||[];}
/* one paragraph p, the pi-th, from place at in the words: {k: its settings, pieces(a, b): the words from a to b cut where the settings change} */
function bimTsPara(n,S,wide,words,p,pi,at,live){
  var K=bimTsOf(live?{t:'text',ps:n.ps,fs:n.fs,fw:n.fw,al:n.al,col:n.col,ff:n.ff,it:n.it,un:n.un,up:n.up,lh:n.lh,ls:n.ls,ti:n.ti,sb:n.sb,sa:n.sa}:n,pi,S),segs=[],pos=at;
  (live?[]:n.rr||[]).forEach(function(r){
    var a=Math.max(at,r[0]),b=Math.min(at+p.length,r[1]),C=bimTsFind(S,'c',r[2]);
    if(b<=a||!C)return;
    if(a>pos)segs.push([pos,a,K]);
    segs.push([a,b,bimTsOver(K,C)]);pos=b;
  });
  if(pos<at+p.length)segs.push([pos,at+p.length,K]);
  return {k:K,segs:segs,pieces:function(a,b){
    var L=[];
    segs.forEach(function(g){var x=Math.max(a,g[0]),y=Math.min(b,g[1]),t;if(y<=x)return;t=words.slice(x,y);if(g[2].up)t=t.toUpperCase();L.push({t:t,k:g[2],w:wide(t,g[2])});});
    return L;
  }};
}
/* a text's lines. n: the object; S: the styles; wide(words, settings): their width, mm; high(settings): [above, below] the line they stand on,
   mm; s: other words than its own (a live text's). {w, h, over, lines:[{x, y, w, ws, runs:[{x, t, k, w}]}]}: from the text's own corner; y is
   the line they stand on; ws, what is added to each space; k, the settings; over, how many lines did not fit */
function bimTsLay(n,S,wide,high,s){
  var all=[],words=s===undefined?String(n.s||''):String(s),live=s!==undefined&&s!==n.s,free=n.fit==='auto-w',cols=free?1:Math.max(1,n.cols||1),gut=cols>1?(n.gut===undefined?5:n.gut):0,
    cw=free?Infinity:Math.max(0.5,(n.w-gut*(cols-1))/cols),at=0,put,h,lo,hi,mid,i,W;
  words.split('\n').forEach(function(p,pi){
    var Q=bimTsPara(n,S,wide,words,p,pi,at,live),K=Q.k,pieces=Q.pieces,pos=at,first=true,line=[],lw=0,room;
    function sum(L){return L.reduce(function(m,q){return m+q.w;},0);}
    function end(last){
      var runs=[],up=0,dn=0,x=0,w,gaps=0,ws=0,ind=first?K.ti:0,al=K.al;
      if(!last)while(line.length&&/^\s+$/.test(line[line.length-1].t))line.pop();
      line.forEach(function(q){var z=runs[runs.length-1];if(z&&z.k===q.k)z.t+=q.t;else runs.push({t:q.t,k:q.k});});
      runs.forEach(function(r){r.w=wide(r.t,r.k);gaps+=(r.t.match(/ /g)||[]).length;});
      (runs.length?runs:[{k:K}]).forEach(function(r){var m=high(r.k),e=(K.lh*r.k.fs*bimTsPt()-m[0]-m[1])/2;up=Math.max(up,m[0]+e);dn=Math.max(dn,m[1]+e);});
      w=sum(runs);
      if(al==='justify'&&!last&&gaps&&cw!==Infinity&&cw-ind>w)ws=(cw-ind-w)/gaps;
      runs.forEach(function(r){r.x=x;r.w+=ws*(r.t.match(/ /g)||[]).length;x+=r.w;});
      all.push({ind:ind,w:x,ws:ws,al:al,up:up,dn:dn,sb:first?K.sb*bimTsPt():0,sa:last?K.sa*bimTsPt():0,runs:runs});
      line=[];lw=0;first=false;
    }
    pos=at;
    bimTsParts(p).forEach(function(t){
      var L=pieces(pos,pos+t.length),w=sum(L),k,c;
      room=cw-(first?K.ti:0);
      if(!/^\s/.test(t)&&lw+w>room+1e-6){
        if(line.some(function(q){return !/^\s+$/.test(q.t);})){end(false);room=cw;}
        if(w>room+1e-6){   /* longer than a line by itself: cut where it must be */
          for(k=0;k<t.length;k++){
            if(/[\ud800-\udbff]/.test(t.charAt(k))&&k+1<t.length){c=pieces(pos+k,pos+k+2);k++;}else c=pieces(pos+k,pos+k+1);
            w=sum(c);
            if(lw+w>cw-(first?K.ti:0)+1e-6&&line.length)end(false);
            line=line.concat(c);lw+=w;
          }
          pos+=t.length;return;
        }
      }
      line=line.concat(L);lw+=w;pos+=t.length;
    });
    end(true);
    at+=p.length+1;
  });
  /* put(h): the lines set in columns h high, the places written when keep; how many did not fit, and the height used */
  put=function(h,keep){
    var c=0,y=0,most=0,gap=0,over=0,i,q,H,top=true;
    for(i=0;i<all.length;i++){
      q=all[i];H=q.up+q.dn;
      if(top)gap=0;else gap+=q.sb;
      if(y+gap+H>h+1e-6&&!top){c++;y=0;gap=0;top=true;}
      if(c>=cols||(H>h+1e-6&&i>0&&n.fit==='fixed')){over=all.length-i;break;}
      y+=gap;
      if(keep){q.c=c;q.y=y+q.up;}
      y+=H;gap=q.sa;top=false;most=Math.max(most,y);
    }
    return {over:over,h:most,n:all.length-over};
  };
  if(n.fit==='fixed')h=n.h;
  else if(cols===1)h=Infinity;
  else{   /* columns as short, and so as level, as they can be */
    lo=0;hi=put(Infinity).h;
    for(i=0;i<40&&hi-lo>0.01;i++){mid=(lo+hi)/2;if(put(mid).over||put(mid).h>mid+1e-6)lo=mid;else hi=mid;}
    h=hi;
  }
  mid=put(h,true);
  W=free?all.reduce(function(m,q){return Math.max(m,q.w+q.ind);},0):n.w;
  return {w:W,h:n.fit==='fixed'?n.h:mid.h,over:mid.over,lines:all.slice(0,mid.n).map(function(q){
    var cx=q.c*(cw===Infinity?0:cw+gut),rm=(cw===Infinity?W:cw)-q.ind;
    return {x:cx+q.ind+(q.al==='center'?(rm-q.w)/2:q.al==='right'?rm-q.w:0),y:q.y,w:q.w,ws:q.ws,runs:q.runs};
  })};
}
export {
  bimTsBase, bimTsEdit, bimTsFind, bimTsFirst, bimTsFont, bimTsFonts, bimTsGive, bimTsIs, bimTsKeep,
  bimTsKeys, bimTsLay, bimTsLose, bimTsMark, bimTsNewId, bimTsNewName, bimTsOf, bimTsOver, bimTsOwn,
  bimTsPara, bimTsParas, bimTsParts, bimTsPt, bimTsStack, bimTsStylesValid, bimTsTake, bimTsVal
};
