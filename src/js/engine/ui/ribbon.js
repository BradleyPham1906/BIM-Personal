import { A3D_BCA, bimCraftAppAct } from '../bim/bimcraft-app.js';
import { bimBprGo } from '../bim/bim-press.js';
import { A3D_CCA, civilCraftAppAct, civilCraftAppCmd, civilCraftAppModel } from '../civil/civilcraft-app.js';
import { A3D_KCA, cadCraftAppAct, cadCraftAppCmd, cadCraftAppModel } from '../cad/cadcraft-app.js';
import { A3D_PCA, partCraftAppAct, partCraftAppCmd, partCraftAppModel } from '../parts/partcraft-app.js';
import {
  A3D_TCA, takeoffCraftAppAct, takeoffCraftAppCmd, takeoffCraftAppModel
} from '../takeoff/takeoffcraft-app.js';
import {
  A3D_MCA, markupCraftAppAct, markupCraftAppCmd, markupCraftAppModel
} from '../markup/markupcraft-app.js';
import { A3D_MDC, modelCraftAppAct, modelCraftAppCmd, modelCraftAppModel } from '../model/modelcraft-app.js';
import {
  A3D_DTC, detailCraftAppAct, detailCraftAppCmd, detailCraftAppModel
} from '../detail/detailcraft-app.js';
import { paint } from '../map/terrain-3d.js';
import { bimShellSetTab, fitScene } from './tool-palette.js';
import {
  A3DR_TABS, A3D_DISC_CUR, a3drIcon, a3drIsUnimpl, a3drLabel, bimDockPins
} from './discipline-tabs.js';
import { bimAtOf, bimAtTools } from './all-tools.js';
import { bimUiMenu } from './revit-dock.js';
import {
  bimWsButton, bimWsChoose, bimWsCur, bimWsHere, bimWsMenu, bimWsModel, bimWsOf
} from './workspaces.js';
import { bimViewById, bimViewGo, bimViewOfTab, bimViewsRow } from './view-tabs.js';
import { bimWsrBuild, bimWsrCraft, bimWsrOn, bimWsrOwn } from './ws-ribbon.js';
import { bimCdockSync } from './craft-docks.js';
import { bimCsClean, bimCsPin } from './clean-screen.js';
import { HUB_CRAFTS, HUB_MANIFESTS } from '../hub/manifests.js';
import { hubRibbonModel, hubRun } from '../hub/hub.js';
import { bimDockLabelsOn, bimRunAct } from './dock-tooltips.js';
import { bimLoadUIPanelPrefs } from './build-ui.js';

/* ribbon.js -- V318: one Revit-style ribbon and one view control bar for the whole app, both modes. The owner, 2026-11-29:
   "this nav bar should just be our main nav not just BIM mode"; "we missing this feature on our main app" (the view
   control bar); the BIM mode "still feel like an app in an app". Revit's layout (the owner's figures): the quick access
   row (the app's top bar), the ribbon's tabs and panels with large tools and stacks of small ones, the options bar, the
   drawing area, the view control bar and the status bar.
   - In the app's own modes the ribbon is built from the app's tab and panel definitions (discipline-tabs.js A3DR_TABS),
     its tools run by bimRunAct, as the dock ran them; the floating dock is hidden on desktop.
   - In the BIM mode the ribbon shows BimCraft's own (its AutoRev workspace: tabs [role=tab][data-ws-tab], groups
     section.ws-group with their titles, tools button.ws-tool[data-ws-command] large or in a .ws-stack), read from its
     page and pressed there, so every tool is BimCraft's; BimCraft's own title row, tabs and ribbon are hidden
     (brand.css, html.a3d-embedded), its options bar kept just under this ribbon, as Revit has it.
   - The view control bar is in the app's status bar: Zoom to fit in the app's modes; in the BIM mode BimCraft's scale,
     detail level, View Range and Zoom to Fit, mirrored and passed on. Phones keep the dock (no room for a ribbon). */

var A3D_RIB={full:null,on:false,mode:'design',tab:'arch',obs:null,frameDoc:null,raf:0,xtab:null,drop:null};
/* __acad3dV337c: the sister apps' tabs (hub/manifests.js HUB_CRAFTS), by id */
/* __acad3dV338: the tab a sister app's mode goes back to when one of the app's tabs is chosen: the one it came from,
   unless that was another mode (BIM, a sister app) */
function bimRibPrev(p){
  var i;if(!p||p==='bimcraft')return 'browser';
  for(i=0;i<HUB_CRAFTS.length;i++)if(HUB_CRAFTS[i].rail===p)return 'browser';
  return p;
}
function bimRibCraftOf(id){var i;for(i=0;i<HUB_CRAFTS.length;i++)if(HUB_CRAFTS[i].id===id)return HUB_CRAFTS[i];return null;}

/* ---- pure (tests/unit/ribbon.test.mjs) ---- */
/* the app's tabs as the ribbon's model: tabs [{id, name, panels: [{title, big: [tool], small: [tool]}]}]; a tool
   {id, label, icon, off}; labels and icons come from the given readers */
function bimRibModel(tabs,label,icon,unimpl){
  return (tabs||[]).map(function(t){
    return {id:t.id,name:t.name,panels:(t.panels||[]).map(function(p){
      var tool=function(e){var a=typeof e==='string'?e:e.act;return {id:a,label:(typeof e==='object'&&e.label)||label(a),icon:icon(a),off:!!unimpl(a)};};
      return {title:p.t||'',big:(p.big||[]).map(tool),small:(p.small||[]).map(tool)};
    })};
  });
}
/* __acad3dV323: where a tool of BimCraft's that its Revit-style ribbon leaves out (its 3D view's toolbar, its title bar)
   goes in the ribbon: [tab id, panel title], by the tool's data attribute; one not known here goes to Add-Ins, so a tool
   BimCraft adds later is never out of reach. The owner, 2026-11-29: "We dont leave them out. Only add them in. The revit
   style layout nav is the framework standard, we add stuff around that". */
