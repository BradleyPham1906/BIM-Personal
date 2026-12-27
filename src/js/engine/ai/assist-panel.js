/* assist-panel.js -- V398 (docs/work-orders/v398/SPEC.md): the assistant's panel, as text. Pure. What Claude, a document or the project says is
   escaped first; a link in an answer stays plain text, so that nothing a document says can send the person, or their project, anywhere. */
var BIM_AS_KEYS='https://platform.claude.com/keys/api-keys',BIM_AS_MONEY='https://platform.claude.com/settings/limits';
/* things to ask, by the step in use */
var BIM_AS_TRY={
  program:['Here is the client\u2019s brief. Fill in the program','What is still missing from the program?'],
  site:['Here is the zoning document. Put the limits for my district in','What can I build on this lot?'],
  mass:['Give me three options inside the limits','Place a 4-storey building, 60 by 90 ft'],
  building:['Copy the first floor up to all the floors above it','Make the building from the masses'],
  analyze:['Is it within the limits?','How much parking is asked for? Lay it out','How much sun does it get?'],
  present:['Make the sheets and a one-page summary','What is still missing on the sheets?'],
  all:['What do the limits leave me?','Is the design inside its limits?','Give me three options inside the limits']};
function bimAsBtn(a,t,pri,more){return '<button type="button" class="a3d-btn'+(pri?' a3d-btn-pri':'')+'" data-as="'+a+'"'+(more||'')+'>'+t+'</button>';}
/* an answer's words: lines, lists and bold, nothing else */
function bimAsHtml(s,esc){
  var out='',list='',m;
  function ink(t){return esc(t).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'$1');}
  function shut(){if(list)out+='</'+list+'>';list='';}
  function open(k,n){if(list!==k){shut();list=k;out+='<'+k+(k==='ol'&&n>1?' start="'+n+'"':'')+'>';}}
  String(s).split('\n').forEach(function(l){
    l=l.replace(/\s+$/,'');
    if(!l){return;}
    if((m=l.match(/^\s*[-*\u2022]\s+(.*)$/))){open('ul');out+='<li>'+ink(m[1])+'</li>';return;}
    if((m=l.match(/^\s*(\d{1,3})[.)]\s+(.*)$/))){open('ol',+m[1]);out+='<li>'+ink(m[2])+'</li>';return;}
    shut();
    if((m=l.match(/^#{1,6}\s+(.*)$/)))out+='<p><b>'+ink(m[1])+'</b></p>';
    else out+='<p>'+ink(l)+'</p>';
  });
  shut();
  return out;
}
/* what a tool does while it runs */
var BIM_AS_DOING={read_project:'Reading the project',compare_options:'Comparing the options',read_program:'Reading the program',read_building:'Reading the building',read_analysis:'Checking the design',read_sheets:'Reading the sheets'};
/* one entry of the conversation. e: {t: me, it, did, no, ask, question, steps, err, note} */
function bimAsEntry(e,i,last,esc){
  var h;
  if(e.t==='me')return '<div class="me">'+(e.files||[]).map(function(f){return '<span class="file">'+esc(f)+'</span>';}).join('')+(e.text?'<p>'+esc(e.text).replace(/\n/g,'<br>')+'</p>':'')+'</div>';
  if(e.t==='it')return '<div class="it">'+bimAsHtml(e.text,esc)+(e.cut?'<small>'+esc(e.cut)+'</small>':'')+'</div>';
  if(e.t==='did'||e.t==='no'||e.t==='note')return '<div class="'+e.t+'">'+esc(e.text)+'</div>';
  if(e.t==='ask')return '<div class="a3d-asq" role="group" aria-label="A change to look at">'+e.html+'</div>';
  if(e.t==='question')return '<div class="a3d-asq" role="group" aria-label="A question"><b>'+esc(e.q)+'</b>'+(e.live?'<div class="picks">'+e.choices.map(function(c,k){return bimAsBtn('pick:'+k,esc(c));}).join('')+'</div><small>'+(e.choices.length?'Or type your own answer below.':'Type your answer below.')+'</small>':'<p>'+esc(e.a)+'</p>')+'</div>';
  if(e.t==='steps')return '<div class="a3d-asq" role="group" aria-label="The steps"><b>'+esc(e.title)+'</b><ol>'+e.steps.map(function(s){return '<li>'+esc(s)+'</li>';}).join('')+'</ol>'+
    (e.live?'<div class="a3d-pacb">'+bimAsBtn('steps:yes','Go ahead',true)+bimAsBtn('steps:no','Not like this')+'</div><small>You see each change before it is made. To alter the steps, type what should be different.</small>':'<p>'+esc(e.a)+'</p>')+'</div>';
  h='<div class="err" role="alert"><p>'+esc(e.text)+'</p>';
  if(last)h+='<div class="a3d-pacb">'+(e.again?bimAsBtn('again','Try again',true):'')+(e.key?bimAsBtn('rekey','Change the key',!e.again):'')+(e.fresh?bimAsBtn('new','New conversation'):'')+'</div>';
  return h+'</div>';
}
/* the first page: the key */
function bimAsKeyHtml(S,esc){
  return '<div class="page"><p>Ask in your own words. The assistant reads this project, asks what it needs to know, and shows each change before it is made. Undo takes any of them back.</p>'+
    '<p>For now it fills in the program from a brief, sets zoning limits, places and reshapes masses, makes options to compare, makes the building and copies its floors, checks it and makes the sheets. It can read the rest.</p>'+
    '<h4>It works with your own Anthropic key</h4><ol><li>Make a key on <a href="'+BIM_AS_KEYS+'" target="_blank" rel="noopener noreferrer">Anthropic\u2019s page</a>. Anthropic charges you by use; a Claude plan does not cover it.</li>'+
    '<li>Set a <a href="'+BIM_AS_MONEY+'" target="_blank" rel="noopener noreferrer">spending limit</a> there.</li><li>Paste the key here.</li></ol>'+
    '<form data-asform="key"><label for="a3d-askey">Your key</label><input id="a3d-askey" type="password" autocomplete="off" spellcheck="false" placeholder="sk-ant-..."'+(S.checking?' disabled':'')+'>'+
    '<label class="tick"><input type="checkbox" id="a3d-askeep"'+(S.keep?' checked':'')+'> Keep it in this browser</label>'+
    (S.keySay?'<p class="warn" role="alert">'+esc(S.keySay)+'</p>':'')+'<div class="a3d-pacb"><button type="submit" class="a3d-btn a3d-btn-pri"'+(S.checking?' disabled':'')+'>'+(S.checking?'Checking':'Use this key')+'</button></div></form>'+
    '<small>The key stays in this browser and goes only to Anthropic. It is never in the project or its file. Do not keep it on a computer you share: anyone who uses this browser could spend with it.</small>'+
    '<small>What you type, the files you attach, and this project\u2019s name, address, limits and masses go to Anthropic when you ask something.</small></div>';
}
function bimAsNum(n){return n>=1e6?(n/1e6).toFixed(1)+' million':n>=1000?Math.round(n/1000)+' thousand':String(n);}
/* the settings: which Claude, what was used, the key */
function bimAsSetHtml(S,esc){
  return '<div class="page"><label for="a3d-asmodel">Which Claude</label><select id="a3d-asmodel">'+S.models.map(function(m){return '<option value="'+esc(m.kind)+'"'+(m.kind===S.kind?' selected':'')+'>'+esc(m.name)+'</option>';}).join('')+'</select>'+
    '<small>A stronger one costs more for the same question. What each costs is on <a href="https://claude.com/pricing" target="_blank" rel="noopener noreferrer">Anthropic\u2019s price page</a>.</small>'+
    '<h4>Used in this conversation</h4><p>'+(S.used.read?bimAsNum(S.used.read)+' tokens read, '+bimAsNum(S.used.written)+' written. A token is about four letters. A long conversation and a long document cost more, because each answer reads them again, at a lower price.':'Nothing yet.')+'</p>'+
    '<h4>Your key</h4><p>'+(S.keep?'Kept in this browser.':'Kept until this tab is closed.')+'</p><div class="a3d-pacb">'+bimAsBtn('back','Done',true)+bimAsBtn('forget','Forget the key')+'</div></div>';
}
function bimAsEmptyHtml(step,esc){
  var L=BIM_AS_TRY[step]||BIM_AS_TRY.all;
  return '<div class="hello"><p>What would you like to do?</p>'+L.map(function(t,i){return bimAsBtn('try:'+i,esc(t));}).join('')+'<small>Attach a brief or a zoning document as a PDF, a picture or a text file. A few pages about your district cost less than a whole code.</small></div>';
}
/* files waiting to go with the next message */
function bimAsFilesHtml(L,esc){
  return L.map(function(f,i){
    return '<span class="file">'+esc(f.name)+(f.pages?', '+f.pages+(f.pages===1?' page':' pages'):'')+'<button type="button" data-as="drop:'+i+'" aria-label="Take out '+esc(f.name)+'">\u00d7</button></span>';
  }).join('')+(L.length?'<small>'+(L.some(function(f){return f.pages>40;})?'A long document costs more: only the pages about your district are enough. ':'')+'It goes to Anthropic with your message.</small>':'');
}
export {
  BIM_AS_DOING, BIM_AS_TRY, bimAsBtn, bimAsEmptyHtml, bimAsEntry, bimAsFilesHtml, bimAsHtml, bimAsKeyHtml,
  bimAsSetHtml
};
