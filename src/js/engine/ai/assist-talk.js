import { bimClText } from './claude-link.js';

/* assist-talk.js -- V398 (docs/work-orders/v398/SPEC.md): what goes to and comes from Anthropic's Messages API, for the assistant. Pure: no
   request is made here (assist-run.js). The person's own key pays, so what a conversation starts with never changes, and a turn that was
   sent is never edited: the API charges less for a start it has read before, and refuses a changed one. Read in Anthropic's own
   documentation and its JavaScript library, 2026-12-27: docs/work-orders/v398/SPEC.md has the list. */
var BIM_AS_API={url:'https://api.anthropic.com',version:'2026-10-21',most:16000};
/* the kind of Claude used when the person has not chosen: the newest of it in the list their key gives */
var BIM_AS_FIRST='Opus';
function bimAsHead(key){return {'content-type':'application/json','x-api-key':key,'anthropic-version':BIM_AS_API.version,'anthropic-dangerous-direct-browser-access':'true'};}
/* what is wrong with a key by its look, in words, or ''. An unknown look is left to Anthropic to judge */
function bimAsKeyBad(k){
  if(!k)return 'Paste your key first.';
  if(/\s/.test(k)||k.length<20||k.length>400)return 'That is not a whole key. Copy it again from Anthropic\u2019s page.';
  if(/^sk-ant-(oat|ort)/.test(k))return 'That is a sign-in token of another program, not an API key.';
  if(/^sk-ant-admin/.test(k))return 'That is an admin key. Make an ordinary API key.';
  return '';
}
/* ---- the models a key gives ---- */
function bimAsKind(name){var m=String(name).replace(/^Claude\b/i,' ').match(/[A-Za-z]{3,}/);return m?m[0].charAt(0).toUpperCase()+m[0].slice(1).toLowerCase():'';}
/* the newest of each kind, in the API's order (newest first): [{kind, name, id}] */
function bimAsModels(L){
  var seen={};
  return (Array.isArray(L)?L:[]).map(function(m){return {kind:bimAsKind(m&&m.display_name||''),name:String(m&&m.display_name||''),id:String(m&&m.id||'')};}).filter(function(m){
    if(!m.kind||!m.id||seen['$'+m.kind])return false;
    seen['$'+m.kind]=1;return true;
  });
}
function bimAsModel(L,kind){
  function of(k){return L.filter(function(m){return m.kind===k;})[0];}
  return of(kind)||of(BIM_AS_FIRST)||L[0]||null;
}
/* ---- the request ---- */
function bimAsBody(model,msgs,tools,system){
  return {model:model,max_tokens:BIM_AS_API.most,stream:true,cache_control:{type:'ephemeral'},system:system,tools:tools,messages:msgs};
}
/* ---- the answer, as it arrives ---- */
/* the events in a stream of text, however it is cut: feed(text) gives the whole ones */
function bimAsEvents(){
  var buf='';
  return function(text){
    var out=[],i,part;
    buf+=text;buf=buf.replace(/\r\n/g,'\n');
    while((i=buf.indexOf('\n\n'))>=0){
      part=buf.slice(0,i);buf=buf.slice(i+2);
      part=part.split('\n').filter(function(l){return l.indexOf('data:')===0;}).map(function(l){return l.slice(5).replace(/^ /,'');}).join('\n');
      if(!part)continue;
      try{out.push(JSON.parse(part));}catch(e){out.push({type:'error',error:{type:'api_error',message:'An answer that could not be read'}});}
    }
    return out;
  };
}
/* one answer put together: content is the API's own, to go back unchanged */
function bimAsAnswer(){return {content:[],json:[],bad:{},stop:'',done:false,error:null,used:{read:0,written:0}};}
function bimAsTake(T,ev){
  var u,d,c;
  if(!ev||typeof ev!=='object')return T;
  if(ev.type==='message_start'){
    u=ev.message&&ev.message.usage||{};
    T.used.read=(u.input_tokens||0)+(u.cache_creation_input_tokens||0)+(u.cache_read_input_tokens||0);T.used.written=u.output_tokens||0;
  }else if(ev.type==='content_block_start'){
    T.content[ev.index]=JSON.parse(JSON.stringify(ev.content_block));T.json[ev.index]='';
  }else if(ev.type==='content_block_delta'){
    c=T.content[ev.index];d=ev.delta||{};
    if(!c)return T;
    if(d.type==='text_delta')c.text=(c.text||'')+d.text;
    else if(d.type==='thinking_delta')c.thinking=(c.thinking||'')+d.thinking;
    else if(d.type==='signature_delta')c.signature=d.signature;
    else if(d.type==='input_json_delta')T.json[ev.index]+=d.partial_json;
    else if(d.type==='citations_delta')c.citations=(c.citations||[]).concat([d.citation]);
  }else if(ev.type==='content_block_stop'){
    c=T.content[ev.index];
    if(c&&c.type==='tool_use'&&T.json[ev.index]){try{c.input=JSON.parse(T.json[ev.index]);}catch(e){c.input={};T.bad[c.id]=true;}}
  }else if(ev.type==='message_delta'){
    if(ev.delta&&ev.delta.stop_reason)T.stop=ev.delta.stop_reason;
    if(ev.usage&&ev.usage.output_tokens)T.used.written=ev.usage.output_tokens;   /* a running total */
  }else if(ev.type==='message_stop')T.done=true;
  else if(ev.type==='error')T.error=ev.error||{type:'api_error'};
  return T;   /* a kind not known yet is passed over */
}
function bimAsText(T){return T.content.filter(function(c){return c&&c.type==='text';}).map(function(c){return c.text;}).join('\n\n');}
function bimAsUses(T){return T.content.filter(function(c){return c&&c.type==='tool_use';});}
/* ---- what went wrong, for the person ----
   {say, key: ask for the key again, again: it can be sent again, wait: seconds to wait and try by itself (0: do not)} */
