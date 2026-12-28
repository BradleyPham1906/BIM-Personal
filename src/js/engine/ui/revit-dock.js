import { bimRightDesktop } from '../history/branches-merge.js';
import { A3D_SELT } from '../layers/layer-rules.js';
import { A3D_BCA, bimCraftAppPalette } from '../bim/bimcraft-app.js';
import { paint } from '../map/terrain-3d.js';
import { A3D_SHELL_TIER } from '../assets/library-drag.js';
import { fitScene } from './tool-palette.js';
import { bimZoomAbout } from '../sheets/presentation-panel.js';
import { bimCsClean, bimCsDocks, bimCsFlip, bimCsShow } from './clean-screen.js';

/* revit-dock.js -- V322: Revit's frame for both modes. The owner, 2026-11-29, with Revit's interface figures: "do we have
   exact set up like revit yet? ... the panels looks really messy with data that i have to scroll all the way down";
   then "Everything must be seemlessly synchronomous".
   - The left dock: Properties on top, the Project Browser (the rail's open tab) under it, each its own titled pane
     with its own scroll, a splitter between them that is dragged (or moved by the arrow keys) and kept. On a computer
     the app's Properties (#a3d-right) moves into the dock, so no panel is fixed at the right; a phone or tablet keeps
     its sheet and drawer.
   - The navigation bar at the drawing area's top right, under the view cube: Zoom to Fit, Zoom In, Zoom Out; in the
     BIM mode passed to BimCraft's view.
   - View > User Interface: which of Properties, the Project Browser, the navigation bar and the status bar show; in the
     BIM mode also the palettes (Color, Issues, Library, ...), each opened on demand. Kept per browser. */

var A3D_DOCK={home:null,next:null,ro:null,menu:null,tap:0};
var BIM_UI_KEY='a3dUserInterface',BIM_UI_ITEMS=[['props','Properties'],['browser','Project'],['nav','Navigation Bar'],['status','Status Bar'],['tabs','Page and Sheet Tabs']];
var BIM_DOCK_KEY='a3dDockSplit';

/* ---- pure (tests/unit/revit-dock.test.mjs) ---- */
/* what shows: every item on unless kept off; anything not an item is dropped */
function bimUiParse(s){
  var v={},o=null,i;
  try{o=JSON.parse(s||'null');}catch(e){o=null;}
  for(i=0;i<BIM_UI_ITEMS.length;i++){var k=BIM_UI_ITEMS[i][0];v[k]=k==='tabs'?!!(o&&o.tabs===true):!(o&&typeof o==='object'&&o[k]===false);}   /* __acad3dV389: the tabs at the bottom only when asked for */
  return v;
}
/* __acad3dV413: what the menu lists: on the clean screen the sheets are in Present alone, so it has no switch for their tabs */
function bimUiList(clean){return BIM_UI_ITEMS.filter(function(it){return !clean||it[0]!=='tabs';});}
/* the Properties pane's share of the dock: a fraction kept between 0.15 and 0.85, 0.45 when none is kept */
function bimDockFrac(f){f=+f;return isFinite(f)&&f>0?Math.max(0.15,Math.min(0.85,f)):0.45;}

/* the next share a press gives: 30, 45, 60 percent, then back to 30 */
function bimDockNext(f){var st=[0.3,0.45,0.6],i;for(i=0;i<st.length;i++)if(st[i]>f+0.001)return st[i];return st[0];}
/* ---- the user interface's parts ---- */
function bimUiGet(){var s=null;try{s=localStorage.getItem(BIM_UI_KEY);}catch(e){}return bimUiParse(s);}
function bimUiSet(k,on){
  var v=bimUiGet();if(!(k in v))return v;
  v[k]=on===undefined?!v[k]:!!on;
  try{localStorage.setItem(BIM_UI_KEY,JSON.stringify(v));}catch(e){}
  bimUiApply();return v;
}
function bimUiApply(){
  var v=bimUiGet(),b=document.body;
  b.classList.toggle('a3d-ui-noprops',!v.props);b.classList.toggle('a3d-ui-nobrowser',!v.browser);
  b.classList.toggle('a3d-ui-tabs',v.tabs);b.classList.toggle('a3d-ui-nonav',!v.nav);b.classList.toggle('a3d-ui-nostatus',!v.status);
  try{window.dispatchEvent(new Event('resize'));}catch(e){}
  return v;
}

