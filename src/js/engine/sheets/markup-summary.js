import { bimEscXml } from '../io/export-mappings.js';

/* markup-summary.js -- __acad3dV430 (docs/work-orders/v430/SPEC.md): the markups of a set as pages to read and to print, each with a picture of its place:
   where everything stands, page by page. Millimetres. Pure: markup-summary-run.js gives it the markups and the width of a text. */
var BIM_MU={pw:62,ph:42,gap:5};   /* a picture, and the room beside and under it */
/* what of a sheet W x H the picture shows: the markup b with room round it, never closer than life, and within the sheet where it can be */
function bimMuCrop(b,W,H){
  var A=BIM_MU.pw/BIM_MU.ph,w=Math.max(BIM_MU.pw,b.w+24),h=Math.max(BIM_MU.ph,b.h+24),x,y;
  if(w/h<A)w=h*A;else h=w/A;
  x=b.x+b.w/2-w/2;y=b.y+b.h/2-h/2;
  x=w>W?(W-w)/2:Math.max(0,Math.min(W-w,x));y=h>H?(H-h)/2:Math.max(0,Math.min(H-h,y));
  return {x:x,y:y,w:w,h:h};
}
/* where a markup and all that belongs to it is: a callout's line too */
function bimMuBox(n){
  var x0=Math.min(n.x,n.x+n.w),y0=Math.min(n.y,n.y+n.h),x1=Math.max(n.x,n.x+n.w),y1=Math.max(n.y,n.y+n.h);
  if(n.k==='call'){x0=Math.min(x0,n.x+n.tx);x1=Math.max(x1,n.x+n.tx);y0=Math.min(y0,n.y+n.ty);y1=Math.max(y1,n.y+n.ty);}
  return {x:x0,y:y0,w:x1-x0,h:y1-y0};
}
/* a text in lines no wider than w. wide(text, pt, bold) -> mm */
function bimMuWrap(t,w,pt,b,wide){
  var out=[];
  String(t).split(/\r\n|\r|\n/).forEach(function(p){
    var l='';
    p.split(/\s+/).forEach(function(q){
      var s=l?l+' '+q:q,i;
      if(wide(s,pt,b)<=w){l=s;return;}
      if(l)out.push(l);
      while(q.length>1&&wide(q,pt,b)>w){for(i=q.length-1;i>1&&wide(q.slice(0,i),pt,b)>w;i--);out.push(q.slice(0,i));q=q.slice(i);}   /* one word wider than the page */
      l=q;
    });
    out.push(l);
  });
  return out;
}
/* R: the rows: {hd: the group it is in, t: its name, st, stc: its status and that one's colour, col: its own, s: its words, L: smaller lines, A: [{w: who, s}],
   key: its sheet's id, W, H: the sheet's size, at: bimMuCrop's}. o: {x0, x1, y0, y1: where the page is free, title, sub: lines under it, wide}
   -> [{s: the page's marks as SVG, links: [{box, to, at}]}] */
function bimMuPages(R,o){
  var pages=[],P=null,y=0,hd=null,M=BIM_MU,tx=o.x0+M.pw+M.gap,tw=o.x1-tx,lh=function(pt){return pt*0.352778*1.32;};
  function f(v){return Math.round(v*1000)/1000;}
  function text(x,t,pt,b,c){
    if(t)P.s+='<text x="'+f(x)+'" y="'+f(y+pt*0.352778)+'" font-family="Arial,sans-serif" font-size="'+f(pt*0.352778)+'" font-weight="'+(b?700:400)+'" fill="'+(c||'#0b0b0b')+'">'+bimEscXml(t)+'</text>';
  }
  function line(c,w){P.s+='<line x1="'+f(o.x0)+'" y1="'+f(y)+'" x2="'+f(o.x1)+'" y2="'+f(y)+'" stroke="'+c+'" stroke-width="'+w+'"/>';}
  function page(){P={s:'',links:[]};pages.push(P);y=o.y0;}
  function head(more){text(o.x0,more?hd+', continued':hd,10.5,true);y+=lh(10.5)+1;line('#0b0b0b',0.35);y+=3;}
  page();
  text(o.x0,o.title,17,true);y+=lh(17)+1;
  (o.sub||[]).forEach(function(s){bimMuWrap(s,o.x1-o.x0,9,false,o.wide).forEach(function(l){text(o.x0,l,9,false,'#52514e');y+=lh(9);});});
  y+=4;
  R.forEach(function(r){
    var L=[],sw=o.wide(r.st,8.5,true),top,low,i,need,x=tx;
    function add(t,pt,b,c,in_){bimMuWrap(t,tw-(in_||0),pt,b,o.wide).forEach(function(l){L.push([l,pt,b,c,in_||0]);});}
    bimMuWrap(r.t,tw-sw-6,10,true,o.wide).forEach(function(l){L.push([l,10,true,null,0]);});
    if(r.s)add(r.s,9.5,false,null);
    r.L.forEach(function(s){add(s,8,false,'#52514e');});
    r.A.forEach(function(a){L.push(['',3,false,null,0]);add(a.w,8,false,'#52514e',3);if(a.s)add(a.s,9,false,null,3);});
    need=Math.max(M.ph,Math.min((o.y1-o.y0)*0.5,L.reduce(function(s,l){return s+lh(l[1]);},0)));   /* one longer than half a page goes on over the page */
    if(r.hd!==hd){
      hd=r.hd;
      if(y+lh(10.5)+4+need>o.y1)page();
      head(false);
    }else if(y+need>o.y1){page();head(true);}
    top=y;low=y+M.ph;
    P.s+='<svg x="'+f(o.x0)+'" y="'+f(y)+'" width="'+M.pw+'" height="'+M.ph+'" viewBox="'+[r.at.x,r.at.y,r.at.w,r.at.h].map(f).join(' ')+'"><image data-sheet="'+bimEscXml(r.key)+'" x="0" y="0" width="'+f(r.W)+'" height="'+f(r.H)+'"/></svg>'+
      '<rect x="'+f(o.x0)+'" y="'+f(y)+'" width="'+M.pw+'" height="'+M.ph+'" fill="none" stroke="#898781" stroke-width="0.2"/>'+
      '<circle cx="'+f(o.x1-sw-2.4)+'" cy="'+f(y+1.9)+'" r="1.1" fill="'+r.stc+'"/>';
    y+=0.4;text(o.x1-sw,r.st,8.5,true);y-=0.4;
    P.links.push({box:{x:o.x0,y:top,w:M.pw,h:M.ph},to:r.key,at:r.at});
    for(i=0;i<L.length;i++){
      if(y+lh(L[i][1])>o.y1){page();head(true);low=y;}
      text(x+L[i][4],L[i][0],L[i][1],L[i][2],L[i][3]);y+=lh(L[i][1]);
    }
    y=Math.max(y,low)+2.5;
    if(y<o.y1)line('#c3c2b7',0.2);
    y+=3;
  });
  return pages;
}
export { bimMuBox, bimMuCrop, bimMuPages };
