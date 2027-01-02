import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { camVecs } from '../core/mesh-primitives.js';
import { A3D_SNAP, bimObjOffset, bimSnapCandidates, bimSyncStatusHint } from '../drawing/plan-mode-sketch.js';
import { bimLayerById, bimLayerEff, bimLayerShown, bimLayerZero } from '../layers/layer-rules.js';
import { A3D_UNITS, bimDispLen, bimTrimNum } from '../properties/palette.js';
import { bimUnFeet } from '../properties/units-project.js';
import { bimClbEl } from '../site-analysis/climate-board.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimDgPoints, bimDgSolid } from '../gizmo/drag-snaps.js';
import { bimWorldBounds } from '../ui/chrome-framing.js';
import { bimObjectLevelId } from '../views/saved-views.js';
import { bimScSaid } from './view-scales.js';
import { bimResolveViewportSource } from './sheets.js';
import { bimLtMenuOpen } from './layout-tabs.js';
import { bimBoardById } from './boards.js';
import { A3D_BRD } from './board-edit.js';
import { bimTsEdit, bimTsFind, bimTsOf, bimTsStack } from './type-set.js';
import { bimBobFind, bimBobMax, bimBobNewId } from './board-objects.js';
import { bimLvTokens } from './live-text.js';
import { A3D_TS, bimTsStyles } from './type-draw.js';
import { bimBmapFit, bimBmapSources } from './board-map.js';
import {
  A3D_BDE, bimBdeCommit, bimBdePickable, bimBdeSelect, bimBdeSet, bimBdeWork
} from './board-design-edit.js';
import { bimTsGiveNow } from './type-panel.js';
import {
  bimLdrAlias, bimLdrCatch, bimLdrDimVal, bimLdrFlat, bimLdrFrameOf, bimLdrIn, bimLdrMake, bimLdrMany,
  bimLdrOrtho, bimLdrPoints, bimLdrR, bimLdrSay, bimLdrToPaper, bimLdrToolOf, bimLdrTyped
} from './layout-draw.js';
import {
  A3D_LDR, bimLdrFrame, bimLdrK, bimLdrLeave, bimLdrOn, bimLdrPage, bimLdrPx, bimLdrStage, bimLdrViewNow
} from './layout-view.js';
import { bimLdrOverlay } from './layout-point.js';
import { bimLvTextPatch } from './live-edit.js';
import { bimVd3d, bimVdSig } from './views-panel.js';
import { bimTbTokens, bimTbWords } from './title-block.js';
import { bimTbAll } from './title-block-run.js';
import { bimTbeEnd, bimTbeOn } from './title-block-edit.js';
import { bimVlIn } from './view-layers-run.js';
import { bimMkIs } from './page-markup.js';
import { A3D_MK, bimMkAgain, bimMkEnd, bimMkPoint } from './page-markup-run.js';
import { bimMtKey } from './markup-tools-run.js';
import { bimSmkPlace } from './sheet-marks.js';
import { A3D_PXG, bimPxTake } from './page-guides.js';
import {
  A3D_FW, bimFwHead, bimFwIn, bimFwJoinTo, bimFwOf, bimFwPlace, bimFwPut, bimFwUnder
} from './type-flow-run.js';

/* layout-draw-run.js -- drawing on a sheet (docs/work-orders/v390/SPEC.md): the tool in hand, its points by pointer, finger or typing, what they
   catch, and the preview. What the points make is layout-draw.js; the paper on the screen is layout-view.js. Millimetres on the paper. */

/* a dimension's words: typed ones, or its length, in the project's unit through a viewport, in millimetres or inches on the paper itself */
function bimLdrImp(){return /^(ft|in|ftin|ft-in)$/.test(A3D_UNITS.key);}
function bimLdrPaperLen(mm){return bimLdrImp()?bimTrimNum((mm/25.4).toFixed(2))+'"':bimTrimNum(mm.toFixed(1))+' mm';}
function bimLdrDimText(n){var v=bimLdrDimVal(n);return n.s||(n.fr||n.den>1?bimDispLen(v):bimLdrPaperLen(v*1000));}

