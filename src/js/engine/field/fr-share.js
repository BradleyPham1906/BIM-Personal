import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimFmtStation } from '../site/alignment-profile.js';
import { bimTriggerDownload } from '../annotation/annotation-pick.js';
import { A3D_PERSIST, bimFileStem } from '../io/project-file.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimUtf8, bimZipStore } from '../io/export-set.js';
import { paint } from '../map/terrain-3d.js';
import { A3D_REV, saveSoon } from '../core/objects-save.js';
import { bimIdbPutMany } from '../core/idb-store.js';
import { frClean, frCopy, frFit, frItemsShown, frMerge, frNow } from './fr-model.js';
import { frBcfFiles, frBcfItems, frBcfRead } from './fr-bcf.js';
import { FR_ZIP_MAX, frUnzip } from './fr-zip.js';
import { frByGuid, frObjCentre } from './fr-pins.js';
import {
  A3D_FR, frChange, frData, frImageHashes, frMe, frPanelOpen, frPanelRender, frWhen
} from './fr-panel.js';
import { frCsvDownload, frToday } from './fr-day.js';
import { A3D_BIMG, bimBimgHash, bimBimgKeep, bimBimgLoad, bimBimgOk } from '../sheets/board-images.js';
import { cvH, cvW } from '../ui/canvas-size.js';

  /* ================= __acad3dV363: the report sent and received (D1, D2, D3, D11) =================
     D1: the report leaves as a file the person sends (the share sheet: Mail, Messages, Files, AirDrop), downloaded where
     a browser has no share sheet; nothing is uploaded. WebKit lets share() run only within 5 seconds of the tap
     (docs/research/research-field-report/teammates.md F5), so the zip is made while the Send page is open, before the
     tap. D2: a BCF 2.1 zip with the sidecar (fr-bcf.js). D3: a report received is merged by its records' ids
     (fr-model.js frMerge); any BCF file is read, 2.1 or 3.0, from this app or another. D11: the Home Screen and the
     browser's persistent storage, with the warning that a Safari tab's reports do not carry over. */
  var A3D_FRSH={persisted:null,asked:false};
  function frStandalone(){
    try{return window.navigator.standalone===true||!!(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches);}catch(eS){return false;}
  }
  function frAspect(){var w=cvW(),h=cvH();return w>0&&h>0?w/h:1.333;}
  function frMb(n){return n<1048576?Math.max(1,Math.round(n/1024))+' kB':(n/1048576).toFixed(1)+' MB';}
  function frDataUrlBytes(d){
    var m=/^data:[^;,]+;base64,(.*)$/.exec(d),b=atob(m?m[1]:''),u=new Uint8Array(b.length),i;
    for(i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
    return u;
  }
  function frBytesB64(u){var s='',i;for(i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);}
  function frPersistAsk(){
    try{
      if(!navigator.storage||typeof navigator.storage.persisted!=='function'){A3D_FRSH.persisted=false;return;}
      navigator.storage.persisted().then(function(p){
        if(p||A3D_FRSH.asked)return p;
        A3D_FRSH.asked=true;
        return navigator.storage.persist();
      }).then(function(g){A3D_FRSH.persisted=!!g;if(A3D_FR.open&&A3D_FR.view==='share')frPanelRender();},function(eQ){console.warn('[Field] The browser could not be asked to keep the storage',eQ);});
    }catch(eP){console.warn('[Field] The browser could not be asked to keep the storage',eP);}
  }
  function frShareHtml(){
    var Z=A3D_FR.zip,R=frData(),h='',fld={title:'title',kind:'kind',status:'status',priority:'priority',assignee:'assigned to',due:'due date',desc:'description',
      pin:'pin',elem:'bridge element',del:'deleted',sign:'signature',temps:'temperatures',P:'load',w:'load',fix:'support'};
    if(!frStandalone())h+='<div class="a3d-frp-hint"><b>On an iPad or iPhone, add the app to the Home Screen before the first report</b> (Safari, Share, Add to Home Screen). '+
      'Safari clears a site\'s storage after seven days of use without a visit; the Home Screen app is spared that, but it keeps its own storage, apart from Safari\'s, '+
      'so reports kept in a Safari tab do not appear in it: send them, or save the project as a file, first.</div>';
    h+='<div class="a3d-fop-bar">Storage: <span>'+(A3D_FRSH.persisted===true||A3D_PERSIST.granted===true?'kept until you delete it':A3D_FRSH.persisted===false?'the browser may clear it':'not asked yet')+
      '</span>'+(A3D_FRSH.persisted===true?'':'<button type="button" data-fract="persist">Ask the browser to keep it</button>')+'</div>'+
      '<div class="a3d-pfm-sec">Send</div><div class="a3d-fop-bar"><button type="button" class="pri" data-fract="send"'+(Z?'':' disabled')+'>Send the report</button>'+
      '<button type="button" data-fract="download"'+(Z?'':' disabled')+'>Download it</button><span>'+
      (Z?Z.items+' item'+(Z.items===1?'':'s')+', '+Z.imgs+' image'+(Z.imgs===1?'':'s')+', '+frMb(Z.bytes.length)+' &middot; '+bimEsc(Z.name):A3D_FR.prepErr?bimEsc(A3D_FR.prepErr):'Making the file ready...')+'</span></div>'+
      '<div class="a3d-fop-note">A BCF 2.1 file: any BCF tool opens its items, pins, comments and photos; this app also reads its daily reports, site edits and results. It goes only where you send it.</div>'+
      '<div class="a3d-pfm-sec">Receive</div><div class="a3d-fop-bar"><label class="a3d-frp-file">Receive a report<input type="file" data-frrecv></label>'+
      '<span>a BCF file (.bcfzip or .bcf) from this app or another; what is in both is merged by its ids</span></div>';
    if(R.merge){
      h+='<div class="a3d-pfm-sec">Last received</div><div class="a3d-fop-note">'+bimEsc(R.merge.from||'A report')+', '+frWhen(R.merge.at)+': '+R.merge.added+' new, '+R.merge.changed+' changed. '+
        (R.merge.conflicts.length?R.merge.conflicts.length+' field'+(R.merge.conflicts.length===1?' was':'s were')+' changed on both sides, each without seeing the other: the later change was kept, and the other is listed here.':
          'Nothing was changed on both sides at once.')+'</div>';
      if(R.merge.conflicts.length)h+='<ol class="a3d-fop-list">'+R.merge.conflicts.map(function(c){
        return '<li>'+bimEsc(c.label)+', '+bimEsc(fld[c.field]||c.field)+': kept <b>'+bimEsc(c.kept)+'</b>'+(c.keptBy?' ('+bimEsc(c.keptBy)+')':'')+
          '; not kept: '+bimEsc(c.lost)+(c.lostBy?' ('+bimEsc(c.lostBy)+', '+frWhen(c.lostAt)+')':'')+'</li>';}).join('')+'</ol>';
      h+='<div class="a3d-fop-bar"><button type="button" data-fract="clearmerge">Clear this list</button></div>';
    }
    h+='<div class="a3d-pfm-sec">For the agency</div><div class="a3d-fop-bar"><button type="button" data-fract="csvall">Export the items (CSV)</button>'+
      '<span>with each item\'s station and SNBI condition states; a daily report exports from its own page</span></div>';
    return h;
  }
  /* ---- send: the zip, made before the tap ---- */
  function frZipKey(){return A3D_REV+'|'+frMe()+'|'+(A3D.bimModel?A3D.bimModel.rev:0);}
  function frZipBuild(key){
    var R=frData(),send=frCopy(R),imgs={},B=A3D.bimModel,m,files,n=0,stem=bimFileStem();
    send.merge=null;
    frImageHashes(R).forEach(function(h){var d=A3D_BIMG.data[h];if(d)imgs[h]={b:frDataUrlBytes(d),ext:/^data:image\/png/.test(d)?'png':'jpg'};});
    m=B&&typeof B.ifc==='string'?/IFCPROJECT\s*\(\s*'([0-9A-Za-z_$]{22})'/i.exec(B.ifc.slice(0,4000000)):null;
    files=frBcfFiles(send,{name:stem,ifcName:B?String(B.name||'building').replace(/\.ifc$/i,'')+'.ifc':'',ifcProject:m?m[1]:'',aspect:frAspect(),
      fmtSta:bimFmtStation,imgs:imgs,sent:frNow(),by:frMe()});
    files.forEach(function(f){if(f.bytes)n++;});
    return {key:key,bytes:bimZipStore(files.map(function(f){return {name:f.name,bytes:f.bytes||bimUtf8(f.text)};}),new Date()),
      name:stem+'-field-report-'+frToday()+'.bcfzip',items:frItemsShown(R).length,imgs:n};
  }
  function frZipPrepare(){
    var key=frZipKey(),hs;
    if((A3D_FR.zip&&A3D_FR.zip.key===key)||A3D_FR.prepKey===key)return;
    A3D_FR.prepKey=key;A3D_FR.prepErr='';
    hs=frImageHashes(frData());
    bimBimgLoad(hs,function(){
      if(A3D_FR.prepKey!==key)return;
      try{A3D_FR.zip=frZipBuild(key);}
      catch(eZ){A3D_FR.zip=null;A3D_FR.prepErr='The file could not be made: '+(eZ&&eZ.message?eZ.message:eZ);console.warn('[Field] The report file could not be made',eZ);}
      A3D_FR.prepKey='';
      if(A3D_FR.open&&A3D_FR.view==='share')frPanelRender();
    });
  }
  function frDownload(){
    var Z=A3D_FR.zip;
    if(!Z){a3dToast('The file is not ready yet');frZipPrepare();return false;}
    bimTriggerDownload(Z.bytes,Z.name,'application/zip');
    a3dToast('Saved '+Z.name);
    return true;
  }
  function frSend(){
    var Z=A3D_FR.zip,f=null;
    if(!Z||Z.key!==frZipKey()){a3dToast('The file is being made ready: tap Send again in a moment');frZipPrepare();return false;}
    try{f=new File([Z.bytes],Z.name,{type:'application/zip'});}catch(eF){f=null;}
    if(f&&navigator.share&&navigator.canShare&&navigator.canShare({files:[f]})){
      navigator.share({files:[f],title:Z.name}).then(function(){a3dToast('Sent '+Z.name);},function(e){
        if(e&&e.name==='AbortError')return;
        console.warn('[Field] The share sheet did not take the file; it is downloaded instead',e);
        frDownload();
      });
      return true;
    }
    return frDownload();
  }
  /* ---- receive ---- */
  function frRecvFail(msg){console.warn('[Field] '+msg);a3dToast(msg);return false;}
  function frSniff(u){
    if(u.length>8&&u[0]===0x89&&u[1]===0x50&&u[2]===0x4e&&u[3]===0x47)return 'image/png';
    if(u.length>3&&u[0]===0xff&&u[1]===0xd8&&u[2]===0xff)return 'image/jpeg';
    return '';
  }
  /* an image too large to keep, scaled to 2048 px as a JPEG (D10) */
  function frShrink(u,mime){
    return new Promise(function(res){
      var url=URL.createObjectURL(new Blob([u],{type:mime})),im=new Image();
      im.onload=function(){
        var s=frFit(im.naturalWidth||1,im.naturalHeight||1,2048),c=document.createElement('canvas'),d;
        c.width=s[0];c.height=s[1];c.getContext('2d').drawImage(im,0,0,s[0],s[1]);URL.revokeObjectURL(url);
        d=c.toDataURL('image/jpeg',0.8);res(bimBimgOk(d)?{d:d,w:s[0],hgt:s[1]}:null);
      };
      im.onerror=function(){URL.revokeObjectURL(url);res(null);};
      im.src=url;
    });
  }
  /* every image of the zip, kept by its hash: {byPath: {path: {h, w, hgt}}, byHash: {h: data URL}} */
  function frRecvImages(entries){
    var out={byPath:{},byHash:{}},chain=Promise.resolve(),name;
    var one=function(path){
      chain=chain.then(function(){
        var u=entries[path],mime=frSniff(u),d;
        if(!mime)return null;
        d='data:'+mime+';base64,'+frBytesB64(u);
        return (bimBimgOk(d)?Promise.resolve({d:d,w:1,hgt:1}):frShrink(u,mime)).then(function(x){
          var h;
          if(!x)return;
          h=bimBimgHash(x.d);out.byHash[h]=x.d;out.byPath[path]={h:h,w:x.w,hgt:x.hgt};
        });
      });
    };
    for(name in entries)if(entries.hasOwnProperty(name)&&/\.(png|jpe?g)$/i.test(name))one(name);
    return chain.then(function(){return out;});
  }
  /* a teammate's or another tool's items: a pin that names only its element is put on the element's centre */
  function frRecvForeign(read,imgs){
    var items=frBcfItems(read,frAspect(),function(p){return imgs.byPath[p]||null;}),G=frByGuid();
    items.forEach(function(it){
      var p=it.pin,o;
      if(!p)return;
      if(!p.at){o=p.guid?G[p.guid]:null;p.at=o?frObjCentre(o):null;}
      if(!p.at)it.pin=null;
    });
    return frClean({pid:'',items:items});
  }
  function frReceiveBytes(u,name){
    if(!(u.length>4&&u[0]===0x50&&u[1]===0x4b))return frRecvFail(name+' is not a BCF file (a BCF file is a zip)');
    var want=function(n){return /(^|\/)(bcf\.version|markup\.bcf|field-report\.json)$/i.test(n)||/\.(bcfv|png|jpe?g)$/i.test(n);};
    frUnzip(u,want).then(function(z){
      var read=frBcfRead(z.entries);
      if(!read.sidecar&&!read.topics.length)throw new Error('it holds no BCF topics');
      return frRecvImages(z.entries).then(function(imgs){return {read:read,imgs:imgs,skipped:z.skipped};});
    }).then(function(x){
      var theirs=x.read.sidecar?frClean(x.read.sidecar.report):frRecvForeign(x.read,x.imgs),res,puts={},n=0,cf;
      frImageHashes(theirs).forEach(function(h){if(x.imgs.byHash[h]){bimBimgKeep(h,x.imgs.byHash[h]);puts['img:'+h]={data:x.imgs.byHash[h],saved:Date.now(),v:1};n++;}});
      if(n)bimIdbPutMany(puts,function(err){if(err)console.warn('[Field] The received images could not be kept in the browser\'s database',err);});
      pushUndo();
      res=frMerge(frData(),theirs,name);
      A3D.freport=res.rec;
      A3D_FR.zip=null;A3D_FR.view='share';
      saveSoon();
      try{paint();}catch(eP){console.warn('[Field] The view could not be drawn again',eP);}
      if(!A3D_FR.open)frPanelOpen();else frPanelRender();
      cf=res.conflicts.length;
      a3dToast(name+': '+res.items.added+' new item'+(res.items.added===1?'':'s')+', '+res.items.changed+' changed'+(cf?', '+cf+' change'+(cf===1?'':'s')+' made on both sides listed':'')+
        (x.read.warn.length+x.skipped.length?'; '+(x.read.warn.length+x.skipped.length)+' part'+(x.read.warn.length+x.skipped.length===1?'':'s')+' could not be read':''));
      if(x.read.warn.length||x.skipped.length)console.warn('[Field] Parts of '+name+' were not read',x.read.warn.concat(x.skipped));
    })['catch'](function(e){frRecvFail(name+' could not be read: '+(e&&e.message?e.message:e));});
    return true;
  }
  function frReceiveFile(file){
    if(!file)return false;
    if(file.size>FR_ZIP_MAX.total)return frRecvFail(file.name+' is over 256 MB, larger than a report');
    var rd=new FileReader();
    rd.onload=function(){frReceiveBytes(new Uint8Array(rd.result),file.name||'The report');};
    rd.onerror=function(){frRecvFail((file.name||'The file')+' could not be read');};
    rd.readAsArrayBuffer(file);
    return true;
  }
  function frShareAct(a){
    if(a==='send'){frSend();return true;}
    if(a==='download'){frDownload();return true;}
    if(a==='persist'){frPersistAsk();return true;}
    if(a==='csvall'){frCsvDownload('');return true;}
    if(a==='clearmerge'){frChange(function(R){R.merge=null;});return true;}
    return false;
  }
  function frShareChange(t){
    if(!t.hasAttribute('data-frrecv'))return false;
    if(t.files&&t.files[0])frReceiveFile(t.files[0]);
    t.value='';
    return true;
  }
export {
  frBytesB64, frDataUrlBytes, frReceiveBytes, frReceiveFile, frShareAct, frShareChange, frShareHtml,
  frZipBuild, frZipKey, frZipPrepare
};