var BIM_RIB_PLACE=[
  ['data-view','','view','3D Views'],['data-toggle','section','view','3D Views'],['data-toggle','measure','view','3D Views'],
  ['data-toggle','edges','view','Graphics'],['data-toggle','spaces','view','Graphics'],['data-vis','','view','Visibility'],
  ['data-model-layout','','view','Windows'],['data-model-toggle','','view','Windows'],
  ['data-toggle','walk','view','Presentation'],['data-render-open','','view','Presentation'],['data-live-open','','view','Presentation'],
  ['data-live-window','','view','Presentation'],['data-xr-enter','','view','Presentation'],['data-saved-views','','view','Presentation'],
  ['data-paint-open','','view','Presentation'],
  ['data-ws-command','open','insert','BIM File'],['data-ws-command','save','insert','BIM File'],
  ['data-glb-export','','insert','Export'],['data-gltf-export','','insert','Export'],['data-usd-export','','insert','Export'],
  ['data-ifcx-export','','insert','Export'],['data-dae-export','','insert','Export'],
  ['data-cloud-open','','insert','Reality Capture'],['data-cloud-register','','insert','Reality Capture'],['data-map-open','','insert','Reality Capture'],
  ['data-lib-tool','','insert','Library'],['data-sym-toolbar','','insert','Library'],
  ['data-act','','modify','Clipboard'],['data-ws-inventory','','manage','Help']
];
function bimRibPlace(attrs){
  var i,r;attrs=attrs||{};
  for(i=0;i<BIM_RIB_PLACE.length;i++){r=BIM_RIB_PLACE[i];if(r[0] in attrs&&(!r[1]||attrs[r[0]]===r[1]))return [r[2],r[3]];}
  return ['add-ins','Add-Ins'];
}
/* a tool's words without its shortcut ("Cut Ctrl+X" with the shortcut "Ctrl+X": "Cut"), the shortcut kept for its tip */
function bimRibLabel(text,kbd){
  var t=String(text||'').replace(/\s+/g,' ').trim(),k=String(kbd||'').replace(/\s+/g,' ').trim();
  if(k&&t.length>k.length&&t.slice(-k.length)===k)t=t.slice(0,-k.length).trim();
  return {label:t,key:k};
}
/* small tools in columns of three, as Revit stacks them */
function bimRibStacks(list,n){var out=[],i;n=n||3;for(i=0;i<list.length;i+=n)out.push(list.slice(i,i+n));return out;}

/* ---- the ribbon ---- */
function bimRibEsc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function bimRibTool(t,big,attr){
  attr=t.attr||attr;   /* __acad3dV349c: a tool may say how it is pressed (a workspace's tab mixes apps) */
  return '<button type="button" class="a3d-rib-tool'+(big?' a3d-rib-big':'')+(t.on?' on':'')+'" '+attr+'="'+bimRibEsc(t.id)+'"'+(t.off?' aria-disabled="true"':'')+
    ' title="'+bimRibEsc(t.title||t.label)+'">'+(t.icon||'')+'<span>'+bimRibEsc(t.label)+'</span></button>';
}
function bimRibColumns(list,attr){return bimRibStacks(list).map(function(s){return '<div class="a3d-rib-stack">'+s.map(function(t){return bimRibTool(t,false,attr);}).join('')+'</div>';}).join('');}
/* the tools a group of BimCraft's keeps under its own arrow (since its 0.16): dropped down from the panel, as a folded panel's are;
   in a folded panel they are with its others (ribbon.css) */
