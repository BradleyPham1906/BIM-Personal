import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimTriggerDownload } from '../annotation/annotation-pick.js';
import { bimFileStem } from './project-file.js';
import { bimBuildDXF } from './export-mappings.js';
import { bimExportDWG } from './dwg-io.js';
import { bimOcctIsSolid } from '../solids/occt-adapter.js';
import { bimOcctExportStep } from '../solids/occt-tools.js';
import { bimCraftAppIfcText } from '../bim/bimcraft-app.js';
import {
  A3D_CRAFTDOC, bimCraftDocCapture, bimCraftDocEntry, bimCraftDocGet, bimCraftDocWin
} from './craft-docs.js';
import { bimShellSetTab } from '../ui/tool-palette.js';
import { bimProjectLabel } from '../ui/project-tabs.js';
import { bimPresSeq } from '../sheets/boards.js';
import { bimPpBytes } from '../sheets/plan-print.js';
import { bimMkAll } from '../sheets/page-markup-panel.js';
import { bimPsBytes } from '../sheets/pdf-set.js';
import { bimMbZip } from '../sheets/markup-bcf.js';
import { hubCraftApi } from '../hub/hub.js';
import { hubCraftOf, hubCraftToolSel } from '../hub/craft-search.js';

/* __acad3dV347c: one export set. The project's files for others, in one zip: PDF, DWG, DXF, IFC, BCF, XLSX and STEP, each
   written by the app that owns it. The app writes our plan (PDF, DXF, and DWG through cc-dwg, CadCraft's own library),
   the building's IFC (as BimCraft wrote it) and our solids' STEP (OpenCASCADE). Each sister app writes its own through its
   own export: CAD's drawing, Takeoff's estimate as XLSX, Detail's steel
   as IFC, Parts' part as STEP. A file that cannot be written now says why, and the zip's README.txt says who wrote each
   file and what was left out. docs/research/research-export-set.md. */

/* each file of the set: its format, what it is, who writes it, and how (the app's own writer; a sister app's Save; or a
   control of its own pressed, sel, with the app's own question answered, answer, and what it needs checked first, none) */
var BIM_XSET=[
  {id:'pdf-plan',fmt:'PDF',what:'Our plan',by:'app'},
  {id:'pdf-sheets',fmt:'PDF',what:'The sheets, with their markups',by:'app'},   /* __acad3dV426: Present's own, as its Export PDF writes them */
  {id:'pdf-markup',fmt:'PDF',what:'The PDFs kept from the Markup tab',by:'markup',kept:true},
  {id:'dwg-plan',fmt:'DWG',what:'Our plan',by:'app'},
  {id:'dwg-cad',fmt:'DWG',what:'The drawing made in CAD',by:'cad',how:'save'},
  {id:'dxf-plan',fmt:'DXF',what:'Our plan',by:'app'},
  {id:'ifc-building',fmt:'IFC',what:'The building',by:'bim'},
  {id:'ifc-steel',fmt:'IFC',what:'The steel',by:'detail',sel:['detail','act:ifc'],answer:'.dc-dlg-foot button[data-key="IFC4"]'},   /* its schema: IFC4, its own default */
  {id:'bcf-markup',fmt:'BCF',what:'The markups, as issues',by:'app'},
  {id:'xlsx-takeoff',fmt:'XLSX',what:'The estimate',by:'takeoff',sel:['takeoff','act:export-xlsx']},
  {id:'step-part',fmt:'STEP',what:'The part',by:'parts',sel:['parts','cmd:export-step']},
  {id:'step-solids',fmt:'STEP',what:'Our solids',by:'app'}
];
var BIM_XSET_BY={app:'the app',bim:'BIM (BimCraft)',cad:'CAD (CadCraft)',markup:'the Markup tab that was (MarkupCraft)',takeoff:'Takeoff (TakeoffCraft)',
  parts:'Parts (PartCraft)',detail:'Detail (DetailCraft)'};

