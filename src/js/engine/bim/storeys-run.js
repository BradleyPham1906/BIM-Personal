import { A3D } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { bimObjOffset, pushUndo, setUndoSuspend, undoSuspend } from '../drawing/plan-mode-sketch.js';
import { bimSyncActiveGlobal, refreshLevels } from './levels-walls-floors.js';
import { bimObjectsOnLevel, bimShiftLevelContents, removeLevel } from './level-datum.js';
import { addBuilding, setActiveBuilding } from './building-site-hierarchy.js';
import { bimIsLocked } from './import-compliance.js';
import { bimFileAsk } from '../io/file-save.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispLen, bimDispNum } from '../properties/palette.js';
import {
  bimUnAreaOr, bimUnFeet, bimUnField, bimUnGet, bimUnLenOr, bimUnNice
} from '../properties/units-project.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimMnList, bimMnOf, bimMnSet } from '../site-tools/mass-numbers-run.js';
import { bimBldLevels } from './bim-model.js';
import { paint } from '../map/terrain-3d.js';
import { bimOmShow } from '../editing/object-menu-run.js';
import { delSelection } from '../editing/selection-tools.js';
import { bimFcCopy, bimTwBuild, bimTwKind, bimTwSeal } from '../editing/floor-copy.js';
import { bimPropagateFrom } from './region-dependents.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshHud } from './region-regenerate.js';
import { bimLevelAreas, bimLevelById } from '../views/schedules.js';
import { bimActivateView, bimObjectLevelId } from '../views/saved-views.js';
import { BIM_ST, bimStAt, bimStFaint, bimStMore, bimStMoves, bimStNext, bimStOf } from './storeys.js';
import { A3D_SP, bimSpLevel, bimSpOpen } from './storey-plan.js';
import { bimBrowserToggle } from '../ui/project-browser.js';
import { bimLlHead, bimLlOn, bimLlOpen, bimLlQ } from '../ui/left-list-run.js';
import { bimLvGroup } from '../sheets/live-text.js';
import { bimDvHeld } from '../sheets/design-views.js';
import { refreshTree } from '../sheets/presentation-panel.js';

/* storeys-run.js -- V391: the storeys list at the top of the left panel. The storeys of the project's building, of a mass, or of the building made in
   BIM, highest first: a press opens a storey's plan, + and - add and take away, a height typed moves the storeys over it, the eye shows a storey under
   the plan. Its arithmetic is bim/storeys.js; what a plan shows is bim/storey-plan.js; copying is editing/floor-copy.js. */
