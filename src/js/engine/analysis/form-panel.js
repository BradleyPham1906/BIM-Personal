import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispNum } from '../properties/palette.js';
import { bimDr, bimFdm } from './form-finding.js';
import { toScreen } from '../io/import-entry.js';
import { paint } from '../map/terrain-3d.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshTree } from '../sheets/presentation-panel.js';

  /* ================= __acad3dV246 C-04: Form-find =================
     docs/work-orders/v246/SPEC.md. Structure, Form-find: a net of lines over a rectangle (its spans, its divisions, its
     height), held at its edges or its corners, a force density and a load at each node; the force density method gives
     the hanging shape in one solve (a negative force density: a vault), dynamic relaxation shows it settle step by step;
     the net is drawn over the model and can be kept as a surface (one solid of its quads). The solver works with z up;
     the model has y up: a solver point (x, y, z) is the model's (x, z, y) and a load down is -z. The forms are studies:
     member design and a gridshell's analysis are the frame solver's (BimCraft, V333). */
  var BIM_FF={x:12,z:12,nx:8,nz:8,h:0,q:1,p:1,hold:'edges',steps:8};
  var A3D_FF={open:false,wired:false,set:null,net:null,res:null,run:null,timer:0,drawn:0};
  function bimFfNum(v,lo,hi,d){v=typeof v==='number'?v:parseFloat(v);return isFinite(v)&&v>=lo&&v<=hi?v:d;}
  function bimFfClean(s){
    s=s&&typeof s==='object'?s:{};
    return {x:bimFfNum(s.x,0.5,500,BIM_FF.x),z:bimFfNum(s.z,0.5,500,BIM_FF.z),nx:Math.round(bimFfNum(s.nx,2,30,BIM_FF.nx)),nz:Math.round(bimFfNum(s.nz,2,30,BIM_FF.nz)),
      h:bimFfNum(s.h,-1000,1000,BIM_FF.h),q:bimFfNum(s.q,-1000,1000,BIM_FF.q),p:bimFfNum(s.p,-1000,1000,BIM_FF.p),hold:s.hold==='corners'?'corners':'edges',
      cx:bimFfNum(s.cx,-1e6,1e6,0),cz:bimFfNum(s.cz,-1e6,1e6,0)};
  }
  function bimFfSet(){if(!A3D_FF.set)A3D_FF.set=bimFfClean(null);return A3D_FF.set;}
  /* the net: (nx + 1) x (nz + 1) nodes over the rectangle, centred on (cx, cz), in the solver's frame */
  function bimFfNet(S){
    var xyz=[],edges=[],fixed=[],loads=[],i,j,k,nx=S.nx,nz=S.nz;
    for(j=0;j<=nz;j++)for(i=0;i<=nx;i++){
      k=j*(nx+1)+i;
      xyz.push([S.cx-S.x/2+S.x*i/nx,S.cz-S.z/2+S.z*j/nz,S.h]);
      loads.push([0,0,-S.p]);
      if(S.hold==='corners'?((i===0||i===nx)&&(j===0||j===nz)):(i===0||j===0||i===nx||j===nz))fixed.push(k);
      if(i<nx)edges.push([k,k+1]);
      if(j<nz)edges.push([k,k+nx+1]);
    }
    return {xyz:xyz,edges:edges,fixed:fixed,loads:loads,nx:nx,nz:nz};
  }
  function bimFfStats(N,xyz){
    var lo=Infinity,hi=-Infinity,i;
    for(i=0;i<xyz.length;i++){lo=Math.min(lo,xyz[i][2]);hi=Math.max(hi,xyz[i][2]);}
    return {lo:lo,hi:hi};
  }
  /* the force density method: one solve */
  function bimFfRunFdm(){
    var S=bimFfSet(),N=bimFfNet(S),q=N.edges.map(function(){return S.q;}),r;
    bimFfStop();
    r=bimFdm({xyz:N.xyz,edges:N.edges,q:q,fixed:N.fixed,loads:N.loads});
    A3D_FF.net=N;A3D_FF.res=r.error?null:{xyz:r.xyz,forces:r.forces,how:'fdm'};A3D_FF.run=r.error?{error:r.error}:{how:'fdm',st:bimFfStats(N,r.xyz),maxF:Math.max.apply(null,r.forces.map(Math.abs))};
    bimFfRender();bimFfPaint();
    return A3D_FF.run;
  }
  /* dynamic relaxation, a few iterations a frame, drawn as it settles; rest length 0 and k = q reach the same shape */
  function bimFfRelax(cb){
    var S=bimFfSet(),N=bimFfNet(S),k=N.edges.map(function(){return S.q;}),cur=N.xyz,total=0,step;
    bimFfStop();
    if(!(S.q>0)){A3D_FF.run={error:'Relax needs a positive force density (springs in tension); a vault is found by the force density method'};bimFfRender();return A3D_FF.run;}
    A3D_FF.net=N;A3D_FF.res={xyz:cur,how:'dr'};A3D_FF.run={how:'dr',iterations:0,converged:false};
    step=function(){
      var r=bimDr({xyz:cur,edges:N.edges,k:k,fixed:N.fixed,loads:N.loads,kmax:BIM_FF.steps,tol:1e-6});
      if(r.error){A3D_FF.run={error:r.error};bimFfRender();if(cb)cb(A3D_FF.run);return;}
      /* each call starts afresh from where the last stopped: velocities are kept only within a call */
      cur=r.xyz;total+=r.iterations;
      A3D_FF.res={xyz:cur,how:'dr'};A3D_FF.run={how:'dr',iterations:total,converged:r.converged,residual:r.residual,st:bimFfStats(N,cur)};
      bimFfRender();bimFfPaint();
      if(r.converged||total>=20000||!A3D_FF.open){A3D_FF.timer=0;if(cb)cb(A3D_FF.run);return;}
      A3D_FF.timer=setTimeout(step,30);
    };
    step();
    return A3D_FF.run;
  }
  function bimFfStop(){if(A3D_FF.timer){clearTimeout(A3D_FF.timer);A3D_FF.timer=0;}}
  function bimFfPaint(){try{if(A3D.on)paint();}catch(eP){console.warn('[BIM] Form-find: the repaint failed',eP);}}
  /* the net over the model */
  function bimFfDraw(ctx,V,W,H){
    var N=A3D_FF.net,R=A3D_FF.res,i,a,b,P;
    A3D_FF.drawn=0;
    if(!A3D_FF.open||!N)return;
    P=R?R.xyz:N.xyz;
    ctx.save();ctx.lineWidth=1.3;
    for(i=0;i<N.edges.length;i++){
      a=toScreen([P[N.edges[i][0]][0],P[N.edges[i][0]][2],P[N.edges[i][0]][1]],V,W,H);b=toScreen([P[N.edges[i][1]][0],P[N.edges[i][1]][2],P[N.edges[i][1]][1]],V,W,H);
      if(!a||!b)continue;
      ctx.strokeStyle=R&&R.forces&&R.forces[i]<0?'rgba(200,60,40,0.95)':'rgba(30,110,200,0.95)';
      ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();A3D_FF.drawn++;
    }
    ctx.fillStyle='rgba(20,20,20,0.9)';
    for(i=0;i<N.fixed.length;i++){a=toScreen([P[N.fixed[i]][0],P[N.fixed[i]][2],P[N.fixed[i]][1]],V,W,H);if(a)ctx.fillRect(a[0]-2.5,a[1]-2.5,5,5);}
    ctx.restore();
  }
  /* the form kept as a surface: one solid of the net's quads, in the model's frame */
  function bimFfKeep(){
    var N=A3D_FF.net,R=A3D_FF.res,v=[],f=[],i,j,k,nx,lyr,o;
    if(!N||!R)return {error:'Find a form first'};
    nx=N.nx;
    for(i=0;i<R.xyz.length;i++)v.push([R.xyz[i][0],R.xyz[i][2],R.xyz[i][1]]);
    for(j=0;j<N.nz;j++)for(i=0;i<nx;i++){k=j*(nx+1)+i;f.push([k,k+1,k+nx+2,k+nx+1]);}
    pushUndo();
    A3D.counts.form=(A3D.counts.form||0)+1;
    lyr=A3D.activeLayer||null;
    o={id:'a3d-'+Date.now().toString(36)+'-'+(A3D.seq++),t:'solid',name:'Form_'+A3D.counts.form,col:'#b9c6d2',pos:[0,0,0],mesh:{v:v,f:f},layer:lyr,
      form:{how:R.how,q:bimFfSet().q,p:bimFfSet().p,hold:bimFfSet().hold,nodes:v.length,edges:N.edges.length}};
    A3D.objs.push(o);
    A3D.sel=o.id;A3D.selSet=[o.id];
    refreshTree();paint();saveSoon();
    a3dToast('Form-find: kept as '+o.name+', a surface of '+f.length+' panels');
    return {id:o.id,panels:f.length};
  }
  /* ---------- the panel ---------- */
  function bimFfRender(){
    var d=document.getElementById('a3d-ff'),S=bimFfSet(),R=A3D_FF.run,h,n=function(v,k){return bimDispNum(v,k);};
    if(!A3D_FF.open){if(d)d.parentNode.removeChild(d);return;}
    if(!d){d=document.createElement('div');d.id='a3d-ff';d.className='a3d-fop a3d-pfm a3d-ff';d.setAttribute('role','dialog');d.setAttribute('aria-label','Form-find');document.body.appendChild(d);}
    h='<div class="a3d-fop-h"><b>Form-find</b><span>a hanging net, or a vault</span><button type="button" data-ffact="close">Close</button></div>'+
      '<div class="a3d-pfm-sec">Spans <input data-ff="x" value="'+S.x+'" style="width:50px" inputmode="decimal"> x <input data-ff="z" value="'+S.z+'" style="width:50px" inputmode="decimal"> m, '+
      'divisions <input data-ff="nx" value="'+S.nx+'" style="width:36px" inputmode="numeric"> x <input data-ff="nz" value="'+S.nz+'" style="width:36px" inputmode="numeric">, at <input data-ff="h" value="'+S.h+'" style="width:50px" inputmode="decimal"> m</div>'+
      '<div class="a3d-pfm-sec">Held at its <select data-ff="hold"><option value="edges"'+(S.hold==='edges'?' selected':'')+'>edges</option><option value="corners"'+(S.hold==='corners'?' selected':'')+'>corners</option></select>, '+
      'force density <input data-ff="q" value="'+S.q+'" style="width:50px" inputmode="decimal"> kN/m, load <input data-ff="p" value="'+S.p+'" style="width:50px" inputmode="decimal"> kN a node</div>'+
      '<div class="a3d-pfm-sec"><button type="button" data-ffact="fdm">Find the form</button> <button type="button" data-ffact="dr">Relax step by step</button> <button type="button" data-ffact="keep">Keep as a surface</button></div>';
    if(R&&R.error)h+='<div class="a3d-fop-note" data-ff="out">'+bimEsc(R.error)+'</div>';
    else if(R&&R.st)h+='<div class="a3d-fop-note" data-ff="out">'+(R.how==='fdm'?'Force density method: ':'Relaxed '+R.iterations+' steps'+(R.converged?', settled':'')+': ')+
      'the net reaches '+n(R.st.lo-S.h,3)+' m to '+n(R.st.hi-S.h,3)+' m from its supports'+(R.maxF!==undefined?', the largest edge force '+n(R.maxF,2)+' kN':'')+'.</div>';
    else h+='<div class="a3d-fop-note" data-ff="out">A negative force density turns the hanging net into a vault in compression.</div>';
    h+='<div class="a3d-fop-note">A study of shape: the members of a gridshell are sized by the frame solver (Structure, Analyze).</div>';
    d.innerHTML=h;
  }
  function bimFfOpen(){
    var c=A3D.cam&&A3D.cam.target;
    if(!A3D_FF.set){A3D_FF.set=bimFfClean(null);if(c){A3D_FF.set.cx=Math.round((c[0]||0)*100)/100;A3D_FF.set.cz=Math.round((c[2]||0)*100)/100;}}
    A3D_FF.open=true;bimFfWire();bimFfRender();bimFfPaint();
    return true;
  }
  function bimFfClose(){A3D_FF.open=false;bimFfStop();bimFfRender();bimFfPaint();}
  function bimFfSetKey(k,v){
    var S=bimFfSet(),Q={},x;
    for(x in S)if(S.hasOwnProperty(x))Q[x]=S[x];
    Q[k]=v;A3D_FF.set=bimFfClean(Q);
    A3D_FF.net=null;A3D_FF.res=null;A3D_FF.run=null;bimFfStop();
    bimFfRender();bimFfPaint();
    return A3D_FF.set[k];
  }
  function bimFfWire(){
    if(A3D_FF.wired)return;
    A3D_FF.wired=true;
    document.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('#a3d-ff button'):null,a,r;
      if(!b)return;
      a=b.getAttribute('data-ffact');
      if(a==='close')bimFfClose();else if(a==='fdm')bimFfRunFdm();else if(a==='dr')bimFfRelax();
      else if(a==='keep'){r=bimFfKeep();if(r.error){A3D_FF.run={error:r.error};bimFfRender();}}
    });
    document.addEventListener('change',function(ev){
      var t=ev.target,k=t&&t.closest&&t.closest('#a3d-ff')?t.getAttribute('data-ff'):null;
      if(k)bimFfSetKey(k,k==='hold'?t.value:parseFloat(t.value));
    });
  }
export { A3D_FF, bimFfClose, bimFfDraw, bimFfKeep, bimFfOpen, bimFfRelax, bimFfRunFdm, bimFfSetKey };
