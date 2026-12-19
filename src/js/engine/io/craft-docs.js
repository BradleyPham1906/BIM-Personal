import { A3D, A3D_DOCS } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimFileStem } from './project-file.js';
import { A3D_CCA, civilCraftAppLoad, civilCraftAppSig, civilCraftAppXml } from '../civil/civilcraft-app.js';
import {
  A3D_KCA, cadCraftAppBase, cadCraftAppCad, cadCraftAppDxf, cadCraftAppLoad
} from '../cad/cadcraft-app.js';
import { A3D_PCA, partCraftAppLoad, partCraftAppPartStl, partCraftAppSig } from '../parts/partcraft-app.js';
import { A3D_TCA, takeoffCraftAppLoad } from '../takeoff/takeoffcraft-app.js';
import { A3D_MCA, markupCraftAppLoad } from '../markup/markupcraft-app.js';
import { A3D_MDC, modelCraftAppLoad } from '../model/modelcraft-app.js';
import { A3D_DTC, detailCraftAppLoad } from '../detail/detailcraft-app.js';
import { save3d } from '../core/objects-save.js';
import { bimIdbGet, bimIdbPut, bimIdbPutMany } from '../core/idb-store.js';
import { bimBimgHash } from '../sheets/board-images.js';

/* __acad3dV345: one project file. Each sister app's own document (Civil, CAD, Parts, Takeoff, Markup, Model, Detail)
   is kept with the project: its own Save is collected when its tab is left, kept once by its hash in the browser's
   database (craft:<hash>, as the boards' images are), named in the project record's crafts field with the links that
   tie it to our model, and written into the project file. When the app's frame is ready, its document goes back in
   through the app's own Open. docs/research/research-one-project-file.md. */
