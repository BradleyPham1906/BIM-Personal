import { A3D, A3D_DOCS } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimSzAsks, bimSzFirst, bimSzHome, bimSzKeep, bimSzRead, bimSzReadGov } from '../site/site-zone.js';
import { bimSunNow, bimSunNum, bimSunText, bimSunZoneStd } from '../site/sun-position.js';
import { bimTrueNorthDeg } from '../survey/survey-arithmetic.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimStdPlace } from '../standards/registry.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimMapOrigin } from './map-tiles.js';
import { A3D_CTX, bimCtxArea, bimCtxQuery, bimCtxSettings } from './site-context.js';
import { bimCityFetch, bimMcFetch, bimNbiFetch } from './measured-context.js';
import { bimCtxApply, bimCtxErr, bimCtxGround, bimCtxOverpass } from './surroundings-3d.js';
import { paint } from './terrain-3d.js';
import { saveSoon } from '../core/objects-save.js';
import { A3D_PA } from '../ui/path-bar.js';

/* site-setup.js -- V373 C-13 (docs/work-orders/v373/SPEC.md): the site, set up by itself once its lot is used. The time zone, then the
   ground, placed as soon as it comes, then the buildings, roads, rail and water around it: about 0.2 MB, free services and no key
   (the fine canopy surface, 5 MB, is left to Site Context). One line says what came, what is coming and what failed, in the lot's card and in
   the status bar, with Stop and Try again. Each part is one undo step. A part that comes after the site has moved or another project
   was opened is dropped. The zone is asked for on its own too: when an address is found, and by Analyze when the site has none. */
var A3D_STU={seq:0,key:'',run:false,P:{},got:null,stops:[],timer:0,html:{},zone:null,why:'',hide:0,on:false};
var BIM_STU_NEXT=2000;   /* ms a service may say nothing before the next is asked too (V395) */
var BIM_STU_PARTS=[['zone','time zone'],['ground','ground'],['around','buildings, roads, rail and water']];
/* the site a request is for: its place, its north and its project */
function bimStuKey(){var o=bimMapOrigin();return o?[A3D_DOCS.active,o.lat,o.lon,bimTrueNorthDeg()].join('|'):'';}
/* everything is known of the place but its hours from UTC */
function bimStuNoZone(){var m=bimSunNow(true).missing;return !!m&&m.length===1&&m[0]==='UTC offset';}
/* resolves once nothing is being drawn or dragged, so a part never lands under the pointer */
function bimStuIdle(){
  return new Promise(function(res){(function look(){if(A3D.sk||A3D_PA.down)setTimeout(look,200);else res();})();});
}
/* the country the site was found in, while the site is still there (0.02 degrees, 2 km at most); '' when it is not known (V395) */
function bimStuCountry(o){
  var p=bimStdPlace();
  return p&&p.src==='search'&&Math.abs(p.lat-o.lat)<=0.02&&Math.abs(p.lon-o.lon)<=0.02?p.cc:'';
}
/* ---- the zone: a promise of '', or why it did not come. V395: the country's own where it keeps one time all over, else the first
   service that answers ---- */
