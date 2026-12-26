import { A3D } from '../core/state.js';
import { objById } from '../core/app-util.js';
import { objBBox } from '../drawing/plan-mode-sketch.js';
import { bimRightDesktop, bimRightToggleMin } from '../history/branches-merge.js';
import { bimRoomSchemeMap } from './room-colour-fill.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispNum } from '../properties/palette.js';
import { bimBldLevels } from './bim-model.js';
import { bimBldUseOf } from './building-areas.js';
import { bimShellOverlay } from '../assets/library-drag.js';
import { bimLevelById } from '../views/schedules.js';
import { bimMassFtf, bimUsageById, bimUsageMeasure, bimUsageTarget, bimUsages } from './usages-live-areas.js';
import { bimStAt } from './storeys.js';
import {
  bimRtA, bimRtDev, bimRtNow, bimRtOpen, bimRtRooms, bimRtSetDev, bimRtShow, bimRtUnit
} from './room-table-run.js';
import {
  BIM_AR_BY, BIM_AR_VIEWS, BIM_AR_WORDS, bimArBy, bimArFold, bimArRing, bimArSum
} from './area-panel.js';
import { bimPbFacts } from '../ui/path-bar.js';
import { bimCsPropsSet } from '../ui/clean-screen.js';

/* area-panel-run.js -- V392 (docs/work-orders/v392/SPEC.md): Areas, beside Properties: the areas as they are drawn, by storey, department, name or
   use, with a ring or bars, and against what the brief asks for. */
