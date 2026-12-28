import { bimBobValid } from './board-objects.js';
import { bimLvTokens } from './live-text.js';
import { bimRvKeepOn } from './revisions.js';

/* title-block.js -- V419 (docs/work-orders/v419/SPEC.md): title blocks as designs of the set, without the page: what is kept, the ones to start
   from, a design at a sheet's size, where it stands on a page, and a field's name in words and back. Millimetres.
   The set's record: {d:[{id, nm, w, h, at, objs, from, ed}], f:[{k, nm, sc}], def}. at: br the corner, r down the right side, b along the bottom, p the whole page (V422).
   from: what it was made of, a starter or a library entry; ed: changed since. A field is the project's (sc p) or the sheet's (s). */
function bimTbDrawable(n){return /^(rect|ellipse|line|pline|text|image|revs)$/.test(n.t);}
function bimTbText(v,most){return typeof v==='string'?v.replace(/\s+/g,' ').trim().slice(0,most):'';}
/* a field's name: no mark that [Name] or {{key}} is read by */
function bimTbName(v){return bimTbText(typeof v==='string'?v.replace(/[\[\]{}|]/g,' '):'',60);}
function bimTbObjs(L){return (bimBobValid(Array.isArray(L)?L.filter(function(n){return n&&bimTbDrawable(n);}):[],[])||[]).map(function(n){delete n.layer;return n;});}
function bimTbDesignValid(d){
  var ok=function(v){return typeof v==='number'&&v>=5&&v<=20000;},r;
  if(!d||typeof d!=='object'||!/^tb\d{1,5}$/.test(d.id)||!ok(d.w)||!ok(d.h))return null;
  r={id:d.id,nm:bimTbText(d.nm,60)||'Title block',w:d.w,h:d.h,at:d.at==='r'||d.at==='b'||d.at==='p'?d.at:'br',objs:bimTbObjs(d.objs)};
  if(typeof d.from==='string'&&/^[A-Za-z0-9-]{1,60}$/.test(d.from))r.from=d.from;
  if(d.ed===true)r.ed=true;
  return r;
}
/* the set's title blocks and fields as saved, good, or null when it has none */
function bimTbKeepAll(p){
  var r={d:[],f:[]},seen={};
  if(!p||typeof p!=='object')return null;
  (Array.isArray(p.d)?p.d:[]).forEach(function(d){d=bimTbDesignValid(d);if(d&&!seen[d.id]&&r.d.length<100){seen[d.id]=1;r.d.push(d);}});
  (Array.isArray(p.f)?p.f:[]).forEach(function(f){
    var nm=f&&typeof f==='object'?bimTbName(f.nm):'';
    if(!nm||!/^x\d{1,5}$/.test(f.k)||seen[f.k]||r.f.length>=200)return;
    seen[f.k]=1;r.f.push({k:f.k,nm:nm,sc:f.sc==='p'?'p':'s'});
  });
  if(typeof p.def==='string'&&(seen[p.def]&&/^tb/.test(p.def)||p.def==='us'))r.def=p.def;
  return r.d.length||r.f.length||r.def?r:null;
}
/* what a sheet's title block keeps: its design, and its own fields' values */
function bimTbKeepOn(n,r){
  var f={},k,any=false;
  if(typeof n.d==='string'&&/^tb\d{1,5}$/.test(n.d))r.d=n.d;
  if(n.f&&typeof n.f==='object')for(k in n.f)if(n.f.hasOwnProperty(k)&&/^x\d{1,5}$/.test(k)&&bimTbText(n.f[k],400)){f[k]=bimTbText(n.f[k],400);any=true;}
  if(any)r.f=f;
  if((k=bimRvKeepOn(n.rv)))r.rv=k;   /* __acad3dV422: the revisions it has */
  return r;
}
function bimTbNewId(L,p,key){var m=0;L.forEach(function(q){var i=+String(q[key]).slice(p.length);if(i>m)m=i;});return p+(m+1);}

