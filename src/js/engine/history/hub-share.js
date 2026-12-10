import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimSrvAudit, bimSrvCan, bimSrvRole } from './hub-access.js';
import { bimEsc } from '../layers/layer-manager.js';
import { saveSoon } from '../core/objects-save.js';

  /* ================= __acad3dV217: Sharing and the access log (WO-05, the app's part) =================
     docs/work-orders/v217/SPEC.md. Manage, Project, Sharing: each person's role on the project and on chosen elements
     (viewer, commenter, editor, owner; an element grant raises the project role, an element denial removes it), and a
     check of what a person may do on an element, by the same rules a server will run (history/hub-access.js), each
     decision kept in the access log (bimSrvAudit). The rules are written down here and travel with the project; they
     are enforced only once a server runs them, which waits for the owner's choice of host and account system and a
     security review (SPEC 7). A shared GitHub repository gives every reader every element: the panel says so. Saved
     with the project (A3D.acl, A3D.accessLog), each change one undo. */
  var A3D_SHR={open:false,wired:false,last:null};
  var BIM_SHR_ROLES=['viewer','commenter','editor','owner'];
  var BIM_SHR_ACTIONS=['read','comment','edit','share','delete'];
  var BIM_SHR_LOG_MAX=500;
  function bimShrClean(a){
    var out=[],i,x,u;
    if(!Array.isArray(a))return out;
    for(i=0;i<a.length;i++){
      x=a[i];if(!x||typeof x!=='object')continue;
      u=String(x.user||'').trim().slice(0,80);if(!u)continue;
      if(!x.deny&&BIM_SHR_ROLES.indexOf(x.role)<0)continue;
      out.push(x.element?{user:u,role:x.deny?null:x.role,element:String(x.element),deny:!!x.deny}:{user:u,role:x.role});
    }
    return out;
  }
  function bimShrCleanLog(a){
    if(!Array.isArray(a))return [];
    return a.filter(function(e){return e&&typeof e==='object'&&typeof e.user==='string'&&typeof e.action==='string';}).slice(-BIM_SHR_LOG_MAX)
      .map(function(e){return bimSrvAudit(e.user,e.action,e.element,e.allowed,e.at);});
  }
  function bimShrAcl(){if(!Array.isArray(A3D.acl))A3D.acl=bimShrClean(A3D.acl);return A3D.acl;}
  function bimShrLog(){if(!Array.isArray(A3D.accessLog))A3D.accessLog=bimShrCleanLog(A3D.accessLog);return A3D.accessLog;}
  function bimShrObjName(id){for(var i=0;i<A3D.objs.length;i++)if(A3D.objs[i].id===id)return A3D.objs[i].name||id;return id;}
  function bimShrPeople(){var s={},r=[];bimShrAcl().forEach(function(e){if(!s[e.user]){s[e.user]=1;r.push(e.user);}});return r;}
  /* one change to the list, one undo */
  function bimShrEdit(fn){
    var c=JSON.parse(JSON.stringify(bimShrAcl())),e=fn(c);
    if(typeof e==='string'){a3dToast(e);bimShrRender();return false;}
    pushUndo();A3D.acl=bimShrClean(c);saveSoon();bimShrRender();
    return true;
  }
  /* a grant: on the project (no element) or on one element; deny removes the person from that element */
  function bimShrGrant(user,role,element,deny){
    user=String(user||'').trim();
    if(!user)return (a3dToast('Name the person (an account name or address)'),false);
    if(!deny&&BIM_SHR_ROLES.indexOf(role)<0)return (a3dToast('Choose a role'),false);
    return bimShrEdit(function(L){
      var i;
      for(i=L.length-1;i>=0;i--)if(L[i].user===user&&(L[i].element||'')===(element||''))L.splice(i,1);
      L.push(element?{user:user,role:deny?null:role,element:element,deny:!!deny}:{user:user,role:role});
    });
  }
  function bimShrRemove(i){return bimShrEdit(function(L){if(!L[i])return 'That entry is gone';L.splice(i,1);});}
  /* a decision by the rules, written to the access log */
  function bimShrCheck(user,action,element){
    var ok=bimSrvCan(bimShrAcl(),user,element||'',action),L=bimShrLog(),e=bimSrvAudit(user,action,element||'(project)',ok,new Date().toISOString());
    L.push(e);if(L.length>BIM_SHR_LOG_MAX)L.splice(0,L.length-BIM_SHR_LOG_MAX);
    A3D_SHR.last={user:user,action:action,element:element||'',allowed:ok,role:bimSrvRole(bimShrAcl(),user,element||'')};
    saveSoon();bimShrRender();
    return ok;
  }
  function bimShrSel(name,opts,cur){return '<select data-shr="'+name+'">'+opts.map(function(o){var v=typeof o==='string'?o:o[0],t=typeof o==='string'?o:o[1];return '<option value="'+bimEsc(v)+'"'+(v===cur?' selected':'')+'>'+bimEsc(t)+'</option>';}).join('')+'</select>';}
  function bimShrRender(){
    var d=document.getElementById('a3d-shr'),A=bimShrAcl(),G=bimShrLog(),h,els,P=bimShrPeople(),last=A3D_SHR.last;
    if(!A3D_SHR.open){if(d)d.parentNode.removeChild(d);return;}
    if(!d){d=document.createElement('div');d.id='a3d-shr';d.className='a3d-fop a3d-pfm a3d-shr';d.setAttribute('role','dialog');d.setAttribute('aria-label','Sharing');document.body.appendChild(d);}
    els=[['','The whole project']].concat(A3D.objs.slice(0,400).map(function(o){return [o.id,o.name||o.id];}));
    h='<div class="a3d-fop-h"><b>Sharing</b><span>roles on the project and on chosen elements</span><button type="button" data-shract="close">Close</button></div>'+
      '<div class="a3d-pfm-scroll"><table class="a3d-pfm-t"><tr><th>Person</th><th>Role</th><th>On</th><th></th></tr>';
    A.forEach(function(e,i){h+='<tr data-shrrow="'+i+'"><td>'+bimEsc(e.user)+'</td><td>'+(e.deny?'No access':bimEsc(e.role))+'</td><td>'+(e.element?bimEsc(bimShrObjName(e.element)):'The whole project')+'</td><td><button type="button" data-shrdel="'+i+'" aria-label="Remove '+bimEsc(e.user)+'">Remove</button></td></tr>';});
    if(!A.length)h+='<tr><td colspan="4" class="a3d-fop-note">No one yet: the project is yours alone.</td></tr>';
    h+='</table></div><div class="a3d-pfm-sec">Add <input data-shr="user" placeholder="person" style="width:140px" autocomplete="off">'+
      bimShrSel('role',BIM_SHR_ROLES.concat([['deny','No access (an element)']]),'viewer')+' on '+bimShrSel('element',els,A3D.sel||'')+
      '<button type="button" data-shract="grant">Add</button></div>'+
      '<div class="a3d-pfm-sec">Check '+bimShrSel('cuser',P.length?P:[['','(no one yet)']],P[0]||'')+bimShrSel('caction',BIM_SHR_ACTIONS,'edit')+' on '+bimShrSel('celement',els,A3D.sel||'')+
      '<button type="button" data-shract="check">Check</button>'+
      (last?'<span class="a3d-shr-res" data-shrres="1">'+bimEsc(last.user)+' '+(last.allowed?'may':'may not')+' '+bimEsc(last.action)+' ('+(last.role?bimEsc(last.role):'no role')+')</span>':'')+'</div>'+
      '<div class="a3d-pfm-sec">Access log ('+G.length+')</div><div class="a3d-shr-log">'+
      G.slice(-30).reverse().map(function(e){return '<div>'+bimEsc(e.at.replace('T',' ').slice(0,19))+' '+bimEsc(e.user)+' '+bimEsc(e.action)+' '+bimEsc(e.element==='(project)'?'the project':bimShrObjName(e.element))+': '+(e.allowed?'allowed':'refused')+'</div>';}).join('')+'</div>'+
      '<div class="a3d-fop-note">These rules are kept with the project and checked here; they are enforced only by a server, which is not set up yet. Anyone who can read a shared repository (Share &amp; Sync) can read every element.</div>';
    d.innerHTML=h;
  }
  function bimShrOpen(){A3D_SHR.open=true;bimShrWire();bimShrRender();return true;}
  function bimShrClose(){A3D_SHR.open=false;bimShrRender();}
  function bimShrWire(){
    if(A3D_SHR.wired)return;
    A3D_SHR.wired=true;
    document.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('#a3d-shr button'):null,d,a,v;
      if(!b)return;
      d=document.getElementById('a3d-shr');v=function(n){var e=d.querySelector('[data-shr="'+n+'"]');return e?e.value:'';};
      if(b.hasAttribute('data-shrdel')){bimShrRemove(+b.getAttribute('data-shrdel'));return;}
      a=b.getAttribute('data-shract');
      if(a==='close')bimShrClose();
      else if(a==='grant'){
        if(v('role')==='deny'&&!v('element')){a3dToast('No access is for one element; remove the person to take the project away');return;}
        bimShrGrant(v('user'),v('role')==='deny'?null:v('role'),v('element'),v('role')==='deny');
      }
      else if(a==='check'){if(!v('cuser')){a3dToast('Add a person first');return;}bimShrCheck(v('cuser'),v('caction'),v('celement'));}
    });
  }
export {
  bimShrAcl, bimShrCheck, bimShrClean, bimShrCleanLog, bimShrClose, bimShrGrant, bimShrLog, bimShrOpen,
  bimShrRemove
};
