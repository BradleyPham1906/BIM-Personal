import { A3D } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { meshOf } from '../core/mesh-primitives.js';
import { UNDO_STACK, objBBox, pushUndo, setUndoSuspend, undoSuspend } from '../drawing/plan-mode-sketch.js';
import { bimShiftObjectY } from '../bim/level-datum.js';
import { bimBuildWallGeometry, bimCarryBim, bimIsLocked } from '../bim/import-compliance.js';
import { bimNextRoomNumber } from '../bim/room-colour-fill.js';
import { bimBuildColumnGeometry } from '../bim/columns-openings.js';
import { bimPropRow } from '../properties/palette.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimMnIs, bimMnStack } from '../site-tools/mass-numbers-run.js';
import { paint } from '../map/terrain-3d.js';
import { delSelection } from './selection-tools.js';
import { bimPropagateFrom } from '../bim/region-dependents.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshHud } from '../bim/region-regenerate.js';
import { bimLevelById } from '../views/schedules.js';
import { bimRelinkCopies } from '../assets/blocks.js';
import { bimObjectLevelId } from '../views/saved-views.js';
import { bimStMore, bimStNext } from '../bim/storeys.js';
import { A3D_SP, bimSpLevel, bimSpOpen } from '../bim/storey-plan.js';
import { bimStMake, bimStPlan } from '../bim/storeys-run.js';
import { refreshTree } from '../sheets/presentation-panel.js';

/* floor-copy.js -- V391: what is chosen copied to the storey above or below, and linked copies kept the same. A linked copy carries
   twin {g: its group, id: its own id, s: what it was when last made the same}. When one of a group changes, the others take the change: the shape, the
   place in plan, the openings, the use. The storey, the height a storey gives its walls, a room's number and the lock stay each one's own. */