/* ---- the fields: [key, name, scope]; scope p or s is filled in by a person, '' is worked out by the app ---- */
function bimTbFields(live,own){
  var nm={'board.name':'Sheet title','board.number':'Page','board.count':'Pages'},sc={'project.name':'p','project.client':'p','project.drawnBy':'p','project.checkedBy':'p','board.name':'s','sheet.number':'s','sheet.issued':'s'};
  return live.filter(function(k){return !k[4]&&k[0].indexOf('tb.')!==0;}).map(function(k){return [k[0],nm[k[0]]||k[1],sc[k[0]]||''];}).concat(own.map(function(f){return ['tb.'+f.k,f.nm,f.sc];}));
}
function bimTbField(F,key){var i;for(i=0;i<F.length;i++)if(F[i][0]===key)return F[i];return null;}
function bimTbByName(F,nm){var i;nm=String(nm).replace(/\s+/g,' ').trim().toLowerCase();for(i=0;i<F.length;i++)if(F[i][1].toLowerCase()===nm)return F[i];return null;}
/* {{project.client}} as it is written by a person, [Client], and back; a bracket that names no field stays a bracket */
function bimTbWords(s,F,bare){
  var out='',at=0;
  bimLvTokens(s).forEach(function(t){
    var f=bimTbField(F,t.key);
    out+=s.slice(at,t.i)+(f?bare?f[1]:'['+f[1]+(t.dp===null?'':'|'+t.dp)+']':s.slice(t.i,t.i+t.n));at=t.i+t.n;
  });
  return out+s.slice(at);
}
function bimTbTokens(s,F){
  return String(s).replace(/\[([^\[\]|]{1,60})(?:\|([0-6]))?\]/g,function(all,nm,dp){var f=bimTbByName(F,nm);return f?'{{'+f[0]+(dp===undefined?'':'|'+dp)+'}}':all;});
}
/* the fields in a design's texts, each once, as a page is read: [{n: the text, key}] */
function bimTbSpots(objs){
  var out=[],seen={};
  objs.filter(function(n){return n.t==='text';}).sort(function(a,b){return Math.abs(a.y-b.y)>1.5?a.y-b.y:a.x-b.x;}).forEach(function(n){
    bimLvTokens(n.s).forEach(function(t){if(!seen[t.key]){seen[t.key]=1;out.push({n:n,key:t.key});}});
  });
  return out;
}
/* the text with a field at p, or the nearest within 6 mm: its label is beside it */
function bimTbHit(objs,p,far){
  var best=null,d0=far||6;
  objs.forEach(function(n){
    var dx,dy,d;
    if(n.t!=='text'||!bimLvTokens(n.s).length)return;
    dx=Math.max(n.x-p[0],0,p[0]-n.x-n.w);dy=Math.max(n.y-p[1],0,p[1]-n.y-n.h);d=Math.sqrt(dx*dx+dy*dy);
    if(d<d0||(d===0&&!d0)){d0=d;best=n;}
  });
  return best;
}

/* ---- its size and its place ---- */
function bimTbR(v){return Math.round(v*1000)/1000;}
/* the design's objects in a box on the paper: places stretch, type and line widths do not */
function bimTbFit(d,b){
  var sx=b.w/d.w,sy=b.h/d.h,k=d.at==='p'?Math.min(sx,sy):1;   /* __acad3dV422: a whole page is made smaller or larger as a print is, its type too */
  return d.objs.map(function(n){var c=JSON.parse(JSON.stringify(n));c.x=bimTbR(b.x+n.x*sx);c.y=bimTbR(b.y+n.y*sy);c.w=bimTbR(n.w*sx);c.h=bimTbR(n.h*sy);if(k!==1)['fs','sw','r'].forEach(function(q){if(typeof c[q]==='number')c[q]=bimTbR(c[q]*k);});return c;});
}
/* objects drawn on the paper, as the design keeps them: from the box's corner, and with nothing of a sheet's layers */
function bimTbBack(objs,b){
  return bimTbObjs(objs.map(function(n){
    var c=JSON.parse(JSON.stringify(n));
    ['layer','tr','bm','mask','lw','lh','la'].forEach(function(k){delete c[k];});
    c.x=bimTbR(n.x-b.x);c.y=bimTbR(n.y-b.y);
    return c;
  }));
}
/* where it stands: in the sheet's frame, or 10 mm inside a page without one */
function bimTbPlace(d,pg,frame){
  if(d.at==='p')return {x:0,y:0,w:pg.w,h:pg.h};
  var r=frame||{x:10,y:10,w:pg.w-20,h:pg.h-20},w=d.at==='b'?r.w:Math.min(d.w,r.w),h=d.at==='r'?r.h:Math.min(d.h,r.h);
  return {x:bimTbR(r.x+r.w-w),y:bimTbR(r.y+r.h-h),w:bimTbR(w),h:bimTbR(h)};
}
/* __acad3dV422: what a title block as large as the page leaves no room on, box by box: its words, its lines, its smaller pictures; b: its place */
function bimTbTaken(d,b){
  var L=[];
  function add(x,y,w,h){if(w<b.w*0.5||h<b.h*0.5)L.push({x:x,y:y,w:w,h:h});}
  bimTbFit(d,b).forEach(function(n){
    if(n.t==='pline'&&n.pts)n.pts.forEach(function(p,i){var q=n.pts[i+1]||(n.cl?n.pts[0]:null);if(q)add(n.x+Math.min(p[0],q[0])*n.w,n.y+Math.min(p[1],q[1])*n.h,Math.abs(p[0]-q[0])*n.w,Math.abs(p[1]-q[1])*n.h);});
    else add(Math.min(n.x,n.x+n.w),Math.min(n.y,n.y+n.h),Math.abs(n.w),Math.abs(n.h));
  });
  return L;
}
/* the free place for something w x h at the right of a whole page, as low as it can be, clear of what is there, or null */
function bimTbClear(d,w,h){
  var T=bimTbTaken(d,{x:0,y:0,w:d.w,h:d.h}),x,y;
  function hit(q){return x-1<q.x+q.w&&x+w+1>q.x&&y-1<q.y+q.h&&y+h+1>q.y;}
  for(x=Math.floor(d.w-w);x>=0;x-=2)for(y=Math.floor(d.h-h);y>=0;y--)if(!T.some(hit))return [x,y];
  return null;
}
/* a free place for something new in a box w x h, clear of the words, the pictures and the lines; above the box when there is none */
function bimTbFree(objs,w,h,bw,bh){
  var x,y,T=[];
  objs.forEach(function(n){
    if(n.t==='image'||n.t==='revs')T.push(n);
    else if(n.t==='line')T.push({x:Math.min(n.x,n.x+n.w),y:Math.min(n.y,n.y+n.h),w:Math.abs(n.w),h:Math.abs(n.h)});
    else if(n.t==='text')T.push({x:n.x,y:n.y,h:n.h,w:n.al&&n.al!=='left'?n.w:Math.min(n.w,(bimLvTokens(n.s).length?16:n.s.length)*(n.fs||10)*0.23)});   /* its words, not its whole frame */
  });
  function free(){return !T.some(function(n){return n.x<x+bw&&n.x+n.w>x&&n.y<y+bh&&n.y+n.h>y;});}
  for(y=1;y+bh<=h;y+=1)for(x=1;x+bw<=w;x+=1)if(free())return [x,y];
  return [1,-bh-1];
}

