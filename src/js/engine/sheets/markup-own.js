import { A3D } from '../core/state.js';

/* markup-own.js -- __acad3dV429 (docs/work-orders/v429/SPEC.md): what a project adds to its markups: columns and statuses of its own, in pres.ml:
   {c: [{id:'c1', nm, t:'text'|'num'|'pick'|'tick', o: [what may be picked]}], s: [{id:'s1', nm, as:'open'|'acc'|'rej'|'done'}]}.
   A status of one's own counts as one of the four, for what is still to do, its colour, and a PDF, which knows no others.
   A markup keeps what stands in the columns in cv, {c1: words}. */
function bimMoLine(v,most){return typeof v==='string'?v.replace(/\s+/g,' ').trim().slice(0,most):'';}
function bimMoId(v,k){return typeof v==='string'&&new RegExp('^'+k+'[1-9]\\d{0,3}$').test(v);}
/* as a file has it -> good, or null */
function bimMoKeep(p){
  var out={},seen={};
  function list(L,k,most,f){
    return (Array.isArray(L)?L:[]).map(function(q){
      var r,nm=q&&typeof q==='object'?bimMoLine(q.nm,40):'';
      if(!nm||!bimMoId(q.id,k)||seen[q.id])return null;
      seen[q.id]=1;r={id:q.id,nm:nm};f(q,r);return r;
    }).filter(Boolean).slice(0,most);
  }
  if(!p||typeof p!=='object')return null;
  out.c=list(p.c,'c',20,function(q,r){
    var S={};
    r.t=/^(num|pick|tick)$/.test(q.t)?q.t:'text';
    if(r.t==='pick')r.o=(Array.isArray(q.o)?q.o:[]).map(function(s){return bimMoLine(s,60);}).filter(function(s){if(!s||S['k'+s])return false;S['k'+s]=1;return true;}).slice(0,40);
  });
  out.s=list(p.s,'s',20,function(q,r){r.as=/^(acc|rej|done)$/.test(q.as)?q.as:'open';});
  if(!out.c.length)delete out.c;
  if(!out.s.length)delete out.s;
  return out.c||out.s?out:null;
}
function bimMoCols(){return (A3D.pres&&A3D.pres.ml&&A3D.pres.ml.c)||[];}
function bimMoStats(){return (A3D.pres&&A3D.pres.ml&&A3D.pres.ml.s)||[];}
function bimMoStat(k){return bimMoStats().filter(function(q){return q.id===k;})[0]||null;}
function bimMoIs(k){return bimMoId(k,'s');}
/* which of the four it counts as; '' is Open, as a markup without one */
function bimMoAs(k){var q;if(!bimMoIs(k))return k==='open'||!k?'':k;q=bimMoStat(k);return q&&q.as!=='open'?q.as:'';}
/* the next free name of a column or a status */
function bimMoNext(L,k){return k+(L.reduce(function(m,q){return Math.max(m,+q.id.slice(1)||0);},0)+1);}
/* a number as a person types it, 1,200.50 or 1 200; null: it is not one */
function bimMoNum(s){var t=String(s===undefined||s===null?'':s).replace(/[,\s]/g,'').replace(/^[$\u20ac\u00a3]/,'');return /^-?(\d+\.?\d*|\.\d+)$/.test(t)?+t:null;}
/* what may stand in a column: {v} ('' empties it), or {bad: why not} */
function bimMoTake(c,v){
  var n;
  v=bimMoLine(typeof v==='string'?v:'',200);
  if(!v)return {v:''};
  if(c.t==='num'){n=bimMoNum(v);return n===null?{bad:c.nm+' takes a number'}:{v:String(n)};}
  if(c.t==='tick')return {v:v==='1'?'1':''};
  if(c.t==='pick'&&(c.o||[]).indexOf(v)<0)return {bad:'That is not one of the choices of '+c.nm};
  return {v:v};
}
/* a markup's own, as a file has them */
function bimMoVals(o){
  var r={},n=0,k,v;
  if(!o||typeof o!=='object')return null;
  for(k in o)if(Object.prototype.hasOwnProperty.call(o,k)&&bimMoId(k,'c')&&n<20&&(v=bimMoLine(o[k],200))){r[k]=v;n++;}
  return n?r:null;
}
/* in words, for a PDF, a summary, an issue: Cost 1200, Trade Plumbing */
function bimMoSays(n){return n.cv?bimMoCols().filter(function(c){return n.cv[c.id];}).map(function(c){return c.t==='tick'?c.nm:c.nm+' '+n.cv[c.id];}).join(', '):'';}
export {
  bimMoAs, bimMoCols, bimMoIs, bimMoKeep, bimMoLine, bimMoNext, bimMoNum, bimMoSays, bimMoStats, bimMoTake,
  bimMoVals
};
