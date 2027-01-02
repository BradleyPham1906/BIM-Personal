import { bimBimgHash } from './board-images.js';

/* markup-lost.js -- __acad3dV426 (docs/work-orders/v426/SPEC.md): markup made in the Markup tab that never reached a project, because the browser
   closed while it was open. MarkupCraft kept a copy of it in a database of its own in this browser, 'cadcraft-autosave', which the other apps use
   too: it is only read here, never written. A copy is a table of pieces and the changes to it since ({kind:'chunks', chunks:[[key, JSON]]}, then
   {kind:'chunks-delta', set, del}), its PDF under 'x:pdf' as it was opened; or, from older versions, {pdf, state} whole. */
var BIM_ML_KEY='a3d-markup-lost-v1';
/* ---- pure (tests/unit/markup-read.test.mjs) ---- */
/* a copy and its changes, oldest first -> {pdf, state}; null: not one we can read */
function bimMlJoin(base,segs){
  var C={},S={},keys;
  if(base&&base.state&&base.pdf)return base.state.v===1?{pdf:base.pdf,state:base.state}:null;
  if(!base||base.kind!=='chunks'||!Array.isArray(base.chunks))return null;
  function has(k){return Object.prototype.hasOwnProperty.call(C,k)&&C[k]!=null;}
  base.chunks.forEach(function(q){C[q[0]]=q[1];});
  (segs||[]).forEach(function(d){
    if(!d||d.kind!=='chunks-delta')return;
    (d.set||[]).forEach(function(q){C[q[0]]=q[1];});(d.del||[]).forEach(function(k){delete C[k];});
  });
  try{
    keys=JSON.parse(has('#keys')?C['#keys']:'[]');
    keys.forEach(function(n){
      if(has('k:'+n))S[n]=JSON.parse(C['k:'+n]);
      else if(has('o:'+n))S[n]=JSON.parse(C['o:'+n]).filter(function(id){return has('e:'+n+':'+id);}).map(function(id){return JSON.parse(C['e:'+n+':'+id]);});
    });
  }catch(e){return null;}
  return S.v===1&&has('x:pdf')?{pdf:C['x:pdf'],state:S}:null;
}
/* the state as markup-across.js takes it: {marks: {page: [record]}, rp: answers beside each, cal: {page: mm in life for a point}, refs: the marks of the file it took over} */
function bimMlOwn(S){
  var out={marks:{},cal:{},refs:{}},hid={};
  (S.layers||[]).forEach(function(q){if(q&&q.hidden===true)hid[String(q.name).toLowerCase()]=1;});
  (S.markups||[]).concat(S.boardNotes||[]).forEach(function(m){
    var r,i=m&&m.sheet;
    if(!m||typeof i!=='number'||m.type==='foreign')return;
    if(m.src&&m.src.ref)out.refs[i+'|'+bimMlRef(m.src.ref)]=1;
    r=JSON.parse(JSON.stringify(m));r.v=1;delete r.ar;
    (out.marks[i]=out.marks[i]||[]).push({json:JSON.stringify(r),off:!!(m.layer&&hid[String(m.layer).toLowerCase()]),
      rp:(Array.isArray(m.replies)?m.replies:[]).map(function(q){return {by:q&&q.author,at:q&&q.date,s:q&&q.text,st:q&&q.status};})});
  });
  Object.keys(S.calibrations||{}).forEach(function(i){var c=S.calibrations[i];if(c&&c.mmPerPt>0&&c.mmPerPt<1e7)out.cal[i]=c.mmPerPt;});
  return out;
}
/* "12R", "12R1" and "12 0 R" name the same thing in a file */
function bimMlRef(s){var m=/^(\d+)\s*(?:(\d+)\s+)?R(\d+)?$/.exec(String(s||''));return m?m[1]+' '+(m[2]||m[3]||0):'';}
/* ---- live ---- */
function bimMlAnswers(){try{return JSON.parse(localStorage.getItem(BIM_ML_KEY)||'{}')||{};}catch(e){return {};}}
function bimMlAnswer(k,v){
  var A=bimMlAnswers();A[k]=v;
  try{localStorage.setItem(BIM_ML_KEY,JSON.stringify(A));}catch(e){console.warn('[BIM] That this markup was answered for could not be kept: it will be asked again',e);}
}
function bimMlGet(db,st,k){return new Promise(function(res,rej){var q=db.transaction(st).objectStore(st),r=k===undefined?q.getAll():q.get(k);r.onsuccess=function(){res(r.result);};r.onerror=function(){rej(r.error);};});}
/* a big copy is in parts: the marker says how many, and which list they are of */
function bimMlBig(db,k){
  return bimMlGet(db,'data',k).then(function(d){
    var L=[],i,o,x;
    if(!d||!d.__parts)return d;
    for(i=0;i<d.__parts;i++)L.push(bimMlGet(db,'data',k+'~p'+i));
    return Promise.all(L).then(function(P){
      if(P.some(function(q){return !q;}))return undefined;
      o={};for(x in d)if(x.indexOf('__')!==0)o[x]=d[x];
      o[d.__field]=[].concat.apply([],P);
      return o;
    });
  });
}
function bimMlOpen(){
  return new Promise(function(res){
    var q,made=false;
    try{q=window.indexedDB.open('cadcraft-autosave');}catch(e){res(null);return;}
    q.onupgradeneeded=function(){made=true;q.transaction.abort();};   /* there was none: leave none behind */
    q.onsuccess=function(){res(q.result);};
    q.onerror=function(ev){if(ev&&ev.preventDefault)ev.preventDefault();if(!made)console.warn('[BIM] Unsaved markup could not be looked for',q.error);res(null);};
  });
}
/* -> a promise of [{h, name, at, get: -> a promise of {u: the PDF, own}}], newest first */
function bimMlFind(){
  return bimMlOpen().then(function(db){
    if(!db)return [];
    if(!db.objectStoreNames.contains('index')||!db.objectStoreNames.contains('data')){db.close();return [];}
    return bimMlGet(db,'index').then(function(L){
      db.close();
      return (L||[]).filter(function(r){return r&&/^markupcraft(~j)?$/.test(r.app)&&typeof r.key==='string';}).sort(function(a,b){return b.savedAt-a.savedAt;}).map(function(r){
        return {h:bimBimgHash(r.key),lost:true,name:String(r.meta&&r.meta.name||r.name||'plans.pdf'),at:r.savedAt,get:function(){return bimMlRead(r);}};
      });
    });
  })['catch'](function(e){console.warn('[BIM] Unsaved markup could not be looked for',e);return [];});
}
function bimMlRead(r){
  return bimMlOpen().then(function(db){
    var k=r.journal?r.key+'@'+r.gen:r.key,L=[],i;
    if(!db)throw new Error('it is not in this browser any more');
    for(i=0;i<(r.journal?r.segs||0:0);i++)L.push(bimMlBig(db,k+'#'+i));
    return Promise.all([bimMlBig(db,k)].concat(L)).then(function(D){
      var n=D.indexOf(undefined,1),J;
      db.close();
      J=bimMlJoin(D[0],D.slice(1,n<0?D.length:n));   /* a change that is missing ends it at the last whole state */
      if(!J)throw new Error('the copy the browser kept is not whole');
      return new Response(J.pdf).arrayBuffer().then(function(b){return {u:new Uint8Array(b),own:bimMlOwn(J.state)};});
    });
  });
}
export { bimMlAnswer, bimMlAnswers, bimMlFind, bimMlRef };