var A3D_ST={pick:'',sel:null,form:null,t:0,n:0,name:''};
var BIM_ST_EYE='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M1.8 10S4.8 4.6 10 4.6 18.2 10 18.2 10 15.2 15.4 10 15.4 1.8 10 1.8 10Z"/><circle cx="10" cy="10" r="2.6"/></svg>';
function bimStHeld(id){return A3D.objs.some(function(o){return bimSpLevel(o)===id;});}
/* what has storeys here: [{k, t, kind: 'levels' | 'mass' | 'made', id}] */
function bimStWhich(){
  var out=[],made=bimDvHeld()?null:bimBldLevels();
  if(made&&made.length)out.push({k:'made',t:'Building in BIM',kind:'made'});
  bimMnList().slice(0,60).forEach(function(o){if(!(o.made&&made&&made.length))out.push({k:'m:'+o.id,t:o.name,kind:'mass',id:o.id});});
  A3D.buildings.forEach(function(b){
    var S=bimStOf(A3D.levels,b.id),w={k:'b:'+b.id,t:b.name,kind:'levels',id:b.id};
    if(!S.length)return;
    if(S.some(function(l){return bimStHeld(l.id);}))out.unshift(w);else out.push(w);   /* one with nothing on it comes last */
  });
  return out;
}
function bimStNow(L){
  var T=A3D_ST,m;
  if(A3D.sel!==T.sel){T.sel=A3D.sel;m='m:'+A3D.sel;if(L.some(function(w){return w.k===m;}))T.pick=m;}
  m=L.filter(function(w){return w.k===T.pick;})[0];
  return m||L[0]||null;
}
/* its storeys, highest first: {name, elev, h, area, lv: the level at that height, set: can its height be typed} */
function bimStRows(w){
  var out=[],o,M,i,at;
  function lv(y,h){var l=bimStAt(A3D.levels,A3D.activeBuilding,y,Math.min(0.3,h/3));return l?l.id:null;}
  if(!w)return out;
  if(w.kind==='levels')bimStOf(A3D.levels,w.id).forEach(function(l){
    var a=bimLevelAreas(l.id);
    out.push({name:l.name,elev:l.elev,h:l.height,area:a.gross>0?a.gross:a.net>0?a.net:0,lv:l.id,set:true});
  });
  else if(w.kind==='made')bimBldLevels().forEach(function(l){out.push({name:l.name||'',elev:l.elev,h:l.h>0?l.h:3,area:l.gross||0,lv:lv(l.elev,l.h>0?l.h:3)});});
  else{
    o=objById(w.id);M=bimMnOf(o);
    for(i=0;i<M.n;i++){at=M.y0+i*M.ftf;out.push({name:(bimStAt(A3D.levels,A3D.activeBuilding,at,Math.min(0.3,M.ftf/3))||{name:'Level '+i}).name,elev:at,h:Math.round(Math.min(M.ftf,M.y1-at)*1e6)/1e6,area:M.m.floors[i]?M.m.floors[i].gba||0:0,lv:lv(at,M.ftf)});}
  }
  return out.sort(function(a,b){return b.elev-a.elev;});
}
function bimStAreaText(a){return a>0?bimUnAreaOr(a,bimLvGroup(bimDispNum(a,0))+' m\u00b2'):'';}
/* __acad3dV406: to the inch in the list; the whole figure is the field's own, and its title */
function bimStInch(m){return bimUnFeet()?bimDispLen(Math.round(m/0.0254)*0.0254):bimDispNum(m,2)+' m';}
function bimStField(ll,attrs,m){var h=bimUnField(attrs,m);return ll&&bimUnFeet()?h.replace(/ value="[^"]*">$/,' value="'+bimEsc(bimStInch(m))+'">'):h;}
function bimStHtml(){
  var L=bimStWhich(),w=bimStNow(L),R=bimStRows(w),P=bimSpOpen(),F=P?bimStFaint(A3D.levels,P.id,A3D_SP.eyes):{},T=A3D_ST,h,mass=w&&w.kind==='mass',fix=w&&w.kind==='made',ll=bimLlOn(),q=ll?bimLlQ():'',bt;
  if(q&&!R.some(function(r){return String(r.name).toLowerCase().indexOf(q)>=0;}))return '';   /* __acad3dV406 */
  bt='<button type="button" class="a3d-palbtn" data-st="less" title="'+(fix?'Changed in BIM':'Take away the top storey')+'" aria-label="Take away the top storey"'+(fix?' disabled':'')+'>\u2212</button>'+
    '<button type="button" class="a3d-palbtn" data-st="more" title="'+(fix?'Changed in BIM':mass?'One storey more':'Add storeys')+'" aria-label="Add storeys"'+(fix?' disabled':'')+(T.form?' aria-expanded="true"':'')+'>+</button>';
  h=ll?bimLlHead('storeys','Storeys',R.length,(L.length?'<select id="a3d-st-which" aria-label="Which building">'+L.map(function(x){return '<option value="'+bimEsc(x.k)+'"'+(x===w?' selected':'')+'>'+bimEsc(x.t)+'</option>';}).join('')+'<option value="new">New building</option></select>':'')+bt):'<div class="a3d-palhd a3d-st-hd"><span>Storeys</span>'+
    (L.length>1?'<select id="a3d-st-which" aria-label="Which building">'+L.map(function(x){return '<option value="'+bimEsc(x.k)+'"'+(x===w?' selected':'')+'>'+bimEsc(x.t)+'</option>';}).join('')+'</select>':'')+
    '<span class="a3d-palbtns">'+bt+'</span></div>';
  if(ll&&!bimLlOpen('storeys')&&!T.form)return h;
  if(T.form&&!mass&&!fix)h+='<div class="a3d-st-form"><label>How many <input type="number" id="a3d-st-n" min="1" max="60" step="1" value="1"></label><label>Height '+bimUnField('id="a3d-st-h"',T.n||bimUnNice(3))+'</label>'+
    '<label>Where <select id="a3d-st-w"><option value="up">On top</option><option value="down">Basement</option></select></label>'+
    '<span><button type="button" class="a3d-palbtn" data-st="shut">Cancel</button> <button type="button" class="a3d-palbtn pri" data-st="add">Add</button></span></div>';
  h+='<div class="a3d-st-rows">'+R.map(function(r,i){
    if(q&&String(r.name).toLowerCase().indexOf(q)<0)return '';
    var on=!!P&&r.lv===P.id,eye=r.lv&&F[r.lv];
    return '<div class="a3d-st-row'+(on?' on':'')+'" data-sti="'+i+'">'+
      (T.name&&T.name===r.lv?'<input type="text" class="a3d-st-name" id="a3d-st-nm" maxlength="40" value="'+bimEsc(r.name)+'" aria-label="Name of the storey">':
        '<button type="button" class="a3d-st-go" data-st="go"'+(on?' aria-current="true"':'')+' title="Open its plan"><b>'+bimEsc(r.name||'Storey')+'</b><small>'+bimStAreaText(r.area)+'</small></button>')+
      (r.set?bimStField(ll,'class="a3d-st-h" data-sth="'+bimEsc(r.lv)+'" aria-label="Height of '+bimEsc(r.name)+'" title="Height, floor to floor'+(ll?': '+bimEsc(bimDispLen(r.h)):'')+'"',r.h):
        '<span class="a3d-st-h" title="'+(mass?'Every storey of a mass has the height its use gives':'Its height is changed in BIM')+'">'+(ll?bimStInch(r.h):bimUnLenOr(r.h,bimDispNum(r.h,2)+' m'))+'</span>')+
      (P&&r.lv&&!on?'<button type="button" class="a3d-st-i'+(eye?' lit':'')+'" data-st="eye" aria-pressed="'+!!eye+'" title="Show it under this plan" aria-label="Show '+bimEsc(r.name)+' under this plan">'+BIM_ST_EYE+'</button>':'')+
      '<button type="button" class="a3d-st-i" data-st="menu" title="More" aria-label="More for '+bimEsc(r.name)+'">\u22ef</button></div>';
  }).join('')+'</div>';
  if(P)h+='<div class="a3d-st-ft"><label><input type="checkbox" id="a3d-st-only"'+(A3D_SP.only?' checked':'')+'> Only this storey</label><button type="button" class="a3d-palbtn" data-st="three">Back to 3D</button></div>';
  return h;
}
function bimStDraw(){
  var b=document.getElementById('a3d-storeys'),h,a,s;
  if(!b||!A3D.on)return;
  try{h=bimStHtml();}catch(e){console.warn('[BIM] The storeys could not be listed',e);return;}
  if(b._h===h)return;
  a=document.activeElement;
  if(a&&b.contains(a)&&/^(INPUT|SELECT)$/.test(a.tagName)&&a.id!=='a3d-st-which'&&a.id!=='a3d-st-only'&&a.value!==a.defaultValue&&A3D_ST.form)return;   /* being typed in */
  s=b.querySelector('.a3d-st-rows');s=s?s.scrollTop:0;
  b._h=h;b.innerHTML=h;
  if(b.querySelector('.a3d-st-rows'))b.querySelector('.a3d-st-rows').scrollTop=s;
}
/* asked for by every refresh of Properties and the browser: once for a run of them */
function bimStSoon(){if(A3D_ST.t||typeof setTimeout!=='function')return;A3D_ST.t=setTimeout(function(){A3D_ST.t=0;bimStDraw();},40);}
/* ---- changes ---- */
/* levels put in a building: M from bimStMore. They are returned */
function bimStMake(M,b){
  return M.map(function(m){
    var l={id:'lvl-'+Date.now().toString(36)+'-'+(A3D.seq++),name:m.name,elev:Math.round(m.elev*1e6)/1e6,height:m.height,buildingId:b};
    A3D.levels.push(l);
    return l;
  });
}
function bimStAll(){A3D.meshes={};bimSyncActiveGlobal();refreshTree();refreshLevels();refreshHud();refreshProps();paint();saveSoon();bimStSoon();}
function bimStAdd(b,n,h,down){
  var M,S;
  n=Math.round(Number(n));
  if(!(n>=1&&n<=60)){a3dToast('From 1 to 60 storeys at a time');return false;}
  if(!(h>=BIM_ST.low&&h<=BIM_ST.high)){a3dToast('A storey is from '+bimUnLenOr(BIM_ST.low,BIM_ST.low+' m')+' to '+bimUnLenOr(BIM_ST.high,BIM_ST.high+' m')+' high');return false;}
  pushUndo();
  M=bimStMake(bimStMore(A3D.levels,b,n,h,down),b);S=M.length;
  A3D_ST.n=h;A3D_ST.form=null;
  bimStAll();
  a3dToast(S===1?M[0].name+' added':S+' storeys added, '+M[0].name+' to '+M[S-1].name);
  return true;
}
/* a storey's height: its walls and columns that filled it fill it still, and the storeys over it move */
function bimStHeight(id,h){
  var l=bimLevelById(id),D,was,held,k;
  if(!l||!(h>=BIM_ST.low&&h<=BIM_ST.high)){a3dToast('A storey is from '+bimUnLenOr(BIM_ST.low,BIM_ST.low+' m')+' to '+bimUnLenOr(BIM_ST.high,BIM_ST.high+' m')+' high');bimStForce();return false;}
  if(Math.abs(l.height-h)<1e-6)return true;
  D=bimStMoves(A3D.levels,id,h);was=l.height;
  pushUndo();held=undoSuspend;setUndoSuspend(true);
  try{
    l.height=h;
    bimObjectsOnLevel(id).forEach(function(o){
      var b=o.bim;
      if(!b||bimIsLocked(o)||!bimTwKind(o)||Math.abs(b.height-was)>0.01)return;
      b.height=h;bimTwBuild(o);bimPropagateFrom([o.id],'rebuild');
    });
    for(k in D){bimLevelById(k).elev=Math.round((bimLevelById(k).elev+D[k])*1e6)/1e6;bimShiftLevelContents(k,D[k]);bimStSketches(k,D[k]);}
    A3D.objs.forEach(function(o){if(o.twin&&o.twin.id===o.id&&o.t!=='opening')bimTwSeal(o);});
  }finally{setUndoSuspend(held);}
  bimStAll();
  k=Object.keys(D).length;
  a3dToast(l.name+' is '+bimUnLenOr(h,bimDispNum(h,2)+' m')+' high'+(k?'. '+k+(k===1?' storey':' storeys')+' moved with it':''));
  return true;
}
/* what is drawn on a storey says no storey, only its height: it moves with it */
function bimStSketches(id,d){
  var l=bimLevelById(id),y=l.elev-d;
  A3D.objs.forEach(function(o){
    if(o.context||bimObjectLevelId(o)||(o.t!=='sketch'&&o.t!=='hatch')||Math.abs((o.y||0)+bimObjOffset(o)[1]-y)>0.05)return;
    o.y=(o.y||0)+d;
  });
}
function bimStDrop(id,all){
  var l=bimLevelById(id),held,sel;
  pushUndo();held=undoSuspend;setUndoSuspend(true);
  try{
    if(all){
      sel=A3D.objs.filter(function(o){return bimSpLevel(o)===id;}).map(function(o){return o.id;});
      A3D.objs.forEach(function(o){if(sel.indexOf(o.id)>=0)o.locked=false;});
      A3D.selSet=sel;A3D.sel=sel[0]||null;
      if(sel.length)delSelection();
    }
    removeLevel(id);
  }finally{setUndoSuspend(held);}
  A3D.sel=null;A3D.sel2=null;A3D.selSet=[];
  bimStAll();
  a3dToast(l.name+' taken away'+(all?' with what was on it':''));
}
function bimStLess(b,id){
  var S=bimStOf(A3D.levels,b),l=id?bimLevelById(id):S[S.length-1],n;
  if(S.length<2){a3dToast('One storey must stay');return Promise.resolve(false);}
  n=A3D.objs.filter(function(o){return bimSpLevel(o)===l.id;}).length;
  if(!n){bimStDrop(l.id,false);return Promise.resolve(true);}
  return new Promise(function(res){
    bimFileAsk('Take '+l.name+' away?','It has '+n+(n===1?' thing':' things')+' on it.',[{k:'all',label:'Delete them too',pri:true},{k:'keep',label:'Keep them on the nearest storey'},{k:'cancel',label:'Cancel'}],function(k){
      if(k==='all'||k==='keep')bimStDrop(l.id,k==='all');
      res(k==='all'||k==='keep');
    });
  });
}
/* ---- the plan ---- */
/* the plan of a level, that storey alone */
function bimStPlan(id){
  if(!bimActivateView('plan',id,{storey:true}))return false;
  bimStSoon();
  return true;
}
/* a row pressed. A mass or a building made in BIM has no level to draw on until its plan is asked for: then its storeys are made levels */
function bimStGo(w,R,r){
  var U=R.slice().reverse(),S,held,b=A3D.activeBuilding,n=0;
  if(!r.lv){
    S=bimStOf(A3D.levels,b);
    pushUndo();held=undoSuspend;setUndoSuspend(true);
    try{
      if(S.length===1&&!bimStHeld(S[0].id)&&Math.abs(S[0].elev-U[0].elev)<0.05)S[0].height=U[0].h;   /* the empty ground floor takes its height */
      U.forEach(function(q){
        if(bimStAt(A3D.levels,b,q.elev,Math.min(0.3,q.h/3)))return;
        var nm=q.elev<-0.01?'Basement':'Level',k=nm==='Level'?0:1,has=function(l){return l.buildingId===b&&l.name===nm+' '+k;};
        while(A3D.levels.some(has))k++;
        bimStMake([{name:nm+' '+k,elev:q.elev,height:q.h}],b);n++;
      });
    }finally{setUndoSuspend(held);}
    S=bimStAt(A3D.levels,b,r.elev,Math.min(0.3,r.h/3));
    r.lv=S?S.id:null;
    if(!r.lv)return false;
  }
  A3D.sel=null;A3D.sel2=null;A3D.selSet=[];A3D_ST.sel=null;
  bimStPlan(r.lv);bimStAll();
  if(n)a3dToast('What you draw now goes on this storey');
  return true;
}
function bimStForce(){var b=document.getElementById('a3d-storeys');if(b)b._h='';bimStDraw();}
function bimStMenu(w,R,r,x,y){
  var M=[{k:'go',t:'Open its plan',off:''}],lv=r.lv,held=lv&&bimStHeld(lv);
  if(w.kind==='levels')M.push({k:'name',t:'Rename',off:''},
    {k:'up',t:'Copy it to the storey above, linked',off:held?'':'Nothing is on it',sep:true},{k:'down',t:'Copy it to the storey below, linked',off:!held?'Nothing is on it':bimStNext(A3D.levels,lv,-1)?'':'No storey below'},
    {k:'one',t:'Copy it above, not linked',off:held?'':'Nothing is on it'},{k:'del',t:'Take it away',off:R.length<2?'One must stay':'',sep:true});
  bimOmShow(r.name||'Storey',M.map(function(m){m.off=m.off||'';return m;}),x,y,function(k){
    var ids;
    if(k==='go')bimStGo(w,R,r);
    else if(k==='name'){A3D_ST.name=lv;bimStForce();ids=document.getElementById('a3d-st-nm');if(ids){ids.focus();ids.select();}}
    else if(k==='del')bimStLess(w.id,lv);
    else{
      ids=A3D.objs.filter(function(o){return bimSpLevel(o)===lv&&o.t!=='opening';}).map(function(o){return o.id;});
      bimFcCopy(ids,k==='down'?-1:1,k!=='one');
    }
  });
}
function bimStPress(ev){
  var t=ev.target.closest&&ev.target.closest('[data-st]'),k=t&&t.getAttribute('data-st'),w,R,r,q;
  if(!t&&ev.target.closest&&ev.target.closest('[data-a3dbgrp]')){bimBrowserToggle('storeys');bimStForce();return;}   /* __acad3dV406 */
  if(!t||t.disabled)return;
  w=bimStNow(bimStWhich());R=bimStRows(w);q=t.closest('[data-sti]');r=q?R[+q.getAttribute('data-sti')]:null;
  if(k==='go'&&r)bimStGo(w,R,r);
  else if(k==='menu'&&r){q=t.getBoundingClientRect();bimStMenu(w,R,r,q.left,q.bottom+2);}
  else if(k==='eye'&&r){q=bimSpOpen();A3D_SP.eyes[r.lv]=!(q&&bimStFaint(A3D.levels,q.id,A3D_SP.eyes)[r.lv]);paint();bimStDraw();}
  else if(k==='three')bimActivateView('3d');
  else if(k==='shut'){A3D_ST.form=null;bimStForce();}
  else if(k==='add')bimStAdd(w.id,document.getElementById('a3d-st-n').value,bimUnGet(document.getElementById('a3d-st-h')),document.getElementById('a3d-st-w').value==='down');
  else if(w&&w.kind==='mass'&&(k==='more'||k==='less')){
    q=bimMnOf(objById(w.id)).n+(k==='more'?1:-1);
    if(bimIsLocked(objById(w.id)))a3dToast(w.t+' is locked');
    else if(q<1)a3dToast('It has one storey');else bimMnSet(w.id,q).then(bimStSoon);
  }else if(w&&k==='more'){A3D_ST.form=A3D_ST.form?null:{};bimStForce();q=document.getElementById('a3d-st-n');if(q){q.focus();q.select();}}
  else if(w&&k==='less')bimStLess(w.id);
}
function bimStChange(ev){
  var t=ev.target,v,l;
  if(t.id==='a3d-st-which'&&t.value==='new'){bimStForce();addBuilding();A3D_ST.pick='b:'+A3D.activeBuilding;bimStForce();}   /* __acad3dV406 */
  else if(t.id==='a3d-st-which'){A3D_ST.pick=t.value;A3D_ST.form=null;l=t.value.split(':');if(l[0]==='b'&&l[1]!==A3D.activeBuilding&&A3D.buildings.some(function(b){return b.id===t.value.slice(2);}))setActiveBuilding(t.value.slice(2));bimStForce();}
  else if(t.id==='a3d-st-only'){A3D_SP.only=t.checked;paint();bimStDraw();}
  else if(t.id==='a3d-st-nm'){
    v=String(t.value).trim();l=bimLevelById(A3D_ST.name);A3D_ST.name='';
    if(l&&v&&v!==l.name){pushUndo();l.name=v;bimStAll();}
    bimStForce();
  }else if(t.hasAttribute('data-sth')){v=bimUnGet(t);bimStHeight(t.getAttribute('data-sth'),v);bimStForce();}
}
function bimStKey(ev){
  var t=ev.target;
  if(ev.key==='Enter'&&/^a3d-st-[nhw]$/.test(t.id)){ev.preventDefault();ev.stopPropagation();var b=document.querySelector('#a3d-storeys [data-st="add"]');if(b)b.click();}
  else if(ev.key==='Enter'&&t.tagName==='INPUT'&&t.type!=='checkbox'){ev.stopPropagation();t.blur();}
  else if(ev.key==='Escape'&&t.tagName==='INPUT'){ev.stopPropagation();A3D_ST.form=null;A3D_ST.name='';t.value=t.defaultValue;t.blur();bimStForce();}
}
function bimStWire(){
  var b=document.getElementById('a3d-storeys');
  if(!b||b._w)return;
  b._w=true;
  b.addEventListener('click',bimStPress);b.addEventListener('change',bimStChange);b.addEventListener('keydown',bimStKey);
  b.addEventListener('focusout',function(ev){if(ev.target.id==='a3d-st-nm'&&A3D_ST.name){A3D_ST.name='';bimStSoon();}});
  b.addEventListener('contextmenu',function(ev){
    var q=ev.target.closest&&ev.target.closest('[data-sti]'),w,R;
    if(!q||/^INPUT$/.test(ev.target.tagName))return;
    ev.preventDefault();w=bimStNow(bimStWhich());R=bimStRows(w);
    bimStMenu(w,R,R[+q.getAttribute('data-sti')],ev.clientX,ev.clientY);
  });
  bimStDraw();
}
export {
  bimStAdd, bimStAll, bimStDrop, bimStForce, bimStHeight, bimStHtml, bimStMake, bimStPlan, bimStSoon,
  bimStWire
};