/* ---- what can be caught ---- */
function bimLdrCam(F){
  var m=/^(plan|elevation|view):(.+)$/.exec(F.src||''),r=m?bimResolveViewportSource({kind:m[1],refId:m[2]}):null;
  return r&&!r.error&&r.cam&&!r.fixed?r:null;
}
/* the model's points a viewport shows, on the paper */
function bimLdrModelPts(F){
  var S=bimLdrCam(F),out=[],V,c,lv=null,seen={};
  if(!S)return out;
  c=S.cam;V=camVecs({yaw:c.yaw,pitch:c.pitch,dist:1,tx:c.tx,ty:c.ty,tz:c.tz});
  function add(x,y,z,k){
    var dx=x-c.tx,dy=y-c.ty,dz=z-c.tz,p,s;
    if(out.length>=6000)return;
    p=bimLdrToPaper(F,[dx*V.r[0]+dy*V.r[1]+dz*V.r[2],dx*V.u[0]+dy*V.u[1]+dz*V.u[2]]);
    if(!bimLdrIn(F,p))return;
    s=Math.round(p[0]*20)+','+Math.round(p[1]*20)+k;if(seen[s])return;seen[s]=1;
    out.push([p[0],p[1],k==='mid'?'mid':'end',F.id]);
  }
  A3D.levels.forEach(function(l){if(l.id===S.levelId)lv=l;});
  if(lv)bimSnapCandidates(lv.elev,null).forEach(function(p){add(p[0],lv.elev,p[1],p[2]);});
  A3D.objs.forEach(function(o){
    if(!bimLayerShown(o)||(S.levelFilter&&bimObjectLevelId(o)&&bimObjectLevelId(o)!==S.levelId))return;
    if(bimDgSolid(o))bimDgPoints(o).forEach(function(p){add(p[0],p[1],p[2],p[3]);});
    else if(!lv&&o.t==='solid')bimLdrBox(o,add);
  });
  return out;
}
/* a wall in an elevation: its corners */
function bimLdrBox(o,add){
  var L=o.bim&&o.bim.centerline,q=bimObjOffset(o),b=bimWorldBounds([o.id]);
  if(!b)return;
  if(L)L.forEach(function(p){add(p[0]+q[0],b.mn[1],p[1]+q[2],'end');add(p[0]+q[0],b.mx[1],p[1]+q[2],'end');});
}
function bimLdrCatchable(){
  var C=A3D_LDR.cache,W;
  if(C)return C;
  W=bimBdeWork();C=A3D_LDR.cache={W:W,L:[],page:bimLdrPage()};
  C.L=bimLdrPoints(W.objs.filter(function(n){return bimBdePickable(W,n.id)||n.t==='map'||n.t==='border'||n.t==='tblock';}));
  W.objs.forEach(function(n){if(n.t==='map')try{C.L=C.L.concat(bimVlIn(n,function(){return bimLdrModelPts(n);}));}catch(e){console.warn('[BIM] A viewport\'s points could not be read',e);}});
  return C;
}
/* the pointer's point: caught, squared, or on the grid */
function bimLdrTake(p,from,skip){
  var s=null,P=A3D_LDR,L;
  if(A3D_SNAP.point){
    L=bimLdrCatchable().L;
    if(P.pts.length)L=L.concat(P.pts.map(function(q){return [q[0],q[1],'end',null];}));
    if(skip)L=L.filter(function(q){return !(Math.abs(q[0]-skip[0])<0.01&&Math.abs(q[1]-skip[1])<0.01);});
    s=bimLdrCatch(p,L,A3D_SNAP.pxThreshold*bimLdrPx());
  }
  P.snap=s;
  A3D_PXG.hit=null;
  if(s)return s.p;
  s=bimPxTake(p,from,A3D_SNAP.ortho&&from?bimLdrOrtho(from,p):null);   /* __acad3dV423: a margin, a column or a guide */
  if(s)return s;
  if(A3D_SNAP.grid)p=[Math.round(p[0]),Math.round(p[1])];
  if(A3D_SNAP.ortho&&from)p=bimLdrOrtho(from,p);
  return p;
}

