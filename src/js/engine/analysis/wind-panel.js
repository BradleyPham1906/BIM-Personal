import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { meshOf } from '../core/mesh-primitives.js';
import { bimObjOffset } from '../drawing/plan-mode-sketch.js';
import { bimLayerShown } from '../layers/layer-rules.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispNum } from '../properties/palette.js';
import { bimDbWindFit } from './design-bodies.js';
import { bimDsAll, bimDsPrism } from './design-solids.js';
import { bimAnalyzeRefresh } from './analyze-tab.js';
import { bimLbmBytes, bimWindDomain, bimWindFrame, bimWindSolids, bimWindSpeeds } from './lbm-ref.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { BIM_CRAFT_APP } from '../bim/bimcraft-app.js';
import { bimBldWait } from '../bim/bim-model.js';
import { toScreen } from '../io/import-entry.js';
import { A3D_RV } from '../render/rendered-view.js';
import { paint } from '../map/terrain-3d.js';

  /* ================= __acad3dV221 WO-06: Wind (qualitative) =================
     docs/work-orders/v221/SPEC.md. The wind around the site's buildings, on BimCraft's lattice Boltzmann solver
     (addons/roomair/lib/lbm3d.js, D3Q19 with a Smagorinsky closure), run unchanged in a module worker from the edition's
     own path. The app writes only the site's side (lbm-ref.js): the wind frame, the domain, the buildings as cells, the
     speeds read back. The values it uses, and where each was read:
     - margins 5 H upwind, 15 H downwind, 5 H to each side and above: the work order's figures, the ones commonly given
       for COST Action 732's best-practice guideline (Franke et al. 2007); its text was not read here, so they are recorded
       as the work order's, not as the guideline's.
     - the lattice speed 0.1, the relaxation floor 0.52 (an effective lattice viscosity (0.52 - 0.5) / 3) and Cs 0.1:
       BimCraft's own room-air defaults (addons/roomair/lib/room.js, DEFAULTS), read 2026-12-10. Air's own viscosity is
       far below what a site-scale cell can carry (SPEC part 3), so the run is a picture of the flow's pattern, not its values.
     - the inlet is a uniform wind (no atmospheric boundary layer), the ground and the buildings are walls, the top is held
       at the free wind, the sides wrap round, the far end is an outlet; each building is the outline of its mesh's plan
       (convex), from its lowest to its highest point; the ground is flat at the lowest building's base.
     Results are never saved and never a design wind, a comfort verdict or a load: the label says so wherever they show. */
  var BIM_WIND={margins:{up:5,down:15,side:5,top:5},maxCells:60000,uLat:0.1,tauMin:0.52,Cs:0.1,flows:2,chunk:10,
    lib:'assets/apps/bimcraft/0.16/addons/roomair/lib/lbm3d.js',
    label:'Qualitative: not a design wind or a comfort assessment',
    ramp:['#2c5fa8','#3d9be0','#5cc4a0','#c8d64a','#f0a838','#d8452f']};
  var A3D_WIND={open:false,wired:false,dir:270,speed:5,at:1.5,cells:0,flows:0,st:'idle',err:'',job:null,res:null,w:null,seq:0,drawn:0};
  function bimWindNum(v,lo,hi,d){v=typeof v==='number'?v:parseFloat(v);return isFinite(v)&&v>=lo&&v<=hi?v:d;}
  /* the convex outline of plan points (monotone chain), counter-clockwise, not closed */
  function bimWindHull(P){
    var S=P.slice().sort(function(a,b){return a[0]-b[0]||a[1]-b[1];}),lo=[],hi=[],i,cr=function(o,a,b){return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);};
    if(S.length<3)return S;
    for(i=0;i<S.length;i++){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],S[i])<=0)lo.pop();lo.push(S[i]);}
    for(i=S.length-1;i>=0;i--){while(hi.length>=2&&cr(hi[hi.length-2],hi[hi.length-1],S[i])<=0)hi.pop();hi.push(S[i]);}
    lo.pop();hi.pop();
    return lo.concat(hi);
  }
  /* what stands in the wind: shown solids and building elements with a mesh, not the ground, drawings or openings */
  function bimWindTargets(objs){
    return (objs||[]).filter(function(o){
      if(!o||o.t==='terrain'||o.t==='diag'||o.t==='sketch'||o.t==='line'||o.t==='text')return false;
      if(o.bim&&(o.bim.type==='door'||o.bim.type==='window'))return false;
      try{if(!bimLayerShown(o))return false;}catch(eL){}
      var m=meshOf(o);return !!(m&&m.v&&m.v.length>=4);
    });
  }
  /* each target as a block of the wind frame: its plan outline, its lowest and highest point */
  function bimWindBlocks(objs,dir){
    var B=[],T=bimWindTargets(objs),i,j,m,q,v,P,y0,y1;
    for(i=0;i<T.length;i++){
      m=meshOf(T[i]);q=bimObjOffset(T[i])||[0,0,0];P=[];y0=Infinity;y1=-Infinity;
      for(j=0;j<m.v.length;j++){v=m.v[j];P.push(bimWindFrame([v[0]+q[0],v[2]+q[2]],dir));y0=Math.min(y0,v[1]+q[1]);y1=Math.max(y1,v[1]+q[1]);}
      v=bimDsPrism(m);   /* __acad3dV366: an upright block keeps its own outline; anything else its convex one */
      P=v?v.ring.map(function(p){return bimWindFrame([p[0]+q[0],p[1]+q[2]],dir);}):bimWindHull(P);
      if(P.length>=3&&y1-y0>0.05)B.push({id:T[i].id,ring:P,y0:y0,y1:y1,near:!!T[i].context});
    }
    return B;
  }
  /* the narrowest width of an outline */
  function bimWindWidth(R){
    var w=Infinity,i,j,a,b,x,z,l,d,lo,hi;
    for(i=0;i<R.length;i++){
      a=R[i];b=R[(i+1)%R.length];x=b[0]-a[0];z=b[1]-a[1];l=Math.sqrt(x*x+z*z);if(!(l>1e-6))continue;
      lo=Infinity;hi=-Infinity;for(j=0;j<R.length;j++){d=(R[j][0]*z-R[j][1]*x)/l;lo=Math.min(lo,d);hi=Math.max(hi,d);}
      w=Math.min(w,hi-lo);
    }
    return isFinite(w)?w:0;
  }
  /* whether the cells can see the design's largest block (the neighbours only when there is nothing else) */
  function bimWindFit(dx,B){
    var D=B.filter(function(b){return !b.near;}),best=null,v;
    (D.length?D:B).forEach(function(b){var w=bimWindWidth(b.ring),h=b.y1-b.y0;v=w*w*h;if(!best||v>best.v)best={v:v,w:w,h:h};});
    return bimDbWindFit(dx,best.h,best.w);
  }
  /* the whole job: the lattice, its cells, the steps and the layer at the plane; {error} when it cannot be set up */
  function bimWindSetup(objs,dir,speed,at,cells,flows){
    var B=bimWindBlocks(objs,dir),fit,g=Infinity,H=0,ext={u0:Infinity,u1:-Infinity,v0:Infinity,v1:-Infinity},i,j,D,S,k,nu,N,c,bytes;
    if(!(speed>0))return {error:'Give a wind speed above 0 m/s'};
    if(!B.length)return {error:'No buildings or solids to put in the wind'};
    for(i=0;i<B.length;i++)g=Math.min(g,B[i].y0);
    for(i=0;i<B.length;i++){
      B[i].y0-=g;B[i].y1-=g;H=Math.max(H,B[i].y1);
      for(j=0;j<B[i].ring.length;j++){ext.u0=Math.min(ext.u0,B[i].ring[j][0]);ext.u1=Math.max(ext.u1,B[i].ring[j][0]);ext.v0=Math.min(ext.v0,B[i].ring[j][1]);ext.v1=Math.max(ext.v1,B[i].ring[j][1]);}
    }
    D=bimWindDomain(ext,H,BIM_WIND.margins,Math.max(0.25,H/12),cells||BIM_WIND.maxCells);
    if(!D)return {error:'The buildings have no height to put in the wind'};
    fit=bimWindFit(D.dx,B);   /* __acad3dV366 */
    if(!fit.ok)return {error:fit.say};
    S=bimWindSolids(D,B);
    k=Math.max(0,Math.min(D.nz-1,Math.round(at/D.dx-0.5)));
    nu=(BIM_WIND.tauMin-0.5)/3;N=D.nx*D.ny*D.nz;c=Math.pow(N,1/3);
    bytes=bimLbmBytes(c,19,4,2)+bimLbmBytes(c,7,4,2)+N*4*12;   /* f and f2, g and g2, and the per-cell fields lbm3d.js keeps */
    return {dir:dir,speed:speed,at:at,ground:g,H:H,dom:D,blocks:B,solids:S,say:fit.say,k:k,nu:nu,Cs:BIM_WIND.Cs,uLat:BIM_WIND.uLat,
      steps:Math.max(1,Math.ceil((flows||BIM_WIND.flows)*D.nx/BIM_WIND.uLat)),scale:speed/BIM_WIND.uLat,bytes:bytes};
  }
  /* the colour of a speed, as a share of the free wind: 0 to 1.5 */
  function bimWindColour(r){
    var R=BIM_WIND.ramp,x=Math.max(0,Math.min(1,r/1.5))*(R.length-1);
    return R[Math.min(R.length-1,Math.round(x))];
  }
  /* ---------- the worker: BimCraft's lbm3d.js, unchanged, imported by its address ---------- */
  function bimWindWorkerSrc(url){
    return ['import { Lbm3D, FLAG } from '+JSON.stringify(url)+';',
      'var stopped=false;',
      'self.onmessage=function(e){var m=e.data;if(m.stop){stopped=true;return;}try{run(m);}catch(err){self.postMessage({error:String(err&&err.message||err)});}};',
      'function run(m){',
      '  var nx=m.nx,ny=m.ny,nz=m.nz,S=m.solids,u=m.uLat,x,y,z,i,done=0,L;',
      '  L=new Lbm3D({nx:nx,ny:ny,nz:nz,nu:m.nu,Cs:m.Cs,periodic:[false,true,false]});',
      '  for(z=0;z<nz;z++)for(y=0;y<ny;y++)for(x=0;x<nx;x++){',
      '    i=x+nx*(y+ny*z);',
      '    if(S[i])L.setFlag(x,y,z,FLAG.WALL);else if(x===0||z===nz-1)L.setFlag(x,y,z,FLAG.INLET,{u:u});else if(x===nx-1)L.setFlag(x,y,z,FLAG.OUTLET);',
      '  }',
      '  L.init({u:[u,0,0]});',
      '  function tick(){',
      '    if(stopped)return;',
      '    var n=Math.min(m.chunk,m.steps-done),o=nx*ny*m.k,a,b,c,j,bad=false;',
      '    L.step(n);done+=n;',
      '    a=L.ux.slice(o,o+nx*ny);b=L.uy.slice(o,o+nx*ny);c=L.uz.slice(o,o+nx*ny);',
      '    for(j=0;j<a.length;j++)if(!isFinite(a[j])){bad=true;break;}',
      '    if(bad){self.postMessage({error:"The flow became unstable after "+done+" steps"});return;}',
      '    self.postMessage({done:done,steps:m.steps,ux:a,uy:b,uz:c},[a.buffer,b.buffer,c.buffer]);',
      '    if(done<m.steps)setTimeout(tick,0);',
      '  }',
      '  tick();',
      '}'].join('\n');
  }
  function bimWindLibUrl(){return new URL(String(bimLbBase())+BIM_CRAFT_APP.dir+BIM_WIND.lib,document.baseURI).href;}
  function bimWindStop(){
    if(A3D_WIND.w){try{A3D_WIND.w.postMessage({stop:true});A3D_WIND.w.terminate();}catch(eT){}A3D_WIND.w=null;}
    if(A3D_WIND.st==='running')A3D_WIND.st=A3D_WIND.res?'stopped':'idle';
    bimWindShow();
  }
  function bimWindClear(){bimWindStop();A3D_WIND.res=null;A3D_WIND.job=null;A3D_WIND.st='idle';A3D_WIND.err='';bimWindShow();}
  function bimWindFail(msg){
    console.warn('[BIM] Wind: '+msg);
    A3D_WIND.st='error';A3D_WIND.err=msg;
    if(A3D_WIND.w){try{A3D_WIND.w.terminate();}catch(eT){}A3D_WIND.w=null;}
    a3dToast('Wind: '+msg);bimWindShow();
  }
  /* run it: set up, start the worker, show each part of the run as it comes */
  function bimWindRun(waited){
    var J,src,url,blob,w,seq;
    bimWindStop();
    w=waited===true?null:bimBldWait();
    if(w){w.then(function(){bimWindRun(true);});return {waiting:true};}
    J=bimWindSetup(bimDsAll().objs,A3D_WIND.dir,A3D_WIND.speed,A3D_WIND.at,A3D_WIND.cells,A3D_WIND.flows);
    if(J.error){bimWindFail(J.error);return J;}
    if(!/^https?:$/.test(String(window.location&&window.location.protocol||''))){bimWindFail('The solver is loaded as a module: open the app over http(s), not from a file');return {error:A3D_WIND.err};}
    try{
      url=bimWindLibUrl();src=bimWindWorkerSrc(url);
      blob=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
      w=new Worker(blob,{type:'module'});
    }catch(eW){bimWindFail('The solver\'s worker could not start ('+(eW&&eW.message||eW)+')');return {error:A3D_WIND.err};}
    seq=++A3D_WIND.seq;
    A3D_WIND.w=w;A3D_WIND.job=J;A3D_WIND.res=null;A3D_WIND.st='running';A3D_WIND.err='';
    w.onmessage=function(e){
      var m=e.data,sp,i,lo=Infinity,hi=0,D=J.dom;
      if(seq!==A3D_WIND.seq)return;
      if(m.error){bimWindFail(m.error);return;}
      sp=bimWindSpeeds(m.ux,m.uy,m.uz,D.nx,D.ny,0,J.scale);
      for(i=0;i<sp.length;i++)if(!J.solids[i+D.nx*D.ny*J.k]){lo=Math.min(lo,sp[i]);hi=Math.max(hi,sp[i]);}
      A3D_WIND.res={speeds:sp,done:m.done,steps:m.steps,lo:lo,hi:hi};
      if(m.done>=m.steps){A3D_WIND.st='done';try{w.terminate();}catch(eT){}A3D_WIND.w=null;}
      bimWindShow();
    };
    w.onerror=function(e){if(seq===A3D_WIND.seq)bimWindFail('The solver could not be loaded from '+url+(e&&e.message?' ('+e.message+')':''));};
    w.postMessage({nx:J.dom.nx,ny:J.dom.ny,nz:J.dom.nz,solids:J.solids,uLat:J.uLat,nu:J.nu,Cs:J.Cs,k:J.k,steps:J.steps,chunk:BIM_WIND.chunk});
    bimWindShow();
    return {cells:J.dom.nx*J.dom.ny*J.dom.nz,dx:J.dom.dx,steps:J.steps,blocks:J.blocks.length};
  }
  /* the live weather's wind, if the rendered view has it */
  function bimWindFromWeather(){
    var W=A3D_RV&&A3D_RV.weather;
    if(!W||!isFinite(W.windSpeed)){a3dToast('Wind: no live weather yet. Turn on the rendered view with the site\'s weather first');return false;}
    A3D_WIND.speed=Math.max(0.5,Math.round(W.windSpeed*10)/10);A3D_WIND.dir=Math.round(((W.windFrom%360)+360)%360);
    bimWindShow();
    return true;
  }
  /* ---------- the plane over the plan ---------- */
  function bimWindDraw(ctx,V,W,H){
    var J=A3D_WIND.job,R=A3D_WIND.res,D,i,j,u,v,d,t0,t1,s0,s1,y,P,c,k,n=0;
    A3D_WIND.drawn=0;
    if(!J||!R)return;
    D=J.dom;d=J.dir*Math.PI/180;t0=-Math.sin(d);t1=Math.cos(d);s0=Math.cos(d);s1=Math.sin(d);y=J.ground+J.at;
    function pt(a,b){return toScreen([a*t0+b*s0,y,a*t1+b*s1],V,W,H);}
    ctx.save();ctx.globalAlpha=0.55;
    for(j=0;j<D.ny;j++)for(i=0;i<D.nx;i++){
      if(J.solids[i+D.nx*(j+D.ny*J.k)])continue;
      u=D.u0+i*D.dx;v=D.v0+j*D.dx;
      P=[pt(u,v),pt(u+D.dx,v),pt(u+D.dx,v+D.dx),pt(u,v+D.dx)];
      if(!P[0]||!P[1]||!P[2]||!P[3])continue;
      ctx.fillStyle=bimWindColour(R.speeds[i+D.nx*j]/J.speed);
      ctx.beginPath();ctx.moveTo(P[0][0],P[0][1]);for(k=1;k<4;k++)ctx.lineTo(P[k][0],P[k][1]);ctx.closePath();ctx.fill();n++;
    }
    ctx.globalAlpha=1;
    c=pt(D.u0,D.v0+D.ny*D.dx/2);
    if(c){ctx.font='12px sans-serif';ctx.fillStyle='rgba(20,20,20,0.92)';ctx.fillText(BIM_WIND.label,c[0]+6,c[1]-6);}
    ctx.restore();
    A3D_WIND.drawn=n;
  }
  /* ---------- the panel, and its row in Analyze ---------- */
  function bimWindStatus(){
    var J=A3D_WIND.job,R=A3D_WIND.res,n=function(v,k){return bimDispNum(v,k);};
    if(A3D_WIND.st==='error')return A3D_WIND.err;
    if(!J)return 'Not run yet: the wind from '+A3D_WIND.dir+'° at '+n(A3D_WIND.speed,1)+' m/s, seen at '+n(A3D_WIND.at,1)+' m';
    return (A3D_WIND.st==='running'?'Running: ':A3D_WIND.st==='stopped'?'Stopped at ':'')+(R?R.done+' of '+R.steps+' steps':'starting')+
      '; '+J.blocks.length+' building'+(J.blocks.length===1?'':'s')+', '+J.dom.nx+' x '+J.dom.ny+' x '+J.dom.nz+' cells of '+n(J.dom.dx,2)+' m (about '+Math.round(J.bytes/1048576)+' MB)'+(J.say?'; '+J.say.charAt(0).toLowerCase()+J.say.slice(1):'')+
      (R&&isFinite(R.lo)?'; at '+n(J.at,1)+' m the wind runs '+n(R.lo,1)+' to '+n(R.hi,1)+' m/s against '+n(J.speed,1)+' m/s free':'');
  }
  function bimWindLegend(){
    return '<div class="a3d-anzleg"><span>0</span><span class="a3d-anzramp">'+BIM_WIND.ramp.map(function(c){return '<i style="background:'+c+'"></i>';}).join('')+'</span><span>1.5 x the free wind</span></div>';
  }
  function bimWindCards(){
    var st=A3D_WIND.st==='running'?'busy':A3D_WIND.st==='error'?'fail':A3D_WIND.res?'on':'off';
    return [{id:'wind',title:'Wind (qualitative)',state:st,status:bimWindStatus(),
      extra:(A3D_WIND.res?bimWindLegend():'')+'<div class="a3d-fop-note">'+bimEsc(BIM_WIND.label)+'</div>',
      acts:[{act:'wind:run',label:A3D_WIND.res?'Run again':'Run',pri:true,off:A3D_WIND.st==='running'?'Running':''},{act:'wind:open',label:'Settings'},
        {act:'wind:stop',label:'Stop',off:A3D_WIND.st==='running'?'':'Not running'},{act:'wind:clear',label:'Clear',off:A3D_WIND.job?'':'Not run'}]}];
  }
  function bimWindAct(a){
    if(a==='run')bimWindRun();else if(a==='open')bimWindOpen();else if(a==='stop')bimWindStop();else if(a==='clear')bimWindClear();
    else return false;
    return true;
  }
  function bimWindRender(){
    var d=document.getElementById('a3d-wind'),n=function(v,k){return bimDispNum(v,k);};
    if(!A3D_WIND.open){if(d)d.parentNode.removeChild(d);return;}
    if(!d){d=document.createElement('div');d.id='a3d-wind';d.className='a3d-fop a3d-pfm a3d-wind';d.setAttribute('role','dialog');d.setAttribute('aria-label','Wind (qualitative)');document.body.appendChild(d);}
    d.innerHTML='<div class="a3d-fop-h"><b>Wind</b><span>around the buildings</span><button type="button" data-windact="close">Close</button></div>'+
      '<div class="a3d-pfm-sec">From <input data-wind="dir" value="'+A3D_WIND.dir+'" style="width:48px" inputmode="decimal">° (0 north, 90 east) at <input data-wind="speed" value="'+A3D_WIND.speed+'" style="width:48px" inputmode="decimal"> m/s, '+
      'seen at <input data-wind="at" value="'+A3D_WIND.at+'" style="width:44px" inputmode="decimal"> m</div>'+
      '<div class="a3d-pfm-sec"><button type="button" data-windact="run">'+(A3D_WIND.res?'Run again':'Run')+'</button> <button type="button" data-windact="weather">From the live weather</button> '+
      '<button type="button" data-windact="stop"'+(A3D_WIND.st==='running'?'':' disabled')+'>Stop</button> <button type="button" data-windact="clear"'+(A3D_WIND.job?'':' disabled')+'>Clear</button></div>'+
      '<div class="a3d-fop-note" data-wind="out">'+bimEsc(bimWindStatus())+'</div>'+(A3D_WIND.res?bimWindLegend():'')+
      '<div class="a3d-fop-note" data-wind="label"><b>'+bimEsc(BIM_WIND.label)+'.</b> BimCraft\'s lattice Boltzmann solver, a uniform wind over flat ground, on cells of '+
      (A3D_WIND.job?n(A3D_WIND.job.dom.dx,2):'a few')+' m: the pattern of the flow, not its values.</div>';
  }
  function bimWindShow(){
    bimWindRender();
    try{bimAnalyzeRefresh();}catch(eR){}
    try{if(A3D.on)paint();}catch(eP){console.warn('[BIM] Wind: the repaint failed',eP);}
  }
  function bimWindOpen(){A3D_WIND.open=true;bimWindWire();bimWindShow();return true;}
  function bimWindClose(){A3D_WIND.open=false;bimWindRender();}
  function bimWindSet(k,v){
    if(k==='dir')A3D_WIND.dir=((bimWindNum(v,-1e6,1e6,A3D_WIND.dir)%360)+360)%360;
    else if(k==='speed')A3D_WIND.speed=bimWindNum(v,0.1,80,A3D_WIND.speed);
    else if(k==='at')A3D_WIND.at=bimWindNum(v,0.1,200,A3D_WIND.at);
    else return null;
    bimWindShow();
    return A3D_WIND[k];
  }
  function bimWindWire(){
    if(A3D_WIND.wired)return;
    A3D_WIND.wired=true;
    document.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('#a3d-wind button'):null,a;
      if(!b)return;
      a=b.getAttribute('data-windact');
      if(a==='close')bimWindClose();else if(a==='weather')bimWindFromWeather();else bimWindAct(a);
    });
    document.addEventListener('change',function(ev){
      var t=ev.target,k=t&&t.closest&&t.closest('#a3d-wind')?t.getAttribute('data-wind'):null;
      if(k)bimWindSet(k,t.value);
    });
  }
  function bimWindCommand(){return bimWindOpen();}
export {
  A3D_WIND, bimWindAct, bimWindCards, bimWindClear, bimWindCommand, bimWindDraw, bimWindFromWeather,
  bimWindOpen, bimWindRun, bimWindSet, bimWindSetup, bimWindStop
};
