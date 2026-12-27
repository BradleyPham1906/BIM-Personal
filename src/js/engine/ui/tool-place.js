import { paint } from '../map/terrain-3d.js';
import { bimLtMenuOpen } from '../sheets/layout-tabs.js';
import { A3D_TG, bimTgFit, bimTgWays } from './tool-bar.js';
import { bimCsGet, bimCsKeep } from './clean-screen.js';

/* tool-place.js -- V394 (docs/work-orders/v394/SPEC.md): the step's toolbar stands where the person puts it: at the foot, the top or a side of
   the drawing. Its grip is dragged, or pressed for the four places, or moved with the arrow keys. A phone keeps it at the foot.
   Where it stands is kept with the screen (clean-screen.js, a3dScreen.bar). */
var BIM_TB_PLACES=[['foot','At the foot'],['top','At the top'],['left','At the left'],['right','At the right']];
var A3D_TB={drag:null,skip:false};
function bimTbValid(p){return /^(foot|top|left|right)$/.test(p||'')?p:'foot';}
/* the edge a point is nearest to, as a share of the box's own sides, so a wide window does not favour its top and foot. r {x, y, w, h}; now, the
   place it has: another edge must be clearly nearer, so the bar does not flicker between two */
function bimTbEdge(r,x,y,now){
  var d={left:(x-r.x)/r.w,right:1-(x-r.x)/r.w,top:(y-r.y)/r.h,foot:1-(y-r.y)/r.h},k,best=bimTbValid(now);
  for(k in d)if(d[k]<d[best]-0.06)best=k;
  return best;
}
function bimTbNow(){return bimTbValid(bimCsGet().bar);}
function bimTbApply(){
  var p=bimTbNow(),b=document.body;
  BIM_TB_PLACES.forEach(function(q){b.classList.toggle('a3d-tb-'+q[0],q[0]===p&&p!=='foot');});
  return p;
}
function bimTbSet(p){
  p=bimTbValid(p);
  if(p===bimTbNow())return p;
  bimCsGet().bar=p;bimCsKeep();bimTbApply();bimTgFit();paint();
  return p;
}
function bimTbGrip(){
  return '<button type="button" class="a3d-cgrip" data-cs="place" aria-haspopup="menu" aria-label="Move the toolbar" title="Drag to another edge, or press for the places"><i></i></button>';
}
function bimTbMenu(){
  var g=document.querySelector('#a3d-ctools .a3d-cgrip'),r=g.getBoundingClientRect(),now=bimTbNow();
  bimLtMenuOpen(r.left,r.top-150>60?r.top-150:r.bottom+6,BIM_TB_PLACES.map(function(q){return [q[1]+(q[0]===now?' (now)':''),q[0]];}),bimTbSet);
}
function bimTbMove(ev){
  var D=A3D_TB.drag,v,r;
  if(!D||ev.pointerId!==D.id)return;
  if(!D.on&&Math.abs(ev.clientX-D.x)+Math.abs(ev.clientY-D.y)<8)return;
  D.on=true;ev.preventDefault();document.body.classList.add('a3d-tbdrag');
  v=document.querySelector('#acad3d .a3d-vp').getBoundingClientRect();r={x:v.left,y:v.top,w:v.width,h:v.height};
  bimTbSet(bimTbEdge(r,ev.clientX,ev.clientY,bimTbNow()));
}
function bimTbUp(ev){
  var D=A3D_TB.drag;
  if(!D||(ev&&ev.pointerId!==D.id))return;
  A3D_TB.drag=null;document.body.classList.remove('a3d-tbdrag');
  window.removeEventListener('pointermove',bimTbMove,true);window.removeEventListener('pointerup',bimTbUp,true);window.removeEventListener('pointercancel',bimTbUp,true);
  if(D.on){A3D_TB.skip=true;setTimeout(function(){A3D_TB.skip=false;},0);}
}
/* on the toolbar itself, which stays while its buttons are drawn again */
function bimTbWire(bar){
  bar.addEventListener('pointerdown',function(ev){
    if(ev.button>0||!ev.target.closest('.a3d-cgrip'))return;
    A3D_TB.drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,on:false};
    window.addEventListener('pointermove',bimTbMove,true);window.addEventListener('pointerup',bimTbUp,true);window.addEventListener('pointercancel',bimTbUp,true);
  });
  bar.addEventListener('click',function(ev){
    if(!ev.target.closest('.a3d-cgrip'))return;
    ev.stopPropagation();
    if(!A3D_TB.skip)bimTbMenu();
  });
  bar.addEventListener('contextmenu',function(ev){var s=ev.target.closest('.a3d-ct.ways');ev.preventDefault();if(!s)bimTbMenu();else if(!A3D_TG.held)bimTgWays(s);});   /* __acad3dV405: a tool's other ways */
  bar.addEventListener('keydown',function(ev){
    var k={ArrowUp:'top',ArrowDown:'foot',ArrowLeft:'left',ArrowRight:'right'}[ev.key];
    if(!k||!ev.target.closest('.a3d-cgrip'))return;
    ev.preventDefault();ev.stopPropagation();bimTbSet(k);
  });
}
export { bimTbApply, bimTbGrip, bimTbNow, bimTbValid, bimTbWire };
