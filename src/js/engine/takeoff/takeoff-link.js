/* takeoff-link.js -- V351: Takeoff follows the model, as a schedule does (docs/research/research-model-sync.md; the owner,
   2026-12-09: all as recommended, "Oh, just do it"). The link's pure part, nothing here touches another file's state
   (tests/unit/takeoff-link.test.mjs):
   - which of TakeoffCraft's rows our app made for this project (its own rule, fixedqty.js findImported);
   - a 0 for each of them the model no longer gives: TakeoffCraft's import adds and updates but never removes, and a 0
     updates the row in place, the estimator's rates kept (D2);
   - one quantities file of at most 500 items (TakeoffCraft keeps the first 500), the zeros first;
   - what a sending changed, and the status line that says so;
   - the project's name, pinned at the first send (D6), cleaned as TakeoffCraft keeps it;
   - the folder of TakeoffCraft's own scripts, from its page's script address (its model-takeoff library, takeoff-model.js);
   - which events on the bus mean the model may have changed (hub/hub-live.js). */

/* WO-01: the rows TakeoffCraft holds that our app made for this project, each {key, name, unit, qty, count}; a count row
   keeps its number in given, the others in qty (fixedqty.js:81-101) */
function bimTakeoffHeld(items,app,project){
  var out=[],i,it,o,n,cnt;
  if(!Array.isArray(items))return out;
  for(i=0;i<items.length;i++){
    it=items[i];
    if(it===null||typeof it!=='object')continue;
    o=it.origin;
    if(o===null||typeof o!=='object'||o.app!==app||o.project!==project)continue;
    if(typeof o.key!=='string'||o.key==='')continue;
    cnt=it.type==='count';
    if(!(it.type==='fixed'||(cnt&&it.given!==undefined)))continue;
    n=cnt?it.given:it.qty;
    if(typeof n!=='number'||!isFinite(n))n=0;
    out.push({key:o.key,name:(typeof it.name==='string'&&it.name!=='')?it.name:o.key,unit:typeof it.unit==='string'?it.unit:'',qty:n,count:cnt});
  }
  return out;
}
/* WO-02: a 0 for each held row above 0 whose key (case ignored, as TakeoffCraft matches) the model no longer gives. keep:
   a key prefix whose rows stay as they are (the building could not be read: 'mt:') */
function bimTakeoffGone(held,items,keep){
  var now={},done={},out=[],i,h,k,lk;
  if(!Array.isArray(held))held=[];
  if(!Array.isArray(items))items=[];
  for(i=0;i<items.length;i++)if(items[i]!==null&&typeof items[i]==='object'&&typeof items[i].key==='string')now['#'+items[i].key.toLowerCase()]=true;
  k=(typeof keep==='string'&&keep!=='')?keep.toLowerCase():'';
  for(i=0;i<held.length;i++){
    h=held[i];
    if(h===null||typeof h!=='object'||typeof h.key!=='string'||h.key==='')continue;
    if(typeof h.qty!=='number'||!isFinite(h.qty)||!(h.qty>0))continue;
    lk=h.key.toLowerCase();
    if(now['#'+lk]||(k&&lk.indexOf(k)===0)||done['#'+lk])continue;
    done['#'+lk]=true;
    out.push(h.count?{key:h.key,name:h.name,unit:'EA',qty:0,as:'count'}:{key:h.key,name:h.name,unit:h.unit,qty:0});
  }
  return out;
}
/* WO-03: one file's items, at most max (500 when not a number of 1 or more): the real items of each list in order, each
   key once (the first wins), then the zeros; the zeros are kept first, as they correct totals. → {items, cut} */
