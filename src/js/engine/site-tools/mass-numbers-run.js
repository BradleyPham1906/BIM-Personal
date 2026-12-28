import { A3D, SCALE } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { meshOf } from '../core/mesh-primitives.js';
import { UNDO_STACK, bimObjOffset, objBBox, pushUndo } from '../drawing/plan-mode-sketch.js';
import { padMesh, sketchCCW } from '../drawing/drawing-input.js';
import { bimPointInPoly, bimPolyArea } from '../bim/rooms.js';
import { bimFileAsk } from '../io/file-save.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispNum } from '../properties/palette.js';
import { bimUnAreaOr, bimUnLenOr, bimUnNice } from '../properties/units-project.js';
import { bimUsageAssign, bimUsageOptionsHtml } from '../properties/usages.js';
import {
  bimZn, bimZnCalc, bimZnConvex, bimZnHas, bimZnLegs, bimZnPlate, bimZnProperty, bimZnRules
} from '../site-analysis/zoning-envelope.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimMnRoom, bimMnStretch } from './mass-numbers.js';
import { bimFmCut, bimFmFirst } from './first-mass.js';
import { bimTpHeight, bimTpOver } from './start-kinds.js';
import { bimMassShrink } from './massing.js';
import { bimMbSeed } from './mass-building.js';
import { bimCdSee, bimCdUse } from '../map/clear-drawing.js';
import { paint } from '../map/terrain-3d.js';
import { saveSoon } from '../core/objects-save.js';
import {
  bimMassFtf, bimMeshSliceLoops, bimUsageById, bimUsageMeasure, bimUsageTarget, bimUsages
} from '../bim/usages-live-areas.js';
import { bimLvGroup } from '../sheets/live-text.js';
import { bimDvFacts, bimDvMine } from '../sheets/design-views.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { A3D_PA, bimPbDraw, bimPbOpen } from '../ui/path-bar.js';
import { bimSgShow3d } from '../ui/step-go.js';
import { bimCsPick } from '../ui/clean-screen.js';

/* mass-numbers-run.js -- V371 C-10 and C-11 (docs/work-orders/v371/SPEC.md): a mass by its storeys. A minus, a plus and a number in the
   path's Mass card and in Properties; Fill to the limit; Draw a mass on the lot. Storeys are not stored: they are the mass's height over
   its usage's floor to floor, as its areas count them (bim/usages-live-areas.js). What stands on a mass moves with it. One undo step a
   press, one for a run of presses. A mass made into the building is changed the same way, and the path then offers the update. */
