import { A3D } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { UNDO_STACK, objBBox, pushUndo, setUndoSuspend, undoSuspend } from '../drawing/plan-mode-sketch.js';
import { bimEnsureBuildings } from './building-site-hierarchy.js';
import { bimIsLocked } from './import-compliance.js';
import { bimPolyArea } from './rooms.js';
import { bimIntBuilding, bimIntLiveRooms, bimIntProgOf } from './interiors-model.js';
import { bimPgCsv } from './program-io.js';
import {
  bimNextRoomNumber, bimRoomSchemeMap, bimSetRoomField, bimSetRoomScheme
} from './room-colour-fill.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispNum } from '../properties/palette.js';
import { bimUnFeet, bimUnField, bimUnGet, bimUnSq } from '../properties/units-project.js';
import { refreshProps } from '../site-analysis/panel.js';
import { paint } from '../map/terrain-3d.js';
import { bimFcMove } from '../editing/floor-copy.js';
import { bimGraphRoomSourceId } from './dependency-graph.js';
import { bimIsRegionDep } from './region-dependents.js';
import { bimShellOverlay } from '../assets/library-drag.js';
import { saveSoon } from '../core/objects-save.js';
import { bimLevelById } from '../views/schedules.js';
import {
  BIM_RT_DEV, BIM_RT_FT2, bimRtBuild, bimRtCsv, bimRtKey, bimRtNum, bimRtPlace, bimRtRead, bimRtResize,
  bimRtSize, bimRtTabs
} from './room-table.js';
import { bimArOpen } from './area-panel-run.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { bimViewCur, bimViewGo } from '../ui/view-tabs.js';
import { bimPbDraw } from '../ui/path-bar.js';
import { bimSgModel } from '../ui/step-go.js';

/* room-table-run.js -- V392 (docs/work-orders/v392/SPEC.md): Program, the room table over the drawing or under it. It reads the building's brief
   (V179's programme) and its rooms, and changes either: every edit is one undo step, and the drawing and the table follow each other. */