function bimTakeoffMerge(lists,zeros,max){
  var m=(typeof max==='number'&&isFinite(max)&&max>=1)?Math.floor(max):500,real=[],z=[],seen={},i,j,l,it,lk,kz,room;
  var ok=function(x){return x!==null&&typeof x==='object'&&typeof x.key==='string';};
  if(Array.isArray(lists))for(i=0;i<lists.length;i++){
    l=lists[i];
    if(!Array.isArray(l))continue;
    for(j=0;j<l.length;j++){it=l[j];if(!ok(it))continue;lk='#'+it.key.toLowerCase();if(seen[lk])continue;seen[lk]=true;real.push(it);}
  }
  if(Array.isArray(zeros))for(i=0;i<zeros.length;i++){it=zeros[i];if(!ok(it))continue;lk='#'+it.key.toLowerCase();if(seen[lk])continue;seen[lk]=true;z.push(it);}
  kz=z.slice(0,m);room=m-kz.length;
  return {items:real.slice(0,room).concat(kz),cut:Math.max(0,real.length-room)+(z.length-kz.length)};
}
/* WO-04: what sending items does to the held rows → {added, updated, same, gone, changes:[{name, from, to, unit}]} */
function bimTakeoffChanges(held,items){
  var by={},out={added:0,updated:0,same:0,gone:0,changes:[]},i,h,q,lk;
  if(Array.isArray(held))for(i=0;i<held.length;i++){
    h=held[i];
    if(h===null||typeof h!=='object'||typeof h.key!=='string')continue;
    lk='#'+h.key.toLowerCase();
    if(!by[lk])by[lk]=h;
  }
  if(!Array.isArray(items))return out;
  for(i=0;i<items.length;i++){
    q=items[i];
    if(q===null||typeof q!=='object'||typeof q.key!=='string'||typeof q.qty!=='number'||!isFinite(q.qty))continue;
    h=by['#'+q.key.toLowerCase()]||null;
    if(!h){if(q.qty>0)out.added++;continue;}
    if(h.qty===q.qty&&h.unit===q.unit){out.same++;continue;}
    if(q.qty===0&&h.qty>0){out.gone++;out.changes.push({name:h.name,from:h.qty,to:0,unit:q.unit});continue;}
    out.updated++;out.changes.push({name:h.name,from:h.qty,to:q.qty,unit:q.unit});
  }
  return out;
}
/* WO-05: Takeoff's status line after a sending; cut: the quantities that did not fit in the file */
function bimTakeoffStatus(ch,cut){
  var num=function(v){return typeof v==='number'&&isFinite(v)?v:0;};
  var o=ch!==null&&typeof ch==='object',a=o?num(ch.added):0,u=o?num(ch.updated):0,g=o?num(ch.gone):0,parts=[],t,n;
  if(a>0)parts.push(a+' new');
  if(u>0)parts.push(u+' changed');
  if(g>0)parts.push(g+' gone (set to 0)');
  t=parts.length?'Takeoff updated from the model: '+parts.join(', '):'Takeoff is up to date with the model';
  n=num(cut);
  if(n>0)t+='. '+n+(n===1?' quantity':' quantities')+' did not fit (Takeoff takes 500 at a time)';
  return t;
}
/* WO-06: the project's name to send: the pinned one, else the file's, else 'Project'; cleaned as TakeoffCraft keeps a
   project's name (fixedqty.js:28, :42: control characters to spaces, trimmed, 200 characters), trimmed again after the
   cut, so the name sent is the name it keeps */
function bimTakeoffProject(pinned,stem){
  var clean=function(v){
    if(typeof v!=='string')return '';
    return v.replace(/[\u0000-\u001f\u007f]/g,' ').replace(/^\s+|\s+$/g,'').slice(0,200).replace(/^\s+|\s+$/g,'');
  };
  var p=clean(pinned);
  if(p!=='')return p;
  p=clean(stem);
  return p!==''?p:'Project';
}
/* WO-07: the folder of a script, from its address: up to its first ? or #, then up to and including its last / */
function bimTakeoffCore(src){
  var q,h,i,u;
  if(typeof src!=='string')return '';
  q=src.indexOf('?');h=src.indexOf('#');
  i=q<0?h:(h<0?q:Math.min(q,h));
  u=i<0?src:src.slice(0,i);
  if(u.slice(-3)!=='.js')return '';
  i=u.lastIndexOf('/');
  return i<0?'':u.slice(0,i+1);
}
/* WO-08: whether a bus event's data means the model may have changed, for the listener self: not its own send, and not
   our model sent to another app ('... sent'); a bring from another app ('... brought') changes ours */
function bimLinkDue(ev,self){
  if(ev===null||typeof ev!=='object')return true;
  if(typeof self==='string'&&self!==''&&ev.block===self)return false;
  if(typeof ev.what==='string'&&ev.what.slice(-5)===' sent')return false;
  return true;
}
export {
  bimLinkDue, bimTakeoffChanges, bimTakeoffCore, bimTakeoffGone, bimTakeoffHeld, bimTakeoffMerge,
  bimTakeoffProject, bimTakeoffStatus
};
