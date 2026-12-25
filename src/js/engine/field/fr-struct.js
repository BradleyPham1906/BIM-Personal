import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { BIM_CRAFT_APP } from '../bim/bimcraft-app.js';
import { bimUtf8 } from '../io/export-set.js';
import { paint } from '../map/terrain-3d.js';
import { saveSoon } from '../core/objects-save.js';
import { frCleanStruct, frNow, frSet } from './fr-model.js';
import { frToIfc } from './fr-bcf.js';
import { frByGuid } from './fr-pins.js';
import { frChange, frData, frMe, frPanelRender, frTyping, frWhen } from './fr-panel.js';
import { bimBimgHash } from '../sheets/board-images.js';

  /* ================= __acad3dV363: the structure on site (D7, D8) =================
     docs/research/research-field-report.md D7: the stored results, and a first-order solve again in a worker when a
     load or a support is changed on site, marked "site edit, not checked"; second order only on request, a combination
     at a time with its progress. The worker runs BimCraft's own analysis chain unchanged (its IFC engine, frame reader,
     solver and AISC/Eurocode member checks, imported by address from runtime/bimcraft-app, as wind-panel.js does),
     on the project's building IFC and the analysis settings the model carries (BimCraft's Analysis tab writes them).
     docs/research/experiments/field-report/frame-chain.out.txt ran the same chain in Node: 13 members solved in 9 ms
     and checked in 32 ms. A site load is its own case, added at 1.0 to every combination; a support is added at the
     node the person tapped. The results are kept per element (GlobalId): utilisation and the check that governs, the
     largest moments, shear and axial force, and the deflection, with the model's revision and a hash of its IFC so a
     result never shows as current for another version of the model. D8: numbers, and a mark above 1.0. */
  var A3D_FRS={w:null,st:'idle',msg:'',prog:null,job:0,t0:0};
  var FR_BCA_SRC='assets/apps/bimcraft/0.13/';
  function frStructBase(){return new URL(String(bimLbBase())+BIM_CRAFT_APP.dir+FR_BCA_SRC,document.baseURI).href;}
  /* the worker: ES5 but for its imports, which a module worker needs */
  function frStructSrc(base){
    var q=function(f){return JSON.stringify(base+f);};
    return ['import * as W from '+q('ifc/api.js')+';',
      'import { readFrameElements, frameOfElements, readAnalysis } from '+q('analysis-bim.js')+';',
      'import { solveFrame, memberExtremes } from '+q('frame/frame-solve.js')+';',
      'import { checkFrame, cleanDesign } from '+q('frame/frame-design.js')+';',
      'self.onmessage=function(e){run(e.data).then(function(r){self.postMessage({done:r});},function(err){self.postMessage({error:String(err&&err.message||err)});});};',
      'function sub(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]];}',
      'function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}',
      'function run(m){',
      '  var api=new W.IfcAPI();',
      '  return Promise.resolve(api.Init()).then(function(){',
      '    var mid=api.OpenModel(m.bytes,{COORDINATE_TO_ORIGIN:true}),r=readFrameElements(W,api,mid),A=readAnalysis(W,api,mid),skip=[],site,F,M,sol,des,i,s,n;',
      '    if(!A)throw new Error("NOSETTINGS");',
      '    if(!r.elements.length)throw new Error("NOMEMBERS");',
      '    site={id:"FRSITE",name:"Site edits (field report)",kind:"other",selfWeight:0,loads:[]};',
      '    m.edits.forEach(function(e){',
      '      var el,L,t;',
      '      if(e.kind==="support"){A.supports.push({at:e.at,fix:e.fix==="fixed"?[true,true,true,true,true,true]:[true,true,true,false,false,false]});return;}',
      '      el=r.elements.filter(function(x){return x.gid===e.guid;})[0];',
      '      if(!el||!el.a||!el.b){skip.push(e.id);return;}',
      '      if(e.kind==="udl"){site.loads.push({type:"udl",member:e.guid,dir:"Z",w:-e.w});return;}',
      '      L=Math.sqrt(dot(sub(el.b,el.a),sub(el.b,el.a)));t=L>0?dot(sub(e.at,el.a),sub(el.b,el.a))/(L*L):0;',
      '      site.loads.push({type:"point",member:e.guid,dir:"Z",P:-e.P*1000,a:Math.max(0,Math.min(1,t))*L});',
      '    });',
      '    if(site.loads.length){A.cases.push(site);A.combos.forEach(function(c){c.factors.push({case:"FRSITE",f:1});});}',
      '    F=frameOfElements(r.elements,A,{name:"field",slabs:r.slabs,walls:r.walls});M=F.model;',
      '    if(!m.so)sol=solveFrame(M);',
      '    else{',
      '      n=M.combos.length;sol=null;',
      '      for(i=0;i<n;i++){',
      '        self.postMessage({prog:{done:i,total:n,label:M.combos[i].name||M.combos[i].id}});',
      '        s=solveFrame(M,{sets:[{id:M.combos[i].id,kind:"combo"}],secondOrder:true});',
      '        if(!s.ok)throw new Error(JSON.stringify(s.error));',
      '        if(!sol)sol=s;else sol.results["combo:"+M.combos[i].id]=s.results["combo:"+M.combos[i].id];',
      '      }',
      '      self.postMessage({prog:{done:n,total:n,label:""}});',
      '    }',
      '    if(!sol||!sol.ok)throw new Error("SOLVE "+JSON.stringify(sol&&sol.error));',
      '    des=checkFrame(M,sol,cleanDesign(A.design));',
      '    return summary(M,sol,des,r,skip,m.so);',
      '  });',
      '}',
      'function summary(M,sol,des,r,skip,so){',
      '  var out={},strength=M.combos.filter(function(c){return c.limit==="strength"&&sol.results["combo:"+c.id];}),',
      '    service=M.combos.filter(function(c){return c.limit==="service"&&sol.results["combo:"+c.id];}),max=0;',
      '  M.members.forEach(function(mb,k){',
      '    var g=String(mb.id).replace(/\\.\\d+$/,""),d=des.ok&&des.members?des.members[k]:null,o=out[g],u=d&&typeof d.util==="number"?d.util:null,e;',
      '    if(!o)o=out[g]=[null,d?String(d.status||""):"",d&&d.check?String(d.check.id||""):"",d&&d.check?String(d.check.clause||""):"",null,null,null,null,null];',
      '    if(u!==null&&(o[0]===null||u>o[0])){o[0]=u;o[1]=String(d.status||"");o[2]=d.check?String(d.check.id||""):"";o[3]=d.check?String(d.check.clause||""):"";}',
      '    if(u!==null&&u>max)max=u;',
      '    strength.forEach(function(c){',
      '      e=memberExtremes(sol.prep,sol.results["combo:"+c.id],k);',
      '      o[4]=o[4]===null?e.My.max/1e6:Math.max(o[4],e.My.max/1e6);o[5]=o[5]===null?e.My.min/1e6:Math.min(o[5],e.My.min/1e6);',
      '      o[6]=Math.max(o[6]||0,e.Vy.abs/1e3,e.Vz.abs/1e3);',
      '      var nn=Math.abs(e.N.max)>=Math.abs(e.N.min)?e.N.max:e.N.min;if(o[7]===null||Math.abs(nn/1e3)>Math.abs(o[7]))o[7]=nn/1e3;',
      '    });',
      '    service.forEach(function(c){e=memberExtremes(sol.prep,sol.results["combo:"+c.id],k);if(isFinite(e.defl.ratio))o[8]=o[8]===null?e.defl.ratio:Math.min(o[8],e.defl.ratio);});',
      '  });',
      '  return {m:out,max:max,code:[des.code,des.edition].filter(Boolean).join(" "),designOk:!!des.ok,designWhy:des.ok?"":String(des.error||""),',
      '    members:M.members.length,elements:r.elements.length,skipped:r.skipped.length,skippedEdits:skip,so:!!so};',
      '}'].join('\n');
  }
  /* the edits that apply, in the frame's terms: IFC millimetres, Z up; kN and kN/m */
  function frStructEdits(R){
    return (R.edits||[]).filter(function(e){return !e.del&&(e.kind==='support'?!!e.at:!!e.guid&&(e.kind==='udl'?e.w!==null:e.P!==null&&!!e.at));}).map(function(e){
      var p=e.at?frToIfc(e.at):null;
      return {id:e.id,kind:e.kind,guid:e.guid,at:p?[p[0]*1000,p[1]*1000,p[2]*1000]:null,P:e.P,w:e.w,fix:e.fix};
    });
  }
  function frStructShow(){if(frTyping())return;try{frPanelRender();}catch(eR){console.warn('[Field] The panel could not show the structure',eR);}}   /* frTick shows it once the field is left */
  function frStructStop(){
    if(A3D_FRS.w){try{A3D_FRS.w.terminate();}catch(eT){}A3D_FRS.w=null;}
    if(A3D_FRS.st==='running'){A3D_FRS.st='idle';A3D_FRS.msg='Stopped.';}
    A3D_FRS.prog=null;frStructShow();
  }
  function frStructFail(msg){
    console.warn('[Field] Structure: '+msg);
    if(A3D_FRS.w){try{A3D_FRS.w.terminate();}catch(eT){}A3D_FRS.w=null;}
    A3D_FRS.st='error';A3D_FRS.msg=msg;A3D_FRS.prog=null;
    a3dToast('Structure: '+msg);frStructShow();
    return false;
  }
  /* run it: so true for second order. The answer is kept in the project (one undo) */
  function frStructRun(so){
    var B=A3D.bimModel,R=frData(),ed,src,url,w,job,bytes;
    frStructStop();
    if(!B||typeof B.ifc!=='string'||!B.ifc)return frStructFail('the project has no building model. Bring one into the model from BIM first.');
    if(!/^https?:$/.test(String(window.location&&window.location.protocol||'')))return frStructFail('the structure is worked out from the web version of the app (http or https), not from a file.');
    if(typeof Worker==='undefined')return frStructFail('this browser has no workers.');
    ed=frStructEdits(R);
    try{
      url=URL.createObjectURL(new Blob([frStructSrc(frStructBase())],{type:'text/javascript'}));
      w=new Worker(url,{type:'module'});
      setTimeout(function(){URL.revokeObjectURL(url);},60000);
    }catch(eW){return frStructFail('the worker could not start: '+(eW&&eW.message?eW.message:eW));}
    job=++A3D_FRS.job;
    A3D_FRS.w=w;A3D_FRS.st='running';A3D_FRS.msg=so?'Second order, a combination at a time.':'Working out the structure.';A3D_FRS.prog=null;A3D_FRS.t0=Date.now();
    w.onmessage=function(e){
      var m=e.data||{};
      if(job!==A3D_FRS.job)return;
      if(m.prog){A3D_FRS.prog=m.prog;frStructShow();return;}
      if(m.error){
        frStructFail(m.error==='NOSETTINGS'?'the model carries no analysis settings (loads, combinations, design code). They are set in BIM, Analysis, by whoever designs the structure.':
          m.error==='NOMEMBERS'?'the model has no beams, columns or braces to work out.':'the analysis stopped: '+m.error);
        return;
      }
      if(m.done)frStructDone(m.done,so,ed,B);
    };
    w.onerror=function(ev){if(job===A3D_FRS.job){if(ev&&ev.preventDefault)ev.preventDefault();frStructFail('the worker failed'+(ev&&ev.message?': '+ev.message:' (BimCraft\'s files could not be loaded)'));}};
    bytes=bimUtf8(B.ifc);
    w.postMessage({bytes:bytes,edits:ed,so:!!so},[bytes.buffer]);
    frStructShow();
    return true;
  }
  function frStructDone(r,so,ed,B){
    var R=frData(),secs=((Date.now()-A3D_FRS.t0)/1000).toFixed(1),nEd=ed.length-(r.skippedEdits||[]).length;
    if(A3D_FRS.w){try{A3D_FRS.w.terminate();}catch(eT){}A3D_FRS.w=null;}
    pushUndo();
    R.struct=frCleanStruct({at:frNow(),by:frMe(),rev:B.rev||0,ifc:bimBimgHash(B.ifc),code:r.code,max:r.max,so:!!so,site:nEd>0,
      edits:ed.map(function(e){return e.id;}).filter(function(id){return (r.skippedEdits||[]).indexOf(id)<0;}),m:r.m});
    A3D_FRS.st='done';A3D_FRS.prog=null;
    A3D_FRS.msg=r.members+' members of '+r.elements+' elements worked out in '+secs+' s'+(so?', second order':'')+
      (r.skipped?'; '+r.skipped+' elements were not read as members':'')+((r.skippedEdits||[]).length?'; '+r.skippedEdits.length+' site edits name no member and were left out':'')+
      (r.designOk?'.':'; members not checked: '+(r.designWhy||'no strength combination')+'.');
    saveSoon();
    try{paint();}catch(eP){console.warn('[Field] The view could not be drawn again',eP);}
    frStructShow();
  }
  /* one element's stored result, or null: {u, status, check, clause, My:[max,min], V, N, defl, stale, site, so} */
  function frStructOf(guid){
    var S=frData().struct,v,B=A3D.bimModel;
    if(!S||!guid||!S.m[guid])return null;
    v=S.m[guid];
    return {u:v[0],status:v[1],check:v[2],clause:v[3],My:[v[4],v[5]],V:v[6],N:v[7],defl:v[8],site:S.site,so:S.so,code:S.code,at:S.at,
      stale:!B||typeof B.ifc!=='string'||bimBimgHash(B.ifc)!==S.ifc};
  }
  function frFix(v,d){return v===null||v===undefined||!isFinite(v)?'-':v.toFixed(d);}
  /* D8: the numbers, and a mark above 1.0 */
  function frStructHtml(guid){
    var s=frStructOf(guid),h;
    if(!s)return '<div class="a3d-fop-note">No stored result for this element. Work out the structure under Structure.</div>';
    h='<div class="a3d-frp-res'+(s.u!==null&&s.u>1?' over':'')+'">'+
      (s.u===null?'<b>Not checked</b>':'<b>'+s.u.toFixed(2)+'</b> of its capacity'+(s.u>1?' <span class="a3d-frp-over">over 1.0</span>':''))+
      (s.check?' &middot; governs: '+bimEsc(s.check)+(s.clause?' ('+bimEsc(s.clause)+')':''):'')+'<br>'+
      'Moment '+frFix(s.My[0],1)+' / '+frFix(s.My[1],1)+' kN m &middot; shear '+frFix(s.V,1)+' kN &middot; axial '+frFix(s.N,1)+' kN'+
      (s.defl?' &middot; deflection L/'+Math.round(s.defl):'')+'<br><span class="a3d-frp-meta">'+bimEsc(s.code||'')+(s.so?', second order':', first order')+
      ', '+bimEsc((s.at||'').slice(0,16).replace('T',' '))+'</span>'+
      (s.site?' <span class="a3d-frp-site">site edit, not checked</span>':'')+
      (s.stale?' <span class="a3d-frp-site">for another version of the model</span>':'')+'</div>';
    return h;
  }
  /* ---- the Structure page ---- */
  function frStructTab(){
    var R=frData(),S=R.struct,B=A3D.bimModel,run=A3D_FRS.st==='running',P=A3D_FRS.prog,G=frByGuid(),eds=R.edits.filter(function(e){return !e.del;}),h,top,g,stale;
    h='<div class="a3d-fop-bar"><button type="button" class="pri" data-fract="srun"'+(run?' disabled':'')+'>Work out the structure</button>'+
      '<button type="button" data-fract="srun2"'+(run?' disabled':'')+'>Second order</button><button type="button" data-fract="sstop"'+(run?'':' disabled')+'>Stop</button></div>';
    if(A3D_FRS.msg)h+='<div class="a3d-fop-note">'+bimEsc(A3D_FRS.msg)+'</div>';
    if(P)h+='<div class="a3d-fop-bar"><progress max="'+P.total+'" value="'+P.done+'"></progress><span>'+P.done+' of '+P.total+' combinations'+(P.label?', now '+bimEsc(P.label):'')+'</span></div>';
    if(!B)h+='<div class="a3d-fop-note">The project has no building model: bring one into the model from BIM to work its structure out here.</div>';
    h+='<div class="a3d-pfm-sec">Stored results</div>';
    if(!S)h+='<div class="a3d-fop-note">None yet. Once worked out, they are kept in the project and shown offline on each member\'s pin.</div>';
    else{
      stale=!B||typeof B.ifc!=='string'||bimBimgHash(B.ifc)!==S.ifc;
      h+='<div class="a3d-fop-note">'+bimEsc(S.code||'Design code not given')+', '+(S.so?'second':'first')+' order, '+S.n+' elements, '+frWhen(S.at)+(S.by?' by '+bimEsc(S.by):'')+
        '. Largest utilisation <b>'+frFix(S.max,2)+'</b>'+(S.max>1?' <span class="a3d-frp-over">over 1.0</span>':'')+
        (S.site?' <span class="a3d-frp-site">site edit, not checked</span>':'')+(stale?' <span class="a3d-frp-site">for another version of the model</span>':'')+'</div>';
      top=[];
      for(g in S.m)if(S.m.hasOwnProperty(g)&&S.m[g][0]!==null)top.push(g);
      top.sort(function(a,b){return S.m[b][0]-S.m[a][0];});
      h+='<ol class="a3d-fop-list">'+top.slice(0,8).map(function(x){
        var v=S.m[x],o=G[x];
        return '<li>'+bimEsc(o&&o.name?o.name:x)+' <b>'+v[0].toFixed(2)+'</b>'+(v[0]>1?' <span class="a3d-frp-over">over 1.0</span>':'')+
          (v[2]?' <span class="a3d-frp-meta">'+bimEsc(v[2])+(v[3]?', '+bimEsc(v[3]):'')+'</span>':'')+'</li>';}).join('')+'</ol>';
    }
    h+='<div class="a3d-pfm-sec">Site edits</div>';
    if(!eds.length)h+='<div class="a3d-fop-note">None. A load or a support is added from an item pinned to a member (Items, Open, Structure).</div>';
    else h+='<ol class="a3d-fop-list">'+eds.map(function(e){
      var o=e.guid?G[e.guid]:null;
      return '<li>'+(e.kind==='support'?(e.fix==='fixed'?'Fixed':'Pinned')+' support':e.kind==='udl'?'Load along the member':'Load at a point')+
        (e.guid?' on '+bimEsc(o&&o.name?o.name:e.guid):'')+
        (e.kind==='point'?' <input data-fredit="'+e.id+'" value="'+e.P+'" inputmode="decimal" style="width:70px" aria-label="Load in kN"> kN':
          e.kind==='udl'?' <input data-fredit="'+e.id+'" value="'+e.w+'" inputmode="decimal" style="width:70px" aria-label="Load in kN per metre"> kN/m':'')+
        ' <span class="a3d-frp-meta">'+bimEsc(e.note||'')+(e.by?', '+bimEsc(e.by):'')+'</span><button type="button" data-fract="sdel:'+e.id+'">Remove</button></li>';}).join('')+'</ol>';
    h+='<div class="a3d-fop-note">Site loads point down and are added at 1.0 to every combination in the model\'s analysis settings; results with site edits stay marked '+
      '"site edit, not checked" until whoever designs the structure checks them. How large a frame works out in good time on an iPad is still to be measured on one.</div>';
    return h;
  }
  function frStructAct(a){
    var id;
    if(a==='srun'){frStructRun(false);return true;}
    if(a==='srun2'){frStructRun(true);return true;}
    if(a==='sstop'){frStructStop();return true;}
    if(a.indexOf('sdel:')===0){id=a.slice(5);frChange(function(R){R.edits.forEach(function(e){if(e.id===id)frSet(e,'del',true,frMe());});});return true;}
    return false;
  }
  function frStructChange(t){
    if(!t.hasAttribute('data-fredit'))return false;
    var id=t.getAttribute('data-fredit'),n=+t.value,e=frData().edits.filter(function(x){return x.id===id;})[0];
    if(!e)return true;
    if(!(isFinite(n)&&n!==0&&Math.abs(n)<1e5)){a3dToast('A load is a number other than 0, in kN or kN per metre');frPanelRender();return true;}
    frChange(function(){frSet(e,e.kind==='udl'?'w':'P',n,frMe());});
    return true;
  }
export { A3D_FRS, frStructAct, frStructChange, frStructHtml, frStructOf, frStructRun, frStructTab };
