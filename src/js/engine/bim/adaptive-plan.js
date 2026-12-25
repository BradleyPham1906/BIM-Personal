import { A3D } from '../core/state.js';
import { objById } from '../core/app-util.js';
import { bimObjOffset, objBBox } from '../drawing/plan-mode-sketch.js';
import { bimEnsureBuildings } from './building-site-hierarchy.js';
import { bimIsProperty, bimPropertyGeometry } from '../site/property.js';
import { bimPointInPoly, bimPolyArea } from './rooms.js';
import { BIM_REL_SCALES, bimCorelapOrder, bimRelMatrix, bimRelValue } from './adjacency-score.js';
import {
  bimAltMetrics, bimAltPareto, bimAltRng, bimAltShuffle, bimAltSignature
} from './layout-alternatives.js';
import {
  BIM_GROW_CORE, BIM_GROW_FREE, bimGrowDist, bimGrowFit, bimGrowGrid, bimGrowL, bimGrowMeasure, bimGrowRect,
  bimGrowSeeds
} from './layout-grow.js';
import { bimReuseDepth, bimReuseScreen, bimStackAssign, bimUnitWidthOk } from './layout-reuse.js';
import { bimPgGraphOf } from './program-panel.js';
import { bimLyPlan } from './program-layout-panel.js';
import { bimMassFootprint } from '../properties/map-address-site-data.js';
import { bimStd } from '../standards/registry.js';

  /* __acad3dV354-V358. Programme identifiers are the comparison order even when a band
     runs backwards. Coordinates are metres relative to the layout origin. */
  function bimAdMethod(b) {
    var key=b.progGraph && b.progGraph.relMethod;
    return ['muther','aldep','corelap'].indexOf(key)<0?'muther':key;
  }
  function bimAdOrder(rooms,links,method) {
    var ids=rooms.map(function(r){return r.id;}), M=bimRelMatrix(ids,links), order=[], rank=Object.create(null);
    var left=ids.map(function(_,i){return i;}), rand=bimAltRng(1), last, pool;
    if(method==='corelap') order=bimCorelapOrder(M,rooms.map(function(r){return r.area;}));
    else while(left.length) {
      pool=left.filter(function(i){return last!==undefined && (M[last][i]==='A'||M[last][i]==='E');});
      if(!pool.length) pool=left;
      last=pool[Math.floor(rand()*pool.length)];
      order.push(last);
      left.splice(left.indexOf(last),1);
    }
    order.forEach(function(i,j){rank[ids[i]]=j;});
    return rank;
  }
  function bimAdContext(b,P,paths,set,ord) {
    var rooms=[],first=Object.create(null),links=[],ids,letters;
    P.items.forEach(function(it){
      var area=it.areaMin!==null&&it.areaMax!==null?(it.areaMin+it.areaMax)/2:it.areaMin||it.areaMax||10;
      var k,id;
      for(k=1;k<=it.count;k++){
        id=it.count>1?it.use+' #'+k:it.use;
        if(k===1)first[it.use]=id;
        rooms.push({id:id,area:area||10,window:!!(it.params.window||it.params.Window),core:+it.params.core||0});
      }
    });
    P.relations.forEach(function(r){
      if(first[r.a] && first[r.b])links.push({a:first[r.a],b:first[r.b],kind:r.kind,status:r.status,strength:r.strength});
    });
    ids=rooms.map(function(r){return r.id;});
    letters=bimRelMatrix(ids,links);
    return {bid:b.id,method:bimAdMethod(b),ids:ids,rooms:rooms,M:letters,P:P,paths:paths,set:set,ord:ord,
      targets:rooms.map(function(r){return r.area;}),stamp:JSON.stringify([P,set,paths])};
  }
  function bimAdEvaluate(c,pl) {
    var touch=c.ids.map(function(){return c.ids.map(function(){return 0;});}), by=Object.create(null);
    var signature=[],score={score:0,met:0,required:0,forbidden:0,maxAreaError:0,worstAspect:1}, rects;
    pl.ctx=c;pl.set=c.set;pl.bid=c.bid;
    if(pl.error)return pl;
    pl.height=pl.height||2*c.set.depth+c.set.corridor;
    if(!pl.floors) {
      pl.rects.forEach(function(r){by[r.id]=r;});
      rects=c.ids.map(function(id){return by[id];});
      score=bimAltMetrics(rects,c.targets,c.M,BIM_REL_SCALES[c.method],1);
      signature.push(bimAltSignature(rects,1));
    } else {
      pl.floors.forEach(function(f){
        var X=f.grid.X, side=f.cell, g=f.state.g;
        function edge(a,b){
          var u=f.index[a],v=f.index[b];
          if(a>=0&&b>=0&&a!==b)touch[u][v]=touch[v][u]=touch[u][v]+side;
        }
        g.forEach(function(r,k){if(k%X)edge(r,g[k-1]);if(k>=X)edge(r,g[k-X]);});
        f.index.forEach(function(id,j){
          score.maxAreaError=Math.max(score.maxAreaError,Math.abs(f.state.area[j]*side*side/c.targets[id]-1));
        });
      });
      c.ids.forEach(function(_,i){
        for(var j=i+1;j<c.ids.length;j++){
          var L=c.M[i][j], wall=touch[i][j];
          if(L==='A')score.required++;
          if(L==='X'&&wall>0)score.forbidden++;
          if(wall>=1-1e-9){
            score.score+=bimRelValue(L,c.method);
            if(L==='A')score.met++;
            signature.push(i+'-'+j);
          }
        }
      });
    }
    pl.metrics=score;pl.signature=signature.join(',');
    return pl;
  }
  function bimAdBands(c,seed) {
    var rank=c.ord, set=c.set, p;
    if(seed!==undefined){
      rank=Object.create(null);
      bimAltShuffle(c.ids,seed).forEach(function(id,i){rank[id]=i;});
      set=JSON.parse(JSON.stringify(c.set));set.order='diagram';
    }
    p=bimLyPlan(c.P.items,c.P.relations,c.paths,set,rank);
    p.seed=seed;
    return bimAdEvaluate(c,p);
  }
  function bimAdBuild(b,P,paths,set,ord) {
    var c=bimAdContext(b,P,paths,set,ord), saved=b.progGraph&&b.progGraph.adaptive;
    if(saved&&saved.stamp===c.stamp&&Array.isArray(saved.rects)&&saved.rects.length){
      var plan=JSON.parse(JSON.stringify(saved));
      if(plan.floors){
        // Recheck the clipped grid against today's plates before reusing any room geometry.
        var current=bimAdPlates(c,plan.source,plan.limits);
        if(current.error||current.length!==plan.floors.length||current.some(function(f,i){
          var old=plan.floors[i];
          return old.level!==f.level||old.elev!==f.elev||old.cell!==f.cell||old.x!==f.x||old.y!==f.y||
            old.grid.X!==f.grid.X||old.grid.Y!==f.grid.Y||f.grid.g.some(function(v,k){return v!==old.grid.g[k];});
        }))return {ctx:c,source:plan.source,fill:plan.fill,error:'Boundary or levels changed. Preview a new layout.'};
        current.forEach(function(f,i){plan.floors[i].screen=bimAdScreen(f,b);});
      }
      return bimAdEvaluate(c,plan);
    }
    return bimAdBands(c);
  }
  function bimAdKeep(p) {
    var b=bimEnsureBuildings().filter(function(v){return v.id===p.bid;})[0];
    var record={stamp:p.ctx.stamp,adaptive:true};
    ['length','height','rects','floors','cost','seed','source','repaired','screen','limits','fill','offset','bands'].forEach(function(k){
      if(p[k]!==undefined)record[k]=p[k];
    });
    bimPgGraphOf(b).adaptive=JSON.parse(JSON.stringify(record));
  }
  function bimAdOutline(o) {
    var q=bimObjOffset(o),B=o.bim||{},ring=B.profile||o.pts,loops;
    if(bimIsProperty(o))return [bimPropertyGeometry(o).ring];
    if(Array.isArray(ring)&&ring.length>=3&&Array.isArray(ring[0])&&ring[0].length===2){
      return [ring].concat(Array.isArray(B.holes)?B.holes:[]).filter(function(h){
        return Array.isArray(h)&&h.length>=3&&Array.isArray(h[0]);
      }).map(function(h){return h.map(function(p){return [p[0]+q[0],p[1]+q[2]];});});
    }
    if(o.t==='solid'&&o.mesh){
      loops=bimMassFootprint(o);
      if(loops.length)return loops[0];
    }
    return [];
  }
  function bimAdBounds(points) {
    var box=[Infinity,Infinity,-Infinity,-Infinity];
    points.forEach(function(p){
      box[0]=Math.min(box[0],p[0]);box[1]=Math.min(box[1],p[1]);
      box[2]=Math.max(box[2],p[0]);box[3]=Math.max(box[3],p[1]);
    });
    return box;
  }
  function bimAdSite(rings,blocks,spacing,level,limits) {
    var box=bimAdBounds(rings[0]), cell=spacing>0?spacing/Math.ceil(spacing/0.5):0.5;
    var X=Math.ceil((box[2]-box[0])/cell),Y=Math.ceil((box[3]-box[1])/cell),inside=[],cores=[],columns=[],i,j,g,core;
    if(limits){X=Math.min(X,Math.round(limits[0]/cell));Y=Math.min(Y,Math.round(limits[1]/cell));}
    if(!(X>0&&Y>0)||X*Y>100000)return {error:'Choose a plate with 1 to 100,000 cells.'};
    for(j=0;j<Y;j++)for(i=0;i<X;i++){
      var pt=[box[0]+(i+0.5)*cell,box[1]+(j+0.5)*cell];
      inside.push(bimPointInPoly(pt,rings[0])&&!rings.slice(1).some(function(h){return bimPointInPoly(pt,h);})?1:0);
    }
    blocks.forEach(function(block){
      var a=block.box, x=Math.max(0,Math.floor((a[0]-box[0])/cell)), y=Math.max(0,Math.floor((a[1]-box[1])/cell));
      var right=Math.min(X,Math.ceil((a[2]-box[0])/cell)), top=Math.min(Y,Math.ceil((a[3]-box[1])/cell)), r;
      if(right<=x||top<=y)return;
      r={x:x,y:y,w:right-x,h:top-y};
      if(block.column){
        for(var v=y;v<top;v++)for(var u=x;u<right;u++)columns.push([u,v]);
      } else {cores.push(r);if(!core||r.w*r.h>core.w*core.h)core=r;}
    });
    g=bimGrowGrid({X:X,Y:Y,inside:inside,cores:cores,columns:columns});
    return {grid:g,level:level.id,elev:level.elev||0,name:level.name||level.id,cell:cell,core:core,
      x:box[0],y:box[1],free:bimGrowFit(g,[]).free,inside:inside};
  }
  function bimAdPlates(c,source,limits) {
    var levels=A3D.levels.filter(function(l){return l.buildingId===c.bid;}).sort(function(a,b){return a.elev-b.elev;});
    var chosen=objById(source), all=source==='stack', result=[], reason, cores=[];
    A3D.objs.forEach(function(o){
      var type=o.bim&&o.bim.type, box;
      if(type!=='column'&&type!=='stair'&&type!=='shaft'&&!/^(core|shaft|elevator)\b/i.test(o.name||''))return;
      if(o.gen||o.id===source)return;
      var owner=o.levelId||(o.bim||{}).levelId;
      if(owner&&!levels.some(function(l){return l.id===owner;}))return;
      box=objBBox(o);
      if(box)cores.push({box:[box.mn[0],box.mn[2],box.mx[0],box.mx[2]],column:type==='column',level:owner});
    });
    levels.forEach(function(l,i){
      var list=all?A3D.objs.filter(function(o){return (o.levelId||(o.bim||{}).levelId)===l.id&&o.bim&&o.bim.type==='floor';}):[chosen];
      var rings=[],pick,blocks,spacing=0,cols,plate;
      if(!all&&l.id!==(chosen&&(chosen.levelId||(chosen.bim||{}).levelId)||((levels.some(function(z){return z.id===A3D.activeLevel;}))?A3D.activeLevel:levels[0].id)))return;
      list.forEach(function(o){
        if(!o)return;
        var shape=bimAdOutline(o);
        if(shape.length&&(!rings.length||bimPolyArea(shape[0])>bimPolyArea(rings[0]))){rings=shape;pick=o;}
      });
      if(!pick)return;
      blocks=cores.filter(function(k){return !k.column||!k.level||k.level===l.id;});
      cols=blocks.filter(function(k){return k.column;});
      cols.forEach(function(a,j){
        cols.slice(j+1).forEach(function(b){
          var dx=(a.box[0]+a.box[2]-b.box[0]-b.box[2])/2,dy=(a.box[1]+a.box[3]-b.box[1]-b.box[3])/2;
          var d=Math.round(Math.sqrt(dx*dx+dy*dy)*1000)/1000;
          if(d>0.5&&(!spacing||d<spacing))spacing=d;
        });
      });
      plate=bimAdSite(rings,blocks,spacing,l,limits);
      if(plate.error){reason=plate.error;return;}
      plate.height=levels[i+1]?levels[i+1].elev-l.elev:l.height;
      plate.slab=(pick.bim||{}).slab||(/post[- ]tension/i.test([pick.name,pick.material,(pick.bim||{}).material].join(' '))?'post-tensioned':null);
      result.push(plate);
    });
    if(reason)return {error:reason};
    if(!result.length||all&&result.length<2)return {error:all?'Stacking needs floors on at least two building levels.':'Choose a closed outline on this building.'};
    return result;
  }
  /* Coalesce identical row spans. Each rectangle keeps its owning room, part and storey. */
  function bimAdMerge(f,ids,origin) {
    var out=[],prev={},parts=[],g=f.state.g,X=f.grid.X,s=f.cell,i=0;
    while(i<g.length){
      var y=Math.floor(i/X),next={};
      while(i<(y+1)*X){
        var a=i,r=g[i++],key,rec;
        if(r<0)continue;
        while(i<(y+1)*X&&g[i]===r)i++;
        key=r+'|'+a%X+'|'+(i-a);
        rec=prev[key];
        if(rec)rec.h+=s;
        else{
          rec={id:ids[f.index[r]],part:parts[r]||0,x:f.x-origin[0]+a%X*s,y:f.y-origin[1]+y*s,
            w:(i-a)*s,h:s,level:f.level,elev:f.elev};
          parts[r]=rec.part+1;out.push(rec);
        }
        next[key]=rec;
      }
      prev=next;
    }
    return out;
  }
  function bimAdRepair(f,old,T,fill) {
    var X=f.grid.X,prev=old.state.g,area=T.map(function(){return 0;});
    if(f.cell!==old.cell||f.x!==old.x||f.y!==old.y||f.index.join()!==old.index.join())return null;
    var g=f.grid.g.map(function(v,k){
      var x=k%X,y=Math.floor(k/X),id=x<old.grid.X?prev[y*old.grid.X+x]:-1;
      if(v!==BIM_GROW_FREE||!(id>=0))return v;
      area[id]++;return id;
    });
    if(area.some(function(v){return !v;}))return null;
    var result=bimGrowL(f.grid,{g:g,area:area},T,fill);
    return T.some(function(t,j){return result.area[j]<0.9*t;})?null:result;
  }
  function bimAdScreen(f,b) {
    var depth=bimReuseDepth(f.grid.X,f.grid.Y,f.inside,f.cell,bimStd('reuse.tamu','depth'));
    var dist=bimGrowDist(f.grid,'facade'),span=0;
    f.grid.g.forEach(function(v,i){
      if(v!==BIM_GROW_CORE)return;
      var x=i%f.grid.X;
      if((x&&f.grid.g[i-1]===-1)||(x<f.grid.X-1&&f.grid.g[i+1]===-1)||f.grid.g[i-f.grid.X]===-1||f.grid.g[i+f.grid.X]===-1)
        span=Math.max(span,(dist[i]-0.5)*f.cell);
    });
    var findings=bimReuseScreen({storeyHeight:f.height,depth:span||null,slab:f.slab,zoningEligible:b.zoningEligible},
      {maxDepth:bimStd('reuse.tamu','depth'),minStoreyHeight:bimStd('reuse.tamu','height')});
    if(b.unitWidth>0&&b.unitDepth>0){
      var ratio=bimStd('reuse.nyc','width');
      findings.push({check:'NYC unit width',ok:bimUnitWidthOk(b.unitWidth,b.unitDepth,ratio),value:b.unitWidth,limit:b.unitDepth*ratio});
    }
    return {findings:findings,depth:depth,span:span};
  }
  function bimAdGrid(c,source,seed,fill,limits,prior) {
    var sites=bimAdPlates(c,source,limits),b=bimEnsureBuildings().filter(function(v){return v.id===c.bid;})[0];
    var V=c.M.map(function(row){return row.map(function(v){return v?Math.max(0,bimRelValue(v)):0;});});
    var assignment,plan,origin,failed;
    if(sites.error)return sites;
    if(!c.rooms.length)return {error:'Add rooms to the programme first.'};
    if(sites.length===1)assignment={floors:c.ids.map(function(){return 0;}),cost:0};
    else assignment=bimStackAssign(c.targets,sites.map(function(f){return f.free*f.cell*f.cell;}),V);
    if(assignment.error)return assignment;
    origin=[sites[0].x,sites[0].y];
    plan={adaptive:true,source:source,seed:seed,fill:fill,limits:limits,offset:origin,floors:sites,rects:[],length:0,height:0,cost:assignment.cost,repaired:!!prior};
    sites.forEach(function(f,n){
      var W,T,rooms,win,fit,seeds,old=prior&&prior.floors[n],s=f.cell;
      f.index=[];
      assignment.floors.forEach(function(k,i){if(k===n)f.index.push(i);});
      f.screen=bimAdScreen(f,b);
      delete f.inside;
      rooms=f.index.map(function(i){return {target:Math.max(1,Math.round(c.targets[i]/(s*s))),window:c.rooms[i].window};});
      T=rooms.map(function(r){return r.target;});
      win=rooms.map(function(r){return r.window;});
      W=f.index.map(function(i){return f.index.map(function(j){return V[i][j];}).concat(c.rooms[i].core);});
      fit=bimGrowFit(f.grid,T);
      if(!fit.fits){failed=f.name+' needs '+(fit.short*s*s).toFixed(2)+' more m².';return;}
      f.state=old&&bimAdRepair(f,old,T,fill);
      if(!f.state){
        plan.repaired=false;
        seeds=bimGrowSeeds(f.grid,rooms,W,{core:f.core,seed:seed});
        if(seeds.error){failed=seeds.error;return;}
        f.state=bimGrowL(f.grid,bimGrowRect(f.grid,seeds.seeds,T),T,fill);
      }
      f.measure=bimGrowMeasure(f.grid,f.state.g,W,T,win);
      plan.length=Math.max(plan.length,f.grid.X*s);plan.height=Math.max(plan.height,f.grid.Y*s);
      plan.rects=plan.rects.concat(bimAdMerge(f,c.ids,origin));
    });
    return failed?{error:failed}:bimAdEvaluate(c,plan);
  }
  function bimAdAlternatives(c,count,source,fill) {
    var seen=Object.create(null),items=[],i,p;
    for(i=1;i<=count;i++){
      p=source?bimAdGrid(c,source,i,fill):bimAdBands(c,i);
      if(p.error)return p;
      if(seen[p.signature])continue;
      seen[p.signature]=true;items.push(p);
    }
    return {items:items,front:bimAltPareto(items.map(function(x){return x.metrics;}),
      ['score','met','forbidden','maxAreaError'],['max','max','min','min'])};
  }
export {
  bimAdAlternatives, bimAdBands, bimAdBounds, bimAdBuild, bimAdContext, bimAdEvaluate, bimAdGrid, bimAdKeep,
  bimAdMethod, bimAdOrder, bimAdOutline, bimAdPlates, bimAdScreen
};
