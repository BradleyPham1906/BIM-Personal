import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimEnsureBuildings } from './building-site-hierarchy.js';
import { bimPolyArea } from './rooms.js';
import { bimIntProgOf } from './interiors-model.js';
import { bimGlAxes } from './program-graph-lab.js';
import {
  bimPlBands, bimPlBayWidth, bimPlCorridors, bimPlScore, bimPlSmall, bimPlStair, bimPlWallGraph
} from './program-layout.js';
import { A3D_PG, bimPgGraphOf, bimPgRender } from './program-panel.js';
import { bimGlPaths } from './program-lab-panel.js';
import { bimEsc } from '../layers/layer-manager.js';
import { paint } from '../map/terrain-3d.js';
import { bimGelKey, bimGelReconcile } from './generated-elements.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { bimAdBands, bimAdBuild, bimAdContext, bimAdKeep, bimAdOrder } from './adaptive-plan.js';
import { bimAdDraw, bimAdHandle, bimAdPanel, bimAdScore, bimAdSummary } from './adaptive-panel.js';

  /* ================= __acad3dV236 WO-09: the Layout view =================
     docs/work-orders/v236/SPEC.md. A building's programme laid out as a schematic plan (program-layout.js): the bay width
     with the least area error, small rooms clustered by their links, the rooms in two bands either side of a corridor, in
     the bubble diagram's order along its long axis (or the programme's), spare bays for growth; the walls as a graph, the
     user paths (Graph Lab) routed into a corridor network with spurs, the stair placed least far from every room, the
     entrance (by its name, else the room of highest betweenness in the programme's links), and the scorecard. "Place in
     the model" makes the rooms on the active level, each keyed by V228's generated-element key (layout-<building> |
     room:<use>), so a run again updates them in place, makes the new and removes the gone: one undo step. Settings are
     kept in the building's progGraph.layout. The corridor width is typed (1.8 m by default): the standards registry has
     no corridor width yet. */
  var BIM_LY_DEF={depth:6,corridor:1.8,order:'diagram',growth:0,x:0,z:0};
  var BIM_LY_ENTRY=/\b(entrance|entry|lobby|foyer|reception|vestibule)\b/i;
  var A3D_PLY={plan:null};
  function bimLyNum(v,lo,hi,d){v=typeof v==='number'?v:parseFloat(v);return isFinite(v)&&v>=lo&&v<=hi?v:d;}
  function bimLySet(b){
    var g=b.progGraph&&b.progGraph.layout||{},o={},k;
    for(k in BIM_LY_DEF)if(BIM_LY_DEF.hasOwnProperty(k))o[k]=g.hasOwnProperty(k)?g[k]:BIM_LY_DEF[k];
    o.depth=bimLyNum(o.depth,2,30,6);o.corridor=bimLyNum(o.corridor,0.8,10,1.8);o.growth=Math.floor(bimLyNum(o.growth,0,50,0));
    o.x=bimLyNum(o.x,-1e7,1e7,0);o.z=bimLyNum(o.z,-1e7,1e7,0);o.order=['programme','corelap','aldep'].indexOf(o.order)>=0?o.order:'diagram';
    return o;
  }
  /* betweenness (Brandes, unweighted) over the rooms' links: {id: score}, each pair counted once */
  function bimLyBetween(ids,edges){
    var A={},C={},i,j,s,S,P,sig,d,Q,v,w,del;
    for(i=0;i<ids.length;i++){A[ids[i]]=[];C[ids[i]]=0;}
    for(i=0;i<(edges||[]).length;i++){var a=edges[i].a,b=edges[i].b;if(A[a]&&A[b]&&a!==b){A[a].push(b);A[b].push(a);}}
    for(i=0;i<ids.length;i++){
      s=ids[i];S=[];P={};sig={};d={};del={};
      for(j=0;j<ids.length;j++){P[ids[j]]=[];sig[ids[j]]=0;d[ids[j]]=-1;del[ids[j]]=0;}
      sig[s]=1;d[s]=0;Q=[s];
      while(Q.length){v=Q.shift();S.push(v);for(j=0;j<A[v].length;j++){w=A[v][j];if(d[w]<0){Q.push(w);d[w]=d[v]+1;}if(d[w]===d[v]+1){sig[w]+=sig[v];P[w].push(v);}}}
      while(S.length){w=S.pop();for(j=0;j<P[w].length;j++){v=P[w][j];del[v]+=sig[v]/sig[w]*(1+del[w]);}if(w!==s)C[w]+=del[w];}
    }
    for(i=0;i<ids.length;i++)C[ids[i]]/=2;
    return C;
  }
  /* the whole plan, pure: items and relations as V179 keeps them (relations by use), paths of room ids, the settings,
     an optional order (room id -> a number along the diagram) */
  function bimLyPlan(items,relations,paths,set,orderOf){
    var R=[],first={},L=[],i,k,it,a,bay,cl,units,bands,rects,g,corr=null,net=[],stair=null,ent=null,score,problems=[],areas={},tg={};
    for(i=0;i<(items||[]).length;i++){
      it=items[i];
      a=it.areaMin!==null&&it.areaMax!==null?(it.areaMin+it.areaMax)/2:it.areaMin!==null?it.areaMin:it.areaMax!==null?it.areaMax:10;
      if(!(a>0))a=10;
      for(k=1;k<=Math.max(1,it.count||1);k++){
        var id=it.count>1?it.use+' #'+k:it.use;
        if(k===1)first[it.use]=id;
        R.push({id:id,area:a});areas[id]=a;tg[id]={id:id,areaMin:it.areaMin,areaMax:it.areaMax};
      }
    }
    if(!R.length)return {error:'No programme to lay out: add uses first'};
    for(i=0;i<(relations||[]).length;i++){var r=relations[i];if(first[r.a]&&first[r.b])L.push({a:first[r.a],b:first[r.b],strength:r.strength,status:r.status,kind:r.kind,rel:r.rel});}
    bay=bimPlBayWidth(R.map(function(x){return x.area;}),set.depth,3,9,0.3);
    if(!bay)return {error:'The rooms have no area'};
    cl=bimPlSmall(R,L,bay.bay,set.depth,0.6,3);
    units=cl.map(function(c,n){return {ids:c.ids,k:Math.max(1,Math.round(c.area/(bay.bay*set.depth))),areas:c.ids.map(function(x){return areas[x];}),n:n};});
    if(set.order==='corelap'||set.order==='aldep')orderOf=bimAdOrder(R,L,set.order);
    if(orderOf){
      units.forEach(function(u){var s=0,m=0;u.ids.forEach(function(x){if(Object.prototype.hasOwnProperty.call(orderOf,x)){s+=orderOf[x];m++;}});u.o=m?s/m:Infinity;});
      units.sort(function(p,q){return p.o-q.o||p.n-q.n;});
    }
    if(set.growth>0)units.push({ids:['Growth'],k:set.growth,areas:[1]});
    bands=bimPlBands(units,bay.bay,set.depth,set.corridor);
    rects=bands.rooms.filter(function(x){return x.id!=='Growth';});
    g=bimPlWallGraph(rects,3);
    var on=function(v){return Math.abs(v[1]-set.depth)<1e-6||Math.abs(v[1]-set.depth-set.corridor)<1e-6;},cand=[];
    for(i=0;i<g.v.length;i++)if(on(g.v[i]))cand.push(i);
    /* the corridor's floor joins its two sides: an edge across it wherever a wall meets both lines (not a wall: in no room) */
    var lo={},cross=[];
    cand.forEach(function(j){if(Math.abs(g.v[j][1]-set.depth)<1e-6)lo[Math.round(g.v[j][0]*1e6)]=j;});
    cand.forEach(function(j){var x=Math.round(g.v[j][0]*1e6);if(Math.abs(g.v[j][1]-set.depth)>=1e-6&&lo.hasOwnProperty(x)){cross.push(g.e.length);g.e.push({a:Math.min(lo[x],j),b:Math.max(lo[x],j),len:set.corridor,ext:false,cost:set.corridor,cross:true});}});
    var P=(paths||[]).map(function(p){return {rooms:p.rooms.filter(function(x){return areas.hasOwnProperty(x);}),freq:p.freq};}).filter(function(p){return p.rooms.length>1;});
    if(P.length){corr=bimPlCorridors(g,P,{});for(k in corr.edges)if(corr.edges.hasOwnProperty(k))net.push(+k);}
    for(i=0;i<g.e.length;i++)if(on(g.v[g.e[i].a])&&on(g.v[g.e[i].b])&&net.indexOf(i)<0)net.push(i);   /* the walls on the corridor, and across it */
    var onNet={},noDoor=[];net.forEach(function(j){onNet[j]=true;});
    rects.forEach(function(x){var t=0;(g.roomE[x.id]||[]).forEach(function(j){if(onNet[j])t+=g.e[j].len;});if(t<0.9)noDoor.push(x.id);});
    var dem={};rects.forEach(function(x){if(noDoor.indexOf(x.id)<0)dem[x.id]=1;});   /* a room with no door on the corridor is reported, not walked to */
    stair=bimPlStair(g,net,cand,dem,'sum');
    for(i=0;i<R.length&&!ent;i++)if(BIM_LY_ENTRY.test(R[i].id))ent={id:R[i].id,why:'its name'};
    if(!ent){
      var B=bimLyBetween(R.map(function(x){return x.id;}),L.filter(function(l){return l.status!=='rejected';})),best=null;
      R.forEach(function(x){if(best===null||B[x.id]>B[best]+1e-12)best=x.id;});
      ent={id:best,why:'the most paths between rooms pass it'};
    }
    var floor=bands.length*(2*set.depth+set.corridor);
    score=bimPlScore(rects,R.map(function(x){return tg[x.id];}),L.map(function(l){return {a:l.a,b:l.b,kind:l.kind,rel:l.rel,status:l.status};}),bands.length*set.corridor,floor);
    if(noDoor.length)problems.push('No corridor reaches '+noDoor.join(', ')+': a door through a neighbour, or a spur, is needed');
    if(corr){
      if(corr.failed.length)problems.push(corr.failed.length+' path leg'+(corr.failed.length===1?'':'s')+' could not be routed');
    }
    if(Math.abs(score.worst)>0.25)problems.push('A room is '+Math.round(Math.abs(score.worst)*100)+'% '+(score.worst>0?'over':'under')+' its target area');
    if(score.adjacency!==null&&score.adjacency<1)problems.push((score.required-score.met)+' required adjacenc'+(score.required-score.met===1?'y is':'ies are')+' not met');
    if(score.forbidden)problems.push(score.forbidden+' forbidden adjacenc'+(score.forbidden===1?'y is':'ies are')+' broken');
    return {bay:bay,units:units,bands:bands,rects:rects,graph:g,corr:corr,net:net,stair:stair,entrance:ent,score:score,problems:problems,noDoor:noDoor,length:bands.length,floor:floor};
  }
  /* the building's plan: its programme, Graph Lab's paths within it, the diagram's order along its long axis */
  function bimLyBuild(bid,study){
    var b=bimEnsureBuildings().filter(function(x){return x.id===bid;})[0],P,set,ord=null,S=A3D_PG.sim,pts=[],ax,paths;
    if(!b)return {error:'No such building'};
    P=bimIntProgOf(b);set=bimLySet(b);
    if(S&&set.order==='diagram'){
      S.nodes.forEach(function(n){if(n.id.indexOf(bid+'/')===0)pts.push([n.x,n.y]);});
      ax=bimGlAxes(pts);ord={};
      S.nodes.forEach(function(n){if(n.id.indexOf(bid+'/')!==0)return;var use=n.item.slice(bid.length+1),id=n.id.indexOf('#')>0?use+' #'+n.id.slice(n.id.lastIndexOf('#')+1):use;ord[id]=n.x*Math.cos(ax.angle)+n.y*Math.sin(ax.angle);});
    }
    paths=bimGlPaths().map(function(p){return {freq:p.freq,rooms:p.rooms.filter(function(x){return x.indexOf(bid+'/')===0;}).map(function(x){var u=x.slice(bid.length+1);return u.indexOf('#')>0?u.replace(/#(\d+)$/,' #$1'):u;})};});
    if(study){
      set.depth=study.depth;set.corridor=study.corridor;set.order=study.order;
      return bimAdBands(bimAdContext(b,P,paths,set,null));
    }
    A3D_PLY.plan=bimAdBuild(b,P,paths,set,ord);
    A3D_PLY.plan.set=set;A3D_PLY.plan.bid=bid;
    return A3D_PLY.plan;
  }
  function bimLySetKey(bid,k,v){
    var b=bimEnsureBuildings().filter(function(x){return x.id===bid;})[0];
    if(!b)return false;
    pushUndo();
    if(!b.progGraph||typeof b.progGraph!=='object')b.progGraph={pos:{},pins:{},weights:{}};
    if(!b.progGraph.layout||typeof b.progGraph.layout!=='object')b.progGraph.layout={};
    delete b.progGraph.adaptive;
    b.progGraph.layout[k]=k==='order'?String(v):parseFloat(v);
    saveSoon();bimPgRender();
    return bimLySet(b)[k];
  }
  /* the rooms made in the model on the active level, keyed so a run again updates them in place */
  function bimLyPlace(bid,choice){
    var pl=choice||bimLyBuild(bid),gid,lv,y,ex,der=[],M,i,o,made=0,kept=0,gone=0,by={};
    if(pl.error){a3dToast('Layout: '+pl.error);return {error:pl.error};}
    gid='layout-'+String(bid).replace(/[|\/:]/g,'-');
    var levels=A3D.levels.filter(function(l){return l.buildingId===bid;});
    lv=levels.filter(function(l){return l.id===A3D.activeLevel;})[0]||levels[0];
    if(!lv){a3dToast('Add a level to this building first.');return {error:'No building level.'};}
    y=isFinite(lv.elev)?lv.elev:0;
    for(i=0;i<pl.rects.length;i++){
      var r=pl.rects[i],K=bimGelKey(gid,[['room',String(r.id).replace(/[|\/:]/g,'-')]]),x0=(pl.offset?pl.offset[0]:pl.set.x)+r.x,z0=(pl.offset?pl.offset[1]:pl.set.z)+r.y;
      if(r.part)K=bimGelKey(gid,[['room',String(r.id).replace(/[|\/:]/g,'-')],['part',r.part]]);
      if(K.error)return {error:K.error};
      der.push({key:K.key,name:r.id,level:r.level||lv.id,y:r.elev===undefined?y:r.elev,pts:[[x0,z0],[x0+r.w,z0],[x0+r.w,z0+r.h],[x0,z0+r.h]]});
    }
    ex=A3D.objs.filter(function(x){return x.t==='room'&&x.gen&&x.gen.g===gid;});
    M=bimGelReconcile(ex.map(function(x){return {id:x.id,key:x.gen.k};}),der);
    if(M.error){a3dToast('Layout: '+M.error);return {error:M.error};}
    pushUndo();
    if(choice){
      if(choice.study)bimPgGraphOf(bimEnsureBuildings().filter(function(b){return b.id===bid;})[0]).layout=choice.set;
      bimAdKeep(choice);
    }
    for(i=0;i<A3D.objs.length;i++)by[A3D.objs[i].id]=A3D.objs[i];
    M.update.forEach(function(u){o=by[u.id];o.pts=u.item.pts;o.area=bimPolyArea(u.item.pts);o.name=u.item.name;o.y=u.item.y;o.levelId=u.item.level;o.pos=[0,0,0];kept++;});
    M.create.forEach(function(d){
      A3D.counts.room=(A3D.counts.room||0)+1;
      A3D.objs.push({id:'a3d-'+Date.now().toString(36)+'-'+(A3D.seq++),t:'room',name:d.name,col:'#7fd4c4',pos:[0,0,0],pts:d.pts,y:d.y,area:bimPolyArea(d.pts),
        levelId:d.level,layer:A3D.activeLayer,gen:{g:gid,k:d.key}});
      made++;
    });
    if(M.remove.length){var rm={};M.remove.forEach(function(id){rm[id]=1;});gone=M.remove.length;A3D.objs=A3D.objs.filter(function(x){return !rm[x.id];});}
    refreshTree();try{if(A3D.on)paint();}catch(eP){console.warn('[BIM] Layout: the repaint failed',eP);}saveSoon();
    a3dToast('Layout: '+made+' room'+(made===1?'':'s')+' made, '+kept+' updated, '+gone+' removed');
    return {made:made,kept:kept,removed:gone};
  }
  /* ---------- the tab ---------- */
  function bimLyDraw(){
    var cv=document.querySelector('#a3d-pg canvas[data-lycv]'),pl=A3D_PLY.plan,g,W,H,s,X,Y,ox,oy,Lz,k;
    if(!cv||!pl||pl.error)return 0;
    if(pl.adaptive)return bimAdDraw(cv,pl);
    g=cv.getContext('2d');W=cv.width;H=cv.height;Lz=2*pl.set.depth+pl.set.corridor;
    g.fillStyle='#ffffff';g.fillRect(0,0,W,H);
    s=Math.min((W-24)/Math.max(1,pl.length),(H-24)/Math.max(1,Lz));ox=12+((W-24)-pl.length*s)/2;oy=12+((H-24)-Lz*s)/2;
    X=function(x){return ox+x*s;};Y=function(y){return oy+y*s;};
    g.fillStyle='#eef1f4';g.fillRect(X(pl.bands.corridor.x),Y(pl.bands.corridor.y),pl.bands.corridor.w*s,pl.bands.corridor.h*s);
    g.font='11px sans-serif';g.textAlign='center';
    pl.bands.rooms.forEach(function(r){
      var grow=r.id==='Growth';
      g.fillStyle=grow?'#f6f2e4':(pl.entrance&&r.id===pl.entrance.id?'#f4d9a8':'#d6e6f2');g.strokeStyle='#4a5a68';g.lineWidth=1;
      g.fillRect(X(r.x),Y(r.y),r.w*s,r.h*s);g.strokeRect(X(r.x),Y(r.y),r.w*s,r.h*s);
      g.fillStyle='#1d2a36';g.fillText(r.id,X(r.x+r.w/2),Y(r.y+r.h/2)+4);
    });
    if(pl.corr)for(k in pl.corr.edges)if(pl.corr.edges.hasOwnProperty(k)){
      var e=pl.graph.e[k],a=pl.graph.v[e.a],b=pl.graph.v[e.b];
      g.strokeStyle='rgba(230,120,20,0.9)';g.lineWidth=pl.corr.edges[k].spine?5:3;g.beginPath();g.moveTo(X(a[0]),Y(a[1]));g.lineTo(X(b[0]),Y(b[1]));g.stroke();
    }
    if(pl.stair){var p=pl.graph.v[pl.stair.vertex];g.fillStyle='#1d2a36';g.fillRect(X(p[0])-5,Y(p[1])-5,10,10);}
    bimAdHandle(cv,pl,ox,oy,s);
    return pl.bands.rooms.length;
  }
  function bimLyHtml(){
    var bid=A3D.activeBuilding,B=bimEnsureBuildings(),pl,S,h,n=function(v,d){return v===null||v===undefined?'-':(Math.round(v*Math.pow(10,d))/Math.pow(10,d)).toString();};
    if(!B.some(function(b){return b.id===bid;}))bid=B[0].id;
    pl=bimLyBuild(bid);S=pl.set||bimLySet(B.filter(function(b){return b.id===bid;})[0]);
    h='<div class="a3d-pfm-sec">Building <select data-pgb>'+B.map(function(b){return '<option value="'+bimEsc(b.id)+'"'+(b.id===bid?' selected':'')+'>'+bimEsc(b.name||b.id)+'</option>';}).join('')+'</select>'+
      ' depth <input data-ly="depth" value="'+S.depth+'" style="width:40px" inputmode="decimal"> m, corridor <input data-ly="corridor" value="'+S.corridor+'" style="width:40px" inputmode="decimal"> m, '+
      'growth <input data-ly="growth" value="'+S.growth+'" style="width:34px" inputmode="numeric"> bays, order <select data-ly="order"><option value="diagram"'+(S.order==='diagram'?' selected':'')+'>the bubble diagram</option><option value="programme"'+(S.order==='programme'?' selected':'')+'>the programme</option><option value="corelap"'+(S.order==='corelap'?' selected':'')+'>CORELAP</option><option value="aldep"'+(S.order==='aldep'?' selected':'')+'>ALDEP</option></select></div>'+
      '<div class="a3d-pfm-sec">At x <input data-ly="x" value="'+S.x+'" style="width:50px" inputmode="decimal"> z <input data-ly="z" value="'+S.z+'" style="width:50px" inputmode="decimal"> <button type="button" data-lyact="place">Place in the model</button></div>';
    h+=bimAdPanel(pl);
    if(pl.adaptive&&!pl.error)return h+'<canvas data-lycv width="560" height="300"></canvas>'+bimAdSummary(pl);
    if(pl.error)return h+'<div class="a3d-fop-note">'+bimEsc(pl.error)+'</div>';
    h+='<canvas data-lycv width="560" height="300"></canvas><div class="a3d-ly-s" data-ly="score">'+
      bimAdScore(pl)+'<br>Bay '+n(pl.bay.bay,2)+' m (area error '+n(pl.bay.error*100,1)+'%), '+pl.rects.length+' rooms on '+n(pl.length,1)+' m x '+n(2*S.depth+S.corridor,1)+' m; spare bays '+pl.bands.spare.join(' and ')+'.<br>'+
      'Fill '+n(pl.score.fill*100,0)+'%, corridor '+n(pl.score.corridorShare*100,0)+'%, worst area '+(pl.score.worst>=0?'+':'')+n(pl.score.worst*100,0)+'%, '+
      'adjacency met '+(pl.score.adjacency===null?'none required':pl.score.met+' of '+pl.score.required)+(pl.score.forbidden?', forbidden broken '+pl.score.forbidden:'')+'.<br>'+
      'Entrance: '+bimEsc(pl.entrance.id)+' ('+bimEsc(pl.entrance.why)+'); stair '+(pl.stair?'on the corridor, '+n(pl.stair.sum,1)+' m to all rooms, the farthest '+n(pl.stair.worst,1)+' m':'not placed')+
      (pl.corr?'; corridors routed from '+pl.corr.direct.length+' direct leg'+(pl.corr.direct.length===1?'':'s')+' and '+pl.corr.spurs.length+' spur'+(pl.corr.spurs.length===1?'':'s'):'; no user paths yet: the corridor is straight')+'.</div>';
    h+=pl.problems.length?'<ul class="a3d-ly-p" data-ly="problems">'+pl.problems.map(function(p){return '<li>'+bimEsc(p)+'</li>';}).join('')+'</ul>':'<div class="a3d-fop-note" data-ly="problems">No problems found.</div>';
    return h;
  }
  var A3D_LYW={wired:false};
  function bimLyWire(){
    if(A3D_LYW.wired)return;
    A3D_LYW.wired=true;
    document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest?ev.target.closest('#a3d-pg [data-lyact="place"]'):null;if(b&&A3D_PLY.plan)bimLyPlace(A3D_PLY.plan.bid);});
    document.addEventListener('change',function(ev){var t=ev.target,k=t&&t.closest&&t.closest('#a3d-pg')?t.getAttribute('data-ly'):null;if(k&&A3D_PLY.plan)bimLySetKey(A3D_PLY.plan.bid,k,t.value);});
  }
export { A3D_PLY, bimLyBuild, bimLyDraw, bimLyHtml, bimLyPlace, bimLyPlan, bimLySetKey, bimLyWire };