/* ---- pure (tests/unit/export-set.test.mjs) ---- */
var BIM_CRC=null;
function bimCrc32(u){
  var c,i,k;
  if(!BIM_CRC){BIM_CRC=[];for(i=0;i<256;i++){c=i;for(k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;BIM_CRC.push(c>>>0);}}
  c=0xFFFFFFFF;
  for(i=0;i<u.length;i++)c=BIM_CRC[(c^u[i])&255]^(c>>>8);
  return (c^0xFFFFFFFF)>>>0;
}
function bimUtf8(s){
  if(typeof TextEncoder!=='undefined')return new TextEncoder().encode(s);
  var b=unescape(encodeURIComponent(s)),u=new Uint8Array(b.length),i;for(i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;
}
/* a zip of the files as they are (stored, the formats are compressed or small already): [{name, bytes}] -> Uint8Array */
function bimZipStore(files,when){
  var d=when||new Date(),tm=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),
    dt=((Math.max(1980,d.getFullYear())-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate(),
    parts=[],cen=[],off=0,i,size=0;
  var le=function(a,v,n){for(var j=0;j<n;j++)a.push((v>>>(8*j))&255);};
  for(i=0;i<files.length;i++){
    var f=files[i],nm=bimUtf8(f.name),b=f.bytes,crc=bimCrc32(b),h=[];
    le(h,0x04034b50,4);le(h,20,2);le(h,0x0800,2);le(h,0,2);le(h,tm,2);le(h,dt,2);le(h,crc,4);le(h,b.length,4);le(h,b.length,4);le(h,nm.length,2);le(h,0,2);
    parts.push(new Uint8Array(h),nm,b);
    var c=[];
    le(c,0x02014b50,4);le(c,20,2);le(c,20,2);le(c,0x0800,2);le(c,0,2);le(c,tm,2);le(c,dt,2);le(c,crc,4);le(c,b.length,4);le(c,b.length,4);
    le(c,nm.length,2);le(c,0,2);le(c,0,2);le(c,0,2);le(c,0,2);le(c,0,4);le(c,off,4);
    cen.push(new Uint8Array(c),nm);
    off+=h.length+nm.length+b.length;
  }
  var csz=0;cen.forEach(function(x){csz+=x.length;});
  var e=[];le(e,0x06054b50,4);le(e,0,2);le(e,0,2);le(e,files.length,2);le(e,files.length,2);le(e,csz,4);le(e,off,4);le(e,0,2);
  parts=parts.concat(cen,[new Uint8Array(e)]);
  parts.forEach(function(x){size+=x.length;});
  var out=new Uint8Array(size),p=0;
  parts.forEach(function(x){out.set(x,p);p+=x.length;});
  return out;
}
/* where a file goes in the zip: a folder per format, one name used once */
function bimXsetPlace(fmt,name,used){
  var base=String(name||'file').replace(/[\\\/:*?"<>|\x00-\x1f]/g,'_'),n=fmt+'/'+base,k=2,dot=base.lastIndexOf('.');
  while(used[n.toLowerCase()]){n=fmt+'/'+(dot>0?base.slice(0,dot)+' ('+k+')'+base.slice(dot):base+' ('+k+')');k++;}
  used[n.toLowerCase()]=1;
  return n;
}
/* the README: what each file is and who wrote it, then what was left out and why */
function bimXsetReadme(stem,done,left,when){
  var L=['Export set of '+stem,'Made '+(when||new Date()).toISOString().slice(0,16).replace('T',' ')+' by World BIM Platform.','','Files, each written by the app that owns it:'];
  done.forEach(function(d){L.push('  '+d.path+'  -  '+d.what+', by '+(BIM_XSET_BY[d.by]||d.by));});
  if(left.length){L.push('','Not in this set:');left.forEach(function(d){L.push('  '+d.fmt+'  '+d.what+': '+d.why);});}
  return L.join('\r\n')+'\r\n';
}

/* ---- live ---- */
function bimXsetRow(id){var i;for(i=0;i<BIM_XSET.length;i++)if(BIM_XSET[i].id===id)return BIM_XSET[i];return null;}
function bimXsetKept(id){var c=A3D.crafts,a=c&&c.apps&&c.apps[id];return a&&a.files&&a.files.length?a.files:null;}
function bimXsetFootprint(){try{var s=bimBuildDXF().stats;return !!(s.lwpolyline||s.line||s.text);}catch(e){return false;}}
/* why a file cannot be written now, or '' */
function bimXsetOff(r){
  if(r.by==='app'){
    if((r.id==='dwg-plan'||r.id==='dxf-plan')&&!bimXsetFootprint())return 'nothing in the model has a 2D footprint';
    if(r.id==='pdf-sheets'&&!bimPresSeq().length)return 'no sheets yet: Present makes them';
    if(r.id==='bcf-markup'&&!bimMkAll().length)return 'no markups on the sheets';
    if(r.id==='step-solids'&&!A3D.objs.some(bimOcctIsSolid))return 'no solids made by the solid tools';
    return '';
  }
  if(r.by==='bim')return bimCraftAppIfcText()==null?'no building yet: draw it in the BIM mode':'';
  if(r.kept)return bimXsetKept(r.by)?'':'none in this project';
  var c=hubCraftOf(r.by),a=c&&hubCraftApi(c.block),E=bimCraftDocEntry(r.by),D=E&&E.st();
  if(!a)return 'not in this app';
  if(!a.url(window.location&&window.location.protocol,'x'))return a.name+' opens only when the app is served over the web, not from a file';
  if(!(D&&D.ready)&&!bimXsetKept(r.by))return a.name+' has no work in this project';
  return '';
}
function bimXsetB64(b64){var s=atob(b64),u=new Uint8Array(s.length),i;for(i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;}
function bimXsetBytes(d){
  if(d==null)return Promise.resolve(null);
  if(typeof d==='string')return Promise.resolve(bimUtf8(d));
  if(d&&typeof d.arrayBuffer==='function')return d.arrayBuffer().then(function(b){return new Uint8Array(b);});
  if(d&&d.byteLength!=null)return Promise.resolve(new Uint8Array(d.buffer||d,d.byteOffset||0,d.byteLength));
  return Promise.resolve(null);
}
/* the sister app on screen and ready (its tab opened if it was not), not busy with its document */
function bimXsetReady(id){
  var c=hubCraftOf(id),a=c&&hubCraftApi(c.block),t0=Date.now();
  if(!a)return Promise.reject(new Error('not in this app'));
  if(!a.st.open)bimShellSetTab(a.rail);
  return new Promise(function(res,rej){
    var go=function(){
      if(a.st.ready&&!A3D_CRAFTDOC.busy[id]){res(a);return;}
      if(a.st.st==='failed'){rej(new Error(a.name+' did not start'));return;}
      if(Date.now()-t0<90000)setTimeout(go,250);else rej(new Error(a.name+' did not open in time'));
    };
    go();
  });
}
/* one file of the set: [{name, bytes}] */
function bimXsetRun(r){
  var stem=bimFileStem()||'project';
  if(r.id==='pdf-plan')return bimXsetBytes(bimPpBytes(true)).then(function(b){return [{name:stem+'-plan.pdf',bytes:b}];});
  if(r.id==='pdf-sheets')return bimPsBytes(bimPresSeq(),bimProjectLabel()).then(function(q){return [{name:stem+'-sheets.pdf',bytes:q.u}];});
  if(r.id==='bcf-markup')return Promise.resolve([{name:stem+'-markups.bcf',bytes:bimMbZip(bimMkAll())}]);
  if(r.id==='dxf-plan')return bimXsetBytes(bimBuildDXF().text).then(function(b){return [{name:stem+'-plan.dxf',bytes:b}];});
  if(r.id==='dwg-plan')return bimExportDWG(undefined,true).then(function(w){if(!w)throw new Error('cc-dwg wrote nothing');return [{name:stem+'-plan.dwg',bytes:w.bytes}];});
  if(r.id==='ifc-building')return bimXsetBytes(bimCraftAppIfcText()).then(function(b){return [{name:stem+'.ifc',bytes:b}];});
  if(r.id==='step-solids')return Promise.resolve(bimOcctExportStep(true)).then(function(bl){if(!bl)throw new Error('the solid modeller wrote nothing');return bimXsetBytes(bl);}).then(function(b){return [{name:stem+'.step',bytes:b}];});
  var E=bimCraftDocEntry(r.by),D=E&&E.st();
  if(r.kept||(r.how==='save'&&!(D&&D.ready))){   /* the app's work as the project keeps it, without opening the app */
    return Promise.all(bimXsetKept(r.by).map(function(f){return bimCraftDocGet(f.h).then(function(b64){return b64?{name:f.name,bytes:bimXsetB64(b64)}:null;});}))
      .then(function(L){L=L.filter(Boolean);if(!L.length)throw new Error('its work is not in this browser\'s database');return L;});
  }
  return bimXsetReady(r.by).then(function(){
    var sel=r.sel&&(typeof r.sel==='string'?r.sel:hubCraftToolSel(r.sel[0],r.sel[1])),w=bimCraftDocWin(E),why=r.none&&w&&r.none(w[E.app]);
    if(why)throw new Error(why);
    return bimCraftDocCapture(r.by,sel?function(w,doc){
      var b=doc.querySelector(sel),t0=Date.now(),ans;
      if(!b)throw new Error('its export is not in its page');
      b.click();
      if(r.answer)(ans=function(){var a=doc.querySelector(r.answer);if(a)a.click();else if(Date.now()-t0<5000)setTimeout(ans,100);})();
    }:undefined);
  }).then(function(L){
    if(!L||!L.length)throw new Error('it wrote nothing');
    return L.map(function(f){return {name:f.name,bytes:bimXsetB64(f.b64)};});
  });
}
/* the set: the chosen files, one after another; the zip and its README; the tab that was on screen shown again */
function bimXsetMake(ids,save){
  var sh=document.getElementById('a3d-shell'),was=sh&&sh.getAttribute('data-tab'),done=[],left=[],used={},files=[],stem=bimFileStem()||'project',i=0;
  BIM_XSET.forEach(function(r){if(ids.indexOf(r.id)<0&&!(r.kept&&bimXsetOff(r)))left.push({fmt:r.fmt,what:r.what,why:bimXsetOff(r)||'not chosen'});});
  var next=function(){
    if(i>=ids.length)return Promise.resolve();
    var r=bimXsetRow(ids[i++]),why=r&&bimXsetOff(r);
    if(!r)return next();
    if(why){left.push({fmt:r.fmt,what:r.what,why:why});return next();}
    a3dToast('Export set: '+r.fmt+', '+r.what.toLowerCase()+' ('+(BIM_XSET_BY[r.by]||r.by)+')...');
    return bimXsetRun(r).then(function(L){
      L.forEach(function(f){if(!f.bytes||!f.bytes.length)return;var p=bimXsetPlace(r.fmt,f.name,used);files.push({name:p,bytes:f.bytes});done.push({path:p,what:r.what,by:r.by});});
    },function(e){console.warn('[BIM] Export set: '+r.id,e);left.push({fmt:r.fmt,what:r.what,why:(e&&e.message?e.message:String(e))});}).then(next);
  };
  return next().then(function(){
    if(was&&sh&&sh.getAttribute('data-tab')!==was)bimShellSetTab(was);
    files.unshift({name:'README.txt',bytes:bimUtf8(bimXsetReadme(stem,done,left))});
    var zip=bimZipStore(files),name=stem+' export set.zip';
    if(save!==false){
      bimTriggerDownload(zip,name,'application/zip');
      a3dToast('Saved '+name+': '+done.length+' file'+(done.length===1?'':'s')+(left.length?'; '+left.length+' left out (README.txt says why)':''));
    }
    return {name:name,zip:zip,done:done,left:left};
  });
}
/* the dialog: every file of the set, each ticked when it can be written now, else greyed with why */
function bimXsetAsk(){
  var old=document.getElementById('a3d-xset');
  if(old&&old.parentNode)old.parentNode.removeChild(old);
  var d=document.createElement('div'),h='';
  d.id='a3d-xset';d.className='a3d-filedlg';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','a3d-xset-t');
  BIM_XSET.forEach(function(r){
    var why=bimXsetOff(r);
    if(why&&r.kept)return;
    h+='<label class="a3d-xset-row'+(why?' off':'')+'"><input type="checkbox" data-xset="'+r.id+'"'+(why?' disabled':' checked')+'>'+
      '<b>'+r.fmt+'</b><span>'+r.what+' <small>'+(why?why:'by '+(BIM_XSET_BY[r.by]||r.by))+'</small></span></label>';
  });
  d.innerHTML='<div class="a3d-filedlg-box a3d-xset-box"><div class="a3d-filedlg-t" id="a3d-xset-t">Export set</div>'+
    '<div class="a3d-filedlg-x">The project\'s files in one zip, each written by the app that owns it. A sister app with work to export is opened in turn.</div>'+
    '<div class="a3d-xset-list">'+h+'</div><div class="a3d-filedlg-ft"><button class="a3d-btn" data-xsetk="cancel">Cancel</button>'+
    '<button class="a3d-btn a3d-btn-pri" data-xsetk="go">Export</button></div></div>';
  var end=function(){document.removeEventListener('keydown',key,true);if(d.parentNode)d.parentNode.removeChild(d);};
  var key=function(ev){if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();end();}};
  d.addEventListener('click',function(ev){
    var b=ev.target.closest&&ev.target.closest('[data-xsetk]');
    if(ev.target===d){end();return;}
    if(!b)return;
    var ids=[].slice.call(d.querySelectorAll('[data-xset]:checked')).map(function(x){return x.getAttribute('data-xset');});
    end();
    if(b.getAttribute('data-xsetk')==='go'){
      if(!ids.length){a3dToast('Export set: nothing chosen');return;}
      bimXsetMake(ids)['catch'](function(e){console.warn('[BIM] Export set failed',e);a3dToast('Export set failed: '+(e&&e.message?e.message:e));});
    }
  });
  document.addEventListener('keydown',key,true);
  document.body.appendChild(d);
  var go=d.querySelector('[data-xsetk="go"]');if(go)go.focus();
  return d;
}
export { BIM_XSET, bimCrc32, bimUtf8, bimXsetAsk, bimXsetB64, bimXsetMake, bimXsetOff, bimZipStore };
