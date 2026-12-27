import { A3D_DOCS } from '../core/state.js';
import { bimEsc } from '../layers/layer-manager.js';
import { A3D_SHELL_TIER } from '../assets/library-drag.js';
import { bimRtIsOpen } from '../bim/room-table-run.js';
import { bimPbOpen } from '../ui/path-bar.js';
import { bimClAskText } from './claude-tools.js';
import { A3D_CL, bimClPut, bimClShut } from './claude-link-run.js';
import { bimAsModel, bimAsWhy } from './assist-talk.js';
import {
  BIM_AS_TRY, bimAsBtn, bimAsEmptyHtml, bimAsEntry, bimAsFilesHtml, bimAsHtml, bimAsKeyHtml, bimAsSetHtml
} from './assist-panel.js';
import {
  A3D_AS, BIM_AS_KIND, bimAsAnswered, bimAsAttach, bimAsDone, bimAsForget, bimAsGo, bimAsKeyLoad, bimAsKeyTry,
  bimAsModelNow, bimAsNew, bimAsNo, bimAsSay, bimAsStop, bimAsTalk, bimAsYes
} from './assist-run.js';
import { bimTgFit } from '../ui/tool-bar.js';
import { A3D_CS, bimCsSync } from '../ui/clean-screen.js';

/* assist-ui.js -- V398 (docs/work-orders/v398/SPEC.md): the assistant's panel on the page: a tab of the right panel on
   a computer (V407); over it on a tablet; the lower part of the screen on a phone. The conversation itself is assist-run.js. */