function bimStuZone(){
  var S=A3D_STU,key=bimStuKey(),sun=A3D.site&&A3D.site.sun||{},o=bimMapOrigin(),cc,home,L;
  if(!o)return Promise.resolve('the site has no location yet');
  if(bimSunNum(sun.tz)&&sun.zone)return Promise.resolve('');
  if(typeof fetch!=='function')return Promise.resolve('this browser cannot fetch it');
  if(S.zone&&S.zone.key===key)return S.zone.p;
  function std(z){return bimSunZoneStd(z,new Date().getFullYear());}
  cc=bimStuCountry(o);home=bimSzHome(cc,o.lon,std);L=bimSzAsks(o.lat,o.lon,cc);
  function ask(q,again){
    return bimMcFetch(q.url).then(function(r){return r.json().then(null,function(){throw {bad:true};});}).then(function(js){var g=q.gov?bimSzReadGov(js,std):bimSzRead(js);if(!g)throw {bad:true};return g;},
      function(e){if(again&&!(e&&(e.http||e.timeout||e.bad)))return ask(q,false);throw e;});   /* a dropped line is asked once more */
  }
  S.zone={key:key};
  S.zone.p=(home?Promise.resolve({tz:std(home),zone:home}):bimSzFirst(L,function(q){return ask(q,q===L[0]);},BIM_STU_NEXT)).then(function(g){
    return bimStuIdle().then(function(){
      var h;
      S.zone=null;
      if(bimStuKey()!==key)return 'the site has moved';
      h=g.zone?std(g.zone):null;
      S.have={key:key,g:g,h:h};   /* __acad3dV416: no undo step of its own: it belongs to the place just found; undoing something else puts it back (bimStuZoneBack) */
      A3D.site.sun=bimSzKeep(A3D.site.sun||{},g,h===null?undefined:h);
      S.why='';refreshProps();paint();saveSoon();
      return '';
    });
  }).then(null,function(E){
    S.zone=null;
    if(!Array.isArray(E)){console.warn('[BIM] The time zone',E);S.why='it could not be kept';}
    else S.why=bimStuList(E.map(function(e,i){return bimCtxErr(L[i].host,e);}));
    return S.why;
  });
  return S.zone.p;
}
/* __acad3dV417: a place typed in, or shadows asked for, where only the zone is missing: found by itself a moment later (the second of two
   numbers typed is waited for), and said. false: something else is missing, or it cannot be asked for here */
