import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimEnsureBuildings } from './building-site-hierarchy.js';
import { bimIntProgOf } from './interiors-model.js';
import {
  bimGlAxes, bimGlBlocks, bimGlCoverage, bimGlDepth, bimGlHubs, bimGlLouvain, bimGlOpenGuess, bimGlSuggestPath
} from './program-graph-lab.js';
import { A3D_PG, bimPgBuild, bimPgDraw, bimPgEdit, bimPgRender } from './program-panel.js';
import { bimEsc } from '../layers/layer-manager.js';
import { saveSoon } from '../core/objects-save.js';

  /* ================= __acad3dV235 WO-10: Graph Lab =================
     docs/work-orders/v235/SPEC.md. The programme's diagram (V234) read as a network (program-graph-lab.js): hubs, depth
     from the centre, articulation rooms and bridges (ringed and drawn red), clusters by Louvain at a resolution (the
     bubbles coloured by cluster: the zone diagram), each building's shape from its bubbles' principal axes; user paths
     suggested from a room, edited, approved, drawn, and their coverage; each use's walk-through setting (open, closed or
     guessed from its name). Approved links only; paths are kept in the first building's progGraph, so they are saved
     with the project and undone. */
  var BIM_GL_ZONES=['#8ec5e8','#f4b56b','#9fd59a','#e59ac8','#d8d36d','#86d0cf','#b9a3e3','#ef9a8a'];
  var BIM_GL_RAMP=['#eef3f8','#c7dcec','#93bfdc','#5d9bc8','#2f72ad'];
  var A3D_GLAB={colour:'zones',gamma:1,path:-1,res:null,wired:false};
  function bimGlNet(){
    var S=A3D_PG.sim;
    if(!S)return {ids:[],links:[]};
    return {ids:S.nodes.map(function(n){return n.id;}),links:S.links.filter(function(l){return !l.suggested;})};
  }
  function bimGlHome(){var B=bimEnsureBuildings(),b=B[0],g;if(!b.progGraph||typeof b.progGraph!=='object')b.progGraph={pos:{},pins:{},weights:{}};g=b.progGraph;if(!Array.isArray(g.paths))g.paths=[];return b;}
  function bimGlPaths(){var b=bimEnsureBuildings()[0];return b.progGraph&&Array.isArray(b.progGraph.paths)?b.progGraph.paths:[];}
  /* every measure at once */
  function bimGlMeasure(){
    var N=bimGlNet(),S=A3D_PG.sim,by={},shape=[],k,r;
    r={hubs:bimGlHubs(N.ids,N.links),depth:bimGlDepth(N.ids,N.links),blocks:bimGlBlocks(N.ids,N.links,1),clusters:bimGlLouvain(N.ids,N.links,A3D_GLAB.gamma),
      coverage:bimGlCoverage(bimGlPaths(),N.ids),n:N.ids.length,links:N.links.length};
    if(S)S.nodes.forEach(function(n){(by[n.building]=by[n.building]||[]).push([n.x,n.y]);});
    for(k in by)if(by.hasOwnProperty(k)){var a=bimGlAxes(by[k]);shape.push({building:A3D_PG.model&&A3D_PG.model.names[k]||k,rooms:by[k].length,aspect:a.aspect});}
    r.shape=shape;
    A3D_GLAB.res=r;
    return r;
  }
  /* the overlay on V234's picture: fills by the colour chosen, rings, bridges, the path picked */
  function bimGlOverlay(D){
    var S=A3D_PG.sim,R=bimGlMeasure(),art={},br={},i,n,v,P,pos={};
    if(!S)return D;
    R.blocks.articulation.forEach(function(id){art[id]=1;});
    R.blocks.bridges.forEach(function(b){br[b.a+'|'+b.b]=1;});
    for(i=0;i<S.nodes.length;i++){
      n=S.nodes[i];pos[n.id]=[n.x,n.y];
      if(A3D_GLAB.colour==='zones')D.nodes[i].fill=BIM_GL_ZONES[R.clusters.community[n.id]%BIM_GL_ZONES.length];
      else if(A3D_GLAB.colour==='hubs'){v=R.hubs.max>0?R.hubs.hub[n.id]/R.hubs.max:0;D.nodes[i].fill=BIM_GL_RAMP[Math.min(4,Math.round(v*4))];}
      else if(A3D_GLAB.colour==='depth'){v=R.depth.depth.hasOwnProperty(n.id)?(R.depth.max>0?R.depth.depth[n.id]/R.depth.max:0):null;D.nodes[i].fill=v===null?'#d9d9d9':BIM_GL_RAMP[4-Math.min(4,Math.round(v*4))];}
      D.nodes[i].ring=!!art[n.id];
    }
    for(i=0;i<S.links.length&&i<D.links.length;i++){var a=S.links[i].a,b=S.links[i].b;D.links[i].hl=!!(br[a+'|'+b]||br[b+'|'+a]);}
    P=bimGlPaths()[A3D_GLAB.path];
    if(P)D.path=P.rooms.filter(function(id){return pos.hasOwnProperty(id);}).map(function(id){return pos[id];});
    return D;
  }
  function bimGlUse(id){var m=A3D_PG.model&&A3D_PG.model.meta[String(id).replace(/#\d+$/,'')];return m?m.use+(/#\d+$/.test(id)?' '+id.slice(id.lastIndexOf('#')):''):id;}
  /* ---------- paths: suggested, edited, approved; kept with undo ---------- */
  function bimGlPathEdit(fn){
    var b=bimGlHome(),c=JSON.parse(JSON.stringify(b.progGraph.paths)),err=fn(c);
    if(err){a3dToast(err);return false;}
    pushUndo();b.progGraph.paths=c;saveSoon();bimPgRender();
    return true;
  }
  function bimGlSuggest(start){
    var N=bimGlNet(),p=bimGlSuggestPath(N.ids,N.links,start);
    if(!p){a3dToast('Graph Lab: pick a room to start from');return false;}
    return bimGlPathEdit(function(c){p.name='Suggested from '+bimGlUse(start);c.push(p);A3D_GLAB.path=c.length-1;});
  }
  function bimGlPathAct(a,i,arg){
    return bimGlPathEdit(function(c){
      var p=c[i];
      if(!p)return 'That path is gone';
      if(a==='approve')p.status='approved';
      else if(a==='del'){c.splice(i,1);A3D_GLAB.path=-1;}
      else if(a==='add'){if(!arg)return 'Pick a room to add';p.rooms.push(arg);}
      else if(a==='drop'){if(p.rooms.length<2)return 'A path keeps its first room';p.rooms.pop();}
      else if(a==='freq'){p.freq=arg==='secondary'||arg==='occasional'?arg:'primary';}
      else if(a==='name'){p.name=String(arg||'').slice(0,60)||p.name;}
    });
  }
  /* a use's walk-through setting: open, closed or auto (guessed from its name) */
  function bimGlSetOpen(bid,use,v){
    return bimPgEdit(bid,function(c){var j;for(j=0;j<c.items.length;j++)if(c.items[j].use===use){c.items[j].open=v==='open'||v==='closed'?v:'auto';return;}return 'That use is gone';});
  }
  /* ---------- the tab ---------- */
  function bimGlHtml(){
    var R=bimGlMeasure(),P=bimGlPaths(),N=bimGlNet(),B=bimEnsureBuildings(),n=function(v){return Math.round(v*100)/100;},h,opts;
    bimGlWire();
    if(!A3D_PG.sim){bimPgBuild();R=bimGlMeasure();N=bimGlNet();}   /* after an edit the diagram is built again */
    opts=N.ids.map(function(id){return '<option value="'+bimEsc(id)+'">'+bimEsc(bimGlUse(id))+'</option>';}).join('');
    h='<div class="a3d-pfm-sec">Colour by <select data-gl="colour">'+[['zones','Clusters (zones)'],['hubs','Hub score'],['depth','Depth from the centre'],['groups','Groups']].map(function(o){
      return '<option value="'+o[0]+'"'+(A3D_GLAB.colour===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select> resolution <input data-gl="gamma" value="'+A3D_GLAB.gamma+'" style="width:44px" inputmode="decimal"></div>';
    if(!R.n)return h+'<div class="a3d-fop-note">No programme yet.</div>';
    h+='<div class="a3d-gl-m" data-gl="measures">'+
      '<div>'+R.n+' rooms, '+R.links+' approved links; '+R.clusters.count+' cluster'+(R.clusters.count===1?'':'s')+', modularity '+n(R.clusters.modularity)+'</div>'+
      '<div>Hub: '+(R.hubs.top?bimEsc(bimGlUse(R.hubs.top))+' ('+R.hubs.max+', mean '+n(R.hubs.avg)+')':'none')+'; centre: '+(R.depth.centre?bimEsc(bimGlUse(R.depth.centre)):'none')+', depth mean '+n(R.depth.avg)+', most '+R.depth.max+'</div>'+
      '<div>Articulation rooms (ringed): '+(R.blocks.articulation.length?R.blocks.articulation.map(function(x){return bimEsc(bimGlUse(x));}).join(', '):'none')+
      '; bridges (red): '+(R.blocks.bridges.length?R.blocks.bridges.map(function(b){return bimEsc(bimGlUse(b.a))+' - '+bimEsc(bimGlUse(b.b))+' ('+b.sides.join(' | ')+')';}).join(', '):'none')+'</div>'+
      '<div>Shape: '+R.shape.map(function(s){return bimEsc(s.building)+' '+(s.aspect===null?'-':n(s.aspect)+':1');}).join(', ')+'</div>'+
      '<div>Paths cover '+R.coverage.covered+' of '+R.coverage.total+' rooms'+(R.coverage.missing.length?'; on none: '+R.coverage.missing.slice(0,8).map(function(x){return bimEsc(bimGlUse(x));}).join(', ')+(R.coverage.missing.length>8?' ...':''):'')+'</div></div>';
    h+='<div class="a3d-pfm-sec">Paths: from <select data-gl="start">'+opts+'</select> <button type="button" data-glact="suggest">Suggest a path</button></div>';
    P.forEach(function(p,i){
      h+='<div class="a3d-gl-p'+(A3D_GLAB.path===i?' on':'')+'"><button type="button" data-glact="show:'+i+'">'+(A3D_GLAB.path===i?'Shown':'Show')+'</button> <input data-glp="name:'+i+'" value="'+bimEsc(p.name)+'" style="width:150px"> '+
        '<select data-glp="freq:'+i+'">'+['primary','secondary','occasional'].map(function(f){return '<option'+(p.freq===f?' selected':'')+'>'+f+'</option>';}).join('')+'</select> '+
        (p.status==='suggested'?'<button type="button" data-glact="approve:'+i+'">Approve</button> ':'')+'<button type="button" data-glact="del:'+i+'">Delete</button>'+
        '<div class="a3d-fop-note">'+p.rooms.map(function(x){return bimEsc(bimGlUse(x));}).join(' &gt; ')+'</div>'+
        '<select data-glp="pick:'+i+'">'+opts+'</select> <button type="button" data-glact="add:'+i+'">Add room</button> <button type="button" data-glact="drop:'+i+'">Remove last</button></div>';
    });
    h+='<div class="a3d-pfm-sec">Walk-through rooms</div><div class="a3d-gl-w">';
    B.forEach(function(b){bimIntProgOf(b).items.forEach(function(it){
      var g=bimGlOpenGuess(it.use);
      h+='<label>'+bimEsc(it.use)+' <select data-glo="'+bimEsc(b.id)+'|'+bimEsc(it.use)+'">'+[['auto','auto ('+g+')'],['open','open'],['closed','closed']].map(function(o){
        return '<option value="'+o[0]+'"'+(it.open===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></label>';
    });});
    return h+'</div>';
  }
  function bimGlWire(){
    if(A3D_GLAB.wired)return;
    A3D_GLAB.wired=true;
    document.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('#a3d-pg [data-glact]'):null,a,i,sel;
      if(!b)return;
      a=b.getAttribute('data-glact').split(':');i=parseInt(a[1],10);
      if(a[0]==='suggest'){sel=document.querySelector('#a3d-pg [data-gl="start"]');bimGlSuggest(sel?sel.value:'');}
      else if(a[0]==='show'){A3D_GLAB.path=A3D_GLAB.path===i?-1:i;bimPgRender();}
      else if(a[0]==='add'){sel=document.querySelector('#a3d-pg [data-glp="pick:'+i+'"]');bimGlPathAct('add',i,sel?sel.value:'');}
      else bimGlPathAct(a[0],i);
    });
    document.addEventListener('change',function(ev){
      var t=ev.target,k,v;
      if(!t||!t.closest||!t.closest('#a3d-pg'))return;
      if(t.getAttribute('data-gl')==='colour'){A3D_GLAB.colour=t.value;bimPgDraw();return;}
      if(t.getAttribute('data-gl')==='gamma'){v=parseFloat(t.value);A3D_GLAB.gamma=v>0&&v<=10?v:1;bimPgRender();return;}
      k=t.getAttribute('data-glp');
      if(k&&(k.indexOf('freq:')===0||k.indexOf('name:')===0)){bimGlPathAct(k.split(':')[0],parseInt(k.split(':')[1],10),t.value);return;}
      k=t.getAttribute('data-glo');
      if(k){v=k.indexOf('|');bimGlSetOpen(k.slice(0,v),k.slice(v+1),t.value);}
    });
  }
export {
  A3D_GLAB, bimGlHtml, bimGlMeasure, bimGlOverlay, bimGlPathAct, bimGlPaths, bimGlSetOpen, bimGlSuggest
};
