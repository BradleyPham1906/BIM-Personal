import { A3D } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { meshOf } from '../core/mesh-primitives.js';
import {
  UNDO_STACK, bimObjOffset, bimRestoreState, bimSnapshotState, objBBox, pushUndo, setUndoSuspend, undoSuspend
} from '../drawing/plan-mode-sketch.js';
import { padMesh, sketchCCW } from '../drawing/drawing-input.js';
import { bimPolyArea } from '../bim/rooms.js';
import { bimLayerShown } from '../layers/layer-rules.js';
import { bimLayerByName, bimLayerNew } from '../layers/select-change.js';
import { refreshLayers } from '../layers/analysis-data-rows.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispNum, bimLenLabel } from '../properties/palette.js';
import { bimUnAreaOr, bimUnFeet, bimUnField, bimUnGet, bimUnLenOr } from '../properties/units-project.js';
import { bimStd, bimStdPlace } from '../standards/registry.js';
import { bimZn, bimZnLegs, bimZnProperty, bimZnSet } from '../site-analysis/zoning-envelope.js';
import { refreshProps } from '../site-analysis/panel.js';
import {
  BIM_PK, bimPkBetter, bimPkDraw, bimPkFinish, bimPkGrow, bimPkLines, bimPkNeed, bimPkSay, bimPkSizes,
  bimPkTries, bimPkTry
} from './parking-lot.js';
import { bimMnIs, bimMnLoops } from './mass-numbers-run.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { CIVIL_CRAFT_APP } from '../civil/civilcraft-app.js';
import { bimBldHull } from '../bim/bim-model.js';
import { bimCdSee } from '../map/clear-drawing.js';
import { paint } from '../map/terrain-3d.js';
import { bimFlattenSketch } from '../drawing/arc-storage.js';
import { A3D_REV, saveSoon } from '../core/objects-save.js';
import { bimUsageSummary } from '../bim/usages-live-areas.js';
import { bimLvGroup } from '../sheets/live-text.js';
import { bimDvFacts } from '../sheets/design-views.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { A3D_PA, bimPbDraw, bimPbOpen, bimPbRedo } from '../ui/path-bar.js';

/* parking-lot-run.js -- V396 (docs/work-orders/v396/SPEC.md): parking laid out from the steps. One press in the Mass card lays out the open
   ground of the lot, or a closed shape that is chosen; it follows the design, and is counted against the spaces asked for. The rows come
   from CivilCraft's own engine, loaded when first asked for; parking-lot.js says which of them a car can reach. Drawn as pinned solids
   on a locked layer, Parking; the paving keeps the record: o.park {set, n, acc, van, short, ways, area, sig}. */