/* ---- the left dock ---- */
/* where Properties sat docked beside the drawing (its own query, V166d), not a drawer or a sheet */
function bimDockDesktop(){return A3D_SHELL_TIER!=='phone'&&A3D_SHELL_TIER!=='overlay'&&bimRightDesktop()&&bimCsDocks();}   /* __acad3dV377 */
function bimDockFracGet(){var s=null;try{s=localStorage.getItem(BIM_DOCK_KEY);}catch(e){}return bimDockFrac(s);}
function bimDockSetFrac(f){
  f=bimDockFrac(f);try{localStorage.setItem(BIM_DOCK_KEY,String(f));}catch(e){}
  var lp=document.getElementById('a3d-leftpanel');if(lp)lp.style.setProperty('--a3d-dock-f',String(f));
  var g=document.getElementById('a3d-docksplit');if(g)g.setAttribute('aria-valuenow',String(Math.round(f*100)));
  return f;
}
/* Properties into the dock on a computer, back to its own place on a phone or tablet */
function bimDockApply(){
  var lp=document.getElementById('a3d-leftpanel'),rp=document.getElementById('a3d-right'),pane,head,moved=false;
  if(!lp||!rp)return false;
  if(!A3D_DOCK.home&&rp.parentNode&&rp.parentNode!==document.getElementById('a3d-dockprops')){A3D_DOCK.home=rp.parentNode;A3D_DOCK.next=rp.nextSibling;}
  pane=document.getElementById('a3d-dockprops');
  if(bimDockDesktop()){
    if(!pane){
      pane=document.createElement('div');pane.id='a3d-dockprops';
      head=lp.querySelector('.a3d-projhead');lp.insertBefore(pane,head?head.nextSibling:lp.firstChild);
      var g=document.createElement('div');g.id='a3d-docksplit';g.tabIndex=0;g.title='Drag, press, or use the arrow keys to share the dock between Properties and the Project Browser; double-click to put it back';
      g.setAttribute('role','separator');g.setAttribute('aria-orientation','horizontal');g.setAttribute('aria-label','Properties and Project Browser');
      g.setAttribute('aria-valuemin','15');g.setAttribute('aria-valuemax','85');g.setAttribute('aria-controls','a3d-dockprops');
      lp.insertBefore(g,pane.nextSibling);bimDockSplitWire(g,lp);
    }
    if(rp.parentNode!==pane){pane.appendChild(rp);moved=true;}
    document.body.classList.add('a3d-revitdock');
    bimDockSetFrac(bimDockFracGet());
  }else if(document.body.classList.contains('a3d-revitdock')){
    if(A3D_DOCK.home&&rp.parentNode!==A3D_DOCK.home){A3D_DOCK.home.insertBefore(rp,A3D_DOCK.next&&A3D_DOCK.next.parentNode===A3D_DOCK.home?A3D_DOCK.next:null);moved=true;}
    document.body.classList.remove('a3d-revitdock');
  }
  bimNavEnsure();
  bimSelBar();
  if(moved)setTimeout(function(){try{window.dispatchEvent(new Event('resize'));}catch(e){}},0);
  return true;
}
function bimDockSplitWire(g,lp){
  var drag=null;
  g.addEventListener('pointerdown',function(ev){
    var pane=document.getElementById('a3d-dockprops');if(!pane)return;
    drag={y:ev.clientY,top:pane.getBoundingClientRect().top,h:lp.getBoundingClientRect().height-70};   /* the share is of the panel less 70 px (revit-dock.css), so the splitter follows the pointer */
    try{g.setPointerCapture(ev.pointerId);}catch(e){}ev.preventDefault();
  });
  g.addEventListener('pointermove',function(ev){if(drag){if(Math.abs(ev.clientY-drag.y)>3)drag.moved=true;if(drag.moved)bimDockSetFrac((ev.clientY-drag.top)/(drag.h||1));}});
  var end=function(ev){
    if(!drag)return;
    var still=!drag.moved&&ev&&ev.type==='pointerup';drag=null;
    if(still){clearTimeout(A3D_DOCK.tap);A3D_DOCK.tap=setTimeout(function(){bimDockSetFrac(bimDockNext(bimDockFracGet()));},320);}   /* a press without a drag: the next share (WCAG 2.2 2.5.7), once a double click has had its time */
    try{window.dispatchEvent(new Event('resize'));}catch(e){}
  };
  g.addEventListener('pointerup',end);g.addEventListener('pointercancel',end);
  g.addEventListener('dblclick',function(){clearTimeout(A3D_DOCK.tap);bimDockSetFrac(0.45);});
  g.addEventListener('keydown',function(ev){
    var f=bimDockFracGet();
    if(ev.key==='ArrowUp'){bimDockSetFrac(f-0.05);ev.preventDefault();}
    else if(ev.key==='ArrowDown'){bimDockSetFrac(f+0.05);ev.preventDefault();}
    else if(ev.key==='Home'){bimDockSetFrac(0.15);ev.preventDefault();}
    else if(ev.key==='End'){bimDockSetFrac(0.85);ev.preventDefault();}
    else if(ev.key==='Enter'||ev.key===' '){bimDockSetFrac(bimDockNext(f));ev.preventDefault();}
    ev.stopPropagation();   /* the model's keys are left alone while the splitter has the focus */
  });
}