var A3D_CRAFTDOC={data:{},missing:{},loaded:{},busy:{}};
/* the seven apps: their ribbon id, page global, state, what their own Save is, and the links kept with the project */
var CRAFT_DOCS=[
  {id:'civil',app:'civilcraft',st:function(){return A3D_CCA;},save:'civil',links:['groundSig','sent'],load:function(){civilCraftAppLoad();},
    rebase:function(){var D=A3D_CCA;return civilCraftAppXml().then(function(x){D.civSig=civilCraftAppSig(x);},function(){return null;});}},
  {id:'cad',app:'cadcraft',st:function(){return A3D_KCA;},save:'keys',links:['modelSig','sent'],load:function(){cadCraftAppLoad();},
    rebase:function(){var D=A3D_KCA,c=cadCraftAppCad();return cadCraftAppDxf().then(function(t){D.base=cadCraftAppBase(t);D.cadVer=c?c.version:-1;},function(){D.cadVer=c?c.version:-1;});}},
  {id:'parts',app:'partcraft',st:function(){return A3D_PCA;},save:'keys',links:['sentIds','selSig','sent'],load:function(){partCraftAppLoad();},
    rebase:function(){A3D_PCA.partSig=partCraftAppSig(partCraftAppPartStl());return Promise.resolve(null);}},
  {id:'takeoff',app:'takeoffcraft',st:function(){return A3D_TCA;},save:'takeoff',links:['sent','project'],load:function(){takeoffCraftAppLoad();},rebase:null},
  {id:'markup',app:'markupcraft',st:function(){return A3D_MCA;},save:'markup',links:['sent'],load:function(){markupCraftAppLoad();},rebase:null},
  {id:'model',app:'modelcraft',st:function(){return A3D_MDC;},save:'keys',links:['sentIds','selSig','modelSig','sent'],load:function(){modelCraftAppLoad();},rebase:null},
  {id:'detail',app:'detailcraft',st:function(){return A3D_DTC;},save:'keys',links:['map','sent'],load:function(){detailCraftAppLoad();},rebase:null}
];
function bimCraftDocEntry(id){for(var i=0;i<CRAFT_DOCS.length;i++)if(CRAFT_DOCS[i].id===id)return CRAFT_DOCS[i];return null;}
/* ---- the record (pure): {v:1, apps:{<id>:{files:[{h,name,n}],at}}, links:{<id>:{...}}} ---- */
function bimCraftsValid(c){
  var id,a,i,f;
  if(!c||typeof c!=='object'||c.v!==1||!c.apps||typeof c.apps!=='object'||!c.links||typeof c.links!=='object')return false;
  for(id in c.apps)if(c.apps.hasOwnProperty(id)){
    a=c.apps[id];
    if(!bimCraftDocEntry(id)||!a||!Array.isArray(a.files)||!a.files.length)return false;
    for(i=0;i<a.files.length;i++){f=a.files[i];if(!f||!/^h[0-9a-f]{16}$/.test(f.h)||typeof f.name!=='string'||!f.name)return false;}
  }
  for(id in c.links)if(c.links.hasOwnProperty(id)&&(!bimCraftDocEntry(id)||!c.links[id]||typeof c.links[id]!=='object'))return false;
  return true;
}
/* the links of one app: only its own keys, copied */
function bimCraftsLinks(id,st){
  var E=bimCraftDocEntry(id),out={},i,k;
  if(!E||!st)return out;
  for(i=0;i<E.links.length;i++){k=E.links[i];if(st[k]!==undefined&&st[k]!==null)out[k]=JSON.parse(JSON.stringify(st[k]));}
  return out;
}
/* a new record with one app's document and links; the old record is left as it was */
function bimCraftsPut(c,id,files,links,at){
  var o=bimCraftsValid(c)?JSON.parse(JSON.stringify(c)):{v:1,apps:{},links:{}};
  if(!bimCraftDocEntry(id))return o;
  if(files&&files.length)o.apps[id]={files:files.map(function(f){return {h:f.h,name:String(f.name),n:f.n|0};}),at:at||new Date().toISOString()};
  else delete o.apps[id];
  o.links[id]=links||{};
  return o;
}
function bimCraftsHashes(c){
  var out=[],id;
  if(!bimCraftsValid(c))return out;
  for(id in c.apps)if(c.apps.hasOwnProperty(id))c.apps[id].files.forEach(function(f){if(out.indexOf(f.h)<0)out.push(f.h);});
  return out;
}
/* the signature of an app's document: what the frame holds is compared with it */
function bimCraftsSig(c,id){
  var a=bimCraftsValid(c)&&c.apps[id];
  return a?a.files.map(function(f){return f.h;}).join(','):'';
}
/* ---- the documents, by hash, in memory and in the browser's database ---- */
function bimCraftDocKeep(b64){
  var h=bimBimgHash(b64);
  if(!A3D_CRAFTDOC.data[h]){
    A3D_CRAFTDOC.data[h]=b64;delete A3D_CRAFTDOC.missing[h];
    bimIdbPut('craft:'+h,{data:b64,saved:Date.now(),v:1},function(err){
      if(err){console.warn('[BIM] A sister app\'s document could not be kept in the browser\'s database',err);a3dToast('The browser would not keep this app\'s work with the project: save the project as a file to keep it.');}
    });
  }
  return h;
}
function bimCraftDocGet(h){
  if(A3D_CRAFTDOC.data[h])return Promise.resolve(A3D_CRAFTDOC.data[h]);
  return new Promise(function(res){
    bimIdbGet('craft:'+h,function(err,v){
      if(!err&&v&&typeof v.data==='string'&&bimBimgHash(v.data)===h){A3D_CRAFTDOC.data[h]=v.data;res(v.data);}
      else{A3D_CRAFTDOC.missing[h]=1;console.warn('[BIM] A sister app\'s document is not in this browser\'s database: '+h,err||'');res(null);}
    });
  });
}
/* the documents the project on screen names, read into memory so that Save can write them */
function bimCraftDocsLoad(){
  var hs=bimCraftsHashes(A3D.crafts).filter(function(h){return !A3D_CRAFTDOC.data[h]&&!A3D_CRAFTDOC.missing[h];});
  return Promise.all(hs.map(bimCraftDocGet));
}
/* for the project file: {hash: base64} of the documents the project names */
function bimCraftDocsForFile(){
  var hs=bimCraftsHashes(A3D.crafts),out={},lost=0;
  hs.forEach(function(h){if(A3D_CRAFTDOC.data[h])out[h]=A3D_CRAFTDOC.data[h];else lost++;});
  if(lost){console.warn('[BIM] '+lost+' sister app document(s) were not loaded and are not in the project file');a3dToast(lost+' sister app document'+(lost===1?' is':'s are')+' not in this browser and not in the file');}
  return hs.length?out:null;
}
/* from a project file: each document whose hash is right */
function bimCraftDocsFromFile(map){
  var puts={},n=0,h;
  if(!map||typeof map!=='object')return 0;
  for(h in map)if(map.hasOwnProperty(h)&&/^h[0-9a-f]{16}$/.test(h)&&typeof map[h]==='string'&&bimBimgHash(map[h])===h){
    A3D_CRAFTDOC.data[h]=map[h];delete A3D_CRAFTDOC.missing[h];puts['craft:'+h]={data:map[h],saved:Date.now(),v:1};n++;
  }
  if(n)bimIdbPutMany(puts,function(err){if(err)console.warn('[BIM] The project file\'s sister app documents could not be kept in the browser\'s database',err);});
  return n;
}
/* ---- the frame ---- */
function bimCraftDocWin(E){var D=E&&E.st(),w=null;try{w=D&&D.ready&&D.frame&&D.frame.contentWindow;}catch(e){w=null;}return w||null;}
/* each edition's core folder, where its host.js is: named by the edition (0.12.1 by its version, 0.13.0 by major.minor),
   so not worked out from the page's address; tools/upstream_update.py keeps these paths current */
