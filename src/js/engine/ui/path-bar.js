import { A3D, A3D_DOCS } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimSetSun, bimSunNow } from '../site/sun-position.js';
import { bimHist } from '../history/element-history.js';
import {
  bimOpDelete, bimOpList, bimOpName, bimOpNew, bimOpOpen, bimOpRename
} from '../history/options-run.js';
import { openPropertyDlg } from '../site/property.js';
import { bimPfmOpen, bimPfmWork } from '../bim/proforma-panel.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispNum } from '../properties/palette.js';
import { bimUnAreaOr, bimUnLenOr } from '../properties/units-project.js';
import { bimAnalyzeDesign, bimDesignRec } from '../analysis/design-study.js';
import { bimZnProperty } from '../site-analysis/zoning-envelope.js';
import { bimMnCardHtml, bimMnNew } from '../site-tools/mass-numbers-run.js';
import {
  bimPkAct, bimPkCardHtml, bimPkCount, bimPkField, bimPkFollow
} from '../site-tools/parking-lot-run.js';
import { bimLsAct, bimLsCardHtml, bimLsField, bimLsFollow } from '../site-tools/lot-split-run.js';
import { bimTpDraw, bimTpMass, bimTpOf, bimTpRowHtml } from '../site-tools/start-kinds-run.js';
import { bimMbMake, bimMbNow, bimMbUnmake, bimMbUpdate } from '../site-tools/mass-remake.js';
import { bimBldValid } from '../bim/bim-model.js';
import { bimSltFold, bimSltFolded, bimSltFrom } from '../map/site-lots-run.js';
import { bimDlStart } from '../map/site-draw-run.js';
import { A3D_STU, bimStuNoZone } from '../map/site-setup.js';
import { bimDcChip, bimDcHtml, bimDcLive, bimDcSet, bimDcUseLast } from '../bim/deal-card.js';
import { bimShellSetTab } from './tool-palette.js';
import { A3D_REV } from '../core/objects-save.js';
import { bimUsageTarget } from '../bim/usages-live-areas.js';
import { bimRtIsOpen, bimRtOpen, bimRtYield } from '../bim/room-table-run.js';
import { bimBoardById } from '../sheets/boards.js';
import { bimLvGroup } from '../sheets/live-text.js';
import { bimDvFacts, bimDvMine } from '../sheets/design-views.js';
import { bimOcOpen } from '../sheets/design-options.js';
import { bimPrdGet, bimPrdNeeds, bimPresentDesign } from '../sheets/design-present.js';
import { bimRptGet } from '../sheets/report-build.js';
import { openDlg } from './touch-input.js';
import { bimViewCur, bimViewGo } from './view-tabs.js';
import { bimPaChips, bimPaSteps } from './path-steps.js';
import { bimLnkOpen } from '../io/look-link-run.js';
import { bimSgGo, bimSgPaper } from './step-go.js';
import {
  bimCsClean, bimCsDraw, bimCsName, bimCsPathHtml, bimCsPick, bimCsSeat, bimCsSync, bimCsViewsHtml
} from './clean-screen.js';

/* path-bar.js -- V368 C-13 and C-14 (docs/work-orders/v368/SPEC.md): the path always in view. At the right of the project tabs' row:
   the five steps from the site to the report, each with its state, and the design's numbers against their limits. A step pressed
   opens a card with what it is waiting for and one button; nothing runs by itself. Where the row is too short for the steps, one
   chip: the next step and how many are done. The facts are worked out once for each state of the project, never while a pointer
   is down. */
