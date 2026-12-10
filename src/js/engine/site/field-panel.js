import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimAddPoint } from '../drawing/point-node.js';
import { bimTrueNorthDeg } from '../survey/survey-arithmetic.js';
import { bimEsc } from '../layers/layer-manager.js';
import { paint } from '../map/terrain-3d.js';
import { A3D_REV, saveSoon } from '../core/objects-save.js';
import { bimFeNext, bimFeResect } from './field-guide.js';
import { refreshTree } from '../sheets/presentation-panel.js';

  /* ================= __acad3dV224: Field (WO-05) =================
     docs/work-orders/v224/SPEC.md. Site, Field: where you stand, from bearings to points of the model you can see (the
     phone's compass or one typed), each pair of bearings met (bimFeResect) with their spread; and the field's steps in
     order, each offered only when the steps it waits on are done, each with a photo. A field aid, not a survey: the
     compass is magnetic, so the panel adds the declination you type. Nothing leaves the device. Saved with the project
     (A3D.field), each change one undo. Plan bearings are from TRUE north, through the project's true north as the sun
     and the north arrow use it (bimTrueNorthDeg). */
  var A3D_FLD={open:false,wired:false,heading:null,listen:null};
  function bimFldNum(v,lo,hi){var x=+v;return typeof v!=='boolean'&&v!==''&&v!==null&&isFinite(x)&&x>=lo&&x<=hi?x:null;}
  /* the stored field record, as saved, kept only where its shape is right */
  function bimFldClean(f){
    var out={decl:0,sights:[],steps:[]},i,s,t,ids={};
    if(!f||typeof f!=='object')return out;
    out.decl=bimFldNum(f.decl,-90,90)||0;
    if(Array.isArray(f.sights))for(i=0;i<f.sights.length&&out.sights.length<50;i++){
      s=f.sights[i];if(!s||typeof s!=='object'||!Array.isArray(s.at)||bimFldNum(s.at[0],-1e7,1e7)===null||bimFldNum(s.at[1],-1e7,1e7)===null)continue;
      if(bimFldNum(s.az,0,360)===null)continue;
      out.sights.push({name:typeof s.name==='string'?s.name.slice(0,60):'',at:[+s.at[0],+s.at[1]],az:+s.az});
    }
    if(Array.isArray(f.steps))for(i=0;i<f.steps.length&&out.steps.length<200;i++){
      t=f.steps[i];if(!t||typeof t!=='object'||typeof t.id!=='string'||!t.id||ids['#'+t.id])continue;
      ids['#'+t.id]=true;
      out.steps.push({id:t.id.slice(0,40),text:typeof t.text==='string'?t.text.slice(0,200):'',
        after:Array.isArray(t.after)?t.after.filter(function(a){return typeof a==='string';}).slice(0,20):[],
        done:t.done===true,photo:typeof t.photo==='string'&&/^data:image\/(jpeg|png);base64,/.test(t.photo)&&t.photo.length<400000?t.photo:null,
        when:typeof t.when==='string'?t.when.slice(0,30):null});
    }
    out.steps.forEach(function(x){x.after=x.after.filter(function(a){return ids['#'+a]&&a!==x.id;});});
    return out;
  }
  function bimFldData(){if(!A3D.field||!Array.isArray(A3D.field.steps))A3D.field=bimFldClean(A3D.field);return A3D.field;}

  /* the model's plan (x, z) as true east and north, and back */
  function bimFldToEN(x,z){var a=bimTrueNorthDeg()*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return [x*c+z*s,x*s-z*c];}
  function bimFldFromEN(e,n){var a=bimTrueNorthDeg()*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return [e*c+n*s,e*s-n*c];}
  /* the points of the model you can sight: its named points */
  function bimFldKnown(){
    var out=[],i,o;
    for(i=0;i<A3D.objs.length;i++){o=A3D.objs[i];if(o&&o.t==='sketch'&&o.kind==='point'&&o.pts&&o.pts[0])out.push({id:o.id,name:o.name||o.id,at:[+o.pts[0][0],+o.pts[0][1]]});}
    return out;
  }
  /* where you stand, from the sightings: each was taken FROM you TO a known point, so the ray back runs from the point
     along the reverse bearing. → {p: [x, z] in the model, spread (m), pairs} or null */
  function bimFldWhere(){
    var F=bimFldData(),obs=F.sights.map(function(s){return {from:bimFldToEN(s.at[0],s.at[1]),az:(s.az+F.decl+180+720)%360};}),r=bimFeResect(null,obs);
    if(!r)return null;
    return {p:bimFldFromEN(r.p[0],r.p[1]),spread:r.spread,pairs:r.pairs};
  }

  /* ---- the compass ---- */
  function bimFldHeading(ev){
    var h=null;
    if(typeof ev.webkitCompassHeading==='number'&&isFinite(ev.webkitCompassHeading))h=ev.webkitCompassHeading;
    else if(ev.absolute&&typeof ev.alpha==='number'&&isFinite(ev.alpha))h=(360-ev.alpha)%360;
    if(h===null)return;
    A3D_FLD.heading=h;
    var n=document.querySelector('#a3d-fld [data-fldhead]');
    if(n)n.textContent=h.toFixed(0)+'° magnetic';
  }
  function bimFldCompass(){
    var D=window.DeviceOrientationEvent,go=function(){
      if(A3D_FLD.listen)return;
      A3D_FLD.listen=bimFldHeading;
      window.addEventListener('deviceorientationabsolute',bimFldHeading);
      window.addEventListener('deviceorientation',bimFldHeading);
      setTimeout(function(){if(A3D_FLD.heading===null)a3dToast('No compass reading on this device: type the bearing instead');},3000);
    };
    if(!D){a3dToast('This device has no compass: type the bearing instead');return false;}
    if(typeof D.requestPermission==='function'){
      D.requestPermission().then(function(r){if(r==='granted')go();else a3dToast('The compass was not allowed: type the bearing instead');},function(e){console.warn('[Field] The compass could not be asked for',e);a3dToast('The compass could not be started: type the bearing instead');});
    }else go();
    return true;
  }
  function bimFldCompassOff(){
    if(!A3D_FLD.listen)return;
    window.removeEventListener('deviceorientationabsolute',A3D_FLD.listen);
    window.removeEventListener('deviceorientation',A3D_FLD.listen);
    A3D_FLD.listen=null;A3D_FLD.heading=null;
  }

  /* ---- changes, one undo each ---- */
  function bimFldSet(k,v){
    var F=bimFldData();
    if(k==='decl'){v=bimFldNum(v,-90,90);if(v===null)return false;pushUndo();F.decl=v;}
    else return false;
    saveSoon();bimFldRender();return true;
  }
  function bimFldSight(pointId,az){
    var K=bimFldKnown(),p=null,i,F=bimFldData();
    for(i=0;i<K.length;i++)if(K[i].id===pointId)p=K[i];
    az=bimFldNum(az,0,360);
    if(!p){a3dToast('Pick a point of the model first');return false;}
    if(az===null){a3dToast('A bearing is 0 to 360 degrees');return false;}
    pushUndo();F.sights.push({name:String(p.name).slice(0,60),at:p.at.slice(),az:az%360});saveSoon();bimFldRender();
    return true;
  }
  function bimFldUnsight(i){var F=bimFldData();if(!F.sights[i])return false;pushUndo();F.sights.splice(i,1);saveSoon();bimFldRender();return true;}
  /* the position as a point of the model, named with its spread */
  function bimFldMark(){
    var W=bimFldWhere(),o;
    if(!W){a3dToast('Two bearings that meet are needed first');return null;}
    pushUndo();
    o=bimAddPoint(W.p[0],W.p[1]);
    o.name='Field position ('+W.spread.toFixed(2)+' m spread)';
    refreshTree();paint();saveSoon();
    a3dToast('Marked: a field aid, not a survey');
    return o.id;
  }
  function bimFldAddStep(text,after){
    var F=bimFldData(),id;
    text=String(text||'').trim().slice(0,200);
    if(!text){a3dToast('Type what the step is');return null;}
    id='s'+Date.now().toString(36)+(A3D.seq++);
    pushUndo();F.steps.push({id:id,text:text,after:(after||[]).filter(function(a){return F.steps.some(function(s){return s.id===a;});}),done:false,photo:null,when:null});
    saveSoon();bimFldRender();
    return id;
  }
  /* a step done only when the steps it waits on are; undone, the steps that wait on it stay as they are */
  function bimFldDone(id,on){
    var F=bimFldData(),s=null,i,j,has={};
    for(i=0;i<F.steps.length;i++){if(F.steps[i].id===id)s=F.steps[i];if(F.steps[i].done)has['#'+F.steps[i].id]=true;}
    if(!s)return false;
    if(on)for(j=0;j<s.after.length;j++)if(!has['#'+s.after[j]]){a3dToast('Not yet: it waits on another step');bimFldRender();return false;}
    pushUndo();s.done=!!on;s.when=on?new Date().toISOString().replace(/\.\d+Z$/,'Z'):null;saveSoon();bimFldRender();
    return true;
  }
  function bimFldDelStep(id){
    var F=bimFldData(),i=-1,k;
    for(k=0;k<F.steps.length;k++)if(F.steps[k].id===id){i=k;break;}
    if(i<0)return false;
    pushUndo();F.steps.splice(i,1);F.steps.forEach(function(s){s.after=s.after.filter(function(a){return a!==id;});});saveSoon();bimFldRender();
    return true;
  }
  /* a photo for a step, made small (640 px at most, JPEG) so the project stays light */
  function bimFldPhoto(id,file){
    var F=bimFldData(),s=F.steps.filter(function(x){return x.id===id;})[0],url;
    if(!s||!file)return Promise.resolve(false);
    url=URL.createObjectURL(file);
    return new Promise(function(res){
      var im=new Image();
      im.onload=function(){
        var k=Math.min(1,640/Math.max(im.width,im.height)),c=document.createElement('canvas'),d;
        c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));
        c.getContext('2d').drawImage(im,0,0,c.width,c.height);
        URL.revokeObjectURL(url);
        d=c.toDataURL('image/jpeg',0.7);
        pushUndo();s.photo=d;saveSoon();bimFldRender();res(true);
      };
      im.onerror=function(){URL.revokeObjectURL(url);a3dToast('That file is not a picture this browser can read');res(false);};
      im.src=url;
    });
  }

  /* ---- the panel ---- */
  function bimFldRender(){
    var d=document.getElementById('a3d-fld'),F,K,W,N,h,i,s,done=[],ready;
    if(!A3D_FLD.open){if(d)d.parentNode.removeChild(d);return;}
    F=bimFldData();K=bimFldKnown();W=bimFldWhere();
    F.steps.forEach(function(x){if(x.done)done.push(x.id);});
    N=bimFeNext(F.steps,done);
    if(!d){d=document.createElement('div');d.id='a3d-fld';d.className='a3d-fop a3d-fld';d.setAttribute('role','dialog');d.setAttribute('aria-label','Field');document.body.appendChild(d);}
    h='<div class="a3d-fop-h"><b>Field</b><span>a field aid, not a survey; nothing leaves this device</span><button type="button" data-fldact="close">Close</button></div>'+
      '<div class="a3d-pfm-sec">Where you stand</div>'+
      '<div class="a3d-fop-bar"><select data-fld="pt" aria-label="Point you sight"><option value="">Point you sight</option>'+
      K.map(function(p){return '<option value="'+bimEsc(p.id)+'">'+bimEsc(p.name)+'</option>';}).join('')+'</select>'+
      '<input data-fld="az" inputmode="decimal" placeholder="Bearing" aria-label="Bearing in degrees" style="width:70px">'+
      '<button type="button" data-fldact="compass">Compass</button><span data-fldhead>'+(A3D_FLD.heading===null?'':A3D_FLD.heading.toFixed(0)+'° magnetic')+'</span>'+
      '<button type="button" class="pri" data-fldact="sight">Add bearing</button></div>'+
      (K.length?'':'<div class="a3d-fop-note">The model has no points to sight: place points on what you can see (Point), then sight them.</div>')+
      '<div class="a3d-fop-bar">Declination <input data-fld="decl" value="'+F.decl+'" inputmode="decimal" aria-label="Declination in degrees, east positive"> degrees east</div>'+
      '<ol class="a3d-fop-list" data-fldsights>';
    for(i=0;i<F.sights.length;i++)h+='<li>'+bimEsc(F.sights[i].name)+' at '+F.sights[i].az.toFixed(1)+'°<button type="button" data-fldunsight="'+i+'">Remove</button></li>';
    h+='</ol><div class="a3d-fop-bar" data-fldwhere>'+(W?'You are at x '+W.p[0].toFixed(2)+', z '+W.p[1].toFixed(2)+' m, within '+W.spread.toFixed(2)+' m ('+W.pairs+' pair'+(W.pairs===1?'':'s')+' of bearings) <button type="button" data-fldact="mark">Mark on the plan</button>':
      (F.sights.length<2?'Two bearings or more place you; three show the spread.':'These bearings do not meet: take one to another point.'))+'</div>'+
      '<div class="a3d-pfm-sec">Steps</div><div class="a3d-fop-bar"><input data-fld="text" placeholder="What to do" aria-label="Step" style="width:220px">'+
      '<select data-fld="after" multiple aria-label="Waits on" size="'+Math.min(4,Math.max(1,F.steps.length))+'">'+
      F.steps.map(function(x){return '<option value="'+bimEsc(x.id)+'">'+bimEsc(x.text.slice(0,40))+'</option>';}).join('')+'</select>'+
      '<button type="button" data-fldact="step">Add step</button></div>'+
      '<div class="a3d-fop-note" data-fldnext>'+(N.next?'Next: '+bimEsc(F.steps.filter(function(x){return x.id===N.next;})[0].text):F.steps.length&&done.length===F.steps.length?'Every step is done.':F.steps.length?'No step can start: each waits on one not done.':'No steps yet.')+'</div><ol class="a3d-fop-list" data-fldsteps>';
    for(i=0;i<F.steps.length;i++){
      s=F.steps[i];
      ready=s.after.every(function(a){return done.indexOf(a)>=0;});
      h+='<li data-fldstep="'+bimEsc(s.id)+'"><label><input type="checkbox" data-flddone="'+bimEsc(s.id)+'"'+(s.done?' checked':'')+(s.done||ready?'':' disabled')+'> '+bimEsc(s.text)+'</label>'+
        (s.after.length?' <span class="a3d-fld-wait">after '+s.after.map(function(a){var t=F.steps.filter(function(x){return x.id===a;})[0];return bimEsc(t?t.text.slice(0,24):a);}).join(', ')+'</span>':'')+
        (s.when?' <span class="a3d-fld-wait">'+bimEsc(s.when)+'</span>':'')+
        '<label class="a3d-fld-photo">Photo<input type="file" accept="image/*" capture="environment" data-fldphoto="'+bimEsc(s.id)+'"></label>'+
        '<button type="button" data-flddel="'+bimEsc(s.id)+'">Remove</button>'+
        (s.photo?'<br><img class="a3d-fld-img" alt="Photo of the step" src="'+s.photo+'">':'')+'</li>';
    }
    h+='</ol><div class="a3d-fop-note">The compass reads magnetic north: the declination turns it to true north. A bearing on the plan is true. Photos stay in this project, on this device.</div>';
    d.innerHTML=h;
  }
  function bimFldOpen(){A3D_FLD.open=true;bimFldWire();bimFldRender();return true;}
  function bimFldClose(){A3D_FLD.open=false;bimFldCompassOff();bimFldRender();}
  function bimFldCommand(){if(A3D_FLD.open)bimFldClose();else bimFldOpen();}
  function bimFldWire(){
    if(A3D_FLD.wired)return;
    A3D_FLD.wired=true;
    document.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('#a3d-fld [data-fldact],#a3d-fld [data-fldunsight],#a3d-fld [data-flddel]'):null,a,d,sel;
      if(!b)return;
      d=document.getElementById('a3d-fld');
      if(b.hasAttribute('data-fldunsight')){bimFldUnsight(+b.getAttribute('data-fldunsight'));return;}
      if(b.hasAttribute('data-flddel')){bimFldDelStep(b.getAttribute('data-flddel'));return;}
      a=b.getAttribute('data-fldact');
      if(a==='close')bimFldClose();
      else if(a==='compass'){if(A3D_FLD.heading!==null){d.querySelector('[data-fld="az"]').value=((A3D_FLD.heading+360)%360).toFixed(1);}else bimFldCompass();}
      else if(a==='sight')bimFldSight(d.querySelector('[data-fld="pt"]').value,d.querySelector('[data-fld="az"]').value);
      else if(a==='mark')bimFldMark();
      else if(a==='step'){sel=d.querySelector('[data-fld="after"]');bimFldAddStep(d.querySelector('[data-fld="text"]').value,[].slice.call(sel.selectedOptions||[]).map(function(o){return o.value;}));}
    });
    document.addEventListener('change',function(ev){
      var t=ev.target;
      if(!t||!t.closest||!t.closest('#a3d-fld'))return;
      if(t.hasAttribute('data-flddone'))bimFldDone(t.getAttribute('data-flddone'),t.checked);
      else if(t.hasAttribute('data-fldphoto')){if(t.files&&t.files[0])bimFldPhoto(t.getAttribute('data-fldphoto'),t.files[0]);}
      else if(t.getAttribute('data-fld')==='decl'){if(!bimFldSet('decl',t.value)){a3dToast('Declination is -90 to 90 degrees');bimFldRender();}}
    });
  }
  /* the model changed (undo, a point moved): the open panel shows it, never while a field is being typed in */
  function bimFldTick(){
    if(!A3D_FLD.open)return;
    var key=A3D_REV+'|'+JSON.stringify(A3D.field||null),a=document.activeElement;
    if(key===A3D_FLD.key)return;
    if(a&&a.closest&&a.closest('#a3d-fld')&&a.tagName!=='BUTTON')return;
    A3D_FLD.key=key;
    bimFldRender();
  }
export {
  A3D_FLD, bimFldAddStep, bimFldClean, bimFldClose, bimFldCommand, bimFldData, bimFldDone, bimFldHeading,
  bimFldKnown, bimFldMark, bimFldOpen, bimFldPhoto, bimFldSet, bimFldSight, bimFldTick, bimFldToEN,
  bimFldWhere
};
