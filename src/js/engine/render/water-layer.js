import { A3D } from '../core/state.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispNum } from '../properties/palette.js';
import { A3D_SIM } from '../analysis/simulation.js';
import { bimRainCommand } from '../analysis/results-layers.js';
import { bimWtrDrop, bimWtrSchlick, bimWtrStep } from './water-sim.js';
import { A3D_RV } from './rendered-view.js';
import { paint } from '../map/terrain-3d.js';

  /* ================= __acad3dV220 WO-05: water in the rendered view =================
     docs/work-orders/v220/SPEC.md. The ponds Rain flow finds (A3D_SIM.rain: the cells its Priority-Flood fills) drawn as
     see-through water at their filled level: each corner's colour the water's own toward the sky's by Schlick's Fresnel
     for the angle the camera sees it at. A still surface first (the fallback, and what a test or a bad step falls back
     to); a moving one as an option, a small heightfield (bimWtrStep, bimWtrDrop) tiled over the ponds and stepped while
     the rendered view is open. A note on the picture says what the water is: a fill of the terrain's hollows, for
     presentation, not a flood model. Caustics (bimWtrCaustic) are left for a later phase: the beds are under opaque
     terrain. */
  var BIM_WTR={n:24,damp:0.985,amp:0.04,lift:0.015,n1:1,n2:1.333,step:90,
    water:[0.02,0.09,0.12],sky:[0.52,0.68,0.86]};
  var A3D_WTR={on:false,anim:false,open:false,wired:false,field:null,tick:0,seed:1,timer:0,drawn:0};
  /* the moving surface: a heightfield of n x n cells, a drop every few steps at a place the seed picks */
  function bimWtrRand(){A3D_WTR.seed=(Math.imul(A3D_WTR.seed,1103515245)+12345)>>>0;return (A3D_WTR.seed>>>8)/16777216;}
  function bimWtrFieldNew(){
    var n=BIM_WTR.n,z=[],k;
    for(k=0;k<n*n;k++)z.push(0);
    A3D_WTR.seed=1;
    return {h:bimWtrDrop(z,n,n/2,n/2,3,1),v:z.slice()};
  }
  function bimWtrAdvance(){
    var F=A3D_WTR.field||(A3D_WTR.field=bimWtrFieldNew()),n=BIM_WTR.n,S,k;
    S=bimWtrStep(F.h,F.v,n,BIM_WTR.damp);
    for(k=0;k<S.h.length;k++)if(!isFinite(S.h[k])){A3D_WTR.field=null;return false;}   /* a bad step: back to still water */
    A3D_WTR.tick++;
    if(A3D_WTR.tick%6===0)S.h=bimWtrDrop(S.h,n,1+bimWtrRand()*(n-2),1+bimWtrRand()*(n-2),2+bimWtrRand()*2,0.6);
    A3D_WTR.field={h:S.h,v:S.v};
    return true;
  }
  /* a corner's wave height, in metres: the field tiled over the grid; 0 when still */
  function bimWtrWave(i,j){
    var F=A3D_WTR.anim?A3D_WTR.field:null,n=BIM_WTR.n;
    if(!F)return 0;
    return F.h[((j%n+n)%n)*n+((i%n+n)%n)]*BIM_WTR.amp;
  }
  /* the water's arrays: two triangles a pond cell, see-through, coloured by Fresnel for the eye */
  function bimWtrArrays(R,eye){
    var nx=R.nx,nz=R.nz,c=R.cell,K=[],k,i,j,q,p,m,pos,col,W=BIM_WTR,cr=[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]],x,y,z,dx,dy,dz,L,cs,f,a;
    for(k=0;k<nx*nz;k++)if(R.pid[k]>0&&R.ok[k])K.push(k);
    m=K.length*6;pos=new Float32Array(m*3);col=new Float32Array(m*4);p=0;
    for(q=0;q<K.length;q++){
      k=K[q];i=k%nx;j=(k-i)/nx;
      for(var t=0;t<6;t++){
        x=R.x0+(i+cr[t][0])*c;z=R.z0+(j+cr[t][1])*c;y=R.F[k]+W.lift+bimWtrWave(i+cr[t][0],j+cr[t][1]);
        dx=eye[0]-x;dy=eye[1]-y;dz=eye[2]-z;L=Math.sqrt(dx*dx+dy*dy+dz*dz)||1;
        cs=Math.min(1,Math.abs(dy)/L);
        f=bimWtrSchlick(W.n1,W.n2,cs);
        a=0.62+0.33*f;
        pos[p*3]=x;pos[p*3+1]=y;pos[p*3+2]=z;
        col[p*4]=W.water[0]+(W.sky[0]-W.water[0])*f;col[p*4+1]=W.water[1]+(W.sky[1]-W.water[1])*f;
        col[p*4+2]=W.water[2]+(W.sky[2]-W.water[2])*f;col[p*4+3]=a;
        p++;
      }
    }
    return {cells:K.length,arr:{op:null,tr:{pos:pos,col:col,n:m},ed:null}};
  }
  /* the frame's part: one item for the ponds, its look following the run, the wave's step and the eye (to a metre) */
  function bimWtrItems(items,view){
    var R=A3D_SIM.rain,e;
    A3D_WTR.drawn=0;
    if(!A3D_WTR.on||!R||!R.ponds||!R.ponds.length||!R.pid||!view||!view.V){bimWtrNote(false);return items;}
    e=view.V.eye;
    items.push({key:'wtr',sig:(R.stamp||'')+':'+R.terrain+':'+(A3D_WTR.anim&&A3D_WTR.field?A3D_WTR.tick:'s')+':'+Math.round(e[0])+','+Math.round(e[1])+','+Math.round(e[2]),
      water:{R:R,eye:[e[0],e[1],e[2]]}});
    A3D_WTR.drawn=R.ponds.length;
    bimWtrNote(true);
    if(A3D_WTR.anim)bimWtrLoop();
    return items;
  }
  function bimWtrBuild(it){return bimWtrArrays(it.water.R,it.water.eye).arr;}
  /* the note on the picture while water is drawn */
  function bimWtrNote(show){
    var d=document.getElementById('a3d-wtr-note'),t=show&&A3D_RV.on?'Water: the ponds Rain flow finds, filled to their spill level, for presentation. It is not a flood model.':'';
    if(!t){if(d)d.parentNode.removeChild(d);return;}
    if(!d){d=document.createElement('div');d.id='a3d-wtr-note';d.className='a3d-til-credit a3d-wtr-note';document.body.appendChild(d);}
    if(d.textContent!==t)d.textContent=t;
  }
  /* the moving surface: a step and a repaint while the rendered view is open */
  function bimWtrLoop(){
    if(A3D_WTR.timer)return;
    A3D_WTR.timer=setTimeout(function(){
      A3D_WTR.timer=0;
      if(!A3D_WTR.on||!A3D_WTR.anim||!A3D_RV.on)return;
      bimWtrAdvance();
      try{if(A3D.on)paint();}catch(eP){console.warn('[BIM] Water: the repaint failed',eP);}
    },BIM_WTR.step);
  }
  function bimWtrSet(on,anim){
    if(on!==undefined&&on!==null)A3D_WTR.on=!!on;
    if(anim!==undefined&&anim!==null){A3D_WTR.anim=!!anim;if(!A3D_WTR.anim)A3D_WTR.field=null;}
    bimWtrRender();
    try{if(A3D.on)paint();}catch(eP){console.warn('[BIM] Water: the repaint failed',eP);}
    return {on:A3D_WTR.on,anim:A3D_WTR.anim};
  }
  /* ---------- the panel: Site, Water ---------- */
  function bimWtrStatus(){
    var R=A3D_SIM.rain;
    if(!R)return 'No rain flow yet: run it on the terrain first.';
    if(!R.ponds.length)return 'Rain flow on '+R.name+' found no ponds.';
    return R.ponds.length+' pond'+(R.ponds.length===1?'':'s')+' on '+R.name+', '+bimDispNum(R.pondVolume,1)+' m³'+(A3D_RV.on?'':' (open View, Rendered to see them)');
  }
  function bimWtrRender(){
    var d=document.getElementById('a3d-wtr'),h;
    if(!A3D_WTR.open){if(d)d.parentNode.removeChild(d);return;}
    if(!d){d=document.createElement('div');d.id='a3d-wtr';d.className='a3d-fop a3d-pfm a3d-wtr';d.setAttribute('role','dialog');d.setAttribute('aria-label','Water');document.body.appendChild(d);}
    h='<div class="a3d-fop-h"><b>Water</b><span>the ponds in the rendered view</span><button type="button" data-wtract="close">Close</button></div>'+
      '<div class="a3d-pfm-sec"><label><input type="checkbox" data-wtr="on"'+(A3D_WTR.on?' checked':'')+'> Show the ponds</label> '+
      '<label><input type="checkbox" data-wtr="anim"'+(A3D_WTR.anim?' checked':'')+'> Moving surface</label> '+
      '<button type="button" data-wtract="rain">Run Rain flow</button></div>'+
      '<div class="a3d-fop-note" data-wtr="status">'+bimEsc(bimWtrStatus())+'</div>'+
      '<div class="a3d-fop-note">The water fills the terrain\'s hollows to the level they spill at, as Rain flow finds them. It shows where water collects; it is not a flood model and says nothing of depth over time or of rivers.</div>';
    d.innerHTML=h;
  }
  function bimWtrOpen(){A3D_WTR.open=true;bimWtrWire();bimWtrRender();return true;}
  function bimWtrClose(){A3D_WTR.open=false;bimWtrRender();}
  function bimWtrWire(){
    if(A3D_WTR.wired)return;
    A3D_WTR.wired=true;
    document.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('#a3d-wtr button'):null,a;
      if(!b)return;
      a=b.getAttribute('data-wtract');
      if(a==='close')bimWtrClose();
      else if(a==='rain'){bimRainCommand();if(!A3D_WTR.on)bimWtrSet(true);else bimWtrRender();}
    });
    document.addEventListener('change',function(ev){
      var t=ev.target,k=t&&t.closest&&t.closest('#a3d-wtr')?t.getAttribute('data-wtr'):null;
      if(k==='on')bimWtrSet(t.checked,null);
      else if(k==='anim')bimWtrSet(null,t.checked);
    });
  }
export {
  A3D_WTR, bimWtrAdvance, bimWtrArrays, bimWtrBuild, bimWtrClose, bimWtrItems, bimWtrNote, bimWtrOpen,
  bimWtrSet
};