/* ---- the tool in hand ---- */
function bimLdrTool(k,load){
  var P=A3D_LDR,b,L,i;
  if(!load&&!bimLdrTool.busy)A3D_FW.load=null;   /* __acad3dV423: a text in hand is put down */
  if((k==='dim'||k==='map'||k==='smark'||bimMkIs(k))&&bimTbeOn()){P.word='';bimSyncStatusHint();a3dToast('A title block holds lines, shapes, text and pictures');return;}   /* __acad3dV419 */
  if(!bimLdrTool.busy){bimLdrTool.busy=true;try{bimLdrFinish();}finally{bimLdrTool.busy=false;}}
  if(k!=='select'){if(P.vp)bimLdrLeave();P.last=k;if(A3D_BDE.sel.length)bimBdeSelect([]);}
  if(k!=='select'&&!A3D_MK.keep)A3D_MK.like=null;   /* __acad3dV428 */
  A3D_MK.add='';A3D_MK.cal='';A3D_MK.ink=null;   /* __acad3dV421 */
  P.tool=k;P.pts=[];P.typed='';P.word='';P.say='';P.snap=null;
  b=bimClbEl();L=b?b.querySelectorAll('[data-ldr^="t:"]'):[];
  for(i=0;i<L.length;i++)L[i].setAttribute('aria-pressed',String(L[i].getAttribute('data-ldr')==='t:'+k));
  b=bimLdrStage();if(b)b.setAttribute('data-tool',k);
  bimLdrOverlay();bimSyncStatusHint();
}
/* the objects a tool made, on the page, as one step; then back to Select, with Enter to take the tool again */
/* on: the layer it goes on, when that is not the current one (V421) */
/* also(objs): what else of the sheet changes in the same step (V434) */
function bimLdrKeep(L,say,on,also){
  var W=bimBdeWork(),ly=on||bimLayerById(A3D.activeLayer)||bimLayerZero(),st=ly?bimLayerEff(ly):null,made=[],P=A3D_LDR,k=P.tool;
  P.pts=[];P.typed='';
  if(!W||!L.length){bimLdrOverlay();bimSyncStatusHint();return null;}
  if(st&&!W.B.tbed&&(!st.on||st.frozen||st.locked)){a3dToast(on?'The layer '+ly.name+' is '+(st.locked?'locked':'off')+': change that in Layers first':'The current layer, '+ly.name+', is '+(st.locked?'locked':'off')+': pick another in Layers to draw');return null;}
  if(W.objs.length+L.length>bimBobMax()){a3dToast('A sheet holds '+bimBobMax()+' objects at most');return null;}
  if(also)also(W.objs);
  L.forEach(function(n){n.id=bimBobNewId(W.objs);if(ly)n.layer=ly.id;W.objs.push(n);made.push(n.id);});
  P.tool='select';
  if(!bimBdeCommit(W,null,[]))return null;
  P.last=k;P.say=say;bimSyncStatusHint();
  return made;
}
/* Enter, a right click, or another tool: a line or a polyline ends with the points it has */
function bimLdrFinish(closed){
  var P=A3D_LDR,p=P.pts,L=[],i,n;
  if(bimMkIs(P.tool))return bimLdrMany(P.tool)&&bimMkEnd();   /* __acad3dV421 */
  if(P.tool!=='line'&&P.tool!=='pline')return false;
  if(p.length<2){P.pts=[];return false;}
  if(P.tool==='pline'){n=bimLdrMake('pline',p,{closed:closed});if(n)L.push(n);}
  else{for(i=1;i<p.length;i++){n=bimLdrMake('line',[p[i-1],p[i]]);if(n)L.push(n);}if(closed&&p.length>2){n=bimLdrMake('line',[p[p.length-1],p[0]]);if(n)L.push(n);}}
  return !!bimLdrKeep(L,P.tool==='pline'?'Polyline drawn':L.length===1?'Line drawn':L.length+' lines drawn');
}
function bimLdrPoint(p){
  var P=A3D_LDR,k=P.tool,n,F,S,ky;
  P.typed='';P.pts.push(p);
  if(k==='tframe'&&A3D_FW.load&&P.pts.length===1&&(F=bimFwUnder(p))){P.pts=[];bimFwJoinTo(F);return;}   /* __acad3dV423 */
  if(k==='text'){P.pts=[];bimLdrWrite(p,null);return;}
  if(k==='smark'){P.pts=[];bimSmkPlace(p);return;}   /* __acad3dV432 */
  if(bimMkIs(k)){bimMkPoint(k);return;}   /* __acad3dV421 */
  if(k==='line'||k==='pline'){bimLdrOverlay();bimSyncStatusHint();return;}
  if(k==='dim'&&P.pts.length===2&&Math.abs(p[0]-P.pts[0][0])+Math.abs(p[1]-P.pts[0][1])<0.01){P.pts.pop();return;}
  if(P.pts.length<bimLdrToolOf(k)[3]){bimLdrOverlay();bimSyncStatusHint();return;}
  if(k==='map'){bimLdrViews(P.pts);return;}
  if(k==='tframe'){   /* __acad3dV418 */
    n=P.pts;S={x:Math.min(n[0][0],n[1][0]),y:Math.min(n[0][1],n[1][1]),w:Math.abs(n[0][0]-n[1][0]),h:Math.abs(n[0][1]-n[1][1])};
    if(S.w<5||S.h<3){P.pts=[n[0]];return;}
    P.pts=[];
    if(A3D_FW.load){if(!bimFwPlace(S))bimLdrOverlay();return;}   /* __acad3dV423 */
    bimLdrWrite([S.x,S.y],null,S);bimLdrOverlay();
    return;
  }
  if(k==='dim'){
    F=bimLdrFrameOf(bimLdrCatchable().W.objs,P.pts[0],P.pts[1]);
    if(F){
      S=bimLdrCam(F);ky=S?bimLdrFlat(S.cam):null;
      if(ky===null){P.pts=[];a3dToast('This viewport looks at an angle, so a length would read wrong: dimension a plan or an elevation');bimLdrOverlay();return;}
    }
    n=bimLdrMake('dim',P.pts,{frame:F,ky:ky});
    if(n)bimLdrKeep([n],'Dimension drawn: '+bimLdrDimText(n));else{P.pts=[];bimLdrOverlay();}
    return;
  }
  n=bimLdrMake(k,P.pts);
  if(!n){P.pts=[P.pts[0]];return;}
  bimLdrKeep([n],bimLdrToolOf(k)[1]+' drawn');
}
/* a new viewport's view: asked where it was drawn */
function bimLdrViews(pts){
  var n=bimLdrMake('map',pts),L=bimBmapSources(),S=bimLdrStage(),r=S.getBoundingClientRect(),q=A3D_LDR.z*bimLdrK();
  function make(v){
    var f;
    n.src=v;L.forEach(function(s){if(s.kind+':'+s.refId===v)n.nm=s.label;});
    f=bimBmapFit(n);n.den=f.den;n.px=f.px;n.py=f.py;n.af=bimVdSig(n);   /* __acad3dV394 */
    A3D_LDR.tool='map';bimLdrKeep([n],bimVd3d(v,A3D.views)?'3D view placed as a picture':'Viewport drawn at 1:'+n.den+'. Double-click it to pan and zoom in it');
  }
  if(!n){A3D_LDR.pts=[];a3dToast('A viewport is 10 mm wide and high at least');bimLdrOverlay();return;}
  if(!L.length){A3D_LDR.pts=[];a3dToast('There is no plan or view to show: add a level first');bimLdrOverlay();return;}
  if(L.length===1){make(L[0].kind+':'+L[0].refId);return;}
  bimLtMenuOpen(r.left+A3D_LDR.x+(n.x+n.w/2)*q-90,r.top+A3D_LDR.y+n.y*q+12,L.map(function(s){return [s.label,s.kind+':'+s.refId];}),make);
}

