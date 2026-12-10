import { bimEsc } from '../layers/layer-manager.js';
import { bimGcCompare, bimGcDiffuse, bimGcSum, bimGcWorkgroups } from './gpu-compute-ref.js';

  /* ================= __acad3dV219: the GPU kernel and its check (WO-05) =================
     docs/research/research-notion-later-webgpu-compute.md and docs/work-orders/v219/SPEC.md. Explicit diffusion as a WGSL
     compute kernel (workgroups of 8 by 8, one pass a step, two buffers in turn, the result read back), and the check that
     decides whether this device may use it: the research's fixture (an 18 x 18 grid, a unit spike at (9, 9), 100 steps,
     alpha 0.24) run in double precision on the CPU (bimGcDiffuse), in single precision on the CPU, and on the GPU; the GPU
     is used only when it matches the double-precision reference within BIM_GC.tol of the largest input. The verdict is
     this device's, kept by the browser (not the project). Where there is no WebGPU, or it does not match, the CPU runs:
     WebGL stays the renderer's fallback, nothing here replaces it. Manage, Settings, GPU Check. */
  var BIM_GC={tol:1e-6,size:8,key:'a3d-gpu-compute',n:18,steps:100,alpha:0.24};
  var A3D_GC={dev:null,devP:null,info:'',pipe:null,open:false,wired:false,busy:false,last:null};
  var BIM_GC_WGSL=
    'struct P { n: u32, alpha: f32 };\n'+
    '@group(0) @binding(0) var<storage, read> src: array<f32>;\n'+
    '@group(0) @binding(1) var<storage, read_write> dst: array<f32>;\n'+
    '@group(0) @binding(2) var<uniform> p: P;\n'+
    '@compute @workgroup_size(8, 8)\n'+
    'fn main(@builtin(global_invocation_id) g: vec3<u32>) {\n'+
    '  let n = p.n;\n'+
    '  if (g.x >= n || g.y >= n) { return; }\n'+
    '  let i = g.y * n + g.x;\n'+
    '  if (g.x == 0u || g.y == 0u || g.x == n - 1u || g.y == n - 1u) { dst[i] = src[i]; return; }\n'+
    '  let c = src[i];\n'+
    '  let s = ((src[i - n] + src[i + n]) + src[i - 1u]) + src[i + 1u];\n'+
    '  dst[i] = c + p.alpha * (s - 4.0 * c);\n'+
    '}\n';
  /* this device's verdict: {match, max, rms, info, at} or null */
  function bimGcVerdict(){try{var v=JSON.parse(localStorage.getItem(BIM_GC.key)||'null');return v&&typeof v==='object'?v:null;}catch(e){return null;}}
  function bimGcKeep(v){try{localStorage.setItem(BIM_GC.key,JSON.stringify(v));}catch(e){console.warn('[BIM] GPU check: the verdict could not be kept',e);}}
  /* whether the GPU result may stand for the reference: the largest difference within tol of the largest input */
  function bimGcMatches(ref,gpu,input){
    var C=bimGcCompare(ref,gpu),m=0,i;
    for(i=0;i<input.length;i++)if(Math.abs(input[i])>m)m=Math.abs(input[i]);
    return {max:C.max,rms:C.rms,limit:BIM_GC.tol*(m||1),match:isFinite(C.max)&&C.max<=BIM_GC.tol*(m||1)};
  }
  function bimGcDevice(){
    if(A3D_GC.dev)return Promise.resolve(A3D_GC.dev);
    if(A3D_GC.devP)return A3D_GC.devP;
    if(!navigator.gpu)return Promise.reject(new Error('This browser has no WebGPU'));
    A3D_GC.devP=navigator.gpu.requestAdapter().then(function(ad){
      if(!ad)throw new Error('No WebGPU adapter on this device');
      var I=ad.info||{};
      A3D_GC.info=[I.vendor,I.architecture,I.device,I.description].filter(function(x){return x;}).join(', ')||'a WebGPU adapter';
      return ad.requestDevice();
    }).then(function(d){
      A3D_GC.dev=d;
      d.lost.then(function(){A3D_GC.dev=null;A3D_GC.devP=null;A3D_GC.pipe=null;});
      return d;
    },function(e){A3D_GC.devP=null;throw e;});
    return A3D_GC.devP;
  }
  /* the kernel on the GPU: a Promise of the grid after the steps (a Float32Array) */
  function bimGcGpuDiffuse(a,n,alpha,steps){
    return bimGcDevice().then(function(d){
      var bytes=n*n*4,B=[],U,R,E,bg,i,ps,wg=bimGcWorkgroups(n,BIM_GC.size),ub=new ArrayBuffer(8);
      if(!A3D_GC.pipe)A3D_GC.pipe=d.createComputePipeline({layout:'auto',compute:{module:d.createShaderModule({code:BIM_GC_WGSL}),entryPoint:'main'}});
      new Uint32Array(ub,0,1)[0]=n;new Float32Array(ub,4,1)[0]=alpha;
      for(i=0;i<2;i++)B.push(d.createBuffer({size:bytes,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}));
      d.queue.writeBuffer(B[0],0,new Float32Array(a));
      U=d.createBuffer({size:8,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});d.queue.writeBuffer(U,0,ub);
      R=d.createBuffer({size:bytes,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST});
      bg=[0,1].map(function(k){return d.createBindGroup({layout:A3D_GC.pipe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:B[k]}},{binding:1,resource:{buffer:B[1-k]}},{binding:2,resource:{buffer:U}}]});});
      E=d.createCommandEncoder();
      for(i=0;i<steps;i++){ps=E.beginComputePass();ps.setPipeline(A3D_GC.pipe);ps.setBindGroup(0,bg[i%2]);ps.dispatchWorkgroups(wg,wg);ps.end();}   /* a pass a step: each reads the last one's grid */
      E.copyBufferToBuffer(B[steps%2],0,R,0,bytes);
      d.queue.submit([E.finish()]);
      return R.mapAsync(GPUMapMode.READ).then(function(){
        var out=new Float32Array(R.getMappedRange().slice(0));
        R.unmap();R.destroy();B[0].destroy();B[1].destroy();U.destroy();
        return out;
      });
    });
  }
  /* the check: the fixture three ways, timed; the verdict kept for this device */
  function bimGcCheck(){
    var n=BIM_GC.n,a=[],i,t0,ref,sgl,r={at:new Date().toISOString()};
    for(i=0;i<n*n;i++)a.push(0);
    a[9*n+9]=1;
    t0=performance.now();ref=bimGcDiffuse(a,n,BIM_GC.alpha,BIM_GC.steps,false);r.cpuMs=performance.now()-t0;
    t0=performance.now();sgl=bimGcDiffuse(a,n,BIM_GC.alpha,BIM_GC.steps,true);r.f32Ms=performance.now()-t0;
    r.single=bimGcCompare(ref,sgl);r.sum=bimGcSum(ref);
    A3D_GC.busy=true;A3D_GC.last=r;bimGcRender();
    t0=performance.now();
    return bimGcGpuDiffuse(a,n,BIM_GC.alpha,BIM_GC.steps).then(function(g){
      var M=bimGcMatches(ref,g,a);
      r.gpuMs=performance.now()-t0;r.gpu={max:M.max,rms:M.rms};r.limit=M.limit;r.match=M.match;r.info=A3D_GC.info;r.gpuSum=bimGcSum(g);
      return r;
    },function(e){r.match=false;r.gpu=null;r.why=e&&e.message?e.message:String(e);r.info=A3D_GC.info;return r;}).then(function(r){
      A3D_GC.busy=false;A3D_GC.last=r;
      bimGcKeep({match:r.match,max:r.gpu?r.gpu.max:null,rms:r.gpu?r.gpu.rms:null,info:r.info,why:r.why||'',at:r.at,use:r.match});
      bimGcRender();
      return JSON.parse(JSON.stringify(r));
    });
  }
  /* the switch: the GPU only where this device's check matched and the owner left it on; else the CPU reference */
  function bimGcUseGpu(){var v=bimGcVerdict();return !!(v&&v.match&&v.use);}
  function bimGcSetUse(on){var v=bimGcVerdict();if(!v||!v.match)return false;v.use=!!on;bimGcKeep(v);bimGcRender();return true;}
  function bimGcDiffuseRun(a,n,alpha,steps){
    if(!bimGcUseGpu())return Promise.resolve({grid:bimGcDiffuse(a,n,alpha,steps,false),on:'cpu'});
    return bimGcGpuDiffuse(a,n,alpha,steps).then(function(g){return {grid:Array.prototype.slice.call(g),on:'gpu'};},
      function(e){console.warn('[BIM] GPU compute failed; the CPU runs',e);return {grid:bimGcDiffuse(a,n,alpha,steps,false),on:'cpu'};});
  }
  function bimGcFmt(v){return v===null||v===undefined?'-':(v===0?'0':v.toExponential(2));}
  function bimGcRender(){
    var d=document.getElementById('a3d-gc'),r=A3D_GC.last,v=bimGcVerdict(),h;
    if(!A3D_GC.open){if(d)d.parentNode.removeChild(d);return;}
    if(!d){d=document.createElement('div');d.id='a3d-gc';d.className='a3d-fop a3d-pfm a3d-gc';d.setAttribute('role','dialog');d.setAttribute('aria-label','GPU check');document.body.appendChild(d);}
    h='<div class="a3d-fop-h"><b>GPU Check</b><span>whether this device\'s GPU may run the simulations</span><button type="button" data-gcact="close">Close</button></div>'+
      '<div class="a3d-pfm-sec"><button type="button" data-gcact="run"'+(A3D_GC.busy?' disabled':'')+'>'+(A3D_GC.busy?'Running...':'Run the check')+'</button>'+
      '<span>Diffusion on an 18 x 18 grid, 100 steps; the GPU must match the CPU\'s double precision within '+BIM_GC.tol.toExponential(0)+'</span></div>';
    if(r)h+='<table class="a3d-pfm-t" data-gcres="1"><tr><th></th><th>Largest difference</th><th>RMS</th><th>Time</th></tr>'+
      '<tr><td>CPU, double (the reference)</td><td class="n">0</td><td class="n">0</td><td class="n">'+r.cpuMs.toFixed(1)+' ms</td></tr>'+
      '<tr><td>CPU, single</td><td class="n">'+bimGcFmt(r.single.max)+'</td><td class="n">'+bimGcFmt(r.single.rms)+'</td><td class="n">'+r.f32Ms.toFixed(1)+' ms</td></tr>'+
      '<tr><td>GPU'+(r.info?' ('+bimEsc(r.info)+')':'')+'</td><td class="n">'+(r.gpu?bimGcFmt(r.gpu.max):'-')+'</td><td class="n">'+(r.gpu?bimGcFmt(r.gpu.rms):'-')+'</td><td class="n">'+(r.gpuMs!==undefined?r.gpuMs.toFixed(1)+' ms':'-')+'</td></tr></table>';
    h+='<div class="a3d-hub-msg" data-gcverdict="1" role="status">'+(v?(v.match?'This device\'s GPU matches: the simulations may use it.':'The CPU runs the simulations here: '+bimEsc(v.why||'the GPU did not match the reference')+'.'):'Not checked on this device yet: the CPU runs the simulations.')+'</div>';
    if(v&&v.match)h+='<label class="a3d-pfm-sec"><input type="checkbox" data-gcuse="1"'+(v.use?' checked':'')+'> Use the GPU where it matches</label>';
    h+='<div class="a3d-fop-note">The verdict is this device\'s, kept by this browser. The time includes starting the GPU the first time; the fixture is small, so the CPU is often quicker here.</div>';
    d.innerHTML=h;
  }
  function bimGcOpen(){A3D_GC.open=true;bimGcWire();bimGcRender();return true;}
  function bimGcClose(){A3D_GC.open=false;bimGcRender();}
  function bimGcWire(){
    if(A3D_GC.wired)return;
    A3D_GC.wired=true;
    document.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('#a3d-gc [data-gcact]'):null,a;
      if(!b)return;
      a=b.getAttribute('data-gcact');
      if(a==='close')bimGcClose();else if(a==='run'&&!A3D_GC.busy)bimGcCheck();
    });
    document.addEventListener('change',function(ev){var t=ev.target;if(t&&t.getAttribute&&t.getAttribute('data-gcuse')&&t.closest('#a3d-gc'))bimGcSetUse(t.checked);});
  }
export { bimGcCheck, bimGcClose, bimGcDiffuseRun, bimGcGpuDiffuse, bimGcOpen, bimGcSetUse, bimGcVerdict };
