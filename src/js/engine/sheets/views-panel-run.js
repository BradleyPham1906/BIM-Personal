import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimUnFeet } from '../properties/units-project.js';
import { A3D_CLB } from '../site-analysis/climate-board.js';
import { VIEWS } from '../editing/modify-toolbox.js';
import { bimShellDrawer, bimShellOverlay } from '../assets/library-drag.js';
import { saveSoon } from '../core/objects-save.js';
import { bimSaveCurrentView } from '../views/saved-views.js';
import { bimScSaid } from './view-scales.js';
import { bimResolveViewportSource, bimSheetViewRefresh } from './sheets.js';
import { bimSheetOnScreen } from './present.js';
import { bimLayoutNew } from './layout-tabs.js';
import { bimLoOpenSheet } from './layout-open.js';
import { bimBrdEditing, bimBrdRec } from './board-figures.js';
import { bimBrdRedraw } from './board-edit.js';
import { bimBobBox, bimBobFind } from './board-objects.js';
import { A3D_BMAP, bimBmapFit, bimBmapSources } from './board-map.js';
import { bimBdeFigBox, bimBdeSel, bimBdeSelect, bimBdeWork } from './board-design-edit.js';
import { bimLdrDimSync } from './layout-draw.js';
import { A3D_LDR, bimLdrMm, bimLdrOn, bimLdrPage, bimLdrPx, bimLdrStage } from './layout-view.js';
import { bimLdrKeep, bimLdrTool } from './layout-draw-run.js';
import { bimLdrOverlay } from './layout-point.js';
import {
  bimVd3d, bimVdAt, bimVdFree, bimVdGroups, bimVdRefit, bimVdSay, bimVdSig, bimVdSize
} from './views-panel.js';
import { bimTbRoom, bimTbWhole } from './title-block-run.js';
import { bimTbeEnd } from './title-block-edit.js';
import { bimTbDrop, bimTbListPress } from './title-block-list.js';
import { bimPxAll } from './page-parents.js';
import { bimPresPanelRefresh } from './presentation-panel.js';

/* views-panel-run.js -- V394 (docs/work-orders/v394/SPEC.md): a view dragged from the list in Presentation onto the sheet, or placed by a press;
   Update all views. The pointer is followed with pointer events, so a finger and a pen drag as a mouse does. */