var A3D_AR={on:false,view:'net',by:'dept',dept:'',level:'',asks:true,bars:false,t:0,html:'',S:null,owned:false};
var BIM_AR_COLS=['--ar1','--ar2','--ar3','--ar4','--ar5','--ar6','--ar7','--ar8'];
/* ---- facts ---- */
function bimArEntries(){
  var L=[],b=A3D.bimModel,use=function(id){var u=id?bimUsageById(id):null;return u;};
  bimRtRooms().forEach(function(r){
    var o=objById(r.id),u=use(o.usage),l=bimLevelById(r.levelId);
    L.push({id:r.id,name:r.use,dept:r.dept,use:u?u.name:'',levelId:r.levelId,level:l?l.name:'',elev:l?l.elev:null,net:r.type==='net'?r.area:0,gross:r.type==='gross'?r.area:0,out:r.type==='out'?r.area:0,gfa:0,n:1});
  });
  A3D.objs.forEach(function(o){
    var k=bimUsageTarget(o),m,u,B,ftf;
    if(k!=='mass'&&k!=='floor')return;
    m=bimUsageMeasure(o);u=use(o.usage);B=k==='mass'?objBBox(o):null;ftf=bimMassFtf(o,u);
    m.floors.forEach(function(f,i){
      var y=B?B.mn[1]+i*ftf:null,l=B?bimStAt(A3D.levels,A3D.activeBuilding,y,Math.min(0.3,ftf/3)):bimLevelById(f.levelId);
      L.push({id:o.id,name:o.name||'Mass',dept:'',use:u?u.name:'',levelId:l?l.id:'',level:l?l.name:'Level '+i,elev:l?l.elev:y,net:0,gross:f.gba,out:0,gfa:f.gba*(u?u.gfa:1),n:0});
    });
  });
  if(b)(bimBldLevels()||[]).forEach(function(v){
    var u=use(bimBldUseOf(b.use,v.guid)),l=bimStAt(A3D.levels,A3D.activeBuilding,v.elev,0.3);
    if(v.gross>0)L.push({id:'',name:b.name||'Building',dept:'',use:u?u.name:'',levelId:l?l.id:'',level:l?l.name:v.name,elev:v.elev,net:0,gross:v.gross,out:0,gfa:v.gross*(u?u.gfa:1),n:0});
  });
  return L;
}
function bimArNow(){
  var A=A3D_AR,F=bimPbFacts().d,L=bimArEntries(),site=F.farMax>0&&F.gfaMax>0?F.gfaMax/F.farMax:F.far>0?F.gfa/F.far:null,asks=null,S;
  if(A.asks)asks=bimRtNow(true).rows.filter(function(r){return r.item;}).map(function(r){return {name:r.name,dept:r.dept,count:r.count,ask:r.ask||0};});
  S=bimArSum(L,{view:A.view,by:A.by,dept:A.view==='gross'||A.view==='far'?'':A.dept,level:A.level,dev:bimRtDev(),site:site,asks:asks});
  S.site=site;S.max=F.farMax;S.L=L;
  return S;
}
/* ---- colour: a thing keeps its own, whatever is filtered: a use its own, a department the drawing's, the rest by their place among all there are */
function bimArColours(S){
  var m={},by=S.by,all={},n=0,map;
  if(by==='use'){bimUsages().forEach(function(u){m[u.name.toLowerCase()]=u.color;});return m;}
  if(by==='dept'){map=bimRoomSchemeMap('dept');Object.keys(map).forEach(function(k){m[k.slice(1)]=map[k].col;});return m;}
  S.L.forEach(function(e){all[by==='level'?e.levelId||e.level||'':String(e[by]||'').toLowerCase()]=1;});
  Object.keys(all).sort().forEach(function(k){if(k&&n<8)m[k]='var('+BIM_AR_COLS[n++]+')';});
  return m;
}
/* ---- the panel ---- */
function bimArV(v){return A3D_AR.view==='count'?String(Math.round(v)):A3D_AR.view==='far'?bimDispNum(v,2):bimRtA(v);}
function bimArSel(k,label,L,v){return '<label>'+label+'<select data-ar="'+k+'">'+L.map(function(o){return '<option value="'+bimEsc(o[0])+'"'+(o[0]===v?' selected':'')+'>'+bimEsc(o[1])+'</option>';}).join('')+'</select></label>';}
function bimArChart(S,C){
  var F,mx,sum=S.v;
  function col(q){return q.rest||!C[q.key]?'var(--ar0)':C[q.key];}
  if(!(sum>0))return '';
  if(A3D_AR.bars){
    mx=S.rows.reduce(function(m,r){return Math.max(m,r.v,r.t||0);},0);
    return '<div class="a3d-ar-bars" role="img" aria-label="Bars, the same figures as the list">'+S.rows.map(function(r){
      return '<div data-ark="'+bimEsc(r.key)+'" title="'+bimEsc(r.name+': '+bimArV(r.v))+'"><span>'+bimEsc(r.name)+'</span><i><b style="width:'+(100*r.v/mx).toFixed(1)+'%;background:'+col(r)+'"></b>'+(r.t?'<u style="left:'+(100*r.t/mx).toFixed(1)+'%" title="Asked for '+bimEsc(bimArV(r.t))+'"></u>':'')+'</i></div>';}).join('')+'</div>';
  }
  F=bimArFold(S.rows,8);
  return '<div class="a3d-ar-ring"><svg viewBox="0 0 180 180" role="img" aria-label="Ring, the same figures as the list">'+bimArRing(F,90,86,58).map(function(p){
    var q=F.filter(function(r){return r.key===p.key;})[0];
    return '<path data-ark="'+bimEsc(q.rest?'':q.key)+'" d="'+p.d+'" fill="'+col(q)+'" fill-rule="evenodd"><title>'+bimEsc(q.name+': '+bimArV(q.v)+', '+Math.round(100*q.v/sum)+' %')+'</title></path>';}).join('')+
    '</svg><div><b>'+bimEsc(bimArV(S.v))+'</b><small>'+(A3D_AR.view==='count'?'rooms':A3D_AR.view==='far'?(S.max?'of '+bimDispNum(S.max,2)+' allowed':'FAR'):bimRtUnit()+(S.targets&&S.t?' of '+bimEsc(bimArV(S.t)):''))+'</small></div></div>';
}
function bimArHtml(){
  var A=A3D_AR,S=A.S=bimArNow(),C=bimArColours(S),D={},V={},h,sel=A3D.selSet&&A3D.selSet.length?A3D.selSet:A3D.sel?[A3D.sel]:[],dept=A.view!=='gross'&&A.view!=='far',w=BIM_AR_VIEWS.filter(function(v){return v[0]===A.view;})[0][1],over=A.view==='far'&&S.max&&S.v>S.max*(1+1e-4);
  S.L.forEach(function(e){if(e.dept)D[e.dept]=1;if(e.level)V[e.levelId||e.level]={n:e.level,y:e.elev};});
  h='<div class="a3d-ar-set">'+bimArSel('view','Show',BIM_AR_VIEWS,A.view)+bimArSel('by','By',BIM_AR_BY[A.view].map(function(k){return [k,BIM_AR_WORDS[k]];}),S.by)+
    (dept&&Object.keys(D).length?bimArSel('dept','Department',[['','All']].concat(Object.keys(D).sort().map(function(k){return [k,k];})),A.dept):'')+
    bimArSel('level','Storey',[['','All']].concat(Object.keys(V).sort(function(a,b){return V[b].y-V[a].y;}).map(function(k){return [k,V[k].n];})),A.level)+'</div>';
  if(A.view==='far'&&!S.site)return h+'<p>The ratio needs the lot: draw it, or find it by its address, in Site.</p>';
  h+=bimArChart(S,C);
  if(S.v>0)h+='<div class="a3d-ar-mode"><button type="button" class="a3d-pedit" data-arb="ring" aria-pressed="'+!A.bars+'">Ring</button><button type="button" class="a3d-pedit" data-arb="bars" aria-pressed="'+A.bars+'">Bars</button></div>';
  if(!S.rows.length)h+='<p>'+(A.view==='net'||A.view==='count'?'No rooms yet. Draw them, or type what is needed in Program.':A.view==='out'?'Everything counts. A room can be left out in Program or in Properties.':'Nothing is drawn yet.')+'</p>';
  else h+='<table aria-label="'+w+'"><thead><tr><th scope="col">'+BIM_AR_WORDS[S.by]+'</th><th scope="col" class="n">'+(A.view==='count'?'Rooms':A.view==='far'?'Ratio':bimRtUnit())+'</th><th scope="col" class="n">'+(S.targets?'Of asked':'Share')+'</th></tr></thead><tbody>'+S.rows.map(function(r){
      var on=sel.some(function(i){return r.ids.indexOf(i)>=0;});
      return '<tr data-ark="'+bimEsc(r.key)+'"'+(on?' class="on"':'')+'><th scope="row"><button type="button" data-arb="pick:'+bimEsc(r.key)+'"'+(r.ids.length?'':' disabled')+' title="Select them in the drawing"><i style="background:'+(C[r.key]||'var(--ar0)')+'"></i>'+bimEsc(r.name)+'</button></th><td class="n"><b>'+bimEsc(bimArV(r.v))+'</b>'+(S.targets&&r.t?'<small>'+bimEsc(bimArV(r.t))+'</small>':'')+'</td>'+
        '<td class="n">'+(S.targets?r.p===null?'<small>not asked for</small>':'<span class="a3d-rt-f '+r.f+'">'+Math.round(100*r.p)+' %'+(r.f?'<small>'+r.f+'</small>':'')+'</span>':Math.round(100*r.v/S.v)+' %')+'</td></tr>';}).join('')+
    '</tbody><tfoot><tr><th scope="row">Total</th><td class="n"><b>'+bimEsc(bimArV(S.v))+'</b>'+(S.targets&&S.t?'<small>'+bimEsc(bimArV(S.t))+'</small>':'')+'</td><td class="n">'+(S.targets&&S.p!==null?'<span class="a3d-rt-f '+S.f+'">'+Math.round(100*S.p)+' %'+(S.f?'<small>'+S.f+'</small>':'')+'</span>':A.view==='far'&&S.max?'<span class="a3d-rt-f '+(over?'over':'')+'">limit '+bimDispNum(S.max,2)+'</span>':'')+'</td></tr></tfoot></table>';
  if(A.view==='net'||A.view==='count')h+='<div class="a3d-ar-ask"><label><input type="checkbox" data-ar="asks"'+(A.asks?' checked':'')+'> Compare with what is asked for</label>'+(A.asks?'<label>Allowed difference <input type="number" min="0" max="50" step="1" data-ar="dev" value="'+Math.round(bimRtDev()*1000)/10+'"> %</label>':'')+
    (A.asks&&!S.targets?'<p>'+(A.level?'What is asked for is for the whole building, not for one storey.':'By department or by name.')+'</p>':'')+'</div>';
  return h+'<button type="button" class="a3d-pedit" data-arb="table">Open the room table</button>';
}
function bimArEl(){return document.getElementById('a3d-areas');}
function bimArSeen(){var e=bimArEl();return !!(e&&A3D_AR.on);}
function bimArDraw(){
  var e=bimArEl(),h,a,k,s;
  if(!bimArSeen())return;
  a=document.activeElement;a=a&&e.contains(a)?a:null;
  if(a&&a.type==='number'&&a.value!==a.defaultValue)return;
  try{h=bimArHtml();}catch(er){console.warn('[BIM] The areas could not be read',er);h='<p>The areas could not be read.</p>';}
  if(h===A3D_AR.html)return;
  k=a&&(a.getAttribute('data-ar')?'[data-ar="'+a.getAttribute('data-ar')+'"]':a.getAttribute('data-arb')?'[data-arb="'+a.getAttribute('data-arb').replace(/(["\\])/g,'\\$1')+'"]':'');
  s=e.scrollTop;A3D_AR.html=h;e.innerHTML=h;e.scrollTop=s;
  a=k&&e.querySelector(k);if(a)a.focus({preventScroll:true});
}
/* owned: an analysis or a board has the panel; when it takes it, it is seen */
function bimArSoon(owned){if(owned&&!A3D_AR.owned&&A3D_AR.on)bimArTab(false);A3D_AR.owned=!!owned;if(!A3D_AR.on||A3D_AR.t||typeof setTimeout!=='function')return;A3D_AR.t=setTimeout(function(){A3D_AR.t=0;bimArDraw();},60);}
/* Properties or Areas in the right panel */
function bimArTab(on){
  var s=document.getElementById('a3d-propssec');
  A3D_AR.on=!!on;A3D_AR.html='';
  if(!s)return false;
  s.classList.toggle('a3d-ar-on',A3D_AR.on);
  [].forEach.call(s.querySelectorAll('[data-rptab]'),function(b){b.setAttribute('aria-pressed',String((b.getAttribute('data-rptab')==='areas')===A3D_AR.on));});
  bimArDraw();
  return true;
}
function bimArOpen(){
  var r=document.getElementById('a3d-right');
  bimArTab(true);
  if(bimCsPropsSet(true))return true;
  if(bimShellOverlay()||!bimRightDesktop()){if(r)r.classList.add('open');}
  else bimRightToggleMin(false);
  return true;
}
function bimArWire(){
  var s=document.getElementById('a3d-propssec'),e=bimArEl();
  if(!s||!e)return;
  s.addEventListener('click',function(ev){var b=ev.target.closest('[data-rptab]');if(b)bimArTab(b.getAttribute('data-rptab')==='areas');});
  e.addEventListener('change',function(ev){
    var k=ev.target.getAttribute('data-ar'),v=ev.target.value,A=A3D_AR;
    if(!k)return;
    if(k==='dev'){bimRtSetDev(parseFloat(v));A.html='';ev.target.blur();bimArDraw();return;}
    if(k==='asks')A.asks=ev.target.checked;else A[k]=v;
    if(k==='view')A.by=bimArBy(v,A.by);
    bimArDraw();
  });
  e.addEventListener('click',function(ev){
    var b=ev.target.closest('[data-arb],path[data-ark],.a3d-ar-bars [data-ark]'),k=b&&(b.getAttribute('data-arb')||'pick:'+b.getAttribute('data-ark')),r;
    if(!b)return;
    if(k==='ring'||k==='bars'){A3D_AR.bars=k==='bars';bimArDraw();return;}
    if(k==='table'){bimRtOpen(true);return;}
    r=A3D_AR.S.rows.filter(function(q){return 'pick:'+q.key===k;})[0];
    if(r&&r.ids.length)bimRtShow(r.ids);
  });
  ['mouseover','mouseout'].forEach(function(n){e.addEventListener(n,function(ev){
    var t=ev.target.closest('[data-ark]'),k=n==='mouseover'&&t?t.getAttribute('data-ark'):null;
    [].forEach.call(e.querySelectorAll('[data-ark]'),function(q){q.classList.toggle('dim',k!==null&&q.tagName!=='TR'&&q.getAttribute('data-ark')!==k);q.classList.toggle('hot',k!==null&&q.getAttribute('data-ark')===k);});
  });});
}
export { A3D_AR, bimArOpen, bimArSoon, bimArTab, bimArWire };
