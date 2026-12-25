import { bimV3Dot } from '../math/math.js';
import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { faceNormal } from '../core/mesh-primitives.js';
import { bimTrueNorthDeg } from '../survey/survey-arithmetic.js';
import { bimPropertyGeometry } from '../site/property.js';
import { bimPadNum, bimStrToBytes, bimTriggerDownload } from '../annotation/annotation-pick.js';
import { bimFileStem } from '../io/project-file.js';
import { bimWithPlotPass } from '../layers/plot-by-layers.js';
import { bimLayerShown } from '../layers/layer-rules.js';
import { bimSaToday } from '../site-analysis/workspace.js';
import { bimZnProperty } from '../site-analysis/zoning-envelope.js';
import { bimLensCol } from '../map/colour-lens.js';
import { bimWorldBounds } from '../ui/chrome-framing.js';
import { bimProjectLabel } from '../ui/project-tabs.js';
import { bimLevelName } from '../views/schedules.js';
import { bimCameraIsPlan, bimObjectVisibleOnLevel } from '../views/saved-views.js';
import { bimRenderSourceToCanvas } from './sheets.js';
import { bimPlMeasure, bimPlSheet } from './plan-sheet.js';
import { bimDvFit } from './design-views.js';
import { cvH, cvW } from '../ui/canvas-size.js';



/* plan-print.js -- V373 C-12 (docs/work-orders/v373/SPEC.md): what is on the screen, printed: Export PDF, Export PNG, Plot, and the
   sheet Markup is sent are all this one picture. In plan: the design, its lot, what is drawn and the context in grey, in parallel on a
   white A3 at a true scale (plan-sheet.js), with a line under it; the PDF says its scale, so a reader measures by it. In 3D: the view
   as it is, on white, to no scale. Drawn by paint() into a canvas of its own, as a sheet's viewport is, so the selection, the grips
   and the drawing grid are never in it. */
