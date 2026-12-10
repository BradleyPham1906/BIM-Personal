import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { meshOf } from '../core/mesh-primitives.js';
import { UNDO_STACK } from '../drawing/plan-mode-sketch.js';
import { bimMeshBox } from '../render/gpu-batches.js';
import { paint } from '../map/terrain-3d.js';
import { A3D_VIEW } from './saved-views.js';

/* ================= __acad3dV275: the Explode view, the pure part =================
     docs/research/research-xr-interaction.md (E1, E2) and docs/work-orders/v275/SPEC.md. Storeys pulled apart upward for
     viewing, by one amount from 0 to 1: the storeys ranked by elevation in each building, each element's storey, the gap,
     the offsets, the view state. Display only: nothing here changes an element. Each function is a work order, added
     below as it is built; none uses another file's names. */

function bimXvRanks(levels) {
  if (!levels || !levels.length) return {};
  for (var g={},i=0;i<levels.length;i++) {
    var l=levels[i],k=(l.buildingId||'');
    if (!g[k]) g[k]= [];
    g[k].push({id:l.id,e:l.elev,i:i});
  }
  var r={};
  Object.keys(g).forEach(function(k) {
    var a=g[k];
    a.sort(function(a,b){return a.e!=b.e?a.e-b.e:a.i-b.i});
    a.forEach(function(b,i){r[b.id]=i});
  });
  return r;
}

function bimXvLevelOf(item, levels) {
  if (!item||!levels||!levels.length) return null;
  if (item.levelId) {
    for (var i=0;i<levels.length;i++) if (levels[i].id===item.levelId) return levels[i].id;
  }
  if (item.storey&&item.storey!=='') {
    var n=item.storey+' (IFC)';
    for (var i=0;i<levels.length;i++) if (levels[i].name===n) return levels[i].id;
  }
  if (item.minY!==null&&item.minY!==undefined&&isFinite(item.minY)) {
    var b=null,be=-Infinity;
    for (var i=0;i<levels.length;i++) {
      if (levels[i].elev<=item.minY+0.05&&levels[i].elev>be) {be=levels[i].elev;b=levels[i].id}
    }
    if (b) return b;
    var me=Infinity,mi=null;
    for (var i=0;i<levels.length;i++) if (levels[i].elev<me) {me=levels[i].elev;mi=levels[i].id}
    return mi;
  }
  return null;
}

function bimXvGap(levels) {
  /* audit 2026-12-10: the largest height given, also under 3 m; 3 only when none is given */
  var m=0,i,h;
  for (i=0;levels&&i<levels.length;i++) {
    h=levels[i].height;
    if (typeof h==='number'&&isFinite(h)&&h>0&&h>m) m=h;
  }
  return m>0?m:3;
}

function bimXvOffset(rank,amount,gap) {
  if (rank===null||rank===undefined) return [0,0,0];
  var a=amount>1?1:amount>0?amount:0;
  return [0,rank*gap*a,0];
}

function bimXvOffsets(items,levels,amount) {
  /* audit 2026-12-10: each item's level by bimXvLevelOf's rules in order (a stale level id falls through to the next) */
  var r=bimXvRanks(levels),g=bimXvGap(levels),result={},i,lid,rank,o;
  if (!items||!(amount>0)) return result;
  for (i=0;i<items.length;i++) {
    lid=bimXvLevelOf(items[i],levels);
    if (lid===null) continue;
    rank=r[lid];
    if (rank===undefined) continue;
    o=bimXvOffset(rank,amount,g);
    if (o[1]!==0) result[items[i].id]=o;
  }
  return result;
}

