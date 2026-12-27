import { A3D, A3D_DOCS } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { A3D_PLOT } from '../layers/layer-rules.js';
import { bimEsc } from '../layers/layer-manager.js';
import { toScreen } from '../io/import-entry.js';
import { paint } from '../map/terrain-3d.js';
import { A3D_SHELL_TIER } from '../assets/library-drag.js';
import { A3D_REV } from '../core/objects-save.js';
import { bimViewCur, bimViewGo } from '../ui/view-tabs.js';
import { bimPbOpen } from '../ui/path-bar.js';
import { BIM_CL_FILE, BIM_CL_V, bimClAskHtml, bimClCardHtml, bimClCode, bimClLine } from './claude-link.js';
import { BIM_CL_HELPER } from './helper-text.js';
import { bimClPlan, bimClRead, bimClRings, bimClRowText } from './claude-tools.js';

/* claude-link-run.js -- V398 (docs/work-orders/v398/SPEC.md): the app's end of the link to the person's own Claude, on the page. Claude starts
   the helper (src/helper/bim-claude-link.mjs); this page asks the helper for work, on this computer only and only after Connect is pressed. A read
   is answered at once. A change is worked out, shown in a card and drawn; it is made when the person presses, in one undo step. The pairing
   code stays in this browser, never in the project; the app never sees a sign-in or a key. */
