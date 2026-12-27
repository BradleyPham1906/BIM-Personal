import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo, setUndoSuspend, undoSuspend } from '../drawing/plan-mode-sketch.js';
import { padMesh, sketchCCW } from '../drawing/drawing-input.js';
import { bimLegsFromRing, bimTrueNorthDeg } from '../survey/survey-arithmetic.js';
import { bimNewProperty, bimPropertyGeometry } from '../site/property.js';
import { bimPointInPoly, bimPolyArea } from '../bim/rooms.js';
import { A3D_PLOT, bimLayerShown } from '../layers/layer-rules.js';
import { bimLayerByName, bimLayerNew } from '../layers/select-change.js';
import { refreshLayers } from '../layers/analysis-data-rows.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispNum, bimLenLabel } from '../properties/palette.js';
import {
  bimUnAreaOr, bimUnFeet, bimUnField, bimUnGet, bimUnLenOr, bimUnSq
} from '../properties/units-project.js';
import { BIM_ZD_SAY } from '../map/zoning-table.js';
import { bimStd, bimStdPlace } from '../standards/registry.js';
import { bimZn, bimZnLegs, bimZnProperty } from '../site-analysis/zoning-envelope.js';
import { refreshProps } from '../site-analysis/panel.js';
import { BIM_LS, bimLsBacks, bimLsMid, bimLsPlan } from './lot-split.js';
import { toScreen } from '../io/import-entry.js';
import { bimCdSee } from '../map/clear-drawing.js';
import { BIM_SL_SERVICES } from '../map/site-lots-run.js';
import { paint } from '../map/terrain-3d.js';
import { A3D_REV, saveSoon } from '../core/objects-save.js';
import { bimLvGroup } from '../sheets/live-text.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { bimPbDraw, bimPbOpen, bimPbRedo } from '../ui/path-bar.js';
import { bimLkLight } from '../ui/light-look.js';

/* lot-split-run.js -- V397 (docs/work-orders/v397/SPEC.md): the site's lot split into smaller lots from the Site step. The lots are pinned property
   lines of their own on the layer Lots, o.part {k, area}, and the lot they come from stays as it is: it is still the one the zoning, the
   studies and the sheets read (bimIsLot). A new road is flat paving, o.parking 'way'. The first lot keeps the record: o.split {set, sig,
   ways, area, len, round, dead, left, plain, zone}. Worked out again when the lot, its zoning or a setting changes. */