function bimRibMore(p,attr){
  if(!p.more||!p.more.length)return '';
  var t=bimRibEsc(p.title),say='More '+t+' tools';
  return '<div class="a3d-rib-collapsed a3d-rib-more"><button type="button" class="a3d-rib-tool a3d-rib-big a3d-rib-drop" data-ribdrop="'+t+': more" aria-expanded="false" aria-label="'+say+'" title="'+say+'">'+
    BIM_RIB_DROPICON+'<span>More \u25be</span></button><div class="a3d-rib-tools">'+bimRibColumns(p.more,attr)+'</div></div>';
}
var BIM_RIB_DROPICON='<svg viewBox="0 0 18 18" aria-hidden="true"><rect x="3" y="3" width="12" height="12" rx="2" fill="none" stroke="currentColor"/><path d="M6.5 8l2.5 2.5L11.5 8" fill="none" stroke="currentColor"/></svg>';
function bimRibHtml(model,cur,attr,extra,tabsEnd){
  var tab=null,i,h='<div class="a3d-rib-tabs" role="tablist">';
  for(i=0;i<model.length;i++){if(model[i].id===cur||(!tab&&i===model.length-1&&!cur))tab=model[i];}
  if(!tab)tab=model[0];
  for(i=0;i<model.length;i++)h+='<button type="button" role="tab" class="a3d-rib-tab'+(model[i]===tab?' on':'')+(model[i].now?' now':'')+'" aria-selected="'+(model[i]===tab)+'" data-ribtab="'+bimRibEsc(model[i].id)+'">'+bimRibEsc(model[i].name)+'</button>';
  h+=(tabsEnd||'')+'</div><div class="a3d-rib-panels">';
  if(tab)tab.panels.forEach(function(p){
    h+='<section class="a3d-rib-panel"><div class="a3d-rib-tools">'+p.big.map(function(t){return bimRibTool(t,true,attr);}).join('')+
      bimRibColumns(p.small,attr)+bimRibMore(p,attr)+
      '</div><div class="a3d-rib-title">'+bimRibEsc(p.title)+'</div></section>';
  });
  return h+(extra||'')+'</div>';
}
/* the ribbon in place (desktop only), under the top bar's project tabs */
function bimRibEnsure(){
  if(A3D_RIB.on)return document.getElementById('a3d-ribbon');
  var sh=document.getElementById('acad-shell');
  if(!sh||document.body.classList.contains('a3d-tier-phone'))return null;
  var el=document.createElement('div');el.id='a3d-ribbon';el.className='a3d-rib';
  sh.appendChild(el);
  document.body.classList.add('a3d-ribbon');
  A3D_RIB.on=true;
  el.addEventListener('click',function(ev){
    var t=ev.target&&ev.target.closest&&ev.target.closest('[data-ribtab],[data-ribact],[data-ribbim],[data-ribbca],[data-ribcca],[data-ribciv],[data-ribkca],[data-ribcad],[data-ribpca],[data-ribpart],[data-ribtca],[data-ribtko],[data-ribmca],[data-ribmkp],[data-ribmdc],[data-ribmdl],[data-ribdtc],[data-ribdtl],[data-ribui],[data-ribws],[data-ribdrop],[data-ribview],[data-ribcraft]');
    if(!t)return;
    if(t.hasAttribute('data-ribview')){bimViewGo(t.getAttribute('data-ribview'));return;}   /* __acad3dV349b: a view */
    if(t.hasAttribute('data-ribui')){bimUiMenu(t);return;}   /* __acad3dV322: View > User Interface */
    if(t.hasAttribute('data-ribws')){bimWsMenu(t,A3D_RIB.full,function(o){if(o&&o.tab)bimRibTab(o.tab);else bimRibRender();});return;}   /* __acad3dV347b: the workspace */
    if(t.hasAttribute('data-ribdrop')){bimRibDrop(t);return;}   /* __acad3dV323: a collapsed panel */
    if(t.hasAttribute('data-ribtab')){bimRibTab(t.getAttribute('data-ribtab'));return;}
    if(t.getAttribute('aria-disabled')==='true'&&!/^(?!x:)./.test(t.getAttribute('data-ribbim')||''))return;   /* __acad3dV373: a building tool waits for the building, or says why it is off */
    if(t.hasAttribute('data-ribact')&&t.getAttribute('data-ribact').indexOf('hub:')===0){var hc=t.getAttribute('data-ribact').slice(4).split('@');hubRun(hc[0],hc[1]);return;}   /* __acad3dV328 */
    if(t.hasAttribute('data-ribcraft')){bimWsrCraft(t.getAttribute('data-ribcraft'));return;}   /* __acad3dV349c */
    if(t.hasAttribute('data-ribact')){var ra=t.getAttribute('data-ribact'),rr=function(a){try{bimRunAct(a);}catch(e){console.warn('[BIM] Ribbon: '+a,e);}};if(bimWsrOn())bimWsrOwn(ra,rr);else rr(ra);return;}
    if(t.hasAttribute('data-ribbim')){var rb=t.getAttribute('data-ribbim');
      if(rb.indexOf('x:')===0){bimRibBimPress('.bc-toolbar[data-toolbar] '+rb.slice(2))||bimRibBimPress('.ws-titlebar '+rb.slice(2));return;}   /* __acad3dV323 */
      bimBprGo({label:(t.textContent||rb).replace(/\s+/g,' ').replace(/^ | $/g,''),sel:'[data-ws-block="ribbon"][data-ws-command="'+rb+'"]'});return;}
    if(t.hasAttribute('data-ribbca'))bimCraftAppAct(t.getAttribute('data-ribbca'));
    if(t.hasAttribute('data-ribcca'))civilCraftAppAct(t.getAttribute('data-ribcca'));   /* __acad3dV337c */
    if(t.hasAttribute('data-ribciv')){civilCraftAppCmd(t.getAttribute('data-ribciv'));setTimeout(bimRibRender,80);}
    if(t.hasAttribute('data-ribkca'))cadCraftAppAct(t.getAttribute('data-ribkca'));   /* __acad3dV338 */
    if(t.hasAttribute('data-ribcad')){cadCraftAppCmd(t.getAttribute('data-ribcad'));setTimeout(bimRibRender,80);}
    if(t.hasAttribute('data-ribpca'))partCraftAppAct(t.getAttribute('data-ribpca'));   /* __acad3dV339 */
    if(t.hasAttribute('data-ribpart')){partCraftAppCmd(t.getAttribute('data-ribpart'));setTimeout(bimRibRender,80);}
    if(t.hasAttribute('data-ribtca'))takeoffCraftAppAct(t.getAttribute('data-ribtca'));   /* __acad3dV341 */
    if(t.hasAttribute('data-ribtko')){takeoffCraftAppCmd(t.getAttribute('data-ribtko'));setTimeout(bimRibRender,80);}
    if(t.hasAttribute('data-ribmca'))markupCraftAppAct(t.getAttribute('data-ribmca'));   /* __acad3dV342 */
    if(t.hasAttribute('data-ribmkp')){markupCraftAppCmd(t.getAttribute('data-ribmkp'));setTimeout(bimRibRender,80);}
    if(t.hasAttribute('data-ribmdc'))modelCraftAppAct(t.getAttribute('data-ribmdc'));   /* __acad3dV343 */
    if(t.hasAttribute('data-ribmdl')){modelCraftAppCmd(t.getAttribute('data-ribmdl'));setTimeout(bimRibRender,80);}
    if(t.hasAttribute('data-ribdtc'))detailCraftAppAct(t.getAttribute('data-ribdtc'));   /* __acad3dV344 */
    if(t.hasAttribute('data-ribdtl')){detailCraftAppCmd(t.getAttribute('data-ribdtl'));setTimeout(bimRibRender,80);}
  });
  return el;
}
function bimRibTab(id){
  A3D_RIB.drop=null;
  if(String(id).indexOf('ws:')===0){bimRibWorkspace(id.slice(3));return;}   /* __acad3dV349c: a workspace's tab */
  /* __acad3dV337c: a sister app's tab opens its mode, from either ribbon; another tab of the app's leaves it */
  var c=bimRibCraftOf(id),was=bimRibCraftOf(A3D_RIB.tab),sh=document.getElementById('a3d-shell'),cur=sh&&sh.getAttribute('data-tab');
  if(c){A3D_RIB.xtab=null;A3D_RIB.tab=id;if(cur!==c.rail)bimShellSetTab(c.rail);bimRibRender();return;}
  if(was&&A3D_RIB.mode!=='bim'){A3D_RIB.tab=id;if(cur===was.rail)bimShellSetTab(bimRibPrev(({cad:A3D_KCA,parts:A3D_PCA,takeoff:A3D_TCA,markup:A3D_MCA,model:A3D_MDC,detail:A3D_DTC}[was.id]||A3D_CCA).prev));bimRibRender();return;}
  if(A3D_RIB.mode==='bim'){A3D_RIB.xtab=null;if(!bimRibBimPress('[role="tab"][data-ws-tab="'+id+'"]')){A3D_RIB.xtab=id;bimRibRender();}return;}   /* __acad3dV323: a tab of ours (Add-Ins) */
  A3D_RIB.tab=id;bimRibRender();
}
/* __acad3dV349a: a workspace chosen from the Home page, as from the ribbon's menu; false when there is none such */
/* stay: the tab to stand on in place of the workspace's own, and no sister app opened (V374, a role's start) */
function bimRibWorkspace(id,stay){
  var t,w;
  try{t=bimWsChoose(id,A3D_RIB.full||[]);}catch(e){console.warn('[BIM] The workspace could not be chosen',e);return false;}
  if(stay)t=bimRibCraftOf(stay)?null:stay;
  else if(!t&&!A3D_RIB.on){w=bimWsOf(id);if(w&&bimRibCraftOf(w.start))t=w.start;}   /* __acad3dV374a: a phone has no ribbon to read the tabs from; the app still opens */
  if(t)bimRibTab(t);else bimRibRender();
  return true;
}
/* __acad3dV322: Revit's View > User Interface, at the tab row's right end in both modes */
function bimRibUi(){return '<button type="button" class="a3d-rib-tool" data-ribui="1" aria-haspopup="menu" title="User Interface: which panels, bars and palettes show"><span>User Interface \u25be</span></button>';}
/* __acad3dV323: Revit's narrow window: from the right, a panel that does not fit becomes one button of its title, its tools
   dropped down under it; the one dropped down stays so while the ribbon is redrawn */