/* ---- __acad3dV325: Revit's selection toggles, at the status bar's end (the app's own mode; BimCraft has no such filter) ---- */
var BIM_SELT_KEY='a3dSelToggles',BIM_SELT=[
  ['links','Select links','<svg viewBox="0 0 18 18"><path d="M7.5 10.5l3-3M6 8.5L4.5 10a2.5 2.5 0 0 0 3.5 3.5L9.5 12M12 9.5l1.5-1.5A2.5 2.5 0 0 0 10 4.5L8.5 6"/></svg>'],
  ['underlay','Select underlay elements (on a level other than the active one)','<svg viewBox="0 0 18 18"><path d="M3 11.5l6 3 6-3M3 8l6-3 6 3-6 3z"/></svg>'],
  ['pinned','Select pinned elements','<svg viewBox="0 0 18 18"><path d="M10.5 3l4.5 4.5-2 .8-2.6 2.6.3 2.6-1.2 1.2-2.4-2.4L4 15.4l-.5-.5 3.1-3.1-2.4-2.4 1.2-1.2 2.6.3 2.6-2.6z"/></svg>']];
function bimSelLoad(){
  var v=null;try{v=JSON.parse(localStorage.getItem(BIM_SELT_KEY)||'null');}catch(e){v=null;}
  BIM_SELT.forEach(function(t){A3D_SELT[t[0]]=!(v&&v[t[0]]===false);});
}
function bimSelSet(k,on){
  if(!(k in A3D_SELT))return null;
  A3D_SELT[k]=on===undefined?!A3D_SELT[k]:!!on;
  try{localStorage.setItem(BIM_SELT_KEY,JSON.stringify(A3D_SELT));}catch(e){}
  bimSelBar();try{paint();}catch(e2){}
  return A3D_SELT[k];
}
function bimSelBar(){
  var sb=document.getElementById('a3d-statusbar'),bar;
  if(!sb)return null;
  bar=document.getElementById('a3d-selt');
  if(!bar){
    bimSelLoad();
    bar=document.createElement('span');bar.id='a3d-selt';bar.className='a3d-selt';bar.setAttribute('role','group');bar.setAttribute('aria-label','Selection toggles');
    sb.appendChild(bar);
    bar.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-selt]');if(b)bimSelSet(b.getAttribute('data-selt'));});
  }
  bar.innerHTML=BIM_SELT.map(function(t){var on=A3D_SELT[t[0]]!==false;
    return '<button type="button" class="a3d-stbtn'+(on?' on':'')+'" data-selt="'+t[0]+'" aria-pressed="'+on+'" title="'+t[1]+': '+(on?'on':'off')+'" aria-label="'+t[1]+'">'+t[2]+'</button>';}).join('');
  return bar;
}