var A3D_PA={timer:0,down:false,rev:-1,objs:null,f:null,ms:0,last:'',open:'',from:null,redo:{},ctx:null,w:{}};
var BIM_PA_SAY={done:'done',todo:'not started',old:'out of date',part:'something missing'};
/* ---- the facts ---- */
function bimPbFacts(){
  var P=A3D_PA,t,d,masses=0,bld,s,e,R,N={};
  if(P.f&&P.rev===A3D_REV&&P.objs===A3D.objs)return P.f;
  t=Date.now();
  d=bimDvFacts();bld=bimBldValid(A3D.bimModel);
  A3D.objs.forEach(function(o){
    var k=bimUsageTarget(o);
    if(!bimDvMine(o))return;
    if(k==='mass')masses++;else bld=true;   /* the app's own walls and slabs are a building too */
  });
  s=bimDesignRec('sun');e=bimDesignRec('solar');R=bimRptGet();
  if(R)bimPrdNeeds().forEach(function(n){n.sheets.forEach(function(x){N[x]=1;});});
  P.f={deal:d.gfa?bimPfmWork().deal:null,d:{gfa:d.gfa,gfaMax:d.gfaMax,far:d.gfa&&d.site?d.gfa/d.site:null,farMax:d.farMax,units:d.units,unitsMax:d.unitsMax,height:d.height,heightMax:d.heightMax,
      cover:d.cover&&d.site?100*d.cover/d.site:null,coverMax:d.coverMax,storeys:d.storeys,spaces:bimPkCount(),rest:d.rest},
    p:{place:!bimSunNow(true).missing||bimStuNoZone(),lot:!!bimZnProperty(),limits:!!(d.farMax||d.heightMax),masses:masses,building:bld,changed:/^(replace|ask)$/.test(bimMbNow()),
      study:s&&e&&!s.why&&!e.why?'ok':s||e?'old':'none',sheets:R?R.boards.filter(function(id){return !!bimBoardById(id);}).length:0,missing:Object.keys(N).length}};
  P.rev=A3D_REV;P.objs=A3D.objs;P.ms=Date.now()-t;
  return P.f;
}
/* ---- words ---- */
function bimPbNum(k,v){
  return k==='gfa'?bimUnAreaOr(v,bimLvGroup(bimDispNum(v,0))+' m\u00b2'):k==='far'?bimDispNum(v,2):k==='height'?bimUnLenOr(v,bimDispNum(v,1)+' m'):k==='cover'?bimDispNum(v,1)+' %':String(Math.round(v));
}
function bimPbChipText(c){return c.label+' '+bimPbNum(c.k,c.v)+(c.over?' / '+bimPbNum(c.k,c.max):'');}
function bimPbW(t){
  var P=A3D_PA;
  if(P.w['$'+t]===undefined){
    if(!P.ctx){P.ctx=document.createElement('canvas').getContext('2d');P.ctx.font='600 11px "Segoe UI",Inter,system-ui,sans-serif';}
    P.w['$'+t]=Math.ceil(P.ctx.measureText(t).width);
  }
  return P.w['$'+t];
}
function bimPbStepW(s){return bimPbW(s.name)+31;}   /* its dot, gaps and padding (path-bar.css) */
function bimPbChipW(c){return bimPbW(bimPbChipText(c))+13;}
/* the bar for W free px: the steps and the numbers that fit, or one chip */
function bimPbOptW(t){return bimPbW(t)+29;}
function bimPbHtml(F,W,narrow){
  var S=bimPaSteps(F.p),on=bimPbShort(bimOpName(bimHist().branch)),need=22+bimPbOptW(on),done=0,next=null,C,t,h='';
  S.forEach(function(s){need+=bimPbStepW(s);if(s.state==='done')done++;if(s.next)next=s;});
  if(narrow||W<need){
    t=next?'Next: '+next.name:'All done';
    if(W<bimPbW(t+' '+done+'/5')+30)t='';
    return '<button type="button" class="a3d-pa chip'+(next?' '+next.state:' done')+'" data-pa="all" aria-haspopup="dialog" aria-label="The path: '+done+' of 5 steps done'+(next?', next '+next.name:'')+'">'+
      '<i></i>'+(t?bimEsc(t)+' ':'')+'<b>'+done+'/5</b></button>';
  }
  h='<div class="a3d-pasteps" role="group" aria-label="From the site to the report">'+S.map(function(s){
    return '<button type="button" class="a3d-pa '+s.state+(s.next?' next':'')+'" data-pa="'+s.id+'" aria-haspopup="dialog" title="'+bimEsc(s.say)+'" aria-label="'+s.name+': '+BIM_PA_SAY[s.state]+(s.next?', next':'')+'"><i></i>'+s.name+'</button>';
  }).join('')+'</div>';
  var deal='';
  if(F.deal){
    t=bimDcChip(F.deal);
    if(need+bimPbOptW(t)<=W){
      need+=bimPbOptW(t);
      deal='<button type="button" class="a3d-pa opt" data-pa="deal" aria-haspopup="dialog" title="What it costs and earns">'+t+'</button>';
    }
  }
  C=bimPaChips(F.d,W-need-12,bimPbChipW);
  if(C.length)h='<button type="button" class="a3d-panums" data-pa="nums" aria-haspopup="dialog" aria-label="The design\'s numbers">'+C.map(function(c){
    return '<span'+(c.over?' class="over" title="Over the limit of '+bimPbNum(c.k,c.max)+'"':'')+'>'+bimEsc(bimPbChipText(c))+'</span>';}).join('')+'</button>'+h;
  return '<button type="button" class="a3d-pa opt" data-pa="options" aria-haspopup="dialog" title="Design options" aria-label="'+bimEsc(on)+': design options">'+bimEsc(on)+'</button>'+deal+h;
}
function bimPbNumsHtml(F){
  var C=bimPaChips(F.d,1e9,function(){return 0;});
  if(!C.length)return '<p>The numbers come with the first mass.</p>';
  return '<table>'+C.map(function(c){return '<tr'+(c.over?' class="over"':'')+'><th scope="row">'+c.label+'</th><td>'+bimPbNum(c.k,c.v)+'</td><td>'+(c.max===null?'':(c.over?'over the limit of ':'limit ')+bimPbNum(c.k,c.max))+'</td></tr>';}).join('')+'</table>'+
    (F.d.rest>0?'<p>'+bimPbNum('gfa',F.d.rest)+' of the GFA has no usage yet: counted whole, with no homes.</p>':'')+
    (F.deal?'<button type="button" class="a3d-btn" data-paact="deal">'+bimDcChip(F.deal)+'</button>':'');
}
/* V385: the ready templates, while nothing is drawn */
function bimPbTemplate(F){return !F.p.masses&&!F.p.building&&!(F.d.gfa>0);}
/* a step's one button: its words */
function bimPbLabel(s,F){
  if(s.act==='mass')return F.p.building&&A3D.objs.some(function(o){return !!o.made;})?'Change the masses':s.state==='done'?'Draw another mass':bimPbTemplate(F)&&bimTpOf()?bimTpOf().draw:'Draw a mass';   /* __acad3dV385 */
  return {location:'Set the location',drawlot:'Draw the lot',makebuilding:F.p.changed?'Update the building':'Make building',building:'Open it in BIM',
    analyzedesign:s.state==='todo'?'Analyze design':'Analyze again',presentdesign:'Present design'}[s.act]||'';
}
var BIM_PA_GO={site:['Zoning limits','zoning'],analyze:['Open Analyze','analyses'],present:['Open Presentation','presentation']};
/* V377: on the clean screen a step's name in the list of all of them makes it the step in use */
function bimPbStepName(s){return bimCsClean()&&A3D_PA.open==='all'?'<button type="button" class="a3d-castep" data-paact="step:'+s.id+'">'+s.name+'</button>':'<b>'+s.name+'</b>';}
function bimPbStepHtml(s,F){
  var g=BIM_PA_GO[s.id],b=bimPbLabel(s,F);
  if(s.id==='site'&&!F.p.lot)g=null;
  if(s.id==='site')return bimPbSiteHtml(s,F,b,g);
  return '<div class="a3d-pacs '+s.state+'"><div class="a3d-pact"><i></i>'+bimPbStepName(s)+'<span>'+bimEsc(s.say===b||s.act==='mass'&&s.state==='todo'?'Not started':s.say)+'</span></div>'+
    (s.id==='mass'?bimMnCardHtml()+(F.p.masses||F.p.building||F.d.spaces!=null?bimPkCardHtml():''):'')+(s.id==='analyze'?bimPbZoneHtml():'')+   /* __acad3dV371 */
    (b||g?'<div class="a3d-pacb">'+(b?'<button type="button" class="a3d-btn'+(s.next?' a3d-btn-pri':'')+'" data-paact="'+s.act+'">'+bimEsc(b)+'</button>':'')+
    (s.act==='mass'?'<button type="button" class="a3d-btn" data-paact="shape">Another shape</button>':'')+(s.id==='present'&&(F.p.masses||F.p.building)?'<button type="button" class="a3d-btn" data-paact="looklink">Send a link to look</button>':'')+   /* __acad3dV401 */
    (g?'<button type="button" class="a3d-btn" data-paact="go:'+g[1]+'">'+g[0]+'</button>':'')+'</div>':'')+(s.id==='mass'&&bimPbTemplate(F)?bimTpRowHtml():'')+bimCsViewsHtml(s.id)+'</div>';
}
/* V373: Analyze has no time zone and it did not come: the offset can be typed */
function bimPbZoneHtml(){
  if(!A3D_STU.why||!bimStuNoZone())return '';
  return '<p>The time zone did not come: '+bimEsc(A3D_STU.why)+'. Type the hours from UTC, such as -5 for New York in winter.</p>'+
    '<form class="a3d-pafind" data-pbtz="1"><input type="number" step="any" min="-12" max="14" required placeholder="Hours from UTC" aria-label="Hours from UTC"><button type="submit" class="a3d-btn a3d-btn-pri">Analyze</button></form>';
}
/* V370: the Site step: an address first, then the ways there were */
function bimPbSiteHtml(s,F,b,g){
  function btn(act,t,pri){return '<button type="button" class="a3d-btn'+(pri?' a3d-btn-pri':'')+'" data-paact="'+act+'">'+bimEsc(t)+'</button>';}
  return '<div class="a3d-pacs '+s.state+'"><div class="a3d-pact"><i></i>'+bimPbStepName(s)+'<span>'+bimEsc(s.state==='done'?s.say:F.p.place?'Find the lot':'Start with the address')+'</span></div>'+
    '<form class="a3d-pafind" data-pbaddr="1"><input type="search" maxlength="200" placeholder="Street and town" aria-label="The site\'s address" value="'+bimEsc(A3D_PA.addr||A3D.site&&A3D.site.address||'')+'"><button type="submit" class="a3d-btn'+(s.next?' a3d-btn-pri':'')+'">Find</button></form>'+
    '<div class="a3d-pacb">'+(bimSltFolded()?btn('lotcard','About this lot'):'')+(F.p.place&&!F.p.lot?btn('lots','Lots around the location'):'')+(b?btn(s.act,b):'')+(s.act==='drawlot'?btn('property','Type its bearings'):'')+(g?btn('go:'+g[1],g[0]):'')+'</div>'+(F.p.lot?bimLsCardHtml():'')+bimCsViewsHtml(s.id)+'</div>';
}
function bimPbCardHtml(k,F){
  if(k==='deal'||A3D_PA.more==='deal')return bimDcHtml();
  var S=bimPaSteps(F.p);
  return k==='options'?bimPbOptHtml(false):k==='nums'?bimPbNumsHtml(F):k==='all'?bimPbOptHtml(true)+'<div class="a3d-pacb"><button type="button" class="a3d-btn" data-paact="program">Program, the room table</button></div>'+S.map(function(s){return bimPbStepHtml(s,F);}).join('')+bimPbNumsHtml(F):
    S.filter(function(s){return s.id===k;}).map(function(s){return bimPbStepHtml(s,F);}).join('');
}
/* V369: the options; short, as part of the phone's card, one line that opens the rest */
function bimPbShort(t){return t.length>18?t.slice(0,17)+'\u2026':t;}
function bimPbOptHtml(short){
  var L=bimOpList(),P=A3D_PA,h='<div class="a3d-opm">';
  function b(act,t,cur){return '<button type="button" class="a3d-opi"'+(cur===undefined?'':' aria-current="'+!!cur+'"')+' data-paact="'+bimEsc(act)+'">'+(cur===undefined?'':'<i></i>')+bimEsc(t)+'</button>';}
  if(short&&!P.more)return h+b('op:more',L.filter(function(o){return o.current;})[0].name+': design options',true)+'</div>';
  h+=L.map(function(o){return b('op:open:'+o.branch,o.name,o.current);}).join('')+'<hr>';
  if(P.more==='name')return h+'<form data-pbname="1"><input type="text" maxlength="40" aria-label="The option\'s name" value="'+bimEsc(bimOpName(bimHist().branch))+'"><button type="submit" class="a3d-btn a3d-btn-pri">Rename</button></form></div>';
  return h+b('op:copy','New option: a copy of this one')+b('op:empty','New option: an empty site')+(L.length>1?b('op:compare','Compare options'):'')+b('op:rename','Rename this option')+(L.length>1?b('op:delete','Delete this option'):'')+'</div>';
}
function bimPbMenu(){bimPbDraw();bimPbOpen('options')||(A3D_PA.more='menu',bimPbOpen('all'));return true;}
/* ---- live ---- */
var BIM_PA_SAID=/^(site|mass|building|analyze|present)$/;
function bimPbDraw(){
  if(bimRtIsOpen()&&(document.body.classList.contains('acad-startpage')||bimViewCur()!=='own'||bimSgPaper()))bimRtOpen(false);   /* __acad3dV392: something else has the drawing's place */
  var row=document.getElementById('acad-doctabs'),sh=document.getElementById('acad-shell'),b,r,last,W,h,F,P=A3D_PA;
  if(!row||!sh)return false;
  b=document.getElementById('a3d-path');
  if(!b){
    b=document.createElement('div');b.id='a3d-path';b.setAttribute('role','navigation');b.setAttribute('aria-label','Site to report');
    b.addEventListener('click',function(ev){var t=ev.target.closest&&ev.target.closest('[data-pa]'),k=t&&t.getAttribute('data-pa');if(!t)return;if(k==='program'){bimPbOpen('');bimRtOpen();return;}if(P.open!==k){if(BIM_PA_SAID.test(k))bimRtYield(k==='present');bimSgGo(k);}bimCsPick(k);bimPbOpen(P.open===k?'':k);});   /* __acad3dV377: a step pressed is the step in use */
    sh.appendChild(b);bimCsSeat(b);
  }
  bimCsName();
  if(document.body.classList.contains('acad-startpage')||!A3D_DOCS.active){b.style.display='none';bimPbOpen('');return false;}
  b.style.display='';
  F=bimPbFacts();
  r=row.getBoundingClientRect();last=row.lastElementChild?row.lastElementChild.getBoundingClientRect().right:r.left;
  W=Math.floor(r.right-last-14);
  h=bimCsClean()?bimCsPathHtml(bimPaSteps(F.p),window.innerWidth,'<button type="button" class="a3d-pa opt" data-pa="options" aria-haspopup="dialog" title="Design options">'+bimEsc(bimPbShort(bimOpName(bimHist().branch)))+'</button>'):bimPbHtml(F,W,window.innerWidth<760);
  b.style.top=row.offsetTop+'px';b.style.height=row.offsetHeight+'px';
  var pricing=P.open==='deal'||P.more==='deal';
  if(pricing)bimDcLive();
  if(h!==P.last){
    b.innerHTML=h;P.last=h;
    if(!pricing&&P.open&&P.more!=='name'&&!document.querySelector('#a3d-pacard input:focus,#a3d-pacard select:focus'))bimPbOpen(bimPbAt(P.open)?P.open:'');   /* the card follows what it says */
  }
  if(bimCsClean()){bimCsDraw(F);bimPbPlace();}   /* __acad3dV377: the step's tools and the numbers in the drawing's corner */
  return true;
}
function bimPbAt(k){return document.querySelector('#a3d-path [data-pa="'+k+'"]')||bimCsClean()&&document.querySelector('#a3d-cnums [data-pa="'+k+'"]')||null;}
/* __acad3dV402: how far down a card starts. from: under its button; x, w: its left edge and width; n: the numbers' box, or null */
function bimPbTop(from,x,w,n){return n&&n.width&&n.height&&n.bottom>from&&x<n.right&&x+w>n.left?n.bottom+6:from;}
/* the open card, under its button, and under the numbers where the two would meet; as tall as there is room for */
function bimPbPlace(){
  var c=document.getElementById('a3d-pacard'),t=c&&bimPbAt(A3D_PA.open),e=document.getElementById('a3d-cnums'),top;
  if(!t)return;
  top=Math.round(bimPbTop(t.getBoundingClientRect().bottom+4,parseFloat(c.style.left),c.offsetWidth,e&&!e.contains(t)?e.getBoundingClientRect():null));
  c.style.top=top+'px';
  c.style.maxHeight=Math.round(Math.max(120,Math.min(window.innerHeight*0.7,window.innerHeight-top-8)))+'px';
}
function bimPbOpen(k){
  var P=A3D_PA,c,t,r,w,had,fresh=P.open!==k;
  if(k&&fresh)bimCsPick(k);   /* __acad3dV417: the step whose card opens is the step in use: a mass drawn left Site marked beside Mass */
  c=document.getElementById('a3d-pacard');t=k&&bimPbAt(k);
  if(!t){
    if(!c)return false;
    P.more='';had=c.contains(document.activeElement);
    c.parentNode.removeChild(c);
    t=bimPbAt(P.open);P.open='';
    bimCsSync(true);
    if(t){t.setAttribute('aria-expanded','false');if(had)t.focus();}
    return false;
  }
  if(!c){
    c=document.createElement('div');c.id='a3d-pacard';c.setAttribute('role','dialog');
    c.addEventListener('click',function(ev){var x=ev.target.closest&&ev.target.closest('[data-paact]');if(x)bimPbAct(x.getAttribute('data-paact'));});
    c.addEventListener('change',function(ev){
      var key=ev.target.getAttribute('data-dc');
      if(key)bimDcSet(key,ev.target.value);
      if(ev.target.getAttribute('data-pk'))bimPkField(ev.target);   /* __acad3dV396 */
      if(ev.target.getAttribute('data-ls'))bimLsField(ev.target);   /* __acad3dV397 */
    });
    c.addEventListener('submit',function(ev){
      var r;
      ev.preventDefault();
      if(ev.target.getAttribute('data-pbaddr')){
        P.addr=ev.target.querySelector('input').value;
        if(!/\S/.test(P.addr))return;
        bimPbOpen('');if(bimViewCur()!=='own')bimViewGo('own');
        bimSltFrom(P.addr).then(function(){P.addr='';});
        return;
      }
      if(ev.target.getAttribute('data-pbtz')){
        r=parseFloat(ev.target.querySelector('input').value);
        if(bimSetSun('tz',r)!==false&&!bimStuNoZone()){bimPbOpen('');bimAnalyzeDesign();}
        return;
      }
      r=bimOpRename(bimHist().branch,ev.target.querySelector('input').value);
      if(r.error){a3dToast(r.error);return;}
      P.more='';bimPbOpen('');bimPbDraw();
    });
    document.body.appendChild(c);
  }
  if(fresh&&k!=='site')bimSltFold(true);   /* __acad3dV384: one card at a time */
  if(fresh&&P.more==='deal')P.more='';
  P.open=k;
  had=c.contains(document.activeElement);
  document.querySelectorAll('#a3d-path [data-pa],#a3d-cnums [data-pa]').forEach(function(x){x.setAttribute('aria-expanded',String(x===t));});
  c.setAttribute('aria-label',k==='deal'||P.more==='deal'?'Yield on cost':k==='nums'?'The design\'s numbers':k==='all'?'The path from the site to the report':t.textContent);
  c.innerHTML=bimPbCardHtml(k,bimPbFacts());
  r=t.getBoundingClientRect();w=c.offsetWidth;
  c.style.left=Math.round(Math.max(8,Math.min(window.innerWidth-w-8,r.left)))+'px';
  bimPbPlace();
  if((fresh||had)&&c.querySelector('button'))(k==='site'&&c.querySelector('input')||c.querySelector('button')).focus();
  return true;
}
/* __acad3dV397: one part of the open card, the one of this class, written again where it stands (html gives it): the focus and the rest of the
   card stay. After the press or the Tab that asked for it, and never with a pointer down: then with the path's next tick */