/* ---- the ones to start from ---- */
function bimTbDraw(){
  var L=[];
  function put(n){n.id='e'+(L.length+1);L.push(n);return n;}
  function words(x,y,w,h,s,o){var n={t:'text',x:x,y:y,w:w,h:h,s:s,fit:'fixed',fs:6.8,fw:700,al:'left',col:'#0b0b0b',lh:1.2},k;if(bimLvTokens(s).length)n.bind={k:'tok'};for(k in o||{})n[k]=o[k];return put(n);}
  return {L:L,words:words,
    box:function(w,h){put({t:'rect',x:0,y:0,w:w,h:h,fill:'#ffffff',fop:1,stroke:'#0b0b0b',sw:0.5,r:0});},
    line:function(x,y,w,h){put({t:'line',x:x,y:y,w:w,h:h,stroke:'#0b0b0b',sw:0.25});},
    cell:function(x,y,w,h,label,s,fs){words(x+1.1,y+0.8,w-2,2.4,label,{fs:5.1,fw:400,col:'#52514e',up:true});words(x+1.1,y+3.3,w-2,Math.max(h-3.6,2.9),s,{fs:fs||6.8});}};
}
var BIM_TB_CELLS=[['Title','{{board.name}}'],['Project','{{project.name}}'],['Legal owner','{{project.client}}'],['Created by','{{project.drawnBy}}'],['Approved by','{{project.checkedBy}}'],
  ['Document type','{{sheet.kind}}'],['Identification','{{sheet.number}}'],['Date of issue','{{sheet.issued}}'],['Sheet','{{board.number}} of {{board.count}}']];
