import { A3D, el } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimSelectByRule } from '../layers/select-change.js';
import { bimEsc } from '../layers/layer-manager.js';
import { refreshProps } from '../site-analysis/panel.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { closeDlg } from '../ui/touch-input.js';

  /* ---------- Phase 47: Classification system ----------
     A lightweight, original classification-code registry: each entry is just a code and a
     description, and any object can optionally carry a classId referencing one. Unlike a
     level or building, a classification is not structurally load-bearing, so deleting one
     that is in use is never blocked -- instead every object referencing it has its classId
     cleared and the user is told how many were affected, following the file's established
     "fail gracefully, warn, never corrupt" pattern rather than the level/building "block if
     no heir" pattern. ---------- */
  function bimFindClassification(id){
    var i;for(i=0;i<A3D.classifications.length;i++)if(A3D.classifications[i].id===id)return A3D.classifications[i];
    return null;
  }
  function bimClassificationInUseCount(id){
    var i,n=0;for(i=0;i<A3D.objs.length;i++)if(A3D.objs[i].classId===id)n++;
    return n;
  }
  function addClassification(code,description){
    code=String(code==null?'':code).trim();
    if(!code){a3dToast('Classification code cannot be empty');return null;}
    var i;
    for(i=0;i<A3D.classifications.length;i++){
      if(A3D.classifications[i].code.toLowerCase()===code.toLowerCase()){
        a3dToast('A classification with code "'+code+'" already exists');return null;
      }
    }
    pushUndo();
    var c={id:'cls-'+Date.now().toString(36)+'-'+(A3D.seq++),code:code,description:String(description==null?'':description).trim()};
    A3D.classifications.push(c);
    saveSoon();
    return c;
  }
  function updateClassification(id,field,val){
    var c=bimFindClassification(id);
    if(!c)return;
    if(field==='code'){
      var nc=String(val==null?'':val).trim();
      if(!nc){a3dToast('Classification code cannot be empty');return;}
      pushUndo();c.code=nc;
    }else if(field==='description'){
      pushUndo();c.description=String(val==null?'':val).trim();
    }else return;
    saveSoon();
  }
  function removeClassification(id){
    var c=bimFindClassification(id);
    if(!c)return;
    pushUndo();
    var cleared=0,i;
    for(i=0;i<A3D.objs.length;i++)if(A3D.objs[i].classId===id){A3D.objs[i].classId=null;cleared++;}
    var idx=-1;
    for(i=0;i<A3D.classifications.length;i++)if(A3D.classifications[i].id===id){idx=i;break;}
    if(idx>=0)A3D.classifications.splice(idx,1);
    refreshTree();refreshProps();saveSoon();
    if(cleared)a3dToast(c.code+' deleted — cleared from '+cleared+' object'+(cleared===1?'':'s'));
    else a3dToast(c.code+' deleted');
  }
  function setObjectClassification(objId,classId){
    var o=objById(objId);
    if(!o)return false;
    pushUndo();
    o.classId=classId||null;
    refreshTree();saveSoon();
    return true;
  }
  function openClassificationDlg(){
    closeDlg();
    var d=document.createElement('div');
    d.className='a3d-dlg';
    function rowsHtml(){
      if(!A3D.classifications.length)return '<div class="a3d-propnote">No classifications yet. Add one below.</div>';
      return A3D.classifications.map(function(c){
        var n=bimClassificationInUseCount(c.id);
        return '<div class="a3d-dlgrow">'+
          '<input type="text" data-clsf="code" data-clsid="'+c.id+'" value="'+bimEsc(c.code)+'" style="max-width:100px" title="Code">'+
          '<input type="text" data-clsf="description" data-clsid="'+c.id+'" value="'+bimEsc(c.description)+'" placeholder="Description" style="flex:1 1 auto" title="Description">'+
          '<button type="button" data-clssel="'+c.id+'" title="Select what has this classification"'+(n?'':' disabled')+'>Select '+n+'</button>'+   /* __acad3dV406: the browser's row did this; its new list has no classifications */
          '<button data-clsdel="'+c.id+'" title="Delete">×</button></div>';
      }).join('');
    }
    d.innerHTML='<div class="a3d-dlghd">Manage Classifications</div><div class="a3d-dlgbody">'+
      '<div id="a3d-clsrows">'+rowsHtml()+'</div>'+
      '<div class="a3d-dlgrow"><label>New Code</label><input type="text" id="a3d-clsnewcode" placeholder="e.g. 03 30 00"></div>'+
      '<div class="a3d-dlgrow"><label>Description</label><input type="text" id="a3d-clsnewdesc" placeholder="e.g. Cast-in-Place Concrete"></div>'+
      '<div class="a3d-dlgrow"><label></label><button id="a3d-clsadd">Add Classification</button></div>'+
      '<div class="a3d-propnote">Codes are yours to define — Uniformat, MasterFormat, or a scheme of your own.</div>'+
      '<div id="a3d-dlgerr" class="a3d-dlgerr"></div></div>'+
      '<div class="a3d-dlgft"><button data-a3dlg="cancel">Close</button></div>';
    el.root.appendChild(d);el.dlg=d;
    function reopen(){closeDlg();openClassificationDlg();refreshProps();}
    d.addEventListener('click',function(ev){
      var addBtn=ev.target&&ev.target.closest?ev.target.closest('#a3d-clsadd'):null;
      if(addBtn){
        var codeI=d.querySelector('#a3d-clsnewcode'),descI=d.querySelector('#a3d-clsnewdesc');
        var made=addClassification(codeI.value,descI.value);
        if(made)reopen();
        return;
      }
      var del=ev.target&&ev.target.closest?ev.target.closest('[data-clsdel]'):null;
      if(del){removeClassification(del.getAttribute('data-clsdel'));reopen();return;}
      var pick=ev.target&&ev.target.closest?ev.target.closest('[data-clssel]'):null;
      if(pick){closeDlg();bimSelectByRule(A3D.objs.filter(function(o){return o.classId===pick.getAttribute('data-clssel');}));return;}
      var b=ev.target&&ev.target.closest?ev.target.closest('[data-a3dlg]'):null;
      if(b)closeDlg();
    });
    d.addEventListener('change',function(ev){
      var inp=ev.target&&ev.target.closest?ev.target.closest('[data-clsf]'):null;
      if(!inp)return;
      updateClassification(inp.getAttribute('data-clsid'),inp.getAttribute('data-clsf'),inp.value);
    });
    d.addEventListener('keydown',function(ev){if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();closeDlg();}});
  }

export {
  addClassification, bimClassificationInUseCount, openClassificationDlg, removeClassification,
  setObjectClassification, updateClassification
};