function bimStuZoneSoon(){
  var S=A3D_STU;
  if(!bimStuNoZone()||typeof fetch!=='function')return false;
  clearTimeout(S.soon);
  S.soon=setTimeout(function(){
    if(!bimStuNoZone())return;
    bimStuZone().then(function(why){
      if(why==='the site has moved')return;
      a3dToast(why?'The time zone did not come ('+why+'): set the UTC offset in Properties, with nothing selected':'Sun: '+bimSunText(bimSunNow(true)));
    });
  },1200);
  return true;
}
/* after an undo: the zone found for this very place, when the state gone back to was kept before it came */
function bimStuZoneBack(){
  var H=A3D_STU.have,sun=A3D.site&&A3D.site.sun||{};
  if(!H||bimSunNum(sun.tz)||H.key!==bimStuKey())return false;
  A3D.site.sun=bimSzKeep(sun,H.g,H.h===null?undefined:H.h);
  return true;
}
/* several servers, each asked, 'host words' each: those that failed alike are named together */
function bimStuList(M){
  var G=[];
  M.forEach(function(m){
    var at=m.indexOf(' '),g=G.filter(function(x){return x.w===m.slice(at+1);})[0];
    if(g)g.h.push(m.slice(0,at));else G.push({w:m.slice(at+1),h:[m.slice(0,at)]});
  });
  return G.map(function(g){return (g.h.length>1?g.h.slice(0,-1).join(', ')+' and ':'')+g.h[g.h.length-1]+' '+g.w;}).join('; ');
}
function bimStuSay(M){return 'OpenStreetMap: '+(bimStuList(M)||'no answer');}
/* ---- the set-up ---- */
function bimStuPut(k,st,say){A3D_STU.P[k]={st:st,say:say||''};bimStuDraw();}
function bimStuBusy(){return BIM_STU_PARTS.some(function(p){var q=A3D_STU.P[p[0]];return !!q&&q.st==='busy';});}
function bimStuEnd(n){
  var S=A3D_STU;
  if(n!==S.seq||bimStuBusy())return;
  S.run=false;S.stops=[];A3D_CTX.busy=false;S.hide=Date.now()+9000;
  bimStuDraw();
}
/* what is still on its way is no longer wanted */
function bimStuStop(){
  var S=A3D_STU;
  if(!S.run)return false;
  S.seq++;S.stops.forEach(function(f){f();});S.stops=[];
  BIM_STU_PARTS.forEach(function(p){var q=S.P[p[0]];if(q&&q.st==='busy')S.P[p[0]]={st:'stop',say:'stopped'};});
  S.run=false;A3D_CTX.busy=false;S.hide=0;
  bimStuDraw();
  return true;
}
/* bimSiteSetup(): all of it; bimSiteSetup(true): what did not come last time */
function bimSiteSetup(again){
  var S=A3D_STU,key=bimStuKey(),a=bimCtxArea(),st=bimCtxSettings(),n,want,own,ground,kG={terrain:true},kA={},q,pick;
  if(!key||!a||typeof fetch!=='function')return Promise.resolve(false);
  if(S.run)bimStuStop();
  if(A3D_CTX.busy){bimStuZone();return Promise.resolve(false);}   /* Site Context is bringing the rest */
  if(!again||S.key!==key){S.P={};S.got=null;}
  n=++S.seq;S.key=key;S.run=true;S.hide=0;A3D_CTX.busy=true;
  want=function(k){var p=S.P[k];return !p||p.st==='fail'||p.st==='stop';};
  function live(){return n===S.seq&&bimStuKey()===key;}
  function some(s,k){var o={},x;for(x in s)o[x]=s[x];o.kinds=k;return o;}
  /* the zone */
  if(want('zone')){bimStuPut('zone','busy');bimStuZone().then(function(why){if(n===S.seq){bimStuPut('zone',why?'fail':'ok',why);bimStuEnd(n);}});}
  /* the ground, unless the project has a survey of its own */
  own=A3D.objs.some(function(o){return o.t==='terrain'&&!o.context;});
  if(!st.kinds.terrain||own)S.P.ground={st:'off',say:''};
  if(want('ground')){
    bimStuPut('ground','busy');
    pick=!!(S.got&&S.P.around&&S.P.around.st==='ok');   /* the buildings came before it: stood on it now */
    ground=bimCtxGround(a,st).then(function(t){
      return bimStuIdle().then(function(){
        var r;
        if(!live())return null;
        if(!t||!t.ok){bimStuPut('ground','fail',bimCtxErr('s3.amazonaws.com',t&&t.err));return null;}
        r=bimCtxApply(a,some(st,kG),null,t,{quiet:true});
        if(r.error){bimStuPut('ground','fail',r.error);return null;}
        S.ter=t;bimStuPut('ground','ok');
        return t;
      });
    }).then(null,function(e){console.warn('[BIM] The ground',e);if(n===S.seq)bimStuPut('ground','fail','it could not be placed');return null;});
    ground.then(function(){bimStuEnd(n);});
  }else ground=Promise.resolve(S.P.ground.st==='ok'?S.ter:null);
  /* what stands around it */
  ['buildings','roads','rail','water'].forEach(function(k){if(st.kinds[k])kA[k]=true;});
  q=bimCtxQuery(a,kA);
  if(!q)S.P.around={st:'off',say:''};
  if(want('around')||pick){
    bimStuPut('around','busy');
    Promise.all(pick?S.got.concat([ground]):[bimCtxOverpass(q,st.overpass,S.stops),kA.buildings?bimCityFetch(a,a.org):null,kA.roads||kA.rail?bimNbiFetch(a,a.org):null,ground]).then(function(R){
      return bimStuIdle().then(function(){
        var r;
        if(!live())return;
        if(!R[0]||!R[0].ok){bimStuPut('around','fail',bimStuSay(R[0]&&R[0].msgs||[]));return;}
        S.got=R.slice(0,3);
        r=bimCtxApply(a,some(st,kA),R[0],R[3],{city:R[1],nbi:R[2],placed:true,quiet:true});
        bimStuPut('around',r.error?'fail':'ok',r.error||'');
      });
    }).then(null,function(e){console.warn('[BIM] The surroundings',e);if(n===S.seq)bimStuPut('around','fail','they could not be placed');}).then(function(){bimStuEnd(n);});
  }
  if(!S.timer)S.timer=setInterval(bimStuTick,500);
  bimStuEnd(n);
  return Promise.resolve(true);
}
/* ---- the line ---- */
function bimStuCap(t){return t.charAt(0).toUpperCase()+t.slice(1);}
/* short: the status bar's, which has little room */
function bimStuHtml(short){
  var S=A3D_STU,on={ok:[],busy:[],stop:[]},bad=[],h=[],n;
  if(S.key!==bimStuKey())return '';
  BIM_STU_PARTS.forEach(function(p){
    var q=S.P[p[0]],name=p[1];
    if(!q||q.st==='off')return;
    if(q.st==='fail')bad.push([name,q.say]);else on[q.st].push(name);
  });
  if(on.ok.length)h.push(bimStuCap(on.ok.join(', '))+' in');
  if(on.busy.length)h.push(bimStuCap(on.busy.join(', '))+' coming');
  if(on.stop.length)h.push(bimStuCap(on.stop.join(', '))+' stopped');
  bad.forEach(function(b){h.push(bimStuCap(b[0])+' failed: '+b[1]);});
  if(!h.length)return '';
  function btn(k,t){return '<button type="button" class="a3d-stub" data-stu="'+k+'">'+t+'</button>';}
  n=bad.length+on.stop.length;h=h.join('. ')+'.';
  return '<span'+(short?' title="'+bimEsc(h)+'"':'')+'>'+bimEsc(!short?h:S.run?'Site: '+on.busy.map(function(t){return t.split(',')[0];}).join(', ')+' coming':n?'Site: '+n+' of '+(n+on.ok.length)+' did not come':'Site ready')+'</span>'+(S.run?btn('stop','Stop'):bad.length||on.stop.length?btn('again','Try again')+(short?btn('close','Close'):''):'');
}
function bimStuCardHtml(){var h=bimStuHtml(false);return '<div class="a3d-stu" data-stuline="card"'+(h?'':' hidden')+'>'+h+'</div>';}
function bimStuDraw(){
  var S=A3D_STU,sb=document.getElementById('a3d-statusbar'),b,c,h;
  if(!S.on){
    S.on=true;
    document.addEventListener('click',function(ev){
      var t=ev.target.closest&&ev.target.closest('[data-stu]'),k=t&&t.getAttribute('data-stu');
      if(k==='stop')bimStuStop();else if(k==='again')bimSiteSetup(true);else if(k==='close'){A3D_STU.hide=1;bimStuDraw();}
    });
  }
  c=document.querySelector('#a3d-lots [data-stuline]');
  if(c){h=bimStuHtml(false);if(h!==c.innerHTML){c.innerHTML=h;c.hidden=!h;}}
  if(!sb)return;
  b=document.getElementById('a3d-stuline');
  h=S.hide&&Date.now()>S.hide&&(S.hide===1||!/data-stu=/.test(bimStuHtml(true)))?'':bimStuHtml(true);
  if(!b){
    if(!h)return;
    b=document.createElement('span');b.id='a3d-stuline';b.className='a3d-stu';b.setAttribute('role','status');b.setAttribute('aria-label','The site\'s set-up');
    c=document.getElementById('a3d-stinfo')||sb.querySelector('.a3d-stspring');sb.insertBefore(b,c?c.nextSibling:sb.firstChild);
  }
  if(S.html.bar!==h){b.innerHTML=h;S.html.bar=h;}
  b.hidden=!h;sb.classList.toggle('a3d-stu-on',!!h);
}
function bimStuTick(){
  var S=A3D_STU;
  if(S.run&&S.key!==bimStuKey())bimStuStop();   /* another project, or another place */
  bimStuDraw();
  if(!S.run&&!S.html.bar){clearInterval(S.timer);S.timer=0;}
}
export { A3D_STU, bimSiteSetup, bimStuCardHtml, bimStuNoZone, bimStuZone, bimStuZoneBack, bimStuZoneSoon };