var A3D_TW={busy:false,said:0};
var BIM_TW_OWN={id:1,name:1,twin:1,levelId:1,number:1,locked:1,made:1,region:1,sourceId:1,sourceType:1,roomId:1,on:1,linkSourceId:1,linkOffset:1};
var BIM_TW_BIM={levelId:1,hostWallId:1,hostId:1,sourceId:1,sourceType:1};
function bimTwCopy(x){return x===undefined?undefined:JSON.parse(JSON.stringify(x));}
function bimTwId(){return 'a3d-'+Date.now().toString(36)+'-'+(A3D.seq++);}
/* a wall or a column that is worked out from its line and its size */
function bimTwKind(o){var b=o.bim;return b&&b.type==='wall'&&b.centerline&&b.centerline.length?'wall':b&&b.type==='column'&&b.center&&b.width>0?'column':'';}
/* the height it is read from: its storey's floor, or its own base */
function bimTwBase(o){var l=bimLevelById(bimSpLevel(o)),b;if(l)return l.elev;b=objBBox(o);return b?b.mn[1]:o.y||0;}
/* its openings */
function bimTwHoles(o){return o.bim&&o.bim.type==='wall'?A3D.objs.filter(function(x){return x.t==='opening'&&x.bim&&x.bim.hostWallId===o.id;}):[];}
function bimTwRound(k,v){return typeof v==='number'?Math.round(v*1000)/1000+0:v;}
/* what must be the same in every copy, as text */
function bimTwShape(o){
  var c={},k,b,l=bimLevelById(bimSpLevel(o)),y=bimTwBase(o),q=o.pos||[0,0,0],kind=bimTwKind(o);
  for(k in o)if(!BIM_TW_OWN[k]&&k!=='mesh'&&k!=='bim'&&k!=='pos'&&k!=='y'&&k.charAt(0)!=='_')c[k]=o[k];
  if(o.t==='room'&&!/_\d+$/.test(o.name||''))c.called=o.name;
  c.at=[q[0],q[2]];
  if(typeof o.y==='number')c.up=o.y+q[1]-y;
  if(o.bim){
    b={};for(k in o.bim)if(!BIM_TW_BIM[k])b[k]=o.bim[k];
    if(typeof b.baseY==='number')b.baseY+=q[1]-y;
    if(kind){
      if(l&&Math.abs(b.height-l.height)<0.01)b.height='storey';
      delete b.innerLoop;delete b.outerLoop;
      c.holes=bimTwHoles(o).map(function(x){return JSON.stringify([x.bim.type,x.bim.center,x.bim.width,x.bim.height,x.bim.sillHeight],bimTwRound);}).sort();
    }
    c.bim=b;
  }
  if(o.mesh&&!kind)c.mesh={v:o.mesh.v.map(function(p){return [p[0],p[1]+q[1]-y,p[2]];}),f:o.mesh.f};
  return JSON.stringify(c,function(k,v){return k.charAt(0)==='_'?undefined:bimTwRound(k,v);});
}
function bimTwHash(t){var h=5381,g=52711,i;for(i=0;i<t.length;i++){h=((h*33)^t.charCodeAt(i))>>>0;g=((g*31)^t.charCodeAt(i))>>>0;}return h.toString(36)+g.toString(36);}
function bimTwSeal(o){o.twin.s=bimTwHash(bimTwShape(o));}
/* the groups with more than one in them: {g: [objects]}. An ordinary copy of a linked one is no part of its group */
function bimTwGroups(){
  var G={},k;
  A3D.objs.forEach(function(o){
    if(!o.twin)return;
    if(o.twin.id!==o.id){delete o.twin;return;}
    if(o.t!=='opening')(G[o.twin.g]=G[o.twin.g]||[]).push(o);
  });
  for(k in G)if(G[k].length<2)delete G[k];
  return G;
}
function bimTwOthers(o){return o&&o.twin&&o.twin.id===o.id?(bimTwGroups()[o.twin.g]||[]).filter(function(x){return x!==o;}):[];}
/* a wall or a column worked out again for the height it is at; its openings are cut after */
function bimTwBuild(o){
  var b=o.bim,r=bimTwKind(o)==='wall'?bimBuildWallGeometry(b.centerline,b.baseY,b.height,b.thickness,b.align,b.closed,b.bulges):
    bimBuildColumnGeometry(b.center,b.baseY,b.width,b.depth,b.height,b.rotation||0,b.section||null);
  if(r.error)return false;
  o.mesh=r.mesh;
  if(r.bim)o.bim=bimCarryBim(b,r.bim);
  return true;
}
/* the wall m gets the openings of the wall l */
function bimTwCut(l,m){
  var L=bimTwHoles(l),M=bimTwHoles(m),keep={};
  L.forEach(function(x){
    var y,c;
    if(!x.twin||x.twin.id!==x.id)x.twin={g:bimTwId(),id:x.id,s:''};
    y=M.filter(function(z){return z.twin&&z.twin.g===x.twin.g;})[0];
    if(!y){y={id:bimTwId(),t:'opening',name:bimFcName(x),layer:m.layer};y.twin={g:x.twin.g,id:y.id,s:''};A3D.objs.push(y);}
    c=bimTwCopy(x.bim);c.hostWallId=m.id;y.bim=c;keep[y.id]=1;
  });
  A3D.objs=A3D.objs.filter(function(x){return M.indexOf(x)<0||keep[x.id];});
}
/* m becomes what l is, on its own storey */
function bimTwTake(l,m){
  var was={},k,lb=bimTwBase(l),mb=bimTwBase(m),ll=bimLevelById(bimSpLevel(l)),ml=bimLevelById(bimSpLevel(m)),kind=bimTwKind(l),up=ll?[]:bimMnStack(m,false),h0,b;
  h0=objBBox(m);h0=h0?h0.mx[1]-h0.mn[1]:0;
  for(k in m)if(BIM_TW_OWN[k])was[k]=m[k];
  b=m.bim||{};
  for(k in m)delete m[k];
  for(k in l)if(!BIM_TW_OWN[k]&&k.charAt(0)!=='_')m[k]=bimTwCopy(l[k]);
  for(k in was)m[k]=was[k];
  if(l.t==='room'&&!/_\d+$/.test(l.name||''))m.name=l.name;
  if(m.bim)for(k in BIM_TW_BIM){if(b[k]!==undefined)m.bim[k]=b[k];else delete m.bim[k];}
  if(m.mesh||typeof m.y==='number')bimShiftObjectY(m,mb-lb);
  else if(m.pos)m.pos[1]+=mb-lb;
  if(kind){
    if(ll&&ml&&Math.abs(l.bim.height-ll.height)<0.01)m.bim.height=ml.height;
    bimTwBuild(m);bimTwCut(l,m);
  }
  delete A3D.meshes[m.id];
  if(up.length){b=objBBox(m);h0=b.mx[1]-b.mn[1]-h0;if(Math.abs(h0)>1e-6)up.forEach(function(x){x.pos=[x.pos[0],x.pos[1]+h0,x.pos[2]];});}
  if(kind==='wall')bimPropagateFrom([m.id],'rebuild');
}
/* after any change (saveSoon): the group of each one that changed is made the same. How many were changed */
function bimTwSync(){
  var T=A3D_TW,G,k,n=0,mine,held;
  if(T.busy||!A3D.objs.some(function(o){return !!o.twin;}))return 0;
  T.busy=true;held=undoSuspend;setUndoSuspend(true);
  mine=A3D.selSet&&A3D.selSet.length?A3D.selSet:[A3D.sel];
  try{
    G=bimTwGroups();
    for(k in G){
      var ch=G[k].filter(function(o){return o.twin.s!==bimTwHash(bimTwShape(o));}),l=ch.filter(function(o){return mine.indexOf(o.id)>=0;})[0]||ch[0],s;
      if(!l)continue;
      s=bimTwShape(l);
      G[k].slice().sort(function(a,b){return bimTwBase(a)-bimTwBase(b);}).forEach(function(o){
        if(o===l||bimIsLocked(o)||bimTwShape(o)===s)return;
        try{bimTwTake(l,o);n++;}catch(e){console.warn('[BIM] The linked copy '+o.name+' could not be changed with '+l.name,e);}
      });
      G[k].forEach(bimTwSeal);
    }
  }finally{setUndoSuspend(held);T.busy=false;}
  if(n){
    refreshTree();paint();
    if(Date.now()-T.said>8000)a3dToast(n+(n===1?' linked copy':' linked copies')+' changed too. Make unique, in the right-click menu, to change one alone');
    T.said=Date.now();
  }
  return n;
}
/* ---- copying ---- */
/* a name of its own: the same word, the next number */
function bimFcName(o){
  var m=/^(.*?)([_ ])(\d+)$/.exec(o.name||''),n=0;
  if(!m)return o.name;
  A3D.objs.forEach(function(x){var q=/^(.*?)([_ ])(\d+)$/.exec(x.name||'');if(q&&q[1]===m[1]&&q[2]===m[2])n=Math.max(n,+q[3]);});
  return m[1]+m[2]+(n+1);
}
function bimFcCan(o){return !!o&&!o.context&&!o.envelope&&o.t!=='opening'&&!(o.bim&&(o.bim.building||o.bim.imported))&&!!(bimSpLevel(o)||(o.t!=='room'&&meshOf(o)));}
/* the objects g.L of the storey g.from copied to g.to, or by g.dY without a storey; the copies' ids go in out */
function bimFcPut(g,linked,out){
  var dY=g.to?g.to.elev-g.from.elev:g.dY,P=[];
  g.L.forEach(function(o){
    var c=bimTwCopy(o),k;
    for(k in c)if(k.charAt(0)==='_')delete c[k];
    c.id=bimTwId();c.name=o.t==='room'&&!/_\d+$/.test(o.name)?o.name:bimFcName(o);
    delete c.made;delete c.twin;delete c.locked;delete c.linkOffset;
    if(c.mesh||typeof c.y==='number')bimShiftObjectY(c,dY);else c.pos=[c.pos[0],c.pos[1]+dY,c.pos[2]];
    if(g.to){if(c.bim&&c.bim.levelId!==undefined)c.bim.levelId=g.to.id;if(c.levelId!==undefined)c.levelId=g.to.id;}
    if(c.t==='room')c.number=bimNextRoomNumber(c.levelId);
    A3D.objs.push(c);P.push([o,c]);out.push(c.id);
  });
  bimRelinkCopies(P,0,0,dY);
  P.forEach(function(p){
    var o=p[0],c=p[1],kind=bimTwKind(o),l=g.from,tall=kind&&l&&Math.abs(o.bim.height-l.height)<0.01&&Math.abs(l.height-g.to.height)>1e-6;
    if(tall){c.bim.height=g.to.height;bimTwBuild(c);}
    if(o.bim&&o.bim.type==='wall')bimTwCut(o,c);
    if(tall&&kind==='wall')bimPropagateFrom([c.id],'rebuild');
    if(linked&&o.t!=='roomtag'){
      if(!o.twin||o.twin.id!==o.id)o.twin={g:bimTwId(),id:o.id,s:''};
      c.twin={g:o.twin.g,id:c.id,s:''};
    }
  });
  P.forEach(function(p){if(p[1].twin){bimTwSeal(p[0]);bimTwSeal(p[1]);}});
  return P.length;
}
/* the objects ids copied dir (1 up, -1 down) a storey; a mass goes onto what stands over it. The ids of the copies, or null with the reason said */
function bimFcCopy(ids,dir,linked){
  var S=ids.map(objById).filter(bimFcCan),G=[],F=[],out=[],twice=0,made='',bad='',held,mark,open=bimSpOpen(),to=null,pick={};
  if(!S.length){a3dToast(ids.length?'Nothing here can be copied to another storey':'Select something first');return null;}
  S.forEach(function(o){pick[o.id]=1;});
  A3D.objs.forEach(function(o){if(o.t==='roomtag'&&pick[o.roomId]&&!pick[o.id])S.push(o);});
  pushUndo();mark=UNDO_STACK[UNDO_STACK.length-1];
  held=undoSuspend;setUndoSuspend(true);
  try{
    S.forEach(function(o){
      var id=bimSpLevel(o),l=bimLevelById(id),t,g;
      if(!l){F.push(o);return;}
      g=G.filter(function(x){return x.from===l;})[0];
      if(!g){
        t=bimStNext(A3D.levels,l.id,dir);
        if(!t&&dir>0){t=bimStMake(bimStMore(A3D.levels,l.buildingId,1,l.height,false),l.buildingId)[0];made=t.name;}
        if(!t){bad=l.name;return;}
        g={from:l,to:t,L:[]};G.push(g);
      }
      if(o.twin&&bimTwOthers(o).some(function(x){return bimSpLevel(x)===g.to.id;})){twice++;return;}
      g.L.push(o);
    });
    if(F.length){
      var lo=Infinity,hi=-Infinity;
      F.forEach(function(o){[o].concat(bimMnIs(o)?bimMnStack(o,dir<0):[]).forEach(function(x,i){var b=objBBox(x);if(dir>0){if(!i)lo=Math.min(lo,b.mn[1]);hi=Math.max(hi,b.mx[1]);}else{lo=Math.min(lo,b.mn[1]);if(!i)hi=Math.max(hi,b.mx[1]);}});});
      G.push({from:null,to:null,dY:dir>0?hi-lo:lo-hi,L:F});
    }
    G.forEach(function(g){if(bimFcPut(g,linked,out)&&g.to)to=g.to;});
  }finally{setUndoSuspend(held);}
  if(!out.length){
    if(UNDO_STACK[UNDO_STACK.length-1]===mark)UNDO_STACK.pop();
    a3dToast(bad?'There is no storey under '+bad+'. Add a basement in the storeys list first':'The storey '+(dir>0?'above':'below')+' has the linked '+(twice===1?'copy':'copies')+' already');
    return null;
  }
  A3D.meshes={};
  A3D.selSet=out.filter(function(id){var o=objById(id);return o&&o.t!=='roomtag';});A3D.sel=A3D.selSet[0]||null;A3D.sel2=null;
  if(open&&to&&A3D_SP.only)bimStPlan(to.id);
  refreshTree();refreshHud();paint();saveSoon();
  a3dToast((A3D.selSet.length===1?'Copied':A3D.selSet.length+' copied')+(to?' to '+to.name+(made===to.name?', a new storey':''):dir>0?' on top':' underneath')+(linked?'. Linked: a change to one changes the other':''));
  return out;
}
/* everything of a storey that can be copied, a room's tag with its room */
function bimFcAll(id){return A3D.objs.filter(function(o){return bimSpLevel(o)===id&&(o.t==='roomtag'||bimFcCan(o));});}
/* the storey from copied whole onto each storey of T, one step. clear: what stands on those is taken out first. The ids of the copies */
function bimFcStorey(from,T,linked,clear){
  var out=[],held;
  pushUndo();held=undoSuspend;setUndoSuspend(true);
  try{
    if(clear){
      A3D.selSet=A3D.objs.filter(function(o){var l=bimSpLevel(o);return l&&T.some(function(t){return t.id===l;});}).map(function(o){return o.id;});A3D.sel=A3D.selSet[0]||null;
      if(A3D.selSet.length)delSelection();
    }
    T.forEach(function(t){
      bimFcPut({from:from,to:t,L:bimFcAll(from.id).filter(function(o){return !(o.twin&&bimTwOthers(o).some(function(x){return bimSpLevel(x)===t.id;}));})},linked,out);   /* one linked there already stays */
    });
  }finally{setUndoSuspend(held);}
  A3D.meshes={};A3D.selSet=[];A3D.sel=null;A3D.sel2=null;
  refreshTree();refreshHud();refreshProps();paint();saveSoon();
  return out;
}
function bimFcIds(){return (A3D.selSet&&A3D.selSet.length?A3D.selSet.slice():A3D.sel?[A3D.sel]:[]).filter(objById);}
/* Ctrl and an arrow up or down; with Alt, copies that are not linked */
function bimFcKey(ev){
  var d={ArrowUp:1,ArrowDown:-1}[ev.key];
  if(!d||!(ev.ctrlKey||ev.metaKey)||ev.shiftKey||A3D.sk||A3D.face||!bimFcIds().length)return false;
  bimFcCopy(bimFcIds(),d,!ev.altKey);
  return true;
}
/* linked no more: these keep their shape and go their own way */
function bimTwFree(ids){
  var L=ids.map(objById).filter(function(o){return o&&bimTwOthers(o).length;});
  if(!L.length){a3dToast('Not a linked copy');return 0;}
  pushUndo();
  L.forEach(function(o){delete o.twin;bimTwHoles(o).forEach(function(x){delete x.twin;});});
  refreshProps();saveSoon();
  a3dToast((L.length===1?L[0].name+' is':L.length+' objects are')+' unique now');
  return L.length;
}
/* moved to another storey, where they stood on this one */
function bimFcMove(ids,id){
  var t=bimLevelById(id),L=ids.map(objById).filter(function(o){return o&&!bimIsLocked(o)&&bimObjectLevelId(o)&&bimObjectLevelId(o)!==id;}),D={};
  if(!t||!L.length)return 0;
  pushUndo();
  L.forEach(function(o){
    var d=t.elev-bimLevelById(bimObjectLevelId(o)).elev;
    if(d)bimShiftObjectY(o,d);
    if(o.bim&&o.bim.levelId)o.bim.levelId=id;
    if(o.levelId)o.levelId=id;
    if(d)(D['d'+d]=D['d'+d]||{d:d,ids:[]}).ids.push(o.id);
  });
  A3D.meshes={};
  Object.keys(D).forEach(function(k){bimPropagateFrom(D[k].ids,'transform',[0,D[k].d,0]);});
  L.forEach(function(o){if(o.twin)bimTwSeal(o);});
  refreshTree();refreshProps();paint();saveSoon();
  a3dToast((L.length===1?L[0].name:L.length+' objects')+' moved to '+t.name);
  return L.length;
}
/* the rows in Properties */
function bimTwPropsHtml(o){
  var n=bimTwOthers(o).length;
  return n?bimPropRow('Linked copies','<span class="a3d-pstatic">'+n+'</span> <button data-propf="unique">Make unique</button>'):'';
}
export {
  bimFcAll, bimFcCan, bimFcCopy, bimFcIds, bimFcKey, bimFcMove, bimFcName, bimFcStorey, bimTwBuild, bimTwFree,
  bimTwKind, bimTwOthers, bimTwPropsHtml, bimTwSeal, bimTwSync
};
