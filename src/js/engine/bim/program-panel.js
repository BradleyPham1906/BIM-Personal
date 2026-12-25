import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimEnsureBuildings } from './building-site-hierarchy.js';
import { bimIntProgOf } from './interiors-model.js';
import { bimPgCollapse, bimPgNodes, bimPgParamLinks, bimPgSettle, bimPgTick } from './program-graph.js';
import { bimRelMatrix, bimRelTcr, bimRelValue } from './adjacency-score.js';
import { bimPgCsv, bimPgCsvItems, bimPgSvg } from './program-io.js';
import { bimGlHtml, bimGlOverlay } from './program-lab-panel.js';
import { A3D_PLY, bimLyBuild, bimLyDraw, bimLyHtml, bimLyWire } from './program-layout-panel.js';
import { bimEsc } from '../layers/layer-manager.js';
import { saveSoon } from '../core/objects-save.js';
import { bimDesignHtml, bimDesignWire } from '../commands/design-tools.js';
import { bimMgWire } from '../commands/graph-editor.js';
import { bimAdMethod } from './adaptive-plan.js';
import { bimAdMethods, bimAdScore, bimAdWire } from './adaptive-panel.js';
import { bimDsHtml, bimDsWire } from '../site-tools/design-site.js';

  /* ================= __acad3dV234 WO-08: the Programme workspace =================
     docs/work-orders/v234/SPEC.md. Every building's programme (V179's records, kept where they were) as a bubble
     diagram: rooms as bubbles sized by area inside their building's circle, links thicker when stronger, the force
     simulation (program-graph.js) run on animation frames; a bubble dragged is pinned, double-clicked unpinned; the
     layout kept with the project and undone with it (each building's progGraph: positions, pins, weights). Beside it the
     adjacency matrix (strength 1 to 3, edits live), "Close all" for links between buildings, links suggested from
     weighted parameters (approved or rejected one by one), a programme sheet read from CSV, and the diagram written as
     SVG. A node is building id / use; a copy is use #n; a relation joins the first copies of its two uses. */
  var BIM_PG_COLS=['#cfe0ef','#f3d9b1','#d4ead0','#ecd0e3','#e8e4c4','#d0e6e6','#e2d6f0','#f0d4cc'];
  var A3D_PG={open:false,wired:false,tab:'diagram',sim:null,raf:0,ticks:0,close:false,drag:null,view:null,last:null};
  function bimPgGraphOf(b){
    if(!b.progGraph||typeof b.progGraph!=='object')b.progGraph={pos:{},pins:{},weights:{}};
    ['pos','pins','weights'].forEach(function(k){if(!b.progGraph[k]||typeof b.progGraph[k]!=='object')b.progGraph[k]={};});
    return b.progGraph;
  }
  function bimPgColour(g){var h=0,i;g=String(g||'');for(i=0;i<g.length;i++)h=(h*31+g.charCodeAt(i))>>>0;return g?BIM_PG_COLS[h%BIM_PG_COLS.length]:BIM_PG_COLS[0];}
  /* every building's programme as one model: items, relations, the buildings' circles */
  /* a use's building: the one its Building field names, a building of its own when it names one not in the model,
     else the building whose programme it is */
  function bimPgModel(){
    var B=bimEnsureBuildings(),items=[],rels=[],parents={},centers={},saved={},pins={},names={},meta={},tot={},order=[],byName={},x=0,i,j,b,P,G,R,k,g;
    for(i=0;i<B.length;i++)byName[String(B[i].name||'').toLowerCase()]=B[i].id;
    for(i=0;i<B.length;i++){
      b=B[i];P=bimIntProgOf(b);G=b.progGraph||{};
      for(j=0;j<P.items.length;j++){
        var it=P.items[j],a=it.areaMin!==null&&it.areaMax!==null?(it.areaMin+it.areaMax)/2:it.areaMin!==null?it.areaMin:it.areaMax!==null?it.areaMax:10;
        g=it.building?(byName[it.building.toLowerCase()]||'name:'+it.building):b.id;
        if(!tot.hasOwnProperty(g)){tot[g]=0;order.push(g);names[g]=g.indexOf('name:')===0?g.slice(5):null;}
        tot[g]+=(a>0?a:10)*it.count;
        items.push({id:b.id+'/'+it.use,count:it.count,areaMin:it.areaMin,areaMax:it.areaMax,building:g,params:it.params});
        meta[b.id+'/'+it.use]={use:it.use,group:it.group,building:g,owner:b.id};
      }
      for(j=0;j<P.relations.length;j++)rels.push({a:b.id+'/'+P.relations[j].a,b:b.id+'/'+P.relations[j].b,strength:P.relations[j].strength,status:P.relations[j].status,bid:b.id,ix:j});
      for(k in (G.pos||{}))if(G.pos.hasOwnProperty(k))saved[k]=G.pos[k];
      for(k in (G.pins||{}))if(G.pins.hasOwnProperty(k))pins[k]=G.pins[k];
    }
    for(i=0;i<B.length;i++)if(names.hasOwnProperty(B[i].id))names[B[i].id]=B[i].name||B[i].id;
    for(i=0;i<order.length;i++){g=order[i];R=Math.sqrt(tot[g]/Math.PI)*1.6+2;x+=R;parents[g]={cx:x,cy:0,R:R};centers[g]=[x,0];x+=R+4;}
    return {items:items,rels:rels,parents:parents,centers:centers,saved:saved,pins:pins,names:names,meta:meta};
  }
  function bimPgOwner(id){var c=String(id).indexOf('/');return bimEnsureBuildings().filter(function(b){return b.id===String(id).slice(0,c);})[0]||null;}
  /* the first copy of an item: its own id, or id #1 */
  function bimPgFirst(N,id){var i;for(i=0;i<N.length;i++)if(N[i].id===id||N[i].id===id+'#1')return N[i].id;return null;}
  function bimPgBuild(){
    var M=bimPgModel(),N=bimPgNodes(M.items,{centers:M.centers,saved:M.saved,pins:M.pins}),L=[],i,a,b;
    for(i=0;i<M.rels.length;i++){
      if(M.rels[i].status==='rejected')continue;
      a=bimPgFirst(N,M.rels[i].a);b=bimPgFirst(N,M.rels[i].b);
      if(a&&b)L.push({a:a,b:b,strength:M.rels[i].strength,suggested:M.rels[i].status==='suggested'});
    }
    A3D_PG.model=M;
    A3D_PG.sim={nodes:N,links:L,parents:M.parents,opts:{},alpha:1};
    return A3D_PG.sim;
  }
  function bimPgStop(){if(A3D_PG.raf){cancelAnimationFrame(A3D_PG.raf);A3D_PG.raf=0;}}
  /* run the simulation on animation frames, the same tick as bimPgSettle, until it settles */
  function bimPgRun(alpha){
    bimPgStop();
    if(!A3D_PG.sim)bimPgBuild();
    A3D_PG.sim.alpha=alpha>0?alpha:1;A3D_PG.ticks=0;
    function frame(){
      var k;
      A3D_PG.raf=0;
      for(k=0;k<4&&A3D_PG.sim.alpha>=0.001&&A3D_PG.ticks<300;k++){A3D_PG.sim=bimPgTick(A3D_PG.sim);A3D_PG.ticks++;}
      bimPgDraw();
      if(A3D_PG.open&&A3D_PG.sim.alpha>=0.001&&A3D_PG.ticks<300)A3D_PG.raf=requestAnimationFrame(frame);
    }
    A3D_PG.raf=requestAnimationFrame(frame);
  }
  function bimPgSettleNow(){bimPgStop();if(!A3D_PG.sim)bimPgBuild();var r=bimPgSettle(A3D_PG.sim,300);A3D_PG.sim=r.sim;A3D_PG.ticks=r.ticks;bimPgDraw();return {ticks:r.ticks,settled:r.settled};}
  /* the layout kept: each building's positions, with undo */
  function bimPgKeep(){
    var B=bimEnsureBuildings(),S=A3D_PG.sim,i,n,o;
    if(!S)return false;
    pushUndo();
    for(i=0;i<B.length;i++)bimPgGraphOf(B[i]).pos={};
    for(i=0;i<S.nodes.length;i++){n=S.nodes[i];o=bimPgOwner(n.id);if(o)bimPgGraphOf(o).pos[n.id]=[Math.round(n.x*1000)/1000,Math.round(n.y*1000)/1000];}
    saveSoon();a3dToast('Programme: the layout is kept');
    return true;
  }
  function bimPgPin(id,p){
    var S=A3D_PG.sim,n=S&&S.nodes.filter(function(x){return x.id===id;})[0],b;
    if(!n)return false;
    b=bimPgOwner(id);
    if(!b)return false;
    pushUndo();
    if(p){bimPgGraphOf(b).pins[id]=[p[0],p[1]];n.fx=p[0];n.fy=p[1];n.x=p[0];n.y=p[1];}
    else{delete bimPgGraphOf(b).pins[id];n.fx=null;n.fy=null;}
    saveSoon();bimPgRun(0.3);
    return true;
  }
  /* ---------- the programme edited from the matrix and the suggestions ---------- */
  function bimPgEdit(bid,fn){   /* __acad3dV235: Graph Lab edits the programme through it too */
    var b=bimEnsureBuildings().filter(function(x){return x.id===bid;})[0],c,err;
    if(!b)return false;
    c=JSON.parse(JSON.stringify(bimIntProgOf(b)));
    err=fn(c);
    if(err){a3dToast(err);return false;}
    pushUndo();b.programme=bimIntProgOf({programme:c});saveSoon();
    A3D_PG.sim=null;bimPgRender();bimPgRun(0.3);
    return true;
  }
  function bimPgRelIx(c,a,b){var i;for(i=0;i<c.relations.length;i++){var r=c.relations[i];if((r.a===a&&r.b===b)||(r.a===b&&r.b===a))return i;}return -1;}
  /* a matrix cell: strength 1 to 3, or none */
  function bimPgSetCell(bid,a,b,s){
    return bimPgEdit(bid,function(c){
      var ix=bimPgRelIx(c,a,b);
      if(a===b)return 'A use is not related to itself';
      if(!s){if(ix>=0)c.relations.splice(ix,1);return;}
      if(ix<0){ix=c.relations.length;c.relations.push({a:a,b:b,rel:'next'});}
      c.relations[ix].kind=s==='A'?'required':s==='X'?'forbidden':'desired';
      c.relations[ix].strength=typeof s==='number'?s:1;
      c.relations[ix].status='approved';
    });
  }
  function bimPgSetWeight(bid,k,v){
    var b=bimEnsureBuildings().filter(function(x){return x.id===bid;})[0],w=parseFloat(v);
    if(!b)return false;
    pushUndo();bimPgGraphOf(b).weights[k]=isFinite(w)&&w>0?w:0;saveSoon();
    return true;
  }
  /* links suggested from the building's weighted parameters, written as suggested; pairs already related are left */
  function bimPgSuggest(bid){
    var b=bimEnsureBuildings().filter(function(x){return x.id===bid;})[0],P,W,L,n=0;
    if(!b)return 0;
    P=bimIntProgOf(b);W=bimPgGraphOf(b).weights;
    if(!Object.keys(W).some(function(k){return W[k]>0;}))P.items.forEach(function(it){var k;for(k in it.params)if(it.params.hasOwnProperty(k))W[k]=1;});
    L=bimPgParamLinks(P.items.map(function(it){return {id:it.use,params:it.params};}),W);
    bimPgEdit(bid,function(c){
      L.forEach(function(l){if(bimPgRelIx(c,l.a,l.b)<0){c.relations.push(l);n++;}});
      if(!n)return 'No new links: every pair the parameters suggest is related already';
    });
    return n;
  }
  function bimPgDecide(bid,ix,st){
    return bimPgEdit(bid,function(c){if(!c.relations[ix])return 'That link is gone';c.relations[ix].status=st;});
  }
  /* a programme sheet, CSV: its rows added to the active building's programme, or the use's row updated */
  function bimPgImportCsv(text){
    var r=bimPgCsvItems(bimPgCsv(text)),bid=A3D.activeBuilding||bimEnsureBuildings()[0].id,n=0;
    if(!r.items.length){a3dToast('Programme: nothing to read'+(r.skipped.length?' ('+r.skipped[0].why+')':''));return {added:0,skipped:r.skipped};}
    bimPgEdit(bid,function(c){
      r.items.forEach(function(it){
        var j,ix=-1;
        for(j=0;j<c.items.length;j++)if(c.items[j].use===it.use)ix=j;
        if(ix<0){it.id='prg-'+Date.now().toString(36)+'-'+(A3D.seq++);c.items.push(it);}
        else{var k;for(k in it)if(it.hasOwnProperty(k)&&k!=='params')c.items[ix][k]=it[k];for(k in it.params)if(it.params.hasOwnProperty(k))c.items[ix].params[k]=it.params[k];}
        n++;
      });
    });
    a3dToast('Programme: '+n+' use'+(n===1?'':'s')+' read'+(r.skipped.length?', '+r.skipped.length+' row'+(r.skipped.length===1?'':'s')+' left out':''));
    return {added:n,skipped:r.skipped,params:r.params};
  }
  /* ---------- the diagram ---------- */
  function bimPgPicture(){
    var S=A3D_PG.sim,M=A3D_PG.model,by={},i,P=[],L=[],N=[],k,C;
    if(!S)return {parents:[],links:[],nodes:[]};
    for(i=0;i<S.nodes.length;i++)by[S.nodes[i].id]=S.nodes[i];
    for(k in M.parents)if(M.parents.hasOwnProperty(k))P.push({name:M.names[k],cx:M.parents[k].cx,cy:M.parents[k].cy,R:M.parents[k].R});
    if(A3D_PG.close){
      var bo={};S.nodes.forEach(function(n){bo[n.id]=n.building;});
      C=bimPgCollapse(S.links.map(function(l){return {a:l.a,b:l.b,strength:l.strength};}),bo);
      for(i=0;i<C.length;i++)L.push({a:[M.parents[C[i].a].cx,M.parents[C[i].a].cy],b:[M.parents[C[i].b].cx,M.parents[C[i].b].cy],strength:C[i].strength,label:C[i].count+' link'+(C[i].count===1?'':'s')});
    }else for(i=0;i<S.links.length;i++)L.push({a:[by[S.links[i].a].x,by[S.links[i].a].y],b:[by[S.links[i].b].x,by[S.links[i].b].y],strength:S.links[i].strength,suggested:S.links[i].suggested});
    for(i=0;i<S.nodes.length;i++){
      var n=S.nodes[i],m=M.meta[n.item]||{};
      N.push({label:(m.use||n.item)+(n.id!==n.item?' '+n.id.slice(n.item.length):''),x:n.x,y:n.y,r:n.r,fill:bimPgColour(m.group),pinned:n.fx!==null});
    }
    var D={parents:P,links:L,nodes:N};
    if(A3D_PG.tab==='lab'&&!A3D_PG.close)bimGlOverlay(D);   /* __acad3dV235: the measures, clusters and the path picked */
    return D;
  }
  function bimPgDraw(){
    var cv=document.querySelector('#a3d-pg canvas[data-pgcv]'),g,D,lo=[Infinity,Infinity],hi=[-Infinity,-Infinity],i,s,W,H,X,Y;
    if(!cv)return 0;
    g=cv.getContext('2d');W=cv.width;H=cv.height;D=bimPgPicture();
    g.fillStyle='#ffffff';g.fillRect(0,0,W,H);
    D.parents.forEach(function(p){lo[0]=Math.min(lo[0],p.cx-p.R);lo[1]=Math.min(lo[1],p.cy-p.R);hi[0]=Math.max(hi[0],p.cx+p.R);hi[1]=Math.max(hi[1],p.cy+p.R);});
    D.nodes.forEach(function(n){lo[0]=Math.min(lo[0],n.x-n.r);lo[1]=Math.min(lo[1],n.y-n.r);hi[0]=Math.max(hi[0],n.x+n.r);hi[1]=Math.max(hi[1],n.y+n.r);});
    if(!isFinite(lo[0])){g.fillStyle='#3a4550';g.font='13px sans-serif';g.fillText('No programme yet: add uses in Properties, Programme, or read a CSV sheet',12,24);A3D_PG.view=null;return 0;}
    s=Math.min((W-24)/Math.max(1,hi[0]-lo[0]),(H-36)/Math.max(1,hi[1]-lo[1]));
    A3D_PG.view={s:s,ox:12-lo[0]*s+((W-24)-(hi[0]-lo[0])*s)/2,oy:24-lo[1]*s+((H-36)-(hi[1]-lo[1])*s)/2};
    X=function(x){return A3D_PG.view.ox+x*s;};Y=function(y){return A3D_PG.view.oy+y*s;};
    g.font='12px sans-serif';g.textAlign='center';
    D.parents.forEach(function(p){g.setLineDash([6,4]);g.strokeStyle='#8a96a3';g.beginPath();g.arc(X(p.cx),Y(p.cy),p.R*s,0,Math.PI*2);g.stroke();g.setLineDash([]);g.fillStyle='#3a4550';g.fillText(p.name,X(p.cx),Y(p.cy-p.R)-4);});
    D.links.forEach(function(l){g.strokeStyle=l.hl?'#c0392b':'#4a6378';g.lineWidth={1:4,2:2.5,3:1.2}[l.strength]||2;g.setLineDash(l.suggested?[5,4]:[]);g.beginPath();g.moveTo(X(l.a[0]),Y(l.a[1]));g.lineTo(X(l.b[0]),Y(l.b[1]));g.stroke();
      if(l.label){g.fillStyle='#1d2a36';g.fillText(l.label,(X(l.a[0])+X(l.b[0]))/2,(Y(l.a[1])+Y(l.b[1]))/2-4);}});
    g.setLineDash([]);g.lineWidth=1;
    if(D.path&&D.path.length>1){g.strokeStyle='rgba(230,120,20,0.9)';g.lineWidth=3;g.beginPath();D.path.forEach(function(p,k){if(k)g.lineTo(X(p[0]),Y(p[1]));else g.moveTo(X(p[0]),Y(p[1]));});g.stroke();g.lineWidth=1;}
    for(i=0;i<D.nodes.length;i++){var n=D.nodes[i];g.fillStyle=n.fill;g.strokeStyle=n.ring?'#c0392b':n.pinned?'#1d2a36':'#5d7389';g.lineWidth=n.ring?3:n.pinned?2:1;g.beginPath();g.arc(X(n.x),Y(n.y),Math.max(2,n.r*s),0,Math.PI*2);g.fill();g.stroke();g.fillStyle='#1d2a36';g.fillText(n.label,X(n.x),Y(n.y)+4);}
    g.lineWidth=1;
    return D.nodes.length;
  }
  function bimPgSvgOut(){return bimPgSvg(bimPgPicture(),12);}
  function bimPgDownload(){
    var s=bimPgSvgOut(),a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'}));a.download='programme-bubbles.svg';
    document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.parentNode.removeChild(a);},500);
    return s.length;
  }
  /* the node under a canvas point */
  function bimPgHit(x,y){
    var V=A3D_PG.view,S=A3D_PG.sim,i,n,best=null,bd=Infinity,d;
    if(!V||!S)return null;
    for(i=0;i<S.nodes.length;i++){n=S.nodes[i];d=Math.hypot(V.ox+n.x*V.s-x,V.oy+n.y*V.s-y);if(d<=Math.max(8,n.r*V.s)&&d<bd){bd=d;best=n;}}
    return best;
  }
  /* ---------- the panel: the diagram, the matrix, the links ---------- */
  function bimPgBid(){var B=bimEnsureBuildings(),a=A3D.activeBuilding;return B.some(function(b){return b.id===a;})?a:B[0].id;}
  function bimPgMatrixHtml(bid){
    var b=bimEnsureBuildings().filter(function(x){return x.id===bid;})[0],P=bimIntProgOf(b),U=P.items.map(function(i){return i.use;}),h,i,j,ix,r,o;
    if(U.length<2)return '<div class="a3d-fop-note">The matrix needs two uses in '+bimEsc(b.name||b.id)+'\'s programme.</div>';
    var method=bimAdMethod(b),M=bimRelMatrix(U,P.relations),totals=bimRelTcr(M,method);
    var current=bimLyBuild(bid);
    h=bimAdMethods(method)+(current.error?'':'<div class="a3d-ly-s">'+bimAdScore(current)+'</div>')+'<div class="a3d-pg-mx"><table><tr><th>Use</th><th title="Total closeness rating">TCR</th>'+U.map(function(u,k){return '<th title="'+bimEsc(u)+'">'+(k+1)+'</th>';}).join('')+'</tr>';
    for(i=0;i<U.length;i++){
      h+='<tr><th class="l">'+(i+1)+' '+bimEsc(U[i])+'</th><td>'+totals[i]+'</td>';
      for(j=0;j<U.length;j++){
        if(i===j){h+='<td class="x"></td>';continue;}
        ix=-1;for(o=0;o<P.relations.length;o++){r=P.relations[o];if((r.a===U[i]&&r.b===U[j])||(r.a===U[j]&&r.b===U[i]))ix=o;}
        r=ix>=0&&P.relations[ix].status!=='rejected'?P.relations[ix]:null;
        h+='<td class="s'+(r?r.strength:0)+(r&&r.status==='suggested'?' sg':'')+'"><select data-pgm="'+i+'|'+j+'" aria-label="'+bimEsc(U[i]+' and '+U[j])+'">'+
          ['U','A','E','I','O','X'].map(function(v){return '<option value="'+({U:'',E:'1',I:'2',O:'3'}[v]|| (v==='U'?'':v))+'"'+(M[i][j]===v?' selected':'')+'>'+v+' '+bimRelValue(v,method)+'</option>';}).join('')+'</select></td>';
      }
      h+='</tr>';
    }
    return h+'</table></div><div class="a3d-fop-note">A required, E / I / O desired from strongest to weakest, U unrelated, X forbidden. Dashed cells are suggestions.</div>';
  }
  function bimPgLinksHtml(bid){
    var b=bimEnsureBuildings().filter(function(x){return x.id===bid;})[0],P=bimIntProgOf(b),W=bimPgGraphOf(b).weights,K={},h='',i,r,n=0;
    P.items.forEach(function(it){var k;for(k in it.params)if(it.params.hasOwnProperty(k))K[k]=1;});
    K=Object.keys(K).sort();
    if(!K.length)h+='<div class="a3d-fop-note">No parameters yet: give the uses numbers (privacy, noise, daylight ...) in a CSV sheet\'s extra columns.</div>';
    else h+='<div class="a3d-pfm-sec">Weights: '+K.map(function(k){return bimEsc(k)+' <input data-pgw="'+bimEsc(k)+'" value="'+(W.hasOwnProperty(k)?W[k]:1)+'" style="width:40px" inputmode="decimal">';}).join(' ')+
      ' <button type="button" data-pgact="suggest">Suggest links</button></div>';
    for(i=0;i<P.relations.length;i++){
      r=P.relations[i];if(r.status!=='suggested')continue;n++;
      h+='<div class="a3d-pg-sg">'+bimEsc(r.a)+' and '+bimEsc(r.b)+', strength '+r.strength+(r.reason?' ('+bimEsc(r.reason)+')':'')+
        ' <button type="button" data-pgact="approve:'+i+'">Approve</button> <button type="button" data-pgact="reject:'+i+'">Reject</button></div>';
    }
    if(!n)h+='<div class="a3d-fop-note">No suggestions waiting.</div>';
    return h;
  }
  function bimPgRender(){
    var d=document.getElementById('a3d-pg'),bid,B,h;
    if(!A3D_PG.open){if(d)d.parentNode.removeChild(d);bimPgStop();return;}
    if(!d){d=document.createElement('div');d.id='a3d-pg';d.className='a3d-fop a3d-pfm a3d-pg';d.setAttribute('role','dialog');d.setAttribute('aria-label','Programme');document.body.appendChild(d);}
    bid=bimPgBid();B=bimEnsureBuildings();
    h='<div class="a3d-fop-h"><b>Programme</b><span>bubbles, matrix, links</span><button type="button" data-pgact="close">Close</button></div>'+
      '<div class="a3d-pg-tabs" role="tablist">'+[['diagram','Bubble diagram'],['matrix','Adjacency matrix'],['links','Links from parameters'],['lab','Graph Lab'],['layout','Layout'],['tools','Design tools'],['model','Model graph'],['site','Site']].map(function(t){
        return '<button type="button" role="tab" aria-selected="'+(A3D_PG.tab===t[0])+'" class="'+(A3D_PG.tab===t[0]?'on':'')+'" data-pgact="tab:'+t[0]+'">'+t[1]+'</button>';}).join('')+'</div>';
    if(A3D_PG.tab==='model')h+='<section class="ad-box mg-panel"></section>';
    else if(A3D_PG.tab==='tools')h+=bimDesignHtml();
    else if(A3D_PG.tab==='site')h+=bimDsHtml();
    else if(A3D_PG.tab==='layout')h+=bimLyHtml();   /* __acad3dV236: the Layout view */
    else if(A3D_PG.tab==='lab')h+='<canvas data-pgcv width="560" height="400"></canvas>'+bimGlHtml();   /* __acad3dV235: Graph Lab */
    else if(A3D_PG.tab==='diagram')h+='<canvas data-pgcv width="560" height="400"></canvas>'+
      '<div class="a3d-pfm-sec"><button type="button" data-pgact="run">Arrange</button> <button type="button" data-pgact="keep">Keep layout</button> '+
      '<button type="button" data-pgact="closeall" aria-pressed="'+A3D_PG.close+'">'+(A3D_PG.close?'Open all':'Close all')+'</button> <button type="button" data-pgact="svg">SVG</button> '+
      '<label class="a3d-pg-file">Read CSV <input type="file" accept=".csv,text/csv" data-pgcsv></label></div>'+
      '<div class="a3d-fop-note">Drag a bubble to pin it; double-click it to let it go. A pin and a kept layout are saved with the project.</div>';
    else{
      h+='<div class="a3d-pfm-sec">Building <select data-pgb>'+B.map(function(b){return '<option value="'+bimEsc(b.id)+'"'+(b.id===bid?' selected':'')+'>'+bimEsc(b.name||b.id)+'</option>';}).join('')+'</select></div>';
      h+=A3D_PG.tab==='matrix'?bimPgMatrixHtml(bid):bimPgLinksHtml(bid);
    }
    d.innerHTML=h;
    bimDesignWire(d,bid);
    if(A3D_PG.tab==='model')bimMgWire(d.querySelector('.mg-panel'),bid);
    if(A3D_PG.tab==='site')bimDsWire(d);
    if(A3D_PG.tab==='diagram'||A3D_PG.tab==='lab')bimPgDraw();
    if(A3D_PG.tab==='layout'){bimLyWire();bimLyDraw();bimAdWire(d,A3D_PLY.plan);}
  }
  function bimPgOpen(){A3D_PG.open=true;bimPgWire();A3D_PG.sim=null;bimPgBuild();bimPgRender();bimPgRun(1);return true;}
  function bimPgClose(){A3D_PG.open=false;bimPgRender();}
  function bimPgCanvasPt(ev,cv){var r=cv.getBoundingClientRect();return [(ev.clientX-r.left)*cv.width/r.width,(ev.clientY-r.top)*cv.height/r.height];}
  function bimPgWire(){
    if(A3D_PG.wired)return;
    A3D_PG.wired=true;
    document.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('#a3d-pg button'):null,a,bid=bimPgBid();
      if(!b)return;
      a=b.getAttribute('data-pgact')||'';
      if(a==='close')bimPgClose();
      else if(a.indexOf('tab:')===0){A3D_PG.tab=a.slice(4);bimPgRender();}
      else if(a==='run'){A3D_PG.sim=null;bimPgBuild();bimPgRun(1);}
      else if(a==='keep')bimPgKeep();
      else if(a==='closeall'){A3D_PG.close=!A3D_PG.close;bimPgRender();}
      else if(a==='svg')bimPgDownload();
      else if(a==='suggest')bimPgSuggest(bid);
      else if(a.indexOf('approve:')===0)bimPgDecide(bid,parseInt(a.slice(8),10),'approved');
      else if(a.indexOf('reject:')===0)bimPgDecide(bid,parseInt(a.slice(7),10),'rejected');
    });
    document.addEventListener('change',function(ev){
      var t=ev.target,bid=bimPgBid(),U,k;
      if(!t||!t.closest||!t.closest('#a3d-pg'))return;
      if(t.hasAttribute('data-pgb')){A3D.activeBuilding=t.value;bimPgRender();return;}
      if(t.hasAttribute('data-pgm')){
        U=bimIntProgOf(bimEnsureBuildings().filter(function(x){return x.id===bid;})[0]).items.map(function(i){return i.use;});
        k=t.getAttribute('data-pgm').split('|');
        bimPgSetCell(bid,U[+k[0]],U[+k[1]],t.value==='A'||t.value==='X'?t.value:+t.value);return;
      }
      if(t.hasAttribute('data-pgw')){bimPgSetWeight(bid,t.getAttribute('data-pgw'),t.value);return;}
      if(t.hasAttribute('data-pgcsv')&&t.files&&t.files[0]){
        var fr=new FileReader();fr.onload=function(){bimPgImportCsv(String(fr.result||''));};
        fr.onerror=function(){console.warn('[BIM] Programme: the CSV could not be read',fr.error);a3dToast('Programme: the CSV could not be read');};
        fr.readAsText(t.files[0]);
      }
    });
    document.addEventListener('pointerdown',function(ev){
      var cv=ev.target&&ev.target.closest?ev.target.closest('#a3d-pg canvas[data-pgcv]'):null,p,n;
      if(!cv)return;
      p=bimPgCanvasPt(ev,cv);n=bimPgHit(p[0],p[1]);
      if(!n)return;
      A3D_PG.drag={id:n.id,cv:cv,moved:false};
      try{cv.setPointerCapture(ev.pointerId);}catch(eC){}
      ev.preventDefault();
    });
    document.addEventListener('pointermove',function(ev){
      var D=A3D_PG.drag,p,V=A3D_PG.view,n;
      if(!D||!V)return;
      p=bimPgCanvasPt(ev,D.cv);n=A3D_PG.sim.nodes.filter(function(x){return x.id===D.id;})[0];
      if(!n)return;
      D.moved=true;n.fx=n.x=(p[0]-V.ox)/V.s;n.fy=n.y=(p[1]-V.oy)/V.s;
      if(!A3D_PG.raf)bimPgRun(0.3);
    });
    document.addEventListener('pointerup',function(){
      var D=A3D_PG.drag,n;
      A3D_PG.drag=null;
      if(!D||!D.moved)return;
      n=A3D_PG.sim.nodes.filter(function(x){return x.id===D.id;})[0];
      if(n)bimPgPin(n.id,[n.x,n.y]);
    });
    document.addEventListener('dblclick',function(ev){
      var cv=ev.target&&ev.target.closest?ev.target.closest('#a3d-pg canvas[data-pgcv]'):null,p,n;
      if(!cv)return;
      p=bimPgCanvasPt(ev,cv);n=bimPgHit(p[0],p[1]);
      if(n&&n.fx!==null)bimPgPin(n.id,null);
    });
  }
  function bimPgCommand(){return bimPgOpen();}
export {
  A3D_PG, bimPgBid, bimPgBuild, bimPgClose, bimPgCommand, bimPgDecide, bimPgDraw, bimPgEdit, bimPgGraphOf,
  bimPgImportCsv, bimPgKeep, bimPgModel, bimPgOpen, bimPgPicture, bimPgPin, bimPgRender, bimPgSetCell,
  bimPgSetWeight, bimPgSettleNow, bimPgSuggest, bimPgSvgOut
};
