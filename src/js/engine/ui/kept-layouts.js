import { a3dToast } from '../core/app-util.js';
import { bimRightPrefs, bimRightSave } from '../history/branches-merge.js';
import { bimEsc } from '../layers/layer-manager.js';
import { paint } from '../map/terrain-3d.js';
import { bimShellOverlay } from '../assets/library-drag.js';
import { bimLeftPrefs, bimLeftSetWidth, bimShellDockW, bimShellSetTab } from './tool-palette.js';
import { bimUiGet, bimUiSet } from './revit-dock.js';
import { bimTbApply, bimTbNow, bimTbValid } from './tool-place.js';
import { bimCsClean, bimCsGet, bimCsMenu, bimCsMode } from './clean-screen.js';

/* kept-layouts.js -- V394 (docs/work-orders/v394/SPEC.md): the panels as they stand now, kept under a name and put back by one press: which screen,
   the left panel, its page and width, Properties and its width, the toolbar's edge, the bottom line, and the parts User interface shows or hides.
   Kept in this browser, not in the project: they are the person's, not the design's. */
var BIM_KL_KEY='a3dPanelLayouts',BIM_KL_MOST=20,BIM_KL_TABS=/^(browser|layers|presentation|assets|analyze|properties)$/;
var BIM_KL_FIRST={mode:'clean',panel:true,tab:'browser',lw:null,props:false,rw:null,bar:'foot',line:false,ui:{props:true,browser:true,nav:true,status:true,tabs:false}};
/* ---- pure ---- */
function bimKlState(o){
  var F=BIM_KL_FIRST,s,k;
  function num(v){return typeof v==='number'&&v>=200&&v<=700?Math.round(v):null;}
  if(!o||typeof o!=='object')return null;
  s={mode:o.mode==='full'?'full':'clean',panel:o.panel!==false,tab:BIM_KL_TABS.test(o.tab||'')?o.tab:F.tab,lw:num(o.lw),props:o.props===true,rw:num(o.rw),bar:bimTbValid(o.bar),line:o.line===true,ui:{}};
  for(k in F.ui)s.ui[k]=o.ui&&typeof o.ui==='object'&&typeof o.ui[k]==='boolean'?o.ui[k]:F.ui[k];
  return s;
}
function bimKlName(s){return String(s||'').replace(/\s+/g,' ').trim().slice(0,40);}
/* what is kept, as read: [{n, s}], each name once, at most twenty */
function bimKlRead(txt){
  var L=null,seen={},out=[];
  try{L=JSON.parse(txt||'[]');}catch(e){L=null;}
  (Array.isArray(L)?L:[]).forEach(function(r){
    var n=bimKlName(r&&r.n),s=bimKlState(r&&r.s);
    if(n&&s&&!seen['n:'+n.toLowerCase()]&&out.length<BIM_KL_MOST){seen['n:'+n.toLowerCase()]=1;out.push({n:n,s:s});}
  });
  return out;
}
function bimKlAt(L,n){var i;n=bimKlName(n).toLowerCase();for(i=0;i<L.length;i++)if(L[i].n.toLowerCase()===n)return i;return -1;}
/* the list with this one kept: in its place when the name is there already. {L, was} or {why} */
function bimKlPut(L,n,s){
  var at=bimKlAt(L,n),out=L.slice();
  n=bimKlName(n);
  if(!n)return {why:'Give it a name first'};
  if(at<0&&L.length>=BIM_KL_MOST)return {why:BIM_KL_MOST+' layouts are kept at most: delete one first'};
  if(at<0)out.push({n:n,s:s});else out[at]={n:L[at].n,s:s};
  return {L:out,was:at>=0};
}
function bimKlSame(a,b){return JSON.stringify(bimKlState(a))===JSON.stringify(bimKlState(b));}
/* ---- the screen ---- */
function bimKlList(){var s=null;try{s=localStorage.getItem(BIM_KL_KEY);}catch(e){}return bimKlRead(s);}
function bimKlKeep(L){
  try{localStorage.setItem(BIM_KL_KEY,JSON.stringify(L));return true;}
  catch(e){console.warn('[BIM] The panel layouts could not be kept in this browser',e);a3dToast('It could not be kept in this browser');return false;}
}
function bimKlNow(){
  var sh=document.getElementById('a3d-shell'),st=bimCsGet(),l=bimLeftPrefs().w,r=bimRightPrefs();
  return bimKlState({mode:st.mode,panel:bimCsClean()?st.panel:!!sh&&!sh.classList.contains('collapsed'),tab:sh&&sh.getAttribute('data-tab'),lw:l,props:bimCsClean()?st.props:!r.min,rw:r.w,bar:bimTbNow(),line:st.line,ui:bimUiGet()});
}
function bimKlApply(s){
  var st=bimCsGet(),k,sh=document.getElementById('a3d-shell'),r;
  s=bimKlState(s);if(!s)return false;
  st.props=s.props;st.line=s.line;st.bar=s.bar;st.told=true;
  bimLeftSetWidth(s.lw);
  r=bimRightPrefs();if(s.rw)r.w=s.rw;else delete r.w;if(s.mode==='full')r.min=!s.props;bimRightSave(r);
  for(k in s.ui)if(bimUiGet()[k]!==s.ui[k])bimUiSet(k,s.ui[k]);
  if(sh&&sh.getAttribute('data-tab')!==s.tab)bimShellSetTab(s.tab);   /* it opens the panel: what is kept shut is shut after it */
  st.panel=s.panel;
  bimCsMode(s.mode);
  if(sh&&!bimShellOverlay()&&s.mode==='full'){sh.classList.toggle('collapsed',!s.panel);bimShellDockW();}
  bimTbApply();
  try{window.dispatchEvent(new Event('resize'));}catch(e){}
  paint();
  return true;
}
/* the window, in the Menu's own frame (bimCsMenu 'layouts') */
function bimKlHtml(){
  var L=bimKlList(),now=bimKlNow();
  function row(n,s,own){
    var on=bimKlSame(now,s),t=bimEsc(n);
    return '<div class="a3d-klrow"><button type="button" data-kl="go"'+(own?' data-kln="'+t+'"':'')+(on?' class="on" aria-current="true"':'')+'>'+t+(on?' <small>now</small>':'')+'</button>'+
      (own?'<button type="button" data-kl="ren" data-kln="'+t+'" title="Rename">Rename</button><button type="button" data-kl="del" data-kln="'+t+'" title="Delete">Delete</button>':'')+'</div>';
  }
  return '<div class="a3d-kl"><h3>Panel layouts</h3>'+row('As it came',BIM_KL_FIRST,false)+L.map(function(r){return row(r.n,r.s,true);}).join('')+
    '<form class="a3d-klnew"><label>Keep the panels as they are now<input type="text" maxlength="40" placeholder="A name" aria-label="A name for this layout"></label><button type="submit" class="a3d-btn a3d-btn-pri">Keep</button></form>'+
    '<p role="status"></p></div>';
}
function bimKlWire(m){
  var ren=null;
  function say(t){var p=m.querySelector('.a3d-kl p');if(p)p.textContent=t;}
  function draw(t){m.innerHTML=bimKlHtml();say(t||'');}
  m.addEventListener('click',function(ev){
    var b=ev.target.closest?ev.target.closest('[data-kl]'):null,k,n,L,i;
    if(!b)return;
    ev.stopPropagation();
    k=b.getAttribute('data-kl');n=b.getAttribute('data-kln');L=bimKlList();i=n===null?-1:bimKlAt(L,n);
    if(k==='go'){bimCsMenu('');bimKlApply(n===null?BIM_KL_FIRST:L[i]&&L[i].s);a3dToast('Panels: '+(n===null?'as they came':n));}
    else if(k==='del'){L.splice(i,1);if(bimKlKeep(L))draw(n+' was deleted');}
    else if(k==='ren'){ren=n;i=m.querySelector('.a3d-klnew input');i.value=n;m.querySelector('.a3d-klnew button').textContent='Rename';i.focus();i.select();}
  });
  m.addEventListener('submit',function(ev){
    var v=bimKlName(m.querySelector('.a3d-klnew input').value),L=bimKlList(),r,i;
    ev.preventDefault();
    if(ren!==null){
      i=bimKlAt(L,ren);
      if(!v||(bimKlAt(L,v)>=0&&bimKlAt(L,v)!==i)){say(v?'That name is taken':'Give it a name first');return;}
      L[i].n=v;ren=null;if(bimKlKeep(L))draw('Renamed');
      return;
    }
    r=bimKlPut(L,v,bimKlNow());
    if(r.why){say(r.why);return;}
    if(bimKlKeep(r.L))draw(r.was?v+' was kept again, as the panels are now':v+' is kept');
  });
}
window.__a3dKl={now:function(){return bimKlNow();},list:function(){return bimKlList();},apply:function(s){return bimKlApply(s);}};
export { bimKlHtml, bimKlWire };