var A3D_LS={open:false,set:{},rev:-1,objs:null,now:null,tried:'',why:''};
var BIM_LS_LIM={w:[2,500],a:[10,1e6],road:[3,40],turn:[0,60]};
/* ---- the facts ---- */
function bimLsParts(){return A3D.objs.filter(function(o){return !!o.part;});}
function bimLsRec(){return A3D.objs.filter(function(o){return !!o.split;})[0]||null;}
function bimLsSet(){var r=bimLsRec();return r?r.split.set||{}:A3D_LS.set;}
/* the least lot of the zoning's own table, when the limits came from a city that has one: {code, w, a, say} in metres, or null */
function bimLsZone(z){
  var s=BIM_SL_SERVICES.filter(function(v){return v.table&&String(z.source||'').indexOf(v.name)===0;})[0],T=s&&bimStd(s.table,'districts'),k=String(z.district||'').trim().toUpperCase(),r=T&&Object.prototype.hasOwnProperty.call(T,k)?T[k]:null;
  return r&&r.lot?{code:k,w:r.lot[0]*0.3048,a:r.lot[1]*0.09290304,say:r.lotSay?BIM_ZD_SAY[r.lotSay]:''}:null;
}
/* what the split is worked out from; null when there is no lot */
function bimLsGround(){
  var P=bimZnProperty(),z=bimZn(),G=P?bimZnLegs(P,z.frontLeg,z.legRoles):null,set=bimLsSet(),us,Z,S,on;
  if(!G||G.ring.length<3)return null;
  us=bimStdPlace()?bimStdPlace().cc==='us':bimUnFeet();Z=bimLsZone(z);
  on=set.streets&&set.streets.n===G.ring.length?set.streets.on:G.legs.map(function(l,i){return l.role==='front'?i:-1;}).filter(function(i){return i>=0;});
  /* where no table says: 50 ft and 5,000 sq ft, or 15 m and 450 m2; a road of 40 ft or 12 m with its sidewalks. Usual sizes, no rule */
  S={ring:G.ring,streets:on,legs:G.legs,y:G.y0,zone:Z,us:us,even:set.even==='areas'?'areas':'widths',none:set.roads==='none',most:set.roads==='most',dead:BIM_LS.dead,
    w:set.w||(Z?Z.w:us?15.24:15),a:set.a||(Z?Z.a:us?464.5152:450),road:set.road||(us?12.192:12),turn:set.turn>=0?set.turn:BIM_LS.turn,
    yard:{front:+z.front||0,side:+z.side||0,rear:+z.rear||0}};
  S.sig=JSON.stringify([S.ring,S.streets,S.w,S.a,S.road,S.turn,S.even,S.none,S.most,S.y,S.yard],function(k,v){return typeof v==='number'?Math.round(v*1000)/1000+0:v;});
  return S;
}
function bimLsNow(){
  var D=A3D_LS;
  if(D.rev!==A3D_REV||D.objs!==A3D.objs){D.now=bimLsGround();D.rev=A3D_REV;D.objs=A3D.objs;}
  return D.now;
}
/* the small lot under the point [x, z], or null */
function bimLsAt(p){return bimLsParts().filter(function(o){return bimLayerShown(o)&&bimPointInPoly(p,bimPropertyGeometry(o).ring);})[0]||null;}
/* ---- drawing it ---- */
function bimLsClear(){A3D.objs=A3D.objs.filter(function(o){return !o.part&&o.parking!=='way';});}
function bimLsPut(S,N){
  var had=bimLsParts().map(function(o){return o.id;}),way=A3D.objs.filter(function(o){return o.parking==='way';})[0],set=bimLsSet(),ly=bimLayerByName('Lots')||bimLayerNew({name:'Lots',color:'#3f8f5b'}),was=A3D.counts.property||0,m;
  bimLsClear();
  if(N.roads.length){
    m={v:[],f:[],fe:[]};
    N.roads.forEach(function(P){
      var q=padMesh(sketchCCW(P),S.y,0.03),n=m.v.length;
      q.v.forEach(function(p){m.v.push(p.map(function(x){return Math.round(x*1000)/1000;}));});
      q.f.forEach(function(f){m.f.push(f.map(function(k){return k+n;}));});
    });
    A3D.objs.push({id:way?way.id:'a3d-'+Date.now().toString(36)+'-'+(A3D.seq++),t:'solid',name:N.ways===1?'New road':'New roads',pos:[0,0,0],mesh:m,col:'#9a9fa5',layer:ly?ly.id:A3D.activeLayer,locked:true,
      bim:{type:'road'},parking:'way',way:{rings:N.roads,area:Math.round(N.area)}});
  }
  N.lots.forEach(function(l,i){
    var o=bimNewProperty(l.ring[0],bimLegsFromRing(l.ring)),b=bimLsBacks(l,S.yard);
    if(had[i])o.id=had[i];
    o.name='Lot '+(i+1);o.y=S.y;o.col='#3f8f5b';o.locked=true;o.part={k:i+1,area:Math.round(l.area*100)/100};
    if(ly)o.layer=ly.id;
    if(b.length===o.legs.length)o.setbacks=b;
    if(!i)o.split={set:set,sig:S.sig,ways:N.ways,area:N.area,len:N.len,round:N.round,dead:N.dead,left:N.left,plain:N.plain,more:S.none?null:N.more};
    A3D.objs.push(o);
  });
  A3D.counts.property=was;   /* they have names of their own */
}
function bimLsShow(){
  refreshTree();refreshLayers();refreshProps();paint();bimPbDraw();
  bimPbRedo('a3d-lsc',bimLsCardHtml);
}
function bimLsHeld(f){var was=undoSuspend;setUndoSuspend(true);try{f();}finally{setUndoSuspend(was);}}
function bimLsLen(v){return bimUnLenOr(v,bimDispNum(v,1)+' m');}
function bimLsSq(v){return bimUnAreaOr(v,bimLvGroup(bimDispNum(v,0))+' m\u00b2');}
function bimLsNone(S){
  return 'No lot of '+bimLsLen(S.w)+' by '+bimLsSq(S.a)+' fits'+(S.streets.length?', with a side on a street or a new road':': say which side is on a street')+'. Try smaller ones in Settings';
}
/* pressed: true when the lot was split */
function bimLsLay(){
  var S,N;
  A3D_LS.rev=-1;S=bimLsNow();
  if(!S){a3dToast('Draw the lot first');return false;}
  N=bimLsPlan(S);
  if(!N){A3D_LS.why=bimLsNone(S);a3dToast(A3D_LS.why);bimLsShow();return false;}
  A3D_LS.why='';
  pushUndo();bimLsHeld(function(){bimLsPut(S,N);});
  saveSoon();bimLsShow();
  a3dToast(N.lots.length+(N.lots.length===1?' lot fits':' lots')+(N.ways?', on '+(N.ways===1?'a new road':N.ways+' new roads'):''));
  return true;
}
/* the lot, its zoning or a setting changed: split again, as part of the same undo step. Called by the path, never while a pointer is down */
function bimLsFollow(){
  var D=A3D_LS,r=bimLsRec(),S,N;
  if(!r)return;
  S=bimLsNow();
  if(!S||S.sig===r.split.sig||S.sig===D.tried)return;
  D.tried=S.sig;N=bimLsPlan(S);D.why=N?'':bimLsNone(S);
  if(N)bimLsHeld(function(){bimLsPut(S,N);});
  else a3dToast(D.why+'. The lots drawn are the earlier ones');
  if(N){D.tried='';saveSoon();}
  bimLsShow();
}
function bimLsOut(){
  var r=bimLsRec();
  if(!bimLsParts().length&&!A3D.objs.some(function(o){return o.parking==='way';}))return false;
  if(r)A3D_LS.set=r.split.set||{};
  A3D_LS.why='';
  pushUndo();
  if(bimLsParts().some(function(o){return o.id===A3D.sel;})){A3D.sel=null;A3D.selSet=[];}
  bimLsClear();saveSoon();bimLsShow();
  return true;
}
/* a setting: kept with the lots, in one undo step */
function bimLsPutSet(k,v){
  var r=bimLsRec(),s={},x,h=bimLsSet();
  for(x in h)s[x]=h[x];
  if(v===null||v===undefined||v===false)delete s[k];else s[k]=v;
  A3D_LS.tried='';A3D_LS.why='';
  if(!r){A3D_LS.set=s;A3D_LS.rev=-1;bimLsShow();return true;}
  pushUndo();
  x={};Object.keys(r.split).forEach(function(q){x[q]=r.split[q];});x.set=s;r.split=x;
  A3D_LS.rev=-1;saveSoon();bimLsFollow();bimLsShow();
  return true;
}
/* a field of the card */
function bimLsField(t){
  var k=t.getAttribute('data-ls'),L=BIM_LS_LIM[k],v,S,on;
  if(k==='roads')return bimLsPutSet('roads',t.value||null);
  if(k==='even')return bimLsPutSet('even',t.value==='areas'?'areas':null);
  if(k.indexOf('st:')===0){
    S=bimLsNow();if(!S)return false;
    v=+k.slice(3);on=S.streets.filter(function(i){return i!==v;});
    if(t.checked)on.push(v);
    if(!on.length){a3dToast('A lot needs a street: tick another side first');t.checked=true;return false;}
    return bimLsPutSet('streets',{n:S.ring.length,on:on.sort(function(a,b){return a-b;})});
  }
  v=String(t.value).trim();
  if(v==='')v=null;
  else if(k==='a'){v=parseFloat(v.replace(/[\s,]/g,''));if(bimUnFeet())v*=0.09290304;}
  else v=bimUnGet(t);
  if(v!==null&&!(v>=L[0]&&v<=L[1])){
    a3dToast('From '+(k==='a'?bimLsSq(L[0])+' to '+bimLsSq(L[1]):bimLsLen(L[0])+' to '+bimLsLen(L[1])));
    t.value=t.defaultValue;return false;
  }
  return bimLsPutSet(k,v);
}
/* ---- the card ---- */
/* the way a side faces, from true north */
function bimLsWay(l){
  var a=Math.atan2(-l.n[0],l.n[1])*180/Math.PI-bimTrueNorthDeg();
  return ['North','North-east','East','South-east','South','South-west','West','North-west'][Math.round(((a%360)+360)%360/45)%8];
}
function bimLsSizes(L){
  var a=L.map(function(o){return o.part.area;}),x=Math.min.apply(null,a),y=Math.max.apply(null,a),s=bimLsSq(x),t=bimLsSq(y);
  return s===t?s+(L.length>1?' each':''):s+' to '+t;
}
function bimLsCardHtml(){
  var D=A3D_LS,S=bimZnProperty()?bimLsNow():null,r=bimLsRec(),L=bimLsParts(),p,h,all;
  function b(a,t){return '<button type="button" class="a3d-btn" data-paact="ls:'+a+'">'+t+'</button>';}
  function f(t,i){return '<label><span>'+t+'</span>'+i+'</label>';}
  if(!S&&!L.length)return '';
  h='<div class="a3d-dc a3d-pkc a3d-lsc"><b>Smaller lots</b>';
  if(r){
    p=r.split;all=S?Math.abs(bimPolyArea(S.ring)):0;
    h+='<p>'+L.length+(L.length===1?' lot, ':' lots, ')+bimLsSizes(L)+'.</p>';
    if(p.ways)h+='<p>'+(p.ways===1?'A new road, ':p.ways+' new roads, the longest ')+bimLsLen(p.len)+' long, '+(p.ways===1?'takes ':'take ')+(all?bimDispNum(100*p.area/all,0)+' % of the land':bimLsSq(p.area))+'. Without '+(p.ways===1?'it: ':'them: ')+(p.plain?p.plain+(p.plain===1?' lot':' lots'):'none')+'.</p>';
    if(p.dead&&p.len>BIM_LS.dead)h+='<p>'+(p.round?'It ends in a turning circle, as the fire code used across the United States asks past 150 ft.':'It is a dead end with no turning circle: the fire code used across the United States asks for one past 150 ft.')+(p.len>BIM_LS.most?' Past 750 ft it also needs an approval of its own.':'')+'</p>';
    if(p.more)h+='<p>With '+(p.more.ways===1?'a new road':p.more.ways+' new roads')+': '+p.more.n+' lots, but '+(p.more.ways===1?'it takes ':'they take ')+(all?bimDispNum(100*p.more.area/all,0)+' % of the land':bimLsSq(p.more.area))+', more than the added lots hold. To have '+(p.more.ways===1?'it':'them')+', set A new road to For most lots.</p>';
    if(p.left>=1)h+='<p>'+bimLsSq(p.left)+' is in no lot.</p>';
  }else h+='<p>Split this lot into as many as fit, each on a street or a new road.</p>';
  if(D.why)h+='<p role="status">'+bimEsc(D.why)+'.</p>';
  if(S&&S.zone)h+='<p>'+bimEsc(S.zone.code)+' asks for lots of at least '+bimLsLen(S.zone.w)+' by '+bimLsSq(S.zone.a)+'.'+(S.w<S.zone.w-0.001||S.a<S.zone.a-0.01?' <b>Yours are set smaller.</b>':'')+(S.zone.say?' '+bimEsc(S.zone.say):'')+'</p>';
  h+='<div class="a3d-pacb">'+(L.length?(r?'':b('lay','Split it again'))+b('out','Take them out'):b('lay','Split into lots'))+(S?b('set',D.open?'Less':'Settings'):'')+'</div>';
  if(!D.open||!S)return h+'</div>';
  h+=f(bimLenLabel('Width, at least'),bimUnField('data-ls="w"',S.w))+
    f('Area, at least ('+(bimUnFeet()?'ft\u00b2':'m\u00b2')+')','<input type="text" inputmode="decimal" autocomplete="off" data-ls="a" value="'+(bimUnFeet()?bimUnSq(S.a):bimDispNum(S.a,1))+'">')+
    f('Make equal','<select data-ls="even"><option value="widths">Their widths</option><option value="areas"'+(S.even==='areas'?' selected':'')+'>Their areas</option></select>')+
    f('A new road','<select data-ls="roads"><option value="">If worth it</option><option value="most"'+(S.most?' selected':'')+'>For most lots</option><option value="none"'+(S.none?' selected':'')+'>Never</option></select>');
  if(!S.none)h+=f(bimLenLabel('Road, with its sidewalks'),bimUnField('data-ls="road"',S.road))+f(bimLenLabel('Turning circle, across'),bimUnField('data-ls="turn"',S.turn));
  h+='<fieldset><legend>On a street</legend>'+S.legs.map(function(l,i){return {l:l,i:i};}).filter(function(x){return x.l.len>=3||S.streets.indexOf(x.i)>=0;}).slice(0,12).map(function(x){
    return '<label><input type="checkbox" data-ls="st:'+x.i+'"'+(S.streets.indexOf(x.i)>=0?' checked':'')+'> '+bimLsWay(x.l)+' side, '+bimLsLen(x.l.len)+'</label>';}).join('')+'</fieldset>';
  return h+'<small>A layout to study, not a legal subdivision: a surveyor draws that and the city approves it. '+(S.zone?'The least width and area are the zoning\'s, before overlays. ':'The least width and area are usual sizes, not a rule: type your city\'s. ')+'The setbacks of the zoning are drawn on each lot.</small></div>';
}
function bimLsAct(a){
  if(a==='set'){A3D_LS.open=!A3D_LS.open;return bimPbRedo('a3d-lsc',bimLsCardHtml);}
  return a==='out'?bimLsOut():bimLsLay();
}
/* the command */
function bimLsStart(){
  var ok=!!bimLsRec()||bimLsLay();
  if(ok)bimCdSee(bimLsParts().map(function(o){return o.id;}));
  if(bimZnProperty())bimPbOpen(document.querySelector('#a3d-path [data-pa="site"]')?'site':'all');
  return ok;
}
/* ---- on the drawing ---- */
/* a small lot's words: its number and its area */
function bimLsText(o){return o.name+'  '+bimLsSq(o.part.area);}
function bimLsDraw(ctx,V,W,H,o,S,sel){
  var P=S.g.ring.map(function(p){return toScreen([p[0],S.y,p[1]],V,W,H);}),x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,m,t,w,dark=!A3D.pic&&!A3D_PLOT.on&&!bimLkLight();
  if(P.some(function(p){return !p||!isFinite(p[0]+p[1])||!A3D.flat&&p[2]<=0.5;}))return;
  ctx.beginPath();
  P.forEach(function(p,i){if(i)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1]);x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);});
  ctx.closePath();
  if(A3D.pic&&A3D.pic.lot){ctx.fillStyle=o.part.k%2?'rgba(63,143,91,0.16)':'rgba(63,143,91,0.08)';ctx.fill();}   /* only where it is drawn under the model */
  ctx.strokeStyle=sel?'#4ea1ff':'#3f8f5b';ctx.lineWidth=sel?2.2:1.4;ctx.stroke();
  if(A3D.pic&&!A3D.pic.notes)return;
  m=bimLsMid(S.g.ring);m=toScreen([m[0],S.y,m[1]],V,W,H);
  ctx.textAlign='center';ctx.textBaseline='middle';
  t=bimLsSq(o.part.area);ctx.font='11px system-ui,sans-serif';w=ctx.measureText(t).width;
  function say(s,y,b){
    ctx.font=(b?'600 13px':'11px')+' system-ui,sans-serif';ctx.lineWidth=3;ctx.lineJoin='round';ctx.strokeStyle=dark?'rgba(20,24,28,0.9)':'rgba(255,255,255,0.9)';ctx.strokeText(s,m[0],y);ctx.fillStyle=dark?'#a9dfbd':'#17452a';ctx.fillText(s,m[0],y);
  }
  if(x1-x0>w+8&&y1-y0>34&&Math.abs(bimPolyArea(P))>55*(w+8)){say(String(o.part.k),m[1]-7,true);say(t,m[1]+8,false);}
  else if(x1-x0>14&&y1-y0>14)say(String(o.part.k),m[1],true);
}
export {
  bimLsAct, bimLsAt, bimLsCardHtml, bimLsDraw, bimLsField, bimLsFollow, bimLsLay, bimLsOut, bimLsPutSet,
  bimLsRec, bimLsStart, bimLsText
};