/* ---- words, typed where they stand ---- */
/* p: its corner, mm; id: the text whose words these are; fr: a new frame's box (V418). In a frame Enter starts a paragraph, and leaving it keeps
   the words */
/* mk (V421): what makes a markup of the words, instead of a text; pt: the size of its words */
function bimLdrWrite(p,id,fr,mk,pt){
  var S=bimLdrStage(),W=bimBdeWork(),f0=id?bimBobFind(W.objs,id):null,link=f0&&bimFwIn(W,f0.n),f=link?{n:bimFwHead(W,f0.n)}:f0,t=document.createElement('textarea'),q=A3D_LDR.z*bimLdrK(),St=bimTsStyles(),
    ps=A3D_TS.cur&&bimTsFind(St,'p',A3D_TS.cur)?A3D_TS.cur:fr&&bimTsFind(St,'p','body')?'body':'',
    tb=!!(W&&W.B.tbed),n0=mk||(f&&f.n.t==='mk')?{t:'text',fs:pt||f.n.ts}:f?f.n:ps?{t:'text',ps:ps}:{t:'text',fs:10},k=bimTsOf(n0,0,St),box=fr||(f&&f.n.fit!=='auto-w'?f0.n:null),done=false;
  if(!S)return;
  t.className='a3d-ldr-write'+(box?' fr':'');t.rows=1;t.value=f?tb?bimTbWords(f.n.s,bimTbAll()):f.n.s||'':'';
  t.setAttribute('aria-label',box?'Text in the frame: Enter starts a paragraph, Escape or a click outside keeps it':'Text on the sheet: Enter keeps it, Shift and Enter starts a line, Escape leaves it');
  t.style.left=(A3D_LDR.x+p[0]*q)+'px';t.style.top=(A3D_LDR.y+p[1]*q)+'px';t.style.fontSize=Math.max(9,k.fs*0.352778*q)+'px';
  t.style.fontFamily=bimTsStack(k.ff);t.style.fontWeight=k.fw;t.style.fontStyle=k.it?'italic':'normal';t.style.lineHeight=k.lh;t.style.textAlign=k.al;t.style.color=k.col;
  if(box){t.style.width=(box.w*q+13)+'px';t.style.minHeight=(box.h*q+7)+'px';}
  function grow(){
    t.style.height='auto';t.style.height=t.scrollHeight+'px';
    if(!box)t.style.width=Math.max(90,Math.max.apply(null,t.value.split('\n').map(function(l){return l.length;}))*k.fs*0.352778*q*0.62+24)+'px';
  }
  function end(keep){   /* the id of the text the words are in, or null */
    var s=t.value.replace(/\s+$/,''),n,made,E,Pt,k1;
    if(done)return null;
    if(box)keep=true;
    if(id&&t.selectionEnd>t.selectionStart&&!f.n.bind)A3D_TS.at={id:f.n.id,a:Math.min(t.selectionStart,s.length),b:Math.min(t.selectionEnd,s.length),t:s.slice(t.selectionStart,t.selectionEnd)};
    done=true;A3D_LDR.edit=null;
    if(t.parentNode)t.parentNode.removeChild(t);
    if(!keep||!s.trim()){if(!id)bimLdrTool('select');return keep&&id?id:null;}
    if(mk){made=mk(s);return made?made[0]:null;}   /* __acad3dV421 */
    if(f&&f.n.t==='mk'){if(s!==f.n.s)bimBdeSet(id,{s:s});return id;}
    if(tb)s=bimTbTokens(s,bimTbAll());   /* __acad3dV419: [Client] is the field */
    if(id){if(s!==f.n.s){E=bimTsEdit(f.n,s);if(tb){Pt=bimLvTextPatch(f.n,s);for(k1 in Pt)if(Pt.hasOwnProperty(k1))E[k1]=Pt[k1];}if(link)bimFwPut(id,E);else bimBdeSet(id,E);}else if(A3D_TS.tab)refreshProps();return id;}
    if(fr)n={t:'text',x:bimLdrR(fr.x),y:bimLdrR(fr.y),w:bimLdrR(fr.w),h:bimLdrR(fr.h),s:s,fit:'fixed'};
    else n=bimLdrMake('text',[p],{s:s,fs:10});
    if(ps){n.ps=ps;delete n.fs;}else if(fr)n.fs=10;
    if(tb&&bimLvTokens(s).length)n.bind={k:'tok'};
    A3D_LDR.tool=fr?'tframe':'text';made=bimLdrKeep([n],'Text written');
    if(made&&(fr||ps))bimBdeSelect(made);
    return made?made[0]:null;
  }
  t.addEventListener('input',grow);
  t.addEventListener('keydown',function(ev){
    var c=ev.ctrlKey||ev.metaKey,y=c&&/^[bi]$/i.test(ev.key)?(/b/i.test(ev.key)?'strong':'emphasis'):'';
    ev.stopPropagation();
    if(ev.key==='Escape'&&box){ev.preventDefault();end(true);}
    else if(ev.key==='Enter'&&(box?c:!ev.shiftKey)){ev.preventDefault();end(true);}
    else if(y){ev.preventDefault();if(t.selectionEnd>t.selectionStart)bimTsGiveNow('c',y);}
  });
  t.addEventListener('blur',function(){end(true);});
  t.addEventListener('pointerdown',function(ev){ev.stopPropagation();});
  A3D_LDR.edit={end:end,el:t,id:id};
  S.appendChild(t);grow();
  setTimeout(function(){
    var B,R;
    if(done)return;
    t.focus();
    if(!link){t.select();return;}   /* __acad3dV423: at the words this frame shows */
    B=bimBoardById(W.B.id);R=bimFwOf(bimBobFind(B.objs,id).n,B);B=R&&R.from!==null?R.from:t.value.length;
    t.setSelectionRange(B,B);
  },0);
}

