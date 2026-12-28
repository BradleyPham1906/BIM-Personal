import { bimEsc } from '../layers/layer-manager.js';
import { bimLbBase } from '../ladybug/runtime.js';
import { BIM_CRAFT_APP } from '../bim/bimcraft-app.js';
import { bimHandleImportFile } from './import-entry.js';

/* io/revit-file.js -- V400 (docs/work-orders/v400/SPEC.md): a Revit file dropped here. The building inside it is in Autodesk's own unpublished format,
   so the app says what the file does say about itself (the release, the project, its picture) and how to bring the building in: Revit's own IFC export.
   Read by BimCraft's rvt-reader.js (Apache-2.0, in its pinned edition, loaded now), a few hundred KB of any size of file; nothing leaves the computer. */
var BIM_RVT_READER='assets/apps/bimcraft/0.17/rvt-reader.js',BIM_RVT_KINDS={rvt:'Project',rfa:'Family',rte:'Project template',rft:'Family template'},
  BIM_RVT_SAID={'Project Name':'Project','Project Number':'Number','Client Name':'Client','Project Address':'Address','Project Status':'Status'},
  /* what Revit's own templates put there before anyone writes */
  BIM_RVT_BLANK=/^(project name|project number|project status|owner|client name|enter address here|issue date|##?|0001)$/i,A3D_RVT={n:0,url:null};
function bimRvtExt(name){var m=/\.(rvt|rfa|rte|rft)$/i.exec(String(name||''));return m?m[1].toLowerCase():'';}
/* what the window says of a file: info is the reader's answer, or null when it could not be read */
function bimRvtCard(name,info){
  var ext=bimRvtExt(name),rows=[],fam=ext==='rfa'||ext==='rft',P=info&&info.project,links=0,seen={};
  rows.push(['Kind',BIM_RVT_KINDS[ext]||'Revit file']);
  if(info){
    if(info.release)rows.push(['Saved in','Revit '+info.release]);
    ((P&&P.groups)||[]).forEach(function(g){(g.params||[]).forEach(function(p){
      var v=String(p.value||'').replace(/\s+/g,' ').trim(),k=BIM_RVT_SAID[p.name];
      if(k&&v&&!seen[k]&&!BIM_RVT_BLANK.test(v))seen[k]=v.slice(0,160);
    });});
    ['Project','Number','Client','Address','Status'].forEach(function(k){if(seen[k])rows.push([k,seen[k]]);});
    (info.references||[]).forEach(function(r){if(/link/i.test(r.type))links++;});
    if(links)rows.push(['Linked files',links+(links===1?', to export on its own':', each to export on its own')]);
  }
  return {rows:rows,cut:!!(info&&info.partial),bad:!info,
    say:fam?'A family is one part, such as a door. This app cannot take the part out of the file.':'The building itself is in a format that only Revit can fully read. Revit can write it as IFC, which opens here with its walls, floors, doors and rooms.',
    steps:fam?['In Revit, load the family into a project and place it.','File, Export, IFC.','Choose that file here.']:['Open the file in Revit.','File, Export, IFC. Any of its IFC2x3 or IFC4 setups will do.','Choose that file here.'],
    none:'No Revit? Ask whoever sent the file for an IFC export.'};
}
function bimRvtHtml(name,C,png){
  return '<div class="a3d-filedlg-box a3d-rvt"><div class="a3d-filedlg-t" id="a3d-filedlg-t">'+bimEsc(name)+'</div>'+
    (C.cut?'<p class="a3d-rvt-cut" role="alert">Part of this file is missing. It was probably cut off while it was copied or downloaded: get it again.</p>':'')+
    (C.bad?'<p class="a3d-rvt-cut" role="alert">What this file says about itself could not be read. It may be damaged, or not a Revit file.</p>':'')+
    '<div class="a3d-rvt-top">'+(png?'<img alt="The picture saved in the file" src="'+png+'">':'')+
    '<dl>'+C.rows.map(function(r){return '<dt>'+bimEsc(r[0])+'</dt><dd>'+bimEsc(r[1])+'</dd>';}).join('')+'</dl></div>'+
    '<p>'+bimEsc(C.say)+'</p><ol>'+C.steps.map(function(s){return '<li>'+bimEsc(s)+'</li>';}).join('')+'</ol><p>'+bimEsc(C.none)+'</p>'+
    '<div class="a3d-filedlg-ft"><button type="button" class="a3d-btn" data-rvt="close">Close</button><button type="button" class="a3d-btn a3d-btn-pri" data-rvt="ifc">Choose the IFC file</button></div>'+
    '<input type="file" accept=".ifc" hidden></div>';
}
function bimRvtShow(name,info){
  var old=document.getElementById('a3d-filedlg'),d=document.createElement('div'),inp,back=document.activeElement;
  if(old&&old.parentNode)old.parentNode.removeChild(old);
  if(A3D_RVT.url){URL.revokeObjectURL(A3D_RVT.url);A3D_RVT.url=null;}
  if(info&&info.preview&&info.preview.png)A3D_RVT.url=URL.createObjectURL(new Blob([info.preview.png],{type:'image/png'}));
  d.id='a3d-filedlg';d.className='a3d-filedlg';
  d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','a3d-filedlg-t');
  d.innerHTML=bimRvtHtml(name,bimRvtCard(name,info),A3D_RVT.url);
  inp=d.querySelector('input');
  function end(){
    document.removeEventListener('keydown',key,true);
    if(d.parentNode)d.parentNode.removeChild(d);
    if(A3D_RVT.url){URL.revokeObjectURL(A3D_RVT.url);A3D_RVT.url=null;}
    if(back&&back.focus&&document.contains(back))back.focus();
  }
  function key(ev){if(!d.parentNode){document.removeEventListener('keydown',key,true);return;}if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();end();}}
  d.addEventListener('click',function(ev){
    var b=ev.target.closest&&ev.target.closest('[data-rvt]');
    if(ev.target===d||(b&&b.getAttribute('data-rvt')==='close'))end();
    else if(b)inp.click();
  });
  inp.addEventListener('change',function(){var f=inp.files&&inp.files[0];if(!f)return;end();bimHandleImportFile(f);});
  document.addEventListener('keydown',key,true);
  document.body.appendChild(d);
  d.querySelector('.a3d-btn-pri').focus();
}
/* the file read and its window shown: a promise of what was read, or null */
function bimRvtOpen(file){
  var n=++A3D_RVT.n;
  return Promise.resolve().then(function(){
    return new Function('u','return import(u);')(new URL(String(bimLbBase())+BIM_CRAFT_APP.dir+BIM_RVT_READER,document.baseURI).href);
  }).then(function(m){return m.readRevit(file,file.name,{partial:true});}).then(null,function(e){
    console.warn('[BIM] '+file.name+' could not be read as a Revit file',e);
    return e&&e.code==='truncated'?{partial:true}:null;
  }).then(function(info){if(n===A3D_RVT.n)bimRvtShow(file.name,info);return info;});
}
export { bimRvtOpen };
