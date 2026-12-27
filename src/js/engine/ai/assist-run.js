import { A3D_DOCS } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { paint } from '../map/terrain-3d.js';
import { A3D_REV } from '../core/objects-save.js';
import { bimRtIsOpen } from '../bim/room-table-run.js';
import { bimViewCur, bimViewGo } from '../ui/view-tabs.js';
import { bimPbOpen } from '../ui/path-bar.js';
import { bimClText } from './claude-link.js';
import { bimClAgain, bimClAnswer, bimClAskText, bimClPlan } from './claude-tools.js';
import { bimClGet, bimClPut } from './claude-link-run.js';
import { BIM_AS_SYSTEM, BIM_AS_TOOLS, bimAsFits, bimAsTool } from './assist-tools.js';
import {
  BIM_AS_ALL, BIM_AS_API, BIM_AS_FILE, bimAsAnswer, bimAsBlock, bimAsBody, bimAsEvents, bimAsFileKind,
  bimAsHead, bimAsKeyBad, bimAsModel, bimAsModels, bimAsPages, bimAsTake, bimAsText, bimAsUses, bimAsWhy
} from './assist-talk.js';
import { BIM_AS_DOING } from './assist-panel.js';
import { bimAsDraw, bimAsFocus, bimAsLive } from './assist-ui.js';
import { A3D_CS, bimCsSel, bimCsSync } from '../ui/clean-screen.js';

/* assist-run.js -- V398 (docs/work-orders/v398/SPEC.md): the assistant beside the drawing. It talks to Claude with the person's own key,
   straight from this page to Anthropic. A reading is answered at once; a question, a list of steps and every change wait for the person.
   The changes are worked out and made by claude-tools.js, one undo step each. One conversation for each open project, kept until the page is
   closed; none of it, and never the key, is in the project. */
