import { bimBobBox, bimBobNewId, bimBobOne, bimBobShift, bimBobUnion } from './board-objects.js';
import { bimMkLine, bimMkName } from './page-markup.js';
import { bimMsAll } from './mark-symbols.js';

/* markup-tools.js -- __acad3dV428 (docs/work-orders/v428/SPEC.md): markup tools kept ready, the part that needs no page. A tool is {id, nm, m: 'look' (drawn
   anew, looking the same) or 'copy' (the very thing again), o: what it was kept from, its corner at 0, 0}. Nothing of who, when, which view or which layer
   is kept in one. Functions only: a project is read before this file has run. */
/* the kinds a copy can hold, and a tool: nothing that is bound to this project */
function bimMtPlain(n){return /^(rect|ellipse|line|poly|star|pline)$/.test(n.t)||(n.t==='text'&&!n.bind&&!n.nx)||n.t==='mk';}
function bimMtCan(n){return bimMtPlain(n)&&!(n.t==='mk'&&n.k==='stamp'&&!n.s);}
/* drawn anew: a markup whose shape is the next one's own */
function bimMtLooks(t){return t.o.length===1&&t.o[0].t==='mk'&&!/^(stamp|sym)$/.test(t.o[0].k);}
/* as it is, a length or an area would say what another place measures */
function bimMtCopies(t){return !t.o.some(function(n){return n.t==='mk'&&/^(len|area|rad)$/.test(n.k);});}
/* without what belongs to where it was; keep: the links within a view stay */
function bimMtBare(n,keep){
  var c=JSON.parse(JSON.stringify(n));
  ['by','at','st','rp','to','due','fx','cv','po','pm','bind','ov','ovAt'].concat(keep?[]:['rv','layer','fr','fv','fs','m','pp','lw','lh','la','mask']).forEach(function(k){
    if((k==='bind'||k==='ov'||k==='ovAt')&&keep)return;
    delete c[k];
  });
  if(c.t==='mk'&&c.k!=='punch')delete c.no;
  return c;
}
function bimMtBounds(L){var b=null;L.forEach(function(n){var q=bimBobBox(n,null);if(q)b=b?bimBobUnion(b,q):q;});return b||{x:0,y:0,w:1,h:1};}
/* a tool of the objects L, good, or null */
function bimMtOf(L,m,nm,id){
  var O=[],t,b;
  (Array.isArray(L)?L:[]).slice(0,40).forEach(function(n,i){
    var c=n&&typeof n==='object'?bimMtBare(n):null;
    if(!c)return;
    c.id='e'+(i+1);c=bimBobOne(c,{});
    if(c&&bimMtCan(c)){delete c.layer;O.push(c);}
  });
  if(!O.length)return null;
  b=bimMtBounds(O);O.forEach(function(n){bimBobShift(n,-b.x,-b.y,null);});
  t={id:id||'t1',nm:bimMkLine(nm,60),m:m==='copy'?'copy':'look',o:O};
  if(!bimMtLooks(t))t.m='copy';else if(!bimMtCopies(t))t.m='look';
  if(!t.nm)t.nm=O.length>1?O.length+' objects':O[0].t==='mk'?bimMkName(O[0]):O[0].t==='text'?bimMkLine(O[0].s,40)||'Text':'Shape';
  return t;
}
/* a set as a file or a project has it: the good ones, each with an id of its own */
function bimMtSet(L){
  var out=[];
  (Array.isArray(L)?L:[]).forEach(function(t){
    var g=t&&typeof t==='object'&&out.length<60?bimMtOf(t.o,t.m,t.nm,'t'+(out.length+1)):null;
    if(g)out.push(g);
  });
  return out;
}
/* the tool of the row that draws one like it */
function bimMtTool(n){
  return {cloud:n.pts?'mkring':'mkcloud',call:n.cw?'mkplus':'mkcall',hi:'mkhi',pen:'mkpen',note:'mknote',cnt:'mkcnt',len:n.cl?'mkper':'mklen',area:n.dp?'mkvol':'mkarea',ang:'mkang',rad:'mkrad',punch:'mkpunch',
    line:n.ar?'mkarrow':'mkline',arc:'mkarc',box:'mkbox',ell:'mkell',pgn:'mkpgn'}[n.k]||'';
}
function bimMtLook(n){var o={k:n.k,col:n.col,sw:n.sw,ts:n.ts};['ls','fi','sj','tr'].forEach(function(k){if(n[k])o[k]=n[k];});return o;}
/* two that draw the same */
function bimMtSame(a,b){return a.m===b.m&&JSON.stringify(a.m==='look'?bimMtLook(a.o[0]):a.o)===JSON.stringify(b.m==='look'?bimMtLook(b.o[0]):b.o)&&(a.m==='copy'||bimMtTool(a.o[0])===bimMtTool(b.o[0]));}
/* t first in the list of those used last */
function bimMtFirst(L,t,most){return [t].concat(L.filter(function(q){return !bimMtSame(q,t);})).slice(0,most).map(function(q,i){q=JSON.parse(JSON.stringify(q));q.id='t'+(i+1);return q;});}
/* the objects L as new ones for a list: dx, dy further, with new ids, and what they pointed at among themselves still pointed at. same: on the sheet they
   came from, where their views are. who: {by, at} signs the markups */
