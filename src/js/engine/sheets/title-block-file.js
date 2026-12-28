/* title-block-file.js -- __acad3dV422 (docs/work-orders/v422/SPEC.md): a title block read out of a drawing, the part that needs no page: what a DWG or
   DXF holds that can be one (its layouts, a block with attributes, its model), and one of them as a design of the set: lines, words and fields, in
   millimetres. An attribute is a field by its tag; words such as "Drawn by" are the label of one. title-block-file-run.js opens the file.
   A space: {nm, kind: layout, block or model, ents: as import-dxf.js has them, blocks opened, k: millimetres in a unit or null, page: {w, h, x, y} or null} */
function bimTfUnits(){return {1:25.4,2:304.8,4:1,5:10,6:1000,10:914.4};}   /* $INSUNITS */
/* raw: {layers, model, paper, blocks: {name: {name, base, ents}}, layouts: [{name, block, inch, w, h, turn, mx, my}], insUnits}, from dxfParse or bimDwgToParsed.
   open(ents, blocks): every insert replaced by what is in it */
function bimTfSpaces(raw,open){
  var out=[],B={},k,ents,n,used={},mm=bimTfUnits()[raw.insUnits]||null;
  function defs(L){return L.filter(function(e){return e.def;}).length;}
  for(k in raw.blocks)if(raw.blocks.hasOwnProperty(k)){B[k]={name:k,base:raw.blocks[k].base,ents:raw.blocks[k].ents.filter(function(e){return !e.def;})};}   /* an attribute's template is not drawn where the block is put */
  function marks(L){return L.filter(function(e){return e.type!=='POINT';});}
  raw.layouts.forEach(function(q){
    var L=q.block&&raw.blocks[q.block]?raw.blocks[q.block].ents:q.block===''||/^\*paper_space$/i.test(q.block||'')?raw.paper:null,sw=q.turn===1||q.turn===3;
    if(!L||!(L=marks(open(L,B))).length)return;
    out.push({nm:q.name||'Layout',kind:'layout',ents:L,k:q.inch?25.4:1,page:q.w>20&&q.h>20?{w:sw?q.h:q.w,h:sw?q.w:q.h,x:q.mx||0,y:q.my||0}:null});
  });
  if(!raw.layouts.length&&raw.paper.length&&(ents=marks(open(raw.paper,B))).length)out.push({nm:'Paper space',kind:'layout',ents:ents,k:null,page:null});
  for(k in raw.blocks)if(raw.blocks.hasOwnProperty(k)&&!/^\*/.test(k)&&defs(raw.blocks[k].ents)>=3){
    if((ents=marks(open(raw.blocks[k].ents,B))).length){used[k]=1;out.push({nm:k,kind:'block',ents:ents,k:mm,page:null});}
  }
  n=raw.model.length;
  if(n&&n<=5000&&(ents=marks(open(raw.model,B))).length&&(!out.length||defs(raw.model)))out[defs(raw.model)>=3?'unshift':'push']({nm:'The drawing itself',kind:'model',ents:ents,k:mm,page:null});
  return out;
}

