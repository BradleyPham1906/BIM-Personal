import { A3D } from './state.js';

/* core/app-util.js -- V330: the engine's two most shared helpers, out of bim/csg-booleans.js, so that file and the
   building's other files can leave (docs/research/plan-building-handover.md): the toast every part of the app speaks
   through, and an object of the model by its id. */
  /* __acad3dV114: published for the chrome outside this engine -- the quick-access bar, the command
     palette, the project tabs and the Start page all toast through it (V120). */
  window.__a3dToast=function(m){return a3dToast(m);};
  /* also: a notice of the app's own (V417): it stands under a message still in view, and does not take its place */
  function a3dToast(msg,also){
    try{
      var tx=document.getElementById('a3d-toast');
      if(!tx){
        tx=document.createElement('div');
        tx.id='a3d-toast';
        tx.style.cssText='position:fixed;left:calc((100vw + var(--a3d-left-w,0px) - var(--right-w,0px)) / 2);transform:translateX(-50%);top:calc(var(--a3d-top-h,52px) + 56px);width:max-content;box-sizing:border-box;max-width:min(560px,calc(100vw - var(--a3d-left-w,0px) - var(--right-w,0px) - 32px));background:var(--n-2);color:var(--n-ink);border:1px solid var(--n-line);border-radius:var(--r-button);padding:8px 14px;font-size:var(--t-small);z-index:calc(var(--z-top) + 1);opacity:0;transition:opacity .25s;pointer-events:none;';
        /* __acad3dV199: at the top of the drawing area, under its header: at the bottom it covered the tool bar and the
           status bar (SNAP on a phone) */
        /* __acad3dV115: on the page, not inside the drawing area: the Start page sits above the
           drawing area, and a message about what just happened there has to be seen */
        document.body.appendChild(tx);
      }
      /* __acad3dV99: toasts raised in the same turn stack, so a consequence is not hidden
         by the summary of the action that caused it */
      if((a3dToast._same||(also&&tx.style.opacity==='1'))&&tx.textContent){
        var lines=(tx.textContent+'\n'+msg).split('\n');
        tx.textContent=lines.slice(Math.max(0,lines.length-4)).join('\n');
      }else tx.textContent=msg;
      tx.style.whiteSpace='pre-line';
      if(!a3dToast._same){a3dToast._same=true;setTimeout(function(){a3dToast._same=false;},0);}
      tx.style.opacity='1';
      if(a3dToast._t)clearTimeout(a3dToast._t);
      a3dToast._t=setTimeout(function(){tx.style.opacity='0';},also?5000:2600);
    }catch(e2){}
  }
  function objById(id){
    var i;
    for(i=0;i<A3D.objs.length;i++)if(A3D.objs[i].id===id)return A3D.objs[i];
    return null;
  }
export { a3dToast, objById };
