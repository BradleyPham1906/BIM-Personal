import { bimLbBase } from '../ladybug/runtime.js';
import { CAD_CRAFT_APP } from '../cad/cadcraft-app.js';
import { TAKEOFF_CRAFT_APP } from '../takeoff/takeoffcraft-app.js';
import { A3D_PDF } from './pdf-store.js';
import { bimPdfCanvas } from './pdf-page.js';
import { bimPdDraw, bimPdN, bimPdTree } from './pdf-draw.js';
import { bimPnWriter } from './pdf-annot.js';

/* pdf-make.js -- __acad3dV424 (docs/work-orders/v424/SPEC.md): pages of SVG as one PDF file, with pdf-lib (TakeoffCraft's own copy) for the file and
   CadCraft's reader and cutter of fonts for the letters: lines are lines, words can be selected and searched, and a page of another PDF goes in as
   the page it is, with the comments that were on it. Both load the first time a PDF is made. */
var A3D_PDM={libs:null,cx:null};
/* the files a PDF is made with, under runtime/: [pdf-lib, the font cutter, the four Liberation Sans, the full one]. An app's own folder has its version in it */
function bimPmFiles(){
  var v=TAKEOFF_CRAFT_APP.dir+'assets/vendor/',c=CAD_CRAFT_APP;
  return [v+'pdf-lib/1.17.1/pdf-lib.esm.min.js',c.dir+'assets/apps/cadcraft/'+c.version.replace(/\.\d+$/,'')+'/report/pdf-font.js']
    .concat(['Regular','Bold','Italic','BoldItalic'].map(function(k){return v+'pdfjs/6.3.289/standard_fonts/LiberationSans-'+k+'.ttf';}),[c.dir+'assets/vendor/liberation-sans/2.1.5/LiberationSans-Regular.ttf']);
}
function bimPmLibs(){
  if(!A3D_PDM.libs){
    var at=function(f){return new URL(String(bimLbBase())+f,document.baseURI).href;},im=new Function('u','return import(u);'),N=bimPmFiles(),
      get=function(f){return fetch(at(f)).then(function(r){if(!r.ok)throw new Error('a font did not load');return r.arrayBuffer();}).then(function(b){return new Uint8Array(b);});};
    A3D_PDM.libs=Promise.all([im(at(N[0])),im(at(N[1]))]).then(function(L){
      return Promise.all(N.slice(2).map(get))
        .then(function(F){return {P:L[0],F:L[1],ttf:F.map(function(b,i){return L[1].readTtf(b,{name:'LiberationSans'+(i===4?'-All':['','-Bold','-Italic','-BoldItalic'][i]),family:'Liberation Sans'});})};});
    });
    A3D_PDM.libs['catch'](function(){A3D_PDM.libs=null;});
  }
  return A3D_PDM.libs;
}
/* which of the page's own letters stand for a font on the screen: 0 to 3 of a plain one, or a serif's or a typewriter's name */
function bimPmFace(s){
  var ff=String(s['font-family']||'').toLowerCase(),w=String(s['font-weight']||''),b=/bold/.test(w)||parseInt(w,10)>=600,i=/italic|oblique/.test(s['font-style']||'');
  if(/mono|courier|consolas/.test(ff))return ['Courier','Courier-Bold','Courier-Oblique','Courier-BoldOblique'][(b?1:0)+(i?2:0)];
  if(/(^|[ ,'"])serif|georgia|times|garamond|palatino/.test(ff.replace(/sans-serif/g,'')))return ['Times-Roman','Times-Bold','Times-Italic','Times-BoldItalic'][(b?1:0)+(i?2:0)];
  return (b?1:0)+(i?2:0);
}
/* as wide as the screen has it, for each unit of its size */
function bimPmWide(s,t){
  var c=A3D_PDM.cx||(A3D_PDM.cx=document.createElement('canvas').getContext('2d')),f=(s['font-style']||'normal')+' '+(s['font-weight']||'400')+' 100px '+(s['font-family']||'system-ui,sans-serif');
  if(c.font!==f)c.font=f;
  return c.measureText(t).width/100;
}
/* a data URL's bytes and what they are */
function bimPmData(u){
  var m=/^data:([a-z\/+-]+);base64,(.*)$/.exec(u),b,o,i;
  if(!m)return null;
  b=atob(m[2]);o=new Uint8Array(b.length);for(i=0;i<b.length;i++)o[i]=b.charCodeAt(i);
  return {type:m[1],u:o};
}
/* any other picture, as a PNG */
function bimPmPng(u){
  return new Promise(function(res,rej){
    var i=new Image();
    i.onload=function(){
      var c=document.createElement('canvas');c.width=i.naturalWidth||300;c.height=i.naturalHeight||150;
      try{c.getContext('2d').drawImage(i,0,0);res(c.toDataURL('image/png'));}catch(e){rej(e);}
    };
    i.onerror=function(){rej(new Error('a picture could not be read'));};i.src=u;
  });
}
function bimPmInv(m){var d=m[0]*m[3]-m[1]*m[2];return [m[3]/d,-m[1]/d,-m[2]/d,m[0]/d,(m[2]*m[5]-m[3]*m[4])/d,(m[1]*m[4]-m[0]*m[5])/d];}
/* L: [{svg, w, h (mm), e: the paper around the sheet for its marks, bl: its bleed, title, num, id, links: [{box: mm, to: a page's id, at: mm on it}]}];
   o: {title, say(i), marks: {key: bimAnOf's, with its layer}, sheets: pages that are only drawn inside others, by their id in data-sheet (V430)} -> a promise of {u: the bytes, note: []} */
function bimPmMake(L,o){
  var K=72/25.4,note={},lost={},Q,P,doc,cx,fonts,uses={},pics={},pages={},srcs={},n=0,inner={},places={},later=[],AN;
  function N(k){return P.PDFName.of(k);}
  function stream(ops,d){return cx.register(cx.flateStream(ops,d||{}));}
  /* ---- letters ---- */
  function use(k){
    if(!uses[k]){
      uses[k]={res:'L'+(++n),ref:cx.nextRef()};
      if(typeof k==='number'||/^\d$/.test(k))uses[k].u=new Q.F.FontUse(Q.ttf[+k]);else uses[k].e=P.StandardFontEmbedder.for(k);
      fonts.set(N(uses[k].res),uses[k].ref);
    }
    return uses[k];
  }
  function can(k,c){
    var g;
    if(/^\d$/.test(String(k))){g=Q.ttf[+k].glyph(c.codePointAt(0));return !!g||c===' ';}
    return c.charCodeAt(0)<256&&!/[\u0080-\u009f]/.test(c)||/[\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac]/.test(c);
  }
  function font(s,t){
    var face=bimPmFace(s),out=[],cur=null;
    Array.from(t.normalize('NFC').replace(/[\n\r\t]/g,' ')).forEach(function(c){
      var k=can(face,c)?face:can(0,c)?0:can(4,c)?4:null;
      if(k===null&&/[\u2300\u2205]/.test(c)){c='\u00d8';k=face;}
      if(k===null){lost[c]=1;k=0;c='?';}
      if(!cur||cur.k!==k){cur={k:k,t:''};out.push(cur);}
      cur.t+=c;
    });
    return out.map(function(r){
      var U=use(r.k),q;
      if(U.u){q=U.u.encode(r.t);return {res:U.res,hex:q.hex,ops:q.ops,em:q.width/1000,t:r.t};}
      return {res:U.res,hex:U.e.encodeText(r.t).asString(),em:U.e.widthOfTextAtSize(r.t,1),t:r.t};
    });
  }
  function putFonts(){
    var W=[];
    Object.keys(uses).forEach(function(k){
      var U=uses[k],f,sub,r,nm,h=2166136261,tag='',i,cm;
      if(U.e){W.push(U.e.embedIntoContext(cx,U.ref));return;}
      f=U.u.font;sub=Q.F.subsetTtf(f,U.u.order);r=function(v){return Math.round(v*1000/f.unitsPerEm);};
      U.u.order.forEach(function(g){h^=g;h=Math.imul(h,16777619)>>>0;});
      for(i=0;i<6;i++){tag+=String.fromCharCode(65+h%26);h=Math.floor(h/26);}
      nm=tag+'+'+f.psName;cm='';
      for(i=0;i<U.u.chars.length;i+=100){
        r.L=U.u.chars.slice(i,i+100);
        cm+=r.L.length+' beginbfchar\n'+r.L.map(function(c,j){var x='',q;for(q=0;q<c.length;q++)x+=('000'+c.charCodeAt(q).toString(16)).slice(-4);return '<'+('000'+(i+j+1).toString(16)).slice(-4)+'> <'+x+'>';}).join('\n')+'\nendbfchar\n';
      }
      cx.assign(U.ref,cx.obj({Type:'Font',Subtype:'Type0',BaseFont:nm,Encoding:'Identity-H',
        ToUnicode:stream('/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n'+cm+'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend'),
        DescendantFonts:[cx.register(cx.obj({Type:'Font',Subtype:'CIDFontType2',BaseFont:nm,CIDSystemInfo:{Registry:P.PDFString.of('Adobe'),Ordering:P.PDFString.of('Identity'),Supplement:0},DW:r(f.advance(0)),
          W:[1,U.u.order.map(function(g){return r(f.advance(g));})],CIDToGIDMap:'Identity',
          FontDescriptor:cx.register(cx.obj({Type:'FontDescriptor',FontName:nm,Flags:32,FontBBox:f.bbox.map(r),ItalicAngle:f.italicAngle,Ascent:r(f.ascent),Descent:r(f.descent),CapHeight:r(f.capHeight),StemV:80,
            FontFile2:cx.register(cx.flateStream(sub.bytes,{Length1:sub.bytes.length}))}))}))]}));
    });
    return Promise.all(W);
  }
  /* ---- pictures ---- */
  function pic(u){
    if(pics[u]===undefined)pics[u]=(function(){
      var D=bimPmData(u),go=function(d){return d.type==='image/png'?doc.embedPng(d.u):doc.embedJpg(d.u);};
      return (D&&/^image\/(png|jpe?g)$/.test(D.type)?go(D)['catch'](function(){return bimPmPng(u).then(function(v){return go(bimPmData(v));});}):bimPmPng(u).then(function(v){return go(bimPmData(v));}))
        .then(function(e){return {ref:e.ref,w:e.width,h:e.height};})['catch'](function(e){console.warn('[BIM] A picture is not in the PDF',e);note['A picture could not be read']=1;return null;});
    })();
    return pics[u];
  }
  /* ---- a page of another PDF: itself, upright, with what was drawn on it as comments ---- */
  function page(key){
    var q=key.split('/'),h=q[0],p=+q[1];
    if(pages[key])return pages[key];
    if(!srcs[h])srcs[h]=A3D_PDF.rec[h]?P.PDFDocument.load(A3D_PDF.rec[h].u,{updateMetadata:false}):Promise.reject(new Error('it is not in this browser'));
    pages[key]=srcs[h].then(function(S){return pageForm(S,S.getPage(p-1),h,p);})['catch'](function(e){
      console.warn('[BIM] Page '+p+' of a PDF goes in as a picture',e);
      return bimPdfCanvas(h,p,200/96).then(function(c){return pic(c.toDataURL('image/jpeg',0.92));}).then(function(r){
        note[(A3D_PDF.rec[h].name||'A PDF')+', page '+p+', went in as a picture: '+(/encrypt/i.test(e&&e.message)?'it is locked against copying':'its file is not quite right')]=1;
        return r?{ref:r.ref,w:r.w,h:r.h,pic:true}:null;
      });
    })['catch'](function(e){console.warn('[BIM] A page of a PDF is not in the set',e);note['Page '+p+' of '+((A3D_PDF.rec[h]||{}).name||'a PDF')+' could not be put in']=1;return null;});
    return pages[key];
  }
  function pageForm(S,sp,h,p){
    var c=sp.getCropBox(),m=sp.getMediaBox(),l=Math.max(c.x,m.x),b=Math.max(c.y,m.y),r=Math.min(c.x+c.width,m.x+m.width),t=Math.min(c.y+c.height,m.y+m.height),a=((sp.getRotation().angle%360)+360)%360,
      M=a===90?[0,-1,1,0,-b,r]:a===180?[-1,0,0,-1,r,t]:a===270?[0,1,-1,0,t,-l]:[1,0,0,1,-l,-b],W=a%180?t-b:r-l,H=a%180?r-l:t-b,X={},ops='',R=A3D_PDF.rec[h],T=R&&R.txt[p],C=P.PDFObjectCopier.for(S.context,cx),An=sp.node.Annots(),i;
    function num(q){return q&&q.asArray().map(function(v){return S.context.lookup(v).asNumber();});}
    function annot(d,k){
      var F=d.lookup(N('F')),AP=d.lookup(N('AP')),st,s,sub=String(d.lookup(N('Subtype'))),bx,mt,rc,q,x,y;
      F=F?F.asNumber():0;
      if(!AP||F&2||F&32||sub==='/Popup')return;
      s=AP.lookup(N('N'));
      if(s instanceof P.PDFDict&&!(s instanceof P.PDFRawStream)){st=d.lookup(N('AS'));s=st?s.lookup(st):null;}
      if(!s||!s.dict)return;
      bx=num(s.dict.lookup(N('BBox')));mt=num(s.dict.lookup(N('Matrix')))||[1,0,0,1,0,0];rc=num(d.lookup(N('Rect')));
      if(!bx||!rc)return;
      q=[[bx[0],bx[1]],[bx[2],bx[1]],[bx[2],bx[3]],[bx[0],bx[3]]].map(function(v){return [mt[0]*v[0]+mt[2]*v[1]+mt[4],mt[1]*v[0]+mt[3]*v[1]+mt[5]];});   /* ISO 32000-1, 12.5.5, algorithm 8.1 */
      x=q.map(function(v){return v[0];});y=q.map(function(v){return v[1];});
      q=[Math.min.apply(null,x),Math.min.apply(null,y),Math.max.apply(null,x),Math.max.apply(null,y)];
      if(!(q[2]>q[0])||!(q[3]>q[1]))return;
      x=(Math.abs(rc[2]-rc[0]))/(q[2]-q[0]);y=(Math.abs(rc[3]-rc[1]))/(q[3]-q[1]);
      X['A'+k]=cx.register(C.copy(s));
      ops+='\nq '+[x,0,0,y,Math.min(rc[0],rc[2])-q[0]*x,Math.min(rc[1],rc[3])-q[1]*y].map(bimPdN).join(' ')+' cm /A'+k+' Do Q';
    }
    i=sp.node.clone();['Annots','B','StructParents','Metadata','Thumb','AA'].forEach(function(k){i['delete'](N(k));});   /* only what the page draws */
    return P.PDFPageEmbedder.for(C.copy(i),{left:l,bottom:b,right:r,top:t},[1,0,0,1,0,0]).then(function(E){
      X.P=cx.nextRef();
      return E.embedIntoContext(cx,X.P);
    }).then(function(){
      ops='q /P Do Q';
      if(An)for(i=0;i<An.size();i++)try{annot(S.context.lookup(An.get(i)),i);}catch(e){console.warn('[BIM] A comment on a PDF is not in the set',e);note['A comment on '+(R.name||'a PDF')+', page '+p+', could not be read']=1;}
      if(T&&T.length){   /* the words read from a scan: there to be found and copied, not seen (text rendering mode 3) */
        ops+='\nq '+bimPmInv(M).map(function(v){return String(Math.round(v*1e6)/1e6);}).join(' ')+' cm BT 3 Tr';
        T.forEach(function(w){
          var L=font({},w[0]+' '),em=0,fs=Math.max(1,w[4]*H*0.95),x=w[1]*W,z;
          L.forEach(function(q){em+=q.em;});z=em>0?Math.max(0.2,Math.min(4,(w[3]*W+fs*0.25)/(em*fs))):1;
          L.forEach(function(q){ops+='\n/'+q.res+' '+bimPdN(fs)+' Tf '+bimPdN(z*100)+' Tz 1 0 0 1 '+bimPdN(x)+' '+bimPdN(H-(w[2]+w[4]*0.92)*H)+' Tm <'+q.hex+'> Tj';x+=q.em*fs*z;});
        });
        ops+='\nET Q';
      }
      return {ref:stream(ops,{Type:'XObject',Subtype:'Form',BBox:[l,b,r,t],Matrix:M,Resources:{XObject:X,Font:fontsRef}}),w:W,h:H};
    });
  }
  /* ---- one page of the set ---- */
  var fontsRef,refs=[];
  function put(q,inside){
    var T=bimPdTree(q.svg),want=[],keys=[],subs=[];
    (function find(e){var k=e.a&&e.a['data-pdfpage'],m;if(e.a&&e.a['data-sheet'])subs.push(e.a['data-sheet']);else if(k){if(keys.indexOf(k)<0)keys.push(k);}else if((m=/^pic:(\d+)$/.exec(e.n==='image'&&e.a.href||''))&&want.indexOf(+m[1])<0)want.push(+m[1]);e.c.forEach(find);})(T.root);
    return Promise.all([Promise.all(want.map(function(i){return pic(T.pics[i]);})),Promise.all(keys.map(page))]).then(function(G){
      var XO={},D,R,GS={},PT={},res,pg,k,at=(q.e||0)*K,W=q.w*K,H=q.h*K,bl=(q.bl||0)*K,An=[];
      function give(g,nm){if(!g)return null;XO[nm]=g.ref;return {res:nm,w:g.w,h:g.h,pic:g.pic};}
      D=bimPdDraw(T,q.w,q.h,{font:font,wide:bimPmWide,pic:function(i){return give(G[0][want.indexOf(i)],'I'+i);},page:function(key){return give(G[1][keys.indexOf(key)],'Q'+keys.indexOf(key));},
        sheet:function(key){return give(inner[key],'S'+subs.indexOf(key));}});
      R=D.res;
      for(k in R.gs){GS[k]={Type:'ExtGState',ca:R.gs[k].ca,CA:R.gs[k].CA};if(R.gs[k].BM)GS[k].BM=R.gs[k].BM;}
      res=cx.nextRef();
      R.tiles.forEach(function(t){PT[t.res]=stream(t.ops,{Type:'Pattern',PatternType:1,PaintType:1,TilingType:1,BBox:[0,0,t.w,t.h],XStep:t.w,YStep:t.h,Matrix:t.m,Resources:res});});
      R.forms.forEach(function(f){XO[f.res]=stream(f.ops,{Type:'XObject',Subtype:'Form',BBox:[0,0,W,H],Group:{Type:'Group',S:'Transparency'},Resources:res});});
      function look(m){   /* a markup's look, blended and see through as it is on the sheet: that has to be in it (12.5.2, CA) */
        var s=m.ops,f;
        if(!m.bm&&!(m.a<1))return s;
        GS['M'+(m.bm||'')+Math.round(m.a*1000)]={Type:'ExtGState',BM:m.bm||'Normal',ca:m.a,CA:m.a};
        if(m.a<1){f='K'+m.id;XO[f]=stream(s,{Type:'XObject',Subtype:'Form',BBox:[0,0,W,H],Group:{Type:'Group',S:'Transparency'},Resources:res});s='/'+f+' Do';}
        return '/M'+(m.bm||'')+Math.round(m.a*1000)+' gs '+s;
      }
      if(inside)D.ops+=D.marks.map(function(m){return '\nq '+look(m)+' Q';}).join('');
      else An=D.marks.map(function(m){
        var x=m.box.map(function(v,i){return Math.max(0,Math.min(i%2?H:W,v));});
        return {m:m,x:x,ap:stream(look(m),{Type:'XObject',Subtype:'Form',BBox:x,Resources:res})};
      });
      cx.assign(res,cx.obj({ProcSet:['PDF','Text','ImageB','ImageC'],Font:fontsRef,XObject:XO,ExtGState:GS,Pattern:PT}));
      if(inside){inner[q.id]={ref:stream(D.ops,{Type:'XObject',Subtype:'Form',BBox:[0,0,W,H],Resources:res}),w:W,h:H};return;}
      pg=doc.addPage([W,H]);
      pg.node.set(N('Contents'),stream(D.ops));pg.node.set(N('Resources'),res);
      k=[];
      An.forEach(function(a){   /* each markup is a comment in the PDF, of its own kind, as another program lists it */
        var c=o.marks&&o.marks[q.id+'/'+a.m.id]||{d:{Type:'Annot',Subtype:'Stamp',F:4,NM:{t:q.id+'/'+a.m.id},C:[0,0,0]},box:a.x,thread:[]};
        k=k.concat(AN.put(c,{rect:a.x,look:a.ap,page:pg.ref,layer:c.layer,op:a.m.a}));
      });
      if(k.length)pg.node.set(N('Annots'),cx.obj(k));
      if(q.key){k={};D.marks.forEach(function(m){if(q.key.k[m.id]!==undefined)k[m.id]=q.key.k[m.id];});q.key.k=k;pg.node.set(N('BIMPage'),P.PDFHexString.fromText(JSON.stringify(q.key)));}   /* __acad3dV435: which sheet it is, and what was on it, for when it comes back */
      if(at){pg.setTrimBox(at,at,W-2*at,H-2*at);pg.setBleedBox(at-bl,at-bl,W-2*(at-bl),H-2*(at-bl));}
      places[q.id]={ref:pg.ref,h:H};
      (q.links||[]).forEach(function(l){later.push({pg:pg,h:H,l:l});});
      refs.push(pg.ref);
    });
  }
  /* places pressed to go to another page, once all are there */
  function links(){
    function pts(b,h){return [b.x*K,h-(b.y+b.h)*K,(b.x+b.w)*K,h-b.y*K].map(function(v){return Math.round(v*100)/100;});}
    later.forEach(function(q){
      var t=places[q.l.to],A;
      if(!t)return;
      A=q.pg.node.Annots();if(!A){A=cx.obj([]);q.pg.node.set(N('Annots'),A);}
      A.push(AN.link(pts(q.l.box,q.h),t.ref,q.l.at?pts(q.l.at,t.h):null));
    });
  }
  /* the sheets by name at the side, and their numbers where a page's number is asked for */
  function side(){
    var top=cx.nextRef(),it=L.map(function(){return cx.nextRef();}),c=doc.catalog;
    L.forEach(function(q,i){
      var d={Title:P.PDFHexString.fromText(q.title),Parent:top,Dest:[refs[i],'Fit']};
      if(i)d.Prev=it[i-1];if(i<it.length-1)d.Next=it[i+1];
      cx.assign(it[i],cx.obj(d));
    });
    cx.assign(top,cx.obj({Type:'Outlines',First:it[0],Last:it[it.length-1],Count:it.length}));
    c.set(N('Outlines'),top);if(it.length>1)c.set(N('PageMode'),N('UseOutlines'));
    c.set(N('PageLabels'),cx.obj({Nums:[].concat.apply([],L.map(function(q,i){return [i,q.num?{P:P.PDFHexString.fromText(q.num)}:{S:'D',St:i+1}];}))}));
  }
  return bimPmLibs().then(function(z){Q=z;P=z.P;return P.PDFDocument.create();}).then(function(d){
    doc=d;cx=d.context;fonts=cx.obj({});fontsRef=cx.register(fonts);AN=bimPnWriter(P,cx);
    return (o.sheets||[]).reduce(function(w,q){return w.then(function(){return new Promise(function(res){setTimeout(res,0);});}).then(function(){return put(q,true);});},Promise.resolve());
  }).then(function(){
    return L.reduce(function(w,q,i){return w.then(function(){if(o.say)o.say(i);return new Promise(function(res){setTimeout(res,0);});}).then(function(){return put(q);});},Promise.resolve());
  }).then(putFonts).then(function(){
    links();side();AN.done(doc.catalog);doc.setTitle(o.title,{showInWindowTitleBar:true});doc.setProducer('BIM-Personal, with pdf-lib');doc.setCreator('BIM-Personal');
    if(Object.keys(lost).length)note['No letter for '+Object.keys(lost).slice(0,8).join(' ')+': a question mark stands there']=1;
    return doc.save();
  }).then(function(u){return {u:u,note:Object.keys(note)};});
}
export { bimPmFiles, bimPmMake, bimPmWide };