function bimAsStepNow(){return bimRtIsOpen()?'program':A3D_CS.step||'';}
function bimAsEl(){return document.getElementById('a3d-assist');}
function bimAsBuild(){
  var e=bimAsEl();
  if(e)return e;
  e=document.createElement('aside');e.id='a3d-assist';e.setAttribute('aria-label','Assistant');
  e.innerHTML='<header><b>Assistant</b>'+bimAsBtn('new','New',false,' title="Start a new conversation"')+bimAsBtn('set','Settings')+bimAsBtn('close','Close')+'</header>'+
    '<div id="a3d-aslog" role="log" aria-live="polite" tabindex="-1"></div>'+
    '<form data-asform="say"><div id="a3d-asfiles"></div><textarea id="a3d-astext" rows="2" aria-label="Your message" placeholder="Ask, or say what to do"></textarea>'+
    '<div class="row">'+bimAsBtn('attach','Attach',false,' title="A PDF, a picture or a text file"')+'<span></span><button type="submit" class="a3d-btn a3d-btn-pri" id="a3d-assend">Send</button></div>'+
    '<input type="file" id="a3d-asfile" multiple accept="application/pdf,image/png,image/jpeg,image/webp,image/gif,.txt,.md,.csv" hidden></form>';
  document.body.appendChild(e);
  e.addEventListener('click',bimAsPress);
  e.addEventListener('submit',function(ev){
    ev.preventDefault();
    if(ev.target.getAttribute('data-asform')==='key'){bimAsKeyTry(document.getElementById('a3d-askey').value.replace(/^\s+|\s+$/g,''),document.getElementById('a3d-askeep').checked);return;}
    if(A3D_AS.busy&&!A3D_AS.wait)bimAsStop();else bimAsSend();
  });
  e.addEventListener('change',function(ev){
    var t=ev.target,i=t.getAttribute('data-clrow'),w=A3D_AS.wait;
    if(t.id==='a3d-asfile'){bimAsAttach(t.files);t.value='';}
    else if(t.id==='a3d-asmodel'){A3D_AS.kind=t.value;bimClPut('localStorage',BIM_AS_KIND,t.value);}
    else if(i!==null&&w&&w.q&&w.q.p.A.rows){w.q.p.A.rows[i].off=!t.checked;w.q.html=bimClAskText(w.q.p);w.e.html=w.q.html;}
  });
  e.addEventListener('keydown',function(ev){
    if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();bimAsShut();return;}
    if(ev.target.id==='a3d-astext'&&ev.key==='Enter'&&!ev.shiftKey&&!ev.isComposing){ev.preventDefault();if(!A3D_AS.busy||A3D_AS.wait)bimAsSend();}
  });
  e.addEventListener('input',function(ev){if(ev.target.id==='a3d-astext')bimAsGrow(ev.target);});
  e.addEventListener('paste',function(ev){var L=ev.clipboardData&&ev.clipboardData.files;if(L&&L.length&&A3D_AS.key){ev.preventDefault();bimAsAttach(L);}});
  e.addEventListener('dragover',function(ev){ev.preventDefault();ev.stopPropagation();});
  e.addEventListener('drop',function(ev){ev.preventDefault();ev.stopPropagation();if(A3D_AS.key&&ev.dataTransfer)bimAsAttach(ev.dataTransfer.files);});
  return e;
}
function bimAsGrow(t){t.style.height=t.value?'auto':'';if(t.value)t.style.height=Math.min(180,t.scrollHeight+2)+'px';}
function bimAsSend(){
  var t=document.getElementById('a3d-astext');
  if(bimAsSay(t.value)){t.value='';bimAsGrow(t);bimAsDraw();}
}
function bimAsFocus(){
  var t=document.getElementById(A3D_AS.page==='key'||!A3D_AS.key?'a3d-askey':'a3d-astext');
  if(t&&A3D_AS.open&&A3D_SHELL_TIER!=='phone')t.focus();   /* a phone's keyboard would cover the drawing */
}
function bimAsPress(ev){
  var S=A3D_AS,b=ev.target.closest&&ev.target.closest('[data-as],[data-cl]'),a,k,T;
  if(!b)return;
  k=b.getAttribute('data-cl');
  if(k){if(k==='yes')bimAsYes();else if(k==='no')bimAsNo();return;}
  a=b.getAttribute('data-as').split(':');T=bimAsTalk();
  if(a[0]==='close')bimAsShut();
  else if(a[0]==='set'){S.page=S.page==='set'?'':'set';bimAsDraw();}
  else if(a[0]==='back'){S.page='';bimAsDraw();bimAsFocus();}
  else if(a[0]==='new'){
    if(S.busy)bimAsStop();
    S.talks['$'+(A3D_DOCS.active||'')]=bimAsNew();S.files=[];S.page='';bimAsDraw();bimAsFocus();
  }else if(a[0]==='forget')bimAsForget();
  else if(a[0]==='rekey'){S.page='key';S.keySay='';bimAsDraw();bimAsFocus();}
  else if(a[0]==='attach')document.getElementById('a3d-asfile').click();
  else if(a[0]==='drop'){T.bytes-=S.files[+a[1]].data.length;S.files.splice(+a[1],1);bimAsDraw();}
  else if(a[0]==='again'&&!S.busy){T.log=T.log.filter(function(e){return e.t!=='err';});bimAsGo(T);}
  else if(a[0]==='try'){k=document.getElementById('a3d-astext');k.value=(BIM_AS_TRY[bimAsStepNow()]||BIM_AS_TRY.all)[+a[1]];bimAsGrow(k);k.focus();}   /* theirs to finish: the document, the district */
  else if(a[0]==='pick'&&S.wait&&S.wait.e.live)bimAsAnswered(S.wait.e.choices[+a[1]]);
  else if(a[0]==='steps'&&S.wait&&S.wait.e.live){
    k=a[1]==='yes';S.wait.e.live=false;S.wait.e.a=k?'You said go ahead.':'You said not like this.';
    bimAsDone(k?{status:'accepted',note:'Take the steps one by one. Each change is still shown to the person.'}:{status:'not accepted',note:'Take none of the steps. Ask what should be different.'});
  }
}
/* the last words again as they arrive, once a frame */
function bimAsLive(){
  if(A3D_AS.raf)return;
  A3D_AS.raf=requestAnimationFrame(function(){
    var L=document.querySelectorAll('#a3d-aslog>.it'),T=bimAsTalk(),e=T.log[T.log.length-1],b=document.getElementById('a3d-aslog'),low;
    A3D_AS.raf=0;
    if(!L.length||!e||e.t!=='it'||!A3D_AS.open||A3D_AS.page)return;
    low=b.scrollHeight-b.scrollTop-b.clientHeight<40;
    L[L.length-1].innerHTML=bimAsHtml(e.text,bimEsc);
    if(low)b.scrollTop=b.scrollHeight;   /* a person who has scrolled up to read is left there */
  });
}
function bimAsDraw(){
  var S=A3D_AS,b=document.querySelector('#a3d-cbar [data-cs="assist"]'),e=bimAsEl(),T,L,h,page,s,had;
  if(b){b.classList.toggle('on',S.open);b.setAttribute('aria-pressed',String(S.open));b.classList.toggle('dot',!S.open&&(!!S.wait||S.busy));}
  if(!S.open||!e)return;
  if(S.raf){cancelAnimationFrame(S.raf);S.raf=0;}   /* words still to be drawn are in what is drawn here; later they would wipe how the answer ended */
  T=bimAsTalk();L=document.getElementById('a3d-aslog');page=!S.key||S.page==='key'?'key':S.page;
  h=page==='key'?bimAsKeyHtml(S,bimEsc):page==='set'?bimAsSetHtml({models:S.models,kind:(bimAsModel(S.models,S.kind)||{}).kind,used:T.used,keep:S.keep},bimEsc):
    T.log.length?T.log.map(function(x,i){return bimAsEntry(x,i,i===T.log.length-1,bimEsc);}).join('')+(S.busy&&!S.wait?'<div class="doing"><i></i>'+bimEsc(S.doing||'Thinking')+'</div>':''):bimAsEmptyHtml(bimAsStepNow(),bimEsc);
  e.classList.toggle('nokey',page==='key');e.classList.toggle('set',page==='set');
  if(S.html!==h){
    had=L.contains(document.activeElement);s=S.shown===page;   /* a page of its own opens at its top, the conversation at its end */
    S.html=h;S.shown=page;L.innerHTML=h;
    L.scrollTop=page||!T.log.length?0:L.scrollHeight;
    if(S.wait&&L.lastElementChild&&L.lastElementChild.offsetHeight>L.clientHeight)L.scrollTop+=L.lastElementChild.getBoundingClientRect().top-L.getBoundingClientRect().top-8;   /* a card longer than the panel is read from its top */
    if(had&&s&&page!=='key')bimAsFocus();
  }
  L.setAttribute('aria-busy',String(S.busy&&!S.wait));
  h=bimAsFilesHtml(S.files,bimEsc);s=document.getElementById('a3d-asfiles');
  if(s.innerHTML!==h)s.innerHTML=h;
  s=document.getElementById('a3d-assend');h=S.busy&&!S.wait;
  s.textContent=h?'Stop':'Send';s.classList.toggle('a3d-btn-pri',!h);
}
function bimAsOpen(){
  var S=A3D_AS;
  bimAsKeyLoad();bimAsBuild();
  bimPbOpen('');
  if(A3D_CL.open)bimClShut();
  S.open=true;A3D_CS.off='';document.body.classList.add('a3d-as-on');bimCsSync(true);bimTgFit();   /* __acad3dV407: a tab of the right panel, on a computer */
  bimAsDraw();bimAsFocus();
  if(S.key&&!S.models.length)bimAsModelNow().then(function(m){   /* a key that no longer works is said before a question is typed */
    if(m.fail&&bimAsWhy(m.fail.status,m.fail.err).key){S.page='key';S.keySay=bimAsWhy(m.fail.status,m.fail.err).say;}
    bimAsDraw();
  });
  return true;
}
function bimAsShut(){
  var e=bimAsEl();
  if(!A3D_AS.open)return false;
  A3D_AS.open=false;document.body.classList.remove('a3d-as-on');bimCsSync(true);bimTgFit();
  if(e&&e.contains(document.activeElement))document.activeElement.blur();
  bimAsDraw();
  return true;
}
function bimAsToggle(){return A3D_AS.open?bimAsShut():bimAsOpen();}
/* another project on screen: what is under way was for the one before; each project keeps its own conversation */
window.addEventListener('a3ddocs',function(){
  if(A3D_AS.doc===A3D_DOCS.active)return;
  A3D_AS.doc=A3D_DOCS.active;
  if(A3D_AS.busy)bimAsStop();
  A3D_AS.files=[];bimAsDraw();
});
export { bimAsDraw, bimAsFocus, bimAsLive, bimAsOpen, bimAsShut, bimAsToggle };