function bimAsWhy(status,err,after){
  var t=err&&err.type||'',m=bimClText(err&&err.message,240),s=parseFloat(after);
  function r(say,o){o=o||{};return {say:say,key:!!o.key,again:o.again!==false,wait:o.wait||0};}
  if(!status&&!t)return r('Anthropic cannot be reached. Check the internet connection.');
  if(status===401||t==='authentication_error')return r('Anthropic did not accept the key. It may have been deleted, or copied in part.',{key:true});
  if(status===402||t==='billing_error'||/credit balance/i.test(m))return r('Your Anthropic account has no credit left, or its payment did not go through. Add credit on Anthropic\u2019s billing page, then try again.');
  if(status===429||t==='rate_limit_error')return r(s>0&&s<=30?'Too many requests for a moment.':'Your Anthropic account has reached a limit: too many requests, or the spending limit set for it. Wait a little, or look at its limits on Anthropic\u2019s page.',{wait:s>0&&s<=30?s:0});
  if(status===413||t==='request_too_large')return r('That is too much to send at once. Start a new conversation with a smaller document, or only its pages about your district.',{again:false});
  if(status===404||t==='not_found_error')return r('Your key does not give that Claude any more. Choose another in Settings.');
  if(status===403||t==='permission_error')return r('Anthropic does not allow this for your key'+(m?': '+m:'.'));
  if(status===529||t==='overloaded_error')return r('Anthropic is busy at the moment.',{wait:3});
  if(status>=500||t==='api_error'||t==='timeout_error')return r('Something went wrong at Anthropic.',{wait:3});
  if(/prompt is too long/i.test(m))return r('This conversation has grown too long. Start a new one; the project keeps what was done.',{again:false});
  return r('Anthropic did not take the request'+(m?': '+m:'.'),{again:false});
}
/* ---- a file with the message ---- */
var BIM_AS_FILE=30e6,BIM_AS_ALL=80e6;   /* bytes: one file, and all of a conversation; the API takes 128 MB in one request, and a file grows by a third on its way */
function bimAsFileKind(name,type){
  var n=String(name).toLowerCase();
  if(type==='application/pdf'||/\.pdf$/.test(n))return 'pdf';
  if(/^image\/(png|jpeg|webp|gif)$/.test(type)||/\.(png|jpe?g|webp|gif)$/.test(n))return 'image';
  if(type==='text/plain'||/\.(txt|md|csv)$/.test(n))return 'text';
  return '';
}
/* the pages of a PDF as far as its own text says; 0 when it does not */
function bimAsPages(s){
  var most=0,re=/\/Count\s+(\d+)/g,m;
  while((m=re.exec(s)))most=Math.max(most,+m[1]);
  return Math.max(most,(s.match(/\/Type\s*\/Page(?![a-zA-Z])/g)||[]).length);
}
function bimAsBlock(f){
  if(f.kind==='image')return {type:'image',source:{type:'base64',media_type:f.type,data:f.data}};
  return {type:'document',source:f.kind==='pdf'?{type:'base64',media_type:'application/pdf',data:f.data}:{type:'text',media_type:'text/plain',data:f.data},title:bimClText(f.name,120)};
}
export {
  BIM_AS_ALL, BIM_AS_API, BIM_AS_FILE, bimAsAnswer, bimAsBlock, bimAsBody, bimAsEvents, bimAsFileKind,
  bimAsHead, bimAsKeyBad, bimAsModel, bimAsModels, bimAsPages, bimAsTake, bimAsText, bimAsUses, bimAsWhy
};
