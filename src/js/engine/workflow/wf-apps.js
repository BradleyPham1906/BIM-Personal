import { a3dToast } from '../core/app-util.js';
import { A3D_BCA } from '../bim/bimcraft-app.js';
import { bimShellSetTab } from '../ui/tool-palette.js';
import { hubCraftApi } from '../hub/hub.js';

/* __acad3dV350c: the workflow items the sister apps keep, opened from the Workflow panel's Apps tab. The owner, 2026-12-06,
   decision D5: each stays in the app that owns it (its data, its file, its rules); the panel only takes one there:
   - clash checks: the building's (BimCraft), the steel's (DetailCraft) and the parts' interference (PartCraft);
   - the office standard (CadCraft's OFFICESTANDARD) and Quick Kits (BimCraft's Library);
   - site instructions, in the issue history (TakeoffCraft); BCF topics, with the markups (MarkupCraft); the client review
     link (MarkupCraft).
   The app is opened (its tab) if it is not, then, once its page has the control, the control is pressed, a fold opened or
   its command run. The controls were read from the apps' own pages (0.12.1); one greyed out or folded away says what it needs. docs/research/research-studio-ui.md, rows
   F7, F8, F10 and H8. */

var BIM_WF_APPS=[
  {k:'clash',name:'Clash check',app:'BIM',block:'bimcraft',what:'Elements running into each other, such as a duct through a beam',open:'details[data-clash-details]',need:'BIM shows it once a building model is open in it'},
  {k:'steelclash',name:'Steel clashes',app:'Detail',block:'detailcraft',what:'Steel into steel, and steel into a footing',press:'[data-tab="clashes"]'},
  {k:'interference',name:'Parts interference',app:'Parts',block:'partcraft',what:'The parts of an assembly checked for interference',press:'.pc-tools [data-cmd="asm-check"]'},
  {k:'office',name:'Office standard',app:'CAD',block:'cadcraft',what:'Text heights on paper, office layers and title block fields',run:'OFFICESTANDARD'},
  {k:'kits',name:'Quick Kits',app:'BIM',block:'bimcraft',what:'The Library\'s kits and project templates (its Kits source, when the Library is reachable)',press:'[data-lib-tool="library"]'},
  {k:'instructions',name:'Site instructions',app:'Takeoff',block:'takeoffcraft',what:'Issues and revisions: site instructions and shop drawings against the issue they belong to',open:'details[data-issues-details]'},
  {k:'bcf',name:'BCF topics',app:'Markup',block:'markupcraft',what:'The markups as issues, exchanged as BCF with other programs',press:'[data-tab="list"]'},
  {k:'review',name:'Client review link',app:'Markup',block:'markupcraft',what:'A link for the client to review the marked-up sheets',press:'.mc-tools [data-act="client-review"]',need:'Markup offers it once a sheet is open in it'}
];
var A3D_WFAPP={wait:0};

/* ---- pure (tests/unit/workflow-apps.test.mjs) ---- */
function bimWfAppEsc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function bimWfAppByKey(k){var i;for(i=0;i<BIM_WF_APPS.length;i++)if(BIM_WF_APPS[i].k===k)return BIM_WF_APPS[i];return null;}
/* why an item cannot be opened from here, or '': the sister apps run only from a page served over the web */
function bimWfAppOff(it,protocol,failed){
  if(!it)return 'not an item of a sister app';
  if(!/^https?:$/.test(protocol||''))return it.app+' opens only when the app is served over the web (http or https), not from a file';
  if(failed)return it.app+' did not start: reload the page to try again';
  return '';
}
/* the Apps tab: one row per item, its app, what it is, Open (greyed with why when it cannot) */
function bimWfAppsHtml(list,offOf){
  return '<p class="a3d-wf-note">Kept in the app that owns them; Open takes you there.</p><ul class="a3d-wf-list">'+list.map(function(it){
    var why=offOf(it);
    return '<li><div class="a3d-wf-it"><span><b>'+bimWfAppEsc(it.name)+'</b> <small>'+bimWfAppEsc(it.app)+'</small></span>'+
      '<button type="button" class="a3d-btn" data-wfapp="'+bimWfAppEsc(it.k)+'"'+(why?' disabled title="'+bimWfAppEsc(why)+'"':' title="Open it in '+bimWfAppEsc(it.app)+'"')+'>Open</button></div>'+
      '<p>'+bimWfAppEsc(why||it.what)+'</p></li>';
  }).join('')+'</ul>';
}

/* ---- live ---- */
/* the app's mode: its state (with its frame), its rail tab and its name; BimCraft's is its own */
function bimWfAppApi(block){
  if(block==='bimcraft')return {st:A3D_BCA,rail:'bimcraft',name:'BIM'};
  return hubCraftApi(block);
}
function bimWfAppOffLive(it){
  var a=it&&bimWfAppApi(it.block);
  return bimWfAppOff(a?it:null,window.location&&window.location.protocol,!!(a&&a.st&&a.st.st==='failed'));
}
function bimWfAppDo(it,a,early){
  var w=null,d=null,e;
  try{w=a.st.frame&&a.st.frame.contentWindow;d=a.st.frame&&a.st.frame.contentDocument;}catch(x){w=null;d=null;}
  if(!d)return false;
  if(it.run){
    if(!(w.cadcraft&&w.cadcraft.engine&&typeof w.cadcraft.engine.run==='function'))return false;
    w.cadcraft.engine.run(it.run);return true;
  }
  e=d.querySelector(it.press||it.open);
  if(!e)return false;
  if(e.disabled||e.getAttribute('aria-disabled')==='true'||(e.closest&&e.closest('[hidden]'))){   /* there, but not now: say what it needs */
    if(early)return false;   /* __acad3dV413: its page is still opening what it was sent */
    a3dToast(it.name+': '+(it.need||(it.app+' has it greyed out now')));return true;
  }
  if(it.open){e.open=true;if(e.scrollIntoView)e.scrollIntoView({block:'nearest'});}
  else e.click();
  return true;
}
var BIM_WFAPP_WAIT=8000;   /* ms a page just started has, to open its sheet, before we say what is missing */
/* open one: the app's tab first, then its control once its page has it (a minute at most) */
function bimWfAppOpen(k){
  var it=bimWfAppByKey(k),a=it&&bimWfAppApi(it.block),why=bimWfAppOffLive(it),t0=Date.now(),t1=0,was;
  if(why){a3dToast(why);return false;}
  if(A3D_WFAPP.wait){clearTimeout(A3D_WFAPP.wait);A3D_WFAPP.wait=0;}
  was=a.st.ready;
  if(!a.st.open)bimShellSetTab(a.rail);
  var go=function(){
    A3D_WFAPP.wait=0;
    if(a.st.ready&&!t1)t1=Date.now();
    if(a.st.ready&&bimWfAppDo(it,a,!was&&Date.now()-t1<BIM_WFAPP_WAIT))return;
    if(Date.now()-t0<60000){A3D_WFAPP.wait=setTimeout(go,300);return;}
    a3dToast(it.name+': '+a.name+' did not show it in time');
  };
  go();
  return true;
}
function bimWfAppsTab(){return bimWfAppsHtml(BIM_WF_APPS,bimWfAppOffLive);}
export { bimWfAppOpen, bimWfAppsTab };