var BIM_CL_URL='http://127.0.0.1:47831',BIM_CL_CODE='bim-claude-code',BIM_CL_ON='bim-claude-on',BIM_CL_WAIT=45000;
var A3D_CL={st:'off',say:'',open:false,seq:0,page:'',ctl:null,tries:0,ask:null,last:null,known:false,code:'',setup:false};
function bimClGet(s,k){try{return window[s].getItem(k)||'';}catch(e){return '';}}
function bimClPut(s,k,v){try{if(v)window[s].setItem(k,v);else window[s].removeItem(k);}catch(e){console.warn('[BIM] The link to Claude could not be kept in this browser',e);}}
function bimClRandom(n){return window.crypto.getRandomValues(new Uint8Array(n));}
function bimClKey(){
  var S=A3D_CL,c=S.code||bimClGet('localStorage',BIM_CL_CODE);
  if(!/^[A-Z2-7]{20}$/.test(c)){c=bimClCode(bimClRandom(20));bimClPut('localStorage',BIM_CL_CODE,c);}
  S.code=c;
  return c;
}
function bimClUrl(u){BIM_CL_URL=u;return u;}   /* the suites' own port */
/* a phone or a tablet: no program of ours can run there */
function bimClPhone(){var n=navigator;return A3D_SHELL_TIER==='phone'||/Android|iPhone|iPad|iPod/i.test(n.userAgent)||/Mac/.test(n.platform||'')&&n.maxTouchPoints>1;}
/* ---- the link ---- */
function bimClPost(path,m){
  m.page=A3D_CL.page;
  return fetch(BIM_CL_URL+path,{method:'POST',headers:{'x-bim-code':bimClKey(),'content-type':'application/json'},body:JSON.stringify(m),signal:A3D_CL.ctl.signal,targetAddressSpace:'loopback'})
    .then(function(r){return r.json().then(function(o){return {status:r.status,o:o||{}};});});
}
function bimClSet(st,say){A3D_CL.st=st;A3D_CL.say=say||'';bimClDraw();}
function bimClOn(){
  var S=A3D_CL;
  if(bimClPhone())return false;
  if(S.ctl)S.ctl.abort();
  S.ctl=new AbortController();S.page=bimClCode(bimClRandom(20));S.tries=0;S.seq++;
  bimClPut('sessionStorage',BIM_CL_ON,'1');
  bimClSet('wait');bimClHello(S.seq);
  return true;
}
/* say: why, when the person did not press */
function bimClOff(say){
  var S=A3D_CL,c=S.ctl;
  if(S.st==='on'&&!say)bimClPost('/bye',{}).then(null,function(){});
  S.seq++;S.ctl=null;
  if(c)setTimeout(function(){c.abort();},say?0:300);
  bimClPut('sessionStorage',BIM_CL_ON,'');
  bimClEnd({status:'disconnected',note:'The person disconnected the app. Nothing was changed.'});
  bimClSet('off',say);
  return true;
}
function bimClHello(n){
  var S=A3D_CL;
  if(n!==S.seq)return;
  bimClPost('/hello',{}).then(function(r){
    if(n!==S.seq)return;
    if(r.status===403){bimClOff('The helper on this computer is not paired with this browser. Run the line again, then press Connect.');S.setup=true;bimClDraw();return;}
    if(r.status!==200||r.o.app!=='bim-claude-link'){bimClOff('Something else answers on this computer where the helper should be.');return;}
    if(r.o.v!==BIM_CL_V){bimClOff('The helper on this computer is of another version. Save it and run the line again.');S.setup=true;bimClDraw();return;}
    S.tries=0;S.setup=false;
    if(!S.known){S.known=true;bimClPut('localStorage',BIM_CL_CODE+'-used','1');}
    bimClSet('on');bimClNext(n);
  }).then(null,function(){bimClLater(n);});
}
/* it did not answer: Claude is not open, or the browser does not let the page ask */
function bimClLater(n){
  var S=A3D_CL;
  if(n!==S.seq)return;
  if(S.st!=='wait')bimClSet('wait');
  S.tries++;
  setTimeout(function(){bimClHello(n);},S.tries<20?3000:10000);
  if(navigator.permissions&&navigator.permissions.query)navigator.permissions.query({name:'loopback-network'}).then(function(p){
    if(n===S.seq&&S.st==='wait'&&p.state==='denied'&&!S.say)bimClSet('wait','This browser does not let the page reach apps on this device. Allow it in the site\u2019s settings, beside the address');
  },function(){});   /* a browser without that permission does not ask */
}
function bimClNext(n){
  var S=A3D_CL;
  if(n!==S.seq)return;
  bimClPost('/next',{}).then(function(r){
    if(n!==S.seq)return;
    if(r.o.moved){bimClOff('Claude is connected to another page of the app now.');return;}
    if(r.status!==200){bimClLater(n);return;}
    if(r.o.cancel){if(S.ask&&S.ask.id===r.o.cancel)bimClEnd(null,'Claude took its suggestion back');}
    else if(r.o.name)bimClWork(r.o,n);
    bimClNext(n);
  }).then(null,function(){bimClLater(n);});
}
function bimClReply(id,out){if(A3D_CL.ctl)bimClPost('/done',{id:id,out:out}).then(null,function(e){console.warn('[BIM] An answer did not reach Claude',e);});}
/* ---- the work ---- */
function bimClWork(m,n){
  var S=A3D_CL,p,out;
  try{
    if(m.name==='read_project'){
      out=bimClRead();
      if(S.last)out.last_suggestion=S.last;
      if(S.ask)out.waiting='The person is still looking at a change you suggested.';
      bimClReply(m.id,out);return;
    }
    if(S.ask){bimClReply(m.id,{error:'The person is still looking at another change. Wait for their choice: read the project to see it.'});return;}
    p=bimClPlan(m.name,m.args);
  }catch(e){console.warn('[BIM] What Claude asked for could not be done',e);p={error:'The app could not do that: '+(e&&e.message||e)};}
  if(p.error){bimClReply(m.id,{error:p.error});return;}
  S.ask={id:m.id,seq:n,name:m.name,args:m.args,p:p,doc:A3D_DOCS.active,rev:A3D_REV,told:false,busy:false};
  S.ask.timer=setTimeout(function(){
    if(S.ask&&S.ask.id===m.id){S.ask.told=true;bimClReply(m.id,{status:'waiting',note:'The person has not chosen yet. The change is still on their screen and nothing has changed. Read the project later to see what they chose.'});}
  },BIM_CL_WAIT);
  bimClAskDraw(true);
}
/* the change on screen is over: out goes to Claude, now or with its next read; null: Claude knows */
function bimClEnd(out,say){
  var S=A3D_CL,q=S.ask,e=document.getElementById('a3d-clask');
  if(!q)return;
  clearTimeout(q.timer);S.ask=null;
  if(e){if(e.contains(document.activeElement))document.activeElement.blur();e.parentNode.removeChild(e);}
  if(out){
    S.last={change:q.name,status:out.status};
    if(!q.told)bimClReply(q.id,out);
  }
  if(say)a3dToast(say);
  paint();
}
function bimClNo(){bimClEnd({status:'refused',note:'The person refused it. Nothing was changed.'});}
function bimClYes(){
  var S=A3D_CL,q=S.ask,p,off={};
  if(!q||q.busy)return;
  if(A3D_REV!==q.rev){   /* the project changed while the card was up: worked out again, and shown again if it is not the same */
    p=bimClPlan(q.name,q.args);
    if(p.error){bimClEnd({status:'not possible',note:p.error},'The project has changed, and this no longer fits it');return;}
    if(q.p.A.rows)q.p.A.rows.forEach(function(r){off[r.what]=r.off;});
    if(p.A.rows)p.A.rows.forEach(function(r){r.off=off[r.what];});
    p.was=q.html;q.p=p;q.rev=A3D_REV;
    if(p.was!==bimClAskText(p)){bimClAskDraw();a3dToast('The project has changed: look at it again');return;}
  }
  if(q.p.A.rows&&!q.p.A.rows.some(function(r){return !r.off;})){a3dToast('Nothing is ticked');return;}
  q.busy=true;
  if(bimViewCur()!=='own')bimViewGo('own');
  Promise.resolve().then(q.p.go).then(function(r){
    if(S.ask!==q)return;
    if(r.error){bimClEnd({status:'not possible',note:r.error},r.error);return;}
    r.status='accepted';
    bimClEnd(r,'Done. Undo takes it back');
  }).then(null,function(e){
    console.warn('[BIM] A change Claude suggested',e);
    if(S.ask===q)bimClEnd({status:'not possible',note:'The app could not make it.'},'That did not work: '+(e&&e.message||e));
  });
}
/* ---- on the page ---- */
function bimClAskText(p){return bimClAskHtml(p.A,function(r){var t=bimClRowText(r,p.A.units);return {now:t.now,next:t.next+t.given};},bimEsc);}
function bimClAskDraw(first){
  var S=A3D_CL,q=S.ask,e=document.getElementById('a3d-clask');
  if(!q)return;
  if(!e){
    e=document.createElement('div');e.id='a3d-clask';e.setAttribute('role','dialog');e.setAttribute('aria-labelledby','a3d-clah');e.tabIndex=-1;
    e.addEventListener('click',bimClPress);
    e.addEventListener('change',function(ev){var i=ev.target.getAttribute('data-clrow');if(i!==null&&S.ask){S.ask.p.A.rows[i].off=!ev.target.checked;S.ask.html=bimClAskText(S.ask.p);}});
    document.body.appendChild(e);
  }
  q.html=bimClAskText(q.p);
  e.innerHTML=q.html;
  if(first)bimClShut();
  paint();
}
function bimClState(){
  var S=A3D_CL;
  return {st:S.st,say:S.say,phone:bimClPhone(),known:S.known,open:S.setup,line:bimClLine(bimClKey(),location.protocol==='file:'?'null':location.origin)};
}
/* the card, and the sign that the link is on */
function bimClDraw(){
  var S=A3D_CL,e=document.getElementById('a3d-claude'),b=document.getElementById('a3d-clsign'),t=S.st==='on'?'Claude connected':S.st==='wait'?'Looking for Claude':'',h,k;
  if(!t){if(b)b.parentNode.removeChild(b);}
  else{
    if(!b){b=document.createElement('button');b.type='button';b.id='a3d-clsign';b.addEventListener('click',function(){if(S.open)bimClShut();else bimClOpen();});document.body.appendChild(b);}
    b.className=S.st;b.innerHTML='<i></i>'+t;
  }
  if(!S.open)return;
  h=bimClCardHtml(bimClState(),bimEsc);
  if(!e){
    e=document.createElement('div');e.id='a3d-claude';e.setAttribute('role','dialog');e.setAttribute('aria-labelledby','a3d-clh');
    e.addEventListener('click',bimClPress);document.body.appendChild(e);
  }
  if(S.html===h&&e.firstChild)return;
  k=e.contains(document.activeElement)?document.activeElement.getAttribute('data-cl')||'on':'';
  S.html=h;e.innerHTML=h;
  if(k)(e.querySelector('[data-cl="'+k+'"]')||e.querySelector('button')).focus();
}
function bimClOpen(){
  var S=A3D_CL,e;
  bimPbOpen('');
  S.known=S.known||!!bimClGet('localStorage',BIM_CL_CODE+'-used');
  S.open=true;S.html='';bimClDraw();
  e=document.querySelector('#a3d-claude .a3d-btn-pri')||document.querySelector('#a3d-claude button');
  if(e)e.focus();
  return true;
}
function bimClShut(){
  var e=document.getElementById('a3d-claude');
  A3D_CL.open=false;
  if(!e)return false;
  if(e.contains(document.activeElement))document.activeElement.blur();
  e.parentNode.removeChild(e);
  return true;
}
function bimClSave(){
  var a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([BIM_CL_HELPER],{type:'text/javascript'}));a.download=BIM_CL_FILE;
  document.body.appendChild(a);a.click();document.body.removeChild(a);
  setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
  a3dToast('Saved as '+BIM_CL_FILE);
}
/* the line on the clipboard; where the browser does not allow it, marked for the person to copy */
function bimClCopy(){
  var c=document.querySelector('#a3d-claude code'),r;
  function mark(){r=document.createRange();r.selectNodeContents(c);window.getSelection().removeAllRanges();window.getSelection().addRange(r);a3dToast('Press Ctrl+C (on a Mac, Command+C) to copy it');}
  if(!c)return;
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(c.textContent).then(function(){a3dToast('Copied');},mark);
  else mark();
}
function bimClPress(ev){
  var b=ev.target.closest&&ev.target.closest('[data-cl]'),a=b&&b.getAttribute('data-cl');
  if(!a)return;
  if(a==='on')bimClOn();
  else if(a==='off')bimClOff();
  else if(a==='close')bimClShut();
  else if(a==='setup'){A3D_CL.setup=true;bimClDraw();}
  else if(a==='save')bimClSave();
  else if(a==='copy')bimClCopy();
  else if(a==='yes')bimClYes();
  else if(a==='no')bimClNo();
}
/* the shape a change would make, over the drawing until the person has chosen; never on a sheet or a print */
function drawClaudeAsk(ctx,V,W,H){
  var q=A3D_CL.ask,L;
  if(!q||!q.p.at||A3D.sheetCapture||A3D_PLOT.on)return;
  L=bimClRings(q.p.at);
  ctx.save();ctx.strokeStyle='#d9773c';ctx.fillStyle='rgba(217,119,60,0.16)';ctx.lineWidth=2;ctx.setLineDash([7,4]);
  L.forEach(function(s){
    [s.y0,s.y1].forEach(function(y,k){
      ctx.beginPath();
      s.ring.forEach(function(p,j){var c=toScreen([p[0],y,p[1]],V,W,H);if(j)ctx.lineTo(c[0],c[1]);else ctx.moveTo(c[0],c[1]);});
      ctx.closePath();if(k)ctx.fill();ctx.stroke();
    });
    ctx.beginPath();
    if(s.ring.length<=24)s.ring.forEach(function(p){var a=toScreen([p[0],s.y0,p[1]],V,W,H),b=toScreen([p[0],s.y1,p[1]],V,W,H);ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);});
    ctx.stroke();
  });
  ctx.restore();
}
document.addEventListener('keydown',function(ev){
  if(ev.key!=='Escape'||!A3D_CL.open)return;
  ev.preventDefault();ev.stopPropagation();bimClShut();
},true);
/* another project is on screen: what was asked was for the one before */
window.addEventListener('a3ddocs',function(){
  if(A3D_CL.ask&&A3D_CL.ask.doc!==A3D_DOCS.active)bimClEnd({status:'withdrawn',note:'The person went to another project. Nothing was changed. Read the project that is open now.'},'Claude\u2019s suggestion was for the other project');
});
/* the page loaded again in the tab the person had connected: the link goes on */
setTimeout(function(){if(bimClGet('sessionStorage',BIM_CL_ON)&&A3D_CL.st==='off')bimClOn();},1500);
export { A3D_CL, bimClKey, bimClOff, bimClOn, bimClOpen, bimClUrl, drawClaudeAsk };
