import { A3D, el } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimLayerById } from '../layers/layer-rules.js';
import { bimLayerByName, bimLayerNew } from '../layers/select-change.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimPropRow } from '../properties/palette.js';
import { refreshProps } from '../site-analysis/panel.js';
import {
  BIM_SPLAT_MAX, bimSplatBounds, bimSplatCov, bimSplatFit2, bimSplatFitError, bimSplatNearRay, bimSplatParse,
  bimSplatPlaced, bimSplatThin, bimSplatUp
} from './splats.js';
import { A3D_RV, bimRvSetOn } from './rendered-view.js';
import { paint } from '../map/terrain-3d.js';
import { bimRayPlane, bimScreenRay } from '../gizmo/transform-gizmo.js';
import { bimFmtLen } from '../gizmo/gizmo-handles.js';
import { bimFacePickAt } from '../editing/faces-push-pull.js';
import { saveSoon } from '../core/objects-save.js';
import { bimIdbDel, bimIdbGet, bimIdbPut } from '../core/idb-store.js';
import { bimShadowGround } from '../site/shadows.js';
import { cvXY } from '../sheets/presentation-panel.js';


  /* ================= __acad3dV205 WO-06: splat captures as a backdrop, in the app =================
     docs/work-orders/v205/SPEC.md and docs/research/research-notion-v192-splats.md (the owner, 2026-11-14: as the
     research recommends). A .splat capture (antimatter15's format) is opened as a picture to trace against, never as
     the model's geometry: it is not an object, so it is never selected, measured, snapped to or exported; it is drawn
     only in the rendered view (render/splat-draw.js), and only while its layer, Splat backdrop, is on.

     The project keeps each capture's record (A3D.splats: its name, its count, its placement); the capture's own bytes
     stay in this browser's database under splat:<id>, as a photo would: a project file opened elsewhere shows the
     record, and the same .splat opened there again is put back in it. Placed with two point pairs: a point on the
     capture, then the same point in the model, twice; the placement is a scale, a turn about the vertical and a move
     (bimSplatFit2), and the error said is how far the second capture point lands from its model point. */
  var BIM_SPLAT_LAYER='Splat backdrop';
  var A3D_SPL={data:{},placed:{},place:null,wired:false};
  /* the records as saved, kept only when whole */
  function bimSplatClean(a){
    var out=[],i,r,T;
    if(!Array.isArray(a))return [];
    for(i=0;i<a.length;i++){
      r=a[i];
      if(!r||typeof r.id!=='string'||typeof r.name!=='string'||!(r.n>0))continue;
      T=r.T;
      if(!T||!(T.s>0)||!isFinite(T.rot)||!Array.isArray(T.t)||T.t.length!==3||!T.t.every(isFinite))T={s:1,rot:0,t:[0,0,0]};
      out.push({id:r.id,name:r.name,n:r.n,kept:(r.kept>0?r.kept:r.n),layer:typeof r.layer==='string'?r.layer:'',
        T:{s:T.s,rot:T.rot,t:[T.t[0],T.t[1],T.t[2]],flip:!!T.flip},err:isFinite(r.err)?r.err:null,placed:!!r.placed});
    }
    return out;
  }
  function bimSplatList(){if(!Array.isArray(A3D.splats))A3D.splats=[];return A3D.splats;}
  function bimSplatById(id){var L=bimSplatList(),i;for(i=0;i<L.length;i++)if(L[i].id===id)return L[i];return null;}
  /* the layer the captures are on, made (not made current) the first time */
  function bimSplatLayer(){
    return bimLayerByName(BIM_SPLAT_LAYER)||bimLayerNew({name:BIM_SPLAT_LAYER,color:'#8fa3b8',current:false});
  }
  function bimSplatShown(r){
    var L=bimLayerById(r.layer)||bimLayerByName(BIM_SPLAT_LAYER);
    return !L||(L.visible!==false&&!L.frozen);
  }
  /* a capture's arrays, kept: the splats (thinned to the limit) and their spreads */
  function bimSplatKeep(id,buf){
    var S=bimSplatParse(buf);
    if(S.error||!S.n)return null;
    var K=bimSplatThin(S,BIM_SPLAT_MAX);
    A3D_SPL.data[id]={S:K,cov:bimSplatCov(K)};
    delete A3D_SPL.placed[id];
    return A3D_SPL.data[id];
  }
  /* the arrays for a record: read from the browser's database the first time (null until then, 'missing' when gone) */
  function bimSplatData(r){
    var D=A3D_SPL.data[r.id];
    if(D)return (D==='loading'||D==='missing')?null:D;
    A3D_SPL.data[r.id]='loading';
    bimIdbGet('splat:'+r.id,function(err,v){
      if(err||!v||!bimSplatKeep(r.id,v)){
        A3D_SPL.data[r.id]='missing';
        if(err)console.warn('[BIM] Splats: '+r.name+' could not be read from this browser',err);
        refreshProps();
        return;
      }
      A3D_RV.sig='';
      if(A3D.on)paint();
      refreshProps();
    });
    return null;
  }
  /* the capture placed, kept until its placement changes */
  function bimSplatSig(r){return r.id+':'+r.T.s+':'+r.T.rot+':'+r.T.t.join(',')+':'+(r.T.flip?1:0);}
  function bimSplatArrays(r){
    var D=bimSplatData(r),sig=bimSplatSig(r),P=A3D_SPL.placed[r.id];
    if(!D)return null;
    if(!P||P.sig!==sig){P=bimSplatPlaced(D.S,D.cov,r.T);P.sig=sig;A3D_SPL.placed[r.id]=P;}
    return {n:D.S.n,pos:P.pos,cov:P.cov,rgba:D.S.rgba};
  }
  /* the rendered view's parts: one for each capture shown and read */
  function bimSplatItems(items){
    var L=bimSplatList(),i,r;
    for(i=0;i<L.length;i++){
      r=L[i];
      if(!bimSplatShown(r)||!bimSplatData(r))continue;
      items.push({key:'sp'+r.id,sig:bimSplatSig(r),splat:r});
    }
    return items;
  }
  /* ---------- opening a capture ---------- */
  function bimSplatImport(buf,name){
    var S=bimSplatParse(buf),L,r,i,id,focus,b,K;
    if(S.error){a3dToast(name+': '+S.error);return null;}
    if(!S.n){a3dToast(name+' holds no splats');return null;}
    /* the same capture a record is missing (a project opened in another browser) goes back into it */
    for(i=0;i<bimSplatList().length;i++){
      r=A3D.splats[i];
      if(r.name===name&&r.n===S.n&&A3D_SPL.data[r.id]==='missing'){
        bimSplatStore(r,buf);bimSplatKeep(r.id,buf);
        A3D_RV.sig='';if(A3D.on)paint();refreshProps();
        a3dToast(name+': put back in its place');
        return r;
      }
    }
    pushUndo();
    L=bimSplatLayer();
    id='splat-'+Date.now().toString(36)+'-'+(A3D.seq++);
    K=bimSplatKeep(id,buf).S;
    b=bimSplatBounds(K.pos);
    focus=[A3D.cam.tx||0,A3D.cam.ty||0,A3D.cam.tz||0];
    r={id:id,name:name,n:S.n,kept:K.n,layer:L?L.id:'',err:null,placed:false,
      T:{s:1,rot:0,t:[focus[0]-b.centre[0],focus[1]-b.centre[1],focus[2]-b.centre[2]],flip:false}};   /* at the view's centre until placed */
    bimSplatList().push(r);
    bimSplatStore(r,buf);
    saveSoon();refreshProps();
    a3dToast(name+': '+S.n.toLocaleString()+' splats'+(K.thinned?' (every '+K.thinned+'th kept: the limit is '+BIM_SPLAT_MAX.toLocaleString()+')':'')+
      ', a backdrop in the rendered view on the layer '+BIM_SPLAT_LAYER+'. Place it from Properties, View (no selection).');
    if(!A3D_RV.on)bimRvSetOn(true);else{A3D_RV.sig='';paint();}
    return r;
  }
  function bimSplatStore(r,buf){
    bimIdbPut('splat:'+r.id,buf,function(err){
      if(!err)return;
      console.warn('[BIM] Splats: '+r.name+' could not be kept in this browser',err);
      a3dToast(r.name+' could not be kept in this browser: it is shown until the page is closed');
    });
  }
  function bimSplatRemove(id){
    var L=bimSplatList(),i;
    for(i=0;i<L.length;i++)if(L[i].id===id){
      pushUndo();
      L.splice(i,1);
      delete A3D_SPL.data[id];delete A3D_SPL.placed[id];
      bimIdbDel('splat:'+id,function(err){if(err)console.warn('[BIM] Splats: the capture could not be removed from this browser',err);});
      A3D_RV.sig='';saveSoon();paint();refreshProps();
      return true;
    }
    return false;
  }
  function bimSplatFlip(id){
    var r=bimSplatById(id);
    if(!r)return false;
    pushUndo();
    r.T.flip=!r.T.flip;r.placed=false;r.err=null;
    A3D_RV.sig='';saveSoon();paint();refreshProps();
    a3dToast(r.name+(r.T.flip?': turned upside down':': back the right way up')+'; place it again');
    return true;
  }
  /* the placement from two pairs (a: points of the capture as it stands, b: the model's); the error, or null */
  function bimSplatSetPlace(id,a0,a1,b0,b1){
    var r=bimSplatById(id),T;
    if(!r)return null;
    T=bimSplatFit2(a0,a1,b0,b1);
    if(!T){a3dToast('Place: each pair\'s two points must be apart in plan');return null;}
    T.flip=r.T.flip;
    pushUndo();
    r.T=T;r.placed=true;r.err=bimSplatFitError(T,a1,b1);
    A3D_RV.sig='';saveSoon();paint();refreshProps();
    a3dToast(r.name+' placed: scale '+bimSplatNum(T.s,3)+', turned '+bimSplatNum(T.rot*180/Math.PI,1)+' degrees, error '+bimFmtLen(r.err)+
      ' (the second capture point from its model point)');
    return r.err;
  }
  function bimSplatNum(v,dp){return (Math.round(v*Math.pow(10,dp))/Math.pow(10,dp)).toString();}
  /* ---------- the placement tool: four clicks ---------- */
  var BIM_SPLAT_STEPS=['Place: click a point on the capture','Place: click the same point in the model',
    'Place: click a second point on the capture, apart from the first','Place: click the same point in the model'];
  function bimSplatPlaceStart(id){
    var r=bimSplatById(id);
    if(!r)return false;
    if(!A3D.on){a3dToast('Open the model (3D) first');return false;}
    if(!bimSplatData(r)){a3dToast(r.name+' is not read yet: try again in a moment');return false;}
    if(!bimSplatShown(r)){a3dToast('Turn the layer '+BIM_SPLAT_LAYER+' on first');return false;}
    if(!A3D_RV.on)bimRvSetOn(true);
    A3D_SPL.place={id:id,pts:[]};
    a3dToast(BIM_SPLAT_STEPS[0]+' (Esc to stop)');
    return true;
  }
  function bimSplatPlaceStop(){if(A3D_SPL.place){A3D_SPL.place=null;a3dToast('Place stopped');}}
  /* one click of the tool at canvas pixel x, y */
  function bimSplatPlaceClick(x,y){
    var P=A3D_SPL.place,r=P?bimSplatById(P.id):null,ray,D,i,pk,p;
    if(!r){A3D_SPL.place=null;return false;}
    ray=bimScreenRay(x,y);
    if(P.pts.length%2===0){
      D=A3D_SPL.placed[r.id];
      i=D?bimSplatNearRay(D.pos,ray.o,ray.d,0.02):-1;
      if(i<0){a3dToast('No splat there: click on the capture');return true;}
      D=A3D_SPL.data[r.id].S;
      p=bimSplatUp(r.T,[D.pos[i*3],D.pos[i*3+1],D.pos[i*3+2]]);
    }else{
      pk=bimFacePickAt(x,y);
      p=pk?pk.P:bimRayPlane(x,y,[0,bimShadowGround(),0],[0,1,0],0.02);
      if(!p){a3dToast('Nothing there: click on the model or the ground');return true;}
    }
    P.pts.push(p);
    if(P.pts.length<4){a3dToast(BIM_SPLAT_STEPS[P.pts.length]);return true;}
    A3D_SPL.place=null;
    bimSplatSetPlace(r.id,P.pts[0],P.pts[2],P.pts[1],P.pts[3]);
    return true;
  }
  /* ---------- Properties, View (no selection) ---------- */
  function bimSplatPropsHtml(){
    var L=bimSplatList(),h='',i,r,D,st;
    for(i=0;i<L.length;i++){
      r=L[i];D=A3D_SPL.data[r.id];
      st=D==='missing'?'Not in this browser: open '+r.name+' again to put it back':
        (r.placed?('Placed, error '+bimFmtLen(r.err||0)+', scale '+bimSplatNum(r.T.s,3)):'Not placed: at the view\'s centre');
      h+=bimPropRow('Splats','<span class="a3d-pstatic">'+bimEsc(r.name)+', '+r.n.toLocaleString()+' splats'+
        (r.kept<r.n?' ('+r.kept.toLocaleString()+' kept)':'')+'; '+bimEsc(st)+'</span>');
      h+=bimPropRow('','<button class="a3d-pedit" data-splatact="place:'+bimEsc(r.id)+'">Place...</button> '+
        '<button class="a3d-pedit" data-splatact="flip:'+bimEsc(r.id)+'">'+(r.T.flip?'Right way up':'Upside down')+'</button> '+
        '<button class="a3d-pedit" data-splatact="remove:'+bimEsc(r.id)+'">Remove</button>');
    }
    return h;
  }
  /* the buttons, and the canvas's clicks while the tool is on (taken before every other tool sees them) */
  function bimSplatStart(){
    if(A3D_SPL.wired)return;
    A3D_SPL.wired=true;
    document.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('[data-splatact]'):null,a,k;
      if(!b)return;
      a=b.getAttribute('data-splatact');k=a.indexOf(':');
      try{
        if(a.slice(0,k)==='place')bimSplatPlaceStart(a.slice(k+1));
        else if(a.slice(0,k)==='flip')bimSplatFlip(a.slice(k+1));
        else if(a.slice(0,k)==='remove')bimSplatRemove(a.slice(k+1));
      }catch(eA){console.warn('[BIM] Splats: '+a+' failed',eA);a3dToast('Splats: that failed: '+String(eA&&eA.message||eA));}
    });
    function take(ev){
      if(!A3D_SPL.place||!el.cv||ev.target!==el.cv)return;
      ev.stopPropagation();ev.preventDefault();
      if(ev.type!=='pointerdown'||ev.button!==0)return;
      try{var xy=cvXY(ev);bimSplatPlaceClick(xy[0],xy[1]);}
      catch(eP){A3D_SPL.place=null;console.warn('[BIM] Splats: the placement failed',eP);a3dToast('Place failed: '+String(eP&&eP.message||eP));}
    }
    ['pointerdown','mousedown','mouseup','click','dblclick','touchstart'].forEach(function(t){document.addEventListener(t,take,{capture:true,passive:false});});
    document.addEventListener('keydown',function(ev){if(A3D_SPL.place&&ev.key==='Escape'){ev.stopPropagation();bimSplatPlaceStop();}},true);
  }
export {
  A3D_SPL, BIM_SPLAT_LAYER, bimSplatArrays, bimSplatClean, bimSplatFlip, bimSplatImport, bimSplatItems,
  bimSplatPlaceStart, bimSplatPropsHtml, bimSplatRemove, bimSplatSetPlace, bimSplatStart
};
