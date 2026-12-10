import { A3D } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { meshOf } from '../core/mesh-primitives.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimTriggerDownload } from '../annotation/annotation-pick.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispNum } from '../properties/palette.js';
import { toScreen } from '../io/import-entry.js';
import { bimMeshBox } from '../render/gpu-batches.js';
import { bimMapOrigin, bimModelToGeo } from '../map/map-tiles.js';
import { paint } from '../map/terrain-3d.js';
import { saveSoon } from '../core/objects-save.js';
import { bimDpFootprint, bimDpGsd, bimDpHeight, bimDpLines, bimDpSpacing } from './drone-plan.js';

  /* ================= __acad3dV227 WO-06: the capture planner =================
     docs/work-orders/v227/SPEC.md. Massing & Site, Site, Drone Capture: the selection's footprint (a bridge, a deck, any
     solids), the drone's camera, a target ground sample distance and the overlaps give the flight height, the photo
     spacing and the flight lines (drone-plan.js). The lines run along the footprint's longer side, side by side across
     it, back and forth, at the height above the selection's top; they are drawn over the model and exported as
     waypoints (CSV: line, photo, model x and z, altitude, and latitude and longitude when the site has its place) for the
     owner's flight app. The settings are the project's; the plan is worked out again from them. Photogrammetry stays
     outside the app (SPEC 1). */
  var BIM_DRN_CAMS=[
    {id:'1in20',name:'1-inch sensor, 20 MP (13.2 x 8.8 mm, 8.8 mm lens, 5472 px)',sw:13.2,sh:8.8,f:8.8,iw:5472}
  ];
  var A3D_DRN={open:false,wired:false,plan:null,drawn:0};
  function bimDrnNum(v,lo,hi,d){v=typeof v==='number'?v:parseFloat(v);return isFinite(v)&&v>=lo&&v<=hi?v:d;}
  /* the project's settings, cleaned: the camera, the target GSD (cm a pixel), the overlaps (0 to 0.95) */
  function bimDrnClean(d){
    var c=BIM_DRN_CAMS[0];
    d=d&&typeof d==='object'?d:{};
    return {sw:bimDrnNum(d.sw,0.1,100,c.sw),sh:bimDrnNum(d.sh,0.1,100,c.sh),f:bimDrnNum(d.f,0.5,500,c.f),iw:Math.round(bimDrnNum(d.iw,100,100000,c.iw)),
      gsd:bimDrnNum(d.gsd,0.05,50,1),fo:bimDrnNum(d.fo,0,0.95,0.8),so:bimDrnNum(d.so,0,0.95,0.7)};
  }
  function bimDrnSettings(){A3D.drone=bimDrnClean(A3D.drone);return A3D.drone;}
  /* the footprint of the selection: its box in plan and its top */
  function bimDrnBox(ids){
    var b=null,i,o,m,lb,x;
    for(i=0;i<(ids||[]).length;i++){
      o=objById(ids[i]);if(!o)continue;
      try{m=meshOf(o);}catch(eM){m=null;}
      if(!m||!m.v||!m.v.length)continue;
      lb=bimMeshBox(m);x=o.pos||[0,0,0];
      if(!b)b={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity,top:-Infinity};
      b.minX=Math.min(b.minX,x[0]+lb[0]);b.maxX=Math.max(b.maxX,x[0]+lb[3]);
      b.minZ=Math.min(b.minZ,x[2]+lb[2]);b.maxZ=Math.max(b.maxZ,x[2]+lb[5]);
      b.top=Math.max(b.top,x[1]+lb[4]);
    }
    return b;
  }
  /* the plan: the height for the GSD, a photo's footprint, the spacings, the lines and their photos */
  function bimDrnPlan(box,P){
    var h,fp,fwd,side,alongX,len,wid,n,m,c0,c1,k,j,a,wps=[],lines=[],t,s0,e0;
    if(!box)return {error:'Select the bridge (or any solids) to plan over'};
    h=bimDpHeight(P.gsd,P.sw,P.f,P.iw);
    fp=h===null?null:bimDpFootprint(P.sw,P.sh,P.f,h);
    if(!fp)return {error:'The camera\'s numbers are not valid'};
    fwd=bimDpSpacing(fp.h,P.fo);side=bimDpSpacing(fp.w,P.so);
    if(!(fwd>0)||!(side>0))return {error:'The overlaps leave no spacing'};
    alongX=box.maxX-box.minX>=box.maxZ-box.minZ;
    len=alongX?box.maxX-box.minX:box.maxZ-box.minZ;wid=alongX?box.maxZ-box.minZ:box.maxX-box.minX;
    n=bimDpLines(wid,side);m=bimDpLines(len,fwd);
    if(n===null||m===null)return {error:'The footprint could not be covered'};
    if(n*m>20000)return {error:'More than 20000 photos: raise the GSD or lower the overlaps'};
    c0=alongX?(box.minZ+box.maxZ)/2:(box.minX+box.maxX)/2;
    c1=alongX?(box.minX+box.maxX)/2:(box.minZ+box.maxZ)/2;
    for(k=0;k<n;k++){
      a=c0+(k-(n-1)/2)*side;
      s0=c1-(m-1)/2*fwd;e0=c1+(m-1)/2*fwd;
      lines.push(alongX?[[s0,a],[e0,a]]:[[a,s0],[a,e0]]);
      for(j=0;j<m;j++){
        t=k%2?e0-j*fwd:s0+j*fwd;   /* back and forth */
        wps.push({line:k+1,photo:j+1,x:alongX?t:a,z:alongX?a:t});
      }
    }
    return {height:h,alt:box.top+h,gsd:bimDpGsd(P.sw,P.f,P.iw,h),fp:fp,fwd:fwd,side:side,lines:lines,count:n,photos:wps.length,
      along:alongX?'x':'z',len:len,wid:wid,top:box.top,wps:wps};
  }
  function bimDrnR(v,d){var k=Math.pow(10,d);return Math.round(v*k)/k;}
  /* the waypoints as CSV, with latitude and longitude when the site has its place */
  function bimDrnCsv(plan,org){
    var out=['line,photo,x_m,z_m,altitude_m,latitude,longitude'],i,w,g;
    for(i=0;i<plan.wps.length;i++){
      w=plan.wps[i];g=org?bimModelToGeo(w.x,w.z,org):null;
      out.push([w.line,w.photo,bimDrnR(w.x,3),bimDrnR(w.z,3),bimDrnR(plan.alt,2),g?bimDrnR(g[1],8):'',g?bimDrnR(g[0],8):''].join(','));
    }
    return out.join('\n')+'\n';
  }
  /* the plan again from the selection and the settings */
  function bimDrnRun(){
    var ids=(A3D.selSet&&A3D.selSet.length)?A3D.selSet.slice():(A3D.sel?[A3D.sel]:[]);
    A3D_DRN.plan=bimDrnPlan(bimDrnBox(ids),bimDrnSettings());
    bimDrnRender();
    try{if(A3D.on)paint();}catch(eP){console.warn('[BIM] Drone capture: the repaint failed',eP);}
    return A3D_DRN.plan;
  }
  function bimDrnSet(k,v){
    var P=bimDrnSettings(),Q={},x;
    for(x in P)if(P.hasOwnProperty(x))Q[x]=P[x];
    Q[k]=v;Q=bimDrnClean(Q);
    if(Q[k]===P[k])return false;
    pushUndo();A3D.drone=Q;saveSoon();
    if(A3D_DRN.plan&&!A3D_DRN.plan.error)bimDrnRun();else bimDrnRender();
    return true;
  }
  function bimDrnExport(){
    var p=A3D_DRN.plan;
    if(!p||p.error){a3dToast('Drone capture: plan over the selection first');return null;}
    var csv=bimDrnCsv(p,bimMapOrigin());
    bimTriggerDownload(csv,'drone-waypoints.csv','text/csv');
    a3dToast('Drone capture: '+p.photos+' waypoints exported'+(bimMapOrigin()?'':' (model x and z only: give the site its place for latitude and longitude)'));
    return csv;
  }
  /* the flight lines over the model, at their altitude, and the photos as dots */
  function bimDrnDraw(ctx,V,W,H){
    var p=A3D_DRN.plan,i,a,b,w;
    A3D_DRN.drawn=0;
    if(!A3D_DRN.open||!p||p.error)return;
    ctx.save();ctx.strokeStyle='rgba(230,120,20,0.95)';ctx.fillStyle='rgba(230,120,20,0.95)';ctx.lineWidth=1.6;
    for(i=0;i<p.lines.length;i++){
      a=toScreen([p.lines[i][0][0],p.alt,p.lines[i][0][1]],V,W,H);b=toScreen([p.lines[i][1][0],p.alt,p.lines[i][1][1]],V,W,H);
      if(!a||!b)continue;
      ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();A3D_DRN.drawn++;
    }
    if(p.photos<=4000)for(i=0;i<p.wps.length;i++){
      w=toScreen([p.wps[i].x,p.alt,p.wps[i].z],V,W,H);if(!w)continue;
      ctx.fillRect(w[0]-1.5,w[1]-1.5,3,3);
    }
    ctx.restore();
  }
  /* ---------- the panel ---------- */
  function bimDrnRender(){
    var d=document.getElementById('a3d-drn'),P,p=A3D_DRN.plan,h,f=function(v,n){return bimDispNum(v,n);};
    if(!A3D_DRN.open){if(d)d.parentNode.removeChild(d);return;}
    P=bimDrnSettings();
    if(!d){d=document.createElement('div');d.id='a3d-drn';d.className='a3d-fop a3d-pfm a3d-drn';d.setAttribute('role','dialog');d.setAttribute('aria-label','Drone Capture');document.body.appendChild(d);}
    h='<div class="a3d-fop-h"><b>Drone Capture</b><span>flight lines for photos of the selection</span><button type="button" data-drnact="close">Close</button></div>'+
      '<div class="a3d-pfm-sec">Camera <select data-drn="cam"><option value="">Custom</option>'+BIM_DRN_CAMS.map(function(c){
        var on=c.sw===P.sw&&c.sh===P.sh&&c.f===P.f&&c.iw===P.iw;return '<option value="'+c.id+'"'+(on?' selected':'')+'>'+bimEsc(c.name)+'</option>';}).join('')+'</select></div>'+
      '<div class="a3d-pfm-sec">Sensor <input data-drn="sw" value="'+P.sw+'" style="width:52px" inputmode="decimal"> x <input data-drn="sh" value="'+P.sh+'" style="width:52px" inputmode="decimal"> mm, '+
      'lens <input data-drn="f" value="'+P.f+'" style="width:52px" inputmode="decimal"> mm, image <input data-drn="iw" value="'+P.iw+'" style="width:62px" inputmode="numeric"> px wide</div>'+
      '<div class="a3d-pfm-sec">Target GSD <input data-drn="gsd" value="'+P.gsd+'" style="width:52px" inputmode="decimal"> cm a pixel, overlap forward <input data-drn="fo" value="'+Math.round(P.fo*100)+'" style="width:44px" inputmode="numeric"> %, side <input data-drn="so" value="'+Math.round(P.so*100)+'" style="width:44px" inputmode="numeric"> %</div>'+
      '<div class="a3d-pfm-sec"><button type="button" data-drnact="plan">Plan over the selection</button> <button type="button" data-drnact="csv">Export waypoints</button></div>';
    if(p&&p.error)h+='<div class="a3d-fop-note" data-drn="out">'+bimEsc(p.error)+'</div>';
    else if(p)h+='<div class="a3d-fop-note" data-drn="out">Fly '+f(p.height,1)+' m above the top ('+f(p.alt,1)+' m in the model) for '+f(p.gsd,2)+' cm a pixel. '+
      'A photo covers '+f(p.fp.w,1)+' x '+f(p.fp.h,1)+' m; one every '+f(p.fwd,1)+' m along '+p.count+' line'+(p.count===1?'':'s')+' '+f(p.side,1)+' m apart: '+p.photos+' photos over '+f(p.len,1)+' x '+f(p.wid,1)+' m.</div>';
    else h+='<div class="a3d-fop-note" data-drn="out">Select the bridge, then Plan over the selection.</div>';
    h+='<div class="a3d-fop-note">For planning only: check the height against the airspace rules, the clearance to the structure and the flight app\'s own limits before flying. The photos are processed outside the app; the result comes back as a splat or a mesh.</div>';
    d.innerHTML=h;
  }
  function bimDrnOpen(){A3D_DRN.open=true;bimDrnWire();bimDrnRender();return true;}
  function bimDrnClose(){A3D_DRN.open=false;bimDrnRender();try{if(A3D.on)paint();}catch(eP){console.warn('[BIM] Drone capture: the repaint failed',eP);}}
  function bimDrnWire(){
    if(A3D_DRN.wired)return;
    A3D_DRN.wired=true;
    document.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('#a3d-drn button'):null,a;
      if(!b)return;
      a=b.getAttribute('data-drnact');
      if(a==='close')bimDrnClose();else if(a==='plan')bimDrnRun();else if(a==='csv')bimDrnExport();
    });
    document.addEventListener('change',function(ev){
      var t=ev.target,k=t&&t.closest&&t.closest('#a3d-drn')?t.getAttribute('data-drn'):null,c,i,Q,x,P;
      if(!k)return;
      if(k==='cam'){
        for(i=0;i<BIM_DRN_CAMS.length;i++)if(BIM_DRN_CAMS[i].id===t.value)c=BIM_DRN_CAMS[i];
        if(!c)return;
        P=bimDrnSettings();Q={};for(x in P)if(P.hasOwnProperty(x))Q[x]=P[x];
        Q.sw=c.sw;Q.sh=c.sh;Q.f=c.f;Q.iw=c.iw;
        pushUndo();A3D.drone=bimDrnClean(Q);saveSoon();
        if(A3D_DRN.plan&&!A3D_DRN.plan.error)bimDrnRun();else bimDrnRender();
        return;
      }
      bimDrnSet(k,(k==='fo'||k==='so')?parseFloat(t.value)/100:parseFloat(t.value));
    });
  }
export {
  A3D_DRN, bimDrnClean, bimDrnClose, bimDrnCsv, bimDrnDraw, bimDrnOpen, bimDrnRun, bimDrnSet, bimDrnSettings
};
