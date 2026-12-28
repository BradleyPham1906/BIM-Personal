import { A3D } from '../core/state.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimTypingDrag } from '../gizmo/gizmo-handles.js';
import { bimShellOverlay } from '../assets/library-drag.js';
import { bimLtMenuClose, bimLtMenuOpen } from '../sheets/layout-tabs.js';
import { bimPbDraw } from './path-bar.js';
import { bimRoNow } from './roles-run.js';
import { bimTbGrip, bimTbNow } from './tool-place.js';
import { BIM_TG_MOST, BIM_TG_SAY, bimTgGroups, bimTgPick, bimTgRow, bimTgTip } from './tool-groups.js';
import { bimTgIcon } from './tool-icons.js';
import { bimFbFit, bimFbRoom } from './fit-bar.js';
import { A3D_CS, bimCsClean, bimCsPhone, bimCsPut, bimCsRun } from './clean-screen.js';
import { bimRpNums } from './right-tabs-run.js';
import { bimCmdCatalog } from '../commands/command-catalogue.js';

/* tool-bar.js -- V405 (docs/work-orders/v405/SPEC.md): the step's toolbar drawn: an icon and its name, a line between the groups (tool-groups.js), as many as fit and the
   rest under More. A press runs what is on the button; its arrow, a held press or an arrow key across the bar opens the other ways, and the one used last stays on top.
   One Tab stop for the tools, the arrow keys go along them. The grip and the four edges are tool-place.js. */