function bimPbRedo(cls,html){A3D_PA.redo[cls]=html;setTimeout(bimPbRedoNow,0);return true;}
function bimPbRedoNow(){
  var P=A3D_PA,R=P.redo;
  if(P.down)return;
  P.redo={};
  Object.keys(R).forEach(function(cls){
    var c=document.querySelector('#a3d-pacard .'+cls),f=document.activeElement,t=document.createElement('div'),k,n;
    if(!c)return;
    t.innerHTML=R[cls]();n=t.firstChild;
    if(!n){bimPbOpen(P.open);return;}
    k=c.contains(f)?['data-ls','data-pk','data-paact'].filter(function(a){return f.hasAttribute(a);})[0]:'';
    k=k?'['+k+'="'+f.getAttribute(k)+'"]':'';
    f=c.contains(f)?f:null;
    c.parentNode.replaceChild(n,c);
    f=f&&(k&&n.querySelector(k)||n.querySelector('button'));
    if(f)f.focus();
  });
}
/* a card's button */
function bimPbAct(a){
  if(a==='program'){bimPbOpen('');return bimRtOpen(true);}   /* __acad3dV392 */
  if(a==='deal'){
    if(bimPbAt('deal'))return bimPbOpen('deal');
    A3D_PA.more='deal';return bimPbOpen(A3D_PA.open||(bimPbAt('all')?'all':'mass'));
  }
  if(a==='dc:last'){bimDcUseLast();return bimPbOpen(A3D_PA.open);}
  if(a.indexOf('pk:')===0)return bimPkAct(a.slice(3));   /* __acad3dV396 */
  if(a.indexOf('ls:')===0)return bimLsAct(a.slice(3));   /* __acad3dV397 */
  if(a==='dc:lines'){bimPbOpen('');return bimPfmOpen();}
  if(a==='op:more'||a==='op:rename'){
    A3D_PA.more=a==='op:more'?'menu':'name';bimPbOpen(A3D_PA.open);
    a=document.querySelector('#a3d-pacard input');if(a){a.focus();a.select();}
    return true;
  }
  bimPbOpen('');
  if(a.indexOf('step:')===0){bimSgGo(a.slice(5));return bimCsPick(a.slice(5));}   /* __acad3dV377 */
  if(a.indexOf('view:')===0){bimViewGo(a.slice(5));return true;}
  if(a.indexOf('op:')===0){
    if(a==='op:compare')bimOcOpen();
    else if(a==='op:delete')bimOpDelete();
    else if(a==='op:copy'||a==='op:empty')bimOpNew(a.slice(3));
    else bimOpOpen(a.slice(8));
    return true;
  }
  if(a==='building'){bimShellSetTab('bimcraft');return true;}
  if(bimViewCur()!=='own')bimViewGo('own');
  if(a==='lotcard')bimSltFold(false);   /* __acad3dV384 */
  else if(a==='looklink')bimLnkOpen();   /* __acad3dV401 */
  else if(a==='lots')bimSltFrom(null);
  else if(a==='location')bimPrdGet('location');
  else if(a==='drawlot')bimDlStart();   /* __acad3dV386 */
  else if(a==='property')openPropertyDlg(null);
  else if(a==='mass'){if(A3D.objs.some(function(o){return !!o.made;}))bimMbUnmake('');else bimTpMass();}
  else if(a==='plain')bimMnNew();
  else if(a.indexOf('kind:')===0)bimTpDraw(a.slice(5));
  else if(a==='shape')openDlg('box');
  else if(a==='makebuilding'){
    if(/^(replace|ask)$/.test(bimMbNow()))bimMbUpdate();
    else bimMbMake(A3D.objs.filter(function(o){return bimUsageTarget(o)==='mass'&&bimDvMine(o);}).map(function(o){return o.id;}));
  }
  else if(a==='analyzedesign')bimAnalyzeDesign();
  else if(a==='presentdesign')bimPresentDesign();
  else if(a==='go:presentation')bimShellSetTab('presentation');
  else if(a.indexOf('go:')===0)bimPrdGet(a.slice(3));
  return true;
}
function bimPbTick(){
  if(document.hidden||A3D_PA.down)return;
  try{bimPbRedoNow();bimLsFollow();bimPkFollow();bimPbDraw();}catch(e){if(!A3D_PA.bad){A3D_PA.bad=true;console.warn('[BIM] The path bar could not be drawn',e);}}
}
function bimPbStart(){
  var P=A3D_PA;
  if(P.timer)return;
  window.addEventListener('pointerdown',function(ev){
    P.down=true;
    if(P.open&&ev.target.closest&&!ev.target.closest('#a3d-pacard')&&!ev.target.closest('#a3d-path,#a3d-cnums'))bimPbOpen('');
  },true);
  ['pointerup','pointercancel','blur'].forEach(function(n){window.addEventListener(n,function(){P.down=false;},true);});
  document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&P.open){ev.preventDefault();ev.stopPropagation();bimPbOpen('');}},true);
  window.addEventListener('resize',function(){bimPbOpen('');bimPbTick();});
  P.timer=setInterval(bimPbTick,500);
  bimPbTick();
}
export {
  A3D_PA, BIM_PA_SAY, bimPbAct, bimPbDraw, bimPbFacts, bimPbMenu, bimPbNum, bimPbOpen, bimPbRedo, bimPbStart
};