/* ---- names ---- */
function bimTfWords(s){
  return String(s||'').replace(/([a-z])([A-Z])/g,'$1 $2').toUpperCase().replace(/[_\-.:;\/\\]+/g,' ').replace(/#/g,' NO ')
    .replace(/\b(SHEET|SHT|DRAWING|DWG|PROJECT|PROJ|JOB|CLIENT|OWNER|DRAWN|CHECKED|ISSUE|REV|REVISION)(?=(NAME|TITLE|NO|NUMBER|NUM|BY|DATE|ADDRESS)\b)/g,'$1 ').replace(/\s+/g,' ').trim();
}
/* the app's own field an attribute's tag or a label's words stand for, or null */
function bimTfKey(s){
  var w=bimTfWords(s),i,T=[
    [/^(SHEET|SHT|DWG|DRAWING|PAGE)( (NUMBER|NO|NUM|NR))?$|^IDENTIFICATION( (NUMBER|NO))?$/,'sheet.number'],
    [/^(TOTAL|NO OF|NUMBER OF)( NUMBER OF)? (SHEETS|PAGES)$|^(SHEET|PAGE) (COUNT|TOTAL)$|^(SHEETS|PAGES)$/,'board.count'],
    [/^(SHEET|SHT|DWG|DRAWING) (TITLE|NAME)( 1)?$|^TITLE( 1)?$/,'board.name'],
    [/^(PROJECT|PROJ|JOB)( (NAME|TITLE))?( 1)?$/,'project.name'],
    [/^(CLIENT|OWNER|CUSTOMER)( NAME)?$|^LEGAL OWNER$/,'project.client'],
    [/^(DRAWN|DRN|DWN)( BY)?$|^(DRAFTED|CREATED) BY$|^DRAFTER$/,'project.drawnBy'],
    [/^(CHECKED|CHKD|CHK|CHECK)( BY)?$|^CHECKER$/,'project.checkedBy'],
    [/^(DATE|ISSUE DATE|DATE OF ISSUE|DATE ISSUED|SHEET DATE|DRAWING DATE)$/,'sheet.issued'],
    [/^(CURRENT )?(REV|REVISION)( (NO|NUMBER))?$/,'sheet.rev'],[/^(CURRENT )?(REV|REVISION) DATE$/,'sheet.revdate']];
  for(i=0;i<T.length;i++)if(T[i][0].test(w))return T[i][1];
  return null;
}
/* a field of one's own, from a tag: [its name, the project's or the sheet's] */
function bimTfOwn(tag){
  var w=bimTfWords(tag);
  return [(w.charAt(0)+w.slice(1).toLowerCase()).slice(0,60)||'Field',/^(PROJECT|PROJ|JOB|CLIENT|OWNER|OFFICE|COMPANY|FIRM|ARCHITECT|ENGINEER|CONTRACT|SITE|ADDRESS|STREET|CITY|STATE|ZIP|PHONE|TEL|EMAIL|WEB|PERMIT|LICEN[CS]E)\b/.test(w)?'p':'s'];
}

/* ---- its lines ---- */
function bimTfR(v){return Math.round(v*1000)/1000;}
/* a polyline's points, its arcs in steps of about 10 degrees (a bulge is the tangent of a quarter of the arc) */
function bimTfArcs(P,bl,cl){
  var out=[],i,n=P.length,a,b,t,c,r,s,m,j,x,y,h;
  if(!bl)return P;
  for(i=0;i<n;i++){
    a=P[i];b=P[(i+1)%n];out.push(a);
    if(!bl[i]||(i===n-1&&!cl))continue;
    t=4*Math.atan(bl[i]);h=(1-bl[i]*bl[i])/(4*bl[i]);
    x=(a[0]+b[0])/2-(b[1]-a[1])*h;y=(a[1]+b[1])/2+(b[0]-a[0])*h;
    r=Math.sqrt((a[0]-x)*(a[0]-x)+(a[1]-y)*(a[1]-y));s=Math.atan2(a[1]-y,a[0]-x);m=Math.max(2,Math.ceil(Math.abs(t)/0.175));
    for(j=1;j<m;j++){c=s+t*j/m;out.push([x+r*Math.cos(c),y+r*Math.sin(c)]);}
  }
  return out;
}
function bimTfRound(c,r,a1,a2){
  var t,m,j,out=[],D=Math.PI/180;
  while(a2<=a1)a2+=360;
  t=a2-a1;m=Math.max(3,Math.ceil(t/8));
  for(j=0;j<=m;j++)out.push([c[0]+r*Math.cos((a1+t*j/m)*D),c[1]+r*Math.sin((a1+t*j/m)*D)]);
  return out;
}
/* drawn for a black screen and printed black: only a true colour and the greys stay what they are */
function bimTfCol(c,layer){
  var own=c!==null&&c!==undefined&&c!==0&&c!==256,v=own?c:layer,m=typeof v==='string'?/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(v):null,g;
  if(m){
    g=parseInt(m[1],16);
    return own?g+parseInt(m[2],16)+parseInt(m[3],16)<690?v.toLowerCase():'#0b0b0b':m[1]===m[2]&&m[2]===m[3]&&g>=60&&g<=200?v.toLowerCase():'#0b0b0b';   /* a layer's own is a pen: only a grey one is kept */
  }
  return v===8||v===251||v===252?'#6b6b6b':v===9||v===253||v===254?'#b4b4b4':'#0b0b0b';
}
/* the entities as paths and words, in the drawing's own units: {P:[{p, cl, sw, col, fill, o: a circle}], T:[the texts], left:{kind: how many}} */
function bimTfParts(ents,layers){
  var R={P:[],T:[],left:{}};
  function no(k){R.left[k]=(R.left[k]||0)+1;}
  ents.forEach(function(e){
    var L=layers[e.layer]||{},sw,col,o;
    if(L.off||L.frozen||L.plot===false||/^defpoints$/i.test(e.layer||''))return;
    sw=e.lineweight>0?e.lineweight:L.lineweight>0?L.lineweight:0.25;col=bimTfCol(e.color,L.color);o={sw:Math.min(5,sw),col:col,fill:'none',cl:!!e.closed,wide:e.width||0};
    if(e.type==='LINE')o.p=[e.p1.slice(0,2),e.p2.slice(0,2)];
    else if(e.type==='LWPOLYLINE'||e.type==='POLYLINE'||e.type==='POLYPTS'){o.p=bimTfArcs(e.pts,e.bulges,e.closed);if(e.solid){o.fill=col;o.sw=0;}}
    else if(e.type==='CIRCLE'){o.p=[[e.c[0]-e.r,e.c[1]-e.r],[e.c[0]+e.r,e.c[1]+e.r]];o.o=true;}
    else if(e.type==='ARC')o.p=bimTfRound(e.c,e.r,e.a1,e.a2);
    else if(e.type==='HATCH'&&e.pattern==='solid'){
      e.loops.forEach(function(l,i){var q=bimTfArcs(l.pts,l.bulges,true);if(q.length>2)R.P.push({p:q,cl:true,sw:0,col:col,fill:i&&!(l.flags&1)?'#ffffff':col});});
      return;
    }else if(e.type==='TEXT'){if((e.def||e.tag||/\S/.test(e.text||''))&&e.h>0){e.col=col;R.T.push(e);}return;}
    else{no(e.type==='HATCH'?'hatch':e.type.toLowerCase());return;}
    if(o.p.length>1&&o.p.every(function(q){return isFinite(q[0]+q[1]);}))R.P.push(o);
  });
  return R;
}
function bimTfBox(L){
  var b=null;
  L.forEach(function(p){if(!b)b=[p[0],p[1],p[0],p[1]];else{b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1]);}});
  return b;
}
/* millimetres in a unit for something w x h units large: what the file says when that makes a title block, else inches or centimetres; a drawing that
   says neither is taken to be 420 mm long. [k, guessed] */