function bimXvNext(state,action) {
  var s=state||{on:false,amount:0};
  action=action||{};
  if (action.type==='toggle') return s.on?{on:false,amount:s.amount}:{on:true,amount:s.amount>0?s.amount:0.5};
  if (action.type==='set') {
    var a=+action.amount;
    if (!isFinite(a)) return {on:s.on,amount:s.amount};   /* audit 2026-12-10: no number, no change */
    return a<0?{on:false,amount:0}:a>1?{on:true,amount:1}:{on:a>0,amount:a};
  }
  if (action.type==='collapse') return {on:false,amount:0};
  return {on:s.on,amount:s.amount};
}

  /* ===== __acad3dV275 WO-07 and WO-08: the offsets where the view draws and picks, and the state =====
     A3D.explode {on, amount} is the view's, kept by saved views and never by the project file. The offsets are worked
     out again only when the amount, the levels or the model change (the model's change is seen by the undo list's
     length and the count of objects), and read by every path that draws or picks an element by its position: the GPU
     rows and chunk boxes (render/gpu-batches.js: the rendered view and GPU picking read those), the WebGL fallback
     (map/terrain-3d.js, map/colour-lens.js), the painter and its picking (map/terrain-3d.js) and the marquee
     (editing/selection-tools.js). Plan objects drawn from their points (sketches, rooms, annotations) are not moved.
     Any change to the model collapses it first (pushUndo), with a toast. */
  var A3D_XV={key:'',off:{},hold:false};
  function bimXvState(){
    if(!A3D.explode||typeof A3D.explode!=='object')A3D.explode={on:false,amount:0};
    return A3D.explode;
  }
  function bimXvAmountNow(){var s=bimXvState();return s.on&&s.amount>0?Math.min(1,s.amount):0;}
  function bimXvItems(){
    var out=[],i,o,m,b;
    for(i=0;i<A3D.objs.length;i++){
      o=A3D.objs[i];m=meshOf(o);
      if(!m||!m.v||!m.v.length||!o.pos)continue;
      b=bimMeshBox(m);
      out.push({id:o.id,levelId:(o.bim&&o.bim.levelId)||o.levelId||null,storey:(o.bim&&o.bim.storey)||'',minY:(o.pos[1]||0)+b[1]});
    }
    return out;
  }
  function bimXvMap(){
    var a=bimXvAmountNow(),key;
    if(!a){A3D_XV.key='';A3D_XV.off={};return A3D_XV.off;}
    key=a+'|'+A3D.objs.length+'|'+UNDO_STACK.length+'|'+JSON.stringify(A3D.levels||[]);
    if(key!==A3D_XV.key){A3D_XV.off=bimXvOffsets(bimXvItems(),A3D.levels||[],a);A3D_XV.key=key;}
    return A3D_XV.off;
  }
  /* how far an element is lifted now, and its position as drawn */
  function bimXvDy(o){
    if(!A3D.explode||!A3D.explode.on||!o)return 0;
    var f=bimXvMap()[o.id];
    return f?f[1]:0;
  }
  function bimXvPos(o){
    var d=bimXvDy(o);
    return d?[o.pos[0],o.pos[1]+d,o.pos[2]]:o.pos;
  }
  function bimXvSet(action){
    var was=bimXvState(),now=bimXvNext(was,action);
    A3D.explode=now;A3D_XV.key='';
    bimXvUiSync();
    if(A3D.on)paint();
    return now;
  }
  function bimXvCommand(){
    var s=bimXvSet({type:'toggle'});
    a3dToast(s.on?'Explode view: storeys apart by '+Math.round(s.amount*100)+'%. EXPLODEVIEW again closes it':'Explode view closed');
    return s;
  }
  /* before any change to the model: closed, with a toast; held while a saved view is taken */
  function bimXvHold(on){A3D_XV.hold=!!on;}
  function bimXvBeforeEdit(){
    if(A3D_XV.hold||!bimXvAmountNow())return false;
    A3D.explode={on:false,amount:0};A3D_XV.key='';A3D_XV.off={};
    bimXvUiSync();
    a3dToast('Explode view closed for editing');
    return true;
  }
  /* ---- the button and slider over the view ---- */
  var A3D_XVUI={bar:null};
  var A3D_XVDRAG={last:0,timer:null,want:null};
  function bimXvDrag(a){
    var D=A3D_XVDRAG,now=Date.now();
    if(a===null){if(D.timer)clearTimeout(D.timer);D.timer=null;D.want=null;return;}
    D.want=a;
    if(now-D.last>=100&&!D.timer){D.last=now;D.want=null;bimXvSet({type:'set',amount:a});return;}
    if(!D.timer)D.timer=setTimeout(function(){D.timer=null;D.last=Date.now();if(D.want!==null){var w=D.want;D.want=null;bimXvSet({type:'set',amount:w});}},Math.max(0,100-(now-D.last)));
  }
  function bimXvUiSync(){
    var vp=typeof document!=='undefined'&&document.querySelector?document.querySelector('#acad3d .a3d-vp'):null,U=A3D_XVUI,s=bimXvState(),b,r;
    if(!vp)return false;
    if(!U.bar||!vp.contains(U.bar)){
      U.bar=document.createElement('div');U.bar.className='a3d-xvbar';
      U.bar.innerHTML='<button type="button" data-xv="toggle" title="Pull the storeys apart to see each floor (EXPLODEVIEW)">Explode</button>'+
        '<input type="range" min="0" max="100" step="1" data-xv="amount" aria-label="How far the storeys are pulled apart">';
      U.bar.addEventListener('click',function(ev){var t=ev.target&&ev.target.closest?ev.target.closest('[data-xv="toggle"]'):null;if(t)bimXvCommand();});
      /* the rendered view rebuilds its chunks on each amount (measured about 0.6 s a step with 240 walls, 2026-12-10):
         a drag updates at most every 100 ms, the last value always applied */
      U.bar.addEventListener('input',function(ev){var t=ev.target;if(t&&t.getAttribute('data-xv')==='amount')bimXvDrag((+t.value)/100);});
      U.bar.addEventListener('change',function(ev){var t=ev.target;if(t&&t.getAttribute('data-xv')==='amount'){bimXvDrag(null);bimXvSet({type:'set',amount:(+t.value)/100});}});
      vp.appendChild(U.bar);
    }
    b=U.bar.querySelector('[data-xv="toggle"]');r=U.bar.querySelector('[data-xv="amount"]');
    b.classList.toggle('on',!!s.on);b.setAttribute('aria-pressed',s.on?'true':'false');
    r.style.display=s.on?'':'none';
    if(document.activeElement!==r)r.value=String(Math.round((s.amount||0)*100));
    U.bar.style.display=(A3D.on&&A3D_VIEW.kind!=='sheet')?'':'none';
    return true;
  }
export {
  A3D_XV, bimXvBeforeEdit, bimXvCommand, bimXvDy, bimXvHold, bimXvPos, bimXvSet, bimXvState, bimXvUiSync
};
