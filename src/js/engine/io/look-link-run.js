import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimObjOffset } from '../drawing/plan-mode-sketch.js';
import { bimIsLot, bimPropertyGeometry } from '../site/property.js';
import { bimTriggerDownload } from '../annotation/annotation-pick.js';
import { bimFileStem } from './project-file.js';
import { bimAskText } from '../ui/ask.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispNum } from '../properties/palette.js';
import { bimUnAreaOr } from '../properties/units-project.js';
import { bimZnProperty } from '../site-analysis/zoning-envelope.js';
import { bimPkWide } from '../site-tools/parking-lot-run.js';
import { BIM_LB_PAGES } from '../ladybug/runtime.js';
import { bimGltfElements } from './gltf.js';
import { bimLensValue } from '../map/colour-lens.js';
import { BIM_CTX_OSM_CREDIT } from '../map/site-context.js';
import { A3D_MODKEY } from '../ui/shortcuts.js';
import { A3D_REV } from '../core/objects-save.js';
import { bimProjectLabel } from '../ui/project-tabs.js';
import { bimLvGroup } from '../sheets/live-text.js';
import { BIM_DV_NEAR, bimDvBox, bimDvGround } from '../sheets/design-views.js';
import { bimDbRows } from '../sheets/design-boards.js';
import { bimPaChips } from '../ui/path-steps.js';
import { bimPbFacts, bimPbNum, bimPbOpen } from '../ui/path-bar.js';
import { BIM_LNK_PAGE } from './look-page.js';
import { BIM_LNK, bimLnkFile, bimLnkFit, bimLnkHtml, bimLnkPack, bimLnkText } from './look-link.js';

/* io/look-link-run.js -- V401: what is drawn gathered for a link, and the window that hands it over (the packing and the words: look-link.js). */
var A3D_LNK={open:false,nums:true,near:false,st:'wait',why:'',text:'',url:'',rev:-1,n:0,html:''};
function bimLnkUrl(text){return BIM_LB_PAGES.replace(/runtime\/$/,'look.html')+'#'+text;}
function bimLnkNear(o){return !!(o.context&&o.context.kind==='buildings');}
/* [parts, credit]: what shows, each part in its use's colour where it has one. The land's surface and the zoning envelope stay out; so do the neighbours,
   unless asked for, and then only those by the design */
