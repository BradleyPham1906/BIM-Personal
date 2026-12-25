import { A3D_RG, bimRgClose, bimRgGestureOn, bimRgOpen, bimRgRun } from '../xr/hand-ring-ui.js';

  /* ================= __acad3dV372: the tool ring's hooks, for its browser check ================= */
  window.__acad3dV372='V372 the tool ring: the app\'s tools around the hand (docs/work-orders/v372/SPEC.md)';
  window.__a3dRing={
    open:function(o){return bimRgOpen(o||{by:'button'});},
    close:function(){return bimRgClose('hook');},
    run:function(id){return bimRgRun(id);},
    state:function(){
      var G=A3D_RG;
      return {open:G.open,side:G.side,by:G.by,c:G.c?G.c.slice():null,R:G.R,a0:G.a0?G.a0.slice():null,slots:G.slots?G.slots.slice():null,
        lit:G.lit,prog:{left:G.prog.left,right:G.prog.right},log:G.log.slice(),gesture:bimRgGestureOn()};
    }
  };
