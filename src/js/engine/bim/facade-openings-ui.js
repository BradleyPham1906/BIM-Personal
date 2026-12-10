import { A3D } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { bimOpnOverlap, bimOpnRegularise, bimOpnToWall } from './facade-openings.js';
import { buildDoorOpening, buildWindowOpening } from './columns-openings.js';
import { bimEsc } from '../layers/layer-manager.js';
import { saveSoon } from '../core/objects-save.js';

  /* ================= __acad3dV193: openings drawn on a facade (WO-06) =================
     docs/work-orders/v193/SPEC.md. Window, Openings on a Facade: the selected wall's elevation (its length along, its
     height up; V192's rectified photo goes behind it once that phase is built). Drag to draw a rectangle; Regularise lines
     up sills, heads and centres within a tolerance (5 cm by default) and says how far each moved; Apply cuts each into the
     wall through the app's own opening code (bim/columns-openings.js), a door when its sill is 5 cm or less, and keeps on
     the opening where it came from. Overlaps and rectangles outside the wall are named, never cut. */
  var A3D_FOP={wall:null,rects:[],tol:0.05,drag:null,note:'',wired:false};
  /* the wall's straight pieces in its own plan points (as the opening code takes them), and its length */
  function bimFopPath(o){
    var cl=o.bim.centerline,n=cl.length,np=o.bim.closed?n:n-1,q=[0,0,0],out=[],L=0,j,a,b,d;
    for(j=0;j<np;j++){
      a=[cl[j][0]+q[0],cl[j][1]+q[2]];b=[cl[(j+1)%n][0]+q[0],cl[(j+1)%n][1]+q[2]];
      d=Math.hypot(b[0]-a[0],b[1]-a[1]);
      out.push({a:a,b:b,s0:L,len:d});L+=d;
    }
    return {pieces:out,len:L};
  }
  /* a distance along the wall as a plan point [x, z]. Pure on its path. */
  function bimFopAlongToXZ(P,s){
    var i,p;
    for(i=0;i<P.pieces.length;i++){
      p=P.pieces[i];
      if(s<=p.s0+p.len+1e-9||i===P.pieces.length-1){
        var t=p.len>0?Math.max(0,Math.min(1,(s-p.s0)/p.len)):0;
        return [p.a[0]+(p.b[0]-p.a[0])*t,p.a[1]+(p.b[1]-p.a[1])*t];
      }
    }
    return null;
  }
  /* a plan point as its distance along the wall (the nearest piece). Pure on its path. */
  function bimFopXZToAlong(P,xz){
    var best=null,i,p,dx,dz,t,cx,cz,d;
    for(i=0;i<P.pieces.length;i++){
      p=P.pieces[i];dx=p.b[0]-p.a[0];dz=p.b[1]-p.a[1];
      t=p.len>0?Math.max(0,Math.min(1,((xz[0]-p.a[0])*dx+(xz[1]-p.a[1])*dz)/(p.len*p.len))):0;
      cx=p.a[0]+dx*t;cz=p.a[1]+dz*t;d=Math.hypot(xz[0]-cx,xz[1]-cz);
      if(!best||d<best.d)best={d:d,s:p.s0+t*p.len};
    }
    return best?best.s:0;
  }
  /* the opening code keeps an opening's centre within 8% to 92% of its piece */
  function bimFopClear(P,s){
    var i,p,t;
    for(i=0;i<P.pieces.length;i++){p=P.pieces[i];if(s<=p.s0+p.len+1e-9){t=p.len>0?(s-p.s0)/p.len:0;return t>=0.08-1e-9&&t<=0.92+1e-9;}}
    return false;
  }
  function bimFopWallOk(o){return !!(o&&o.t==='solid'&&o.bim&&o.bim.type==='wall'&&o.bim.centerline&&o.bim.centerline.length>=2);}
  function bimFopOpen(id){
    var o=objById(id||A3D.sel);
    if(!bimFopWallOk(o)){a3dToast('Select a wall first: its facade is where the openings are drawn');return false;}
    A3D_FOP.wall=o.id;A3D_FOP.rects=[];A3D_FOP.note='Drag on the facade to draw a window or a door';
    bimFopWire();bimFopRender();
    return true;
  }
  function bimFopClose(){A3D_FOP.wall=null;A3D_FOP.rects=[];var d=document.getElementById('a3d-fop');if(d)d.parentNode.removeChild(d);}
  /* the openings the wall has already, as facade rectangles */
  function bimFopExisting(o,P){
    var out=[],i,m,s,base=0;
    for(i=0;i<A3D.objs.length;i++){
      m=A3D.objs[i];
      if(!m||m.t!=='opening'||!m.bim||m.bim.hostWallId!==o.id||!m.bim.center)continue;
      s=bimFopXZToAlong(P,m.bim.center);
      out.push({x:s-(m.bim.width||0)/2,y:m.bim.sillHeight||base,w:m.bim.width||0,h:m.bim.height||0,name:m.name});
    }
    return out;
  }
  /* each drawn rectangle's state: overlapping another, outside the wall, or its kind */
  function bimFopCheck(o,P){
    var H=o.bim.height||3,ov=bimOpnOverlap(A3D_FOP.rects.concat(bimFopExisting(o,P))),bad={},i;
    for(i=0;i<ov.length;i++){if(ov[i][0]<A3D_FOP.rects.length)bad[ov[i][0]]='overlaps another opening';if(ov[i][1]<A3D_FOP.rects.length)bad[ov[i][1]]='overlaps another opening';}
    return A3D_FOP.rects.map(function(r,k){
      var W=bimOpnToWall(r,P.len,H);
      if(!W)return {ok:false,why:'not inside the wall'};
      if(!bimFopClear(P,W.along))return {ok:false,why:'too near a corner or end (the opening code keeps 8% of a piece clear)'};
      if(bad[k])return {ok:false,why:bad[k]};
      return {ok:true,kind:W.kind,W:W};
    });
  }
  function bimFopRender(){
    var o=objById(A3D_FOP.wall),P,H,d,sc,vw,vh,svg='',C,i,r,list='',E,pad=14;
    if(!bimFopWallOk(o)){bimFopClose();return;}
    P=bimFopPath(o);H=o.bim.height||3;
    d=document.getElementById('a3d-fop');
    if(!d){d=document.createElement('div');d.id='a3d-fop';d.className='a3d-fop';d.setAttribute('role','dialog');d.setAttribute('aria-label','Openings on a facade');document.body.appendChild(d);}
    vw=Math.min(window.innerWidth-40,720);sc=(vw-2*pad)/Math.max(P.len,0.1);vh=Math.min(H*sc,Math.max(160,window.innerHeight*0.45));sc=Math.min(sc,(vh)/H);vh=H*sc+2*pad;
    A3D_FOP.view={sc:sc,pad:pad,H:H,len:P.len};
    function R(q,cls,txt){
      var x=pad+q.x*sc,y=pad+(H-q.y-q.h)*sc;
      return '<rect class="'+cls+'" x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+Math.max(0,q.w*sc).toFixed(1)+'" height="'+Math.max(0,q.h*sc).toFixed(1)+'"/>'+
        (txt?'<text x="'+(x+3).toFixed(1)+'" y="'+(y+12).toFixed(1)+'">'+bimEsc(txt)+'</text>':'');
    }
    svg+='<rect class="wall" x="'+pad+'" y="'+pad+'" width="'+(P.len*sc).toFixed(1)+'" height="'+(H*sc).toFixed(1)+'"/>';
    E=bimFopExisting(o,P);
    for(i=0;i<E.length;i++)svg+=R(E[i],'old','');
    C=bimFopCheck(o,P);
    for(i=0;i<A3D_FOP.rects.length;i++){
      r=A3D_FOP.rects[i];
      svg+=R(r,C[i].ok?(C[i].kind==='door'?'door':'win'):'bad',String(i+1));
      list+='<li data-fopi="'+i+'">'+(i+1)+'. '+(C[i].ok?(C[i].kind==='door'?'Door':'Window'):'Not cut: '+C[i].why)+', '+r.w.toFixed(2)+' x '+r.h.toFixed(2)+' m, sill '+r.y.toFixed(2)+' m'+
        (typeof r.moved==='number'?', moved '+(r.moved*100).toFixed(1)+' cm':'')+' <button type="button" data-fopdel="'+i+'" aria-label="Remove '+(i+1)+'">Remove</button></li>';
    }
    if(A3D_FOP.drag&&A3D_FOP.drag.r)svg+=R(A3D_FOP.drag.r,'draw','');
    d.innerHTML='<div class="a3d-fop-h"><b>Openings on '+bimEsc(o.name||'the wall')+'</b><span>'+P.len.toFixed(2)+' m long, '+H.toFixed(2)+' m high</span>'+
      '<button type="button" data-fopact="close">Close</button></div>'+
      '<svg class="a3d-fop-svg" data-fopsvg="1" width="'+(P.len*sc+2*pad).toFixed(0)+'" height="'+vh.toFixed(0)+'" viewBox="0 0 '+(P.len*sc+2*pad).toFixed(1)+' '+vh.toFixed(1)+'">'+svg+'</svg>'+
      '<div class="a3d-fop-note" aria-live="polite">'+bimEsc(A3D_FOP.note)+'</div><ol class="a3d-fop-list">'+list+'</ol>'+
      '<div class="a3d-fop-bar"><label>Tolerance <input data-foptol="1" type="number" min="0" max="1" step="0.01" value="'+A3D_FOP.tol+'"> m</label>'+
      '<button type="button" data-fopact="reg"'+(A3D_FOP.rects.length>1?'':' disabled')+'>Regularise</button>'+
      '<button type="button" class="pri" data-fopact="apply"'+(A3D_FOP.rects.length?'':' disabled')+'>Apply</button></div>';
  }
  /* a rectangle on the facade, in metres: kept to the wall's length and height */
  function bimFopAdd(x,y,w,h){
    if(!(w>0.05&&h>0.05)){A3D_FOP.note='Too small: drag a larger rectangle';bimFopRender();return false;}
    A3D_FOP.rects.push({x:x,y:y,w:w,h:h});
    A3D_FOP.note=A3D_FOP.rects.length+' drawn; Apply cuts them into the wall';
    bimFopRender();
    return true;
  }
  function bimFopRegularise(){
    if(A3D_FOP.rects.length<2)return null;
    var R=bimOpnRegularise(A3D_FOP.rects,A3D_FOP.tol),mx=0;
    R.forEach(function(r){if(r.moved>mx)mx=r.moved;});
    A3D_FOP.rects=R;
    A3D_FOP.note='Regularised within '+(A3D_FOP.tol*100).toFixed(0)+' cm: the most any moved is '+(mx*100).toFixed(1)+' cm';
    bimFopRender();
    return R;
  }
  /* Apply: each good rectangle cut through the app's opening code; the rest stay, with why */
  function bimFopApply(){
    var o=objById(A3D_FOP.wall),P,C,keep=[],made=[],i,W,xz,m,r;
    if(!bimFopWallOk(o))return null;
    P=bimFopPath(o);C=bimFopCheck(o,P);
    for(i=0;i<A3D_FOP.rects.length;i++){
      r=A3D_FOP.rects[i];
      if(!C[i].ok){keep.push(r);continue;}
      W=C[i].W;xz=bimFopAlongToXZ(P,W.along);
      m=W.kind==='door'?buildDoorOpening(o,xz,W.width,W.height):buildWindowOpening(o,xz,W.width,W.height,W.sill);
      if(!m){keep.push(r);continue;}
      m.bim.src={from:'facade',image:null,moved:typeof r.moved==='number'?r.moved:0,rect:{x:r.x,y:r.y,w:r.w,h:r.h}};
      made.push(m.id);
      o=objById(A3D_FOP.wall);
    }
    A3D_FOP.rects=keep;
    A3D_FOP.note=made.length+' cut into the wall'+(keep.length?'; '+keep.length+' not cut (see the list)':'');
    saveSoon();bimFopRender();
    return made;
  }
  function bimFopWire(){
    if(A3D_FOP.wired)return;
    A3D_FOP.wired=true;
    function toM(ev){
      var s=document.querySelector('#a3d-fop [data-fopsvg]'),b,V=A3D_FOP.view;
      if(!s||!V)return null;
      b=s.getBoundingClientRect();
      return [Math.max(0,Math.min(V.len,(ev.clientX-b.left-V.pad)/V.sc)),Math.max(0,Math.min(V.H,V.H-(ev.clientY-b.top-V.pad)/V.sc))];
    }
    document.addEventListener('pointerdown',function(ev){
      if(!A3D_FOP.wall||!ev.target.closest||!ev.target.closest('[data-fopsvg]'))return;
      ev.preventDefault();var p=toM(ev);if(p)A3D_FOP.drag={p:p,r:null};
    });
    document.addEventListener('pointermove',function(ev){
      var D=A3D_FOP.drag,p;
      if(!D)return;
      p=toM(ev);if(!p)return;
      D.r={x:Math.min(p[0],D.p[0]),y:Math.min(p[1],D.p[1]),w:Math.abs(p[0]-D.p[0]),h:Math.abs(p[1]-D.p[1])};
      bimFopRender();
    });
    document.addEventListener('pointerup',function(){
      var D=A3D_FOP.drag;
      if(!D)return;
      A3D_FOP.drag=null;
      if(D.r)bimFopAdd(D.r.x,D.r.y,D.r.w,D.r.h);else bimFopRender();
    });
    document.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('#a3d-fop [data-fopact],#a3d-fop [data-fopdel]'):null,a;
      if(!b)return;
      if(b.hasAttribute('data-fopdel')){A3D_FOP.rects.splice(+b.getAttribute('data-fopdel'),1);bimFopRender();return;}
      a=b.getAttribute('data-fopact');
      try{if(a==='close')bimFopClose();else if(a==='reg')bimFopRegularise();else if(a==='apply')bimFopApply();}
      catch(eF){console.warn('[BIM] Openings on a facade: '+a+' failed',eF);a3dToast('That failed: see the console');}
    });
    document.addEventListener('change',function(ev){
      if(ev.target&&ev.target.getAttribute&&ev.target.getAttribute('data-foptol')){
        var v=+ev.target.value;
        if(isFinite(v)&&v>=0&&v<=1)A3D_FOP.tol=v;else a3dToast('Tolerance is between 0 and 1 m');
      }
    });
  }
export {
  A3D_FOP, bimFopAdd, bimFopAlongToXZ, bimFopApply, bimFopCheck, bimFopClose, bimFopOpen, bimFopPath,
  bimFopRegularise, bimFopWallOk
};
