
/* view-layers.js -- __acad3dV420: which layers one view on a sheet shows (docs/work-orders/v420/SPEC.md). The layers are the project's own, shared
   with the model; a view keeps only the ids it hides (vh), or the id of a named set of them (vs), as Revit's view template does.
   What an id names: a layer, a data layer, a result layer, or the map under it all. */
function bimVlIds(L){
  var out=[],seen={};
  (Array.isArray(L)?L:[]).forEach(function(k){
    if(typeof k!=='string'||!/^[\w.:-]{1,100}$/.test(k)||seen['$'+k]||out.length>=500)return;
    seen['$'+k]=1;out.push(k);
  });
  return out;
}
/* what a view keeps */
function bimVlKeepOn(n,r){
  var L=bimVlIds(n.vh);
  if(L.length)r.vh=L;
  if(typeof n.vs==='string'&&/^ls\d{1,5}$/.test(n.vs))r.vs=n.vs;
  return r;
}
function bimVlName(v){return String(v==null?'':v).replace(/\s+/g,' ').trim().slice(0,60);}
/* the named sets, as saved */
function bimVlSetsValid(L){
  var out=[],seen={};
  (Array.isArray(L)?L:[]).forEach(function(s){
    var nm=s&&typeof s==='object'?bimVlName(s.nm):'';
    if(!nm||!/^ls\d{1,5}$/.test(s.id)||seen[s.id]||out.length>=100)return;
    seen[s.id]=1;out.push({id:s.id,nm:nm,hide:bimVlIds(s.hide)});
  });
  return out.length?out:null;
}
function bimVlFind(S,id){var i;for(i=0;i<S.length;i++)if(S[i].id===id)return S[i];return null;}
function bimVlByName(S,nm){var i;nm=bimVlName(nm).toLowerCase();for(i=0;i<S.length;i++)if(S[i].nm.toLowerCase()===nm)return S[i];return null;}
function bimVlNewId(S){var m=0;S.forEach(function(s){m=Math.max(m,+s.id.slice(2));});return 'ls'+(m+1);}
/* what a view hides: its set's, or its own; a set that is gone leaves its own */
function bimVlHides(n,S){var s=n&&n.vs?bimVlFind(S,n.vs):null;return s?s.hide:((n&&n.vh)||[]);}
/* the list with one more, or one less */
function bimVlFlip(L,id){return L.indexOf(id)>=0?L.filter(function(x){return x!==id;}):L.concat([id]);}
/* a view given what it hides: a set by its id, or a list of its own */
function bimVlGive(n,set,L){
  delete n.vs;delete n.vh;
  if(set)n.vs=set;else if(L&&L.length)n.vh=L.slice();
  return n;
}
export {
  bimVlByName, bimVlFind, bimVlFlip, bimVlGive, bimVlHides, bimVlKeepOn, bimVlName, bimVlNewId, bimVlSetsValid
};