var A3D_PPR={last:null};
var BIM_PP_MM=96/25.4,BIM_PP_DPI=200,BIM_PP_NEAR='#d4d8dc';
function bimPpBounds(keep){
  var ids=A3D.objs.filter(function(o){return bimLayerShown(o)&&keep(o);}).map(function(o){return o.id;});
  return ids.length?bimWorldBounds(ids):null;
}
/* what the plan has to hold, {x0, x1, z0, z1}: the lot and what is drawn; the neighbours, the ground and the zoning envelope do not count */
function bimPpBlock(){
  var b=null,P=bimZnProperty(),q;
  function put(x,z){if(!isFinite(x)||!isFinite(z))return;if(!b)b={x0:x,x1:x,z0:z,z1:z};b.x0=Math.min(b.x0,x);b.x1=Math.max(b.x1,x);b.z0=Math.min(b.z0,z);b.z1=Math.max(b.z1,z);}
  q=bimPpBounds(function(o){return !o.context&&!o.envelope&&o.t!=='terrain'&&o.t!=='property'&&bimObjectVisibleOnLevel(o);});
  if(q){put(q.mn[0],q.mn[2]);put(q.mx[0],q.mx[2]);}
  A3D.objs.forEach(function(o){if(o.t==='property'&&bimLayerShown(o))bimPropertyGeometry(o).ring.forEach(function(p){put(p[0],p[1]);});});
  if(!b)return null;
  if(!P){q=Math.max(0.05*(b.x1-b.x0),0.5);b.x0-=q;b.x1+=q;q=Math.max(0.05*(b.z1-b.z0),0.5);b.z0-=q;b.z1+=q;}
  return b;
}
function bimPpCol(o){return o.context?BIM_PP_NEAR:bimLensCol(o);}
function bimPpShow(o){return !o.envelope&&o.t!=='terrain';}
/* for each face of a mesh of triangles, which of its three sides are drawn: not one shared with a face in the same plane */
function bimPpLines(m){
  var S={},N=[],K=[],i,j;
  function at(p){return Math.round(p[0]*1000)+','+Math.round(p[1]*1000)+','+Math.round(p[2]*1000);}
  for(i=0;i<m.f.length;i++){
    if(m.f[i].length!==3)continue;
    N[i]=faceNormal(m.f[i].map(function(v){return m.v[v];}));K[i]=[];
    for(j=0;j<3;j++){
      var a=at(m.v[m.f[i][j]]),b=at(m.v[m.f[i][(j+1)%3]]),k=a<b?a+'|'+b:b+'|'+a;
      K[i].push(k);(S[k]=S[k]||[]).push(i);
    }
  }
  return m.f.map(function(f,q){
    return !K[q]?null:K[q].map(function(k){return !S[k].some(function(o){return o!==q&&Math.abs(bimV3Dot(N[o],N[q]))>0.9999;});});
  });
}
/* the model in a canvas, W by H px of the screen, at bs of its own px each */
function bimPpDraw(cam,flat,W,H,bs){
  var keep={sh:A3D.lastShadows,polys:A3D.lastPolys};
  try{
    return bimWithPlotPass(A3D.presentMode,function(){
      return bimRenderSourceToCanvas({label:'',cam:cam,fixed:true,persp:!flat,levelId:A3D.activeLevel,levelFilter:A3D.levelFilter,section:A3D.section,
        pic:{notes:true,lines:bimPpLines,show:flat?bimPpShow:null,col:bimPpCol}},W,H,BIM_PP_MM,'ratio',100,null,bs);
    });
  }finally{A3D.lastShadows=keep.sh;A3D.lastPolys=keep.polys;}
}
/* the line under it, in the margin: the project, what it is, its scale, the date, and north */
function bimPpLine(c,u,S,plan){
  var x=10*u,y=(S.H-4.2)*u,L=[],n=bimTrueNorthDeg()*Math.PI/180,r=3*u,cx=(S.W-14)*u,cy=(S.H-5.2)*u,dx=Math.sin(n),dy=-Math.cos(n),name=bimProjectLabel()||'Project',t;
  L.push(plan?(A3D.levelFilter?'Plan, '+bimLevelName(A3D.activeLevel):'Plan'):String(A3D.view||'View'));
  L.push(plan?'1:'+S.den+' on A3':'Not to scale');L.push(bimSaToday());
  c.save();
  c.textBaseline='alphabetic';c.textAlign='left';c.fillStyle='#1d2126';
  c.font='600 '+(3.4*u)+'px system-ui,sans-serif';
  while(name.length>4&&c.measureText(name).width>(S.W*0.45)*u)name=name.slice(0,-2)+'\u2026';
  c.fillText(name,x,y);x+=c.measureText(name).width+6*u;
  c.font=(3.1*u)+'px system-ui,sans-serif';c.fillStyle='#4a525b';
  t=L.filter(Boolean).join('   ');c.fillText(t,x,y);
  if(plan){
    c.strokeStyle='#1d2126';c.fillStyle='#1d2126';c.lineWidth=0.25*u;
    c.beginPath();c.moveTo(cx-dx*r,cy-dy*r);c.lineTo(cx+dx*r,cy+dy*r);c.stroke();
    c.beginPath();c.moveTo(cx+dx*r,cy+dy*r);c.lineTo(cx+dx*r*0.2-dy*r*0.4,cy+dy*r*0.2+dx*r*0.4);c.lineTo(cx+dx*r*0.2+dy*r*0.4,cy+dy*r*0.2-dx*r*0.4);c.closePath();c.fill();
    c.font='600 '+(3.1*u)+'px system-ui,sans-serif';c.textAlign='left';c.fillText('N',cx+4.6*u,y);
  }
  c.restore();
}
/* {cv, S: {den, W, H}, plan}, the whole sheet; or {error}. all: the plan even when the screen shows a 3D view */
function bimPpSheet(all){
  var plan=all||bimCameraIsPlan(),u=BIM_PP_DPI/25.4,b,S,out,c,cv,w,h,f,W,H;
  if(plan){
    b=bimPpBlock();
    if(!b)return {error:'There is nothing drawn to print yet'};
    S=bimPlSheet(b.x1-b.x0,b.z1-b.z0);
    if(!S)return {error:'The plan is too large to print: it does not fit an A3 at 1:5000. Print a part of it on a sheet, in Layouts'};
    w=S.W-20;h=S.H-20;W=w*BIM_PP_MM;H=h*BIM_PP_MM;
    f=bimDvFit(0,Math.PI/2-1e-4,{x0:b.x0,x1:b.x1,y0:0,y1:0,z0:b.z0,z1:b.z1},W,H,1000/S.den*BIM_PP_MM);
    cv=bimPpDraw(f.cam,true,W,H,BIM_PP_DPI/96);
  }else{
    if(!A3D.objs.some(bimLayerShown))return {error:'There is nothing drawn to print yet'};
    W=cvW();H=cvH();
    S=W>=H?{den:0,W:420,H:297}:{den:0,W:297,H:420};
    f=Math.min((S.W-20)/W,(S.H-20)/H);w=W*f;h=H*f;
    cv=bimPpDraw(A3D.cam,A3D.flat,W,H,f*u);
  }
  out=document.createElement('canvas');out.width=Math.round(S.W*u);out.height=Math.round(S.H*u);
  c=out.getContext('2d');c.fillStyle='#ffffff';c.fillRect(0,0,out.width,out.height);
  c.drawImage(cv,0,0,cv.width,cv.height,(S.W-w)/2*u,(S.H-h)/2*u,w*u,h*u);
  bimPpLine(c,u,S,plan);
  A3D_PPR.last={den:S.den,W:S.W,H:S.H,plan:plan};
  return {cv:out,S:S,plan:plan};
}
/* MarkupCraft reads a page's scale only from its own keys (its pdf-write.js: PRIVATE_KEY, PRIVATE_CAL_KEY), so a scaled sheet carries them too */
var BIM_PP_KEY='World BIM Platform';
/* one page of W by H mm, the JPEG over all of it, and the scale to measure by (den 0: none) */
function bimPpPdf(jpg,pw,ph,S){
  var B=[],pos=0,off=[],w=(S.W*72/25.4).toFixed(3),h=(S.H*72/25.4).toFixed(3),m=bimPlMeasure({den:S.den,W:w,H:h,unit:'m'}),key=BIM_PP_KEY.replace(/ /g,'#20'),c='q '+w+' 0 0 '+h+' 0 0 cm /Im0 Do Q',x,i,out,n=0;
  function put(t){var b=typeof t==='string'?bimStrToBytes(t):t;B.push(b);pos+=b.length;}
  function obj(t,bytes){off.push(pos);put(off.length+' 0 obj\n'+t);if(bytes){put('\nstream\n');put(bytes);put('\nendstream');}put('\nendobj\n');}
  put('%PDF-1.7\n%\xE2\xE3\xCF\xD3\n');
  if(m)m+=' /'+key+'Cal ({"mmPerPt":'+(25.4/72*S.den).toFixed(6)+',"unit":"m","label":"1:'+S.den+'"})';
  obj('<< /Type /Catalog /Pages 2 0 R >>');
  obj('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj('<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Im0 5 0 R >> >> /MediaBox [0 0 '+w+' '+h+'] /Contents 4 0 R '+m+' >>');
  obj('<< /Length '+c.length+' >>',bimStrToBytes(c));
  obj('<< /Type /XObject /Subtype /Image /Width '+pw+' /Height '+ph+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>',jpg);
  obj('<< /'+key+' (plan) >>');
  x=pos;c='xref\n0 7\n0000000000 65535 f \n';
  for(i=0;i<6;i++)c+=bimPadNum(off[i],10)+' 00000 n \n';
  put(c+'trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n'+x+'\n%%EOF');
  out=new Uint8Array(pos);
  B.forEach(function(b){out.set(b,n);n+=b.length;});
  return out;
}
/* the PDF's bytes; throws with the reason when there is nothing to print */
function bimPpBytes(all){
  var s=bimPpSheet(all),q=0.9,t,i,a,b;
  if(s.error)throw new Error(s.error);
  do{t=window.atob(s.cv.toDataURL('image/jpeg',q).split(',')[1]);q-=0.12;}while(t.length>2900000&&q>0.4);   /* under 3 MB */
  b=new Uint8Array(t.length);
  for(i=0;i<t.length;i++)b[i]=t.charCodeAt(i);
  a=bimPpPdf(b,s.cv.width,s.cv.height,s.S);
  s.cv.width=1;
  return a;
}
function bimPpSaid(name){var L=A3D_PPR.last;return 'Exported '+name+(L.plan?', 1:'+L.den+' on A3':', the view as it is, not to scale');}
function bimPpName(ext){return bimFileStem()+(bimCameraIsPlan()?'-plan.':'-view.')+ext;}
function bimExportPDF(){
  try{
    var name=bimPpName('pdf');
    bimTriggerDownload(bimPpBytes(),name,'application/pdf');
    a3dToast(bimPpSaid(name));
  }catch(e){console.warn('[BIM] PDF export',e);a3dToast('No PDF: '+(e&&e.message?e.message:e));}
}
function bimExportPNG(){
  try{
    var s=bimPpSheet(),name=bimPpName('png'),a;
    if(s.error)throw new Error(s.error);
    a=document.createElement('a');a.href=s.cv.toDataURL('image/png');a.download=name;
    document.body.appendChild(a);a.click();document.body.removeChild(a);
    a3dToast(bimPpSaid(name));
  }catch(e){console.warn('[BIM] PNG export',e);a3dToast('No PNG: '+(e&&e.message?e.message:e));}
}
export { bimExportPDF, bimExportPNG, bimPpBytes };