/* ---- typing: a tool's letters, or the next point ---- */
function bimLdrKey(ev){
  var P=A3D_LDR,k=ev.key,t=P.tool,on=t!=='select',p,a=document.activeElement,from;
  if(!bimLdrOn()||A3D_BRD.dlg||P.edit)return false;
  if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.closest('.a3d-clb-bar'))return false;   /* __acad3dV434: the sheet's name is typed, not a tool */
  if(ev.key===' '&&!P.word&&!P.typed&&!(a&&a.tagName==='BUTTON')){P.space=true;return true;}
  if((ev.ctrlKey||ev.metaKey)&&!ev.shiftKey&&/^z$/i.test(k)&&P.pts.length){P.pts.pop();bimLdrOverlay();bimSyncStatusHint();return true;}
  if(ev.ctrlKey||ev.metaKey||ev.altKey)return false;
  if(k==='Enter'||k===' '){
    if(a&&a.tagName==='BUTTON'&&a.closest('.a3d-clb-bar')&&!P.word&&!P.typed&&!P.pts.length)return false;
    if(P.word){p=bimLdrAlias(P.word);if(p)bimLdrTool(p);else{a3dToast(P.word.toUpperCase()+' is not a tool here: L, PL, REC, C, T, DIM or MV');P.word='';bimSyncStatusHint();}return true;}
    if(P.typed){
      from=P.pts[P.pts.length-1];p=bimLdrTyped(t,P.typed,from,P.at,bimLdrImp());
      if(p)bimLdrPoint(p);else{a3dToast(P.typed+' was not read: '+(bimLdrImp()?'a length in inches, 2<30 or 3,2':'a length, 50<30 or 60,40'));P.typed='';bimLdrOverlay();}
      return true;
    }
    if(P.pts.length>(t==='mkcnt'?0:1)&&bimLdrMany(t)&&(bimLdrFinish()||!bimMkIs(t)))return true;
    if(on){bimLdrTool('select');return true;}
    if(P.last&&!P.vp){if(bimMkIs(P.last))bimMkAgain(P.last);else bimLdrTool(P.last);return true;}
    return false;
  }
  if(k==='Backspace'&&(P.word||P.typed)){if(P.word)P.word=P.word.slice(0,-1);else P.typed=P.typed.slice(0,-1);bimLdrOverlay();bimSyncStatusHint();return true;}
  if(k.length!==1)return false;
  if(bimLdrMany(t)&&!P.typed&&/^c$/i.test(k)&&P.pts.length>2){bimLdrFinish(true);return true;}
  if(bimLdrMany(t)&&!P.typed&&/^u$/i.test(k)&&P.pts.length){P.pts.pop();bimLdrOverlay();bimSyncStatusHint();return true;}
  if(P.pts.length&&t!=='dim'&&t!=='mkcall'&&t!=='mkcnt'&&t!=='mkplus'&&t!=='mkarc'&&(/[\d.,<@"'\-]/.test(k)||(P.typed&&/[xcmint]/i.test(k)))){P.typed+=k;bimLdrOverlay();bimSyncStatusHint();return true;}
  if(t==='select'&&!P.word&&/^[1-9]$/.test(k)&&bimMtKey(+k))return true;   /* __acad3dV428 */
  if(!P.pts.length&&/[a-z]/i.test(k)&&P.word.length<12){P.word+=k;bimSyncStatusHint();return true;}
  return true;
}
/* Escape: what is typed, the points, the tool, then what is selected, then the viewport. Never the sheet */
function bimLdrEsc(){
  var P=A3D_LDR;
  if(!bimLdrOn())return false;
  if(P.edit){P.edit.end(false);return true;}
  if(P.word||P.typed){P.word='';P.typed='';bimLdrOverlay();bimSyncStatusHint();return true;}
  if(P.box||P.grip){P.box=P.grip=null;bimLdrOverlay();return true;}
  if(bimLdrMany(P.tool)&&P.pts.length>(bimMkIs(P.tool)?0:1)&&bimLdrFinish())return true;
  if(P.tool!=='select'){bimLdrTool('select');return true;}
  if(A3D_BDE.sel.length){bimBdeSelect([]);bimLdrOverlay();return true;}
  if(P.vp)bimLdrLeave();
  else if(bimTbeOn())bimTbeEnd();   /* __acad3dV419 */
  return true;
}
/* the title block, when it is the one thing selected */
function bimLdrTbSel(){
  var W=A3D_BDE.sel.length===1&&!A3D_LDR.vp?bimBdeWork():null,f=W&&!W.B.tbed&&bimBobFind(W.objs,A3D_BDE.sel[0]);
  return f&&f.n.t==='tblock'&&bimBdePickable(W,f.n.id)?f.n:null;
}
function bimLdrPrompt(){
  var P=A3D_LDR,F;
  if(P.word)return P.word.toUpperCase()+'  Enter starts it';
  if(P.typed)return bimLdrToolOf(P.tool)[1]+': '+P.typed+'  Enter places it';
  if(A3D_FW.load&&P.tool==='tframe')return 'Text in hand: '+(P.pts.length?'the other corner':'draw the frame it goes on in, here or on another sheet, or press a text')+'. Esc puts it down';   /* __acad3dV423 */
  if(P.vp&&(F=bimLdrFrame(P.vp)))return 'In the viewport at '+bimScSaid(bimLdrViewNow(F).den,bimUnFeet())+(F.lk?', locked: Properties unlocks it':': drag moves its view, the wheel takes the next scale')+'. Double-click outside, or Esc, goes back to the paper';
  if(P.tool==='select'&&P.say)return P.say+'. Enter takes '+(P.last?bimLdrToolOf(P.last)[1]:'the tool')+' again';
  if(P.tool==='select'&&bimTbeOn())return 'The title block: double-click a text to change it, or take a tool. Done, or Esc, goes back to the sheet';
  if(P.tool==='select'&&bimLdrTbSel())return 'Click a blue value to change it. Edit title block, in Properties, changes the design';
  return bimLdrSay(P.tool,P.pts.length,bimLdrImp());
}
export {
  bimLdrCam, bimLdrCatchable, bimLdrDimText, bimLdrEsc, bimLdrFinish, bimLdrImp, bimLdrKeep, bimLdrKey,
  bimLdrPaperLen, bimLdrPoint, bimLdrPrompt, bimLdrTake, bimLdrTbSel, bimLdrTool, bimLdrWrite
};