var A3D_PK={eng:null,run:0,busy:false,why:'',open:false,set:{},rev:-1,objs:null,now:null,tried:''};
var BIM_PK_UNDER=2.5;   /* what starts higher than this over the lot has parking under it */
var BIM_PK_DRAW=[['pave','paving','#8d9298',0,0.04],['acc','accessible','#2f6db5',0.04,0.03],['line','marking','#f7f8f9',0.07,0.02],['island','planting','#86a874',0,0.18]];
/* ---- the engine ---- */
function bimPkEngine(){
  var D=A3D_PK;
  if(!D.eng){
    D.eng=Promise.resolve().then(function(){
      return new Function('u','return import(u);')(new URL(String(bimLbBase())+CIVIL_CRAFT_APP.dir+'assets/apps/civilcraft/0.16/parking.js',document.baseURI).href);
    }).then(function(m){return m.layout;});
    D.eng.then(null,function(){D.eng=null;});
  }
  return D.eng;
}
/* ---- the facts ---- */
function bimPkRec(){return A3D.objs.filter(function(o){return !!o.park;})[0]||null;}
function bimPkSet(){var r=bimPkRec();return r?r.park.set||{}:A3D_PK.set;}
function bimPkUs(){var p=bimStdPlace();return p?p.cc==='us':bimUnFeet();}
/* the sizes in use: the usual ones of the place, and what was typed */
function bimPkOpts(){
  var r=bimPkRec(),S=bimPkSet(),us=r?!!r.park.us:bimPkUs(),o=bimPkSizes(us,{width:bimStd('parking.bay','width'),length:bimStd('parking.bay','length'),aisle90:bimStd('parking.bay','aisle90')});
  ['w','l','aisle'].forEach(function(k){if(S[k]>0)o[k]=S[k];});
  o.us=us;if(S.edge>=0)o.edge=S.edge;o.acc=S.acc>=0?S.acc:null;
  return o;
}
/* what the design asks for: {homes, other (m2), g (spaces in its garages), all, lot} */
function bimPkAsk(){
  var F=bimDvFacts(),z=bimZn(),homes=0,other=F.rest||0,g=0,n;
  bimUsageSummary(null).rows.forEach(function(r){
    if(typeof r.values.bays==='number')g+=r.values.bays;
    else if(typeof r.values.units==='number')homes+=r.values.units;
    else other+=r.GFA;
  });
  n=bimPkNeed(homes,other,z.park,z.parkNon,g);
  return {homes:homes,other:other,g:g,all:n.all,lot:n.lot};
}
/* a closed shape that parking can be laid out in: [[x, z], ...] */
function bimPkRing(o){
  var q,P;
  if(!o||o.t!=='sketch'||o.closed===false||!o.pts||o.pts.length<3)return null;
  q=bimObjOffset(o);P=bimFlattenSketch(o,0.05);
  return P&&P.length>2?P.map(function(p){return [p[0]+q[0],p[1]+q[2]];}):null;
}
/* the outlines that stand in the way at height y: every solid from the ground to where a car drives under, and the other closed shapes */
function bimPkBlocks(y,area,own){
  var made=A3D.objs.some(function(o){return !!o.made;}),shape='',most=Math.abs(bimPolyArea(area))/2,out=[],loose=[];
  A3D.objs.forEach(function(o){
    var b,m,q,P;
    if(o.way){o.way.rings.forEach(function(q){out.push(q);});return;}   /* __acad3dV397: a new road is not parked on */
    if(o.parking||o.context||o.envelope||o.asset||o.id===own||!bimLayerShown(o)&&!o.made)return;
    if(o.t==='sketch'){
      P=bimPkRing(o);
      if(P&&Math.abs(bimPolyArea(P))>1&&Math.abs(bimPolyArea(P))<most){out.push(P);shape=shape||o.name||'one of them';}
      return;
    }
    if(o.bim&&o.bim.building&&made||!meshOf(o))return;
    b=objBBox(o);
    if(b.mn[1]>y+BIM_PK_UNDER||b.mx[1]<y+0.3)return;
    if(bimMnIs(o)){
      [Math.max(y,b.mn[1])+0.05,Math.min(y+BIM_PK_UNDER,b.mx[1])-0.05].forEach(function(h){bimMnLoops(o,h).forEach(function(l){out.push(l);});});
      return;
    }
    m=meshOf(o);q=bimObjOffset(o);
    P=bimBldHull(m.v.map(function(v){return [v[0]+q[0],v[2]+q[2]];}));
    if(P.length>2)loose.push(P);
  });
  if(loose.length>40)loose=[bimBldHull([].concat.apply([],loose))];   /* a whole building of parts: the ground it covers */
  return {holes:bimPkFew(out.concat(loose)),shape:shape};
}
/* each outline once */
function bimPkFew(L){
  var seen={};
  return L.filter(function(P){var k=P.map(function(p){return Math.round(p[0]*20)+','+Math.round(p[1]*20);}).sort().join('|');if(seen[k])return false;seen[k]=1;return true;});
}
/* everything a plan is worked out from, and one string for it; null when there is no lot and no shape */
function bimPkGround(){
  var P=bimZnProperty(),z=bimZn(),G=P?bimZnLegs(P,z.frontLeg,z.legRoles):null,set=bimPkSet(),own=set.area?objById(set.area):null,area=bimPkRing(own),S,n=bimPkAsk(),fronts=[],y,c,t=0;
  if(!area&&!G)return null;
  y=P?(P.y||0)+bimObjOffset(P)[1]:(own.y||0)+bimObjOffset(own)[1];
  if(G)G.legs.forEach(function(l){if(l.role==='front')fronts.push([l.a,l.b]);});
  if(area){
    S=area.map(function(p,i){return [p,area[(i+1)%area.length]];});
    c=S.filter(function(s){return fronts.some(function(f){return s.every(function(p){return bimPkFar(p,f)<1;});});});
    fronts=c.length?c:S;
  }else area=G.ring;
  c=bimPkBlocks(y,area,own&&own.id);
  S={area:area,holes:c.holes,shape:c.shape,fronts:fronts,clear:BIM_PK.clear,o:bimPkOpts(),y:y,need:set.most?0:n.lot,ask:n};
  S.grown=[].concat.apply([],S.holes.map(function(h){return bimPkGrow(h,BIM_PK.clear);}));
  c=[0,0];
  S.holes.forEach(function(h){var a=Math.abs(bimPolyArea(h)),m=bimPkMid(h);c[0]+=m[0]*a;c[1]+=m[1]*a;t+=a;});
  S.at=t?[c[0]/t,c[1]/t]:bimPkMid(area);
  S.sig=JSON.stringify([S.area,S.holes,S.fronts,S.o,S.y,S.need],function(k,v){return typeof v==='number'?Math.round(v*1000)/1000+0:v;});
  return S;
}
function bimPkMid(P){return [P.reduce(function(s,p){return s+p[0];},0)/P.length,P.reduce(function(s,p){return s+p[1];},0)/P.length];}
function bimPkFar(p,f){
  var x=f[1][0]-f[0][0],y=f[1][1]-f[0][1],k=Math.max(0,Math.min(1,((p[0]-f[0][0])*x+(p[1]-f[0][1])*y)/(x*x+y*y||1)));
  x=f[0][0]+x*k-p[0];y=f[0][1]+y*k-p[1];
  return Math.sqrt(x*x+y*y);
}
/* once for each state of the project */
function bimPkNow(){
  var D=A3D_PK;
  if(D.rev!==A3D_REV||D.objs!==A3D.objs){D.now=bimPkGround();D.rev=A3D_REV;D.objs=A3D.objs;}
  return D.now;
}
/* ---- laying it out ---- */
/* the plan for S, a little at a time so the page never stops: a promise of what to draw, null when nothing fits, false when another began */
function bimPkWork(S){
  var run=++A3D_PK.run,best=null,T=bimPkTries(S),i=0;
  return bimPkEngine().then(function(lay){
    return new Promise(function(res,rej){
      (function on(){
        var t=Date.now(),r;
        try{
          if(run!==A3D_PK.run){res(false);return;}
          while(i<T.length&&Date.now()-t<20){r=bimPkTry(lay,S,T[i++]);if(bimPkBetter(r,best,S.need))best=r;}
          if(i<T.length){setTimeout(on,0);return;}
          res(best?bimPkDraw(S,bimPkFinish(lay,S,best,S.need)):null);
        }catch(e){rej(e);}
      })();
    });
  });
}
function bimPkMesh(L,y,h){
  var v=[],f=[];
  L.forEach(function(P){
    var m=padMesh(sketchCCW(P),y,h),n=v.length;
    m.v.forEach(function(p){v.push(p.map(function(x){return Math.round(x*1000)/1000;}));});
    m.f.forEach(function(q){f.push(q.map(function(k){return k+n;}));});
  });
  return {v:v,f:f,fe:[]};   /* fe: no edge is drawn over it */
}
function bimPkStroke(s){
  var x=s[1][0]-s[0][0],y=s[1][1]-s[0][1],l=Math.sqrt(x*x+y*y)||1,a=-y/l*0.05,b=x/l*0.05;
  return [[s[0][0]+a,s[0][1]+b],[s[0][0]-a,s[0][1]-b],[s[1][0]-a,s[1][1]-b],[s[1][0]+a,s[1][1]+b]];
}
function bimPkClear(){A3D.objs=A3D.objs.filter(function(o){return !o.parking||o.parking==='way';});}
/* N drawn in place of what was there; the parts keep their ids */
function bimPkPut(S,N){
  var had={},set=bimPkSet(),ly=bimLayerByName('Parking'),fresh=!ly,G={pave:N.pave,acc:N.spaces.filter(function(s){return s.k!=='standard';}).map(function(s){return s.p;}).concat(N.hatch),line:bimPkLines(N).map(bimPkStroke),island:N.islands};
  A3D.objs.forEach(function(o){if(o.parking)had[o.parking]=o.id;});
  if(fresh){ly=bimLayerNew({name:'Parking',color:'#8d9298'});if(ly)ly.locked=true;}   /* a press goes through to the lot */
  bimPkClear();
  BIM_PK_DRAW.forEach(function(d){
    var o;
    if(!G[d[0]].length)return;
    o={id:had[d[0]]||'a3d-'+Date.now().toString(36)+'-'+(A3D.seq++),t:'solid',name:d[0]==='pave'?'Parking':'Parking, '+d[1],pos:[0,0,0],mesh:bimPkMesh(G[d[0]],S.y+d[3],d[4]),col:d[2],
      layer:ly?ly.id:A3D.activeLayer,locked:true,bim:{type:d[1]},parking:d[0]};
    if(d[0]==='pave')o.park={us:S.o.us,set:set,n:N.n,acc:N.acc,van:N.van,short:N.short,ways:N.ways,area:Math.round(N.area),sig:S.sig,rings:N.pave.map(function(P){return P.map(function(p){return [Math.round(p[0]*1000)/1000,Math.round(p[1]*1000)/1000];});})};
    A3D.objs.push(o);
  });
}
function bimPkShow(){
  refreshTree();refreshLayers();refreshProps();paint();bimPbDraw();
  bimPbRedo('a3d-pkp',bimPkCardHtml);   /* __acad3dV397: where it stands, a field in hand or not */
}
function bimPkFail(e){
  A3D_PK.busy=false;
  console.warn('[BIM] The parking could not be laid out',e);
  A3D_PK.why='The parking engine could not be loaded: it needs the app\'s web address, or the internet';
  return A3D_PK.why;
}
/* pressed: a promise of true when something was laid out */
function bimPkLay(){
  var S,D=A3D_PK,o=objById(A3D.sel),had=bimPkRec();
  if(!had&&bimPkRing(o)&&!o.areaType)D.set={w:D.set.w,l:D.set.l,aisle:D.set.aisle,edge:D.set.edge,acc:D.set.acc,most:D.set.most,area:o.id};
  D.rev=-1;S=bimPkNow();
  if(!S){a3dToast('Draw the lot first, or choose a closed shape to park in');return Promise.resolve(false);}
  D.busy=true;D.why='';bimPkShow();
  return bimPkWork(S).then(function(N){
    if(N===false)return false;
    D.busy=false;
    if(!N){
      if(!had)D.set={w:D.set.w,l:D.set.l,aisle:D.set.aisle,edge:D.set.edge,acc:D.set.acc,most:D.set.most};
      a3dToast('No parking fits: a row and its aisle need '+bimUnLenOr(S.o.l+S.o.aisle,bimDispNum(S.o.l+S.o.aisle,1)+' m')+' of open ground, and a way in from the street'+(S.shape?'. The shapes drawn on the lot are kept clear, such as '+S.shape+': choose one to park in it':''));bimPkShow();return false;
    }
    pushUndo();bimPkHeld(function(){bimPkPut(S,N);});
    saveSoon();bimPkShow();
    a3dToast(bimPkSay(N.n,S.ask.all,S.ask.g));
    return true;
  }).then(null,function(e){a3dToast(bimPkFail(e));bimPkShow();return false;});
}
/* V399: laid out with these settings (set) and these numbers asked for (per: the zoning record's own), in one undo step: a promise of
   {n, asked, in_building, acc} or {error}. When it cannot be, everything is as it was */