function bimRibFit(el){
  var box=el.querySelector('.a3d-rib-panels'),ps,i;
  if(!box)return 0;
  ps=[].slice.call(box.querySelectorAll(':scope > section.a3d-rib-panel'));
  for(i=ps.length-1;i>=0&&box.scrollWidth>box.clientWidth+1;i--){
    var p=ps[i],t=(p.querySelector('.a3d-rib-title')||{}).textContent||'',b=document.createElement('button');
    b.type='button';b.className='a3d-rib-tool a3d-rib-big a3d-rib-drop';b.setAttribute('data-ribdrop',t);b.setAttribute('aria-expanded','false');
    b.innerHTML=BIM_RIB_DROPICON+'<span>'+bimRibEsc(t||'More')+' ▾</span>';
    p.classList.add('a3d-rib-collapsed');p.insertBefore(b,p.firstChild);
  }
  if(A3D_RIB.drop){var d=box.querySelector('[data-ribdrop="'+A3D_RIB.drop.replace(/"/g,'')+'"]');if(d)bimRibDrop(d,true);else A3D_RIB.drop=null;}
  return ps.length-1-i;
}
function bimRibDrop(b,on){
  var p=b.parentNode,r;
  [].slice.call(document.querySelectorAll('#a3d-ribbon .a3d-rib-collapsed.open')).forEach(function(x){if(x!==p){x.classList.remove('open');x.querySelector('[data-ribdrop]').setAttribute('aria-expanded','false');}});
  on=on===undefined?!p.classList.contains('open'):on;
  p.classList.toggle('open',on);b.setAttribute('aria-expanded',String(on));
  A3D_RIB.drop=on?b.getAttribute('data-ribdrop'):null;
  if(on){r=b.getBoundingClientRect();var tl=p.querySelector('.a3d-rib-tools');tl.style.top=Math.round(r.bottom+2)+'px';tl.style.left=Math.round(Math.max(8,Math.min(r.left,window.innerWidth-tl.offsetWidth-8)))+'px';}
}
/* __acad3dV416: the pinned tools (All tools' pin), the last panel of our own tabs once a person has changed what is pinned (the first set is in the ribbon's own panels); the dock they stood on gave way to the ribbon */
function bimRibPinned(ids,label,icon,names){
  if(!ids.length)return '';
  return '<section class="a3d-rib-panel a3d-rib-pinned'+(names?'':' a3d-rib-bare')+'"><div class="a3d-rib-tools">'+
    bimRibColumns(ids.map(function(a){return {id:a,label:label(a),icon:icon(a)};}),'data-ribact')+'</div><div class="a3d-rib-title">Pinned</div></section>';
}
/* __acad3dV408: the clean screen's tabs, and the sister app's that is open */
function bimRibSeven(full){
  var craft=full.filter(function(t){return t.craft&&t.id===A3D_RIB.tab;})[0];
  return bimAtTools(craft).map(function(t){return t.now?t:bimRibModel([t],a3drLabel,a3drIcon,a3drIsUnimpl)[0];});
}
/* the app's own ribbon, or the BIM mode's */
function bimRibRender(){
  var el=bimRibEnsure();
  if(!el)return false;
  if(A3D_RIB.mode==='bim')return bimRibBimRender(el);
  var model=hubRibbonModel(bimRibModel(A3DR_TABS,a3drLabel,a3drIcon,a3drIsUnimpl),HUB_MANIFESTS,HUB_CRAFTS),clean=bimCsClean(),end=(clean?'':bimWsButton())+bimRibUi();
  var civ=A3D_RIB.tab==='civil'?civilCraftAppModel():null,attr='data-ribact',cad=A3D_RIB.tab==='cad'?cadCraftAppModel():null;
  if(A3D_RIB.tab==='cad'){   /* __acad3dV338: CadCraft's own toolbar, the same way */
    if(cad){model.forEach(function(t){if(t.id==='cad')t.panels=cad;});attr='data-ribcad';}
    end=bimRibTool({id:'send',label:'Send drawing',title:'Open our model in CAD as a drawing (in a tab of its own)'},false,'data-ribkca')+
      bimRibTool({id:'bring',label:'Bring back',title:'Bring what was drawn or changed in CAD into our model (in place of what it brought before)'},false,'data-ribkca')+
      end+bimRibTool({id:'help',label:'Help'},false,'data-ribkca')+bimRibTool({id:'settings',label:'Settings'},false,'data-ribkca');
  }
  if(A3D_RIB.tab==='parts'){   /* __acad3dV339: PartCraft's own toolbar, the same way */
    var prt=partCraftAppModel();
    if(prt){model.forEach(function(t){if(t.id==='parts')t.panels=prt;});attr='data-ribpart';}
    end=bimRibTool({id:'send',label:'Send part',title:'Open the selected solids in Parts'},false,'data-ribpca')+
      bimRibTool({id:'bring',label:'Bring back',title:'Bring the part into our model, in place of the solids sent'},false,'data-ribpca')+
      end+bimRibTool({id:'help',label:'Help'},false,'data-ribpca')+bimRibTool({id:'settings',label:'Settings'},false,'data-ribpca');
  }
  if(A3D_RIB.tab==='takeoff'){   /* __acad3dV341: TakeoffCraft's own toolbar, the same way; the model's quantities linked */
    var tko=takeoffCraftAppModel();
    if(tko){model.forEach(function(t){if(t.id==='takeoff')t.panels=tko;});attr='data-ribtko';}
    end=bimRibTool({id:'send',label:'Send quantities',title:'Send our model\'s quantities to Takeoff: the rows they made before update in place'},false,'data-ribtca')+
      end+bimRibTool({id:'help',label:'Help'},false,'data-ribtca')+bimRibTool({id:'settings',label:'Settings'},false,'data-ribtca');
  }
  if(A3D_RIB.tab==='markup'){   /* __acad3dV342: MarkupCraft's own toolbar, the same way; our plan sent as a sheet */
    var mkp=markupCraftAppModel();
    if(mkp){model.forEach(function(t){if(t.id==='markup')t.panels=mkp;});attr='data-ribmkp';}
    end=bimRibTool({id:'send',label:'Send sheet',title:'Send our plan to Markup as a sheet for review: each sending is a sheet of its own, to compare'},false,'data-ribmca')+
      end+bimRibTool({id:'help',label:'Help'},false,'data-ribmca')+bimRibTool({id:'settings',label:'Settings'},false,'data-ribmca');
  }
  if(A3D_RIB.tab==='model'){   /* __acad3dV343: ModelCraft's own toolbar, the same way; the selected solids there and back */
    var mdl=modelCraftAppModel();
    if(mdl){model.forEach(function(t){if(t.id==='model')t.panels=mdl;});attr='data-ribmdl';}
    end=bimRibTool({id:'send',label:'Send model',title:'Open the selected solids in Model'},false,'data-ribmdc')+
      bimRibTool({id:'bring',label:'Bring back',title:'Bring Model\'s model into ours, in place of the solids sent'},false,'data-ribmdc')+
      end+bimRibTool({id:'help',label:'Help'},false,'data-ribmdc')+bimRibTool({id:'settings',label:'Settings'},false,'data-ribmdc');
  }
  if(A3D_RIB.tab==='detail'){   /* __acad3dV344: DetailCraft's own toolbar, the same way; our steel members linked */
    var dtl=detailCraftAppModel();
    if(dtl){model.forEach(function(t){if(t.id==='detail')t.panels=dtl;});attr='data-ribdtl';}
    end=bimRibTool({id:'send',label:'Send members',title:'Send our steel columns and beams to Detail: the members they made before update in place'},false,'data-ribdtc')+
      end+bimRibTool({id:'help',label:'Help'},false,'data-ribdtc')+bimRibTool({id:'settings',label:'Settings'},false,'data-ribdtc');
  }
  if(A3D_RIB.tab==='civil'){   /* __acad3dV337c: CivilCraft's own toolbar, every tool of it, once it is open (until then the hub's list); its two moves at the row's end */
    if(civ){model.forEach(function(t){if(t.id==='civil')t.panels=civ;});attr='data-ribciv';}
    end=bimRibTool({id:'send',label:'Send ground',title:'Open the site\'s ground in Civil (Civil\'s project is replaced)'},false,'data-ribcca')+
      bimRibTool({id:'bring',label:'Bring back',title:'Bring what Civil graded into our model (in place of what it brought before)'},false,'data-ribcca')+
      end+bimRibTool({id:'help',label:'Help'},false,'data-ribcca')+bimRibTool({id:'settings',label:'Settings'},false,'data-ribcca');
  }
  model.forEach(function(t){if(t.craft){var vn=bimViewById(bimViewOfTab(t.id,false));if(vn&&vn.tab===t.id)t.name=vn.name;}});   /* __acad3dV349b: a sister app's tab named by its view */
  A3D_RIB.full=model;
  if(!clean){model=bimWsModel(model,A3D_RIB.tab);A3D_RIB.tab=bimWsHere(model,A3D_RIB.tab);}   /* __acad3dV347b: the workspace's tabs */
  end+=bimCsPin();   /* __acad3dV377 */
  var pin=attr==='data-ribact'?bimRibPinned((bimLoadUIPanelPrefs().dockPins||{})[A3D_DISC_CUR]?bimDockPins(A3D_DISC_CUR):[],a3drLabel,a3drIcon,bimDockLabelsOn()):'';
  if(clean)el.innerHTML=bimRibHtml(bimRibSeven(model),bimAtOf(A3D_RIB.tab),attr,pin,'<span class="a3d-rib-info">'+end+'</span>');   /* __acad3dV408 */
  else if(bimWsrOn())el.innerHTML=bimRibHtml(bimWsrBuild(A3D_RIB.full),'ws:'+bimWsCur(),'data-ribact',pin,'<span class="a3d-rib-info">'+end+'</span>');   /* __acad3dV349c */
  else el.innerHTML=bimRibHtml(model,A3D_RIB.tab,attr,pin,'<span class="a3d-rib-info">'+end+'</span>');
  el.insertAdjacentHTML('beforeend',bimViewsRow());   /* __acad3dV349b */
  bimRibFit(el);
  bimVcRender();
  return true;
}

/* ---- the BIM mode: BimCraft's ribbon, read from its page and pressed there ---- */
function bimRibBimDoc(){var D=A3D_BCA,d=null;try{d=D.frame&&D.frame.contentDocument;}catch(e){d=null;}return d;}
function bimRibBimPress(sel){
  var d=bimRibBimDoc(),b=d&&d.querySelector(sel);
  if(b){b.click();bimRibSoon();return true;}
  return false;
}
/* BimCraft's ribbon as the same model: its tabs, the open tab's groups, their large tools, stacks and what is under their arrow */
function bimRibBimModel(d){
  var tabs=[].slice.call(d.querySelectorAll('.ws-ribbon-tabs [role="tab"][data-ws-tab]')),cur=null,panel,out=[];
  var tool=function(b){var ic=b.querySelector('svg,i.bi');return {id:b.getAttribute('data-ws-command'),label:b.getAttribute('aria-label')||b.textContent.trim(),
    icon:!ic?'':ic.matches('svg')?ic.outerHTML:'<i class="'+bimRibEsc(ic.className)+'" aria-hidden="true"></i>',off:b.getAttribute('aria-disabled')==='true',on:b.getAttribute('aria-pressed')==='true',title:b.getAttribute('title')||''};};
  tabs.forEach(function(t){if(t.getAttribute('aria-selected')==='true')cur=t.getAttribute('data-ws-tab');});
  if(A3D_RIB.xtab)cur=A3D_RIB.xtab;
  panel=d.querySelector('.ws-ribbon[data-ws-tab-id="'+cur+'"]')||d.querySelector('.ws-ribbon');
  tabs.forEach(function(t){
    var id=t.getAttribute('data-ws-tab'),m={id:id,name:t.textContent.trim(),panels:[]};
    if(id===cur&&panel&&!A3D_RIB.xtab)[].slice.call(panel.querySelectorAll('section.ws-group')).forEach(function(g){
      var p={title:(g.querySelector('.ws-group-title')||{}).textContent||'',big:[],small:[],more:[]},tools=g.querySelector('.ws-group-tools')||g;
      [].slice.call(tools.children).forEach(function(c){
        if(c.matches('button.ws-tool'))p.big.push(tool(c));
        else if(c.classList.contains('ws-stack'))[].slice.call(c.querySelectorAll('button.ws-tool')).forEach(function(b){p.small.push(tool(b));});
        else if(c.classList.contains('ws-group-more'))[].slice.call(c.querySelectorAll('button.ws-tool')).forEach(function(b){p.more.push(tool(b));});
      });
      m.panels.push(p);
    });
    out.push(m);
  });
  bimRibExtras(d,out,cur);
  HUB_CRAFTS.forEach(function(c){out.push({id:c.id,name:c.name,panels:[],craft:c});});   /* __acad3dV337c: the sister apps, from BIM too */
  return {tabs:out,cur:cur};
}
/* __acad3dV323: BimCraft's tools outside its ribbon, read from its page each time, added to the tabs by bimRibPlace; each
   pressed in its page by a selector made of its own attributes */
function bimRibExtraList(d){
  var out=[],seen={},keep=/^data-(?!title-default|ws-block|ws-reason|tb-)/;
  var add=function(b){
    var attrs={},sel='',i,a,kb,lb,ic;
    for(i=0;i<b.attributes.length;i++){a=b.attributes[i];if(keep.test(a.name)){attrs[a.name]=a.value;sel+='['+a.name+(a.value?'="'+a.value.replace(/"/g,'\\"')+'"':'')+']';}}
    if(!sel||seen[sel])return;
    if(attrs['data-ws-command']&&!/^(open|save)$/.test(attrs['data-ws-command']))return;   /* the title bar's undo and redo: the app's own */
    if(attrs['data-ws-shell'])return;   /* help, settings, full screen: at the tab row's end */
    seen[sel]=1;
    kb=[].slice.call(b.querySelectorAll('kbd,.kbd,.bc-kbd,.ws-kbd')).map(function(k){return k.textContent;}).join(' ');
    lb=bimRibLabel(b.getAttribute('aria-label')||b.textContent,kb);
    ic=b.querySelector('i.bi');
    out.push({sel:sel,attrs:attrs,label:lb.label||b.getAttribute('title')||'',title:(b.getAttribute('title')||lb.label)+(lb.key?' ('+lb.key+')':''),
      icon:ic?'<i class="'+ic.className+'" aria-hidden="true"></i>':(b.querySelector('svg')?b.querySelector('svg').outerHTML:''),
      off:b.getAttribute('aria-disabled')==='true'||b.disabled,on:b.getAttribute('aria-pressed')==='true'});
  };
  [].slice.call(d.querySelectorAll('.bc-toolbar[data-toolbar] .bc-tool-group button')).forEach(add);
  [].slice.call(d.querySelectorAll('.ws-titlebar button')).forEach(add);
  return out;
}
function bimRibExtras(d,tabs,cur){
  var byId={};tabs.forEach(function(t){byId[t.id]=t;});
  bimRibExtraList(d).forEach(function(x){
    var pl=bimRibPlace(x.attrs),t=byId[pl[0]],p=null,i,tool;
    if(!t){t={id:pl[0],name:pl[0]==='add-ins'?'Add-Ins':pl[0],panels:[],extra:true};byId[pl[0]]=t;tabs.push(t);}
    t.count=(t.count||0)+1;
    if(t.id!==cur&&!(t.extra&&cur===t.id))return;   /* the open tab's panels only, as BimCraft's own */
    for(i=0;i<t.panels.length;i++)if(t.panels[i].title===pl[1]&&t.panels[i].x){p=t.panels[i];break;}
    if(!p){p={title:pl[1],big:[],small:[],x:true};t.panels.push(p);}
    tool={id:'x:'+x.sel,label:x.label,icon:x.icon,off:x.off,on:x.on,title:x.title};
    p.small.push(tool);   /* small, three to a column, as Revit stacks its many tools: the tab keeps to the screen */
  });
}
function bimRibBimRender(el){
  var d=bimRibBimDoc(),M=d&&d.querySelector('.ws-ribbon-tabs')?bimRibBimModel(d):null;
  var sync='<span class="a3d-rib-info">'+
    bimRibTool({id:'send',label:'Load our model',title:'Write our model as IFC and open it here (what is open in BIM is replaced)'},false,'data-ribbca')+
    bimRibTool({id:'bring',label:'Apply to our model',title:'Save the BIM model as IFC into our model'},false,'data-ribbca')+
    bimCsPin()+bimRibUi()+bimRibTool({id:'fullscreen',label:'Full Screen',title:'Full screen: the BIM view alone (Ctrl+Shift+F)'},false,'data-ribbca')+bimRibTool({id:'help',label:'Help'},false,'data-ribbca')+bimRibTool({id:'settings',label:'Settings'},false,'data-ribbca')+'</span>';   /* in the tab row's right end, where Revit has its Info Center */
  if(!M){el.innerHTML='<div class="a3d-rib-tabs"><span class="a3d-rib-note">BIM</span>'+sync+'</div><div class="a3d-rib-panels">'+
    '<span class="a3d-rib-note">'+(A3D_BCA.ready?'This BIM layout has its own toolbar; choose AutoRev in Settings, Layout, for the ribbon':'Loading BIM...')+'</span></div>'+bimViewsRow();bimVcRender();return true;}
  bimRibIcons();
  if(bimCsClean())M.tabs=M.tabs.filter(function(t){return !t.craft;});   /* __acad3dV408: the other apps are in the views */
  el.innerHTML=bimRibHtml(M.tabs,M.cur,'data-ribbim','',sync);
  el.insertAdjacentHTML('beforeend',bimViewsRow());   /* __acad3dV349b */
  bimRibFit(el);
  bimRibBimWatch(d);
  bimVcRender();
  return true;
}
/* __acad3dV323: the added tools' icons are Bootstrap Icons (MIT), the copy BimCraft's edition ships (runtime/, pinned),
   linked from there the first time the BIM mode's ribbon is drawn */
function bimRibIcons(){
  if(document.getElementById('a3d-bi-css'))return;
  var w=null;try{w=A3D_BCA.frame.contentWindow;}catch(e){w=null;}
  if(!w||!w.location||!/^https?:/.test(w.location.protocol))return;
  var l=document.createElement('link');l.id='a3d-bi-css';l.rel='stylesheet';
  l.href=new URL('assets/vendor/bootstrap-icons/1.13.2/bootstrap-icons.min.css',w.location.href).href;
  document.head.appendChild(l);
}
/* BimCraft's ribbon and view controls change (a tab, a tool on or off, a model opened): the ribbon follows */
function bimRibSoon(){
  if(A3D_RIB.raf)return;
  A3D_RIB.raf=(window.requestAnimationFrame||setTimeout)(function(){A3D_RIB.raf=0;bimRibRender();});
}
function bimRibBimWatch(d){
  if(A3D_RIB.frameDoc===d)return;
  if(A3D_RIB.obs)A3D_RIB.obs.disconnect();
  A3D_RIB.frameDoc=d;
  var top=d.querySelector('.ws-top')||d.body,vc=d.querySelector('.ws-view-controls'),bt=d.querySelector('.ws-bottom'),dm=d.querySelector('[data-display-mode]');
  A3D_RIB.obs=new MutationObserver(bimRibSoon);
  [top,vc,bt].forEach(function(n){if(n)A3D_RIB.obs.observe(n,{subtree:true,attributes:true,childList:true,characterData:true,attributeFilter:['aria-disabled','aria-pressed','aria-selected','disabled','hidden']});});
  if(dm)A3D_RIB.obs.observe(dm,{subtree:true,attributes:true,attributeFilter:['aria-pressed','class']});   /* __acad3dV322: the visual style */
  var tbx=d.querySelector('.bc-toolbar[data-toolbar]');
  if(tbx)A3D_RIB.obs.observe(tbx,{subtree:true,attributes:true,childList:true,attributeFilter:['aria-pressed','aria-disabled','disabled']});   /* __acad3dV323: the added tools' states */
}
/* a sister app's mode shown (its tab chosen) or left (the app's first tab again) */
function bimRibCraft(id,on){
  if(on)A3D_RIB.tab=id;
  else if(A3D_RIB.tab===id)A3D_RIB.tab='arch';
  if(A3D_RIB.mode!=='bim')bimRibRender();
  bimCdockSync();   /* __acad3dV349d: the docks follow the view on screen */
  return A3D_RIB.tab;
}
/* the mode changes: the BIM mode's ribbon, or the app's */
function bimRibMode(m){
  A3D_RIB.mode=m==='bim'?'bim':'design';
  if(A3D_RIB.mode==='design'&&A3D_RIB.obs){A3D_RIB.obs.disconnect();A3D_RIB.obs=null;A3D_RIB.frameDoc=null;}
  bimRibRender();
}

/* ---- the view control bar, in the app's status bar ---- */
function bimVcRender(){
  var sb=document.getElementById('a3d-statusbar'),vc;
  if(!sb)return false;
  vc=document.getElementById('a3d-viewctl');
  if(!vc){
    vc=document.createElement('span');vc.id='a3d-viewctl';vc.className='a3d-viewctl';vc.setAttribute('role','toolbar');vc.setAttribute('aria-label','View controls');
    var at=document.getElementById('a3d-snapgrp');sb.insertBefore(vc,at||null);
    vc.addEventListener('change',function(ev){var s=ev.target;if(s&&s.hasAttribute('data-vcset'))bimVcSet(s.getAttribute('data-vcset'),s.value);});
    vc.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-vcact]');if(!b||b.disabled)return;bimVcAct(b.getAttribute('data-vcact'));});
  }
  var d=A3D_RIB.mode==='bim'?bimRibBimDoc():null,h='';
  if(d&&d.querySelector('.ws-view-controls')){
    var title=(d.querySelector('.ws-view-controls .ws-drawing-title')||{}).textContent||'';
    h='<span class="a3d-vc-title">'+bimRibEsc(title)+'</span>';
    ['scale','detail'].forEach(function(k){
      var s=d.querySelector('.ws-view-controls select[data-ws-setting="'+k+'"]');
      if(!s)return;
      h+='<label>'+(k==='scale'?'Scale':'Detail')+' <select data-vcset="'+k+'"'+(s.disabled?' disabled':'')+'>'+[].slice.call(s.options).map(function(o){
        return '<option value="'+bimRibEsc(o.value)+'"'+(o.selected?' selected':'')+'>'+bimRibEsc(o.textContent)+'</option>';}).join('')+'</select></label>';
    });
    [].slice.call(d.querySelectorAll('.ws-view-controls button[data-ws-command]')).forEach(function(b){
      h+='<button type="button" class="a3d-stbtn" data-vcact="bim:'+bimRibEsc(b.getAttribute('data-ws-command'))+'"'+(b.getAttribute('aria-disabled')==='true'?' disabled':'')+
        ' title="'+bimRibEsc(b.getAttribute('title')||'')+'">'+bimRibEsc(b.getAttribute('aria-label')||b.textContent.trim())+'</button>';
    });
    /* __acad3dV322: the visual style, Revit's in the view control bar (BimCraft's shaded, edges, wireframe) */
    var ds=[].slice.call(d.querySelectorAll('[data-display-mode] button[data-display-set]'));
    if(ds.length)h+='<span class="a3d-vc-styles" role="group" aria-label="Visual style">'+ds.map(function(b){var k=b.getAttribute('data-display-set'),on=b.getAttribute('aria-pressed')==='true'||b.classList.contains('is-active')||b.classList.contains('active');
      return '<button type="button" class="a3d-stbtn'+(on?' on':'')+'" data-vcact="style:'+bimRibEsc(k)+'" aria-pressed="'+on+'" title="'+bimRibEsc(b.getAttribute('title')||k)+'">'+bimRibEsc(BIM_VC_STYLE[k]||b.getAttribute('title')||k)+'</button>';}).join('')+'</span>';
    var sel=(d.querySelector('.ws-bottom [data-ws-selection]')||{}).textContent||'',st=(d.querySelector('.ws-bottom [data-status]')||{}).textContent||'';
    var hint=document.getElementById('a3d-sthint');if(hint)hint.textContent=(/^No element is selected/.test(st)&&!/^Nothing selected/.test(sel)?'':st||'').slice(0,160);   /* its own status lags its selection */
    var sc=document.getElementById('a3d-stsel');
    if(!sc){sc=document.createElement('span');sc.id='a3d-stsel';sc.className='a3d-stsel';sc.setAttribute('aria-live','polite');sb.appendChild(sc);}
    sc.textContent=sel;
  }else{
    var sc0=document.getElementById('a3d-stsel');if(sc0)sc0.textContent='';
    h='<button type="button" class="a3d-stbtn" data-vcact="fit" title="Zoom to fit: the whole model in view">Zoom to Fit</button>';
  }
  if(vc.innerHTML!==h)vc.innerHTML=h;
  return true;
}
var BIM_VC_STYLE={shaded:'Shaded',edges:'Edges',wireframe:'Wireframe'};
function bimVcSet(k,v){
  var d=bimRibBimDoc(),s=d&&d.querySelector('.ws-view-controls select[data-ws-setting="'+k+'"]');
  if(!s)return;
  s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));bimRibSoon();
}
function bimVcAct(a){
  if(a==='fit'){try{fitScene();paint();}catch(e){console.warn('[BIM] Zoom to fit',e);}return;}
  if(a.indexOf('bim:')===0)bimRibBimPress('.ws-view-controls button[data-ws-command="'+a.slice(4)+'"]');
  if(a.indexOf('style:')===0)bimRibBimPress('[data-display-mode] button[data-display-set="'+a.slice(6)+'"]');
}
export { A3D_RIB, bimRibCraft, bimRibMode, bimRibRender, bimRibSoon, bimRibTab, bimRibWorkspace };
