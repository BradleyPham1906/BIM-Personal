import { A3D, el } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimSunNow } from '../site/sun-position.js';
import {
  bimWxArchiveSample, bimWxArchiveUrl, bimWxBlend, bimWxBlendState, bimWxDue, bimWxSample, bimWxSource,
  bimWxState, bimWxUrl
} from '../weather/weather-state.js';
import { bimAskYes } from '../ui/ask.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimPropRow } from '../properties/palette.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { bimSceneFrameDone } from './gpu-batches.js';
import {
  BIM_RV_QUALITY, BIM_RV_QUALITY_NAMES, BIM_RV_SKIES, bimRvCore, bimRvSkyFor
} from './rendered-core.js';
import { bimRvBuild, bimRvCamera, bimRvPlan, bimRvReach, bimRvSun } from './rendered-scene.js';
import { bimHsFrame, bimHsOn, bimHsPropsHtml, bimHsSetting, bimHsStop } from './headset-view.js';
import { A3D_BENCH } from './webgpu.js';
import { paint } from '../map/terrain-3d.js';
import { A3D_WALK } from '../walk/walk-mode.js';
import { saveSoon } from '../core/objects-save.js';
import { bimShadowGround } from '../site/shadows.js';
import { cvScale } from '../ui/canvas-size.js';

  /* ================= __acad3dV194: the rendered view =================
     docs/research/research-rendered-view.md. A third way the 3D view is drawn, beside WebGPU and WebGL: the model in
     daylight, by three.js (render/rendered-core.js draws it, render/rendered-scene.js says what). Off until asked for
     (RENDER, or Properties > View > Display), and never kept on between sessions: the app opens as it always has.

     three.js is not part of the build. It is one file, runtime/three/<version>/bim-three.min.js (MIT, pinned in
     runtime/MANIFEST.json by its SHA-256, built by tools/three), fetched when the view is first asked for: from the
     page's own folder over http(s), and from a copy opened from a disk first from a runtime folder beside it, then
     from the Pages address. Where the browser can check it against its hash, it does (subresource integrity).

     The picture is drawn on a canvas of its own under the overlay, where the other two engines' canvases are, with
     the view's own camera, so the grips, dimensions and text drawn over it, picking and Save image work as before.
     Each paint that changes what is seen (the model, the camera, the sun, a setting) starts the picture again with one
     pass; while nothing changes, passes are added a few a frame until the quality's number is reached. Anything that
     fails (no three.js, no WebGL 2, a lost context, a frame that throws) is said once and the shaded view is back in
     the same frame: never a broken view. */
  var BIM_RV_VER='0.187.0',BIM_RV_FILE='three/'+BIM_RV_VER+'/bim-three.min.js';
  var BIM_RV_SRI='sha256-tGf2fq42lbOoqlerDj8CkX3iCZoF+1LyPA42++YW1pw=';   /* __acad3dV195: with the glTF addons; __acad3dV276: and XRHandMeshModel */   /* the file's SHA-256, as runtime/MANIFEST.json pins it */
  var BIM_RV_KEY='acad3dRenderedV1';
  var BIM_RV_STILL_MS=140;   /* passes are added once the view has been still this long */
  /* __acad3dV203 C-07, the moving mode: while walking each frame is one pass with filtered (PCF) shadows framed 25 m
     around the walker (the shadow camera follows the focus, the walker's eyes); still for 300 ms, the passes are added */
  var BIM_RV_WALK_REACH=25,BIM_RV_WALK_STILL_MS=300;
  var A3D_RV={on:false,st:'idle',err:'',T:null,core:null,cv:null,sig:'',done:0,want:64,raf:0,per:1,last:0,stillAt:0,
    load:null,hold:false,drew:false,set:null,sun:null,sky:null,info:null,weather:null,weatherRaf:0,weatherLast:0,
    weatherFetch:false,weatherSource:'',weatherError:''};
  /* the view's settings, this browser's: the sky, the ground, the edges, the quality */
  function bimRvSettings(){
    if(A3D_RV.set)return A3D_RV.set;
    var s={sky:'clear',ground:true,edges:false,quality:'good'},r=null;
    try{r=JSON.parse(localStorage.getItem(BIM_RV_KEY)||'null');}catch(eS){r=null;}
    if(r&&typeof r==='object'){
      if(BIM_RV_SKIES.hasOwnProperty(r.sky))s.sky=r.sky;
      if(BIM_RV_QUALITY.hasOwnProperty(r.quality))s.quality=r.quality;
      if(typeof r.ground==='boolean')s.ground=r.ground;
      if(typeof r.edges==='boolean')s.edges=r.edges;
    }
    A3D_RV.set=s;
    return s;
  }
  function bimRvSetting(k,v){
    var s=bimRvSettings();
    if(k==='sky'&&BIM_RV_SKIES.hasOwnProperty(v))s.sky=v;
    else if(k==='quality'&&BIM_RV_QUALITY.hasOwnProperty(v))s.quality=v;
    else if(k==='ground'||k==='edges')s[k]=(v===true||v==='1');
    else return false;
    try{localStorage.setItem(BIM_RV_KEY,JSON.stringify(s));}
    catch(eS){console.warn('[BIM] The rendered view\'s settings could not be kept in this browser',eS);}
    A3D_RV.sig='';
    if(A3D.on)paint();
    refreshProps();
    return true;
  }
  /* where three.js is asked for, in order, [{u, sri}]: from the runtime's address (base: the page's own folder over
     http(s), the Pages address for a copy on a disk), and for a copy on a disk first from a runtime folder beside it */
  function bimRvSources(protocol,base){
    var p=String(protocol||''),out=[];
    if(p!=='http:'&&p!=='https:')out.push({u:'runtime/'+BIM_RV_FILE,sri:false});
    out.push({u:String(base)+BIM_RV_FILE,sri:true});
    return out;
  }
  /* three.js, asked for once; a promise of it */
  function bimRvLoad(){
    var R=A3D_RV;
    if(R.load)return R.load;
    if(window.BIMTHREE&&window.BIMTHREE.WebGLRenderer){R.T=window.BIMTHREE;R.st='ready';R.load=Promise.resolve(R.T);return R.load;}
    var src=bimRvSources(window.location&&window.location.protocol,bimLbBase()),i=0;
    R.st='loading';R.err='';
    R.load=new Promise(function(res,rej){
      function next(){
        if(i>=src.length){rej(new Error('three.js could not be loaded from '+src.map(function(s){return s.u;}).join(' or ')));return;}
        var s=src[i++],tag=document.createElement('script');
        tag.src=s.u;
        if(s.sri){tag.integrity=BIM_RV_SRI;tag.crossOrigin='anonymous';}
        tag.onload=function(){if(window.BIMTHREE&&window.BIMTHREE.WebGLRenderer)res(window.BIMTHREE);else next();};
        tag.onerror=function(){if(tag.parentNode)tag.parentNode.removeChild(tag);next();};
        document.head.appendChild(tag);
      }
      next();
    }).then(function(T){R.T=T;R.st='ready';return T;},function(e){R.st='failed';R.err=String(e&&e.message||e);R.load=null;throw e;});
    return R.load;
  }
  /* a phone or a small tablet: smaller shadow maps and no multisampling */
  function bimRvLightDevice(){
    var m=navigator.deviceMemory,t=navigator.maxTouchPoints||0,s=window.screen?Math.min(window.screen.width||0,window.screen.height||0):0;
    return (typeof m==='number'&&m<=4)||(t>0&&s>0&&s<=900);
  }
  /* the picture's canvas, under the overlay beside the other engines' */
  function bimRvCanvas(){
    var R=A3D_RV,over=el.cv,cv;
    if(R.cv)return R.cv;
    if(!over||!over.parentNode)return null;
    cv=document.createElement('canvas');
    cv.id='a3d-rvcanvas';
    over.parentNode.insertBefore(cv,over);
    cv.addEventListener('webglcontextlost',function(ev){ev.preventDefault();bimRvLost();},false);
    R.cv=cv;
    return cv;
  }
  /* the picture given back: its canvas and everything three.js holds */
  function bimRvDrop(){
    var R=A3D_RV;
    if(R.raf){cancelAnimationFrame(R.raf);R.raf=0;}
    if(R.core){try{R.core.dispose();}catch(eD){console.warn('[BIM] Rendered view: its picture could not be given back',eD);}}
    if(R.cv&&R.cv.parentNode)R.cv.parentNode.removeChild(R.cv);
    R.core=null;R.cv=null;R.sig='';R.done=0;R.drew=false;
  }
  function bimRvLost(){
    var R=A3D_RV;
    if(!R.core)return;
    R.core=null;   /* its context is gone: nothing to give back */
    bimRvDrop();
    R.on=false;R.err='the graphics context was lost';bimRvWeatherStop();
    console.warn('[BIM] Rendered view: the graphics context was lost; the shaded view is back.');
    a3dToast('The rendered view lost its graphics context. The shaded view is back.');
    setTimeout(function(){if(A3D.on)paint();refreshProps();},0);
  }
  function bimRvFail(e){
    var R=A3D_RV,s=String(e&&e.message||e);
    R.on=false;R.err=s;bimRvWeatherStop();
    console.warn('[BIM] Rendered view stopped: '+s,e);
    a3dToast('The rendered view stopped: '+s+'. The shaded view is back.');
    bimRvDrop();
    setTimeout(function(){if(A3D.on)paint();refreshProps();},0);
  }
  function bimRvEnsure(){
    var R=A3D_RV,cv;
    if(R.cv&&!R.cv.parentNode)bimRvDrop();   /* the view was rebuilt under it */
    if(R.core)return R.core;
    cv=bimRvCanvas();
    if(!cv)return null;
    R.core=bimRvCore(R.T,cv,{light:bimRvLightDevice(),onSort:function(){A3D_RV.sig='';if(A3D.on)paint();}});   /* __acad3dV205 */
    R.info=R.core.stats();
    return R.core;
  }
  /* everything the picture depends on, in one string: a paint that changes none of it adds no work */
  function bimRvSig(cam,sun,sky,st,plan,wD,hD,reach,groundAt,ground){
    var s=[wD,hD,ground?1:0,st.edges?1:0,sky.n,sun.up?1:0,Math.round(reach*100),Math.round(groundAt*1000)],i;
    for(i=0;i<16;i++)s.push(Math.round(cam.world[i]*1e4));
    for(i=0;i<16;i++)s.push(Math.round(cam.proj[i]*1e5));
    for(i=0;i<3;i++)s.push(Math.round(sun.dir[i]*1e4));
    for(i=0;i<plan.items.length;i++)s.push(plan.items[i].key+'='+plan.items[i].sig);
    return s.join(',');
  }
  /* the frame, when the view is on and ready: true when the picture is what is seen */
  function bimRvRender(V,W,H){
    var R=A3D_RV;
    R.drew=false;
    if(!R.on||R.st!=='ready'||R.hold||(A3D_BENCH&&A3D_BENCH.running))return false;
    try{
      var core=bimRvEnsure();
      if(!core)return false;
      var st=bimRvSettings(),gs=cvScale(el.cv),wD=Math.max(1,Math.round(W*gs)),hD=Math.max(1,Math.round(H*gs)),
        sun=bimRvSun(),sky=bimRvSkyFor(st.sky,sun.up,sun.elev),
        plan=bimRvPlan(st.edges,{V:V,W:W,H:H,bg:sky.plain?'#f4f4f2':'#cbc6bb'}),cam=bimRvCamera(V,W,H,A3D.flat,A3D.cam.dist),   /* __acad3dV198: the map's ground colour */reach=A3D_WALK.on?BIM_RV_WALK_REACH:bimRvReach(A3D.cam.dist,plan.box),groundAt=bimShadowGround(),   /* __acad3dV203: while walking, the shadows sharp around the walker */
        ground=st.ground&&!plan.terrains,   /* a terrain is the ground */
        sig=bimRvSig(cam,sun,sky,st,plan,wD,hD,reach,groundAt,ground);
      R.sun=sun;R.sky=sky;
      if(bimHsOn()){   /* __acad3dV274: the headset view, drawn whole every frame */
        core.size(wD,hD);
        core.scene(plan.items,function(it){return bimRvBuild(plan,it);});
        core.begin({world:cam.world,proj:cam.proj,focus:[V.eye[0],V.eye[1],V.eye[2]],reach:BIM_RV_WALK_REACH,
          sun:sun.up?sun.dir:null,sky:sky,ground:ground,groundAt:groundAt,edges:st.edges});
        core.stereo(bimHsFrame(V,wD,hD));
        R.sig='';R.done=0;R.drew=true;
        bimSceneFrameDone(plan.S,'rendered');
        A3D.glFaces=plan.totalFaces;
        return true;
      }
      if(sig!==R.sig){
        core.size(wD,hD);
        core.scene(plan.items,function(it){return bimRvBuild(plan,it);});
        core.begin({world:cam.world,proj:cam.proj,focus:[A3D.cam.tx||0,A3D.cam.ty||0,A3D.cam.tz||0],reach:reach,
          sun:sun.up?sun.dir:null,sky:sky,ground:ground,groundAt:groundAt,edges:st.edges});
        R.done=core.pass();
        core.show();
        R.sig=sig;R.want=BIM_RV_QUALITY[st.quality]||BIM_RV_QUALITY.good;
        R.stillAt=performance.now()+(A3D_WALK.on?BIM_RV_WALK_STILL_MS:BIM_RV_STILL_MS);R.last=0;   /* __acad3dV203 */
      }
      R.drew=true;
      if(R.done<R.want&&!R.raf)R.raf=requestAnimationFrame(bimRvRefine);
      bimSceneFrameDone(plan.S,'rendered');
      A3D.glFaces=plan.totalFaces;
      return true;
    }catch(eR){bimRvFail(eR);return false;}
  }
  /* passes added while the view is still: more a frame while the frames come on time, fewer when they come late */
  function bimRvRefine(t){
    var R=A3D_RV,n,i;
    R.raf=0;
    if(!R.on||!R.core||!R.drew||R.done>=R.want)return;
    if(performance.now()<R.stillAt){R.raf=requestAnimationFrame(bimRvRefine);return;}
    if(R.last){if(t-R.last<22)R.per=Math.min(8,R.per+1);else if(t-R.last>40)R.per=Math.max(1,R.per>>1);}
    R.last=t;
    try{
      n=Math.min(R.per,R.want-R.done);
      for(i=0;i<n;i++)R.done=R.core.pass();
      R.core.show();
    }catch(eP){bimRvFail(eP);return;}
    if(R.done<R.want)R.raf=requestAnimationFrame(bimRvRefine);
    else{R.last=0;bimRvTell();}
  }
  /* the view's state in words, for Properties */
  function bimRvStateText(){
    var R=A3D_RV;
    if(R.st==='loading')return 'Loading three.js (about 750 KB, once)';
    if(R.st==='failed')return 'Could not start: '+R.err;
    if(!R.on)return 'Off';
    if(!R.drew)return 'Not drawn here: Presentation and sheets are drawn in 2D';
    return (R.done<R.want?R.done+' of '+R.want+' passes':R.want+' passes')+'; lit by '+(R.sun?R.sun.text:'the sun');
  }
  /* Properties' line brought up to date without redrawing the panel */
  function bimRvTell(){
    var e=document.querySelector('[data-rvstate]');
    if(e)e.textContent=bimRvStateText();
  }
  /* __acad3dV304: consented live weather feeds the WeatherState; V305 draws it */
  function bimRvWeatherSummary(){
    var site=A3D.site||{},cache=site.weather||{};
    if(!site.liveWeather)return 'Off';
    if(!site.sun||typeof site.sun.lat!=='number'||!isFinite(site.sun.lat)||site.sun.lat < -90||site.sun.lat > 90||
        typeof site.sun.lon!=='number'||!isFinite(site.sun.lon)||site.sun.lon < -180||site.sun.lon > 180)
      return 'Set valid site latitude and longitude first';
    if(A3D_RV.weatherError)return A3D_RV.weatherError+'; using '+(A3D_RV.weatherSource||'the sky preset');
    return A3D_RV.weatherSource||(cache.answer?'Using saved weather':'Waiting for Open-Meteo');
  }
  function bimRvWeatherTell(){
    var e=document.querySelector('[data-rvweather]');
    if(e)e.textContent=bimRvWeatherSummary();
  }
  function bimRvWeatherStop(){
    var R=A3D_RV;
    if(R.weatherRaf){cancelAnimationFrame(R.weatherRaf);R.weatherRaf=0;}
    R.weatherLast=0;
  }
  function bimRvWeatherFail(cache,error){
    var R=A3D_RV,now=Date.now(),message=String(error&&error.message||error);
    if(typeof cache.retryAt!=='number'||cache.retryAt<=now)cache.retryAt=now+3600000;
    cache.error=message;cache.source=cache.answer?'open-meteo':'preset';
    R.weatherError=message;
    console.warn('[BIM] Live weather is unavailable: '+message,error);
    a3dToast('Live weather: '+message+'; using '+cache.source);
    saveSoon();bimRvWeatherTell();
  }
  function bimRvWeatherFetchRecord(cache,url,archive){
    var R=A3D_RV,request;
    if(!url||R.weatherFetch)return false;
    R.weatherFetch=true;
    if(cache.answer)cache.source='open-meteo';
    try{request=fetch(url);}catch(eF){R.weatherFetch=false;bimRvWeatherFail(cache,eF);return false;}
    request.then(function(response){
      if(response.status===429){
        var retry=response.headers&&response.headers.get('Retry-After'),seconds=Number(retry),date,now=Date.now();
        if(retry!==null&&retry!==''&&isFinite(seconds))cache.retryAt=now+Math.max(0,seconds)*1000;
        else{date=retry?Date.parse(retry):NaN;cache.retryAt=isFinite(date)&&date>now?date:now+3600000;}
        throw new Error('Open-Meteo rate limited this request');
      }
      if(!response.ok)throw new Error('Open-Meteo returned HTTP '+response.status);
      return response.json();
    }).then(function(data){
      var time=data&&(archive?data.hourly&&data.hourly.time:data.minutely_15&&data.minutely_15.time);
      if(!Array.isArray(time)||!time.length)
        throw new Error(archive?'Open-Meteo returned no hourly archive':'Open-Meteo returned no 15-minute forecast');
      cache.answer=data;cache.fetchedAt=Date.now();cache.source='open-meteo';cache.error='';
      delete cache.retryAt;
      R.weatherError='';R.weatherSource='open-meteo';
      saveSoon();bimRvWeatherTell();
    }).catch(function(eW){try{bimRvWeatherFail(cache,eW);}finally{R.weatherFetch=false;}}).then(function(){R.weatherFetch=false;});
    return true;
  }
  function bimRvWeatherFetch(cache,lat,lon){
    if(cache.answer)cache.source='open-meteo';
    return bimRvWeatherFetchRecord(cache,bimWxUrl(lat,lon),false);
  }
  function bimRvWeatherArchiveFetch(cache,lat,lon,date){
    return bimRvWeatherFetchRecord(cache,bimWxArchiveUrl(lat,lon,date),true);
  }
  function bimRvWeatherMoment(){
    var sun=bimSunNow(),st=sun&&sun.settings,dm,tm,ms,tz;
    if(!sun||sun.missing||!st||st.trial||typeof sun.tzUsed!=='number'||!isFinite(sun.tzUsed))return null;
    dm=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(st.date||''));
    tm=/^(\d{1,2}):(\d{2})/.exec(String(st.time||''));
    if(!dm||!tm)return null;
    tz=sun.tzUsed;
    ms=Date.UTC(+dm[1],+dm[2]-1,+dm[3],+tm[1],+tm[2])-tz*3600000;
    if(!isFinite(ms))return null;
    return {ms:ms,date:new Date(ms).toISOString().slice(0,10)};
  }
  function bimRvWeatherFrame(frameMs){
    var R=A3D_RV,site=A3D.site,cache,lat,lon,nowMs=Date.now(),moment,record,sample,target,dt,previous,source,oldSource,oldError;
    R.weatherRaf=0;
    if(!R.on||!site||!site.liveWeather)return;
    oldSource=R.weatherSource;oldError=R.weatherError;
    if(document.visibilityState==='visible'){
      cache=site.weather||(site.weather={});
      lat=site.sun&&site.sun.lat;lon=site.sun&&site.sun.lon;
      if(typeof lat==='number'&&isFinite(lat)&&lat>=-90&&lat<=90&&typeof lon==='number'&&isFinite(lon)&&lon>=-180&&lon<=180){
        moment=bimRvWeatherMoment();
        record=null;sample=null;
        if(!moment){R.weather=null;R.weatherSource='preset';R.weatherError='Set a valid site date, time and UTC offset';}
        else if(moment.ms<=nowMs+86400000){
          if(moment.ms>=nowMs-7200000){
            record=cache;
            if(bimWxDue(cache,nowMs)&&!R.weatherFetch)bimRvWeatherFetch(cache,lat,lon);
            sample=cache.answer&&bimWxSample(cache.answer,moment.ms/1000);
          }else{
            cache.archive=cache.archive||{};
            record=cache.archive[moment.date]||(cache.archive[moment.date]={});
            if(!record.answer&&bimWxDue(record,nowMs)&&!R.weatherFetch)
              bimRvWeatherArchiveFetch(record,lat,lon,moment.date);
            sample=record.answer&&bimWxArchiveSample(record.answer,moment.ms/1000);
          }
        }else{R.weather=null;R.weatherSource='preset';R.weatherError='Selected time is outside the forecast window';}
        if(sample){
          target=bimWxState(sample,sample.stepHours);
          dt=R.weatherLast?Math.max(0,(frameMs-R.weatherLast)/1000):0;
          previous=R.weather;R.weather=bimWxBlendState(previous,target,dt,20);
          if(previous)R.weather.precipIntensity=bimWxBlend(previous.precipIntensity,target.precipIntensity,dt,5);
          source=bimWxSource({omOk:record.source==='open-meteo'&&(!record.retryAt||record.retryAt<=nowMs),cacheCovers:true});
          R.weatherSource=source;R.weatherError=record.error||'';
        }else if(record){R.weather=null;R.weatherSource=bimWxSource({hasNormals:false});R.weatherError=record.error||'';}
      }else{R.weather=null;R.weatherSource='preset';R.weatherError='Set valid site latitude and longitude first';}
      R.weatherLast=frameMs;
    }
    if(oldSource!==R.weatherSource||oldError!==R.weatherError)bimRvWeatherTell();
    if(R.on&&site.liveWeather)R.weatherRaf=requestAnimationFrame(bimRvWeatherFrame);
  }
  function bimRvWeatherSet(on){
    var site=A3D.site||(A3D.site={});
    if(on&&!site.weatherConsent){
      bimAskYes('Turn on live weather?','Live weather sends this project site\'s latitude and longitude to Open-Meteo and stores its response with this project. The free API is for non-commercial use. See https://open-meteo.com/en/terms.','Turn on',
        function(){site.weatherConsent=true;bimRvWeatherSet(true);},refreshProps);   /* __acad3dV417: nothing is sent before the answer */
      return false;
    }
    site.liveWeather=!!on;
    if(on)bimRvWeatherStart();else bimRvWeatherStop();
    saveSoon();refreshProps();
    return true;
  }
  function bimRvWeatherStart(){
    var R=A3D_RV;
    if(!R.on||!A3D.site||!A3D.site.liveWeather||!A3D.site.weatherConsent||R.weatherRaf)return;
    R.weatherLast=0;
    R.weatherRaf=requestAnimationFrame(bimRvWeatherFrame);
  }
  /* the view turned on or off; a promise of whether it is on */
  function bimRvSetOn(on){
    var R=A3D_RV;
    if(!on){
      if(bimHsOn())bimHsStop();   /* __acad3dV274 */
      R.on=false;R.drew=false;R.sig='';
      if(R.raf){cancelAnimationFrame(R.raf);R.raf=0;}
      bimRvWeatherStop();
      if(A3D.on)paint();
      refreshProps();
      return Promise.resolve(false);
    }
    if(!A3D.on){a3dToast('Open the model (3D) first');return Promise.resolve(false);}
    R.on=true;R.sig='';bimRvWeatherStart();
    if(R.st!=='ready')a3dToast('Rendered view: loading three.js (about 750 KB, once)');
    refreshProps();
    return bimRvLoad().then(function(){
      if(!R.on)return false;
      paint();
      refreshProps();
      if(R.on&&R.drew)a3dToast('Rendered view: lit by '+R.sun.text+'. RENDER again for the shaded view.');
      else if(R.on)a3dToast('Rendered view on: Presentation and sheets are still drawn in 2D');
      return R.on;
    },function(e){
      R.on=false;
      console.warn('[BIM] Rendered view: '+String(e&&e.message||e));
      a3dToast('The rendered view could not start: '+String(e&&e.message||e));
      if(A3D.on)paint();
      refreshProps();
      return false;
    });
  }
  function bimRvCommand(){
    if(A3D_RV.on){bimRvSetOn(false);a3dToast('Shaded view');return;}
    bimRvSetOn(true);
  }
  /* Properties > View: the display, and the rendered view's settings while it is on */
  function bimRvProp(mk,mv){
    if(mk==='rendered'){bimRvSetOn(mv==='1');return true;}
    if(mk==='rvweather')return bimRvWeatherSet(mv==='1');
    if(mk==='rvsky')return bimRvSetting('sky',mv);
    if(mk==='rvquality')return bimRvSetting('quality',mv);
    if(mk==='rvground')return bimRvSetting('ground',mv);
    if(mk==='rvedges')return bimRvSetting('edges',mv);
    if(mk==='rvhsurl')return bimHsSetting('url',mv);   /* __acad3dV274 */
    if(mk==='rvhsppi')return bimHsSetting('ppi',mv);
    if(mk==='rvhscam')return bimHsSetting('cam',mv);
    return false;
  }
  function bimRvPropsHtml(){
    var R=A3D_RV,s=bimRvSettings(),site=A3D.site||{},h,k,o='';
    function two(key,on,a,b){
      return '<select data-propmodel="'+key+'"><option value="1"'+(on?' selected':'')+'>'+a+'</option><option value="0"'+(on?'':' selected')+'>'+b+'</option></select>';
    }
    h=bimPropRow('Display','<select data-propmodel="rendered"><option value="0"'+(R.on?'':' selected')+'>Shaded</option>'+
      '<option value="1"'+(R.on?' selected':'')+'>Rendered</option></select>');
    if(!R.on)return h;
    for(k in BIM_RV_SKIES)if(BIM_RV_SKIES.hasOwnProperty(k))o+='<option value="'+k+'"'+(s.sky===k?' selected':'')+'>'+bimEsc(BIM_RV_SKIES[k].n)+'</option>';
    h+=bimPropRow('Sky','<select data-propmodel="rvsky">'+o+'</select>');
    o='';
    for(k in BIM_RV_QUALITY_NAMES)if(BIM_RV_QUALITY_NAMES.hasOwnProperty(k))o+='<option value="'+k+'"'+(s.quality===k?' selected':'')+'>'+bimEsc(BIM_RV_QUALITY_NAMES[k])+'</option>';
    h+=bimPropRow('Quality','<select data-propmodel="rvquality">'+o+'</select>');
    h+=bimPropRow('Ground',two('rvground',s.ground,'Shown','Hidden'));
    h+=bimPropRow('Edges',two('rvedges',s.edges,'Shown','Hidden'));
    h+=bimPropRow('Live weather',two('rvweather',!!site.liveWeather,'On','Off'));
    if(site.liveWeather){
      h+=bimPropRow('Weather','<span class="a3d-pstatic" data-rvweather="1">'+bimEsc(bimRvWeatherSummary())+'</span>');
      h+=bimPropRow('Credit','<a href="https://open-meteo.com/" target="_blank" rel="noopener">Weather data by Open-Meteo.com</a>');
    }
    h+=bimPropRow('Rendered','<span class="a3d-pstatic" data-rvstate="1">'+bimEsc(bimRvStateText())+'</span>');
    h+=bimHsPropsHtml();   /* __acad3dV274 */
    return h;
  }
  /* Statistics' Graphics line while the picture is what is seen */
  function bimRvLabel(){
    return 'Rendered (three.js r'+(A3D_RV.T?A3D_RV.T.REVISION:'')+')';
  }
export {
  A3D_RV, BIM_RV_FILE, BIM_RV_KEY, BIM_RV_SRI, BIM_RV_VER, bimRvCommand, bimRvDrop, bimRvLabel, bimRvLoad,
  bimRvProp, bimRvPropsHtml, bimRvRender, bimRvSetOn, bimRvSetting, bimRvSettings, bimRvSources,
  bimRvStateText
};