function bimPkLayWith(set,per){
  var D=A3D_PK,r=bimPkRec(),was=D.set,snap,mark,S,s={},k,x;
  if(D.busy)return Promise.resolve({error:'The parking is being laid out already.'});
  snap=bimSnapshotState();pushUndo();mark=UNDO_STACK[UNDO_STACK.length-1];
  function back(why){
    D.busy=false;
    if(UNDO_STACK[UNDO_STACK.length-1]===mark){UNDO_STACK.pop();bimRestoreState(snap);D.set=was;saveSoon();}
    D.rev=-1;bimPkShow();
    return {error:why};
  }
  D.busy=true;D.tried='';D.why='';
  bimPkHeld(function(){
    for(k in per)bimZnSet(k,per[k]);
    for(k in bimPkSet())s[k]=bimPkSet()[k];
    for(k in set)if(set[k]===false)delete s[k];else s[k]=set[k];
    if(r){x={};for(k in r.park)x[k]=r.park[k];x.set=s;r.park=x;}else D.set=s;
  });
  D.rev=-1;S=bimPkNow();
  if(!S)return Promise.resolve(back('There is no lot to park on.'));
  return bimPkWork(S).then(function(N){
    if(N===false)return back('The project changed meanwhile.');
    if(!N)return back('No parking fits: a row and its aisle need '+bimUnLenOr(S.o.l+S.o.aisle,bimDispNum(S.o.l+S.o.aisle,1)+' m')+' of open ground, and a way in from the street.');
    if(UNDO_STACK[UNDO_STACK.length-1]!==mark)pushUndo();
    bimPkHeld(function(){bimPkPut(S,N);});
    D.busy=false;saveSoon();bimPkShow();
    return {n:N.n,asked:S.ask.all,in_building:S.ask.g,acc:bimPkRec().park.acc};
  }).then(null,function(e){return back(bimPkFail(e)+'.');});
}
function bimPkHeld(f){var was=undoSuspend;setUndoSuspend(true);try{f();}finally{setUndoSuspend(was);}}
/* the design changed: the parking is laid out again, as part of the same undo step. Called by the path, never while a pointer is down */
function bimPkFollow(){
  var D=A3D_PK,r,S;
  if(D.busy)return;
  r=bimPkRec();
  if(!r)return;
  S=bimPkNow();
  if(!S||S.sig===r.park.sig||S.sig===D.tried)return;
  D.busy=true;D.tried=S.sig;
  bimPkWork(S).then(function(N){
    D.busy=false;
    if(N===false||A3D_PA.down||bimPkRec()!==r||bimPkNow()!==S){D.tried='';return;}   /* changed again meanwhile: the next look sees it */
    D.why='';
    bimPkHeld(function(){if(N)bimPkPut(S,N);else{D.set=r.park.set||{};bimPkClear();}});
    saveSoon();bimPkShow();
    if(!N)a3dToast('The parking no longer fits and was taken out. Undo brings it back');
  }).then(null,function(e){a3dToast(bimPkFail(e));bimPkShow();});
}
function bimPkOut(){
  var r=bimPkRec();
  A3D_PK.run++;A3D_PK.busy=false;
  if(!A3D.objs.some(function(o){return !!o.parking&&o.parking!=='way';}))return false;
  if(r)A3D_PK.set=r.park.set||{};
  pushUndo();bimPkClear();saveSoon();bimPkShow();
  return true;
}
/* a setting: kept with the parking, in one undo step, and laid out again by bimPkFollow */
function bimPkPutSet(k,v){
  var r=bimPkRec(),s={},x;
  for(x in bimPkSet())s[x]=bimPkSet()[x];
  if(v===null||v===undefined||v===false)delete s[k];else s[k]=v;
  A3D_PK.tried='';
  if(!r){A3D_PK.set=s;A3D_PK.rev=-1;bimPkShow();return true;}
  pushUndo();
  x={};Object.keys(r.park).forEach(function(q){x[q]=r.park[q];});x.set=s;r.park=x;
  saveSoon();bimPkShow();bimPkFollow();
  return true;
}
var BIM_PK_LIM={w:[2,5],l:[3.5,12],aisle:[3,15],edge:[0,30],acc:[0,500]};
/* a field of the card */
function bimPkField(t){
  var k=t.getAttribute('data-pk'),v,L=BIM_PK_LIM[k];
  if(k==='most')return bimPkPutSet('most',t.value==='most');
  if(k==='park'||k==='per'){
    v=parseFloat(String(t.value).replace(',','.'));
    if(k==='per'&&bimUnFeet())v=v/0.9290304;   /* for each 1,000 square feet */
    A3D_PK.tried='';
    v=bimZnSet(k==='per'?'parkNon':'park',isFinite(v)?Math.round(v*1e4)/1e4:0);
    bimPkShow();
    return v;
  }
  v=String(t.value).trim()===''?null:k==='acc'?Math.round(Number(t.value)):bimUnGet(t);
  if(v!==null&&!(v>=L[0]&&v<=L[1])){
    a3dToast(k==='acc'?'From 0 to 500 accessible spaces, or nothing for the rule':'From '+bimUnLenOr(L[0],L[0]+' m')+' to '+bimUnLenOr(L[1],L[1]+' m'));
    t.value=t.defaultValue;return false;
  }
  return bimPkPutSet(k,v);
}
/* a frame of the design, {x0, x1, y0, y1, z0, z1}, with its parking */
function bimPkWide(b){
  var r=bimPkRec();
  if(!b||!r)return b;
  r.park.rings.forEach(function(P){P.forEach(function(p){b.x0=Math.min(b.x0,p[0]);b.x1=Math.max(b.x1,p[0]);b.z0=Math.min(b.z0,p[1]);b.z1=Math.max(b.z1,p[1]);});});
  return b;
}
/* ---- the card ---- */
/* {n, acc, g} for the design's numbers: on the lot and in the building; null when no parking was laid out */
function bimPkCount(){var r=bimPkRec();return r?r.park.n+bimPkAsk().g:null;}
function bimPkCardHtml(){
  var D=A3D_PK,r=bimPkRec(),S=r||bimZnProperty()||bimPkRing(objById(A3D.sel))?bimPkNow():null,h,n,o,z,p;
  function b(a,t,pri){return '<button type="button" class="a3d-btn'+(pri?' a3d-btn-pri':'')+'" data-paact="pk:'+a+'">'+t+'</button>';}
  function f(k,t,i){return '<label><span>'+t+'</span>'+i+'</label>';}
  function num(k,v){return '<input type="text" inputmode="decimal" autocomplete="off" data-pk="'+k+'" value="'+bimEsc(v)+'">';}
  if(!r&&!S&&!bimPkRing(objById(A3D.sel)))return '';
  h='<div class="a3d-dc a3d-pkc a3d-pkp"><b>Parking</b>';n=S?S.ask:bimPkAsk();
  if(D.busy)h+='<p aria-live="polite">Laying it out...</p>';
  else if(r){
    p=r.park;
    h+='<p>'+bimPkSay(p.n,n.all,n.g)+'.</p><p>'+(p.acc===0?'None of them accessible':p.acc+' of them accessible'+(p.van?', '+p.van+' with room for a van':''))+(p.short?', '+p.short+' more should be':'')+'. '+bimUnAreaOr(p.area,bimLvGroup(bimDispNum(p.area,0))+' m\u00b2')+' of paving, '+
      p.ways+(p.ways===1?' way':' ways')+' in from the street.</p>'+(D.why?'<p>Out of date. '+bimEsc(D.why)+'.</p>':'');
  }else h+='<p>'+(n.lot?n.lot+(n.lot===1?' space is':' spaces are')+' needed on the lot. ':'')+'Laid out round the buildings, and again when they change.</p>';
  h+='<div class="a3d-pacb">'+(r?(D.why?b('lay','Lay it out again',true):'')+b('out','Take it out'):b('lay','Lay out parking'))+b('set',D.open?'Less':'Settings')+'</div>';
  if(!D.open||!S)return h+'</div>';
  o=S.o;z=bimZn();p=bimPkSet();
  h+=f('park','Spaces a home',num('park',bimDispNum(z.park,2)))+f('per','Spaces for '+(bimUnFeet()?'1,000 ft\u00b2':'100 m\u00b2')+' of other floor',num('per',bimDispNum(bimUnFeet()?z.parkNon*0.9290304:z.parkNon,2)))+
    f('most','How many','<select data-pk="most"><option value="need">As needed</option><option value="most"'+(p.most?' selected':'')+'>All that fit</option></select>')+
    f('w',bimLenLabel('Space, width'),bimUnField('data-pk="w"',o.w))+f('l',bimLenLabel('Space, length'),bimUnField('data-pk="l"',o.l))+f('aisle',bimLenLabel('Aisle'),bimUnField('data-pk="aisle"',o.aisle))+
    f('edge',bimLenLabel('Kept clear at the edges'),bimUnField('data-pk="edge"',o.edge))+f('acc','Accessible spaces','<input type="text" inputmode="numeric" autocomplete="off" data-pk="acc" placeholder="by the rule" value="'+(o.acc===null?'':o.acc)+'">')+
    '<small>The spaces asked for are your numbers, not the city\'s rule. Accessible spaces follow the United States\' (2010 ADA Standards, 208.2) unless you type a number: elsewhere, check the local one. A layout to study, flat on the lot; grading and angled rows are in Civil.</small>';
  return h+'</div>';
}
function bimPkAct(a){
  if(a==='set'){A3D_PK.open=!A3D_PK.open;return bimPbRedo('a3d-pkp',bimPkCardHtml);}
  if(a==='out')return bimPkOut();
  return bimPkLay();
}
/* the command: laid out, and the card that says what came of it */
function bimPkStart(){
  if(bimPkRec()){bimPbOpen(document.querySelector('#a3d-path [data-pa="mass"]')?'mass':'all');return Promise.resolve(true);}
  return bimPkLay().then(function(ok){
    if(ok){bimCdSee(A3D.objs.filter(function(o){return !!o.park;}).map(function(o){return o.id;}));bimPbOpen(document.querySelector('#a3d-path [data-pa="mass"]')?'mass':'all');}
    return ok;
  });
}
export {
  A3D_PK, bimPkAct, bimPkAsk, bimPkCardHtml, bimPkCount, bimPkField, bimPkFollow, bimPkLay, bimPkLayWith,
  bimPkOut, bimPkPutSet, bimPkRec, bimPkSet, bimPkStart, bimPkWide
};