var A3D_VD={open:true,drag:null,skip:false};
function bimVdHtml(){
  var G,on={},h,n=bimVdPicked().length;
  bimVdEach(function(v,B){var s=v.src||v.kind+':'+v.refId,b=B.num||B.number||B.name||'a sheet';on[s]=on[s]||[];if(on[s].indexOf(b)<0)on[s].push(b);});
  G=bimVdGroups(A3D.levels,['front','back','left','right'].map(function(k){return [k,VIEWS[k].label];}),A3D.views);
  h='<div class="a3d-vd"><div class="a3d-vdbar">'+
    '<button type="button" class="a3d-prpbtn" data-vd="update" title="Draw the views on the sheets again, and fit the ones nobody has scaled or moved to the design as it is now">'+bimVdWord(n)+'</button>'+
    '<button type="button" class="a3d-prpbtn" data-vd="save" title="Keep the model\'s view on the screen, to place on a sheet"'+(A3D_CLB.open||bimSheetOnScreen()?' disabled':'')+'>+ Save this view</button></div>'+
    '<div class="a3d-vdlist">';
  G.forEach(function(g){
    h+='<div class="a3d-vdh">'+g.name+'</div>';
    g.rows.forEach(function(r){
      var L=on[r.src];
      h+='<button type="button" class="a3d-vdrow" data-vdsrc="'+bimEsc(r.src)+'" title="Drag it onto the sheet, or press it"><span>'+bimEsc(r.name)+'</span>'+(L?'<small title="On '+bimEsc(L.join(', '))+'">on '+(L.length>1?L.length+' sheets':bimEsc(L[0]))+'</small>':'')+'</button>';
    });
  });
  return h+'</div></div>';
}
function bimVdWord(n){return n?'Update '+n+' view'+(n===1?'':'s'):'Update all views';}
/* every placed view, on drawing sheets, boards and plain sheets: fn(view, sheet) */
function bimVdEach(fn){
  bimPxAll().forEach(function(B){(B.objs||[]).forEach(function(n){if(n.t==='map')fn(n,B);});});
  A3D.sheets.forEach(function(s){s.viewports.forEach(function(v){if(v.kind!=='schedule')fn(v,s);});});
}
/* the views chosen on the open sheet */
function bimVdPicked(){
  var W=A3D_CLB.open&&bimBrdEditing()?bimBdeWork():null;
  return W?bimBdeSel(W).filter(function(id){return bimBobFind(W.objs,id).n.t==='map';}):[];
}
/* the button follows what is chosen on the sheet */
function bimVdSync(){var b=document.querySelector('#a3d-leftpanel [data-vd="update"]'),w=b&&bimVdWord(bimVdPicked().length);if(b&&b.textContent!==w)b.textContent=w;}
function bimVdUpdate(){
  var ids=bimVdPicked(),here=ids.length?bimBrdRec():null,r={n:0,fit:0,sheets:0,gone:[]},seen=[],todo=[];
  bimVdEach(function(v,B){
    var m,e,F;
    if(here&&(B!==here||ids.indexOf(v.id)<0))return;
    m=/^(plan|elevation|view):(.+)$/.exec(v.src||'');
    e=bimResolveViewportSource(m?{kind:m[1],refId:m[2]}:v);
    if(e.error){r.gone.push((v.nm||v.label||'a view')+' on '+(B.num||B.number||B.name||'a sheet'));return;}
    r.n++;if(seen.indexOf(B)<0){seen.push(B);r.sheets++;}
    F=v.t==='map'?bimVdRefit(v,bimBmapFit):null;
    if(F)todo.push([B,v.id,F]);
  });
  if(todo.length){
    r.fit=todo.length;pushUndo();
    todo.forEach(function(q){
      q[0].objs=q[0].objs.map(function(n){
        var c;
        if(n.id!==q[1])return n;
        c=JSON.parse(JSON.stringify(n));c.den=q[2].den;c.px=q[2].px;c.py=q[2].py;c.af=bimVdSig(c);
        return c;
      });
    });
    seen.forEach(function(B){if(B.objs)bimLdrDimSync(B.objs);});
    saveSoon();
  }
  A3D_BMAP.img={};
  if(A3D_CLB.open)bimBrdRedraw();else if(bimSheetOnScreen())bimSheetViewRefresh();
  bimPresPanelRefresh();
  a3dToast(bimVdSay(r));
  return r;
}
/* ---- a view put on the sheet ---- */
/* a sheet to draw on is open: the one on the screen, or a new one */
function bimVdSheet(){
  if(bimLdrOn())return true;
  if(bimSheetOnScreen()&&A3D.activeSheetId)return !!bimLoOpenSheet(A3D.activeSheetId)&&bimLdrOn();
  return !!bimLayoutNew()&&bimLdrOn();
}
function bimVdName(src){
  var L=bimBmapSources(),i;
  for(i=0;i<L.length;i++)if(L[i].kind+':'+L[i].refId===src)return L[i].label;
  return '';
}
/* at: [x, y] mm on the paper, or null for the first free place */
function bimVdPlace(src,at){
  var pg,s,W,n,F,b,name=bimVdName(src),made,box;
  if(src.indexOf('tb:')===0)return bimTbDrop(src.slice(3));   /* __acad3dV419 */
  bimTbeEnd();
  if(!name){a3dToast('That view is no longer in the project');return null;}
  if(!bimVdSheet())return null;
  pg=bimLdrPage();s=bimVdSize(pg);W=bimBdeWork();box=bimBdeFigBox(W);
  b=at?bimVdAt(pg,at,s):bimVdFree(pg,s,W.objs.filter(function(q){return q.t!=='border'&&!bimTbWhole(q);}).map(function(q){return bimBobBox(q,box);}).filter(function(q){return !!q;}).concat(bimTbRoom(W.objs)));   /* __acad3dV422: a title block the size of the page */
  n={t:'map',x:b.x,y:b.y,w:b.w,h:b.h,src:src,nm:name};
  F=bimBmapFit(n);n.den=F.den;n.px=F.px;n.py=F.py;n.af=bimVdSig(n);
  bimLdrTool('select');
  made=bimLdrKeep([n],'');
  if(!made)return null;
  bimBdeSelect(made);bimLdrOverlay();
  a3dToast(name+(bimVd3d(src,A3D.views)?' placed as a picture':' placed at '+bimScSaid(n.den,bimUnFeet()))+'. Drag it to move it, its corners to size it');
  return made[0];
}
/* ---- the pointer ---- */
function bimVdGhost(ev){
  var D=A3D_VD.drag,g=D.g,S=bimLdrOn()?bimLdrStage():null,r=S&&S.getBoundingClientRect(),pg,s,b,q,p,on;
  D.at=null;D.ok=false;
  if(D.src.indexOf('tb:')!==0&&S&&ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom){
    pg=bimLdrPage();p=bimLdrMm(ev);s=bimVdSize(pg);q=1/bimLdrPx();
    on=p[0]>=0&&p[1]>=0&&p[0]<=pg.w&&p[1]<=pg.h;
    b=on?bimVdAt(pg,p,s):{x:p[0]-s.w/2,y:p[1]-s.h/2,w:s.w,h:s.h};
    g.className='a3d-vdghost'+(on?'':' off');
    g.style.left=r.left+A3D_LDR.x+b.x*q+'px';g.style.top=r.top+A3D_LDR.y+b.y*q+'px';g.style.width=b.w*q+'px';g.style.height=b.h*q+'px';
    g.firstChild.textContent=on?D.name:'Drop it on the sheet';
    D.ok=on;D.at=on?p:null;
    return;
  }
  p=document.getElementById('a3d-shell');p=p&&p.getBoundingClientRect();
  on=!p||ev.clientX>p.right;
  D.ok=on&&(!S||D.src.indexOf('tb:')===0);
  g.className='a3d-vdghost chip';g.style.width=g.style.height='';
  g.style.left=ev.clientX+12+'px';g.style.top=ev.clientY+12+'px';
  g.firstChild.textContent=D.name+(D.ok?S?': let go to use it here':': let go for a new sheet':'');
}
function bimVdEnd(){
  var D=A3D_VD.drag;
  A3D_VD.drag=null;
  window.removeEventListener('pointermove',bimVdMove,true);window.removeEventListener('pointerup',bimVdUp,true);
  window.removeEventListener('pointercancel',bimVdEnd,true);
  if(D&&D.g&&D.g.parentNode)D.g.parentNode.removeChild(D.g);
  document.body.classList.remove('a3d-vding');
}
function bimVdMove(ev){
  var D=A3D_VD.drag,sh;
  if(!D||ev.pointerId!==D.id)return;
  if(!D.g){
    if(Math.abs(ev.clientX-D.x)+Math.abs(ev.clientY-D.y)<7)return;
    D.g=document.createElement('div');D.g.innerHTML='<span></span>';document.body.appendChild(D.g);
    document.body.classList.add('a3d-vding');
  }
  ev.preventDefault();
  if(bimShellOverlay()&&!D.shut){sh=document.getElementById('a3d-leftpanel').getBoundingClientRect();if(ev.clientX>sh.right-24||ev.clientX-D.x>70){D.shut=true;bimShellDrawer(false);}}
  bimVdGhost(ev);
}
function bimVdUp(ev){
  var D=A3D_VD.drag;
  if(!D||ev.pointerId!==D.id)return;
  if(D.g){A3D_VD.skip=true;setTimeout(function(){A3D_VD.skip=false;},0);bimVdGhost(ev);}
  bimVdEnd();
  if(!D.g)return;   /* not dragged: the click that follows places it */
  if(D.ok)bimVdPlace(D.src,D.at);
}
/* Escape during a drag: true when there was one to stop (asked first by the key chain, ui/touch-input.js) */
function bimVdStop(){
  if(!A3D_VD.drag||!A3D_VD.drag.g)return false;
  A3D_VD.skip=true;bimVdEnd();setTimeout(function(){A3D_VD.skip=false;},400);   /* the button is still down: its click places nothing */
  return true;
}
function bimVdDown(ev){
  var b=ev.target.closest?ev.target.closest('[data-vdsrc]'):null;
  if(!b||ev.button>0||A3D_VD.drag)return;
  A3D_VD.skip=false;   /* a new press is its own */
  A3D_VD.drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,src:b.getAttribute('data-vdsrc'),name:b.getAttribute('data-vdnm')||b.firstChild.textContent,g:null};
  window.addEventListener('pointermove',bimVdMove,true);window.addEventListener('pointerup',bimVdUp,true);
  window.addEventListener('pointercancel',bimVdEnd,true);
}
function bimVdWire(panel){
  panel.addEventListener('pointerdown',bimVdDown);
  panel.addEventListener('toggle',function(ev){if(ev.target.classList&&ev.target.classList.contains('a3d-vd'))A3D_VD.open=ev.target.open;},true);
  panel.addEventListener('click',function(ev){
    var b=ev.target.closest?ev.target.closest('[data-vdsrc],[data-vd]'):null;
    if(!b||b.disabled)return;
    if(b.hasAttribute('data-vdsrc')){
      if(A3D_VD.skip)return;
      if(b.getAttribute('data-vdsrc').indexOf('tb:')===0){b=[b.getAttribute('data-vdsrc').slice(3),b.getBoundingClientRect()];bimTbListPress(b[0],b[1].left,b[1].bottom+4);return;}   /* __acad3dV419 */
      if(bimShellOverlay())bimShellDrawer(false);
      bimVdPlace(b.getAttribute('data-vdsrc'),null);
    }else if(b.getAttribute('data-vd')==='update')bimVdUpdate();
    else bimSaveCurrentView();
  });
}
window.__a3dVd={place:function(src,at){return bimVdPlace(src,at||null);},update:function(){return bimVdUpdate();}};
export { bimVdHtml, bimVdSheet, bimVdStop, bimVdSync, bimVdUpdate, bimVdWire };