var A3D_CRAFT_CORE={civilcraft:'apps/civilcraft/0.13/',cadcraft:'apps/cadcraft/0.15.1/',partcraft:'apps/partcraft/0.13/',takeoffcraft:'apps/takeoffcraft/0.13/',markupcraft:'apps/markupcraft/0.13/',modelcraft:'apps/modelcraft/0.13/',detailcraft:'apps/detailcraft/0.13/'};
function bimCraftDocHost(w,app){
  var core=A3D_CRAFT_CORE[app],url,imp;
  if(!core)return Promise.reject(new Error('the app\'s core folder is not known'));
  url=new w.URL('assets/'+core+'host.js',w.location.href).href;
  try{imp=new w.Function('u','return import(u)');}catch(eF){return Promise.reject(eF);}
  return imp(url).then(function(mod){return mod.getHost({app:app});});
}
function bimCraftDocB64(data){
  var blob;
  if(typeof data==='string')blob=new Blob([data],{type:'application/octet-stream'});
  else if(data&&typeof data.arrayBuffer==='function')return data.arrayBuffer().then(bimCraftDocB64);
  else if(data&&data.byteLength!=null)blob=new Blob([data.buffer&&data.byteOffset!=null?new Uint8Array(data.buffer,data.byteOffset,data.byteLength):data]);
  else return Promise.reject(new Error('the app saved nothing a file can hold'));
  return new Promise(function(res,rej){
    var r=new FileReader();
    r.onload=function(){var s=String(r.result||''),k=s.indexOf(',');res(k<0?'':s.slice(k+1));};
    r.onerror=function(){rej(r.error||new Error('the document could not be read'));};
    r.readAsDataURL(blob);
  });
}
/* the app's own Save, collected: what it hands its host (save, save as, download) and the links it downloads */
/* __acad3dV347c: with start, a control of the app's pressed in place of its Save (an export), and its one file caught */
function bimCraftDocCapture(id,start){
  var E=bimCraftDocEntry(id),w=bimCraftDocWin(E);
  if(!w)return Promise.resolve(null);
  return bimCraftDocHost(w,E.app).then(function(H){
    var got=[],pend=[],F=H.control&&H.control.files,o1=F&&F.takeSave,o2=H.download,doc=w.document,p=w[E.app],
      cat=function(ev){var t=ev.target;if(t&&t.tagName==='A'&&t.hasAttribute('download')&&/^blob:/.test(t.href)){ev.preventDefault();var nm=t.getAttribute('download');pend.push(w.fetch(t.href).then(function(r){return r.blob();}).then(function(b){got.push({data:b,name:nm});}));}},
      done=function(){if(F)F.takeSave=o1;H.download=o2;doc.removeEventListener('click',cat,true);};
    if(F)F.takeSave=function(data,name){got.push({data:data,name:name});return Promise.resolve({ok:true,how:'written',name:name,path:null});};
    H.download=function(data,name){got.push({data:data,name:name});};
    doc.addEventListener('click',cat,true);
    return new Promise(function(res){
      var t0=Date.now(),go;
      try{
        if(start)start(w,doc,p);
        else if(E.save==='civil')got.push({data:JSON.stringify(p.project.toJSON()),name:(bimFileStem()||'site')+'.civilcraft.json'});
        else if(E.save==='markup'){if(p.files&&p.files.length)p.saveFiles('all');}
        else{
          if(E.save==='takeoff')(p.files||[]).forEach(function(f){if(f&&f.bytes&&f.name)got.push({data:f.bytes,name:f.name});});
          doc.dispatchEvent(new w.KeyboardEvent('keydown',{key:'s',code:'KeyS',ctrlKey:true,bubbles:true,cancelable:true}));
        }
      }catch(eS){console.warn('[BIM] '+id+': its own Save could not be started',eS);}
      if(!start&&E.save==='markup'&&!(p.files&&p.files.length)){res();return;}
      go=function(){
        var want=start?1:E.save==='takeoff'?(p.files||[]).length+1:E.save==='markup'?p.files.length:1;
        if(got.length+pend.length>=want||Date.now()-t0>12000)setTimeout(res,250);else setTimeout(go,100);
      };
      go();
    }).then(function(){return Promise.all(pend);}).then(function(){done();return got;},function(e){done();throw e;});
  }).then(function(got){
    if(!got||!got.length)return null;
    return Promise.all(got.map(function(g){return bimCraftDocB64(g.data).then(function(b){return {name:String(g.name||'document'),b64:b};});}));
  });
}
/* the app's own Open, given the documents one at a time (Takeoff's drawings before its project, which names them) */
function bimCraftDocDeliver(id,files){
  var E=bimCraftDocEntry(id),w=bimCraftDocWin(E);
  if(!w)return Promise.resolve(false);
  return bimCraftDocHost(w,E.app).then(function(H){
    var i=0,next=function(){
      if(i>=files.length)return true;
      var f=files[i++],bin,u,j,file;
      if(f.bytes){u=new w.Uint8Array(f.bytes.length);u.set(f.bytes);}   /* __acad3dV347a: a file opened from the app */
      else{bin=atob(f.b64);u=new w.Uint8Array(bin.length);for(j=0;j<bin.length;j++)u[j]=bin.charCodeAt(j);}
      file=new w.File([u],f.name);
      var hf={id:'wbp'+Date.now()+i,name:f.name,size:u.length,lastModified:Date.now(),type:'',path:null,handle:null,writable:false,
        file:function(){return Promise.resolve(file);},bytes:function(){return Promise.resolve(u);},text:function(){return Promise.resolve(new w.TextDecoder().decode(u));}};
      return Promise.all((H.openHandlers||[]).map(function(fn){try{return Promise.resolve(fn([hf]))['catch'](function(){return null;});}catch(eH){return null;}})).then(next);
    };
    return next();
  });
}
/* __acad3dV347a: files opened in an app from ours ({name, bytes}), through its own Open */
function bimCraftDocOpenFiles(id,files){return bimCraftDocDeliver(id,files);}
/* ---- the modes' three moments ---- */
/* the frame is ready: the project's document goes in, the links come back, then the mode's own sync */
function bimCraftDocReady(id,then){
  var E=bimCraftDocEntry(id),c=A3D.crafts,a=bimCraftsValid(c)&&c.apps[id],doc=A3D_DOCS.active,D=E&&E.st(),L;
  A3D_CRAFTDOC.loaded[id]={doc:doc,sig:''};
  if(!a){if(then)then();return Promise.resolve(false);}
  A3D_CRAFTDOC.busy[id]=true;
  return Promise.all(a.files.map(function(f){return bimCraftDocGet(f.h).then(function(b){return b?{name:f.name,b64:b}:null;});})).then(function(list){
    if(list.some(function(x){return !x;}))throw new Error('its saved work is not in this browser');
    return bimCraftDocDeliver(id,list);
  }).then(function(){
    L=c.links&&c.links[id];
    if(L&&D)for(var k in L)if(L.hasOwnProperty(k)&&E.links.indexOf(k)>=0)D[k]=JSON.parse(JSON.stringify(L[k]));
    A3D_CRAFTDOC.loaded[id]={doc:doc,sig:bimCraftsSig(c,id)};
    return E.rebase?E.rebase():null;
  }).then(function(){
    A3D_CRAFTDOC.busy[id]=false;
    if(then)then();
    return true;
  },function(e){
    A3D_CRAFTDOC.busy[id]=false;
    A3D_CRAFTDOC.loaded[id]={doc:null,sig:''};   /* not kept back over the project's own, which this browser could not open */
    console.warn('[BIM] '+id+': the project\'s work there could not be opened',e);
    a3dToast('The project\'s work in this app could not be opened: '+(e&&e.message?e.message:e));
    if(then)then();
    return false;
  });
}
/* shown again: a frame that holds another project's work is loaded afresh (the project's own comes in when it is ready) */
function bimCraftDocStale(id){
  var E=bimCraftDocEntry(id),D=E&&E.st(),L=A3D_CRAFTDOC.loaded[id];
  if(!D||!D.ready||!L||L.doc===A3D_DOCS.active)return false;
  E.load();
  return true;
}
/* __acad3dV351: an app's frame that holds this project's work, ready and not being restored or kept: its sync may run
   while its tab is not shown (hub/hub-live.js), never into another project's work */
