import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimHash, bimHistCommitById, bimHistStateOf } from '../history/element-history.js';
import { bimOpCarry, bimOpRows } from '../history/options.js';
import { bimOpList, bimOpLive, bimOpOpen, bimOpSite, bimOpWith } from '../history/options-run.js';
import { bimPfmWork } from '../bim/proforma-panel.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispNum } from '../properties/palette.js';
import { bimDesignRec } from '../analysis/design-study.js';
import { bimClbE } from '../site-analysis/climate-board.js';
import { A3D_REV } from '../core/objects-save.js';
import { bimLvGroup } from './live-text.js';
import { A3D_DVP, bimDvAxo, bimDvBox, bimDvFacts } from './design-views.js';

/* design-options.js -- V369 C-12 and C-13 (docs/work-orders/v369/SPEC.md): the options beside each other, as a figure for the boards and
   as a panel. An option that is not on screen is read from its last version, on the site there is now, without opening it. Its numbers
   and picture are kept until that version, the site or the frame the pictures share changes. No option is called the best. */
var A3D_OPC={facts:{},pics:{},site:null,ms:0};
/* the site's fingerprint, worked out once for each state of the project */
function bimOcSiteKey(){
  var S=A3D_OPC.site,s={},k;
  if(S&&S.rev===A3D_REV&&S.objs===A3D.objs)return S.key;
  for(k in A3D.site||{})if(k!=='design')s[k]=A3D.site[k];
  A3D_OPC.site={rev:A3D_REV,objs:A3D.objs,key:bimHash(JSON.stringify([s,A3D.objs.filter(bimOpSite),A3D.layers]))};
  return A3D_OPC.site.key;
}
function bimOcFacts(){
  var d=bimDvFacts(),e=bimDesignRec('solar'),W=d.gfa?bimPfmWork():null;
  return {box:bimDvBox(),f:{gfa:d.gfa,gfaMax:d.gfaMax,far:d.gfa&&d.site?d.gfa/d.site:null,farMax:d.farMax,units:d.units,unitsMax:d.unitsMax,storeys:d.storeys,height:d.height,heightMax:d.heightMax,
    cost:W&&!W.missing.length?W.cost:null,noi:W?W.deal.noi:null,yield:W&&W.deal.yield!=null?100*W.deal.yield:null,
    cover:d.cover&&d.site?100*d.cover/d.site:null,coverMax:d.coverMax,solar:e?e.r.roofKwh/1000:null,solarOld:!!(e&&e.why)}};
}
/* one frame for every picture, so the options are seen at one size: their blocks together, out to the next 5 m */
function bimOcFrame(L){
  var b=null;
  L.forEach(function(o){
    var q=o.box;
    if(!q)return;
    if(!b)b={x0:q.x0,x1:q.x1,y0:q.y0,y1:q.y1,z0:q.z0,z1:q.z1};
    ['x','y','z'].forEach(function(a){b[a+'0']=Math.min(b[a+'0'],q[a+'0']);b[a+'1']=Math.max(b[a+'1'],q[a+'1']);});
  });
  if(b)['x','y','z'].forEach(function(a){b[a+'0']=Math.floor(b[a+'0']/5)*5;b[a+'1']=Math.ceil(b[a+'1']/5)*5;});
  return b;
}
/* every option: [{branch, name, current, f, box, pic}]. w, h: the picture's size, or 0 for the numbers alone */
function bimOcAll(w,h){
  var site=bimOcSiteKey(),F=A3D_OPC.facts,P=A3D_OPC.pics,t=Date.now(),L,b,used={};
  L=bimOpList().map(function(o){
    var k=o.head+'|'+site,r=o.current?bimOcFacts():F[k],st=null;
    function state(){var c;if(!st){c=o.head?bimHistCommitById(o.head):null;c=c?bimHistStateOf(c):null;st=c?bimOpCarry(c,bimOpLive(),bimOpSite):null;}return st;}
    if(!r){r=state()?bimOpWith(state(),bimOcFacts):{f:null,box:null};}
    if(!o.current)used[k]=r;
    return {branch:o.branch,name:o.name,current:o.current,key:k,f:r.f,box:r.box,pic:'',state:state};
  });
  A3D_OPC.facts=used;   /* only what this comparison used */
  b=w?bimOcFrame(L):null;
  if(b)L.forEach(function(o){
    var k=[o.branch,o.current?'live'+A3D_REV:o.key,w,h,JSON.stringify(b)].join('|'),K=P[o.branch+'|'+w];
    function draw(){var p=bimDvAxo(w,h,b,'op|'+o.branch);return p.length?p[0].url:'';}
    if(!o.box)return;
    if(K&&K.k===k){o.pic=K.url;return;}
    if(A3D_DVP.left===0){A3D_DVP.waits=true;return;}
    o.pic=o.current?draw():bimOpWith(o.state(),draw);
    if(o.pic)P[o.branch+'|'+w]={k:k,url:o.pic};
  });
  L.forEach(function(o){delete o.state;delete o.key;});
  A3D_OPC.ms=Date.now()-t;
  return L;
}
function bimOcVal(k,v){return bimLvGroup(bimDispNum(v,k==='far'||k==='yield'?2:k==='height'||k==='cover'||k==='solar'?1:0));}
/* the cards; open: with the button that opens each */
function bimOcCards(L,w,h,open){
  var R=bimOpRows(L);
  if(!open)R=R.filter(function(r){return ['cost','noi','yield'].indexOf(r.k)<0;});
  return '<div class="a3d-opg">'+L.map(function(o,i){
    return '<section class="a3d-opc'+(o.current?' cur':'')+'" aria-label="'+bimClbE(o.name)+'">'+
      '<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+bimClbE(o.name)+', from the south-east">'+(o.pic?'<image href="'+o.pic+'" width="'+w+'" height="'+h+'"/>':
        '<rect width="'+w+'" height="'+h+'" fill="var(--page)"/><text class="dvx" x="'+w/2+'" y="'+h/2+'" text-anchor="middle">'+(o.box?'Could not be drawn':'Nothing drawn yet')+'</text>')+'</svg>'+
      '<h4>'+bimClbE(o.name)+(o.current?' <span>on screen</span>':'')+'</h4><table><tbody>'+R.map(function(r){
        var v=r.vals[i];
        return '<tr'+(v.over?' class="over"':'')+'><th scope="row">'+r.label+'</th><td>'+(v.v===null?'\u2014':bimOcVal(r.k,v.v)+(r.unit?' '+r.unit:''))+
          (v.over?'<small>over '+bimOcVal(r.k,r.max)+(r.unit?' '+r.unit:'')+'</small>':v.old&&v.v!==null?'<small>out of date</small>':'')+'</td></tr>';
      }).join('')+'</tbody></table>'+(open?o.current?'<p>On screen now</p>':'<button type="button" class="a3d-btn" data-opopen="'+bimEsc(o.branch)+'">Open '+bimEsc(o.name)+'</button>':'')+'</section>';
  }).join('')+'</div>';
}
function bimOcWhy(){return bimOpList().length>1?null:{hint:'There is one option. Make another: the option\'s name at the top, New option.',say:'Make another option',act:'options'};}
function bimOcFig(){
  var L=bimOcAll(440,320);
  return {cls:['a3d-clb-dv'],title:'The options compared',dek:L.length+' options on one site; the pictures are at one scale, from the south-east',
    body:bimOcCards(L,440,320,false),src:'the model: each option\'s last version, and the one on screen as it is'};
}
/* ---- the panel ---- */
function bimOcClose(){
  var d=document.getElementById('a3d-opcmp');
  if(!d)return false;
  document.removeEventListener('keydown',bimOcKey,true);
  d.parentNode.removeChild(d);
  if(A3D_OPC.from&&A3D_OPC.from.isConnected)A3D_OPC.from.focus();
  return true;
}
function bimOcKey(ev){if(ev.key==='Escape'&&!document.getElementById('a3d-filedlg')){ev.preventDefault();ev.stopPropagation();bimOcClose();}}
function bimOcOpen(){
  var d,x;
  if(bimOpList().length<2){a3dToast('There is one option: make another with New option');return false;}
  bimOcClose();
  A3D_OPC.from=document.activeElement;
  d=document.createElement('div');d.id='a3d-opcmp';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Compare options');
  d.innerHTML='<div class="a3d-opbox a3d-clb"><header><h3>Compare options</h3><button type="button" class="a3d-btn" data-opopen="">Close</button></header><div class="a3d-opin"><p>Drawing the options ...</p></div></div>';
  d.addEventListener('click',function(ev){
    var b=ev.target.closest&&ev.target.closest('[data-opopen]');
    if(ev.target===d||b)bimOcClose();
    if(b&&b.getAttribute('data-opopen'))bimOpOpen(b.getAttribute('data-opopen'));
  });
  document.body.appendChild(d);
  document.addEventListener('keydown',bimOcKey,true);
  x=d.querySelector('button');x.focus();
  setTimeout(function(){   /* the panel is seen before the pictures are drawn */
    var q=d.querySelector('.a3d-opin');
    if(!d.isConnected)return;
    try{q.innerHTML=bimOcCards(bimOcAll(440,320),440,320,true);}
    catch(e){console.warn('[BIM] The options could not be compared',e);q.innerHTML='<p>The options could not be compared: see the console.</p>';}
  },30);
  return true;
}
export { A3D_OPC, bimOcAll, bimOcFig, bimOcOpen, bimOcWhy };