function bimMtFresh(L,objs,dx,dy,same,who){
  var M={},all=objs.slice(),out=[];
  L.forEach(function(n){
    var c=bimMtBare(n,true);
    c.id=bimBobNewId(all);M[n.id]=c.id;all.push(c);out.push(c);
  });
  out.forEach(function(c){
    bimBobShift(c,dx,dy,null);
    if(c.nx){if(M[c.nx])c.nx=M[c.nx];else delete c.nx;}
    if(c.fr){if(M[c.fr])c.fr=M[c.fr];else if(!same)delete c.fr;if(!c.fr||M[c.fr]){delete c.m;delete c.fs;delete c.fv;}}
    if(c.pp){if(M[c.pp])c.pp=M[c.pp];else if(!same)delete c.pp;}
    if(c.t==='mk'&&who){if(who.by)c.by=who.by;c.at=who.at;}
  });
  return out;
}
/* ---- the sets to start from: ours, in plain words; a colour for each question, a name for each trade ---- */
function bimMtStart(){
  function mk(k,nm,o){var n={id:'e1',t:'mk',k:k,x:0,y:0,w:30,h:14,sj:nm},q;if(k==='punch')n.w=n.h=7;if(k==='note'){n.w=7;n.h=6;}for(q in o||{})n[q]=o[q];return {nm:nm,m:'look',o:[n]};}
  var plus={tx:-24,ty:20,cw:26,ch:14,w:40,h:8};
  return [
    ['review','Review',[mk('call','Change this',Object.assign({col:'#d0021b'},plus)),mk('call','Question',Object.assign({col:'#1e48c8'},plus)),mk('call','Something is missing',Object.assign({col:'#c25e00'},plus)),
      mk('cloud','Coordinate',{col:'#7a35b8',ls:'dash'}),mk('box','Leave out',{col:'#d0021b',fi:'cross',sw:0.35}),mk('hi','Checked',{col:'#7ed36f'}),mk('hi','To look at',{col:'#f5e000'})]],
    ['punch','Punch list by trade',['Paint','Doors and hardware','Glass','Tiling','Flooring','Ceilings','Electrical','Plumbing','Heating and air','Cleaning'].map(function(s){return mk('punch',s);})],
    ['symbols','Symbols',bimMsAll().map(function(s){return {nm:s[1],m:'copy',o:[{id:'e1',t:'mk',k:'sym',sy:s[0],x:0,y:0,w:8,h:8,col:{tick:'#1e8c3a',cross:'#d0021b',warn:'#c25e00',hold:'#d0021b'}[s[0]]||'#1e48c8'}]};})]
  ].map(function(S){return {k:S[0],nm:S[1],L:bimMtSet(S[2])};});
}
/* ---- a set as a file ---- */
function bimMtFile(nm,L){return JSON.stringify({markupTools:1,name:nm,tools:L},null,1);}
function bimMtRead(text){
  var d;
  try{d=JSON.parse(text);}catch(e){return null;}
  return d&&d.markupTools===1&&Array.isArray(d.tools)?{nm:bimMkLine(d.name,60),L:bimMtSet(d.tools),of:d.tools.length}:null;
}
export {
  bimMtBare, bimMtBounds, bimMtCan, bimMtCopies, bimMtFile, bimMtFirst, bimMtFresh, bimMtLook, bimMtLooks,
  bimMtOf, bimMtPlain, bimMtRead, bimMtSame, bimMtSet, bimMtStart, bimMtTool
};
