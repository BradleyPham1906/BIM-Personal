import { A3D } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimEsc } from '../layers/layer-manager.js';
import { A3D_RV } from '../render/rendered-view.js';
import { paint } from './terrain-3d.js';
import { bimFacFaces, bimFacSolveSet, bimFacTexture } from './facade-tex.js';
import { saveSoon } from '../core/objects-save.js';

  /* ================= __acad3dV192: Facade, a photo rectified onto a wall (WO-07) =================
     docs/work-orders/v192/SPEC.md. Select a wall or a building (an LOD2 solid), FACADE: pick one of its upright faces,
     open your photo, then click pairs: a point on the photo, the same point on the wall's elevation (its corners
     snap). Four control pairs fix the picture; a pair marked a check point is kept out of the solve and gives the error
     in metres. Rectify puts the picture on the face, shown in the rendered view. The photo stays in the project, on this
     device. One undo for each rectify or removal. */
  var A3D_FAC={open:false,wired:false,id:null,face:null,img:null,photo:null,pairs:[],half:null,check:false,res:null};
  function bimFacTarget(){var o=objById(A3D_FAC.id);return o&&!o.deleted?o:null;}
  /* the photo, at most 1600 px, as a JPEG kept with the facade */
  function bimFacLoadPhoto(file){
    var url=URL.createObjectURL(file);
    return new Promise(function(res){
      var im=new Image();
      im.onload=function(){
        var k=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');
        c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));
        c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);
        bimFacSetPhoto(c.toDataURL('image/jpeg',0.85)).then(res);
      };
      im.onerror=function(){URL.revokeObjectURL(url);a3dToast('That file is not a picture this browser can read');res(false);};
      im.src=url;
    });
  }
  function bimFacSetPhoto(dataUrl){
    return new Promise(function(res){
      var im=new Image();
      im.onload=function(){A3D_FAC.photo=dataUrl;A3D_FAC.img=im;A3D_FAC.pairs=[];A3D_FAC.half=null;A3D_FAC.res=null;bimFacRender();res(true);};
      im.onerror=function(){a3dToast('The photo could not be read');res(false);};
      im.src=dataUrl;
    });
  }
  function bimFacOpen(){
    var o=objById(A3D.sel),F;
    if(!o){a3dToast('Select a wall or a building first, then FACADE');return false;}
    F=bimFacFaces(o);
    if(!F.length){a3dToast(o.name+' has no upright face to put a photo on');return false;}
    A3D_FAC.open=true;A3D_FAC.id=o.id;A3D_FAC.pairs=[];A3D_FAC.half=null;A3D_FAC.res=null;A3D_FAC.img=null;A3D_FAC.photo=null;A3D_FAC.face=F[0];
    if(o.facade&&o.facade.face){
      F.forEach(function(f){if(f.key===o.facade.face.key)A3D_FAC.face=f;});
      A3D_FAC.pairs=JSON.parse(JSON.stringify(o.facade.pairs||[]));
      if(o.facade.photo){bimFacWire();var keep=A3D_FAC.pairs;bimFacSetPhoto(o.facade.photo).then(function(){A3D_FAC.pairs=keep;A3D_FAC.res=bimFacSolveSet(keep);bimFacRender();});}
    }
    bimFacWire();bimFacRender();return true;
  }
  function bimFacClose(){A3D_FAC.open=false;bimFacRender();}
  function bimFacCommand(){if(A3D_FAC.open)bimFacClose();else bimFacOpen();}
  function bimFacPickFace(key){
    var o=bimFacTarget(),F=o?bimFacFaces(o):[],i;
    for(i=0;i<F.length;i++)if(F[i].key===key){A3D_FAC.face=F[i];A3D_FAC.pairs=[];A3D_FAC.half=null;A3D_FAC.res=null;bimFacRender();return true;}
    return false;
  }
  /* one click: a photo point (pixels) or a wall point (metres); a pair is made when both halves are in */
  function bimFacClick(kind,p){
    var H=A3D_FAC.half;
    if(!A3D_FAC.img){a3dToast('Open your photo first');return false;}
    if(!H){A3D_FAC.half={kind:kind,p:p};bimFacRender();return true;}
    if(H.kind===kind){A3D_FAC.half={kind:kind,p:p};bimFacRender();return true;}
    A3D_FAC.pairs.push({photo:kind==='photo'?p:H.p,wall:kind==='wall'?p:H.p,check:!!A3D_FAC.check});
    A3D_FAC.half=null;A3D_FAC.res=A3D_FAC.pairs.length?bimFacSolveSet(A3D_FAC.pairs):null;
    bimFacRender();return true;
  }
  function bimFacUnpair(i){if(!A3D_FAC.pairs[i])return false;A3D_FAC.pairs.splice(i,1);A3D_FAC.res=bimFacSolveSet(A3D_FAC.pairs);bimFacRender();return true;}
  /* the picture onto the face: one undo */
  function bimFacRectify(){
    var o=bimFacTarget(),F=A3D_FAC.face,S=bimFacSolveSet(A3D_FAC.pairs),tex;
    if(!o||!F||!A3D_FAC.img)return {error:'Open a photo first'};
    if(S.error){a3dToast(S.error);return S;}
    tex=bimFacTexture(F,S.H,A3D_FAC.img).toDataURL('image/jpeg',0.85);
    pushUndo();
    o.facade={face:{key:F.key,n:F.n,r:F.r,d:F.d,s0:F.s0,t0:F.t0,w:F.w,h:F.h},pairs:JSON.parse(JSON.stringify(A3D_FAC.pairs)),photo:A3D_FAC.photo,
      tex:tex,rms:S.rms,max:S.max,checks:S.checks,measurable:S.measurable,made:new Date().toISOString().replace(/\.\d+Z$/,'Z')};
    A3D_FAC.res=S;saveSoon();paint();bimFacRender();
    a3dToast('The photo is on '+o.name+': '+S.why+(A3D_RV.on?'':'. Rendered view (RENDER) shows it'));
    return {rms:S.rms,max:S.max,checks:S.checks,measurable:S.measurable};
  }
  function bimFacRemove(){var o=bimFacTarget();if(!o||!o.facade)return false;pushUndo();delete o.facade;saveSoon();paint();bimFacRender();return true;}
  /* ---- the panel ---- */
  var BIM_FAC_EW=320;
  function bimFacElevScale(F){return Math.min(BIM_FAC_EW/Math.max(F.w,0.01),200/Math.max(F.h,0.01));}
  function bimFacRender(){
    var d=document.getElementById('a3d-fac'),o=bimFacTarget(),F,faces,R,h,i;
    if(!A3D_FAC.open||!o){if(d)d.parentNode.removeChild(d);if(A3D_FAC.open&&!o)A3D_FAC.open=false;return;}
    F=A3D_FAC.face;faces=bimFacFaces(o);R=A3D_FAC.res;
    if(!d){d=document.createElement('div');d.id='a3d-fac';d.className='a3d-fop a3d-fac';d.setAttribute('role','dialog');d.setAttribute('aria-label','Facade');document.body.appendChild(d);}
    h='<div class="a3d-fop-h"><b>Facade</b><span>'+bimEsc(o.name||o.id)+': your photo rectified onto a wall; it stays on this device</span><button type="button" data-facact="close">Close</button></div>'+
      '<div class="a3d-fop-bar">Face <select data-fac="face" aria-label="Face">'+faces.map(function(f,k){return '<option value="'+bimEsc(f.key)+'"'+(f.key===F.key?' selected':'')+'>'+(k+1)+': '+f.w.toFixed(2)+' x '+f.h.toFixed(2)+' m, facing '+Math.round((Math.atan2(f.n[0],-f.n[2])*180/Math.PI+360)%360)+'°</option>';}).join('')+'</select>'+
      '<label class="a3d-fld-photo">Open photo<input type="file" accept="image/*" data-fac="photo"></label>'+
      '<label><input type="checkbox" data-fac="check"'+(A3D_FAC.check?' checked':'')+'> next pair is a check point</label></div>'+
      '<div class="a3d-fop-note" data-facstep>'+(!A3D_FAC.img?'Open your photo of this face.':A3D_FAC.half?(A3D_FAC.half.kind==='photo'?'Now the same point on the wall.':'Now the same point on the photo.'):'Click a point on the photo, then the same point on the wall (its corners snap).')+'</div>'+
      '<div class="a3d-fac-two"><canvas class="a3d-fac-photo" data-faccv="photo" width="640" height="440" aria-label="Your photo"></canvas>'+
      '<canvas class="a3d-fac-elev" data-faccv="wall" width="'+Math.ceil(F.w*bimFacElevScale(F)+16)+'" height="'+Math.ceil(F.h*bimFacElevScale(F)+16)+'" aria-label="The wall, in metres"></canvas></div>'+
      '<ol class="a3d-fop-list" data-facpairs>';
    for(i=0;i<A3D_FAC.pairs.length;i++)h+='<li>'+(A3D_FAC.pairs[i].check?'Check':'Control')+': photo '+A3D_FAC.pairs[i].photo.map(Math.round).join(', ')+' px, wall '+A3D_FAC.pairs[i].wall.map(function(x){return x.toFixed(2);}).join(', ')+' m<button type="button" data-facunpair="'+i+'">Remove</button></li>';
    h+='</ol><div class="a3d-fop-bar" data-facres>'+(R?(R.error?bimEsc(R.error):bimEsc(R.why)+(R.measurable?'':' <b class="a3d-fac-not">Not for measuring</b>')):'')+
      ' <button type="button" class="pri" data-facact="rectify">Rectify onto the wall</button>'+(o.facade?' <button type="button" data-facact="remove">Remove the picture</button>':'')+'</div>'+
      (o.facade?'<div class="a3d-fop-note" data-facon>On this wall: '+(o.facade.measurable?'checked, '+(o.facade.rms*100).toFixed(1)+' cm RMS':'<b class="a3d-fac-not">not for measuring</b>')+', made '+bimEsc(o.facade.made||'')+'</div>':'')+
      '<div class="a3d-fop-note">Four control pairs or more fix the picture; check points are kept out and give the error. Over 5 cm RMS, or with no check point, it is a picture only.</div>';
    d.innerHTML=h;
    bimFacDraw();
  }
  function bimFacDraw(){
    var d=document.getElementById('a3d-fac'),pc,wc,g,im=A3D_FAC.img,k,F=A3D_FAC.face,s,i,pt,P=A3D_FAC.pairs,mark;
    if(!d)return;
    pc=d.querySelector('[data-faccv="photo"]');wc=d.querySelector('[data-faccv="wall"]');
    mark=function(c,x,y,col,n){c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.stroke();c.fillStyle=col;c.font='11px sans-serif';c.fillText(String(n),x+7,y-6);};
    g=pc.getContext('2d');g.fillStyle='#14171a';g.fillRect(0,0,pc.width,pc.height);
    if(im){k=Math.min(pc.width/im.width,pc.height/im.height);A3D_FAC.pk=k;g.drawImage(im,0,0,im.width*k,im.height*k);
      for(i=0;i<P.length;i++)mark(g,P[i].photo[0]*k,P[i].photo[1]*k,P[i].check?'#ffcc33':'#33d17a',i+1);
      if(A3D_FAC.half&&A3D_FAC.half.kind==='photo')mark(g,A3D_FAC.half.p[0]*k,A3D_FAC.half.p[1]*k,'#ff5a5a','?');}
    s=bimFacElevScale(F);g=wc.getContext('2d');g.fillStyle='#e8e6e1';g.fillRect(0,0,wc.width,wc.height);
    g.strokeStyle='#555';g.lineWidth=1;
    F.polys.forEach(function(p){g.beginPath();p.forEach(function(q,j){var x=8+q[0]*s,y=wc.height-8-q[1]*s;if(j)g.lineTo(x,y);else g.moveTo(x,y);});g.closePath();g.stroke();});
    for(i=0;i<P.length;i++){pt=P[i].wall;mark(g,8+pt[0]*s,wc.height-8-pt[1]*s,P[i].check?'#b07800':'#1a7f45',i+1);}
    if(A3D_FAC.half&&A3D_FAC.half.kind==='wall')mark(g,8+A3D_FAC.half.p[0]*s,wc.height-8-A3D_FAC.half.p[1]*s,'#d22','?');
  }
  /* a click on the elevation in metres, snapped to a corner within 8 px */
  function bimFacWallAt(cx,cy,wc){
    var F=A3D_FAC.face,s=bimFacElevScale(F),x=(cx-8)/s,y=(wc.height-8-cy)/s,best=null,bd=8/s;
    F.polys.forEach(function(p){p.forEach(function(q){var dd=Math.sqrt((q[0]-x)*(q[0]-x)+(q[1]-y)*(q[1]-y));if(dd<=bd){bd=dd;best=q;}});});
    return best?[best[0],best[1]]:[Math.max(0,Math.min(F.w,x)),Math.max(0,Math.min(F.h,y))];
  }
  function bimFacWire(){
    if(A3D_FAC.wired)return;
    A3D_FAC.wired=true;
    document.addEventListener('click',function(ev){
      var t=ev.target,b,a,r,cv;
      if(!t||!t.closest||!t.closest('#a3d-fac'))return;
      cv=t.closest('[data-faccv]');
      if(cv){
        r=cv.getBoundingClientRect();
        var cx=(ev.clientX-r.left)*cv.width/r.width,cy=(ev.clientY-r.top)*cv.height/r.height;
        if(cv.getAttribute('data-faccv')==='photo'){if(A3D_FAC.img)bimFacClick('photo',[cx/A3D_FAC.pk,cy/A3D_FAC.pk]);else a3dToast('Open your photo first');}
        else bimFacClick('wall',bimFacWallAt(cx,cy,cv));
        return;
      }
      b=t.closest('[data-facact],[data-facunpair]');if(!b)return;
      if(b.hasAttribute('data-facunpair')){bimFacUnpair(+b.getAttribute('data-facunpair'));return;}
      a=b.getAttribute('data-facact');
      if(a==='close')bimFacClose();else if(a==='rectify')bimFacRectify();else if(a==='remove')bimFacRemove();
    });
    document.addEventListener('change',function(ev){
      var t=ev.target,k;
      if(!t||!t.closest||!t.closest('#a3d-fac'))return;
      k=t.getAttribute('data-fac');
      if(k==='face')bimFacPickFace(t.value);
      else if(k==='check'){A3D_FAC.check=t.checked;}
      else if(k==='photo'&&t.files&&t.files[0])bimFacLoadPhoto(t.files[0]);
    });
  }
export {
  A3D_FAC, bimFacClick, bimFacClose, bimFacCommand, bimFacOpen, bimFacPickFace, bimFacRectify, bimFacRemove,
  bimFacSetPhoto
};