/* a title block as it was before it had a design, st iso or us, at its size: the rows layout-print.js draws */
function bimTbOld(st,w,h){
  var D=bimTbDraw(),C=BIM_TB_CELLS,R=st==='us'?C.map(function(c){return [1,[c]];}):[[1.3,[C[0]]],[1,[C[1],C[2]]],[1,[C[3],C[4],C[5]]],[1,C.slice(6)]],y=0,sum=R.reduce(function(t,r){return t+r[0];},0);
  D.box(w,h);
  R.forEach(function(r,i){
    var ch=r[0]*h/sum,cw=w/r[1].length;
    if(i)D.line(0,y,w,0);
    r[1].forEach(function(c,j){if(j)D.line(cw*j,y,0,ch);D.cell(cw*j,y,cw,ch,c[0],c[1],i?0:11.3);});
    y+=ch;
  });
  return {nm:st==='us'?'Title strip':'ISO 7200',w:w,h:h,at:st==='us'?'r':'br',objs:bimTbObjs(D.L)};
}
/* [key, name]; iso and us stay the plain ones until they are edited */
function bimTbStarts(){return [['iso','ISO 7200, in the corner'],['us','Strip down the right'],['side','Wide strip, large number'],['band','Band along the bottom'],['small','Small, for A4 and Letter']];}
function bimTbStart(k){
  var D=bimTbDraw(),y=44;
  if(k==='iso')return bimTbOld('iso',180,36);
  if(k==='us')return bimTbOld('us',38,254);
  if(k==='side'){   /* its top is left clear for a picture */
    D.box(64,270);D.line(0,44,64,0);
    [[38,'Project','{{project.name}}',14],[24,'Client','{{project.client}}',9],[44,'Sheet title','{{board.name}}',14],[14,'Date of issue','{{sheet.issued}}',0]].forEach(function(r){D.cell(0,y,64,r[0],r[1],r[2],r[3]);y+=r[0];D.line(0,y,64,0);});
    D.cell(0,y,32,14,'Drawn by','{{project.drawnBy}}');D.line(32,y,0,14);D.cell(32,y,32,14,'Checked by','{{project.checkedBy}}');y+=14;D.line(0,y,64,0);
    D.cell(0,y,64,270-y-12,'Sheet number','{{sheet.number}}',44);D.line(0,258,64,0);D.words(1.1,262,61,4,'{{board.number}} of {{board.count}}');
    return {nm:'Wide strip',w:64,h:270,at:'r',objs:bimTbObjs(D.L)};
  }
  if(k==='band'){
    D.box(390,18);
    [[0,110,'Project','{{project.name}}',11],[110,70,'Client','{{project.client}}',9],[180,100,'Sheet title','{{board.name}}',11],[280,30,'Drawn by','{{project.drawnBy}}',0],[310,35,'Date of issue','{{sheet.issued}}',0],[345,45,'Sheet number','{{sheet.number}}',22]].forEach(function(c){
      if(c[0])D.line(c[0],0,0,18);D.cell(c[0],0,c[1],18,c[2],c[3],c[4]);});
    return {nm:'Bottom band',w:390,h:18,at:'b',objs:bimTbObjs(D.L)};
  }
  if(k==='small'){
    D.box(100,22);D.cell(0,0,72,11,'Project','{{project.name}}',9);D.line(0,11,72,0);D.cell(0,11,72,11,'Sheet title','{{board.name}}',9);D.line(72,0,0,22);
    D.cell(72,0,28,14,'Sheet','{{sheet.number}}',20);D.line(72,14,28,0);D.words(73.1,16.4,26,4,'{{sheet.issued}}');
    return {nm:'Small corner',w:100,h:22,at:'br',objs:bimTbObjs(D.L)};
  }
  return null;
}
/* a design from the library in this project: its fields are this project's by name, or new ones. {objs, add: the fields to add} */
function bimTbBring(d,from,own){
  var add=[],map={},all=own.slice();
  (from||[]).forEach(function(f){
    var nm=bimTbName(f.nm),q=all.filter(function(o){return o.nm.toLowerCase()===nm.toLowerCase()&&o.sc===f.sc;})[0];
    if(!nm)return;
    if(!q){q={k:bimTbNewId(all,'x','k'),nm:nm,sc:f.sc==='p'?'p':'s'};all.push(q);add.push(q);}
    map['tb.'+f.k]='tb.'+q.k;
  });
  return {add:add,objs:d.objs.map(function(n){var c=JSON.parse(JSON.stringify(n));if(n.t==='text')c.s=bimTbSwap(n.s,function(key){return map[key]||key;});return c;})};
}
/* a text's fields renamed; fn(key) null takes the field out */
function bimTbSwap(s,fn){
  var out='',at=0;
  bimLvTokens(s).forEach(function(t){var k=fn(t.key);out+=s.slice(at,t.i)+(k===null?'':'{{'+k+(t.dp===null?'':'|'+t.dp)+'}}');at=t.i+t.n;});
  return out+s.slice(at);
}
export {
  bimTbBack, bimTbBring, bimTbByName, bimTbClear, bimTbDesignValid, bimTbDraw, bimTbField, bimTbFields,
  bimTbFit, bimTbFree, bimTbHit, bimTbKeepAll, bimTbKeepOn, bimTbName, bimTbNewId, bimTbOld, bimTbPlace,
  bimTbR, bimTbSpots, bimTbStart, bimTbStarts, bimTbSwap, bimTbTaken, bimTbText, bimTbTokens, bimTbWords
};