var A3D_MN={id:'',t:0,mark:null,ok:'',pick:'',hold:0,held:false,wired:false};
var BIM_MN_MAX=200;
/* ---- the masses ---- */
function bimMnIs(o){return !!o&&!o.context&&!o.envelope&&((bimUsageTarget(o)==='mass'&&bimDvMine(o))||(!!o.made&&!!A3D.bimModel&&!!meshOf(o)));}
function bimMnList(){return A3D.objs.filter(bimMnIs);}
/* a mass measured; one made into the building as if it were not, so its own numbers can be shown */
function bimMnMeasure(o){
  var c={},k;
  if(!o.made)return bimUsageMeasure(o);
  for(k in o)if(k!=='made')c[k]=o[k];
  return bimUsageMeasure(c);
}
/* straight up: every corner of the top over one of the base, and the other way (a cone's are not) */
function bimMnStraight(m){
  var lo=Infinity,hi=-Infinity,B={},T={},k;
  m.v.forEach(function(p){lo=Math.min(lo,p[1]);hi=Math.max(hi,p[1]);});
  m.v.forEach(function(p){(p[1]-lo<=0.001?B:T)[Math.round(p[0]*200)+','+Math.round(p[2]*200)]=1;});
  for(k in B)if(!T[k])return false;
  for(k in T)if(!B[k])return false;
  return !!bimMnStretch(m,1);
}
/* {n, ftf, h, y0, y1, gfa, m, straight} */
function bimMnOf(o){
  var bb=objBBox(o),u=o.usage?bimUsageById(o.usage):null,m=bimMnMeasure(o),h=bb.mx[1]-bb.mn[1];
  return {n:m.levels,ftf:bimMassFtf(o,u),h:h,y0:bb.mn[1],y1:bb.mx[1],gfa:u?m.GFA:m.GBA,m:m,straight:bimMnStraight(o.mesh||meshOf(o))&&(!!o.mesh||!!(o.prm&&o.prm.Height>0))};
}
/* its outlines at a height, where it stands */
function bimMnLoops(o,y){var q=bimObjOffset(o);return bimMeshSliceLoops(o,y).filter(function(l){return l.length>=3;}).map(function(l){return l.map(function(p){return [p[0]+q[0],p[1]+q[2]];});});}
/* do two outlines share ground: a corner or the middle of one in the other, or two sides that cross. Side by side is no */
function bimMnOver(P,Q){
  function side(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
  function cut(a,b,c,d){return side(a,b,c)*side(a,b,d)<-1e-9&&side(c,d,a)*side(c,d,b)<-1e-9;}
  var s=bimMbSeed(P),t=bimMbSeed(Q);
  return !!(s&&bimPointInPoly(s,Q))||!!(t&&bimPointInPoly(t,P))||P.some(function(a,i){var b=P[(i+1)%P.length];return Q.some(function(c,j){return cut(a,b,c,Q[(j+1)%Q.length]);});});
}
/* the masses that stand on o, and on those (up), or that o stands on (down) */
function bimMnStack(o,down){
  var L=bimMnList().map(function(x){return {o:x,b:objBBox(x)};}),out=[],queue=[{o:o,b:objBBox(o)}],c;
  function next(x){
    var gap=down?x.b.mx[1]-c.b.mn[1]:x.b.mn[1]-c.b.mx[1];
    if(x.o===o||out.indexOf(x)>=0||Math.abs(gap)>0.05)return;
    if(bimMnLoops(c.o,down?c.b.mn[1]+0.01:c.b.mx[1]-0.01).some(function(P){return bimMnLoops(x.o,down?x.b.mx[1]-0.01:x.b.mn[1]+0.01).some(function(Q){return bimMnOver(P,Q);});})){out.push(x);queue.push(x);}
  }
  while(queue.length){c=queue.shift();L.forEach(next);}
  return out.map(function(x){return x.o;});
}
/* ---- set ---- */
function bimMnPush(id){
  var R=A3D_MN,top=UNDO_STACK[UNDO_STACK.length-1];
  if(R.id===id&&R.mark!==null&&R.mark===top&&Date.now()-R.t<1500){R.t=Date.now();return;}   /* the same run of presses */
  pushUndo();
  R.id=id;R.t=Date.now();R.mark=UNDO_STACK.length?UNDO_STACK[UNDO_STACK.length-1]:null;
}
function bimMnHeight(o,h){
  var lo=objBBox(o).mn[1],k,p;
  if(o.mesh){o.mesh=bimMnStretch(o.mesh,h);return;}
  p={};for(k in o.prm)p[k]=o.prm[k];
  p.Height=h/SCALE;o.prm=p;
  o.pos=[o.pos[0],o.pos[1]+lo-objBBox(o).mn[1],o.pos[2]];   /* its base stays where it is */
}
function bimMnDone(){
  refreshProps();paint();saveSoon();bimPbDraw();
  if(/^(mass|all)$/.test(A3D_PA.open))bimPbOpen(A3D_PA.open);
}
/* n storeys: a promise of true, or false with the reason said. run: what a run of changes that is one undo step goes by, when not by the mass; sure: what stands on it has
   been said already (V398) */
function bimMnSet(id,n,run,sure){
  var o=objById(id),M,up,key;
  if(!bimMnIs(o))return Promise.resolve(false);
  M=bimMnOf(o);n=Math.round(Number(n));
  if(!M.straight){a3dToast('This shape is not straight up, so its storeys follow its height');return Promise.resolve(false);}
  if(!isFinite(n)||n<1||n>BIM_MN_MAX){a3dToast('From 1 to '+BIM_MN_MAX+' storeys');bimMnDone();return Promise.resolve(false);}
  if(Math.abs(n*M.ftf-M.h)<1e-6)return Promise.resolve(true);
  up=bimMnStack(o,false);key=id+':'+up.map(function(x){return x.id;}).join();
  function go(){
    bimMnPush(run||id);
    bimMnHeight(o,n*M.ftf);
    up.forEach(function(x){x.pos=[x.pos[0],x.pos[1]+n*M.ftf-M.h,x.pos[2]];});
    bimMnDone();
    return true;
  }
  if(sure||up.length<2||A3D_MN.ok===key)return Promise.resolve(go());
  return new Promise(function(res){
    bimFileAsk(up.length+' masses stand on this one','They move up or down with it.',[{k:'yes',label:'Move them with it',pri:true},{k:'cancel',label:'Cancel'}],function(k){
      if(k!=='yes'){bimMnDone();res(false);return;}
      A3D_MN.ok=key;res(go());
    });
  });
}
/* the storeys o can have under the zoning limits: {n, by}, by 'far', 'height', 'storeys' or 'none' */
function bimMnFits(o){
  var M=bimMnOf(o),F=bimDvFacts(),z=bimZnHas()?bimZn():{},up=bimMnStack(o,false),top=M.y1,L=bimMnList(),others,r,seen={},k=0;
  others=L.some(function(x){return !!x.made;})?L.reduce(function(t,x){return x===o?t:t+bimMnOf(x).gfa;},0):Math.max(0,(F.gfa||0)-M.gfa);
  up.forEach(function(x){top=Math.max(top,objBBox(x).mx[1]);});
  r=bimMnRoom({gfa:M.gfa/M.n,ftf:M.ftf,base:M.y0-F.ground+top-M.y1,others:others,gfaMax:F.gfaMax,heightMax:F.heightMax});
  if(z.maxStoreys>0){
    up.concat(bimMnStack(o,true)).forEach(function(x){var q=bimMnOf(x),i,e;for(i=0;i<q.n;i++){e='$'+Math.round((q.y0+i*q.ftf)*2);if(!seen[e]){seen[e]=1;k++;}}});
    if(r.n===null||z.maxStoreys-k<r.n)r={n:Math.max(0,z.maxStoreys-k),by:'storeys'};
  }
  if(r.n!==null&&r.n>BIM_MN_MAX)r={n:BIM_MN_MAX,by:'most'};
  return r;
}
var BIM_MN_BY={far:'the floor area ratio',height:'the height limit',storeys:'the storeys limit',most:'the most a mass can have'};
function bimMnFill(id){
  var o=objById(id),was,r;
  if(!bimMnIs(o))return Promise.resolve(false);
  was=bimMnOf(o);
  if(!was.straight)return bimMnSet(id,1);
  r=bimMnFits(o);
  if(r.n===null){a3dToast('No limit to fill to: give the site a floor area ratio or a height limit');return Promise.resolve(false);}
  if(r.n<1){a3dToast('Not one storey of this mass fits: '+BIM_MN_BY[r.by]+' stops it');return Promise.resolve(false);}
  return bimMnSet(id,r.n).then(function(ok){
    if(ok)a3dToast(r.n+' storey'+(r.n===1?'':'s')+(r.n===was.n?' already':r.n<was.n?', down from '+was.n:'')+': '+BIM_MN_BY[r.by]+' stops it there');
    return ok;
  });
}
/* its usage; the height stays, as it does in Properties */
function bimMnUse(id,use){
  var o=objById(id);
  if(!bimMnIs(o)||(use&&!bimUsageById(use)))return false;
  if(!o.made)bimUsageAssign([id],use||null);
  else{pushUndo();if(use)o.usage=use;else delete o.usage;bimCdUse(o);}
  bimMnDone();
  return true;
}
/* ---- a new one ---- */
/* the usage of the zoning's residential share: Residential from half, else Office; null when the project has no such usage */
function bimMnUsage(z){
  var home=!z||!(z.res<50),L=bimUsages();
  return bimUsageById(home?'use-res':'use-off')||L.filter(function(u){return (home?/resid|home|dwell/i:/office/i).test(u.name);})[0]||null;
}
/* a free square of side s: in the ring, clear of the masses there, nearest its middle; null when there is none */
function bimMnSpot(ring,s){
  var at=ring?bimMbSeed(ring):[0,0],B=bimMnList().map(objBBox),x0=at[0]-60,x1=at[0]+60,z0=at[1]-60,z1=at[1]+60,best=null,x,z,d;
  if(ring){x0=Math.min.apply(null,ring.map(function(p){return p[0];}));x1=Math.max.apply(null,ring.map(function(p){return p[0];}));z0=Math.min.apply(null,ring.map(function(p){return p[1];}));z1=Math.max.apply(null,ring.map(function(p){return p[1];}));}
  function sq(cx,cz){var h=s/2;return [[cx-h,cz-h],[cx+h,cz-h],[cx+h,cz+h],[cx-h,cz+h]];}
  function free(cx,cz){
    var P=sq(cx,cz),h=s/2;
    return !B.some(function(b){return cx-h<b.mx[0]+1&&cx+h>b.mn[0]-1&&cz-h<b.mx[2]+1&&cz+h>b.mn[2]-1;})&&
      (!ring||(P.every(function(p){return bimPointInPoly([p[0]*0.999+cx*0.001,p[1]*0.999+cz*0.001],ring);})&&!ring.some(function(p){return Math.abs(p[0]-cx)<h-0.01&&Math.abs(p[1]-cz)<h-0.01;})));
  }
  if(free(at[0],at[1]))return sq(at[0],at[1]);
  var step=Math.max(2,Math.max(x1-x0,z1-z0)/50);
  for(x=x0+step/2;x<x1;x+=step)for(z=z0+step/2;z<z1;z+=step){d=Math.pow(x-at[0],2)+Math.pow(z-at[1],2);if((!best||d<best.d)&&free(x,z))best={d:d,p:[x,z]};}
  return best?sq(best.p[0],best.p[1]):null;
}
/* {ring, n, u, ftf, y} for Draw a mass: the lot's envelope plate when it is empty and has limits, else a square of up to 20 m */
/* __acad3dV375: size the first mass against the plate at its own height. */
/* the lot, its front, its height limit, and its buildable outline at a height */
function bimMnLand(P,z,C){
  var G=bimZnLegs(P,z.frontLeg,z.legRoles),top=C&&C.ok?C.hTop:null;
  var L=top!=null?C:{legs:G,zoning:z,rules:bimZnRules(z),convex:bimZnConvex(G.ring),split:null};
  return {G:G,front:G.legs[G.front],top:top,convex:L.convex,plate:function(h){return (bimZnPlate(L,top==null?h:Math.min(h,top),-1)||[]).map(function(c){return c.p;});}};
}
/* base: V385's storey of another use under the rest, {u, ftf, ratio} */
function bimMnFirst(P,z,C,ftf,g,base){
  var L=bimMnLand(P,z,C),G=L.G,front=L.front,top=L.top;
  var n=1,k,plate,a,r,ring,q,free=top==null&&!z.far&&!z.maxStoreys;
  if(!front||(free&&G.area>1000))return null;
  for(k=0;k<4;k++){
    plate=L.plate(bimTpHeight(n,ftf,base));
    if(plate.length<3)return null;
    a=bimPolyArea(plate);
    q={plate:a,lot:G.area,far:z.far,cover:z.cover,maxH:top,storeys:z.maxStoreys,ftf:ftf,ratio:g,most:BIM_MN_MAX,base:base};
    r=free?{n:4,foot:Math.min(a,G.area*Math.min(60,z.cover||60)/100),by:''}:base?bimTpOver(q):bimFmFirst(q);
    if(!r||r.foot<1)return null;
    if(n===r.n)break;
    n=r.n;
  }
  ring=L.convex?bimFmCut(plate,front.a,front.n,r.foot):bimMassShrink(plate,a,r.foot);
  return ring&&ring.length>=3?{ring:ring,n:n,by:r.by}:null;
}
function bimMnNewPlan(use,base){
  var P=bimZnProperty(),z=bimZn(),u=use||bimMnUsage(z),ftf=u&&u.ftf>0?u.ftf:3,g=u&&u.gfa>0?u.gfa:1,C=P?bimZnCalc():null,F=bimDvFacts(),n=4,ring=null,a,most,i,G;
  if(P&&!bimMnList().length&&!F.gfa){
    var first=bimMnFirst(P,z,C,ftf,g,base);
    if(first)return {ring:first.ring,n:first.n,u:u,ftf:ftf,y:(P.y||0)+bimObjOffset(P)[1],by:first.by};
  }
  if(!ring){
    G=P?bimZnLegs(P,z.frontLeg,z.legRoles).ring:null;
    for(i=20;i>=5&&!ring;i-=5)ring=bimMnSpot(G,bimUnNice(i));   /* __acad3dV410: 20 m, or 65'-6" */
    if(!ring)return null;
    n=4;
    if(F.heightMax>0)n=Math.max(1,Math.min(n,Math.floor((F.heightMax-(base?base.ftf-ftf:0))/ftf+1e-6)));
    if(F.gfaMax>0)n=Math.max(1,Math.min(n,Math.floor((F.gfaMax-(F.gfa||0)-(base?bimPolyArea(ring)*(base.ratio-g):0))/(bimPolyArea(ring)*g)+1e-6)));
    if(z.maxStoreys>0)n=Math.min(n,z.maxStoreys);
  }
  return {ring:ring,n:n,u:u,ftf:ftf,y:P?(P.y||0)+bimObjOffset(P)[1]:0};
}
/* masses drawn in one undo step, the first of them selected, all of them in view. L: [{name, ring, y, h, u}]; more: draws what goes
   with them; uses: those the project lacks */
function bimMnPut(L,more,uses){
  var ids;
  pushUndo();
  (uses||[]).forEach(function(u){bimUsages().push(u);});
  ids=L.map(function(m){
    var o={id:'a3d-'+Date.now().toString(36)+'-'+(A3D.seq++),t:'solid',name:m.name,pos:[0,0,0],mesh:padMesh(sketchCCW(m.ring),m.y,m.h),col:m.u?m.u.color:'#9fb7d6',layer:A3D.activeLayer};
    if(m.u)o.usage=m.u.id;
    A3D.objs.push(o);
    return o.id;
  });
  if(more)more();
  A3D.sel=ids[0];A3D.sel2=null;A3D.selSet=[ids[0]];A3D_MN.pick=ids[0];
  bimCdSee(ids);   /* __acad3dV384 */
  refreshTree();refreshProps();paint();saveSoon();bimCsPick('mass');bimPbDraw();   /* __acad3dV417 */
  bimPbOpen(document.querySelector('#a3d-path [data-pa="mass"]')?'mass':'all');
  return ids;
}
function bimMnWhy(p){if(p.by)a3dToast(p.n+(p.n===1?' storey: ':' storeys: ')+BIM_MN_BY[p.by]+' stops it there');}
function bimMnNew(){
  var p=bimMnNewPlan(),k=1,ids,first=!bimMnList().length;
  if(!p){a3dToast('There is no room left on the lot for another mass: draw one with Another shape');return null;}
  while(A3D.objs.some(function(x){return x.name==='Mass '+k;}))k++;
  ids=bimMnPut([{name:'Mass '+k,ring:p.ring,y:p.y,h:p.n*p.ftf,u:p.u}]);
  if(first)bimSgShow3d(ids);   /* __acad3dV389: the first is seen in 3D; the next ones in the view they are drawn in */
  bimMnWhy(p);
  return ids[0];
}
/* ---- the row ---- */
/* the minus, the number, the plus and Fill for one mass */
function bimMnRowHtml(o){
  var M=bimMnOf(o),id=' data-mnid="'+bimEsc(o.id)+'"';
  function b(a,t,l,off){return '<button type="button" data-mn="'+a+'"'+id+(l?' aria-label="'+l+'"':'')+(off?' disabled':'')+'>'+t+'</button>';}
  if(!M.straight)return '<span class="a3d-mnno">'+M.n+'. Not straight up: they follow its height</span>';
  return '<span class="a3d-mn" role="group" aria-label="Storeys">'+b('minus','\u2212','One storey less',M.n<2)+
    '<input type="number" min="1" max="'+BIM_MN_MAX+'" step="1" inputmode="numeric" data-mn="n"'+id+' value="'+M.n+'" aria-label="Storeys">'+b('plus','+','One storey more',M.n>=BIM_MN_MAX)+b('fill','Fill to the limit','')+'</span>';
}
/* the path's Mass card */
function bimMnCardHtml(){
  var L=bimMnList(),o,M,u,un;
  if(!L.length)return '';
  o=objById(A3D.sel);if(L.indexOf(o)<0)o=objById(A3D_MN.pick);if(L.indexOf(o)<0)o=L[0];
  A3D_MN.pick=o.id;M=bimMnOf(o);u=o.usage?bimUsageById(o.usage):null;un=M.m.values.units;
  return '<div class="a3d-mnc">'+(L.length>1?'<label><span>Mass</span><select data-mn="pick">'+L.map(function(x){return '<option value="'+bimEsc(x.id)+'"'+(x===o?' selected':'')+'>'+bimEsc(x.name||'Mass')+'</option>';}).join('')+'</select></label>':'')+
    '<label><span>Use</span><select data-mn="use" data-mnid="'+bimEsc(o.id)+'">'+bimUsageOptionsHtml(u?u.id:'')+'</select></label>'+
    '<div class="a3d-mnl"><span>Storeys</span>'+bimMnRowHtml(o)+'</div>'+
    '<p>'+bimUnLenOr(M.h,bimDispNum(M.h,1)+' m')+' high, '+bimUnAreaOr(M.gfa,bimLvGroup(bimDispNum(M.gfa,0))+' m\u00b2')+' of floor'+(typeof un==='number'?', '+un+' home'+(un===1?'':'s'):'')+'</p></div>';
}
function bimMnAct(a,id,v){
  var o=objById(id),M;
  if(a==='pick'){A3D_MN.pick=v;A3D.sel=v;A3D.sel2=null;A3D.selSet=[v];if(objById(v)&&objById(v).made){A3D.sel=null;A3D.selSet=[];}refreshTree();bimMnDone();return true;}
  if(a==='use')return bimMnUse(id,v);
  if(a==='fill')return bimMnFill(id);
  if(!bimMnIs(o))return false;
  if(a==='n')return bimMnSet(id,v);
  M=bimMnOf(o);
  return bimMnSet(id,Math.max(1,M.n+(a==='plus'?1:-1)));
}
/* the control pressed is drawn again: the focus goes back to it */
function bimMnRun(t){
  var a=t.getAttribute('data-mn'),id=t.getAttribute('data-mnid')||'',card=!!t.closest('#a3d-pacard'),r;
  r=bimMnAct(a,id,t.value);
  Promise.resolve(r).then(function(){
    var q=null;
    document.querySelectorAll('[data-mn="'+a+'"]').forEach(function(x){if(!!x.closest('#a3d-pacard')===card&&(x.getAttribute('data-mnid')||'')===id&&!q)q=x;});
    if(q&&!q.disabled&&!document.querySelector('#a3d-filedlg'))q.focus({preventScroll:true});
  });
}
function bimMnWire(){
  var R=A3D_MN;
  if(R.wired)return;
  R.wired=true;
  function of(ev){return ev.target&&ev.target.closest?ev.target.closest('[data-mn]'):null;}
  function stop(){clearTimeout(R.hold);R.hold=0;}
  document.addEventListener('click',function(ev){
    var t=of(ev);
    if(!t||t.tagName!=='BUTTON')return;
    ev.preventDefault();ev.stopPropagation();
    if(R.held){R.held=false;return;}
    bimMnRun(t);
  },true);
  document.addEventListener('change',function(ev){var t=of(ev);if(t&&t.tagName!=='BUTTON'){ev.stopPropagation();bimMnRun(t);}},true);
  document.addEventListener('pointerdown',function(ev){   /* held: one storey after another */
    var t=of(ev),a=t&&t.getAttribute('data-mn'),id;
    stop();R.held=false;
    if(a!=='plus'&&a!=='minus')return;
    id=t.getAttribute('data-mnid');
    R.hold=setTimeout(function again(){
      R.held=true;
      if(document.querySelector('#a3d-filedlg')){stop();return;}
      bimMnAct(a,id);R.hold=setTimeout(again,120);
    },450);
  },true);
  ['pointerup','pointercancel'].forEach(function(n){window.addEventListener(n,stop,true);});
  window.addEventListener('blur',stop);   /* the window's own: a button drawn again also blurs */
}
export {
  BIM_MN_BY, BIM_MN_MAX, bimMnCardHtml, bimMnFill, bimMnFits, bimMnIs, bimMnLand, bimMnList, bimMnLoops,
  bimMnNew, bimMnNewPlan, bimMnOf, bimMnOver, bimMnPut, bimMnRowHtml, bimMnSet, bimMnStack, bimMnUsage,
  bimMnUse, bimMnWhy, bimMnWire
};
