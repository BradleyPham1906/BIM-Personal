import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimRestoreState, bimSnapshotState, pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimHubCanonical, bimHubManifest, bimHubOrphans, bimHubPath } from './hub-files.js';
import { bimEsc } from '../layers/layer-manager.js';
import { saveSoon } from '../core/objects-save.js';

  /* ================= __acad3dV216: Hub H4, Share and Sync through GitHub (WO-06) =================
     docs/research/research-notion-hub-h4-sharing.md and docs/work-orders/v216/SPEC.md. Manage, Share & Sync. GitHub is the
     transport only: one canonical file per element (bimHubPath), project.json for the rest of the project, and
     manifest.json with each one's hash (bimHubManifest). Push writes every changed file in one tree and one commit, then
     moves the branch with force off, so a push never overwrites another's work: when the branch has moved since the last
     sync, Pull is run instead. Pull reads the branch, compares three ways (the last sync, this model, theirs) field by
     field, takes what only they changed, keeps what only you changed, and shows the rest as conflicts; references a
     clean merge would orphan (a door's wall, a level) are conflicts too (bimHubOrphans). Nothing is applied until every
     conflict is decided, and then as one undo. Only the owner's Push and Pull reach the network. The token is held in
     memory for this session, never saved; the repository, branch and last sync are saved with the project (A3D.hub). */
  var A3D_HUB={open:false,wired:false,token:'',busy:false,msg:'',merge:null};
  var BIM_HUB_PROJECT='_project';
  var BIM_HUB_API='https://api.github.com';
  function bimHubClean(h){
    var s=function(v,re){v=String(v||'');return re.test(v)?v:'';};
    h=h&&typeof h==='object'?h:{};
    return {owner:s(h.owner,/^[A-Za-z0-9-]{1,39}$/),repo:s(h.repo,/^[A-Za-z0-9._-]{1,100}$/),branch:s(h.branch,/^[A-Za-z0-9._\/-]{1,200}$/)||'main',
      sha:s(h.sha,/^[0-9a-f]{40}$/),manifest:h.manifest&&typeof h.manifest==='object'&&!Array.isArray(h.manifest)?h.manifest:null};
  }
  function bimHubState(){if(!A3D.hub||typeof A3D.hub!=='object'||!A3D.hub.branch)A3D.hub=bimHubClean(A3D.hub);return A3D.hub;}
  /* the project as elements: each object, and the rest of the project as one element */
  function bimHubLocal(){
    var st=JSON.parse(bimSnapshotState()),els={},i,o;
    for(i=0;i<st.objs.length;i++){o=st.objs[i];if(o&&o.id!=null)els[String(o.id)]=o;}
    delete st.objs;delete st.hub;
    st.id=BIM_HUB_PROJECT;
    els[BIM_HUB_PROJECT]=st;
    return els;
  }
  function bimHubList(map){var a=[],k;for(k in map)if(map.hasOwnProperty(k))a.push(map[k]);return a;}
  function bimHubFile(el){return el.id===BIM_HUB_PROJECT?'project.json':bimHubPath(el);}
  /* field-level three-way merge of element maps; base may lack entries. Pure. */
  function bimHubMerge3(base,ours,theirs){
    var ids={},k,out={},conflicts=[],taken=[],C=bimHubCanonical;
    for(k in ours)if(ours.hasOwnProperty(k))ids[k]=1;
    for(k in theirs)if(theirs.hasOwnProperty(k))ids[k]=1;
    for(k in base)if(base.hasOwnProperty(k))ids[k]=1;
    Object.keys(ids).sort().forEach(function(id){
      var b=base.hasOwnProperty(id)?base[id]:undefined,o=ours.hasOwnProperty(id)?ours[id]:undefined,t=theirs.hasOwnProperty(id)?theirs[id]:undefined;
      var cb=b===undefined?'':C(b),co=o===undefined?'':C(o),ct=t===undefined?'':C(t),F={},f,m,cf=[];
      if(co===ct||cb===ct){if(o!==undefined)out[id]=o;return;}
      if(cb===co){if(t!==undefined)out[id]=t;taken.push(id);return;}
      if(o===undefined||t===undefined){
        conflicts.push({id:id,kind:'deleted',gone:o===undefined?'ours':'theirs',ours:o,theirs:t,fields:[]});
        if(o!==undefined)out[id]=o;
        return;
      }
      b=b&&typeof b==='object'?b:{};
      for(f in o)if(o.hasOwnProperty(f))F[f]=1;
      for(f in t)if(t.hasOwnProperty(f))F[f]=1;
      m={};
      for(f in F){
        var fb=C(b[f]),fo=C(o[f]),ft=C(t[f]);
        if(fo===ft||fb===ft){if(o.hasOwnProperty(f))m[f]=o[f];}
        else if(fb===fo){if(t.hasOwnProperty(f))m[f]=t[f];}
        else{cf.push({f:f,base:b[f],ours:o[f],theirs:t[f]});if(o.hasOwnProperty(f))m[f]=o[f];}
      }
      out[id]=m;
      if(cf.length)conflicts.push({id:id,kind:'both',ours:o,theirs:t,merged:m,fields:cf});
      else taken.push(id);
    });
    return {result:out,conflicts:conflicts,taken:taken};
  }
  /* the merge as the choices now stand, and what it would orphan */
  function bimHubResolved(M){
    var R={},k,i,c,els,extra=[],P;
    for(k in M.result)if(M.result.hasOwnProperty(k))R[k]=M.result[k];
    for(i=0;i<M.conflicts.length;i++){
      c=M.conflicts[i];
      if(c.choice==='theirs'){if(c.theirs===undefined)delete R[c.id];else R[c.id]=c.theirs;}
      else if(c.choice==='ours'){if(c.ours===undefined)delete R[c.id];else R[c.id]=c.ours;}
    }
    (M.removed||[]).forEach(function(id){delete R[id];});
    (M.restored||[]).forEach(function(id){var v=M.ours[id]!==undefined?M.ours[id]:M.theirs[id];if(v!==undefined)R[id]=v;});
    P=R[BIM_HUB_PROJECT]||{};
    (Array.isArray(P.levels)?P.levels:[]).forEach(function(l){if(l&&l.id!=null)extra.push({id:String(l.id)});});
    (Array.isArray(P.buildings)?P.buildings:[]).forEach(function(b){if(b&&b.id!=null)extra.push({id:String(b.id)});});
    els=bimHubList(R).concat(extra);
    return {els:R,orphans:bimHubOrphans(els)};
  }
  /* GitHub's REST API, the token in the header; a Promise of the parsed answer */
  function bimHubApi(method,path,body){
    var H=bimHubState(),init={method:method,headers:{'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}};
    if(A3D_HUB.token)init.headers.Authorization='Bearer '+A3D_HUB.token;
    if(body!==undefined){init.headers['Content-Type']='application/json';init.body=JSON.stringify(body);}
    return fetch(BIM_HUB_API+'/repos/'+H.owner+'/'+H.repo+path,init).then(function(r){
      return r.text().then(function(t){var j=null;try{j=t?JSON.parse(t):null;}catch(e){}if(!r.ok){var er=new Error((j&&j.message)||('GitHub answered '+r.status));er.status=r.status;throw er;}return j;});
    });
  }
  function bimHubB64(s){return decodeURIComponent(escape(atob(String(s).replace(/\s/g,''))));}
  /* the branch's head, its tree (path to blob) and its manifest */
  function bimHubRemote(){
    var H=bimHubState(),R={};
    return bimHubApi('GET','/git/ref/heads/'+H.branch).then(function(ref){
      R.head=ref.object.sha;
      return bimHubApi('GET','/git/commits/'+R.head);
    }).then(function(c){
      R.treeSha=c.tree.sha;
      return bimHubTree(R.treeSha);
    }).then(function(T){
      R.tree=T;
      return T['manifest.json']?bimHubBlob(T['manifest.json']).then(function(m){R.manifest=m&&m.elements?m:null;return R;}):(R.manifest=null,R);
    });
  }
  function bimHubTree(sha){
    return bimHubApi('GET','/git/trees/'+sha+'?recursive=1').then(function(t){
      var T={};
      if(t.truncated)throw new Error('The repository is too large to read in one tree');
      (t.tree||[]).forEach(function(e){if(e.type==='blob')T[e.path]=e.sha;});
      return T;
    });
  }
  function bimHubBlob(sha){return bimHubApi('GET','/git/blobs/'+sha).then(function(b){return JSON.parse(b.encoding==='base64'?bimHubB64(b.content):b.content);});}
  /* the file that holds an element in a tree, by its id */
  function bimHubFind(T,id){
    if(id===BIM_HUB_PROJECT)return T['project.json']?'project.json':null;
    var tail='/'+String(id).replace(/[^A-Za-z0-9_.-]/g,'_')+'.json',p;
    for(p in T)if(T.hasOwnProperty(p)&&p.indexOf('elements/')===0&&p.slice(-tail.length)===tail)return p;
    return null;
  }
  function bimHubReady(){
    var H=bimHubState();
    if(!H.owner||!H.repo){bimHubSay('Name the repository first (owner and name)');return false;}
    if(!A3D_HUB.token){bimHubSay('Paste a token with access to that repository (kept for this session only)');return false;}
    if(A3D_HUB.busy)return false;
    return true;
  }
  function bimHubSay(m){A3D_HUB.msg=m;bimHubRender();}
  function bimHubDone(m){A3D_HUB.busy=false;bimHubSay(m);}
  function bimHubFail(e){A3D_HUB.busy=false;console.warn('[BIM] Share & Sync',e);bimHubSay('Not done: '+(e&&e.message?e.message:String(e)));a3dToast('Share & Sync: '+(e&&e.message?e.message:e));}
  /* Push: one tree and one commit with the changed files, the branch moved with force off */
  function bimHubPush(){
    if(!bimHubReady())return Promise.resolve(false);
    if(A3D_HUB.merge){bimHubSay('Finish or cancel the comparison first');return Promise.resolve(false);}
    var H=bimHubState(),L=bimHubLocal(),Lm=bimHubManifest(bimHubList(L),1),R;
    A3D_HUB.busy=true;bimHubSay('Reading the branch...');
    return bimHubRemote().then(function(r){
      R=r;
      if(R.manifest&&R.head!==H.sha){A3D_HUB.busy=false;bimHubSay('Others pushed since your last sync: comparing first');return bimHubPull();}
      var entries=[],id,p,Rm=R.manifest?R.manifest.elements:{};
      for(id in Lm.elements)if(Lm.elements.hasOwnProperty(id)&&Lm.elements[id]!==Rm[id]){
        p=bimHubFile(L[id]);entries.push({path:p,mode:'100644',type:'blob',content:bimHubCanonical(L[id])+'\n'});
        var old=bimHubFind(R.tree,id);if(old&&old!==p)entries.push({path:old,mode:'100644',type:'blob',sha:null});
      }
      for(id in Rm)if(Rm.hasOwnProperty(id)&&!Lm.elements.hasOwnProperty(id)){p=bimHubFind(R.tree,id);if(p)entries.push({path:p,mode:'100644',type:'blob',sha:null});}
      if(!entries.length){H.sha=R.head;H.manifest=Lm.elements;saveSoon();bimHubDone('Up to date: nothing to push');return true;}
      entries.push({path:'manifest.json',mode:'100644',type:'blob',content:bimHubCanonical(Lm)+'\n'});
      bimHubSay('Writing '+(entries.length-1)+' file'+(entries.length===2?'':'s')+'...');
      return bimHubApi('POST','/git/trees',{base_tree:R.treeSha,tree:entries}).then(function(t){
        return bimHubApi('POST','/git/commits',{message:'BIM-Personal: '+(entries.length-1)+' file(s) from '+(A3D.titleBlock&&A3D.titleBlock.project||'the project'),tree:t.sha,parents:[R.head]});
      }).then(function(c){
        return bimHubApi('PATCH','/git/refs/heads/'+H.branch,{sha:c.sha,force:false}).then(function(){
          H.sha=c.sha;H.manifest=Lm.elements;saveSoon();
          bimHubDone('Pushed '+(entries.length-1)+' file'+(entries.length===2?'':'s')+' to '+H.owner+'/'+H.repo+' ('+H.branch+', '+c.sha.slice(0,7)+')');
          return true;
        },function(e){
          if(e.status===422||e.status===409){A3D_HUB.busy=false;bimHubSay('The branch moved while pushing: comparing first');return bimHubPull();}
          throw e;
        });
      });
    }).catch(function(e){if(e&&e.status===404)e=new Error('The repository or branch was not found (an empty repository needs a first commit)');else if(e&&e.status===409)e=new Error('The repository is empty: add a first commit (a README) on GitHub');bimHubFail(e);return false;});
  }
  /* Pull: their changes since the last sync, compared three ways */
  function bimHubPull(){
    if(!bimHubReady())return Promise.resolve(false);
    var H=bimHubState(),L=bimHubLocal(),Lm=bimHubManifest(bimHubList(L),1).elements,Bm=H.manifest||{},R,need=[],baseNeed=[],theirs={},base={};
    A3D_HUB.busy=true;bimHubSay('Reading the branch...');
    return bimHubRemote().then(function(r){
      R=r;
      if(!R.manifest){bimHubDone('The branch has no shared project yet: Push to share this one');return false;}
      if(R.head===H.sha){bimHubDone('Up to date with '+H.branch);return true;}
      var Rm=R.manifest.elements,id;
      for(id in Rm)if(Rm.hasOwnProperty(id)&&Rm[id]!==Bm[id]&&Rm[id]!==Lm[id]){need.push(id);if(Lm.hasOwnProperty(id)&&Lm[id]!==Bm[id]&&Bm.hasOwnProperty(id))baseNeed.push(id);}
      bimHubSay('Reading '+need.length+' changed file'+(need.length===1?'':'s')+'...');
      return Promise.all(need.map(function(id){var p=bimHubFind(R.tree,id);if(!p)throw new Error('The manifest names '+id+' but its file is missing');return bimHubBlob(R.tree[p]).then(function(v){theirs[id]=v;});}))
        .then(function(){
          if(!baseNeed.length||!H.sha)return null;
          return bimHubApi('GET','/git/commits/'+H.sha).then(function(c){return bimHubTree(c.tree.sha);}).then(function(BT){
            return Promise.all(baseNeed.map(function(id){var p=bimHubFind(BT,id);return p?bimHubBlob(BT[p]).then(function(v){base[id]=v;}):null;}));
          });
        }).then(function(){
          /* the three sides as maps, by hash: where two sides hash the same they share one object, so the merge
             sees them equal without reading a file it does not need */
          var Bmap={},Omap=L,Tmap={},k,same;
          for(k in Rm)if(Rm.hasOwnProperty(k)){
            if(Rm[k]===Lm[k])Tmap[k]=L[k];
            else if(theirs.hasOwnProperty(k))Tmap[k]=theirs[k];
            else Tmap[k]={__hubSame:k};   /* theirs is the last sync's, which differs from ours */
          }
          for(k in Bm)if(Bm.hasOwnProperty(k)){
            if(Bm[k]===Lm[k])Bmap[k]=L[k];
            else if(Bm[k]===Rm[k])Bmap[k]=Tmap[k];
            else if(base.hasOwnProperty(k))Bmap[k]=base[k];
            else Bmap[k]={__hubBase:k};   /* differs from both sides; its fields are not needed */
          }
          var M=bimHubMerge3(Bmap,Omap,Tmap);
          M.head=R.head;M.manifest=Rm;M.ours=Omap;M.theirs=Tmap;M.removed=[];M.restored=[];
          A3D_HUB.merge=M;A3D_HUB.busy=false;
          var Q=bimHubResolved(M);
          bimHubSay('Compared with '+H.branch+' ('+R.head.slice(0,7)+'): '+M.taken.length+' of theirs to take, '+M.conflicts.length+' conflict'+(M.conflicts.length===1?'':'s')+', '+Q.orphans.length+' broken reference'+(Q.orphans.length===1?'':'s'));
          return true;
        });
    }).catch(function(e){if(e&&e.status===404)e=new Error('The repository or branch was not found');bimHubFail(e);return false;});
  }
  function bimHubChoose(i,side){var M=A3D_HUB.merge;if(!M||!M.conflicts[i]||(side!=='ours'&&side!=='theirs'))return false;M.conflicts[i].choice=side;bimHubRender();return true;}
  /* a broken reference: remove the element that holds it, or bring back the one it names */
  function bimHubFix(id,how){
    var M=A3D_HUB.merge;if(!M)return false;
    if(how==='remove'){if(M.removed.indexOf(id)<0)M.removed.push(id);}
    else if(how==='restore'){if(M.ours[id]===undefined&&M.theirs[id]===undefined)return false;if(M.restored.indexOf(id)<0)M.restored.push(id);}
    else return false;
    bimHubRender();return true;
  }
  function bimHubCancel(){A3D_HUB.merge=null;bimHubSay('Comparison cancelled: nothing changed');return true;}
  /* apply the decided merge: one undo; the sync moves to their head */
  function bimHubApply(){
    var M=A3D_HUB.merge,Q,H=bimHubState(),st,P,objs=[],k;
    if(!M)return false;
    if(M.conflicts.some(function(c){return !c.choice;})){bimHubSay('Decide every conflict first');return false;}
    Q=bimHubResolved(M);
    if(Q.orphans.length){bimHubSay('Fix every broken reference first');return false;}
    st=JSON.parse(bimSnapshotState());
    P=Q.els[BIM_HUB_PROJECT];
    if(P)for(k in P)if(P.hasOwnProperty(k)&&k!=='id'&&k!=='objs')st[k]=P[k];
    for(k in Q.els)if(Q.els.hasOwnProperty(k)&&k!==BIM_HUB_PROJECT)objs.push(Q.els[k]);
    /* the model's own order for what stays, theirs after */
    var pos={};st.objs.forEach(function(o,i){pos[o.id]=i;});
    objs.sort(function(a,b){var pa=pos.hasOwnProperty(a.id)?pos[a.id]:1e9,pb=pos.hasOwnProperty(b.id)?pos[b.id]:1e9;return pa-pb;});
    st.objs=objs;
    pushUndo();
    H.sha=M.head;H.manifest=M.manifest;st.hub=JSON.parse(JSON.stringify(H));
    bimRestoreState(JSON.stringify(st));
    A3D.hub=bimHubClean(st.hub);
    A3D_HUB.merge=null;saveSoon();
    bimHubSay('Merged '+H.branch+' ('+M.head.slice(0,7)+'). Push to share your side.');
    return true;
  }
  function bimHubVal(v){var s=v===undefined?'(none)':JSON.stringify(v);return s.length>80?s.slice(0,77)+'...':s;}
  function bimHubName(M,id){var o=M.ours[id]||M.theirs[id];return id===BIM_HUB_PROJECT?'The project':((o&&o.name)||id);}
  function bimHubMergeHtml(){
    var M=A3D_HUB.merge,Q,left,h;
    if(!M)return '';
    Q=bimHubResolved(M);left=M.conflicts.filter(function(c){return !c.choice;}).length;
    h='<div class="a3d-pfm-sec">Compared with their '+bimEsc(bimHubState().branch)+': '+M.taken.length+' change'+(M.taken.length===1?'':'s')+' of theirs taken</div>';
    M.conflicts.forEach(function(c,i){
      h+='<div class="a3d-brconf'+(c.choice?' done':'')+'" data-hubconf="'+i+'"><div class="a3d-brlabel">'+bimEsc(bimHubName(M,c.id))+'</div>'+
        (c.kind==='deleted'?'<div class="a3d-brfield"><div class="a3d-brside"><b>Yours</b>'+(c.gone==='ours'?'deleted it':'changed it')+'</div><div class="a3d-brside"><b>Theirs</b>'+(c.gone==='theirs'?'deleted it':'changed it')+'</div></div>':
          c.fields.map(function(f){return '<div class="a3d-brfield"><span class="a3d-brf">'+bimEsc(f.f)+'</span><div class="a3d-brside"><b>Last sync</b>'+bimEsc(bimHubVal(f.base))+'</div><div class="a3d-brside"><b>Yours</b>'+bimEsc(bimHubVal(f.ours))+'</div><div class="a3d-brside"><b>Theirs</b>'+bimEsc(bimHubVal(f.theirs))+'</div></div>';}).join(''))+
        '<div class="a3d-histacts"><button type="button" data-hubact="keep:'+i+'"'+(c.choice==='ours'?' class="on"':'')+'>Keep yours</button><button type="button" data-hubact="take:'+i+'"'+(c.choice==='theirs'?' class="on"':'')+'>Take theirs</button></div></div>';
    });
    Q.orphans.forEach(function(o){
      var can=M.ours[o.missing]!==undefined||M.theirs[o.missing]!==undefined;
      h+='<div class="a3d-brconf" data-huborphan="'+bimEsc(o.id)+'"><div class="a3d-brlabel">Broken reference: '+bimEsc(bimHubName(M,o.id))+'</div><div class="a3d-fop-note">Its '+bimEsc(o.field)+' names '+bimEsc(o.missing)+', which the merge leaves out.</div>'+
        '<div class="a3d-histacts"><button type="button" data-hubact="remove:'+bimEsc(o.id)+'">Remove '+bimEsc(bimHubName(M,o.id))+'</button>'+(can?'<button type="button" data-hubact="restore:'+bimEsc(o.missing)+'">Bring back '+bimEsc(bimHubName(M,o.missing))+'</button>':'')+'</div></div>';
    });
    h+='<div class="a3d-histacts"><button type="button" data-hubact="apply"'+(left||Q.orphans.length?' disabled':'')+'>Apply the merge</button><button type="button" data-hubact="cancel">Cancel</button></div>';
    return h;
  }
  function bimHubRender(){
    var d=document.getElementById('a3d-hub'),H=bimHubState(),a=document.activeElement,keep=a&&a.getAttribute&&d&&d.contains(a)?a.getAttribute('data-hub'):null,el;
    if(!A3D_HUB.open){if(d)d.parentNode.removeChild(d);return;}
    if(!d){d=document.createElement('div');d.id='a3d-hub';d.className='a3d-fop a3d-pfm a3d-hub';d.setAttribute('role','dialog');d.setAttribute('aria-label','Share and sync');document.body.appendChild(d);}
    d.innerHTML='<div class="a3d-fop-h"><b>Share &amp; Sync</b><span>GitHub, on your request only</span><button type="button" data-hubact="close">Close</button></div>'+
      '<div class="a3d-pfm-sec">Repository <input data-hub="owner" value="'+bimEsc(H.owner)+'" placeholder="owner" style="width:110px" autocomplete="off"> / <input data-hub="repo" value="'+bimEsc(H.repo)+'" placeholder="name" style="width:130px" autocomplete="off"> Branch <input data-hub="branch" value="'+bimEsc(H.branch)+'" style="width:90px" autocomplete="off"></div>'+
      '<div class="a3d-pfm-sec">Token <input data-hub="token" type="password" value="'+bimEsc(A3D_HUB.token)+'" placeholder="fine-grained, Contents: read and write" style="width:260px" autocomplete="off"> <span class="a3d-fop-note">kept for this session only, never saved</span></div>'+
      '<div class="a3d-pfm-sec"><button type="button" data-hubact="push"'+(A3D_HUB.busy?' disabled':'')+'>Push</button><button type="button" data-hubact="pull"'+(A3D_HUB.busy?' disabled':'')+'>Pull and compare</button>'+
      '<span>'+(H.sha?'Last sync '+H.sha.slice(0,7):'Not shared yet')+'</span></div>'+
      '<div class="a3d-hub-msg" role="status" aria-live="polite">'+bimEsc(A3D_HUB.msg)+'</div>'+bimHubMergeHtml()+
      '<div class="a3d-fop-note">One file per element, its hash in manifest.json. A push never overwrites: if the branch moved, you compare first. Anyone who can read the repository can read every element and its history.</div>';
    if(keep){el=d.querySelector('[data-hub="'+keep+'"]');if(el)el.focus();}
  }
  function bimHubOpen(){A3D_HUB.open=true;bimHubWire();bimHubRender();return true;}
  function bimHubClose(){A3D_HUB.open=false;bimHubRender();}
  function bimHubSet(k,v){
    var H=bimHubState(),c;
    if(k==='token'){A3D_HUB.token=String(v||'').trim();return true;}
    if(k!=='owner'&&k!=='repo'&&k!=='branch')return false;
    c=JSON.parse(JSON.stringify(H));c[k]=String(v||'').trim();
    c=bimHubClean(c);
    if(c[k]!==String(v||'').trim()&&!(k==='branch'&&!v)){bimHubSay('Not a valid '+k+': '+v);return false;}
    /* another repository or branch: the last sync no longer applies */
    if(c.owner!==H.owner||c.repo!==H.repo||c.branch!==H.branch){c.sha='';c.manifest=null;}
    A3D.hub=c;saveSoon();bimHubRender();
    return true;
  }
  function bimHubWire(){
    if(A3D_HUB.wired)return;
    A3D_HUB.wired=true;
    document.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('#a3d-hub [data-hubact]'):null,a,i;
      if(!b)return;
      a=b.getAttribute('data-hubact');i=a.indexOf(':');
      if(a==='close')bimHubClose();
      else if(a==='push')bimHubPush();
      else if(a==='pull')bimHubPull();
      else if(a==='apply')bimHubApply();
      else if(a==='cancel')bimHubCancel();
      else if(a.slice(0,i)==='keep')bimHubChoose(+a.slice(i+1),'ours');
      else if(a.slice(0,i)==='take')bimHubChoose(+a.slice(i+1),'theirs');
      else if(a.slice(0,i)==='remove'||a.slice(0,i)==='restore')bimHubFix(a.slice(i+1),a.slice(0,i));
    });
    document.addEventListener('change',function(ev){
      var t=ev.target,k=t&&t.getAttribute?t.getAttribute('data-hub'):null;
      if(!k||!t.closest('#a3d-hub'))return;
      bimHubSet(k,t.value);
    });
  }
export {
  A3D_HUB, bimHubApply, bimHubChoose, bimHubClean, bimHubClose, bimHubFix, bimHubOpen, bimHubPull, bimHubPush,
  bimHubResolved, bimHubSet, bimHubState
};