function bimLnkParts(near){
  var L=[],N=[],C={},b=bimPkWide(bimDvBox()),d=BIM_LNK.near;
  bimGltfElements().forEach(function(e){
    var o=e.o,p=bimObjOffset(o),u,mid,k,n;
    if(o.envelope||(o.made&&A3D.bimModel)||o.t==='terrain'||(o.context&&!bimLnkNear(o)))return;
    if(o.context){
      if(!near)return;
      mid=[0,0];n=e.mesh.v.length;e.mesh.v.forEach(function(q){mid[0]+=(q[0]+p[0])/n;mid[1]+=(q[2]+p[2])/n;});
      k=b?Math.max(b.x0-mid[0],mid[0]-b.x1,b.z0-mid[1],mid[1]-b.z1):0;
      if(k>d)return;
      C[o.context.credit||BIM_CTX_OSM_CREDIT]=1;if(o.context.heightSource)C[o.context.heightSource.name]=1;
      N.push({v:e.mesh.v,f:e.mesh.f,p:p,col:BIM_DV_NEAR,name:'',use:'',near:true});
      return;
    }
    u=bimLensValue(o,{by:'usage'});
    L.push({v:e.mesh.v,f:e.mesh.f,p:p,col:u&&u.col||e.col,name:o.name||'',use:u&&u.name||''});
  });
  return [L.concat(N),Object.keys(C).join(', ')];
}
function bimLnkMake(){
  var S=A3D_LNK,G=bimLnkParts(S.near),b=bimDvBox(),d=new Date(),D,F=S.nums?bimPbFacts().d:null,P=bimZnProperty(),
    lots=A3D.objs.filter(bimIsLot).map(function(o){return bimPropertyGeometry(o).ring;}).filter(function(r){return r&&r.length>2;}).slice(0,40);
  if(!G[0].some(function(q){return !q.near;}))return null;
  D=bimLnkPack(G[0],{name:bimProjectLabel(),credit:G[1],ground:P||b?bimDvGround(b):0,lot:lots,
    date:d.getDate()+' '+['January','February','March','April','May','June','July','August','September','October','November','December'][d.getMonth()]+' '+d.getFullYear(),
    nums:F?bimPaChips(F,1e9,function(){return 0;}).map(function(c){return [c.label,bimPbNum(c.k,c.v),c.max===null?'':(c.over?'over the limit of ':'limit ')+bimPbNum(c.k,c.max)].concat(c.over?[1]:[]);}):[],
    uses:F?bimDbRows().rows.map(function(r){return [r.name,r.col,bimUnAreaOr(r.GBA,bimLvGroup(bimDispNum(r.GBA,0))+' m\u00b2')];}):[]});
  return D;
}
/* made again when the model or a tick changed; a promise of the state */
function bimLnkReady(){
  var S=A3D_LNK,n=++S.n,D;
  function end(st,why){if(n!==S.n)return S;S.st=st;S.why=why||'';bimLnkDraw();return S;}
  S.rev=A3D_REV;S.st='wait';S.text=S.url='';
  try{D=bimLnkMake();}
  catch(e){console.warn('[BIM] The link could not be made',e);return Promise.resolve(end('bad',e&&e.message||String(e)));}
  if(!D)return Promise.resolve(end('none'));
  if(D.tris>BIM_LNK.tris)return Promise.resolve(end('big'));
  return bimLnkText(D).then(function(t){if(n===S.n){S.text=t;S.url=bimLnkUrl(t);}return end('ready');},
    function(e){console.warn('[BIM] The link could not be made',e);return end('bad',e&&e.message||String(e));});
}
function bimLnkDraw(){
  var S=A3D_LNK,e=document.getElementById('a3d-lnk'),h,k,c;
  if(!S.open)return;
  h=bimLnkHtml({st:S.st,why:S.why,nums:S.nums,near:S.near,has:A3D.objs.some(bimLnkNear),len:S.url.length,fit:bimLnkFit(S.url),share:!!navigator.share},bimEsc);
  if(!e){
    e=document.createElement('div');e.id='a3d-lnk';e.setAttribute('role','dialog');e.setAttribute('aria-labelledby','a3d-lnkh');
    e.addEventListener('click',bimLnkPress);e.addEventListener('change',bimLnkTick);document.body.appendChild(e);
  }
  if(S.html===h&&e.firstChild)return;
  c=document.activeElement;k=e.contains(c)?c.getAttribute('data-lnk')?'[data-lnk="'+c.getAttribute('data-lnk')+'"]':'[data-lnktick="'+c.getAttribute('data-lnktick')+'"]':'';
  S.html=h;e.innerHTML=h;
  k=k&&e.querySelector(k);
  if(k&&!k.disabled)k.focus();
  else if(!e.contains(document.activeElement)&&S.st!=='wait'){k=e.querySelector('.a3d-btn-pri')||e.querySelector('button');if(k)k.focus();}
}
function bimLnkOpen(){
  bimPbOpen('');A3D_LNK.open=true;A3D_LNK.html='';
  bimLnkReady();bimLnkDraw();
  return true;
}
function bimLnkShut(){
  var e=document.getElementById('a3d-lnk');
  A3D_LNK.open=false;
  if(!e)return false;
  if(e.contains(document.activeElement))document.activeElement.blur();
  e.parentNode.removeChild(e);
  return true;
}
function bimLnkTick(ev){
  var k=ev.target.getAttribute('data-lnktick');
  if(k!=='nums'&&k!=='near')return;
  A3D_LNK[k]=!!ev.target.checked;bimLnkReady();
}
function bimLnkCopy(){
  function no(){bimAskText('Copy the link: it is chosen, press '+A3D_MODKEY+' C',A3D_LNK.url,'Done',function(){});}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(A3D_LNK.url).then(function(){a3dToast('The link is copied. Paste it in a message');},no);
  else no();
}
function bimLnkGo(a){
  var S=A3D_LNK,w;
  if(a==='copy')bimLnkCopy();
  else if(a==='share')navigator.share({title:bimProjectLabel(),url:S.url}).catch(function(e){if(!e||e.name!=='AbortError'){console.warn('[BIM] The link was not sent; it is copied instead',e);bimLnkCopy();}});
  else if(a==='file'){
    try{bimTriggerDownload(bimLnkFile(BIM_LNK_PAGE,S.text),bimFileStem()+' to look at.html','text/html');a3dToast('Saved. Send the file: it opens in any browser');}
    catch(e){console.warn('[BIM] The page could not be saved',e);a3dToast('The page could not be saved: '+(e&&e.message||e));}
  }
  else if(a==='see'){w=window.open(S.url,'_blank','noopener');if(w)w.opener=null;}
}
function bimLnkPress(ev){
  var b=ev.target.closest&&ev.target.closest('[data-lnk]'),a=b&&!b.disabled&&b.getAttribute('data-lnk');
  if(!a)return;
  if(a==='close'){bimLnkShut();return;}
  if(A3D_LNK.rev!==A3D_REV)bimLnkReady().then(function(S){if(S.st==='ready'&&!(bimLnkFit(S.url)==='file'&&a!=='file'))bimLnkGo(a);});   /* the design changed since */
  else bimLnkGo(a);
}
document.addEventListener('keydown',function(ev){
  if(ev.key!=='Escape'||!A3D_LNK.open)return;
  ev.preventDefault();ev.stopPropagation();bimLnkShut();
},true);
window.addEventListener('a3ddocs',bimLnkShut);   /* another project is on screen */
export { A3D_LNK, bimLnkMake, bimLnkOpen };