var A3D_RT={open:false,half:false,find:'',sort:'',down:false,exp:{},t:0,html:'',T:null,rows:{},draft:{},said:''};
var BIM_RT_ANY=/^Room_\d+$/;   /* the name a room is born with */
/* ---- facts ---- */
function bimRtBld(){return bimIntBuilding();}
function bimRtDev(){var b=bimRtBld(),d=b&&b.areas&&b.areas.dev;return d>=0?d:BIM_RT_DEV;}
function bimRtSetDev(p){
  var b=bimRtBld();
  if(!b||!(p>=0&&p<=50)){a3dToast('A deviation is from 0 to 50 %');return false;}
  pushUndo();b.areas=b.areas||{};b.areas.dev=p/100;
  refreshProps();saveSoon();return true;
}
function bimRtLevelName(id){var l=bimLevelById(id);return l?l.name:'';}
function bimRtTied(o){return !!(bimIsRegionDep(o)||bimGraphRoomSourceId(o));}
/* the building's rooms as the table and the Areas panel read them */
function bimRtRooms(){
  var b=bimRtBld();
  if(!b)return [];
  return bimIntLiveRooms(b.id).rooms.map(function(r){
    var o=objById(r.id),s=bimRtSize(r.pts);
    return {id:r.id,use:BIM_RT_ANY.test(r.use)?'Room':r.use,name:o.name||'',number:o.number||'',dept:o.dept||'',levelId:r.levelId,area:r.area||0,type:o.areaType||'net',l:s.l,w:s.w,tied:bimRtTied(o)};
  });
}
function bimRtNow(plain){
  var b=bimRtBld(),A=A3D_RT;
  return bimRtBuild(bimIntProgOf(b).items,bimRtRooms(),plain?{dev:bimRtDev()}:{find:A.find,sort:A.sort,down:A.down,dev:bimRtDev(),level:bimRtLevelName});
}
/* ---- changes ---- */
/* one change, one undo step. fn(c: the brief, to change; rooms: change them in place) answers why not, or nothing */
function bimRtDo(fn){
  var b=bimRtBld(),c,held,err,keep;
  if(!b){a3dToast('There is no building');return false;}
  c=JSON.parse(JSON.stringify(bimIntProgOf(b)));keep=UNDO_STACK.length;
  pushUndo();held=undoSuspend;setUndoSuspend(true);
  try{
    err=fn(c);
    if(!err)b.programme=bimIntProgOf({programme:c});
  }finally{setUndoSuspend(held);}
  if(err){
    if(UNDO_STACK.length>keep)UNDO_STACK.length=keep;   /* nothing was changed */
    a3dToast(err);bimRtSoon(true);return false;
  }
  A3D.meshes={};refreshTree();refreshProps();paint();saveSoon();bimRtSoon(true);
  return true;
}
function bimRtItemOf(c,r){
  var i,k=r.key;
  for(i=0;i<c.items.length;i++)if(bimRtKey(c.items[i].use)===k)return c.items[i];
  return null;
}
/* the brief's line for a row; made when the row has only rooms */
function bimRtNeed(c,r){
  var it=bimRtItemOf(c,r);
  if(it)return it;
  it={id:'prg-'+Date.now().toString(36)+'-'+(A3D.seq++),use:r.name,count:Math.max(1,r.n),area:null,areaMin:null,areaMax:null,rationale:'',group:r.dept||''};
  c.items.push(it);
  return it;
}
/* the area asked for each, and the range the layouts and the checks of the brief read */
function bimRtAskFor(it,x){
  var d=Math.max(0.01,bimRtDev());
  it.area=x;it.areaMin=x?x*(1-d):null;it.areaMax=x?x*(1+d):null;
}
function bimRtText(v){return String(v||'').replace(/\s+/g,' ').replace(/^ | $/g,'').slice(0,60);}
/* a typed area in square metres, or null */
function bimRtArea(s){var n=bimRtNum(s);return n>0?n*(bimUnFeet()?BIM_RT_FT2:1):null;}
function bimRtRow(r,f,v){
  if(!r)return false;
  if(f==='use')return bimRtDo(function(c){
    var x=bimRtText(v),it=bimRtItemOf(c,r),old=it&&it.use;
    if(!x)return 'A room needs a name';
    if(it&&bimRtKey(x)!==r.key&&c.items.some(function(q){return bimRtKey(q.use)===bimRtKey(x);}))return 'There is already a line called '+x;
    if(it)it.use=x;
    c.relations.forEach(function(q){if(q.a===old)q.a=x;if(q.b===old)q.b=x;});
    r.rooms.forEach(function(q){var o=objById(q.id);if(bimRtKey(o.name)===r.key||BIM_RT_ANY.test(o.name))o.name=x;});   /* a room named otherwise, matched by its use, keeps its name */
  });
  if(f==='group')return bimRtDo(function(c){
    var x=bimRtText(v),it=bimRtItemOf(c,r);
    if(it)it.group=x;
    r.rooms.forEach(function(q){objById(q.id).dept=x;});
  });
  if(f==='each')return bimRtDo(function(c){
    var x=bimRtArea(v),it;
    if(!x&&/\S/.test(v))return 'An area is a number above 0';
    bimRtAskFor(bimRtNeed(c,r),x);
  });
  if(f==='count')return bimRtDo(function(c){
    var x=Math.round(bimRtNum(v));
    if(!(x>=1&&x<=500))return 'From 1 to 500 of one kind';
    bimRtNeed(c,r).count=x;
  });
  if(f==='have'){
    v=Math.round(bimRtNum(v));
    if(!(v>=0&&v<=500)){a3dToast('From 0 to 500 rooms');bimRtSoon(true);return false;}
    if(v>r.n)return bimRtMake([{r:r,n:v-r.n}]);
    return v===r.n?false:bimRtDrop(r.net.slice(v).map(function(q){return q.id;}));
  }
  return false;
}
/* a room of its own: its number, name, department, storey, size, and what it counts as */
function bimRtRoom(id,f,v){
  var o=objById(id),k;
  if(!o||o.t!=='room')return false;
  if(bimIsLocked(o)){a3dToast(o.name+' is locked');bimRtSoon(true);return false;}
  if(f==='level')return !!bimFcMove([id],v);
  if(f==='number'||f==='dept'){k=bimSetRoomField(o,f,v);refreshProps();return k;}
  if(f==='type')return bimRtDo(function(){if(v==='gross'||v==='out')o.areaType=v;else delete o.areaType;});
  if(f==='name')return bimRtDo(function(){var x=bimRtText(v);if(!x)return 'A room needs a name';o.name=x;});
  if(f==='area'||f==='w'||f==='l')return bimRtDo(function(){
    var x=f==='area'?bimRtArea(v):v,P;
    if(!(x>0))return f==='area'?'An area is a number above 0':'A length is above 0';
    if(bimRtTied(o))return o.name+' follows what is round it: move that, and its area changes';
    P=bimRtResize(o.pts,f,x,o.area);
    if(!P)return o.name+' cannot take that size';
    o.pts=P;o.area=bimPolyArea(P);
  });
  return false;
}
function bimRtDrop(ids){
  var gone={},n;
  ids=ids.filter(function(i){return !bimIsLocked(objById(i));});
  if(!ids.length){a3dToast('Those rooms are locked');bimRtSoon(true);return false;}
  ids.forEach(function(i){gone[i]=1;});n=ids.length;
  if(!bimRtDo(function(){
    A3D.objs=A3D.objs.filter(function(o){return !gone[o.id]&&!(o.t==='roomtag'&&gone[o.roomId]);});
    A3D.selSet=(A3D.selSet||[]).filter(function(i){return !gone[i];});if(gone[A3D.sel])A3D.sel=A3D.selSet[0]||null;
  }))return false;
  a3dToast(n===1?'1 room removed':n+' rooms removed');
  return true;
}
/* a room's box: it has no solid to ask */
function bimRtBox(o){
  var q=o.pos||[0,0,0],X=o.pts.map(function(p){return p[0]+q[0];}),Z=o.pts.map(function(p){return p[1]+q[2];});
  return {mn:[Math.min.apply(null,X),0,Math.min.apply(null,Z)],mx:[Math.max.apply(null,X),0,Math.max.apply(null,Z)]};
}
/* where the rooms L [{r: a row, n}] go: {P: a ring each, l: the storey, at or the one in use} or {error}, beside what stands on it */
function bimRtWhere(L,at){
  var b=bimRtBld(),l=at||bimLevelById(A3D.activeLevel),areas=[],box=null,bad='';
  L.forEach(function(q){var a=q.r.each||q.r.avg,i;if(!a)bad=bad||q.r.name;else for(i=0;i<q.n;i++)areas.push(a);});
  if(!areas.length)return {error:bad?bad+' needs an area first':''};
  if(areas.length>500)return {error:'At most 500 rooms at a time'};
  if(!l||l.buildingId!==b.id)l=A3D.levels.filter(function(q){return q.buildingId===b.id;})[0];
  if(!l)return {error:'The building has no storey'};
  A3D.objs.forEach(function(o){
    var q;
    if(o.context||o.t==='roomtag')return;
    if(o.t==='room'&&o.levelId!==l.id)return;
    q=o.t==='room'?bimRtBox(o):objBBox(o);
    if(!q||!isFinite(q.mn[0])||q.mx[0]-q.mn[0]>400||q.mx[2]-q.mn[2]>400)return;   /* a street or a terrain is not a building */
    box=box?{x0:Math.min(box.x0,q.mn[0]),z0:Math.min(box.z0,q.mn[2]),x1:Math.max(box.x1,q.mx[0]),z1:Math.max(box.z1,q.mx[2])}:{x0:q.mn[0],z0:q.mn[2],x1:q.mx[0],z1:q.mx[2]};
  });
  return {P:bimRtPlace(areas,box),l:l};
}
/* rooms made in the drawing: L [{r: a row, n}] */
function bimRtMake(L,at){
  var ids=[],P,l;
  L=L.filter(function(q){return q.n>0;});
  P=bimRtWhere(L,at);
  if(P.error!==undefined){if(P.error)a3dToast(P.error);return false;}
  l=P.l;P=P.P;
  if(!bimRtDo(function(){
    var k=0;
    L.forEach(function(q){
      var i,o;
      if(!(q.r.each||q.r.avg))return;
      for(i=0;i<q.n;i++){
        A3D.counts.room=(A3D.counts.room||0)+1;
        o={id:'a3d-'+Date.now().toString(36)+'-'+(A3D.seq++),t:'room',name:q.r.name,col:'#7fd4c4',pos:[0,0,0],pts:P[k],y:l.elev,area:bimPolyArea(P[k]),levelId:l.id,layer:A3D.activeLayer};
        if(q.r.dept)o.dept=q.r.dept;
        o.number=bimNextRoomNumber(l.id);A3D.objs.push(o);ids.push(o.id);k++;
      }
    });
    A3D.sel=ids[0];A3D.sel2=null;A3D.selSet=ids.slice();
  }))return false;
  a3dToast((ids.length===1?'1 room':ids.length+' rooms')+' made beside the building on '+l.name+': drag them into place');
  return true;
}
/* new lines: [{use, area, count, group}]. One of a name there is changes it */
function bimRtAdd(L){
  if(!L.length){a3dToast('Nothing to read: a line is a name, an area and how many');return false;}
  if(!bimRtPut(L,[]))return false;
  if(L.length>1)a3dToast(L.length+' lines read');
  return true;
}
/* lines put in or changed, and those of the names X (as keys) taken out, in one step */
function bimRtPut(L,X){
  return bimRtDo(function(c){
    X.forEach(function(k){bimRtLess(c,k);});
    L.forEach(function(q){
      var it=bimRtItemOf(c,{key:bimRtKey(q.use)});
      if(!it){it={id:'prg-'+Date.now().toString(36)+'-'+(A3D.seq++),use:q.use,count:1,area:null,areaMin:null,areaMax:null,rationale:'',group:''};c.items.push(it);}
      it.count=q.count;if(q.area)bimRtAskFor(it,q.area);if(q.group)it.group=q.group;
    });
  });
}
/* a line out of the brief c, and what links it to others. The rooms drawn stay */
function bimRtLess(c,k){
  var u=c.items.filter(function(q){return bimRtKey(q.use)===k;}).map(function(q){return q.use;});
  c.items=c.items.filter(function(q){return bimRtKey(q.use)!==k;});
  c.relations=c.relations.filter(function(q){return u.indexOf(q.a)<0&&u.indexOf(q.b)<0;});
}
function bimRtShow(ids){
  ids=ids.filter(function(i){return !!objById(i);});
  if(!ids.length){a3dToast('No room of this kind is drawn yet');return false;}
  A3D.sel=ids[0];A3D.sel2=null;A3D.selSet=ids.slice();
  if(A3D_RT.open&&!A3D_RT.half){if(bimRtWide())bimRtHalf(true);else bimRtOpen(false);}
  refreshTree();refreshProps();paint();
  return true;
}
/* ---- the page ---- */
function bimRtWide(){return (window.innerWidth||1200)>=760&&(window.innerHeight||800)>=560;}
function bimRtA(v){return v===null||v===undefined?'':bimUnFeet()?bimUnSq(v):bimDispNum(v,1);}
function bimRtUnit(){return bimUnFeet()?'ft\u00b2':'m\u00b2';}
function bimRtIn(k,v,label,num,more){return '<input type="text"'+(num?' inputmode="decimal" class="n"':'')+' data-rt="'+bimEsc(k)+'" value="'+bimEsc(v===null||v===undefined?'':String(v))+'" aria-label="'+bimEsc(label)+'"'+(more||'')+'>';}
function bimRtFlag(f,d,p){
  if(d===null)return ['',''];
  var a=bimRtA(Math.abs(d)),q=Math.abs(Math.round((p-1)*100));
  return ['<span class="a3d-rt-f '+f+'">'+(a==='0'?'':d>0?'+':'\u2212')+a+'</span>','<span class="a3d-rt-f '+f+'">'+(q?p>1?'+':'\u2212':'')+q+' %'+(f?' <small>'+f+'</small>':'')+'</span>'];
}
function bimRtLevels(ids){var s=[];ids.forEach(function(i){var n=bimRtLevelName(i);if(n&&s.indexOf(n)<0)s.push(n);});return s.length>2?s.length+' storeys':s.join(', ');}
function bimRtRowHtml(r,i){
  var A=A3D_RT,k='r'+i+':',F=bimRtFlag(r.f,r.d,r.p),open=!!A.exp[r.key],hot=A.half&&r.rooms.some(function(q){return (A3D.selSet||[]).indexOf(q.id)>=0;}),h;
  A.rows['r'+i]=r;
  h='<tr class="a3d-rt-r'+(hot?' on':'')+'"><td class="t"><div>'+
    '<button type="button" class="a3d-rt-x" data-rtb="open:'+i+'" aria-expanded="'+open+'" aria-label="The rooms of '+bimEsc(r.name)+'"'+(r.rooms.length?'':' disabled')+'>'+(open?'\u25be':'\u25b8')+'</button>'+
    bimRtIn(k+'use',r.name,'Name')+'</div></td>'+
    '<td>'+bimRtIn(k+'group',r.dept,'Department',false,' list="a3d-rt-depts" placeholder="\u2014"')+'</td>'+
    '<td>'+bimRtIn(k+'each',bimRtA(r.each),'Area asked for each',true,' placeholder="\u2014"')+'</td><td>'+bimRtIn(k+'count',r.count,'How many are asked for',true,' placeholder="\u2014"')+'</td>'+
    '<td class="n m">'+bimRtA(r.avg)+'</td><td class="m'+(r.cf?' '+r.cf:'')+'">'+bimRtIn(k+'have',r.n,'How many are in the model',true)+'</td>'+
    '<td class="n">'+bimRtA(r.ask)+'</td><td class="n m">'+(r.n?bimRtA(r.have):'')+'</td><td class="n">'+F[0]+'</td><td class="n">'+F[1]+'</td>'+
    '<td>'+bimEsc(bimRtLevels(r.rooms.map(function(q){return q.levelId;})))+'</td><td class="b">'+
    (r.count>r.n&&(r.each||r.avg)?'<button type="button" class="a3d-rt-b" data-rtb="make:'+i+'">Make '+(r.count-r.n)+'</button>':'')+
    (r.rooms.length?'<button type="button" class="a3d-rt-b" data-rtb="show:'+i+'">Show</button>':'')+
    (r.item?'<button type="button" class="a3d-rt-b x" data-rtb="del:'+i+'" title="Take the line out of the brief; its rooms stay" aria-label="Take '+bimEsc(r.name)+' out of the brief">\u00d7</button>':'')+'</td></tr>';
  if(open)h+=r.rooms.map(function(q){return bimRtRoomHtml(q);}).join('');
  return h;
}
function bimRtRoomHtml(q){
  var k='o'+q.id+':',b=bimRtBld(),ro=q.tied?' readonly title="It follows what is round it"':'';
  return '<tr class="a3d-rt-o'+(A3D_RT.half&&(A3D.selSet||[]).indexOf(q.id)>=0?' on':'')+'"><td class="t"><div><span class="a3d-rt-nr">'+bimRtIn(k+'number',q.number,'Number',false,' placeholder="No."')+bimRtIn(k+'name',q.name,'Name')+'</span></div></td>'+
    '<td>'+bimRtIn(k+'dept',q.dept,'Department',false,' list="a3d-rt-depts" placeholder="\u2014"')+'</td>'+
    '<td colspan="2" class="a3d-rt-wl">'+bimUnField('data-rt="'+bimEsc(k)+'w" aria-label="Width"'+ro,q.w)+'<i>\u00d7</i>'+bimUnField('data-rt="'+bimEsc(k)+'l" aria-label="Length"'+ro,q.l)+'</td>'+
    '<td class="m">'+bimRtIn(k+'area',bimRtA(q.area),'Area',true,ro)+'</td><td colspan="5"><select data-rt="'+bimEsc(k)+'type" aria-label="Counts as">'+
      [['net','Counts as net'],['gross','Counts as gross'],['out','Not counted']].map(function(t){return '<option value="'+t[0]+'"'+(t[0]===q.type?' selected':'')+'>'+t[1]+'</option>';}).join('')+'</select></td>'+
    '<td><select data-rt="'+bimEsc(k)+'level" aria-label="Storey">'+A3D.levels.filter(function(l){return l.buildingId===b.id;}).map(function(l){return '<option value="'+bimEsc(l.id)+'"'+(l.id===q.levelId?' selected':'')+'>'+bimEsc(l.name)+'</option>';}).join('')+'</select></td>'+
    '<td class="b"><button type="button" class="a3d-rt-b" data-rtb="room:'+bimEsc(q.id)+'">Show</button></td></tr>';
}
function bimRtHead(k,t,n,title){var A=A3D_RT,on=A.sort===k;return '<th scope="col"'+(n?' class="n"':'')+(on?' aria-sort="'+(A.down?'descending':'ascending')+'"':'')+'><button type="button" data-rtb="sort:'+k+'" title="'+bimEsc(title||'Sort')+'">'+t+(on?(A.down?' \u2193':' \u2191'):'')+'</button></th>';}
function bimRtHtml(){
  var A=A3D_RT,T=A.T=bimRtNow(false),b=bimRtBld(),i=0,D=A.draft,u=bimRtUnit(),depts={},h,F,B=bimEnsureBuildings(),map=bimRoomSchemeMap('dept');
  A.rows={};
  T.rows.forEach(function(r){if(r.dept)depts[r.dept]=1;r.rooms.forEach(function(q){if(q.dept)depts[q.dept]=1;});});
  h='<div class="a3d-rt-bar"><b>Program</b>'+(B.length>1?'<select data-rtsel="bld" aria-label="Building">'+B.map(function(q){return '<option value="'+bimEsc(q.id)+'"'+(q.id===b.id?' selected':'')+'>'+bimEsc(q.name)+'</option>';}).join('')+'</select>':'')+
    '<input type="search" data-rtsel="find" placeholder="Find a room" aria-label="Find a room" value="'+bimEsc(A.find)+'"><span class="a3d-rt-sp"></span>'+
    (T.short?'<button type="button" class="a3d-rt-b pri" data-rtb="all">Make the '+T.short+' missing</button>':'')+
    '<button type="button" class="a3d-rt-b" data-rtb="colour" aria-pressed="'+(A3D.roomScheme==='dept')+'">Colour by department</button>'+
    '<button type="button" class="a3d-rt-b" data-rtb="open-csv">Open a CSV file</button><button type="button" class="a3d-rt-b" data-rtb="save-csv">Save as CSV</button>'+
    '<button type="button" class="a3d-rt-b" data-rtb="areas">Areas</button>'+
    (bimRtWide()?'<button type="button" class="a3d-rt-b" data-rtb="half">'+(A.half?'Whole page':'Beside the model')+'</button>':'')+
    '<button type="button" class="a3d-rt-b x" data-rtb="shut" aria-label="Close the table">\u00d7</button></div>';
  h+='<div class="a3d-rt-sc"><table><thead><tr class="g"><th colspan="2"></th><th colspan="2">Asked for</th><th colspan="2" class="m">In the model</th><th colspan="4">Total, '+u+'</th><th colspan="2"></th></tr><tr>'+
    bimRtHead('name','Name')+'<th scope="col">Department</th>'+bimRtHead('each',u+' each',1)+bimRtHead('count','Count',1)+bimRtHead('avg',u+' each',1)+bimRtHead('n','Count',1)+
    bimRtHead('ask','Asked for',1)+bimRtHead('have','In the model',1)+bimRtHead('d','Difference',1)+bimRtHead('p','%',1,'Orange: under. Red: over. Outside '+Math.round(bimRtDev()*100)+' %')+'<th scope="col">Storey</th><th></th></tr></thead>';
  T.depts.forEach(function(d){
    var c=map['k'+bimRtKey(d.name)];
    F=bimRtFlag(d.f,d.d,d.p);
    if(T.depts.length>1||d.name)h+='<tbody><tr class="a3d-rt-d"><th colspan="6" scope="rowgroup">'+(d.name?'<i style="background:'+(c?c.col:'#8b93a0')+'"></i>'+bimEsc(d.name):'No department')+'</th><td class="n">'+(d.ask?bimRtA(d.ask):'')+'</td><td class="n m">'+bimRtA(d.have)+'</td><td class="n">'+F[0]+'</td><td class="n">'+F[1]+'</td><td colspan="2"></td></tr>';
    else h+='<tbody>';
    d.rows.forEach(function(r){h+=bimRtRowHtml(r,i++);});
    h+='</tbody>';
  });
  F=bimRtFlag(T.f,T.d,T.p);
  h+='<tbody><tr class="a3d-rt-new"><td class="t"><div><span class="a3d-rt-x">+</span>'+bimRtIn('new:use',D.use,'A new room: its name',false,' placeholder="'+(T.rows.length?'Another room':'Type a room, such as Meeting room')+'"')+'</div></td><td>'+bimRtIn('new:group',D.group,'Its department',false,' list="a3d-rt-depts"')+
    '</td><td>'+bimRtIn('new:area',D.area,'Area each',true,' placeholder="'+u+'"')+'</td><td>'+bimRtIn('new:count',D.count,'How many',true,' placeholder="Count"')+'</td><td colspan="8" class="a3d-rt-tip">'+(T.rows.length?'Enter adds it. ':'Enter adds it. Rows copied from a spreadsheet can be pasted here.')+'</td></tr></tbody>';
  if(T.rows.length)h+='<tfoot><tr><th colspan="6" scope="row">Total, '+T.shown+(T.shown===1?' kind of room':' kinds of room')+'</th><td class="n">'+(T.ask?bimRtA(T.ask):'')+'</td><td class="n m">'+bimRtA(T.have)+'</td><td class="n">'+F[0]+'</td><td class="n">'+F[1]+'</td><td colspan="2"></td></tr></tfoot>';
  return h+'</table>'+(A.find&&!T.shown?'<p>No room has \u201c'+bimEsc(A.find)+'\u201d in its name, number, department or storey.</p>':'')+'</div><datalist id="a3d-rt-depts">'+Object.keys(depts).sort().map(function(n){return '<option value="'+bimEsc(n)+'">';}).join('')+'</datalist>';
}
function bimRtEl(){return document.getElementById('a3d-roomtable');}
function bimRtDraw(force){
  var e=bimRtEl(),A=A3D_RT,h,a,k,s,l,at=null;
  if(!e||!A.open)return;
  a=document.activeElement;a=a&&e.contains(a)?a:null;
  if(a&&!force&&a.value!==undefined&&a.value!==a.defaultValue&&/^INPUT$/.test(a.tagName)&&a.getAttribute('data-rt'))return;   /* being typed in */
  try{h=bimRtHtml();}catch(er){console.warn('[BIM] The room table could not be drawn',er);return;}
  if(h===A.html&&!force)return;
  k=a&&(a.getAttribute('data-rt')?'[data-rt="'+a.getAttribute('data-rt')+'"]':a.getAttribute('data-rtsel')?'[data-rtsel="'+a.getAttribute('data-rtsel')+'"]':a.getAttribute('data-rtb')?'[data-rtb="'+a.getAttribute('data-rtb')+'"]':'');
  if(a&&a.type==='search')at=a.selectionStart;
  s=e.querySelector('.a3d-rt-sc');l=s?s.scrollLeft:0;s=s?s.scrollTop:0;
  A.busy=true;A.html=h;e.innerHTML=h;A.busy=false;
  a=e.querySelector('.a3d-rt-sc');a.scrollTop=s;a.scrollLeft=l;
  if(A.next){k=A.next;A.next='';}
  a=k&&e.querySelector(k);
  if(a){a.focus({preventScroll:!A.jump});if(at!==null)a.setSelectionRange(at,at);else if(a.select&&a.tagName==='INPUT')a.select();}
  A.jump=false;
}
function bimRtSoon(force){
  var A=A3D_RT;
  if(force)A.force=true;
  if(!A.open||A.t||typeof setTimeout!=='function')return;
  A.t=setTimeout(function(){var f=A.force;A.t=0;A.force=false;bimRtDraw(f);},30);
}
function bimRtHalf(on){A3D_RT.half=!!on&&bimRtWide();bimRtClass();bimRtSoon(true);return A3D_RT.half;}
function bimRtClass(){
  var b=document.body,A=A3D_RT;
  b.classList.toggle('a3d-rt-open',A.open);b.classList.toggle('a3d-rt-half',A.open&&A.half);
  setTimeout(function(){try{window.dispatchEvent(new Event('resize'));}catch(e){}},0);
}
function bimRtOpen(on){
  var A=A3D_RT,e=bimRtEl(),vp;
  if(on===undefined)on=!A.open;
  if(on&&!e){
    vp=document.querySelector('#acad3d .a3d-vp');
    if(!vp)return false;
    e=document.createElement('section');e.id='a3d-roomtable';e.setAttribute('aria-label','Program: the rooms, what is asked for and what is in the model');vp.appendChild(e);bimRtWire(e);
  }
  if(!e)return false;
  if(on&&!A.open){if(bimViewCur()!=='own')bimViewGo('own');bimSgModel();}
  if(A.open===!!on)return true;
  A.open=!!on;A.html='';if(!on)A.half=false;
  e.style.display=on?'':'none';
  bimRtClass();bimPbDraw();
  if(on){if(!bimShellOverlay())A.next='[data-rt="new:use"]';   /* on a phone that would bring the keyboard up */
    bimRtDraw(true);}else e.innerHTML='';
  return true;
}
/* something else takes the drawing's place: the whole page gives way, half of it stays */
function bimRtYield(paper){if(A3D_RT.open&&(paper||!A3D_RT.half))bimRtOpen(false);}
function bimRtIsOpen(){return A3D_RT.open;}
/* the whole page is the table's: what is chosen in the drawing behind it does not open Properties over it */
function bimRtWhole(){return A3D_RT.open&&!A3D_RT.half;}
/* ---- presses and typing ---- */
function bimRtNew(go){
  var D=A3D_RT.draft,u=bimRtText(D.use),n=bimRtNum(D.count),a=bimRtArea(D.area);
  if(!u||(!go&&!(a&&n>=1)))return false;
  if(/\S/.test(D.area||'')&&!a){a3dToast('An area is a number above 0');return false;}
  A3D_RT.draft={};A3D_RT.next='[data-rt="new:use"]';A3D_RT.jump=true;
  return bimRtAdd([{use:u,area:a,count:Math.max(1,Math.min(500,Math.round(n)||1)),group:bimRtText(D.group)}]);
}
function bimRtChange(ev){
  var t=ev.target,k=t.getAttribute('data-rt'),s=t.getAttribute('data-rtsel'),c,f,v=t.value;
  if(s==='bld'){A3D.activeBuilding=v;c=A3D.levels.filter(function(l){return l.buildingId===v;})[0];if(c)A3D.activeLevel=c.id;refreshTree();refreshProps();bimRtSoon(true);return;}
  if(!k||A3D_RT.busy||(t.tagName==='INPUT'&&v===t.defaultValue))return;
  c=k.lastIndexOf(':');f=k.slice(c+1);k=k.slice(0,c);
  if(k==='new'){A3D_RT.draft[f]=v;if(f==='count')bimRtNew(false);return;}
  if(k.charAt(0)==='r')bimRtRow(A3D_RT.rows[k],f,v);
  else bimRtRoom(k.slice(1),f,f==='w'||f==='l'?bimUnGet(t):v);
}
function bimRtPress(a){
  var c=a.indexOf(':'),k=c<0?a:a.slice(0,c),x=c<0?'':a.slice(c+1),A=A3D_RT,r=A.rows['r'+x];
  if(k==='shut')return bimRtOpen(false);
  if(k==='half')return bimRtHalf(!A.half);
  if(k==='open'){A.exp[r.key]=!A.exp[r.key];return bimRtSoon(true);}
  if(k==='sort'){if(A.sort===x&&A.down){A.sort='';A.down=false;}else{A.down=A.sort===x;A.sort=x;}return bimRtSoon(true);}
  if(k==='make')return bimRtMake([{r:r,n:r.count-r.n}]);
  if(k==='all')return bimRtMake(A.T.rows.filter(function(q){return q.count>q.n;}).map(function(q){return {r:q,n:q.count-q.n};}));
  if(k==='show')return bimRtShow(r.rooms.map(function(q){return q.id;}));
  if(k==='room')return bimRtShow([x]);
  if(k==='del')return bimRtPut([],[r.key]);
  if(k==='colour'){bimSetRoomScheme(A3D.roomScheme==='dept'?'':'dept');return bimRtSoon(true);}
  if(k==='areas')return bimArOpen();
  if(k==='save-csv')return bimRtSave();
  if(k==='open-csv')return bimRtFile();
  return false;
}
function bimRtSave(){
  var b=bimRtBld(),t=bimRtCsv(bimRtNow(true),{name:bimUnFeet()?'ft2':'m2',k:bimUnFeet()?BIM_RT_FT2:1}),a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+t],{type:'text/csv'}));a.download=String(b.name||'Program').replace(/[^\w\- ]+/g,'')+' program.csv';
  document.body.appendChild(a);a.click();document.body.removeChild(a);setTimeout(function(){URL.revokeObjectURL(a.href);},2000);
  return true;
}
function bimRtFile(){
  var i=document.createElement('input');
  i.type='file';i.accept='.csv,.tsv,.txt,text/csv';
  i.addEventListener('change',function(){
    var f=i.files&&i.files[0],R;
    if(!f)return;
    R=new FileReader();
    R.onload=function(){var t=String(R.result);bimRtAdd(bimRtRead(t.indexOf('\t')>=0?bimRtTabs(t):bimPgCsv(t),bimUnFeet()));};
    R.onerror=function(){a3dToast('That file could not be read');};
    R.readAsText(f);
  });
  i.click();
  return true;
}
function bimRtWire(e){
  e.addEventListener('change',bimRtChange);
  e.addEventListener('click',function(ev){var b=ev.target.closest('[data-rtb]');if(b){try{bimRtPress(b.getAttribute('data-rtb'));}catch(er){console.warn('[BIM] The room table could not do that',er);a3dToast('That did not work: '+(er&&er.message||er));}}});
  e.addEventListener('input',function(ev){
    var t=ev.target,k=t.getAttribute('data-rt');
    if(t.getAttribute('data-rtsel')==='find'){A3D_RT.find=t.value.replace(/^\s+/,'');bimRtSoon(true);}
    else if(k&&k.indexOf('new:')===0)A3D_RT.draft[k.slice(4)]=t.value;
  });
  e.addEventListener('paste',function(ev){
    var t=ev.target.getAttribute&&ev.target.getAttribute('data-rt'),x=ev.clipboardData&&ev.clipboardData.getData('text/plain');
    if(!t||t.indexOf('new:')!==0||!x||!/[\t\n]/.test(x.replace(/\s+$/,'')))return;
    ev.preventDefault();A3D_RT.draft={};bimRtAdd(bimRtRead(bimRtTabs(x),bimUnFeet()));
  });
  e.addEventListener('keydown',function(ev){
    var t=ev.target,k=t.getAttribute&&t.getAttribute('data-rt'),L,i,f;
    ev.stopPropagation();   /* a letter typed here is not a drawing key */
    if(ev.key==='Escape'){if(k&&t.value!==t.defaultValue&&t.tagName==='INPUT')t.value=t.defaultValue;else t.blur();return;}
    if(!k||t.tagName!=='INPUT'||!/^(Enter|ArrowDown|ArrowUp)$/.test(ev.key))return;
    ev.preventDefault();
    if(k.indexOf('new:')===0&&ev.key==='Enter'){A3D_RT.draft[k.slice(4)]=t.value;bimRtNew(true);return;}
    f=k.slice(k.lastIndexOf(':'));
    L=[].filter.call(e.querySelectorAll('[data-rt]'),function(q){return q.getAttribute('data-rt').slice(-f.length)===f||(f===':each'&&q.getAttribute('data-rt')==='new:area');});
    i=L.indexOf(t)+(ev.key==='ArrowUp'?-1:1);
    if(L[i])A3D_RT.next='[data-rt="'+L[i].getAttribute('data-rt')+'"]';
    if(t.value!==t.defaultValue){t.blur();bimRtSoon(true);}   /* its change runs, and the next cell has the focus once it is drawn */
    else{A3D_RT.next='';if(L[i]){L[i].focus();L[i].select&&L[i].select();}}
  });
}
export {
  bimRtA, bimRtBox, bimRtDev, bimRtIsOpen, bimRtMake, bimRtNow, bimRtOpen, bimRtPut, bimRtRoom, bimRtRooms,
  bimRtSetDev, bimRtShow, bimRtSoon, bimRtUnit, bimRtWhere, bimRtWhole, bimRtYield
};