var BIM_AS_KEY='bim-assist-key',BIM_AS_KIND='bim-assist-kind',BIM_AS_ROUNDS=30;
var A3D_AS={open:false,page:'',key:'',keep:true,keySay:'',checking:false,models:[],kind:'',talks:{},busy:false,stop:false,ctl:null,wait:null,extra:null,doing:'',files:[],raf:0};
function bimAsUrl(u){if(u)BIM_AS_API.url=u;return BIM_AS_API.url;}   /* the suites' own stand-in for Anthropic */
function bimAsNew(){return {msgs:[],log:[],owe:[],mark:0,markOwe:[],bytes:0,used:{read:0,written:0}};}
function bimAsTalk(){var k='$'+(A3D_DOCS.active||'');if(!A3D_AS.talks[k])A3D_AS.talks[k]=bimAsNew();return A3D_AS.talks[k];}
/* ---- the key ---- */
function bimAsKeyLoad(){
  var S=A3D_AS;
  if(S.key)return S.key;
  S.key=bimClGet('sessionStorage',BIM_AS_KEY);S.keep=!S.key;
  if(!S.key)S.key=bimClGet('localStorage',BIM_AS_KEY);
  S.kind=bimClGet('localStorage',BIM_AS_KIND);
  return S.key;
}
function bimAsKeyPut(k,keep){
  A3D_AS.key=k;A3D_AS.keep=keep;
  bimClPut('localStorage',BIM_AS_KEY,keep?k:'');bimClPut('sessionStorage',BIM_AS_KEY,keep?'':k);
}
/* the models a key gives: {models} or {fail} */
function bimAsAskModels(key){
  return fetch(BIM_AS_API.url+'/v1/models?limit=100',{headers:bimAsHead(key),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'}).then(function(r){
    if(!r.ok)return bimAsFail(r);
    return r.json().then(function(o){return {models:bimAsModels(o&&o.data)};});
  }).then(null,function(e){console.warn('[BIM] Anthropic could not be reached',e);return {fail:{status:0}};});
}
function bimAsFail(r){
  return r.text().then(function(t){
    var o=null;
    try{o=JSON.parse(t);}catch(e){o=null;}   /* a page of a server on the way: its status says enough */
    return {fail:{status:r.status,err:o&&o.error,after:r.headers.get('retry-after')}};
  });
}
function bimAsKeyTry(k,keep){
  var S=A3D_AS,bad=bimAsKeyBad(k),other=k!==S.key;
  S.keep=keep;S.keySay=bad;
  if(bad){bimAsDraw();return Promise.resolve(false);}
  S.checking=true;bimAsDraw();
  return bimAsAskModels(k).then(function(r){
    S.checking=false;
    if(r.fail)S.keySay=bimAsWhy(r.fail.status,r.fail.err,r.fail.after).say;
    else if(!r.models.length)S.keySay='The key works, but it gives no Claude to talk to. Look at its workspace on Anthropic\u2019s page.';
    else{
      if(other)S.talks={};   /* an answer's own signature holds only in the account that gave it */
      bimAsKeyPut(k,keep);S.models=r.models;S.page='';S.keySay='';
    }
    bimAsDraw();bimAsFocus();
    return !S.keySay;
  });
}
function bimAsForget(){
  bimAsStop();
  A3D_AS.key='';bimClPut('localStorage',BIM_AS_KEY,'');bimClPut('sessionStorage',BIM_AS_KEY,'');
  A3D_AS.models=[];A3D_AS.talks={};A3D_AS.files=[];A3D_AS.keep=true;A3D_AS.page='key';
  bimAsDraw();a3dToast('The key is forgotten. To end it for good, delete it on Anthropic\u2019s page');
}
/* ---- the conversation ---- */
function bimAsLog(T,e){T.log.push(e);bimAsDraw();return e;}
function bimAsBlocks(m){return m.files.map(bimAsBlock).concat(m.text?[{type:'text',text:m.text}]:[]);}
/* the person's words. While a card waits they answer it: a question gets its answer, anything else is a no with a reason */
function bimAsSay(text){
  var S=A3D_AS,T=bimAsTalk(),m={text:String(text||'').replace(/^\s+|\s+$/g,''),files:S.files},w=S.wait;
  if(!m.text&&!m.files.length)return false;
  if(w&&!(w.q&&w.q.busy)){
    S.files=[];
    if(w.e.t==='question'&&!m.files.length){bimAsAnswered(m.text);return true;}
    S.extra=m;
    if(w.e.t==='question'){w.e.live=false;w.e.a='';bimAsDone({answer:'It is in the message that follows.'});}
    else if(w.q)bimAsNo('The person did not accept it and wrote a message, which follows. Nothing was changed.');
    else{w.e.live=false;w.e.a='Not like this.';bimAsDone({status:'not accepted',note:'The person wrote what should be different; it follows. Take none of the steps yet.'});}
    bimAsLog(T,{t:'me',text:m.text,files:m.files.map(function(f){return f.name;})});
    return true;
  }
  if(S.busy)return false;
  S.files=[];
  T.log=T.log.filter(function(e){return e.t!=='err';});
  T.log.push({t:'me',text:m.text,files:m.files.map(function(f){return f.name;})});
  T.mark=T.msgs.length;T.markOwe=T.owe;
  T.msgs.push({role:'user',content:T.owe.concat(bimAsBlocks(m))});T.owe=[];
  bimAsGo(T);
  return true;
}
function bimAsGo(T){
  var S=A3D_AS;
  S.busy=true;S.stop=false;S.extra=null;
  bimAsRound(T,0,0).then(null,function(e){console.warn('[BIM] The assistant',e);bimAsLog(T,{t:'err',text:'Something went wrong in the app: '+(e&&e.message||e),again:true});}).then(function(){
    S.busy=false;S.ctl=null;S.doing='';S.wait=null;bimAsDraw();paint();
  });
}
function bimAsStop(){
  var S=A3D_AS,w=S.wait;
  if(!S.busy)return;
  S.stop=true;
  if(S.ctl)S.ctl.abort();
  if(w&&!(w.q&&w.q.busy)){
    if(w.q){w.e.t='no';w.e.text='Stopped. Nothing was changed';}else{w.e.live=false;w.e.a='Stopped.';}
    bimAsDone({status:'stopped',note:'The person pressed Stop. Nothing was changed by this.'});
  }
}
/* one request and what it asks for, then the next, until Claude has said what it has to say */
function bimAsRound(T,k,tries){
  var S=A3D_AS;
  S.doing='Thinking';bimAsDraw();
  return bimAsModelNow().then(function(m){return m.fail?m:bimAsFetch(T,m);}).then(function(A){
    var uses,why,L=A.e;
    if(S.stop){if(L)L.cut='Stopped.';return;}
    if(A.fail){
      why=bimAsWhy(A.fail.status,A.fail.err,A.fail.after);
      if(why.wait&&tries<2){
        if(L)T.log=T.log.filter(function(e){return e!==L;});
        S.doing=why.say.replace(/\.$/,'')+', trying again';bimAsDraw();
        return bimAsPause(why.wait*(tries+1)).then(function(){return S.stop?undefined:bimAsRound(T,k,tries+1);});
      }
      if(L)L.cut='The answer broke off here.';
      bimAsLog(T,{t:'err',text:why.say,again:why.again&&!why.key,key:why.key,fresh:!why.again});
      return;
    }
    T.used.read+=A.used.read;T.used.written+=A.used.written;
    uses=bimAsUses(A);
    if(A.stop==='refusal'){   /* what was refused does not stay in the conversation */
      T.msgs.length=T.mark;T.owe=T.markOwe;if(L)L.cut='The answer broke off here.';
      bimAsLog(T,{t:'err',text:'Claude would not answer that. Ask it in another way, or start a new conversation.',fresh:true});return;
    }
    if(A.stop==='schema_enforcement_failed'){bimAsLog(T,{t:'err',text:'The answer came out wrong.',again:true});return;}
    if(A.stop==='model_context_window_exceeded'){bimAsLog(T,{t:'err',text:'This conversation has grown too long. Start a new one; the project keeps what was done.',fresh:true});return;}
    if(!A.content.length){bimAsLog(T,{t:'err',text:'No answer came.',again:true});return;}
    if(A.stop==='max_tokens'&&uses.length){bimAsLog(T,{t:'err',text:'The answer was too long and was cut short. Ask for less at a time.',again:true});return;}
    T.msgs.push({role:'assistant',content:A.content});
    if(A.stop==='max_tokens'){if(L)L.cut='The answer was cut short here. Say "go on" for the rest.';return;}
    if(A.stop!=='tool_use'||!uses.length)return;
    return bimAsTools(T,A,uses,0,[]).then(function(out){
      var x=S.extra,more=x?bimAsBlocks(x):[];
      S.extra=null;
      if(S.stop){T.owe=out.concat(more);return;}
      if(x){T.mark=T.msgs.length;T.markOwe=out;}
      T.msgs.push({role:'user',content:out.concat(more)});
      if(k+1>=BIM_AS_ROUNDS){bimAsLog(T,{t:'note',text:'That took many steps, so it has paused. Say "go on" to continue.'});return;}
      return bimAsRound(T,k+1,0);
    });
  });
}
function bimAsPause(s){return new Promise(function(res){setTimeout(res,s*1000);});}
function bimAsModelNow(){
  var S=A3D_AS;
  function pick(){var m=bimAsModel(S.models,S.kind);return m||{fail:{status:404}};}
  if(S.models.length)return Promise.resolve(pick());
  return bimAsAskModels(S.key).then(function(r){if(r.fail)return r;S.models=r.models;return pick();});
}
/* the answer put together as it arrives, its words shown on the way: the answer, or {fail}; e: its entry */
function bimAsFetch(T,m){
  var S=A3D_AS,A=bimAsAnswer(),next=bimAsEvents(),dec=new TextDecoder(),e=null;
  S.ctl=new AbortController();
  function take(text){
    var t;
    next(text).forEach(function(ev){bimAsTake(A,ev);});
    t=bimAsText(A);
    if(t&&!e){e={t:'it',text:t};bimAsLog(T,e);}
    else if(t&&e.text!==t){e.text=t;bimAsLive();}
  }
  return fetch(BIM_AS_API.url+'/v1/messages',{method:'POST',headers:bimAsHead(S.key),body:JSON.stringify(bimAsBody(m.id,T.msgs,BIM_AS_TOOLS,BIM_AS_SYSTEM)),signal:S.ctl.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'}).then(function(r){
    var rd;
    if(!r.ok)return bimAsFail(r);
    rd=r.body.getReader();
    function go(){return rd.read().then(function(c){
      if(c.done){take(dec.decode());return;}
      take(dec.decode(c.value,{stream:true}));
      return go();
    });}
    return go().then(function(){
      if(A.error||!A.done)return {fail:{status:0,err:A.error||{type:'api_error'}}};
      A.content=A.content.filter(Boolean);
      return A;
    });
  }).then(null,function(x){
    if(!S.stop)console.warn('[BIM] The answer did not come',x);
    return {fail:{status:0}};
  }).then(function(r){r.e=e;return r;});
}
/* ---- what Claude asks for ---- */
function bimAsTools(T,A,uses,i,out){
  var S=A3D_AS,u=uses[i];
  if(!u)return Promise.resolve(out);
  return Promise.resolve().then(function(){
    if(S.stop)return {status:'stopped',note:'The person pressed Stop first. Nothing was changed by this.'};
    if(S.extra)return {status:'not shown',note:'The person wrote a message first; it follows. Nothing was changed by this.'};
    return bimAsDo(T,u,A.bad[u.id]);
  }).then(null,function(e){console.warn('[BIM] What the assistant asked for could not be done',e);return {error:'The app could not do that: '+(e&&e.message||e)};}).then(function(o){
    var r={type:'tool_result',tool_use_id:u.id,content:o.error?String(o.error):JSON.stringify(o)};
    if(o.error)r.is_error=true;
    return bimAsTools(T,A,uses,i+1,out.concat([r]));
  });
}
function bimAsDo(T,u,bad){
  var S=A3D_AS,t=bimAsTool(u.name),v=u.input||{},why=bad?'the input is not whole':t?bimAsFits(t.input_schema,v):'',o,p,q,e;
  if(!t)return {error:'There is no tool "'+bimClText(u.name,40)+'".'};
  if(why)return {error:'Not shown to the person: '+why+'.'};
  S.doing=BIM_AS_DOING[u.name]||'Thinking';bimAsDraw();
  o=bimClAnswer(u.name);
  if(o){o.step_on_screen=bimRtIsOpen()?'program':A3D_CS.step||null;return o;}
  if(u.name==='ask_person')return bimAsWait(T,{e:{t:'question',q:bimClText(v.question,300),choices:(v.choices||[]).map(function(c){return bimClText(c,80);}).filter(Boolean),live:true}});
  if(u.name==='propose_steps')return bimAsWait(T,{e:{t:'steps',title:bimClText(v.title,120),steps:v.steps.map(function(s){return bimClText(s,200);}),live:true}});
  p=bimClPlan(u.name,v);
  if(p.error)return p;
  q={name:u.name,args:v,p:p,rev:A3D_REV,html:bimClAskText(p),busy:false};
  e={t:'ask',html:q.html};
  if(p.at&&bimViewCur()!=='own')bimViewGo('own');   /* what is suggested is drawn in the model */
  bimPbOpen('');
  return bimAsWait(T,{e:e,q:q});
}
/* until the person has chosen: a promise of what Claude hears */
function bimAsWait(T,w){
  A3D_AS.wait=w;
  return new Promise(function(res){w.res=res;bimAsLog(T,w.e);paint();if(!A3D_AS.open)a3dToast('The assistant has something for you to look at');});
}
function bimAsDone(out){var w=A3D_AS.wait;if(!w)return;A3D_AS.wait=null;w.res(out);bimAsDraw();paint();}
function bimAsAnswered(t){var w=A3D_AS.wait;w.e.live=false;w.e.a=t;bimAsDone({answer:t});}
function bimAsWhat(q){return q.p.A.did||q.p.A.title.replace(/^Claude suggests /,'').replace(/^./,function(c){return c.toUpperCase();});}
function bimAsNo(note){
  var w=A3D_AS.wait;
  if(!w||!w.q||w.q.busy)return;
  w.e.t='no';w.e.text='Left out: '+bimAsWhat(w.q);
  bimAsDone({status:'refused',note:note||'The person refused it. Nothing was changed.'});
}
function bimAsYes(){
  var w=A3D_AS.wait,q=w&&w.q,r;
  if(!q||q.busy)return;
  function gone(why){w.e.t='no';w.e.text='Not done: '+why;bimAsDone({status:'not possible',note:why});}
  r=bimClAgain(q);
  if(r.error){gone(r.error);return;}
  if(r){w.e.html=q.html;bimAsDraw();paint();a3dToast('The project has changed: look at it again');return;}
  if(q.p.A.rows&&!q.p.A.rows.some(function(x){return !x.off;})){a3dToast('Nothing is ticked');return;}
  q.busy=true;
  if(bimViewCur()!=='own')bimViewGo('own');
  Promise.resolve().then(q.p.go).then(function(o){
    if(o.error){gone(o.error);return;}
    o.status='accepted';w.e.t='did';w.e.text='Done: '+bimAsWhat(q)+'.'+(q.p.A.stays?'':' Undo takes it back');
    if(!A3D_CS.asked){A3D_CS.shut=bimCsSel();bimCsSync(true);}   /* Properties does not open over what was just made: the panel already stands beside it */
    bimAsDone(o);
  }).then(null,function(e){console.warn('[BIM] A change the assistant suggested',e);gone('the app could not make it');});
}
/* ---- files ---- */
function bimAsRead(f,how){return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){res(r.result);};r.onerror=function(){rej(r.error);};r[how](f);});}
/* a picture no larger than Claude sees it: 2576 along its longer side, or it is only paid for */
function bimAsPicture(f){
  return new Promise(function(res,rej){
    var u=URL.createObjectURL(f),i=new Image();
    i.onerror=function(){URL.revokeObjectURL(u);rej(new Error('it is not a picture this browser can read'));};
    i.onload=function(){
      var s=Math.min(1,2576/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas'),x;
      URL.revokeObjectURL(u);
      c.width=Math.max(1,Math.round(i.naturalWidth*s));c.height=Math.max(1,Math.round(i.naturalHeight*s));
      x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);
      res(c.toDataURL('image/jpeg',0.9));
    };
    i.src=u;
  });
}
function bimAsAttach(L){
  var S=A3D_AS,T=bimAsTalk();
  return Promise.all([].slice.call(L||[]).map(function(f){
    var k=bimAsFileKind(f.name,f.type),g={name:f.name||'Picture',kind:k,type:k==='image'?'image/jpeg':f.type,data:'',pages:0};
    if(!k){a3dToast('"'+g.name+'" cannot be read here: attach a PDF, a picture or a text file');return null;}
    if(f.size>BIM_AS_FILE){a3dToast('"'+g.name+'" is over '+BIM_AS_FILE/1e6+' MB: attach only the pages about your district');return null;}
    return (k==='pdf'?bimAsRead(f,'readAsBinaryString').then(function(s){g.pages=bimAsPages(s);g.data=btoa(s);}):
      k==='image'?bimAsPicture(f).then(function(u){g.data=u.slice(u.indexOf(',')+1);}):bimAsRead(f,'readAsText').then(function(s){g.data=s;})).then(function(){
      if(!g.data){a3dToast('"'+g.name+'" is empty');return;}
      if(T.bytes+g.data.length>BIM_AS_ALL){a3dToast('That is more than one conversation can hold: start a new one');return;}
      T.bytes+=g.data.length;S.files.push(g);
    }).then(null,function(e){console.warn('[BIM] A file could not be read',e);a3dToast('"'+g.name+'" could not be read: '+(e&&e.message||e));});
  })).then(function(){bimAsDraw();bimAsFocus();});
}
export {
  A3D_AS, BIM_AS_KIND, bimAsAnswered, bimAsAttach, bimAsDone, bimAsForget, bimAsGo, bimAsKeyLoad, bimAsKeyTry,
  bimAsModelNow, bimAsNew, bimAsNo, bimAsSay, bimAsStop, bimAsTalk, bimAsUrl, bimAsYes
};
