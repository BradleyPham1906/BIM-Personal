import { a3dToast } from '../core/app-util.js';
import { bimWfCallAdd, bimWfContact, bimWfContactAdd, bimWfDay, bimWfMailto, bimWfTel } from './wf-store.js';

/* __acad3dV350d: the Workflow panel's Contacts tab. The owner, 2026-12-06, decision D5, local only (F1): the people of the
   project and a log of the calls with them. Email opens the person's own mail program with the project named in the
   subject (a mailto: link, RFC 6068), Call their own phone program (tel:, RFC 3966); nothing is sent from here and there
   is no team sync. The contacts go with the project, in its record and its file. docs/research/research-studio-ui.md, row F1. */

/* ---- pure (tests/unit/workflow-people.test.mjs) ---- */
function bimWfPeEsc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
/* the tab: a form for a contact, the contacts (each with Email, Call and Remove), a form to log a call, the call log */
function bimWfPeopleHtml(w,project){
  var C=w.contacts||[],L=w.calls||[],E=bimWfPeEsc,h;
  h='<form class="a3d-wf-form" data-wfform="contact"><div class="a3d-wf-row"><input name="name" placeholder="Name" aria-label="Name" maxlength="200">'+
    '<input name="role" placeholder="Role (Structural engineer...)" aria-label="Role" maxlength="100"></div>'+
    '<div class="a3d-wf-row"><input name="org" placeholder="Firm" aria-label="Firm" maxlength="200"><input name="email" type="email" placeholder="Email" aria-label="Email" maxlength="254"></div>'+
    '<div class="a3d-wf-row"><input name="phone" type="tel" placeholder="Phone" aria-label="Phone" maxlength="40"><button class="a3d-btn a3d-btn-pri">Add contact</button></div></form>';
  h+=C.length?'<ul class="a3d-wf-list">'+C.map(function(c){
    var m=bimWfMailto(c,project?project+': ':''),t=bimWfTel(c);
    return '<li><div class="a3d-wf-it"><span><b>'+E(c.name)+'</b>'+(c.role||c.org?' <small>'+E([c.role,c.org].filter(Boolean).join(', '))+'</small>':'')+'</span>'+
      (m?'<a class="a3d-btn" href="'+E(m)+'" data-wfmail="'+E(c.id)+'" title="Write to '+E(c.email)+' in your mail program">Email</a>':'')+
      (t?'<a class="a3d-btn" href="'+E(t)+'" title="Call '+E(c.phone)+'">Call</a>':'')+
      '<button type="button" class="a3d-wf-x" data-wfdel="contacts|'+E(c.id)+'" aria-label="Remove the contact '+E(c.name)+'">×</button></div>'+
      ((c.email||c.phone)?'<p>'+E([c.email,c.phone].filter(Boolean).join('  |  '))+'</p>':'')+'</li>';}).join('')+'</ul>':'<p class="a3d-wf-empty">No contacts yet.</p>';
  if(C.length){
    h+='<form class="a3d-wf-form" data-wfform="call"><div class="a3d-wf-row"><select name="contact" aria-label="Who">'+C.map(function(c){return '<option value="'+E(c.id)+'">'+E(c.name)+'</option>';}).join('')+'</select>'+
      '<select name="dir" aria-label="Who called"><option value="out">I called</option><option value="in">They called</option></select>'+
      '<input name="min" type="number" min="0" max="1440" placeholder="Minutes" aria-label="Minutes"></div>'+
      '<div class="a3d-wf-row"><input name="note" placeholder="What was said" aria-label="What was said" maxlength="1000"><button class="a3d-btn">Log the call</button></div></form>';
  }
  h+=L.length?'<ul class="a3d-wf-list">'+L.map(function(x){
    return '<li><div class="a3d-wf-it"><b>'+E(x.name)+'</b><span>'+(x.dir==='in'?'called in':'called')+(x.min?', '+x.min+' min':'')+'</span><small>'+E(bimWfDay(x.at))+'</small>'+
      '<button type="button" class="a3d-wf-x" data-wfdel="calls|'+E(x.id)+'" aria-label="Delete this call">×</button></div>'+(x.note?'<p>'+E(x.note)+'</p>':'')+'</li>';}).join('')+'</ul>':
    (C.length?'<p class="a3d-wf-empty">No calls logged yet.</p>':'');
  return h;
}

/* ---- live: the panel hands its forms here ---- */
function bimWfPeopleSubmit(kind,w,v,now){
  if(kind==='contact'){
    if(!String(v('name')).trim()){a3dToast('Give the contact a name');return true;}
    if(v('email')&&!bimWfContact({email:v('email')},'x').email)a3dToast('That email does not look like an address: the contact is kept without it');
    bimWfContactAdd(w,{name:v('name'),role:v('role'),org:v('org'),email:v('email'),phone:v('phone')});
    return 'ok';
  }
  if(kind==='call'){
    if(!bimWfCallAdd(w,{contact:v('contact'),dir:v('dir'),min:v('min'),note:v('note')},now)){a3dToast('Choose who the call was with');return true;}
    return 'ok';
  }
  return false;
}
export { bimWfPeopleHtml, bimWfPeopleSubmit };
