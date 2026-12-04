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
  if (!levels||!levels.length) return null;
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
  if (!levels||!levels.length) return 3;
  var m=3;
  for (var i=0;i<levels.length;i++) {
    var h=levels[i].height;
    if (h!==null&&h!==undefined&&isFinite(h)&&h>0&&h>m) m=h;
  }
  return m;
}

function bimXvOffset(rank,amount,gap) {
  if (rank===null||rank===undefined) return [0,0,0];
  var a=amount>1?1:amount>0?amount:0;
  return [0,rank*gap*a,0];
}

function bimXvOffsets(items,levels,amount) {
  var r=bimXvRanks(levels),g=bimXvGap(levels),result={};
  for (var i=0;i<items.length;i++) {
    var item=items[i],lid=null;
    if (item.levelId) lid=item.levelId;
    else if (item.storey&&item.storey!=='') {
      var n=item.storey+' (IFC)';
      for (var j=0;j<levels.length;j++) if (levels[j].name===n) {lid=levels[j].id;break}
    } else if (item.minY!==null&&item.minY!==undefined&&isFinite(item.minY)) lid=bimXvLevelOf({minY:item.minY},levels);
    var o=null;
    if (lid!==null) {
      var rank=r[lid];
      if (rank!==undefined) o=bimXvOffset(rank,amount,g);
    }
    if (o&&o[1]!==0) result[item.id]=o;
  }
  return result;
}

function bimXvNext(state,action) {
  var s=state||{on:false,amount:0};
  if (action.type==='toggle') return s.on?{on:false,amount:s.amount}:{on:true,amount:s.amount>0?s.amount:0.5};
  if (action.type==='set') {
    var a=action.amount;
    return a<0?{on:false,amount:0}:a>1?{on:true,amount:1}:{on:a>0,amount:a};
  }
  if (action.type==='collapse') return {on:false,amount:0};
  return {on:s.on,amount:s.amount};
}