function bimCraftDocLive(id){
  var E=bimCraftDocEntry(id),D=E&&E.st(),L=A3D_CRAFTDOC.loaded[id];
  return !!(D&&D.ready&&!A3D_CRAFTDOC.busy[id]&&L&&L.doc===A3D_DOCS.active);
}
/* left: once the mode's own sync is done, the app's Save is kept with the project */
function bimCraftDocLeave(id,after){
  var E=bimCraftDocEntry(id),doc=A3D_DOCS.active,L=A3D_CRAFTDOC.loaded[id];
  if(!E||!E.st().ready||A3D_CRAFTDOC.busy[id]||!L||L.doc!==doc)return Promise.resolve(false);
  A3D_CRAFTDOC.busy[id]=true;
  return Promise.resolve(after)['catch'](function(){return null;}).then(function(){return bimCraftDocCapture(id);}).then(function(files){
    A3D_CRAFTDOC.busy[id]=false;
    if(!files||A3D_DOCS.active!==doc)return false;
    var kept=files.map(function(f){return {h:bimCraftDocKeep(f.b64),name:f.name,n:Math.floor(f.b64.length*3/4)};}),
      next=bimCraftsPut(A3D.crafts,id,kept,bimCraftsLinks(id,E.st()));
    if(bimCraftsSig(next,id)===bimCraftsSig(A3D.crafts,id)&&JSON.stringify(next.links[id])===JSON.stringify((A3D.crafts&&A3D.crafts.links&&A3D.crafts.links[id])||null))return false;
    A3D.crafts=next;
    A3D_CRAFTDOC.loaded[id]={doc:doc,sig:bimCraftsSig(next,id)};
    save3d();
    return true;
  },function(e){
    A3D_CRAFTDOC.busy[id]=false;
    console.warn('[BIM] '+id+': its work could not be kept with the project',e);
    a3dToast('This app\'s work could not be kept with the project: '+(e&&e.message?e.message:e));
    return false;
  });
}
/* Save with an app's tab open: its work is collected first (at most a few seconds, so the save keeps its gesture) */
function bimCraftDocFlush(){
  var open=CRAFT_DOCS.filter(function(E){var D=E.st();return D&&D.open&&D.ready;});
  if(!open.length)return Promise.resolve(0);
  return Promise.race([Promise.all(open.map(function(E){return bimCraftDocLeave(E.id,null);})),new Promise(function(r){setTimeout(r,4000);})]).then(function(){return open.length;});
}
try{window.addEventListener('a3ddocs',function(){bimCraftDocsLoad();CRAFT_DOCS.forEach(function(E){var D=E.st();if(D&&D.open)bimCraftDocStale(E.id);});});setTimeout(bimCraftDocsLoad,0);}catch(eW){console.warn('[BIM] The sister apps\' documents will not follow the projects',eW);}
export {
  A3D_CRAFTDOC, CRAFT_DOCS, bimCraftDocCapture, bimCraftDocEntry, bimCraftDocFlush, bimCraftDocGet,
  bimCraftDocLeave, bimCraftDocLive, bimCraftDocOpenFiles, bimCraftDocReady, bimCraftDocStale, bimCraftDocWin,
  bimCraftDocsForFile, bimCraftDocsFromFile, bimCraftsValid
};
