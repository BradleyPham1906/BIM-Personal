import { bimMoNum } from './markup-own.js';

/* markup-table.js -- __acad3dV429 (docs/work-orders/v429/SPEC.md): the list of markups as a table, the part that needs no page: its columns, how one
   person has them set out, and which rows it shows, in what order, in which groups, with what totals.
   A row is {key, q: {B, n}, c: {column: its words}, v: {column: what it is sorted by, when not its words}, m: {cnt, len, area}}. */
/* [key, name, width px, shown at first, changed in place] */
function bimMlBase(){
  return [['sheet','Sheet',140,1],['kind','Markup',120,1],['s','Comment',240,1,1],['st','Status',110,1,1],['to','For',110,1,1],['due','Due',100,1,1],['sj','Subject',120,1,1],['val','Value',100,1],['room','Room',130,1],['by','By',110,1],['at','Date',100,1],
    ['no','Punch item',80,0],['rp','Answers',200,0],['lay','Layer',110,0]];
}
/* with the project's own after them: [{id, nm, w, on, ed, t, o}] */
function bimMlCols(own){
  return bimMlBase().map(function(q){return {id:q[0],nm:q[1],w:q[2],on:!!q[3],ed:!!q[4],t:''};}).concat((own||[]).map(function(c){return {id:c.id,nm:c.nm,w:c.t==='tick'?80:120,on:true,ed:true,t:c.t,o:c.o||[],own:true};}));
}
/* how this browser has it set out: {o: the order, h: hidden, n: shown though not at first, w: widths, by: grouped by, ht: its height, on: open} */
function bimMlLook(p){
  var out={o:[],h:{},n:{},w:{},by:'',ht:0,on:false},k;
  function id(v){return typeof v==='string'&&/^[a-z]{1,5}\d{0,4}$/.test(v);}
  if(!p||typeof p!=='object')return out;
  if(Array.isArray(p.o))p.o.forEach(function(v){if(id(v)&&out.o.indexOf(v)<0&&out.o.length<60)out.o.push(v);});
  ['h','n'].forEach(function(f){var q=p[f];if(q&&typeof q==='object')for(k in q)if(id(k)&&q[k])out[f][k]=1;});
  if(p.w&&typeof p.w==='object')for(k in p.w)if(id(k)&&isFinite(p.w[k])&&p.w[k]>0)out.w[k]=Math.max(50,Math.min(900,Math.round(p.w[k])));
  if(id(p.by))out.by=p.by;
  if(isFinite(p.ht)&&p.ht>0)out.ht=Math.max(120,Math.min(2000,Math.round(p.ht)));
  out.on=p.on===true;
  return out;
}
/* the columns in this browser's order; one it has never seen stands where it stands at first */
function bimMlOrder(C,K){
  var out=[];
  K.o.forEach(function(k){C.forEach(function(c){if(c.id===k)out.push(c);});});
  C.forEach(function(c,i){var j,at;if(out.indexOf(c)>=0)return;for(j=i-1;j>=0;j--){at=out.indexOf(C[j]);if(at>=0)break;}out.splice(j<0?0:at+1,0,c);});
  return out;
}
function bimMlShown(C,K){return bimMlOrder(C,K).filter(function(c){return c.on?!K.h[c.id]:!!K.n[c.id];});}
/* a column one place on among those shown, or to where another stands */
function bimMlMove(C,K,id,to){
  var O=bimMlOrder(C,K).map(function(c){return c.id;}),S=bimMlShown(C,K).map(function(c){return c.id;}),i=S.indexOf(id),t;
  if(i<0)return false;
  t=typeof to==='number'?S[i+to]:to;
  if(!t||t===id||O.indexOf(t)<0)return false;
  to=S.indexOf(t)>i?1:0;
  O.splice(O.indexOf(id),1);O.splice(O.indexOf(t)+to,0,id);K.o=O;
  return true;
}
function bimMlText(r,id){return r.c[id]===undefined||r.c[id]===null?'':String(r.c[id]);}
/* a before b: numbers as numbers, words whatever their capitals, 2 before 10, and what is empty last, either way round */
function bimMlCmp(a,b,id,down){
  var x=a.v[id],y=b.v[id],p,q,i,d;
  if(x===undefined)x=bimMlText(a,id).toLowerCase();
  if(y===undefined)y=bimMlText(b,id).toLowerCase();
  if(x===''||x===null)return y===''||y===null?0:1;
  if(y===''||y===null)return -1;
  if(typeof x==='number'&&typeof y==='number')d=x-y;
  else{
    p=String(x).match(/\d+|\D+/g)||[];q=String(y).match(/\d+|\D+/g)||[];d=0;
    for(i=0;i<Math.max(p.length,q.length)&&!d;i++){
      if(p[i]===undefined)d=-1;else if(q[i]===undefined)d=1;
      else if(/^\d/.test(p[i])&&/^\d/.test(q[i]))d=+p[i]-+q[i];
      else d=p[i]<q[i]?-1:p[i]>q[i]?1:0;
    }
  }
  return down?-d:d;
}
/* F: {find: words in any column shown, c: {column: [the words let through]}}; but: a column left out, for that column's own choices */
function bimMlPass(r,F,cols,but){
  var k,w=String(F.find||'').toLowerCase().split(/\s+/).filter(Boolean),all;
  for(k in F.c||{})if(k!==but&&F.c[k].indexOf(bimMlText(r,k))<0)return false;
  if(!w.length)return true;
  all=cols.map(function(c){return bimMlText(r,c.id);}).join('\n').toLowerCase();
  return w.every(function(q){return all.indexOf(q)>=0;});
}
/* what may be ticked for a column: [words, how many], in the order the column sorts */
function bimMlChoices(R,F,cols,id){
  var S={},out=[];
  R.forEach(function(r){var s=bimMlText(r,id);if(!bimMlPass(r,F,cols,id))return;if(!S['k'+s]){S['k'+s]=[s,0,r];out.push(S['k'+s]);}S['k'+s][1]++;});
  ((F.c||{})[id]||[]).forEach(function(s){if(!S['k'+s])out.push([s,0,{c:{},v:{}}]);});   /* ticked, though nothing has it now */
  out.sort(function(a,b){return bimMlCmp(a[2],b[2],id,false);});
  return out.map(function(q){return [q[0],q[1]];});
}
/* what rows come to: how many, lengths and areas at a scale, things counted, and every column of numbers */
function bimMlSum(R,cols){
  var T={n:R.length,cnt:0,len:0,area:0,vol:0,c:{}};
  R.forEach(function(r){
    ['cnt','len','area','vol'].forEach(function(k){T[k]+=r.m[k]||0;});
    cols.forEach(function(c){var v;if(c.t!=='num')return;v=bimMoNum(bimMlText(r,c.id));if(v!==null)T.c[c.id]=(T.c[c.id]||0)+v;});
  });
  return T;
}
/* -> {R: the rows shown, G: [{hd, R, T}], T: what all of it comes to}. o: {F, sort, down, by} */
function bimMlView(rows,cols,o){
  var R=rows.filter(function(r){return bimMlPass(r,o.F,cols);}).map(function(r,i){return {r:r,i:i};}),G=[],S={};
  function put(id,down){R.sort(function(a,b){return bimMlCmp(a.r,b.r,id,down)||a.i-b.i;});R.forEach(function(q,i){q.i=i;});}
  if(o.sort)put(o.sort,o.down);
  if(o.by)put(o.by,o.sort===o.by&&o.down);
  R=R.map(function(q){return q.r;});
  if(o.by)R.forEach(function(r){var s=bimMlText(r,o.by),g=S['k'+s];if(!g){g=S['k'+s]={hd:s,R:[]};G.push(g);}g.R.push(r);});
  else G=[{hd:null,R:R}];
  G.forEach(function(g){g.T=bimMlSum(g.R,cols);});
  return {R:R,G:G,T:bimMlSum(R,cols)};
}
export { bimMlChoices, bimMlCols, bimMlLook, bimMlMove, bimMlOrder, bimMlShown, bimMlText, bimMlView };
