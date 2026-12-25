import { A3D, el } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { camVecs } from '../core/mesh-primitives.js';
import { doUndo } from '../drawing/plan-mode-sketch.js';
import { bimEndSketch } from '../drawing/command-ending.js';
import {
  bimCanArc, bimCanClose, bimCloseCurrent, bimFinishCurrent, bimSetArcMode, bimUndoLastPoint
} from '../drawing/drawing-input.js';
import { toScreen } from '../io/import-entry.js';
import { bimHdToWorld } from './hand-pose.js';
import { bimHfUser } from './hand-fit.js';
import {
  BIM_RG, bimRgBloom, bimRgCentre, bimRgDwell, bimRgEuro2, bimRgPick, bimRgPlaces, bimRgRadius, bimRgSlots
} from './hand-ring.js';
import { A3D_HT, bimHtFocal, bimHtListen, bimHtSettings } from './hand-track.js';
import { A3D_HI } from './hand-input.js';
import { bimTPalAct, bimTPalIc, bimTPalTool } from '../ui/tool-palette.js';
import { a3drRegisterCommand } from '../ui/discipline-tabs.js';
import { cvH, cvW } from '../ui/canvas-size.js';

  /* ================= __acad3dV372: the tool ring =================
     docs/work-orders/v372/SPEC.md parts 3 and 4 (the owner's D3 to D8, 2026-12-25). The app's own tools in a ring around
     the hand. A fist opened into a flat palm toward the screen and held 0.8 s opens it around the palm; the key below
     Escape and the palette's and the Hands panel's "Tool ring" buttons open it at once, around a hand in view, else at the
     mouse pointer or the view's centre. The palm's direction from where it opened lights a tool and a pinch let go runs
     it; the mouse, a finger and the keyboard choose as on any menu. The math is hand-ring.js's; this file is the layer,
     the tracker's listener, the key and the running of a tool. It is joined after the command registry, which it adds
     the palette's action to. */
  var A3D_RG={open:false,side:null,by:'',c:null,R:0,a0:null,slots:null,lit:-1,dw:null,pz:false,hold:false,focus:null,
    bloom:{left:null,right:null},anc:{left:null,right:null},prog:{left:0,right:0},seen:{left:0,right:0},mouse:null,box:null,form:null,log:[]};
  /* the options' own icons (24 by 24, drawn as the palette's are); the palette's tools bring theirs (BIM_TPAL_TOOLS) */
  var BIM_RG_OWN={
    undo:{label:'Undo',ic:'<path d="M9 7H5V3"/><path d="M5 7a9 9 0 1 1 1 10"/>'},   /* the top bar's Undo */
    finish:{label:'Finish',ic:'<path d="m5 12.5 4.5 4.5L19 7"/>'},
    close:{label:'Close',ic:'<path d="M5 18 8 6l11 3-3 9z"/>'},
    arc:{label:'Arc',ic:'<path d="M4 17a8 8 0 0 1 16 0"/>'},
    line:{label:'Line',ic:'<path d="M5 19 19 5"/>'},
    undopt:{label:'Undo point',ic:'<path d="M9 7H5V3"/><path d="M5 7a9 9 0 1 1 1 10"/><circle cx="12" cy="12" r="1.6"/>'},
    cancel:{label:'Cancel',ic:'<path d="m6 6 12 12M18 6 6 18"/>'}
  };
  function bimRgItem(id){
    var o=BIM_RG_OWN[id],t;
    if(o)return {label:o.label,ic:bimTPalIc(o.ic)};
    t=bimTPalTool(id);
    return t?{label:t.label,ic:t.ic}:null;
  }
  /* the ring has this hand: the pointer, the two-hand bar and the physics leave it alone (SPEC 4.5) */
  function bimRgOwns(side){return A3D_RG.open&&!!side&&A3D_RG.side===side;}
  function bimRgGestureOn(){return bimHtSettings().ringGesture;}
  function bimRgLog(type,what){A3D_RG.log.push({type:type,what:what||'',t:Date.now()});if(A3D_RG.log.length>40)A3D_RG.log.shift();}
  function bimRgHandLen(){var s=bimHtSettings();return s.len>0?s.len:(s.hand&&s.hand.len>0?s.hand.len:BIM_RG.len);}
  /* a hand's anchor: MediaPipe's picture point of the palm centre (points 0, 5, 9, 13, 17) in camera pixels, through the
     two-axis filter, as the ray at the palm's depth (0.45 m in the flat view, where the depth would move it) into the
     model and onto the screen; with r, the screen length of BIM_RG.rFrac of the hand's length there (SPEC 4.3).
     Answers {p, r} in canvas pixels, or null. */
  function bimRgAnchor(side,hd){
    var G=A3D_RG,H=A3D_HT,K=[0,5,9,13,17],i,cx=0,cy=0,w=H.w||640,h=H.h||480,f,z,q,P,V,W,s,s2;
    if(!hd||!hd.img||hd.img.length!==21)return null;
    for(i=0;i<5;i++){cx+=hd.img[K[i]][0]*w/5;cy+=hd.img[K[i]][1]*h/5;}
    q=bimRgEuro2(G.anc[side],[cx,cy],hd.t/1000,BIM_RG.euro);G.anc[side]=q.state;
    f=bimHtFocal();z=(A3D.flat||!(hd.z>0))?0.45:hd.z;
    P=[(q.value[0]-w/2)*z/f,-(q.value[1]-h/2)*z/f,z];
    V=camVecs(A3D.cam);
    W=bimHdToWorld([P,[P[0]+BIM_RG.rFrac*bimRgHandLen(),P[1],P[2]]],V,hd.k);
    s=W&&toScreen(W[0],V,cvW(),cvH());s2=W&&toScreen(W[1],V,cvW(),cvH());
    if(!s||!s2)return null;
    return {p:[s[0],s[1]],r:Math.sqrt(Math.pow(s2[0]-s[0],2)+Math.pow(s2[1]-s[1],2))};
  }
  /* the hand the key or a button opens the ring for: the one whose palm faces the screen more, else the user's right */
  function bimRgHandInView(){
    var hs=A3D_HT.hands||{},a=hs.left,b=hs.right,da,db;
    if(a&&b){
      da=typeof a.camDeg==='number'?a.camDeg:180;db=typeof b.camDeg==='number'?b.camDeg:180;
      if(Math.abs(da-db)>1)return da<db?'left':'right';
      return bimHfUser('left')==='right'?'left':'right';
    }
    return a?'left':b?'right':null;
  }
  function bimRgFromClient(m){var r=el.cv.getBoundingClientRect();return [m[0]-r.left,m[1]-r.top];}
  /* the running tool's options, or null for the eight (D7) */
  function bimRgRunning(){
    var sk=A3D.sk;
    return sk?{close:bimCanClose(sk),arc:!sk.arcMode&&bimCanArc(sk),line:!!sk.arcMode,undo:!!(sk.pts&&sk.pts.length)}:null;
  }
  /* o {by: 'gesture', 'key' or 'button', side, anchor, at}: a hand's ring around its palm, else one for the mouse or a
     finger at the pointer (the key) or the view's centre (a button) */
  function bimRgOpen(o){
    var G=A3D_RG,hs=A3D_HT.hands||{},W=cvW(),H=cvH(),side,hd,a,R,b;
    o=o||{};
    if(G.open||!el.cv||!(W>0&&H>0))return false;
    side=o.side||(o.by==='gesture'?null:bimRgHandInView());
    hd=side?hs[side]:null;
    a=hd?(o.anchor||bimRgAnchor(side,hd)):null;
    if(hd&&a){R=bimRgRadius(a.r,W,H);G.a0=a.p.slice();G.side=side;}
    else{R=bimRgRadius(BIM_RG.rPtr,W,H);G.a0=null;G.side=null;a={p:o.at||(o.by==='key'&&G.mouse?bimRgFromClient(G.mouse):[W/2,H/2])};}
    G.c=bimRgCentre(a.p,R,W,H);G.R=R;G.slots=bimRgSlots(bimRgRunning());
    G.open=true;G.by=o.by||'button';G.lit=-1;G.dw=null;G.pz=false;G.hold=!!(hd&&hd.pinch);G.focus=document.activeElement;
    G.bloom={left:null,right:null};G.prog={left:0,right:0};
    bimRgForm(null);bimRgShow();bimRgPaint();
    if(!G.side){b=G.box.querySelector('.a3d-ringb');if(b&&b.focus)b.focus();}   /* Tab and Enter from here */
    bimRgLog('open',G.by+(G.side?' '+G.side:''));
    return true;
  }
  /* closing never runs anything */
  function bimRgClose(why){
    var G=A3D_RG,f=G.focus,inside;
    if(!G.open)return false;
    inside=!!(G.box&&document.activeElement&&G.box.contains(document.activeElement));
    G.open=false;G.side=null;G.lit=-1;G.dw=null;G.pz=false;G.hold=false;G.focus=null;
    bimRgPaint();
    if(inside){
      if(f&&f.focus&&document.body.contains(f)){try{f.focus();}catch(eF){}}
      else if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
    }
    bimRgLog('close',why);
    return true;
  }
  function bimRgChoose(i,how){
    var G=A3D_RG,id=G.open&&G.slots?G.slots[i]:null;
    if(!id)return false;
    bimRgClose('chosen');
    bimRgLog('run',id+' by '+how);
    return bimRgRun(id);
  }
  /* an item, by the palette's own path or the running tool's; each checked again now, as the tool may have changed
     while the ring was open (SPEC 4.6) */
  function bimRgRun(id){
    var sk=A3D.sk;
    try{
      if(id==='undo'){doUndo();return true;}
      if(id==='finish'||id==='cancel'){
        if(!sk){a3dToast('No command is running');return false;}
        if(id==='finish')bimFinishCurrent();else bimEndSketch();   /* Cancel is Escape's own path */
        return true;
      }
      if(id==='close'){if(!bimCanClose(sk)){a3dToast('Close needs more points first');return false;}bimCloseCurrent();return true;}
      if(id==='arc'){if(!sk||sk.arcMode||!bimCanArc(sk)){a3dToast('Arc is for a polyline, from its second point');return false;}bimSetArcMode(sk,true);return true;}
      if(id==='line'){if(!sk||!sk.arcMode){a3dToast('The polyline is drawing lines already');return false;}bimSetArcMode(sk,false);return true;}
      if(id==='undopt'){if(!bimUndoLastPoint()){a3dToast('There is no point to undo');return false;}return true;}
      if(!bimTPalTool(id)){a3dToast('The tool ring has no tool called '+id);return false;}
      bimTPalAct(id);
      return true;
    }catch(eR){
      console.warn('[BIM] Tool ring: '+id+' failed',eR);
      a3dToast('That tool could not run - see the console');
      return false;
    }
  }
  /* the layer: over the whole window while open, so a click or tap outside the ring closes it and does nothing else */
  function bimRgLayer(){
    var G=A3D_RG,box;
    if(G.box&&G.box.parentNode)return G.box;
    box=document.createElement('div');box.className='a3d-ring';box.hidden=true;
    box.setAttribute('role','menu');box.setAttribute('aria-label','Tool ring');
    box.addEventListener('pointerdown',function(ev){if(!(ev.target&&ev.target.closest&&ev.target.closest('.a3d-ringb')))ev.preventDefault();});
    box.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('.a3d-ringb'):null;
      ev.preventDefault();ev.stopPropagation();
      if(b)bimRgChoose(+b.getAttribute('data-rg'),'click');else bimRgClose('outside');
    });
    box.addEventListener('keydown',function(ev){   /* the arrows go round the ring, as Tab does */
      var bs=[].slice.call(box.querySelectorAll('.a3d-ringb')),i=bs.indexOf(document.activeElement),k=ev.key;
      if(i<0||!(k==='ArrowRight'||k==='ArrowDown'||k==='ArrowLeft'||k==='ArrowUp'))return;
      ev.preventDefault();bs[(i+(k==='ArrowRight'||k==='ArrowDown'?1:bs.length-1))%bs.length].focus();
    });
    document.body.appendChild(box);G.box=box;
    return box;
  }
  function bimRgShow(){
    var G=A3D_RG,box=bimRgLayer(),r=el.cv.getBoundingClientRect(),pl=bimRgPlaces(G.c,G.R,G.slots.length),i,it,h,R=G.R;
    h='<svg class="a3d-ring-bg" aria-hidden="true" style="left:'+(r.left+G.c[0]-R)+'px;top:'+(r.top+G.c[1]-R)+'px;width:'+(2*R)+'px;height:'+(2*R)+'px" viewBox="0 0 '+(2*R)+' '+(2*R)+'">'+
      '<circle cx="'+R+'" cy="'+R+'" r="'+(R-1)+'"/>'+(G.side?'<circle class="a3d-ring-dead" cx="'+R+'" cy="'+R+'" r="'+(R*BIM_RG.clear)+'"/>':'')+'</svg>';
    for(i=0;i<G.slots.length;i++){
      it=G.slots[i]?bimRgItem(G.slots[i]):null;
      if(!it)continue;   /* an empty place draws nothing */
      h+='<button type="button" class="a3d-ringb" role="menuitem" data-rg="'+i+'" data-id="'+G.slots[i]+'" style="left:'+(r.left+pl[i][0]-24)+'px;top:'+(r.top+pl[i][1]-24)+'px">'+
        it.ic+'<span>'+it.label+'</span></button>';
    }
    box.innerHTML=h;box.hidden=false;
  }
  function bimRgPaint(){
    var G=A3D_RG,bs,i;
    if(!G.box)return;
    if(!G.open){G.box.hidden=true;G.box.innerHTML='';return;}
    bs=G.box.querySelectorAll('.a3d-ringb');
    for(i=0;i<bs.length;i++)bs[i].classList.toggle('lit',+bs[i].getAttribute('data-rg')===G.lit);
  }
  /* the outline that grows around the palm while the gesture is held: f {a, prog}, or null to hide it */
  function bimRgForm(f){
    var G=A3D_RG,fm=G.form,r,R,k;
    if(!f){if(fm)fm.hidden=true;return;}
    if(!fm||!fm.parentNode){fm=document.createElement('div');fm.className='a3d-ringform';fm.setAttribute('aria-hidden','true');document.body.appendChild(fm);G.form=fm;}
    r=el.cv.getBoundingClientRect();R=bimRgRadius(f.a.r,cvW(),cvH());k=2*Math.PI*(R-2);
    fm.style.left=(r.left+f.a.p[0]-R)+'px';fm.style.top=(r.top+f.a.p[1]-R)+'px';fm.style.width=fm.style.height=(2*R)+'px';
    fm.innerHTML='<svg viewBox="0 0 '+(2*R)+' '+(2*R)+'"><circle cx="'+R+'" cy="'+R+'" r="'+(R-2)+'" stroke-dasharray="'+(k*f.prog).toFixed(1)+' '+k.toFixed(1)+'"/></svg>';
    fm.hidden=false;
  }
  /* while the ring is open for a hand: light by direction from where the palm was when it opened (so a ring moved in
     from an edge lights nothing until the palm moves), run on a pinch let go or on dwell; a gesture's ring closes when the
     palm turns more than 60 degrees from the screen */
  function bimRgFollow(hd,p){
    var G=A3D_RG,lit,r;
    if(G.by==='gesture'&&typeof hd.camDeg==='number'&&hd.camDeg>BIM_RG.away){bimRgClose('turned');return;}
    lit=bimRgPick(G.lit,[p[0]-G.a0[0],p[1]-G.a0[1]],G.R,G.slots);
    if(lit!==G.lit){G.lit=lit;bimRgPaint();}
    if(G.hold){if(!hd.pinch)G.hold=false;}   /* a pinch held from before the ring opened counts once it is let go */
    else if(hd.palm)G.pz=false;   /* the palm turned to the user ends a pinch without running anything */
    else{if(G.pz&&!hd.pinch&&G.lit>=0){bimRgChoose(G.lit,'pinch');return;}G.pz=!!hd.pinch;}
    if(bimHtSettings().ringDwell){r=bimRgDwell(G.dw,G.lit,hd.t);G.dw=r.st;if(r.run)bimRgChoose(G.lit,'dwell');}
  }
  /* every tracker update, before the pointer's (bimHtListen first) */
  function bimRgHands(hands){
    var G=A3D_RG,on=bimRgGestureOn(),K=['left','right'],i,side,hd,a,r,best=null;
    for(i=0;i<2;i++){
      side=K[i];hd=hands&&hands[side];
      if(!hd){G.anc[side]=null;G.bloom[side]=null;G.prog[side]=0;G.seen[side]=0;if(bimRgOwns(side))bimRgClose('lost');continue;}
      if(hd.t===G.seen[side])continue;   /* not in this frame: the tracker keeps a hand's last record for 0.3 s */
      G.seen[side]=hd.t;
      a=bimRgAnchor(side,hd);
      if(bimRgOwns(side)){if(a)bimRgFollow(hd,a.p);continue;}
      if(G.open||!on||!a){G.bloom[side]=null;G.prog[side]=0;continue;}
      r=bimRgBloom(G.bloom[side],{t:hd.t,open:hd.open,closed:hd.closed,toward:typeof hd.camDeg==='number'&&hd.camDeg<=BIM_RG.toward});
      G.bloom[side]=r.st;G.prog[side]=r.prog;
      if(r.fire){bimRgOpen({by:'gesture',side:side,anchor:a});continue;}
      if(r.prog>0&&(!best||r.prog>best.prog))best={a:a,prog:r.prog};
    }
    bimRgForm(G.open?null:best);
  }
  /* the key below Escape, by its place (any layout); Escape closes an open ring before the engine's chain sees it */
  function bimRgKey(ev){
    var G=A3D_RG,t=ev.target,tag=t&&t.tagName?String(t.tagName).toLowerCase():'';
    if(G.open&&ev.key==='Escape'){ev.preventDefault();ev.stopImmediatePropagation();bimRgClose('escape');return;}
    if(!(ev.code==='Backquote'||ev.key==='`')||ev.ctrlKey||ev.metaKey||ev.altKey||ev.repeat)return;
    if(tag==='input'||tag==='textarea'||tag==='select'||(t&&t.isContentEditable))return;   /* typed into a field */
    if(!A3D.on||(el.dlg&&!G.open))return;
    ev.preventDefault();ev.stopImmediatePropagation();
    if(G.open)bimRgClose('key');else bimRgOpen({by:'key'});
  }
  window.addEventListener('keydown',bimRgKey,true);   /* joined before the engine's chain is installed, so it runs first */
  window.addEventListener('mousemove',function(ev){if(!A3D_HI.sending)A3D_RG.mouse=[ev.clientX,ev.clientY];},{capture:true,passive:true});
  window.addEventListener('resize',function(){bimRgClose('resize');});
  bimHtListen(bimRgHands,true);
  a3drRegisterCommand({id:'x:ring',label:'Tool ring',run:function(){bimRgOpen({by:'button'});}});   /* the palette's button */
export { A3D_RG, bimRgClose, bimRgGestureOn, bimRgOpen, bimRgOwns, bimRgRun };
