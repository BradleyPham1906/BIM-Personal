import { A3D, SCALE } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { mergePrm, meshMinY, meshOf, validatePrm } from '../core/mesh-primitives.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimEsc } from '../layers/layer-manager.js';
import { refreshProps } from '../site-analysis/panel.js';
import { paint } from '../map/terrain-3d.js';
import { A3D_REV, saveSoon } from '../core/objects-save.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { bimDesignCall } from './design-tools.js';
import { bimFlowEval, bimSdkCheck, bimSdkSnapshot } from './flows.js';

  /* ================= __acad3dV215: Flows and Apps, the panel (WO-05) =================
     docs/work-orders/v215/SPEC.md. Manage, Automate. Flows: the selected object carries a small node graph (o.flow:
     {nodes, out, prop}); value, sum, double and mul nodes, checked and ordered by bimFlowOrder before anything runs,
     and Apply writes the output node's value to one of the object's own numeric parameters, one undo. An unknown input
     stays unknown and is never applied as 0. Apps: an app is a page on another origin, run in a sandboxed frame in the
     panel; it talks to the model only by postMessage, each message checked by bimSdkCheck (its origin on the project's
     list, its command on BIM_SDK_CMDS, its arguments a plain object), and reads only bimSdkSnapshot's copies. No app
     code runs in the engine. The list is saved with the project (A3D.sdkApps), each change one undo. */
  var A3D_FLW={open:false,wired:false,tab:'flow',run:-1,frame:null,res:null};
  var BIM_FLW_OPS=['value','sum','double','mul'];
  /* what an app may ask for: read-only copies, the selection, a message to the user */
  var BIM_SDK_CMDS={snapshot:1,select:1,toast:1};
  var BIM_SDK_FIELDS=['objects','levels','selection','units'];
  function bimFlwCleanApps(a){
    var out=[],i,x,o;
    if(!Array.isArray(a))return out;
    for(i=0;i<a.length;i++){x=a[i];o=bimFlwOrigin(x&&x.url);if(!o)continue;out.push({name:String(x.name||'App').slice(0,60),url:String(x.url)});}
    return out;
  }
  /* an app's origin; null for a page that is not http(s) or is this app's own origin (a frame on our origin
     could reach the page through allow-same-origin, so it is refused) */
  function bimFlwOrigin(url){
    var u;
    try{u=new URL(String(url||''),location.href);}catch(e){return null;}
    if(u.protocol!=='https:'&&u.protocol!=='http:')return null;
    if(u.origin===location.origin)return null;
    return u.origin;
  }
  function bimFlwApps(){if(!Array.isArray(A3D.sdkApps))A3D.sdkApps=bimFlwCleanApps(A3D.sdkApps);return A3D.sdkApps;}
  function bimFlwObj(){var id=A3D.sel;if(!id)return null;for(var i=0;i<A3D.objs.length;i++)if(A3D.objs[i].id===id)return A3D.objs[i];return null;}
  function bimFlwOf(o){
    var f=o&&o.flow;
    if(!f||typeof f!=='object')return {nodes:{},out:'',prop:''};
    return {nodes:f.nodes&&typeof f.nodes==='object'?f.nodes:{},out:String(f.out||''),prop:String(f.prop||'')};
  }
  /* the numeric parameters a flow may drive */
  function bimFlwProps(o){
    var r=[],k;
    if(!o||!o.prm)return r;
    for(k in o.prm)if(o.prm.hasOwnProperty(k)&&typeof o.prm[k]==='number'&&k!=='Polygon')r.push(k);
    return r;
  }
  function bimFlwRun(o){var f=bimFlwOf(o),n=0,k;for(k in f.nodes)if(f.nodes.hasOwnProperty(k))n++;return n?bimFlowEval(f.nodes):{values:{}};}
  function bimFlwFmt(v){return v===null||v===undefined?'Unknown':(Math.round(v*1000)/1000).toString();}
  function bimFlwFlowHtml(){
    var o=bimFlwObj(),f,r,h,names=[],k,i,n,P;
    if(!o)return '<div class="a3d-fop-note">Select one object: its flow drives one of its parameters.</div>';
    f=bimFlwOf(o);r=bimFlwRun(o);P=bimFlwProps(o);
    for(k in f.nodes)if(f.nodes.hasOwnProperty(k))names.push(k);
    names.sort();
    h='<div class="a3d-pfm-sec">'+bimEsc(o.name||o.id)+' <button type="button" data-flwact="addnode">+ Node</button></div>'+
      '<div class="a3d-pfm-scroll"><table class="a3d-pfm-t"><tr><th>Node</th><th>Operation</th><th>Inputs</th><th>Value</th><th>Result</th><th></th></tr>';
    for(i=0;i<names.length;i++){
      k=names[i];n=f.nodes[k];
      h+='<tr><td>'+bimEsc(k)+'</td><td><select data-flw="op:'+bimEsc(k)+'">'+BIM_FLW_OPS.map(function(op){return '<option'+(op===n.op?' selected':'')+'>'+op+'</option>';}).join('')+'</select></td>'+
        '<td>'+(n.op==='value'?'':'<input data-flw="in:'+bimEsc(k)+'" value="'+bimEsc((n['in']||[]).join(', '))+'" placeholder="a, b" style="width:110px">')+'</td>'+
        '<td>'+(n.op==='value'?'<input data-flw="value:'+bimEsc(k)+'" value="'+(typeof n.value==='number'?n.value:'')+'" inputmode="decimal" style="width:70px">':'')+'</td>'+
        '<td class="n" data-flwres="'+bimEsc(k)+'">'+(r.values?bimFlwFmt(r.values[k]):'')+'</td><td><button type="button" data-flwdel="'+bimEsc(k)+'" aria-label="Remove node '+bimEsc(k)+'">Remove</button></td></tr>';
    }
    h+='</table></div>';
    if(r.error)h+='<div class="a3d-flw-err" role="alert">'+bimEsc(r.error)+'</div>';
    h+='<div class="a3d-pfm-sec">Output <select data-flw="out"><option value="">None</option>'+names.map(function(x){return '<option'+(x===f.out?' selected':'')+'>'+bimEsc(x)+'</option>';}).join('')+'</select>'+
      ' drives <select data-flw="prop"><option value="">None</option>'+P.map(function(x){return '<option'+(x===f.prop?' selected':'')+'>'+bimEsc(x)+'</option>';}).join('')+'</select>'+
      ' <button type="button" data-flwact="apply">Apply</button></div>'+
      '<div class="a3d-fop-note">Lengths are in metres; an unknown input leaves the parameter as it is. Operations: value, sum, double, mul.</div>';
    return h;
  }
  function bimFlwAppsHtml(){
    var A=bimFlwApps(),h='<div class="a3d-pfm-sec">Apps <input data-flw="newname" placeholder="Name" style="width:110px"><input data-flw="newurl" placeholder="https://..." style="width:220px"><button type="button" data-flwact="addapp">Add</button></div><table class="a3d-pfm-t">',i;
    for(i=0;i<A.length;i++)h+='<tr><td>'+bimEsc(A[i].name)+'</td><td>'+bimEsc(bimFlwOrigin(A[i].url)||'')+'</td><td><button type="button" data-flwrun="'+i+'">'+(A3D_FLW.run===i?'Stop':'Run')+'</button> <button type="button" data-flwdelapp="'+i+'" aria-label="Remove app '+bimEsc(A[i].name)+'">Remove</button></td></tr>';
    h+='</table>';
    if(!A.length)h+='<div class="a3d-fop-note">No app yet. An app is a page on another origin you trust.</div>';
    h+='<div class="a3d-fop-note">An app runs in a sandboxed frame and reaches the model only by messages: snapshot (read-only copies of '+BIM_SDK_FIELDS.join(', ')+'), select and toast.</div>';
    return h;
  }
  function bimFlwRender(){
    var d=document.getElementById('a3d-flw'),body,slot;
    if(!A3D_FLW.open){if(d)d.parentNode.removeChild(d);return;}
    if(!d){
      d=document.createElement('div');d.id='a3d-flw';d.className='a3d-fop a3d-pfm a3d-flw';d.setAttribute('role','dialog');d.setAttribute('aria-label','Flows and apps');
      /* the body is drawn again; the app's frame sits in its own slot, so it never reloads */
      d.innerHTML='<div data-flwbody="1"></div><div class="a3d-flw-app" data-flwframe="1"></div>';
      document.body.appendChild(d);
    }
    body=d.querySelector('[data-flwbody]');slot=d.querySelector('[data-flwframe]');
    body.innerHTML='<div class="a3d-fop-h"><b>Automate</b><button type="button" data-flwact="tab:flow" aria-pressed="'+(A3D_FLW.tab==='flow')+'">Flow</button><button type="button" data-flwact="tab:apps" aria-pressed="'+(A3D_FLW.tab==='apps')+'">Apps</button><button type="button" data-flwact="close">Close</button></div>'+
      (A3D_FLW.tab==='flow'?bimFlwFlowHtml():bimFlwAppsHtml());
    if(A3D_FLW.frame&&A3D_FLW.frame.parentNode!==slot)slot.appendChild(A3D_FLW.frame);
    slot.style.display=A3D_FLW.tab==='apps'&&A3D_FLW.frame?'':'none';
  }
  function bimFlwOpen(tab){A3D_FLW.open=true;if(tab==='flow'||tab==='apps')A3D_FLW.tab=tab;bimFlwWire();bimFlwRender();return true;}
  function bimFlwClose(){bimFlwStop();A3D_FLW.open=false;bimFlwRender();}
  /* change the selected object's flow, one undo */
  function bimFlwEdit(fn){
    var o=bimFlwObj(),f,c,e;
    if(!o){a3dToast('Select one object first');return false;}
    f=bimFlwOf(o);c=JSON.parse(JSON.stringify(f));
    e=fn(c);
    if(typeof e==='string'){a3dToast(e);bimFlwRender();return false;}
    pushUndo();o.flow=c;saveSoon();bimFlwRender();
    return true;
  }
  function bimFlwAddNode(name,op){
    return bimFlwEdit(function(f){
      var n=name,i=1;
      if(!n){do{n='n'+(i++);}while(f.nodes.hasOwnProperty(n));}
      n=String(n).replace(/[^A-Za-z0-9_]/g,'');
      if(!n)return 'A node name is letters, digits and _';
      if(f.nodes.hasOwnProperty(n))return 'There is already a node '+n;
      f.nodes[n]=op&&op!=='value'?{op:op,'in':[]}:{op:'value',value:0,'in':[]};
    });
  }
  function bimFlwSet(field,v){
    var p=String(field).split(':'),k=p[1];
    return bimFlwEdit(function(f){
      if(p[0]==='out'){f.out=v||'';return;}
      if(p[0]==='prop'){f.prop=v||'';return;}
      if(!f.nodes.hasOwnProperty(k))return 'That node is gone';
      if(p[0]==='op'){if(BIM_FLW_OPS.indexOf(v)<0)return 'Unsupported operation '+v;f.nodes[k].op=v;if(v!=='value')delete f.nodes[k].value;else f.nodes[k]['in']=[];return;}
      if(p[0]==='in'){f.nodes[k]['in']=String(v||'').split(/[\s,]+/).filter(function(x){return x;});return;}
      if(p[0]==='value'){var x=String(v).trim()===''?null:+v;if(x!==null&&!isFinite(x))return 'Not a number: '+v;f.nodes[k].value=x;return;}
      return 'Unknown field';
    });
  }
  function bimFlwDel(k){return bimFlwEdit(function(f){if(!f.nodes.hasOwnProperty(k))return 'That node is gone';delete f.nodes[k];if(f.out===k)f.out='';});}
  /* write the output node's value to the parameter, as the Properties palette does (the base stays put) */
  function bimFlwApply(){
    var o=bimFlwObj(),f,r,v,np={},k,merged,err,b0,b1;
    if(!o){a3dToast('Select one object first');return false;}
    f=bimFlwOf(o);r=bimFlwRun(o);
    if(r.error){a3dToast('The flow cannot run: '+r.error);return false;}
    if(!f.out||!f.prop){a3dToast('Choose the output node and the parameter it drives');return false;}
    v=r.values[f.out];
    if(v===null||v===undefined){a3dToast('The output is unknown: the parameter is left as it is');return false;}
    if(bimFlwProps(o).indexOf(f.prop)<0){a3dToast('This object has no parameter '+f.prop);return false;}
    for(k in o.prm)if(o.prm.hasOwnProperty(k))np[k]=o.prm[k];
    np[f.prop]=f.prop==='Angle'?v:v/SCALE;
    merged=mergePrm(o.t,np);err=validatePrm(o.t,merged);
    if(err){a3dToast(err);return false;}
    b0=meshMinY(meshOf(o));
    pushUndo();o.prm=merged;
    b1=meshMinY(meshOf(o));
    if(isFinite(b0)&&isFinite(b1)){if(!o.pos)o.pos=[0,0,0];o.pos[1]+=b0-b1;}
    refreshTree();refreshProps();paint();saveSoon();bimFlwRender();
    a3dToast(f.prop+' set to '+bimFlwFmt(v));
    return true;
  }
  function bimFlwAddApp(name,url){
    var o=bimFlwOrigin(url),A=bimFlwApps();
    if(!o){a3dToast('An app is an http(s) page on another origin');return false;}
    pushUndo();A.push({name:String(name||'App').slice(0,60),url:String(url)});saveSoon();bimFlwRender();
    return true;
  }
  function bimFlwDelApp(i){
    var A=bimFlwApps();if(!A[i])return false;
    if(A3D_FLW.run===i)bimFlwStop();else if(A3D_FLW.run>i)A3D_FLW.run--;
    pushUndo();A.splice(i,1);saveSoon();bimFlwRender();
    return true;
  }
  function bimFlwStop(){if(A3D_FLW.frame&&A3D_FLW.frame.parentNode)A3D_FLW.frame.parentNode.removeChild(A3D_FLW.frame);A3D_FLW.frame=null;A3D_FLW.run=-1;}
  function bimFlwRunApp(i){
    var A=bimFlwApps(),f;
    if(A3D_FLW.run===i){bimFlwStop();bimFlwRender();return true;}
    if(!A[i]||!bimFlwOrigin(A[i].url)){a3dToast('That app cannot run here');return false;}
    bimFlwStop();
    f=document.createElement('iframe');
    /* a cross-origin page keeps its own origin, so its messages can be checked; it cannot reach this page */
    f.setAttribute('sandbox','allow-scripts allow-same-origin');
    f.setAttribute('referrerpolicy','no-referrer');
    f.title=A[i].name;f.src=A[i].url;
    A3D_FLW.frame=f;A3D_FLW.run=i;A3D_FLW.tab='apps';
    bimFlwRender();
    return true;
  }
  /* the read-only state an app may copy */
  function bimSdkState(){
    return {
      objects:A3D.objs.map(function(o){return {id:o.id,t:o.t,name:o.name,prm:o.prm||null,pos:o.pos||null,level:o.level||null};}),
      levels:A3D.levels||[],selection:A3D.sel?[A3D.sel]:[],units:'m'
    };
  }
  /* one checked message: what the app gets back */
  function bimSdkHandle(msg,origin){
    var origins=bimFlwApps().map(function(a){return bimFlwOrigin(a.url);}),c=bimSdkCheck(msg,BIM_SDK_CMDS,origin,origins);
    if(!c.ok)return c;
    return bimDesignCall(msg.cmd,msg.args||{});
  }
  function bimSdkRun(cmd,a){
    var f,ids,i;
    if(cmd==='snapshot'){
      f=Array.isArray(a.fields)?a.fields.filter(function(x){return BIM_SDK_FIELDS.indexOf(x)>=0;}):BIM_SDK_FIELDS;
      return {ok:true,result:bimSdkSnapshot(bimSdkState(),f)};
    }
    if(cmd==='select'){
      ids=Array.isArray(a.ids)?a.ids:[];
      for(i=0;i<A3D.objs.length;i++)if(A3D.objs[i].id===ids[0])break;
      if(ids.length&&i===A3D.objs.length)return {ok:false,why:'no object '+ids[0]};
      pushUndo(true);
      A3D.sel=ids.length?ids[0]:null;A3D.selSet=A3D.sel?[A3D.sel]:[];A3D.sel2=null;refreshTree();refreshProps();paint();
      return {ok:true,result:{selection:A3D.sel?[A3D.sel]:[]}};
    }
    if(cmd==='toast'){a3dToast(String(a.text||'').slice(0,200));return {ok:true,result:null};}
    return {ok:false,why:'unknown command '+cmd};
  }
  function bimFlwWire(){
    if(A3D_FLW.wired)return;
    A3D_FLW.wired=true;
    window.addEventListener('message',function(ev){
      var r;
      if(!A3D_FLW.frame||ev.source!==A3D_FLW.frame.contentWindow)return;
      r=bimSdkHandle(ev.data,ev.origin);
      if(ev.data&&ev.data.id!==undefined)r.id=ev.data.id;
      A3D_FLW.res=r;
      try{ev.source.postMessage(r,ev.origin);}catch(e){console.warn('[BIM] The app could not be answered',e);}
    });
    document.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('#a3d-flw button'):null,a;
      if(!b)return;
      if(b.hasAttribute('data-flwdel')){bimFlwDel(b.getAttribute('data-flwdel'));return;}
      if(b.hasAttribute('data-flwrun')){bimFlwRunApp(+b.getAttribute('data-flwrun'));return;}
      if(b.hasAttribute('data-flwdelapp')){bimFlwDelApp(+b.getAttribute('data-flwdelapp'));return;}
      a=b.getAttribute('data-flwact');
      if(a==='close')bimFlwClose();
      else if(a==='tab:flow'||a==='tab:apps'){A3D_FLW.tab=a.slice(4);bimFlwRender();}
      else if(a==='addnode')bimFlwAddNode();
      else if(a==='apply')bimFlwApply();
      else if(a==='addapp'){var d=document.getElementById('a3d-flw');bimFlwAddApp(d.querySelector('[data-flw="newname"]').value,d.querySelector('[data-flw="newurl"]').value);}
    });
    document.addEventListener('change',function(ev){
      var t=ev.target,k=t&&t.getAttribute?t.getAttribute('data-flw'):null;
      if(!k||!t.closest('#a3d-flw')||k==='newname'||k==='newurl')return;
      bimFlwSet(k,t.value);
    });
  }
  /* the selection changed: the open Flow tab follows it (paint calls this) */
  function bimFlwTick(){
    if(!A3D_FLW.open||A3D_FLW.tab!=='flow')return;
    var key=A3D_REV+'|'+(A3D.sel||'');
    if(key===A3D_FLW.key)return;
    A3D_FLW.key=key;
    var a=document.activeElement;
    if(a&&a.closest&&a.closest('#a3d-flw'))return;
    bimFlwRender();
  }
export {
  A3D_FLW, bimFlwAddApp, bimFlwAddNode, bimFlwApply, bimFlwCleanApps, bimFlwClose, bimFlwOpen, bimFlwRunApp,
  bimFlwSet, bimFlwTick, bimSdkHandle, bimSdkRun
};