var BIM_TG_KEY='a3dToolsUsed',A3D_TG={key:'',groups:[],has:null,by:{},used:null,at:'',hold:0,held:false,x:0,y:0,open:'',was:'',press:null};
function bimTgUsed(){
  var u=null;
  if(A3D_TG.used)return A3D_TG.used;
  try{u=JSON.parse(localStorage.getItem(BIM_TG_KEY)||'null');}catch(e){console.warn('[BIM] The tools used last could not be read',e);}
  return A3D_TG.used=u&&typeof u==='object'?u:{};
}
function bimTgKeep(slot,id){
  bimTgUsed()[slot]=id;
  try{localStorage.setItem(BIM_TG_KEY,JSON.stringify(A3D_TG.used));}catch(e){console.warn('[BIM] The tool used last was not kept',e);}
}
/* the step's groups for this person, each tool with the ways that are there */
function bimTgNow(step){
  var T=A3D_TG,role=bimRoNow(),touch=bimShellOverlay(),k=step+'|'+role+'|'+touch,by={},has;
  if(!T.has){
    bimCmdCatalog().forEach(function(c){by[c.id]=c;if(c.ribbon)by['act:'+c.ribbon]=by['act:'+c.ribbon]||c;});
    if(by['cmd:WALL']){T.by=by;T.key='';T.has=function(id){return !/^(cmd|act|craft):/.test(id)||!!T.by[id];};}   /* else the commands are still being read */
  }
  if(T.key===k)return T.groups;
  has=T.has||function(){return true;};
  T.key=k;
  T.groups=bimTgGroups(step,role,touch).map(function(g){return g.filter(function(t){return has(t.id);}).map(function(t){
    return t.more?{name:t.name,id:t.id,icon:t.icon,lit:t.lit,more:t.more.filter(function(v){return has(v.id);})}:t;});});
  return T.groups;
}
/* what a tool's tooltip says: its name, the short name typed for it, and what it does */
function bimTgSay(t){
  var c=A3D_TG.by[t.id],k=c&&(c.aliases||[]).filter(function(a){return a.length<4;})[0],h=BIM_TG_SAY[t.id]||(c&&c.desc)||'';
  return bimTgTip(t.name,k||'',/^[A-Z][a-z' ]/.test(h)?h.charAt(0).toLowerCase()+h.slice(1):h);
}
function bimTgHtml(step){
  var used=bimTgUsed(),h='',n=0;
  bimTgNow(step).forEach(function(g,i){
    if(!g.length)return;
    if(n++)h+='<i class="a3d-cline" data-g="'+i+'"></i>';
    g.forEach(function(t){
      var p=bimTgPick(t,used),ways=p.more>1;
      h+='<div class="a3d-ct'+(ways?' ways':'')+'" data-slot="'+t.id+'" data-g="'+i+'"><button type="button" tabindex="-1" data-csm="'+p.id+'"'+(t.lit?' data-csk="'+t.lit.join(' ')+'"':'')+(/^cs:(select|pan)$/.test(t.id)?' aria-pressed="false"':'')+
        ' title="'+bimEsc(bimTgSay(p))+'">'+bimTgIcon(p.icon)+'<span>'+bimEsc(p.name)+'</span></button>'+
        (ways?'<button type="button" class="a3d-ctv" tabindex="-1" data-cs="ways" aria-haspopup="menu" aria-expanded="false" aria-label="Other ways: '+bimEsc(p.name)+'" title="Other ways">'+bimTgIcon('ways')+'</button>':'')+'</div>';
    });
  });
  return bimTbGrip()+h+'<button type="button" tabindex="-1" data-cs="more" aria-haspopup="menu" title="The step\'s other tools" hidden>'+bimTgIcon('more')+'<span>More</span></button><i class="a3d-cline"></i>'+
    '<button type="button" class="a3d-call" tabindex="-1" data-cs="all" aria-expanded="'+A3D_CS.all+'" title="'+bimTgTip('All tools','','every tool of the app, by kind')+'">'+bimTgIcon('all')+'<span>All tools</span></button>';
}
function bimTgBar(){return document.getElementById('a3d-ctools');}
function bimTgSlot(id){return [].filter.call(bimTgBar().querySelectorAll('.a3d-ct'),function(e){return e.getAttribute('data-slot')===id;})[0]||null;}
function bimTgDraw(step){
  var bar=bimTgBar(),f=bar&&bar.contains(document.activeElement)?document.activeElement:null,s=f&&f.closest('.a3d-ct'),k=f&&f.getAttribute('data-cs'),b;
  if(!bimCsPut('a3d-ctools',bimTgHtml(step)))return;
  bar.setAttribute('aria-label','Tools: '+step);
  bimTgFit();
  if(!f)return;   /* the buttons are new: the focus stays where it was */
  b=s?bimTgSlot(s.getAttribute('data-slot')):bar.querySelector('[data-cs="'+k+'"]');
  b=b&&(s?b.querySelector('[data-csm]'):b);
  if(b)b.focus({preventScroll:true});
}
function bimTgUp(){return /^(left|right)$/.test(bimTbNow())&&!bimCsPhone();}
/* __acad3dV402: the toolbar stands in the room between what is at its two ends, and shows the tools that fit, nine at most; the rest are under More. Its lit tool always shows */
/* __acad3dV413: the right panel where it lies over the drawing, as on a tablet: the bar keeps to what is left beside it */
function bimTgOver(){
  var r=document.getElementById('a3d-right');
  return r&&r.classList.contains('open')&&r.getClientRects().length&&/^(absolute|fixed)$/.test(getComputedStyle(r).position)?r:null;
}
function bimTgBeside(){
  var r=document.getElementById('a3d-right');
  if(r&&window.MutationObserver)new MutationObserver(function(){bimTgFit();}).observe(r,{attributes:true,attributeFilter:['class']});
}
function bimTgFit(){
  var bar=bimTgBar(),vp=bar&&bar.parentNode,up=bimTgUp(),B,C,r,n,m,more,room,g=2,z,a,sizes,F,on,end,row,extra,over,see={};
  if(!A3D_CS.ready||!bimCsClean()||A3D_CS.app||!bar.getClientRects().length)return;
  function size(e){return up?e.offsetHeight:e.offsetWidth;}
  B=[].slice.call(bar.querySelectorAll('.a3d-ct'));C=[].slice.call(bar.querySelectorAll('.a3d-cline[data-g]'));more=bar.querySelector('[data-cs="more"]');
  if(!more)return;
  B.concat(C,more).forEach(function(b){b.hidden=false;});
  r=vp.getBoundingClientRect();z=document.getElementById('a3d-navbar');n=z&&z.getClientRects().length?z.getBoundingClientRect():null;
  a=bimTgOver();a=a||document.getElementById('a3d-assist');a=a&&a.getClientRects().length?a.getBoundingClientRect():null;if(a&&(a.left<=r.left+60||a.left>=r.right))a=null;   /* a narrow window has the Assistant over the drawing */
  if(up){room={x:0,w:r.height-(bimTbNow()==='left'?140:n?290:160)};bar.style.left=bar.style.maxWidth='';}
  else{
    m=bar.getBoundingClientRect();
    room=bimFbRoom({w:r.width,left:0,right:a?r.right-a.left:0,nav:n&&n.bottom>m.top&&n.top<m.bottom?n.width:0,gap:bimCsPhone()?8:12});
    bar.style.left=Math.round(room.x+room.w/2)+'px';bar.style.maxWidth=Math.round(room.w)+'px';
  }
  sizes=B.map(function(b,i){return size(b)+(i&&b.getAttribute('data-g')!==B[i-1].getAttribute('data-g')?9+g:0);});   /* the line before a group goes with its first tool */
  end=[].slice.call(bar.children).reduce(function(s,b){return B.indexOf(b)<0&&C.indexOf(b)<0&&b!==more&&b.getClientRects().length?s+size(b)+g+4:s;},12);
  over=B.length>BIM_TG_MOST;extra=size(more)+g;
  F=bimFbFit(sizes.slice(0,BIM_TG_MOST),room.w-end-(over?extra:0),g,over?0:extra);
  F.more=F.more||over;
  on=B.map(function(b){return !!b.querySelector('.on');}).indexOf(true);
  B.forEach(function(b,i){b.hidden=F.more&&(on>=F.n?i>=F.n-1&&i!==on:i>=F.n);if(!b.hidden)see[b.getAttribute('data-slot')]=b.getAttribute('data-g');});
  row=bimTgRow(A3D_TG.groups,function(id){return see.hasOwnProperty(id);},B.length).row;
  C.forEach(function(c){c.hidden=!row.some(function(t,i){return t.line&&see[row[i+1].id]===c.getAttribute('data-g');});});
  more.hidden=!F.more;
  document.body.style.setProperty('--tb-w',up&&bimTbNow()==='right'?bar.offsetWidth+10+'px':'0px');   /* __acad3dV404: the view buttons stand clear of a toolbar at the right */
  bimRpNums();
  bimTgStop();
}
/* the buttons the arrow keys go along, and the one of them Tab stops at */
function bimTgStops(){return [].filter.call(bimTgBar().querySelectorAll('.a3d-ct:not([hidden])>[data-csm],[data-cs="more"]:not([hidden]),[data-cs="all"]'),function(b){return b.getClientRects().length;});}
function bimTgName(b){var s=b.closest('.a3d-ct');return s?s.getAttribute('data-slot'):b.getAttribute('data-cs');}
function bimTgStop(){
  var L=bimTgStops(),at=L.filter(function(b){return bimTgName(b)===A3D_TG.at;})[0]||L[0];
  [].forEach.call(bimTgBar().querySelectorAll('button[tabindex="0"]:not(.a3d-cgrip)'),function(b){if(b!==at)b.tabIndex=-1;});
  if(at)at.tabIndex=0;
}
/* a menu of tools beside a button of the bar, on the side the drawing is */
function bimTgMenu(b,L,now,pick){
  var r=b.getBoundingClientRect(),m=bimLtMenuOpen(0,0,L.map(function(v){return [v.name,v.id,false,bimTgIcon(v.icon)];}),pick),q=(m.classList.add('a3d-ctmenu'),m.getBoundingClientRect()),at=bimTgUp()?bimTbNow():bimTbNow()==='top'&&!bimCsPhone()?'top':'foot',T=bimTgBar().getBoundingClientRect(),x=r.left,y=T.top-q.height-6,B,i;
  if(at==='top')y=T.bottom+6;
  else if(at==='left'){x=T.right+6;y=r.top;}
  else if(at==='right'){x=T.left-q.width-6;y=r.top;}
  m.style.left=Math.round(Math.max(8,Math.min(x,window.innerWidth-q.width-8)))+'px';m.style.top=Math.round(Math.max(8,Math.min(y,window.innerHeight-q.height-8)))+'px';
  m.setAttribute('role','menu');
  B=[].slice.call(m.querySelectorAll('button'));
  B.forEach(function(e){var on=e.getAttribute('data-ltm')===now;e.setAttribute('role',now?'menuitemradio':'menuitem');if(now)e.setAttribute('aria-checked',String(on));if(on)i=e;});
  m.addEventListener('keydown',function(ev){
    var k=B.indexOf(document.activeElement),d={ArrowDown:1,ArrowUp:-1}[ev.key];
    if(d)B[(k+d+B.length)%B.length].focus();
    else if(ev.key==='Home')B[0].focus();
    else if(ev.key==='End')B[B.length-1].focus();
    else if(ev.key==='Escape'||ev.key==='Tab'){bimLtMenuClose();b.focus({preventScroll:true});}
    else return;
    ev.preventDefault();ev.stopPropagation();
  });
  (i||B[0]).focus({preventScroll:true});
  return m;
}
/* the other ways of a tool; the one chosen stays on its button */
function bimTgWays(s){
  var slot=s.getAttribute('data-slot'),t=null;
  if(A3D_TG.was===slot){A3D_TG.was='';return false;}   /* its arrow pressed again: shut */
  A3D_TG.groups.forEach(function(g){g.forEach(function(x){if(x.id===slot)t=x;});});
  if(!t||!t.more)return false;
  A3D_TG.open=slot;
  bimTgMenu(s.querySelector('[data-csm]'),t.more,bimTgPick(t,bimTgUsed()).id,function(id){bimTgUse(slot,id);});
  return true;
}
function bimTgUse(slot,id){
  bimTgKeep(slot,id);A3D_TG.at=slot;
  bimPbDraw();
  slot=bimTgSlot(slot);if(slot&&!slot.hidden)slot.querySelector('[data-csm]').focus({preventScroll:true});
  bimCsRun(id);
}
/* what does not fit, each with all its ways */
function bimTgMore(b){
  var L=[],of={},shut={};
  [].forEach.call(bimTgBar().querySelectorAll('.a3d-ct[hidden]'),function(e){shut[e.getAttribute('data-slot')]=1;});
  A3D_TG.groups.forEach(function(g){g.forEach(function(t){if(shut[t.id])(t.more||[t]).forEach(function(v){of[v.id]=t;L.push(v);});});});
  if(L.length)bimTgMenu(b,L,'',function(id){if(of[id].more)bimTgKeep(of[id].id,id);bimPbDraw();bimCsRun(id);});
}
/* the drawing's own keys leave these alone: every key in a menu of the bar, the arrows along the bar, and Enter or Space on a button reached with the keyboard, which until
   V405 ran the last command again instead. A button pressed with the mouse does not hold them (V413: the browser calls it reached with the keyboard as soon as any
   key is pressed, so the button pressed is kept), and a line being drawn or a value typed into a drag has them first */
function bimTgOwn(ev){
  var t=ev.target;
  if(!t||!t.closest||ev.ctrlKey||ev.metaKey||ev.altKey)return false;
  if(t.closest('.a3d-ctmenu'))return true;
  if(ev.key==='Enter'||ev.key===' ')return !A3D.sk&&!bimTypingDrag()&&!!t.closest('button')&&t.closest('button')!==A3D_TG.press&&t.matches(':focus-visible');
  return /^(Arrow(Left|Right|Up|Down)|Home|End)$/.test(ev.key)&&!!t.closest('#a3d-ctools button');
}
function bimTgKeys(ev){
  var b=ev.target.closest('button'),up=bimTgUp(),L,i,d,s;
  if(!b||b.classList.contains('a3d-cgrip')||ev.ctrlKey||ev.metaKey)return;
  L=bimTgStops();i=L.indexOf(b);d=up?{ArrowDown:1,ArrowUp:-1}[ev.key]:{ArrowRight:1,ArrowLeft:-1}[ev.key];s=b.closest('.a3d-ct');
  if(d)i=(i+d+L.length)%L.length;
  else if(ev.key==='Home')i=0;
  else if(ev.key==='End')i=L.length-1;
  else if((up?/^Arrow(Left|Right)$/:/^Arrow(Up|Down)$/).test(ev.key)){
    ev.preventDefault();ev.stopPropagation();
    A3D_TG.was='';
    if(s&&s.classList.contains('ways'))bimTgWays(s);else if(b.getAttribute('data-cs')==='more')bimTgMore(b);
    return;
  }else return;
  ev.preventDefault();ev.stopPropagation();
  A3D_TG.at=bimTgName(L[i]);bimTgStop();L[i].focus({preventScroll:true});
}
function bimTgWire(bar){
  var T=A3D_TG;
  function off(){clearTimeout(T.hold);T.hold=0;}
  window.addEventListener('pointerdown',function(ev){
    var b=ev.target.closest&&ev.target.closest('button');
    T.was=document.querySelector('#a3d-ltmenu.a3d-ctmenu')?T.open:'';   /* before the menu shuts itself */
    if(b)T.press=b;
  },true);
  window.addEventListener('keydown',function(ev){if(/^(Tab|Arrow|Home$|End$)/.test(ev.key))T.press=null;},true);   /* the focus goes by the keys again */
  bimTgBeside();
  bar.addEventListener('pointerdown',function(ev){
    var s=ev.target.closest('.a3d-ct.ways');
    T.held=false;off();
    if(!s||ev.button>0||ev.target.closest('.a3d-ctv'))return;
    T.x=ev.clientX;T.y=ev.clientY;
    T.hold=setTimeout(function(){T.hold=0;T.held=true;T.was='';bimTgWays(s);},450);
  });
  bar.addEventListener('pointermove',function(ev){if(T.hold&&Math.abs(ev.clientX-T.x)+Math.abs(ev.clientY-T.y)>10)off();});
  ['pointerup','pointercancel','pointerleave'].forEach(function(k){bar.addEventListener(k,off);});
  bar.addEventListener('click',function(ev){if(T.held){T.held=false;ev.stopPropagation();ev.preventDefault();}},true);
  bar.addEventListener('focusin',function(ev){var b=ev.target.closest('button');if(b&&!b.matches('.a3d-cgrip,.a3d-ctv')){T.at=bimTgName(b);bimTgStop();}});
  bar.addEventListener('keydown',bimTgKeys);
}
window.__acad3dV405='toolgroups,icons,ways,onestop';
export { A3D_TG, bimTgDraw, bimTgFit, bimTgMore, bimTgOwn, bimTgWays, bimTgWire };