function bimTfScale(w,h,k){
  var m=Math.max(w,h),L=(k?[k]:[]).concat([1,25.4,10]),i;
  for(i=0;i<L.length;i++)if(m*L[i]>=60&&m*L[i]<=1500)return [L[i],!k||i>0];
  return [420/m,true];
}
/* where it goes on a sheet, by its shape: the whole page, down the right, along the bottom, or the corner */
function bimTfAt(w,h){
  var r=w/h;
  return Math.min(w,h)>=180&&Math.max(w,h)>=250&&r<=1.8&&r>=0.55?'p':r<=0.5?'r':r>=7?'b':'br';
}
/* lines that meet, of one width and colour, as one: fewer objects, the same marks */
function bimTfChain(P){
  var out=[],by={},done=[];
  function key(o,p){return o.sw+o.col+Math.round(p[0]*50)+','+Math.round(p[1]*50);}
  P.forEach(function(o,i){if(o.cl||o.o||o.fill!=='none'||o.p.length>400)return;[o.p[0],o.p[o.p.length-1]].forEach(function(p){var k=key(o,p);(by[k]=by[k]||[]).push(i);});});
  P.forEach(function(o,i){
    var q,go=true,j,k,n;
    if(done[i])return;
    done[i]=true;q={p:o.p.slice(),sw:o.sw,col:o.col,fill:o.fill,cl:o.cl,o:o.o};out.push(q);
    if(o.cl||o.o||o.fill!=='none')return;
    while(go&&q.p.length<450){
      go=false;k=by[key(q,q.p[q.p.length-1])]||[];
      for(j=0;j<k.length;j++)if(!done[k[j]]){n=P[k[j]];done[k[j]]=true;q.p=q.p.concat(key(n,n.p[0])===key(q,q.p[q.p.length-1])?n.p.slice(1):n.p.slice(0,-1).reverse());go=true;break;}
    }
  });
  return out;
}
/* a path as an object of a sheet */
function bimTfObj(o){
  var b=bimTfBox(o.p),w=b[2]-b[0],h=b[3]-b[1],W=Math.max(0.5,w),H=Math.max(0.5,h);
  if(o.o)return {t:'ellipse',x:bimTfR(b[0]),y:bimTfR(b[1]),w:bimTfR(W),h:bimTfR(H),fill:'none',fop:1,stroke:o.col,sw:o.sw};
  if(o.p.length===2&&!o.cl)return {t:'line',x:bimTfR(o.p[0][0]),y:bimTfR(o.p[0][1]),w:bimTfR(o.p[1][0]-o.p[0][0]),h:bimTfR(o.p[1][1]-o.p[0][1]),stroke:o.col,sw:o.sw};
  return {t:'pline',x:bimTfR(b[0]),y:bimTfR(b[1]),w:bimTfR(W),h:bimTfR(H),cl:o.cl,fill:o.fill,fop:1,stroke:o.sw?o.col:'none',sw:o.sw,
    pts:o.p.map(function(p){return [Math.round((p[0]-b[0])/W*1e5)/1e5,Math.round((p[1]-b[1])/H*1e5)/1e5];})};
}

