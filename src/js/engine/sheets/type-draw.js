import { A3D } from '../core/state.js';
import { bimEscXml } from '../io/export-mappings.js';
import { bimTsFirst, bimTsIs, bimTsLay, bimTsPt, bimTsStack } from './type-set.js';
import { bimLiveShow } from './live-sources.js';
import { bimFwHigh, bimFwOf } from './type-flow-run.js';

/* type-draw.js -- V418 (docs/work-orders/v418/SPEC.md): a text's lines measured with this browser's fonts, and drawn as SVG in millimetres: the
   same marks on the screen, in Present, in the page's picture, in print and in the exports. The lines are type-set.js's. */
var A3D_TS={page:'',g:null,w:{},n:0,cur:'',at:null,tab:false,edit:null,fonts:null};
/* the set's styles; the first ones, until somebody changes one */
function bimTsStyles(){return (A3D.pres&&A3D.pres.styles)||bimTsFirst();}
function bimTsCss(k){return (k.it?'italic ':'')+(k.fw===700?700:400)+' 100px '+bimTsStack(k.ff);}
function bimTsCtx(k){
  if(!A3D_TS.g)A3D_TS.g=document.createElement('canvas').getContext('2d');
  A3D_TS.g.font=bimTsCss(k);
  return A3D_TS.g;
}
function bimTsWide(t,k){
  var key=(k.it?'i':'')+k.fw+k.ff+'|'+t,w=A3D_TS.w[key];
  if(w===undefined){
    if(A3D_TS.n++>20000){A3D_TS.w={};A3D_TS.n=0;}
    w=A3D_TS.w[key]=bimTsCtx(k).measureText(t).width/100;
  }
  return (w+t.length*k.ls/1000)*k.fs*bimTsPt();
}
function bimTsHigh(k){
  var key=(k.it?'i':'')+k.fw+k.ff+'|',m=A3D_TS.w[key],q;
  if(!m){q=bimTsCtx(k).measureText('Hg');m=A3D_TS.w[key]=[(q.fontBoundingBoxAscent||93)/100,(q.fontBoundingBoxDescent||24)/100];}
  return [m[0]*k.fs*bimTsPt(),m[1]*k.fs*bimTsPt()];
}
/* __acad3dV422: a turned text is set along its own line: its box is as wide as it is high on the page */
function bimTsLines(n,s){
  var q=n,k;
  if(n.ro){q={};for(k in n)q[k]=n[k];q.w=n.h;q.h=n.w;}
  return bimTsLay(q,bimTsStyles(),bimTsWide,bimTsHigh,s);
}
/* its lines, turned, in a box w x h at x, y */
function bimTsTurn(n,R,x,y,w,h){return n.ro?'<g transform="translate('+(n.ro===90?x+' '+(y+h):(x+w)+' '+y)+') rotate('+(n.ro===90?-90:90)+')">'+bimTsSvg(R,0,0)+'</g>':bimTsSvg(R,x,y);}
/* its lines as SVG, its corner at x, y; the style is written out, so that no rule of the page it stands in changes it */
function bimTsSvg(R,x,y){
  var h='';
  function n(v){return Math.round(v*1000)/1000;}
  R.lines.forEach(function(l){
    l.runs.forEach(function(r){
      var k=r.k;
      if(!/\S/.test(r.t))return;
      h+='<text xml:space="preserve" x="'+n(x+l.x+r.x)+'" y="'+n(y+l.y)+'" fill="'+k.col+'" style="white-space:pre;font-family:'+bimTsStack(k.ff)+';font-size:'+n(k.fs*bimTsPt())+'px;font-weight:'+(k.fw===700?700:400)+
        (k.it?';font-style:italic':'')+(k.un?';text-decoration:underline':'')+(k.ls?';letter-spacing:'+n(k.ls/1000*k.fs*bimTsPt())+'px':'')+(l.ws?';word-spacing:'+n(l.ws)+'px':'')+'">'+bimEscXml(r.t)+'</text>';
    });
  });
  return h;
}
/* a text in print: its words as the screen has them */
function bimTsPrint(n,B){var s=n.bind?bimLiveShow(n,B,false).s:n.s;return bimTsTurn(n,bimFwOf(n,B,s)||bimTsLines(n,s),n.x,n.y,n.w,n.h);}   /* __acad3dV423 */
/* a set text on the page: [what is in its box, wide and high in mm] */
function bimTsHtml(n,s,edit,B){
  var R=bimFwOf(n,B,s)||bimTsLines(n,s),W=n.ro?R.h:R.w,H=n.ro?R.w:R.h;
  return ['<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible" viewBox="0 0 '+Math.max(0.1,W)+' '+Math.max(0.1,H)+'" preserveAspectRatio="none">'+bimTsTurn(n,R,0,0,W,H)+'</svg>'+
    (edit&&R.over?'<span class="a3d-ts-over" title="'+R.over+' line'+(R.over===1?' does':'s do')+' not fit: make the frame larger, or the text smaller">+</span>':''),W,H];
}
/* a box that follows its words is as large as they are: kept with the text, for its grips, the snaps and the stacks */
function bimTsSync(objs,B){
  objs.forEach(function(n){
    var R=bimFwHigh(n,B,objs);   /* __acad3dV423 */
    if(R!==null){n.h=Math.max(0.5,Math.round(R*1000)/1000);return;}
    if(!bimTsIs(n)||n.fit==='fixed')return;
    R=bimTsLines(n);
    n[n.ro?'w':'h']=Math.max(0.5,Math.round(R.h*1000)/1000);
    if(n.fit==='auto-w')n[n.ro?'h':'w']=Math.max(0.5,Math.round(R.w*1000)/1000);
  });
  return objs;
}
export { A3D_TS, bimTsHigh, bimTsHtml, bimTsLines, bimTsPrint, bimTsStyles, bimTsSvg, bimTsSync, bimTsWide };
