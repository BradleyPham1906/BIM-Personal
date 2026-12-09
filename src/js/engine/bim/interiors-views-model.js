import { A3D, el } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimObjOffset } from '../drawing/plan-mode-sketch.js';
import { bimGetActiveLevel } from './levels-walls-floors.js';
import { bimSegNormal } from './section-profiles.js';
import { bimAlignOffsets } from './footings.js';
import { bimIsoArea, bimIsoWindows, bimIsovist } from './interiors-views.js';
import { bimLayerShown } from '../layers/layer-rules.js';
import { bimEsc } from '../layers/layer-manager.js';
import { toScreen } from '../io/import-entry.js';
import { paint } from '../map/terrain-3d.js';
import { bimRayPlane } from '../gizmo/transform-gizmo.js';
import { cvXY } from '../sheets/presentation-panel.js';

  /* ================= __acad3dV182: Interiors I4, sightlines on the plan (WO-06) =================
     docs/work-orders/v182/SPEC.md. Sightlines (Room and Area): click a point in a room; what can be seen from it at the eye
     height (1.2 m seated by default, set in the tool's chip) is drawn as its isovist with its area, and each window says
     how much of it is seen. Obstructions are the walls and columns cut at the eye height; an opening that spans the eye
     height is a gap in its wall, and a window is also a target. Geometry, not daylight: daylight stays Ladybug's (V172c).
     360 rays, 5 samples a window, 50 m at most. Nothing is saved: the view is a reading of the model as it is. */
  var A3D_ISO={on:false,eye:1.2,last:null,wired:false};
  var BIM_ISO_RAYS=360,BIM_ISO_MAXR=50,BIM_ISO_SAMPLES=5;
  /* a segment with the parts [s0, s1] (fractions along it) taken out: the pieces left, [[x,z],[x,z]]. Pure. */
  function bimIsoCutEdge(a,b,gaps){
    var G=(gaps||[]).map(function(g){return [Math.max(0,Math.min(g[0],g[1])),Math.min(1,Math.max(g[0],g[1]))];})
      .filter(function(g){return g[1]>g[0];}).sort(function(x,y){return x[0]-y[0];}),out=[],s=0,i;
    function at(t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
    for(i=0;i<G.length;i++){
      if(G[i][0]>s+1e-9)out.push([at(s),at(G[i][0])]);
      if(G[i][1]>s)s=G[i][1];
    }
    if(s<1-1e-9)out.push([at(s),at(1)]);
    return out;
  }
  /* the obstructions and windows at eye height eyeY: {segs, windows: [{id, name, a, b}], walls: count cut} */
  function bimIsoScene(eyeY){
    var segs=[],windows=[],walls=0,ops=[],i,j,k,o,cl,n,np,off,q,t,a,b,nr,L,gaps,c,s,d,hw,base,top,mid,sp,w,dd,cs,sn;
    for(i=0;i<A3D.objs.length;i++){
      o=A3D.objs[i];
      if(o&&o.t==='opening'&&o.bim&&(o.bim.type==='window'||o.bim.type==='door')&&o.bim.hostWallId&&o.bim.center)ops.push(o);
    }
    for(i=0;i<A3D.objs.length;i++){
      o=A3D.objs[i];
      if(!o||o.t!=='solid'||!o.bim||!bimLayerShown(o))continue;
      q=bimObjOffset(o);
      if(o.bim.type==='column'&&o.bim.center){
        base=(o.bim.baseY||0)+q[1];top=base+(o.bim.height||3);
        if(eyeY<base||eyeY>top)continue;
        w=(o.bim.width||0.3)/2;dd=(o.bim.depth||o.bim.width||0.3)/2;cs=Math.cos(o.bim.rotation||0);sn=Math.sin(o.bim.rotation||0);
        c=[o.bim.center[0]+q[0],o.bim.center[1]+q[2]];
        var P=[[-w,-dd],[w,-dd],[w,dd],[-w,dd]].map(function(v){return [c[0]+v[0]*cs-v[1]*sn,c[1]+v[0]*sn+v[1]*cs];});
        for(k=0;k<4;k++)segs.push([P[k],P[(k+1)%4]]);
        continue;
      }
      if(o.bim.type!=='wall'||!o.bim.centerline||o.bim.centerline.length<2)continue;
      base=(o.bim.baseY||0)+q[1];top=base+(o.bim.height||3);
      if(eyeY<base||eyeY>top)continue;
      walls++;
      cl=o.bim.centerline;n=cl.length;np=o.bim.closed?n:n-1;t=o.bim.thickness||0.2;off=bimAlignOffsets(t,o.bim.align);
      for(j=0;j<np;j++){
        a=[cl[j][0]+q[0],cl[j][1]+q[2]];b=[cl[(j+1)%n][0]+q[0],cl[(j+1)%n][1]+q[2]];
        nr=bimSegNormal(cl[j],cl[(j+1)%n]);L=Math.hypot(b[0]-a[0],b[1]-a[1]);
        if(L<1e-9)continue;
        gaps=[];
        for(k=0;k<ops.length;k++){
          sp=ops[k].bim;
          if(sp.hostWallId!==o.id)continue;
          if(eyeY<base+(sp.sillHeight||0)||eyeY>base+(sp.sillHeight||0)+(sp.height||0))continue;
          c=[sp.center[0]+q[0],sp.center[1]+q[2]];
          s=((c[0]-a[0])*(b[0]-a[0])+(c[1]-a[1])*(b[1]-a[1]))/(L*L);
          d=Math.abs((c[0]-a[0])*nr[0]+(c[1]-a[1])*nr[1]);
          if(s<-1e-6||s>1+1e-6||d>t+0.05)continue;
          hw=(sp.width||0)/2/L;
          gaps.push([s-hw,s+hw]);
          if(sp.type==='window'){
            mid=(off.dLeft-off.dRight)/2;
            windows.push({id:ops[k].id,name:ops[k].name,
              a:[a[0]+(b[0]-a[0])*(s-hw)+nr[0]*mid,a[1]+(b[1]-a[1])*(s-hw)+nr[1]*mid],
              b:[a[0]+(b[0]-a[0])*(s+hw)+nr[0]*mid,a[1]+(b[1]-a[1])*(s+hw)+nr[1]*mid]});
          }
        }
        var aL=[a[0]+nr[0]*off.dLeft,a[1]+nr[1]*off.dLeft],bL=[b[0]+nr[0]*off.dLeft,b[1]+nr[1]*off.dLeft],
          aR=[a[0]-nr[0]*off.dRight,a[1]-nr[1]*off.dRight],bR=[b[0]-nr[0]*off.dRight,b[1]-nr[1]*off.dRight];
        segs=segs.concat(bimIsoCutEdge(aL,bL,gaps),bimIsoCutEdge(aR,bR,gaps));
        if(!o.bim.closed&&j===0)segs.push([aL,aR]);
        if(!o.bim.closed&&j===np-1)segs.push([bL,bR]);
      }
    }
    return {segs:segs,windows:windows,walls:walls};
  }
  /* the view from plan point p on the active level: {p, y, eyeY, poly, area, windows: [{id, name, fraction}], walls} */
  function bimIsoAt(p){
    var lv=bimGetActiveLevel(),y=lv.elev||0,eyeY=y+A3D_ISO.eye,S=bimIsoScene(eyeY),poly=bimIsovist(p,S.segs,BIM_ISO_RAYS,BIM_ISO_MAXR),
      F=bimIsoWindows(p,S.windows,S.segs,BIM_ISO_SAMPLES),i;
    for(i=0;i<F.length;i++){F[i].name=S.windows[i].name;F[i].a=S.windows[i].a;F[i].b=S.windows[i].b;}
    return {p:p.slice(),y:y,eyeY:eyeY,poly:poly,area:bimIsoArea(poly),windows:F,walls:S.walls};
  }
  function bimIsoStart(){
    A3D_ISO.on=true;bimIsoWire();bimIsoChip();
    a3dToast('Sightlines: click a point in a room (Esc to stop). Geometry, not daylight');
    return true;
  }
  function bimIsoStop(){
    var was=A3D_ISO.on||!!A3D_ISO.last;
    A3D_ISO.on=false;A3D_ISO.last=null;bimIsoChip();paint();
    return was;
  }
  function bimIsoRun(p){
    try{A3D_ISO.last=bimIsoAt(p);}
    catch(eI){console.warn('[BIM] Sightlines could not be worked out',eI);a3dToast('Sightlines failed: see the console');A3D_ISO.last=null;}
    bimIsoChip();paint();
    return A3D_ISO.last;
  }
  function bimIsoClick(x,y){
    var lv=bimGetActiveLevel(),pt=bimRayPlane(x,y,[0,lv.elev||0,0],[0,1,0],0.02);
    if(!pt){a3dToast('Nothing there: click on the plan');return null;}
    return bimIsoRun([pt[0],pt[2]]);
  }
  function bimIsoSetEye(v){
    v=+v;
    if(!isFinite(v)||v<0.3||v>3){a3dToast('Eye height is between 0.3 and 3 m');return false;}
    A3D_ISO.eye=v;
    if(A3D_ISO.last)bimIsoRun(A3D_ISO.last.p);
    return true;
  }
  /* the chip: its eye height, the area seen, each window's share, and that it is geometry, not daylight */
  function bimIsoChip(){
    var R=A3D_ISO.last,el2=document.getElementById('a3d-iso'),h,i;
    if(!A3D_ISO.on&&!R){if(el2)el2.parentNode.removeChild(el2);return;}
    if(!el2){el2=document.createElement('div');el2.id='a3d-iso';el2.className='a3d-iso';el2.setAttribute('role','status');document.body.appendChild(el2);}
    h='<div class="a3d-iso-h"><b>Sightlines</b> <span class="a3d-iso-k">geometry, not daylight</span>'+
      '<button type="button" data-isoact="close" aria-label="Close sightlines">Close</button></div>'+
      '<label class="a3d-iso-r">Eye height <input data-isoeye="1" type="number" step="0.1" min="0.3" max="3" value="'+A3D_ISO.eye+'"> m</label>';
    if(!R)h+='<div class="a3d-iso-r">Click a point in a room</div>';
    else{
      h+='<div class="a3d-iso-r" data-isoarea="1">Seen: '+bimIsoFmtArea(R.area)+'</div>';
      if(!R.walls)h+='<div class="a3d-iso-r a3d-iso-w">No wall is cut at this eye height: the view is open to '+BIM_ISO_MAXR+' m</div>';
      if(!R.windows.length)h+='<div class="a3d-iso-r">No window at this eye height</div>';
      for(i=0;i<R.windows.length;i++)h+='<div class="a3d-iso-r">'+bimEsc(R.windows[i].name||'Window')+': '+Math.round(R.windows[i].fraction*100)+'% seen</div>';
    }
    el2.innerHTML=h;
  }
  function bimIsoFmtArea(a){
    return (isFinite(a)?a:0).toFixed(1)+' m\u00b2';
  }
  /* on the plan, over the model: the isovist, the point, and each window by its share */
  function bimIsoDraw(ctx,V,W,H){
    var R=A3D_ISO.last,i,s,on=false,w,a,b;
    if(!R||!R.poly.length)return;
    ctx.save();
    ctx.fillStyle='rgba(66,133,244,0.18)';ctx.strokeStyle='rgba(66,133,244,0.9)';ctx.lineWidth=1.2;
    ctx.beginPath();
    for(i=0;i<R.poly.length;i++){
      s=toScreen([R.poly[i][0],R.y+0.03,R.poly[i][1]],V,W,H);
      if(!s)continue;
      if(on)ctx.lineTo(s[0],s[1]);else{ctx.moveTo(s[0],s[1]);on=true;}
    }
    ctx.closePath();ctx.fill();ctx.stroke();
    s=toScreen([R.p[0],R.y+0.03,R.p[1]],V,W,H);
    if(s){ctx.fillStyle='rgba(30,80,200,1)';ctx.beginPath();ctx.arc(s[0],s[1],4,0,Math.PI*2);ctx.fill();
      ctx.font='12px sans-serif';ctx.fillText(bimIsoFmtArea(R.area),s[0]+7,s[1]-7);}
    ctx.lineWidth=4;
    for(i=0;i<R.windows.length;i++){
      w=R.windows[i];a=toScreen([w.a[0],R.y+0.05,w.a[1]],V,W,H);b=toScreen([w.b[0],R.y+0.05,w.b[1]],V,W,H);
      if(!a||!b)continue;
      ctx.strokeStyle=w.fraction>=0.99?'rgba(46,160,67,0.95)':w.fraction>0?'rgba(230,145,30,0.95)':'rgba(220,53,69,0.95)';
      ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
      ctx.fillStyle=ctx.strokeStyle;ctx.font='11px sans-serif';ctx.fillText(Math.round(w.fraction*100)+'%',(a[0]+b[0])/2+5,(a[1]+b[1])/2-5);
    }
    ctx.restore();
  }
  function bimIsoWire(){
    if(A3D_ISO.wired)return;
    A3D_ISO.wired=true;
    function take(ev){
      if(!A3D_ISO.on||!el.cv||ev.target!==el.cv)return;
      ev.stopPropagation();ev.preventDefault();
      if(ev.type!=='pointerdown'||ev.button!==0)return;
      try{var xy=cvXY(ev);bimIsoClick(xy[0],xy[1]);}
      catch(eP){console.warn('[BIM] Sightlines: the click failed',eP);a3dToast('Sightlines failed: '+String(eP&&eP.message||eP));}
    }
    ['pointerdown','mousedown','mouseup','click','dblclick','touchstart'].forEach(function(t){document.addEventListener(t,take,{capture:true,passive:false});});
    document.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest?ev.target.closest('[data-isoact="close"]'):null;if(b)bimIsoStop();});
    document.addEventListener('change',function(ev){if(ev.target&&ev.target.getAttribute&&ev.target.getAttribute('data-isoeye'))bimIsoSetEye(ev.target.value);});
  }
export { A3D_ISO, bimIsoDraw, bimIsoRun, bimIsoScene, bimIsoSetEye, bimIsoStart, bimIsoStop };
