import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimEnterDraftingMode, bimUndoHold, pushUndo, setBimUndoHold } from '../drawing/plan-mode-sketch.js';
import { bimCurvature, bimTri, bimViewshed } from '../terrain/terrain-shape.js';
import { bimDispNum } from '../properties/palette.js';
import {
  bimLandAt, bimLandGround, bimLandHa, bimLandNone, bimLandPct, bimLandRings, bimLandSiteMask
} from './land-water.js';
import { bimDgRunAll } from './land-use.js';
import { paint } from '../map/terrain-3d.js';
import { saveSoon } from '../core/objects-save.js';


  /* ===== __acad3dV248: the shape of the ground on the boards (docs/work-orders/v248/SPEC.md, WO-04, WO-05) =====
     Curvature, ruggedness and a viewshed, laid down as Analyze's other land analyses are (bands of cells
     outlined by bimLandRings, a legend, a method and a source), on the ground bimLandGround gives. The
     arithmetic is terrain/terrain-shape.js's; this file classes it and draws it. The viewshed's eye, target
     and radius, and the point it is seen from, are kept in A3D.site.vshed and saved with the site. */
  var BIM_LS_CURV=0.2;   /* in 1/100 m: within this either way a cell counts as straight */
  var BIM_LS_CURVCOL=['#d7301f','#f0e6c8','#2b8cbe'],BIM_LS_CONVCOL='#08519c';
  var BIM_LS_RUGCOL=['#ffffcc','#c2e699','#78c679','#31a354','#006837'];
  var BIM_LS_SEEN='#7bd389',BIM_LS_HID='#59606a';
  var BIM_LS_VS={eye:1.6,tgt:0,r:500};
  /* ---- pure (tests/unit/land-shape.test.mjs) ---- */
  /* a cell's class by its profile curvature in 1/100 m: 0 convex (water speeds up), 1 straight, 2 concave
     (water slows); -1 without a value. Zevenbergen and Thorne's signs: positive is upwardly convex. */
  function bimLsCurvClass(pr100,t){
    if(typeof pr100!=='number'||pr100!==pr100)return -1;
    if(pr100>t)return 0;
    if(pr100<-t)return 2;
    return 1;
  }
  /* the n - 1 inner breaks that split the finite values into n groups of about equal count */
  function bimLsQuantiles(vals,n){
    var a=[],i,out=[];
    for(i=0;i<vals.length;i++)if(typeof vals[i]==='number'&&isFinite(vals[i]))a.push(vals[i]);
    if(!a.length||n<2)return out;
    a.sort(function(x,y){return x-y;});
    for(i=1;i<n;i++)out.push(a[Math.min(a.length-1,Math.floor(i*a.length/n))]);
    return out;
  }
  /* the index of the group a value falls in, for breaks from bimLsQuantiles; -1 without a value */
  function bimLsGroup(v,br){
    if(typeof v!=='number'||!isFinite(v))return -1;
    var i;for(i=0;i<br.length;i++)if(v<br[i])return i;
    return br.length;
  }
  /* the viewshed's settings, cleaned: eye and target heights 0 to 500 m, a radius 10 m to 20 km, a point or null */
  function bimLsVsClean(v){
    var o=v&&typeof v==='object'?v:{},n=function(x,lo,hi,d){x=+x;return (isFinite(x)&&x>=lo&&x<=hi)?x:d;};
    var at=(o.at&&o.at.length===2&&isFinite(+o.at[0])&&isFinite(+o.at[1]))?[+o.at[0],+o.at[1]]:null;
    return {eye:n(o.eye,0,500,BIM_LS_VS.eye),tgt:n(o.tgt,0,500,BIM_LS_VS.tgt),r:n(o.r,10,20000,BIM_LS_VS.r),at:at};
  }
  /* the grid cell nearest a plan point, or null off the grid */
  function bimLsCellAt(D,x,z){
    var i=Math.round((x-D.x0)/D.cell),j=Math.round((z-D.z0)/D.cell);
    if(!(i>=0&&j>=0&&i<D.nx&&j<D.nz))return null;
    return [i,j];
  }
  /* ---- settings ---- */
  function bimLsVs(){
    if(!A3D.site)A3D.site={};
    A3D.site.vshed=bimLsVsClean(A3D.site.vshed);
    return A3D.site.vshed;
  }
  function bimLsVsSet(k,v){
    var s=bimLsVs(),o={eye:s.eye,tgt:s.tgt,r:s.r,at:s.at};
    if(k!=='eye'&&k!=='tgt'&&k!=='r'&&k!=='at')return false;
    o[k]=v;
    var c=bimLsVsClean(o);
    if(k!=='at'&&c[k]!==+v){a3dToast('Viewshed: '+(k==='r'?'the radius is 10 m to 20 km':'a height is 0 to 500 m'));return false;}
    if(!bimUndoHold)pushUndo();
    A3D.site.vshed=c;saveSoon();
    return true;
  }
  /* ---- the board's runs ---- */
  function bimLsBands(D,cls,n,mk){   /* one element per class that has cells: mk(i, mask, count) */
    var N=D.nx*D.nz,E=[],i,k,cnt;
    for(i=0;i<n;i++){
      var mask=new Uint8Array(N);cnt=0;
      for(k=0;k<N;k++)if(cls[k]===i){mask[k]=1;cnt++;}
      if(!cnt)continue;
      var rings=bimLandRings(D,mask,0.04);
      if(!rings.length)continue;
      E.push(mk(i,rings,cnt));
    }
    return E;
  }
  function bimDgCurvatureRun(S){
    var D=bimLandGround(S);
    if(!D)return bimLandNone();
    var C=bimCurvature(D),N=D.nx*D.nz,cls=new Int8Array(N),cv=new Int8Array(N),tot=0,cnt=[0,0,0],k,a2=D.cell*D.cell,E,M=bimLandSiteMask(D,S),sc=[0,0,0],stot=0;
    for(k=0;k<N;k++){
      cls[k]=bimLsCurvClass(C.profile[k]*100,BIM_LS_CURV);
      cv[k]=(C.plan[k]===C.plan[k]&&C.plan[k]*100<-BIM_LS_CURV)?0:-1;   /* converging in plan: water gathers */
      if(cls[k]>=0){cnt[cls[k]]++;tot++;if(M[k]){sc[cls[k]]++;stot++;}}
    }
    var names=['Convex: water speeds up and spreads','Straight','Concave: water slows and gathers'],
      meth='Zevenbergen and Thorne (1987): profile curvature along the fall of each '+D.cell+' m cell, plan curvature across it; within '+BIM_LS_CURV+' per 100 m either way counts as straight';
    E=bimLsBands(D,cls,3,function(i,rings,n){
      return {k:'curv:'+i,name:'Curvature: '+names[i].split(':')[0].toLowerCase(),g:{kind:'line',pts:[],bands:[{lv:i,col:BIM_LS_CURVCOL[i],rings:rings}]},s:{fill:BIM_LS_CURVCOL[i],fop:0.5},
        info:{title:names[i],rows:[['Of the ground around',bimLandPct(n,tot)+' ('+bimLandHa(n*a2)+')'],['Of the site',stot?bimLandPct(sc[i],stot):'—']],method:meth,source:D.src}};
    });
    E=E.concat(bimLsBands(D,cv,1,function(i,rings,n){
      return {k:'conv',name:'Curvature: converging in plan',g:{kind:'lines',lines:rings},s:{stroke:BIM_LS_CONVCOL,w:1.4,op:0.9,dash:[5,4]},
        info:{title:'Converging in plan: the contours bend round a hollow, so water gathers',rows:[['Of the ground around',bimLandPct(n,tot)+' ('+bimLandHa(n*a2)+')']],method:meth,source:D.src}};
    }));
    return {E:E,run:{legend:[{name:'Convex in profile (ridges, shoulders)',short:'convex',col:BIM_LS_CURVCOL[0],kind:'fill'},{name:'Straight',short:'straight',col:BIM_LS_CURVCOL[1],kind:'fill'},
      {name:'Concave in profile (hollows, toes of slopes)',short:'concave',col:BIM_LS_CURVCOL[2],kind:'fill'},{name:'Converging in plan',short:'converging',col:BIM_LS_CONVCOL,kind:'dash'}],source:D.srcShort,note:tot?'':'Too little ground for curvature'}};
  }
  function bimDgRuggedRun(S){
    var D=bimLandGround(S);
    if(!D)return bimLandNone();
    var T=bimTri(D),N=D.nx*D.nz,br=bimLsQuantiles(T,5),cls=new Int8Array(N),cnt=[0,0,0,0,0],tot=0,k,a2=D.cell*D.cell,mx=0;
    for(k=0;k<N;k++){cls[k]=bimLsGroup(T[k],br);if(cls[k]>=0){cnt[cls[k]]++;tot++;if(T[k]>mx)mx=T[k];}}
    var lo=function(i){return i===0?0:br[i-1];},hi=function(i){return i<br.length?br[i]:mx;},
      txt=function(i){return bimDispNum(lo(i),2)+' to '+bimDispNum(hi(i),2)+' m';},
      meth='Riley, DeGloria and Elliot (1999): the square root of the summed squared height differences from each '+D.cell+' m cell to its eight neighbours. Riley\'s seven named classes were set on a coarse national grid and do not hold at '+D.cell+' m cells, so the board shows fifths of the values here';
    var E=bimLsBands(D,cls,5,function(i,rings,n){
      return {k:'tri:'+i,name:'Ruggedness '+txt(i),g:{kind:'line',pts:[],bands:[{lv:i,col:BIM_LS_RUGCOL[i],rings:rings}]},s:{fill:BIM_LS_RUGCOL[i],fop:0.55},
        info:{title:'Ruggedness '+txt(i)+(i===4?': the roughest fifth':(i===0?': the smoothest fifth':'')),rows:[['Of the ground around',bimLandPct(n,tot)+' ('+bimLandHa(n*a2)+')']],method:meth,source:D.src}};
    });
    var leg=[],i;for(i=0;i<5;i++)if(cnt[i])leg.push({name:txt(i),short:bimDispNum(hi(i),1)+' m',col:BIM_LS_RUGCOL[i],kind:'fill'});
    return {E:E,run:{legend:leg,source:D.srcShort,note:tot?'':'Too little ground for ruggedness'}};
  }
  function bimDgViewshedRun(S){
    var D=bimLandGround(S);
    if(!D)return bimLandNone();
    var V=bimLsVs(),at=V.at||S.c,c=bimLsCellAt(D,at[0],at[1]);
    if(!c||!D.ok[c[1]*D.nx+c[0]])return {E:[],run:{note:'The viewpoint is off the ground analysed: Viewshed, Pick a point'}};
    var R=bimViewshed(D,c[0],c[1],V.eye,V.tgt,V.r),N=D.nx*D.nz,cls=new Int8Array(N),seen=0,hid=0,k,a2=D.cell*D.cell;
    for(k=0;k<N;k++){cls[k]=R[k]===1?0:(R[k]===0?1:-1);if(R[k]===1)seen++;else if(R[k]===0)hid++;}
    var meth='Sight lines over the bare ground from an eye '+bimDispNum(V.eye,2)+' m up to targets '+bimDispNum(V.tgt,2)+' m tall, within '+bimDispNum(V.r,0)+' m, sampled twice a '+D.cell+' m cell; buildings and trees are not counted',
      cols=[BIM_LS_SEEN,BIM_LS_HID],nm=['Seen','Hidden by the ground'];
    var E=bimLsBands(D,cls,2,function(i,rings,n){
      return {k:i?'hidden':'seen',name:'Viewshed: '+nm[i].toLowerCase(),g:{kind:'line',pts:[],bands:[{lv:i,col:cols[i],rings:rings}]},s:{fill:cols[i],fop:i?0.45:0.5},
        info:{title:nm[i],rows:[['Of the ground within reach',bimLandPct(n,seen+hid)+' ('+bimLandHa(n*a2)+')']],method:meth,source:D.src}};
    });
    var y=bimLandAt(D,at[0],at[1]),p=[at[0],(y===null?S.y:y)+0.05,at[1]];
    E.push({k:'eye',name:'Viewshed: the viewpoint',g:{kind:'line',pts:[]},sym:{type:'dot',p:p,r:5,col:'#ffe9a8'},
      lb:[{t:'Seen from here, '+bimDispNum(V.eye,1)+' m up',p:p,sz:11,col:'#ffe9a8',al:'left',pri:2}],
      info:{title:'The viewpoint',rows:[['Eye height',bimDispNum(V.eye,2)+' m'],['Target height',bimDispNum(V.tgt,2)+' m'],['Radius',bimDispNum(V.r,0)+' m'],['Seen',bimLandPct(seen,seen+hid)]],method:meth,source:D.src}});
    return {E:E,run:{legend:[{name:'Seen',short:'seen',col:BIM_LS_SEEN,kind:'fill'},{name:'Hidden by the ground',short:'hidden',col:BIM_LS_HID,kind:'fill'}],source:D.srcShort,
      note:V.at?'':'Seen from the site\'s centre: Pick a point to move it'}};
  }
  /* ---- the viewpoint's click: the next point picked in plan ---- */
  function bimLsPickStart(){
    bimEnterDraftingMode();
    A3D.sk={tool:'vshed',pts:[],y:0,on:null};
    a3dToast('Viewshed: click the point to see from');
    paint();
  }
  function bimLsPickPoint(p){
    A3D.sk=null;
    var held=bimUndoHold,r=null;   /* the point and its run are one undo step */
    if(!held){pushUndo();setBimUndoHold(true);}
    try{
      if(bimLsVsSet('at',[p[0],p[1]]))r=bimDgRunAll('viewshed');
    }finally{if(!held)setBimUndoHold(false);}
    paint();
    return r;
  }
export {
  bimDgCurvatureRun, bimDgRuggedRun, bimDgViewshedRun, bimLsPickPoint, bimLsPickStart, bimLsVs, bimLsVsSet
};
