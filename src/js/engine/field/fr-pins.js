import { A3D, el } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { camMid } from '../core/mesh-primitives.js';
import { bimAlignGeom, bimAlignStationOffset, bimIsAlignment } from '../site/alignment-profile.js';
import { paint } from '../map/terrain-3d.js';
import { bimViewportCanvas } from '../ui/zoom-window-save-image.js';
import { bimFacePickAt } from '../editing/faces-push-pull.js';
import { A3D_REV } from '../core/objects-save.js';
import { bimIdbPut } from '../core/idb-store.js';
import { FR_STATUS_COLOR, frFit, frItemsShown, frUuid } from './fr-model.js';
import { A3D_FR, frData, frOpenItem, frPanelRender } from './fr-panel.js';
import { bimBimgHash, bimBimgKeep, bimBimgOk } from '../sheets/board-images.js';
import { groundPoint } from '../bim/csg-booleans.js';
import { bimViewCur, bimViewGo } from '../ui/view-tabs.js';

  /* ================= __acad3dV363: pins on the model (D6) =================
     A pin is placed by a tap on a face of the model (faces-push-pull.js bimFacePickAt). On a building element it is
     kept by the element's IFC GlobalId (bim.guid; the host's own object id changes at each load, bim-model.js) and its
     offset from the element's centre, so it follows the element when the model comes back from BIM changed; the world
     point is kept as well, for an element that is gone and for a model with no GlobalIds. It keeps the view it was
     placed from, a snapshot of that view (BCF's snapshot.png), the model's revision, and the station and offset on the
     project's first alignment. Pins are drawn over the model, coloured by status, numbered as the list is. */
  var A3D_FRPIN={placing:null,wired:false,hits:[],key:'',map:null,eat:0};
  function frObjCentre(o){
    var v=o&&o.mesh&&o.mesh.v,p=o&&o.pos||[0,0,0],mn=[1e18,1e18,1e18],mx=[-1e18,-1e18,-1e18],i,k;
    if(!v||!v.length)return null;
    for(i=0;i<v.length;i++)for(k=0;k<3;k++){mn[k]=Math.min(mn[k],v[i][k]+p[k]);mx[k]=Math.max(mx[k],v[i][k]+p[k]);}
    return [(mn[0]+mx[0])/2,(mn[1]+mx[1])/2,(mn[2]+mx[2])/2];
  }
  /* the building's elements by GlobalId, made again when the model changes */
  function frByGuid(){
    if(A3D_FRPIN.map&&A3D_FRPIN.key===A3D_REV+'|'+A3D.objs.length)return A3D_FRPIN.map;
    var m={};
    A3D.objs.forEach(function(o){if(o.bim&&o.bim.guid)m[o.bim.guid]=o;});
    A3D_FRPIN.map=m;A3D_FRPIN.key=A3D_REV+'|'+A3D.objs.length;
    return m;
  }
  /* where a pin is now: on its element, else where it was placed */
  function frPinWorld(p){
    if(!p)return null;
    var o=p.guid?frByGuid()[p.guid]:null,c=o&&p.off?frObjCentre(o):null;
    return c?[c[0]+p.off[0],c[1]+p.off[1],c[2]+p.off[2]]:(p.at?p.at.slice():c);
  }
  /* the station and offset of a point on the project's first alignment, or null */
  function frStation(P){
    var i,o,g,so;
    for(i=0;i<A3D.objs.length;i++){
      o=A3D.objs[i];
      if(!bimIsAlignment(o))continue;
      try{g=bimAlignGeom(o);so=g?bimAlignStationOffset(g,[P[0],P[2]]):null;}catch(eA){so=null;}
      if(so&&!so.beyond&&isFinite(so.sta))return {sta:so.sta,soff:so.off,aln:String(o.name||'Alignment').slice(0,80)};
      return null;
    }
    return null;
  }
  /* __acad3dV374e: no model under the tap: the current level's own plane, or null (the sky, or too far off to mean a place) */
  function frGroundHit(x,y){
    var lv=(A3D.levels||[]).filter(function(l){return l.id===A3D.activeLevel;})[0],e=lv&&isFinite(lv.elev)?lv.elev:0,P=groundPoint(x,y,e),c=A3D.cam;
    if(!P||Math.sqrt(Math.pow(P[0]-c.tx,2)+Math.pow(P[2]-c.tz,2))>Math.max(c.dist,1)*20)return null;
    return {o:{name:lv&&lv.name?String(lv.name):'the ground'},P:P,N:[0,1,0]};
  }
  /* a pin from a pick ({o, P, N}) */
  function frPinFrom(hit){
    var o=hit.o,g=o&&o.bim&&typeof o.bim.guid==='string'&&/^[0-9A-Za-z_$]{22}$/.test(o.bim.guid)?o.bim.guid:'',c=g?frObjCentre(o):null,st=frStation(hit.P),cam=A3D.cam;
    return {at:hit.P.slice(),guid:g,off:c?[hit.P[0]-c[0],hit.P[1]-c[1],hit.P[2]-c[2]]:null,n:hit.N?hit.N.slice():null,
      name:String(o&&(o.name||(o.bim&&o.bim.ifcType))||'').slice(0,120),
      cam:{yaw:cam.yaw,pitch:cam.pitch,dist:cam.dist,tx:cam.tx,ty:cam.ty,tz:cam.tz,flat:!!A3D.flat},rev:A3D.bimModel?A3D.bimModel.rev||0:0,
      sta:st?st.sta:null,soff:st?st.soff:null,aln:st?st.aln:'',snap:'',vp:frUuid()};
  }
  /* the view as it is, as a PNG of 1024 px at most on its long side, kept by its hash (BCF's snapshot) */
  function frSnapshot(){
    try{
      var src=bimViewportCanvas().cv,s=frFit(src.width,src.height,1024),c=document.createElement('canvas'),d,h;
      c.width=s[0];c.height=s[1];c.getContext('2d').drawImage(src,0,0,s[0],s[1]);
      d=c.toDataURL('image/png');
      if(!bimBimgOk(d))return '';
      h=bimBimgHash(d);
      bimBimgKeep(h,d);
      bimIdbPut('img:'+h,{data:d,saved:Date.now(),v:1},function(err){if(err)console.warn('[Field] A snapshot could not be kept in the browser\'s database',err);});
      return h;
    }catch(eS){console.warn('[Field] The view could not be taken as a snapshot',eS);return '';}
  }
  /* ---- placing: the next tap on the model is the pin; cb(pin) ---- */
  function frCanvasXY(ev){var r=el.cv.getBoundingClientRect();return [ev.clientX-r.left,ev.clientY-r.top];}
  function frPinWire(){
    if(A3D_FRPIN.wired||!el.cv||!el.cv.parentNode)return;
    var vp=el.cv.parentNode;
    A3D_FRPIN.wired=true;
    vp.addEventListener('pointerdown',function(ev){
      var xy,hit,cb,i,h;
      A3D_FRPIN.eat=0;   /* a new gesture is never the pin's */
      if(A3D_FRPIN.placing){
        if(ev.button>0)return;
        ev.stopPropagation();if(ev.cancelable)ev.preventDefault();
        xy=frCanvasXY(ev);
        try{hit=bimFacePickAt(xy[0],xy[1]);}catch(eP){hit=null;console.warn('[Field] The model could not be picked',eP);}
        if(!hit||!hit.P)hit=frGroundHit(xy[0],xy[1]);   /* __acad3dV374e: a site has a plan before it has a model */
        if(!hit){a3dToast('Tap the plan or the model to place the pin');return;}
        cb=A3D_FRPIN.placing;A3D_FRPIN.placing=null;vp.classList.remove('a3d-frp-placing');
        A3D_FRPIN.eat=Date.now()+1500;   /* the rest of this tap is the pin's, not a selection or an orbit */
        cb(frPinFrom(hit));
        return;
      }
      if(!A3D_FR.open||!A3D_FR.show||!A3D_FRPIN.hits.length)return;
      xy=frCanvasXY(ev);
      for(i=A3D_FRPIN.hits.length-1;i>=0;i--){
        h=A3D_FRPIN.hits[i];
        if(Math.abs(h.x-xy[0])<=16&&Math.abs(h.y-xy[1])<=16){ev.stopPropagation();if(ev.cancelable)ev.preventDefault();A3D_FRPIN.eat=Date.now()+1500;frOpenItem(h.id);return;}
      }
    },true);
    ['mousedown','mouseup','pointerup','touchstart','touchend','click','dblclick'].forEach(function(n){
      vp.addEventListener(n,function(ev){if(A3D_FRPIN.placing||Date.now()<A3D_FRPIN.eat){ev.stopPropagation();if(ev.cancelable)ev.preventDefault();}},{capture:true,passive:false});
    });
    document.addEventListener('keydown',function(ev){if(A3D_FRPIN.placing&&ev.key==='Escape'){ev.stopPropagation();frPinCancel();frPanelRender();}},true);
  }
  function frPinPlace(cb){
    frPinWire();
    if(!el.cv||!el.cv.parentNode){a3dToast('No view to place a pin on');return false;}
    if(bimViewCur()!=='own')bimViewGo('own');   /* an app's page covers the plan */
    A3D_FRPIN.placing=cb;
    el.cv.parentNode.classList.add('a3d-frp-placing');
    return true;
  }
  function frPinCancel(){if(A3D_FRPIN.placing){A3D_FRPIN.placing=null;if(el.cv&&el.cv.parentNode)el.cv.parentNode.classList.remove('a3d-frp-placing');}}
  /* ---- drawn over the model (terrain-3d.js, after the notes) ---- */
  function frProj(p,V,W,H){
    var x=p[0]-V.eye[0],y=p[1]-V.eye[1],z=p[2]-V.eye[2],xc=x*V.r[0]+y*V.r[1]+z*V.r[2],yc=x*V.u[0]+y*V.u[1]+z*V.u[2],zc=x*V.d[0]+y*V.d[1]+z*V.d[2],k,f;
    if(A3D.flat){k=H*1.2/Math.max(A3D.cam.dist,0.5);return [camMid(W,H)+xc*k,H/2-yc*k];}
    if(-zc<0.2)return null;
    f=H*1.2;
    return [camMid(W,H)+xc*f/(-zc),H/2-yc*f/(-zc)];
  }
  function frDraw(ctx,V,W,H){
    A3D_FRPIN.hits=[];
    if(!A3D_FR.show)return;
    var L=frItemsShown(frData()),i,it,p,s,col;
    for(i=0;i<L.length;i++){
      it=L[i];
      if(!it.pin)continue;
      p=frPinWorld(it.pin);
      s=p?frProj(p,V,W,H):null;
      if(!s||s[0]<-20||s[1]<-20||s[0]>W+20||s[1]>H+20)continue;
      col=FR_STATUS_COLOR[it.status]||'#e0603a';
      ctx.save();
      ctx.beginPath();ctx.moveTo(s[0],s[1]);ctx.lineTo(s[0]-6,s[1]-14);ctx.lineTo(s[0]+6,s[1]-14);ctx.closePath();
      ctx.fillStyle=col;ctx.fill();
      ctx.beginPath();ctx.arc(s[0],s[1]-20,11,0,Math.PI*2);ctx.fill();
      ctx.lineWidth=it.id===A3D_FR.item?3:1.5;ctx.strokeStyle=it.id===A3D_FR.item?'#ffffff':'rgba(0,0,0,.55)';ctx.stroke();
      ctx.fillStyle='#ffffff';ctx.font='bold 11px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(String(i+1),s[0],s[1]-20);
      ctx.restore();
      A3D_FRPIN.hits.push({id:it.id,x:s[0],y:s[1]-20});
    }
  }
  /* the view a pin was placed from */
  function frPinView(p){
    var c=p&&p.cam;
    if(!c)return false;
    A3D.cam.yaw=c.yaw;A3D.cam.pitch=c.pitch;A3D.cam.dist=c.dist;A3D.cam.tx=c.tx;A3D.cam.ty=c.ty;A3D.cam.tz=c.tz;A3D.cam.sh=0;
    try{paint();}catch(eP){console.warn('[Field] The view could not be drawn',eP);}
    return true;
  }
export {
  A3D_FRPIN, frByGuid, frDraw, frObjCentre, frPinCancel, frPinPlace, frPinView, frPinWire, frPinWorld,
  frSnapshot
};