/* ---- its words ---- */
var BIM_TF_CAP=0.716,BIM_TF_TOP=0.9465;   /* of the type's size: a capital's height, and the first line below its box at 1.2 line spacing */
/* about how wide words are whose capitals are h high */
function bimTfWide(s,h){var n=0,i;s=String(s||'');for(i=0;i<s.length;i++)n+=/[A-Z#%&@]/.test(s.charAt(i))?0.68:/[ .,:;'|il1!]/.test(s.charAt(i))?0.3:0.56;return n*h/BIM_TF_CAP;}
/* the free way from a point to the next line, up, down, left or right (d: [1,0] and so on); S: the lines that are level or upright */
function bimTfRoom(S,p,d){
  var m=Infinity;
  S.forEach(function(s){
    var up=s[0]===s[2],v;
    if(d[0]?!up||p[1]<Math.min(s[1],s[3])-0.01||p[1]>Math.max(s[1],s[3])+0.01:up||p[0]<Math.min(s[0],s[2])-0.01||p[0]>Math.max(s[0],s[2])+0.01)return;
    v=d[0]?(s[0]-p[0])*d[0]:(s[1]-p[1])*d[1];
    if(v>0.05&&v<m)m=v;
  });
  return m;
}
function bimTfSegs(P){
  var S=[];
  P.forEach(function(o){
    var i,a,b,n=o.p.length;
    if(o.o||o.fill!=='none')return;
    for(i=0;i<(o.cl?n:n-1);i++){a=o.p[i];b=o.p[(i+1)%n];if(Math.abs(a[0]-b[0])<0.02&&Math.abs(a[1]-b[1])>1)S.push([a[0],a[1],a[0],b[1]]);else if(Math.abs(a[1]-b[1])<0.02&&Math.abs(a[0]-b[0])>1)S.push([a[0],a[1],b[0],a[1]]);}
  });
  return S;
}
/* a text of the drawing, its place in millimetres already, as a text of a sheet; field: it is one, and may be longer than it is now */
function bimTfText(e,S,field){
  var em=e.h/BIM_TF_CAP,s=String(e.text||'').replace(/\r/g,'').replace(/\s+$/,''),L=s.split('\n'),n=L.length,est=Math.max.apply(null,L.map(function(t){return bimTfWide(t,e.h);})),H=em*1.2*n,
    al='left',v=0,p=e.p,r=((Math.round((e.rot||0)/90)%4)+4)%4,u=r===1?[0,-1]:r===3?[0,1]:[1,0],q,at,a,b,w,top;
  if(e.att){al=['left','center','right'][(e.att-1)%3];v=[3,2,1][Math.floor((e.att-1)/3)];}
  else if((e.ha||e.va)&&e.ha!==3&&e.ha!==5&&e.p2){p=e.p2;al=e.ha===1||e.ha===4?'center':e.ha===2?'right':'left';v=e.ha===4?2:e.va||0;}
  top=v===3?-em*(BIM_TF_TOP-BIM_TF_CAP):v===2?-(e.att?H/2:em*(BIM_TF_TOP-BIM_TF_CAP/2)):v===1?-H:-em*BIM_TF_TOP;   /* down from its point to its box's top */
  q=r===1?[1,0]:r===3?[-1,0]:[0,1];at=[p[0]+q[0]*(top+H/2),p[1]+q[1]*(top+H/2)];
  a=bimTfRoom(S,at,[-u[0],-u[1]])-0.4;b=bimTfRoom(S,at,u)-0.4;
  w=al==='left'?b:al==='right'?a:2*Math.min(a,b);
  if(!(w>2))w=Infinity;
  if(!field&&est>w&&est*0.6<w){em*=w/est;est=w;top+=(H-em*1.2*n)*(v===3?0:v===2?0.5:BIM_TF_TOP/1.2/n);H=em*1.2*n;at=[p[0]+q[0]*(top+H/2),p[1]+q[1]*(top+H/2)];}
  w=w===Infinity?field?Math.max(est*1.5,40):est*1.6+2:field?w:Math.max(est,Math.min(w,est*1.6+2));
  w=Math.min(400,w);
  a=al==='left'?0:al==='right'?-w:-w/2;   /* along the text, from its point to where its box starts */
  q={t:'text',x:0,y:0,w:0,h:0,s:s,fit:'fixed',fs:Math.max(3,Math.round(em/0.0352778)/10),fw:400,al:al,col:e.col||'#0b0b0b',lh:1.2};
  if(u[0]){q.x=p[0]+a;q.y=at[1]-H/2;q.w=w;q.h=H*1.04;}
  else{q.ro=r===1?90:270;q.w=H*1.04;q.h=w;q.x=at[0]-H/2;q.y=r===1?p[1]-a-w:p[1]+a;}
  ['x','y','w','h'].forEach(function(k){q[k]=bimTfR(q[k]);});
  return q;
}
/* the words that are the name of a field, and what is beside or below each: [{t: the label, key, v: the text that is its value or null, box: where a value goes}] */
function bimTfLabels(T,S,had){
  var K=T.map(function(e){return e.def||e.tag||(e.rot||0)%360?null:bimTfKey(e.text);}),out=[],n={};
  function mid(e){return [e.p[0]+Math.min(3,e.h),e.p[1]-e.h/2];}
  T.forEach(function(e,i){if(K[i])n[K[i]]=(n[K[i]]||0)+1;});
  T.forEach(function(e,i){
    var c,l,r,u,d,best=null,far,s,w=bimTfWide(e.text,e.h),right=/:\s*$/.test(e.text||''),row;
    if(!K[i]||n[K[i]]>1||had[K[i]])return;
    /* a table of revisions has a date and a number too: its head is a row of names */
    row=T.filter(function(q){return Math.abs(q.p[1]-e.p[1])<e.h*0.6&&/^(DESCRIPTION|REMARKS|ISSUED FOR|ISSUE|BY|MARK)$/.test(bimTfWords(q.text));}).length;
    if(row&&/^sheet\.(issued|rev|revdate)$/.test(K[i]))return;
    c=mid(e);l=bimTfRoom(S,c,[-1,0]);r=bimTfRoom(S,c,[1,0]);u=bimTfRoom(S,c,[0,-1]);d=bimTfRoom(S,c,[0,1]);
    far=!(l+r<=200&&u+d<=90);
    T.forEach(function(q,j){
      var m,x,y,z;
      if(j===i||K[j]||q.def||q.tag)return;
      m=mid(q);x=m[0]-c[0];y=m[1]-c[1];
      if(far?!(Math.abs(y)<e.h*0.7&&x>0&&x<w+35||x>-4&&x<30&&y>0&&y<9+q.h):x<-l||x>r||y<-u||y>d)return;
      z=Math.abs(y)+Math.max(0,Math.abs(x)-w)*0.3;
      if(!best||z<best.z)best={z:z,q:q};
    });
    /* nothing there: to the right of a label with a colon, else under it */
    s=Math.max(1.8,e.h*1.2);
    if(right)out.push({t:e,key:K[i],v:best&&best.q,box:{p:[e.p[0]+w+1,e.p[1]],h:e.h}});
    else out.push({t:e,key:K[i],v:best&&best.q,box:{p:[e.p[0],e.p[1]+(far||c[1]+d>e.p[1]+s+1.2?s+1:0.01)],h:far||c[1]+d>e.p[1]+s+1.2?s:0}});
  });
  return out;
}

/* ---- one space as a design ----
   {nm, w, h, at, objs, f: the fields it brings, found: how many, guessed: its size, art: lines too many to keep as lines, drawn as a picture instead, left} */
function bimTfDesign(sp,layers,most){
  var R=bimTfParts(sp.ents,layers),pts=[],b,k,g,pg=sp.page,ox,oy,H,W,S,T,d,F=[],own={},had={},objs=[],art=null,lines,m;
  R.P.forEach(function(o){pts=pts.concat(o.p.length>60?[bimTfBox(o.p).slice(0,2),bimTfBox(o.p).slice(2)]:o.p);});
  R.T.forEach(function(e){if(!pts.length||R.P.length<2)pts.push(e.p.slice(0,2),[e.p[0]+String(e.text||'').length*e.h*0.6,e.p[1]+e.h]);});
  b=bimTfBox(pts);if(!b||!(b[2]-b[0]>0)||!(b[3]-b[1]>0))return null;
  g=pg?[sp.k,false]:bimTfScale(b[2]-b[0],b[3]-b[1],sp.k);k=g[0];
  W=(b[2]-b[0])*k;H=(b[3]-b[1])*k;ox=b[0];oy=b[3];
  if(pg&&bimTfAt(W,H)==='p'&&W<=pg.w+1&&H<=pg.h+1){   /* a layout: the paper itself, its printable corner where the drawing has 0, 0 */
    ox=b[0]*k+pg.x>=-1&&b[2]*k+pg.x<=pg.w+1?-pg.x/k:b[0]-(pg.w-W)/2/k;
    oy=b[1]*k+pg.y>=-1&&b[3]*k+pg.y<=pg.h+1?(pg.h-pg.y)/k:b[3]+(pg.h-H)/2/k;W=pg.w;H=pg.h;
  }
  function at(p){return [(p[0]-ox)*k,(oy-p[1])*k];}
  R.P.forEach(function(o){o.p=o.p.map(at);if(o.wide*k>0.1)o.sw=Math.min(50,bimTfR(o.wide*k));});
  T=R.T.map(function(e){var q={},n;for(n in e)q[n]=e[n];q.p=at(e.p);if(e.p2)q.p2=at(e.p2);q.h=e.h*k;return q;}).filter(function(e){return e.p[0]>-W&&e.p[0]<2*W&&e.p[1]>-H&&e.p[1]<2*H;});
  S=bimTfSegs(R.P);
  d={nm:sp.nm,w:bimTfR(W),h:bimTfR(H),at:bimTfAt(W,H),guessed:g[1],left:R.left};
  function field(o,key){o.s='{{'+key+'}}';o.bind={k:'tok'};objs.push(o);had[key]=1;}
  T.forEach(function(e){
    var key,o;
    if(!(e.def||e.tag)||e.fixed)return;
    key=bimTfKey(e.tag)||(e.prompt&&bimTfKey(e.prompt));
    if(!key){
      m=bimTfOwn(e.tag||e.prompt);
      if(!own[m[0]]){own[m[0]]='x'+(F.length+1);F.push({k:own[m[0]],nm:m[0],sc:m[1]});}
      key='tb.'+own[m[0]];
    }
    o=bimTfText(e,S,true);field(o,key);e.done=true;
  });
  bimTfLabels(T.filter(function(e){return !e.done;}),S,had).forEach(function(q){
    var e=q.v||{p:q.box.p,h:q.box.h,text:'',col:q.t.col};
    if(q.v&&q.v.done||!(e.h>0)||had[q.key])return;
    field(bimTfText(e,S,true),q.key);if(q.v)q.v.done=true;
  });
  d.found=objs.length;
  T.forEach(function(e){if(!e.done)objs.push(bimTfText(e,S,false));});
  most=most||400;
  if(objs.length>most-4){d.lost=objs.length-most+4;objs=objs.slice(0,most-4);}
  lines=R.P;
  if(lines.length+objs.length>most-10)lines=bimTfChain(lines);
  lines=lines.reduce(function(L,o){var i;if(o.p.length<=500)L.push(o);else for(i=0;i<o.p.length-1;i+=498)L.push({p:o.p.slice(i,i+499),sw:o.sw,col:o.col,fill:o.fill,cl:false});return L;},[]);
  if(lines.length+objs.length>most-10)art=lines;
  else objs=lines.filter(function(o){return o.fill!=='none';}).concat(lines.filter(function(o){return o.fill==='none';})).map(bimTfObj).concat(objs);
  objs.forEach(function(o,i){o.id='e'+(i+1);});
  d.objs=objs;d.f=F;if(art)d.art=art;
  return d;
}
/* a page of a PDF as a design: its picture, and over it a field for every label its words name. T: its words, in millimetres from its corner */
function bimTfPage(nm,w,h,T){
  var d={nm:nm,w:bimTfR(w),h:bimTfR(h),at:bimTfAt(w,h),objs:[],f:[]};
  bimTfLabels(T,[],{}).forEach(function(q){
    var o;
    if(q.v){   /* what the page has there is covered, and the field takes its place */
      o=bimTfText(q.v,[],false);
      d.objs.push({t:'rect',x:o.x,y:o.y,w:bimTfR(bimTfWide(q.v.text,q.v.h)*1.05+1),h:o.h,fill:'#ffffff',fop:1,stroke:'none',sw:0,r:0});
    }
    o=bimTfText(q.v||{p:q.box.p,h:q.box.h,text:''},[],true);o.s='{{'+q.key+'}}';o.bind={k:'tok'};d.objs.push(o);
  });
  d.found=d.objs.filter(function(o){return o.t==='text';}).length;
  d.objs.forEach(function(o,i){o.id='e'+(i+2);});
  return d;
}
/* what was made of it, in words */
function bimTfSay(d,nm){
  var L=[],k,n=0;
  for(k in d.left||{})n+=d.left[k];
  L.push(d.found?d.found+(d.found===1?' field':' fields')+' found':'No fields found: Add field puts them in');
  if(d.guessed)L.push('its size is a guess, as the file does not say it');
  if(d.art)L.push('its lines are kept as a picture, there are too many');
  if(d.lost)L.push(d.lost+' texts left out');
  if(n)L.push(n+(n===1?' thing':' things')+' that a title block cannot hold left out');
  return nm+' is in. '+L.join('; ');
}
export { bimTfAt, bimTfDesign, bimTfPage, bimTfSay, bimTfSpaces };
