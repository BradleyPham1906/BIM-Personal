import { A3D } from '../core/state.js';
import { bimEscXml } from '../io/export-mappings.js';
import { bimPresentGraphics } from '../layers/plot-by-layers.js';
import { bimLayerShown } from '../layers/layer-rules.js';
import { bimUnFeet } from '../properties/units-project.js';
import { bimModelRev } from '../core/objects-save.js';
import { bimObjectLevelId } from '../views/saved-views.js';
import { bimScSaid } from './view-scales.js';
import { bimRasterImageEmbed } from './viewports.js';
import { bimLmN } from './layout-merge.js';
import { bimBdsShown, bimBdsTbFields } from './board-design.js';
import {
  bimBmapCreditText, bimBmapFrameOf, bimBmapHtml, bimBmapLegendRows, bimBmapTiles
} from './board-map.js';
import { bimVd3d } from './views-panel.js';
import { bimVlIn } from './view-layers-run.js';
import { bimPxObjs } from './page-parents.js';

/* layout-print.js -- a sheet's print shows what its screen shows (docs/work-orders/v390/SPEC.md): its frame and title block as SVG, millimetres,
   and which plans have to be printed as the picture because the line drawing leaves something out. The page itself is layout-open.js's. */

/* the objects that are shown, in the order they are painted */
function bimLprShown(B){return bimBdsShown(bimPxObjs(B),{}).map(function(p){return p.n;});}
/* a view's title: its name and its scale */
function bimLprVpTitle(n){return bimVd3d(n.src,A3D.views)?n.nm||'':(n.nm?n.nm+' \u2014 ':'')+bimScSaid(n.den,bimUnFeet(),true);}   /* __acad3dV394: a 3D view has no scale */
function bimLprBorder(n){return '<rect x="'+bimLmN(n.x)+'" y="'+bimLmN(n.y)+'" width="'+bimLmN(n.w)+'" height="'+bimLmN(n.h)+'" fill="none" stroke="#0b0b0b" stroke-width="'+bimLmN(n.sw||0.5)+'"/>';}
/* the title block's rows, as the page lays them: [height, fields] */
function bimLprRows(n,F){
  if(n.st==='us')return F.map(function(f){return [1,[f]];});
  return [[1.3,[F[0]]],[1,[F[1],F[2]]],[1,[F[3],F[4],F[5]]],[1,F.slice(6)]];
}
function bimLprTitle(n,B){
  var R=bimLprRows(n,bimBdsTbFields(n,B)),sum=0,y=n.y,s='',k;
  R.forEach(function(r){sum+=r[0];});k=n.h/sum;
  s='<rect x="'+bimLmN(n.x)+'" y="'+bimLmN(n.y)+'" width="'+bimLmN(n.w)+'" height="'+bimLmN(n.h)+'" fill="#ffffff" stroke="#0b0b0b" stroke-width="0.5"/>';
  R.forEach(function(r,i){
    var h=r[0]*k,w=n.w/r[1].length;
    if(i)s+='<line x1="'+bimLmN(n.x)+'" y1="'+bimLmN(y)+'" x2="'+bimLmN(n.x+n.w)+'" y2="'+bimLmN(y)+'" stroke="#0b0b0b" stroke-width="0.25"/>';
    r[1].forEach(function(f,j){
      var x=n.x+w*j,big=i===0?4:2.4,v=String(f[1]||'-'),max=Math.floor((w-2)/(big*0.52));
      if(j)s+='<line x1="'+bimLmN(x)+'" y1="'+bimLmN(y)+'" x2="'+bimLmN(x)+'" y2="'+bimLmN(y+h)+'" stroke="#0b0b0b" stroke-width="0.25"/>';
      if(v.length>max)v=v.slice(0,Math.max(1,max-1))+'\u2026';
      s+='<text x="'+bimLmN(x+1.06)+'" y="'+bimLmN(y+h/2-big*0.25)+'" font-size="1.8" fill="#52514e">'+bimEscXml(f[0].toUpperCase())+'</text>'+
        '<text x="'+bimLmN(x+1.06)+'" y="'+bimLmN(y+h/2+big*0.78)+'" font-size="'+big+'" font-weight="600" fill="#0b0b0b">'+bimEscXml(v)+'</text>';
    });
    y+=h;
  });
  return s;
}
/* __acad3dV423: a view's north arrow, scale bar and legend, from what the screen draws; L: the page's shown objects */
function bimLprSurround(n,L){
  var F=bimBmapFrameOf(n,L),h,m,R,y=n.y+1,s='';
  if(n.t!=='legend'){
    h=bimBmapHtml(n,0,0,{lk:{},allObjs:L});m=/^<svg[^>]*?viewBox="([^"]+)"[^>]*>([\s\S]*)<\/svg>$/.exec(h);
    return m?'<svg x="'+bimLmN(n.x)+'" y="'+bimLmN(n.y)+'" width="'+bimLmN(n.w)+'" height="'+bimLmN(n.h)+'" viewBox="'+m[1]+'" overflow="visible">'+m[2]+'</svg>':'';
  }
  R=F?bimVlIn(F,bimBmapLegendRows):bimBmapLegendRows();
  if(!R.rows.length)return '';
  function t(v,fs,x,st){y+=fs*1.35;s+='<text x="'+bimLmN(n.x+x)+'" y="'+bimLmN(y-fs*0.3)+'" font-size="'+fs+'" fill="#0b0b0b"'+(st||'')+'>'+bimEscXml(v)+'</text>';}
  t(n.ttl||'Legend',3,1.5,' font-weight="600"');
  R.rows.forEach(function(q){
    if(q.m)t(q.m,2.2,1.5,' font-style="italic"');
    else if(q.h)t(q.h,2.4,1.5,' font-weight="600"');
    else{s+='<rect x="'+bimLmN(n.x+1.5)+'" y="'+bimLmN(y+0.4)+'" width="2.6" height="2.2" fill="'+bimEscXml(q.c)+'"/>';t(q.t,2.2,5.2);}
  });
  if(R.credits.length)t('Data: '+R.credits.join('; '),1.7,1.5);
  return '<svg x="'+bimLmN(n.x)+'" y="'+bimLmN(n.y)+'" width="'+bimLmN(n.w)+'" height="'+bimLmN(n.h)+'" viewBox="'+[n.x,n.y,n.w,n.h].map(bimLmN).join(' ')+'"><rect x="'+bimLmN(n.x)+'" y="'+bimLmN(n.y)+'" width="'+bimLmN(n.w)+'" height="'+bimLmN(n.h)+'" fill="#ffffff"/>'+s+'</svg>';
}
/* a viewport as the picture its screen shows, map and open data in it, with their credit */
/* __acad3dV418: for the small picture of a page in the list, drawn at its size and kept until the model changes */
var A3D_LPR={small:false,rev:null,img:{}};
function bimLprSmall(f){A3D_LPR.small=true;try{return f();}finally{A3D_LPR.small=false;}}
function bimLprPicture(src,vp){
  var rev,key,L=A3D_LPR;
  if(!L.small)return bimLprDraw(src,vp);
  rev=bimModelRev()+'|'+bimBmapTiles()+'|'+(bimPresentGraphics()?1:0);
  if(L.rev!==rev){L.rev=rev;L.img={};}
  key=[(vp.vh||[]).join(','),vp.kind,vp.refId,vp.w,vp.h,vp.scaleMode,vp.scaleDenom].concat(vp.pan||[]).join('|');
  if(!L.img[key])L.img[key]=bimLprDraw(src,{x:0,y:0,w:vp.w,h:vp.h,scaleMode:vp.scaleMode,scaleDenom:vp.scaleDenom,pan:vp.pan},3);
  return '<g transform="translate('+bimLmN(vp.x)+' '+bimLmN(vp.y)+')">'+L.img[key]+'</g>';
}
function bimLprDraw(src,vp,px){
  var s,cr,was=A3D.mapFrame;
  A3D.mapFrame=true;
  try{s=bimRasterImageEmbed(src,vp,vp.x,vp.y,vp.w,vp.h,px);cr=bimBmapCreditText();}finally{A3D.mapFrame=was;}
  return s+(cr?'<text x="'+bimLmN(vp.x+vp.w-1)+'" y="'+bimLmN(vp.y+vp.h-0.9)+'" font-size="1.8" text-anchor="end" fill="#0b0b0b" stroke="#ffffff" stroke-width="0.5" paint-order="stroke">'+bimEscXml(cr)+'</text>':'');
}
/* the plan shows a solid, or a map or open data under it, that its line drawing leaves out */
function bimLprMissing(src,svg){
  return !!bimBmapCreditText()||A3D.objs.some(function(o){
    var lv;
    if(o.t!=='solid'||!bimLayerShown(o))return false;
    lv=src.levelFilter?bimObjectLevelId(o):null;
    if(lv&&lv!==src.levelId)return false;
    return svg.indexOf('data-obj="'+bimEscXml(o.id)+'"')<0;
  });
}
export {
  A3D_LPR, bimLprBorder, bimLprMissing, bimLprPicture, bimLprShown, bimLprSmall, bimLprSurround, bimLprTitle,
  bimLprVpTitle
};