/* ---- the navigation bar, over the drawing area's top right ---- */
function bimNavEnsure(){
  var n=document.getElementById('a3d-navbar'),c=document.getElementById('a3d-canvas'),v=c&&c.parentElement;
  if(!v)return null;
  if(!n){
    n=document.createElement('div');n.id='a3d-navbar';n.className='a3d-navbar';n.setAttribute('role','toolbar');n.setAttribute('aria-label','Navigation bar');n.setAttribute('aria-orientation','vertical');
    n.innerHTML='<button type="button" class="a3d-navcs" data-nav="flip">2D</button>'+
      '<button type="button" data-nav="fit" title="Zoom to Fit" aria-label="Zoom to Fit"><svg viewBox="0 0 18 18"><path d="M3 7V3h4M11 3h4v4M15 11v4h-4M7 15H3v-4"/><rect x="6" y="6" width="6" height="6" rx="1"/></svg></button>'+
      '<button type="button" data-nav="in" title="Zoom In" aria-label="Zoom In"><svg viewBox="0 0 18 18"><circle cx="8" cy="8" r="5"/><path d="M8 5.5v5M5.5 8h5M12 12l3.5 3.5"/></svg></button>'+
      '<button type="button" data-nav="out" title="Zoom Out" aria-label="Zoom Out"><svg viewBox="0 0 18 18"><circle cx="8" cy="8" r="5"/><path d="M5.5 8h5M12 12l3.5 3.5"/></svg></button>'+
      '<button type="button" class="a3d-navcs" data-nav="show" title="Display: storeys apart, side lengths, zoom to a part" aria-label="Display" aria-haspopup="menu"><svg viewBox="0 0 18 18"><path d="M1.5 9S4.5 4 9 4s7.5 5 7.5 5-3 5-7.5 5S1.5 9 1.5 9z"/><circle cx="9" cy="9" r="2.2"/></svg></button>';   /* __acad3dV404 */
    document.body.appendChild(n);
    n.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-nav]');if(b)bimNavAct(b.getAttribute('data-nav'),b);});
    if(window.ResizeObserver){A3D_DOCK.ro=new ResizeObserver(bimNavPlace);A3D_DOCK.ro.observe(v);}
    window.addEventListener('resize',function(){bimNavPlace();bimDockApply();});   /* Properties' query can change where the shell's tier does not */
  }
  bimNavPlace();
  return n;
}
/* under the view cube, as Revit has it: the drawing area's top right */
function bimNavPlace(){
  var n=document.getElementById('a3d-navbar'),c=document.getElementById('a3d-canvas'),v=c&&c.parentElement,r;
  if(!n||!v)return;
  r=v.getBoundingClientRect();
  n.style.top=Math.round(r.top+(A3D_BCA.open?126:150))+'px';   /* under BimCraft's view cube, or the app's north arrow */n.style.left=Math.round(r.right-n.offsetWidth-10)+'px';
  n.hidden=!(r.width>0&&r.height>0);
}
function bimNavAct(a,b){
  if(a==='show'){bimCsShow(b);return;}
  if(a==='flip'){a=document.getElementById('a3d-flip');if(a)a.click();bimCsFlip();return;}
  if(A3D_BCA.open){bimNavBim(a);return;}
  try{
    if(a==='fit')fitScene();else bimZoomAbout(a==='in'?0.8:1.25);
    paint();
  }catch(e){console.warn('[BIM] Navigation bar: '+a,e);}
}
/* the BIM view: BimCraft's own Zoom to Fit; a zoom is its wheel, at the middle of the view in use */
function bimNavBim(a){
  var d=null;try{d=A3D_BCA.frame.contentDocument;}catch(e){d=null;}
  if(!d)return;
  if(a==='fit'){var f=d.querySelector('.ws-view-controls button[data-ws-command="fit"]');if(f)f.click();return;}
  var cs=[].slice.call(d.querySelectorAll('main.bc canvas')).filter(function(x){var r=x.getBoundingClientRect();return r.width>40&&r.height>40;});
  cs.sort(function(p,q){var a1=p.getBoundingClientRect(),b1=q.getBoundingClientRect();return b1.width*b1.height-a1.width*a1.height;});
  var t=cs[0];if(!t)return;
  var r=t.getBoundingClientRect(),W=A3D_BCA.frame.contentWindow;
  t.dispatchEvent(new W.WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:a==='in'?-240:240,deltaMode:0,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));
}

/* ---- View > User Interface, at the ribbon's tab row ---- */
/* BimCraft's palettes, from its page: [{id, label, on}] */
function bimUiPalettes(){
  var d=null,out=[],openId=(document.getElementById('a3d-bimright')||{}).hidden===false?A3D_BCA.pal:null;
  if(!A3D_BCA.open)return out;
  try{d=A3D_BCA.frame.contentDocument;}catch(e){d=null;}
  if(d)[].slice.call(d.querySelectorAll('aside.bc-right .bc-rtab[data-rtab]')).forEach(function(b){var id=b.getAttribute('data-rtab');out.push({id:id,label:b.textContent.trim(),on:id===openId});});
  return out;
}
function bimUiMenu(anchor){
  var m=A3D_DOCK.menu,v=bimUiGet(),h='',pals;
  if(m&&m.parentNode){m.parentNode.removeChild(m);A3D_DOCK.menu=null;if(m.__from===anchor)return null;}
  m=document.createElement('div');m.className='a3d-uimenu';m.setAttribute('role','menu');m.__from=anchor;
  bimUiList(bimCsClean()).forEach(function(it){h+='<button type="button" role="menuitemcheckbox" aria-checked="'+v[it[0]]+'" data-uiitem="'+it[0]+'"><i>'+(v[it[0]]?'✓':'')+'</i>'+it[1]+'</button>';});
  pals=bimUiPalettes();
  if(pals.length){h+='<div class="a3d-uimenu-sep">Palettes</div>';pals.forEach(function(p){h+='<button type="button" role="menuitemcheckbox" aria-checked="'+p.on+'" data-uipal="'+p.id+'"><i>'+(p.on?'✓':'')+'</i>'+p.label+'</button>';});}
  m.innerHTML=h;document.body.appendChild(m);A3D_DOCK.menu=m;
  var r=anchor.getBoundingClientRect();m.style.right='auto';m.style.left='0px';m.style.left=Math.round(Math.max(8,Math.min(r.left,window.innerWidth-m.offsetWidth-8)))+'px';m.style.top=Math.round(Math.max(8,Math.min(r.bottom+2,window.innerHeight-m.offsetHeight-8)))+'px';   /* __acad3dV404: from Settings, at the foot, it stays in the window */
  m.addEventListener('click',function(ev){
    var b=ev.target&&ev.target.closest&&ev.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-uiitem'))bimUiSet(b.getAttribute('data-uiitem'));
    else if(b.hasAttribute('data-uipal'))bimCraftAppPalette(b.getAttribute('data-uipal'));
    if(m.parentNode)m.parentNode.removeChild(m);A3D_DOCK.menu=null;
  });
  setTimeout(function(){document.addEventListener('pointerdown',function off(ev){if(m.contains(ev.target)||ev.target===anchor||anchor.contains(ev.target))return;document.removeEventListener('pointerdown',off,true);if(m.parentNode)m.parentNode.removeChild(m);A3D_DOCK.menu=null;},true);},0);
  return m;
}

export { bimDockApply, bimNavPlace, bimUiApply, bimUiGet, bimUiMenu, bimUiSet };
