import { A3D } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { BIM_ASPECT, BIM_ELEV_COLS, BIM_SLOPE_COLS } from '../terrain/breaklines.js';
import { BIM_CUTFILL_COLS, bimBandsOf } from '../terrain/grading.js';
import { bimIsLocked, bimSetLocked } from '../bim/import-compliance.js';
import { bimLayerById } from './layer-rules.js';
import {
  bimLayerMakeCurrent, bimLayerMove, bimLayerNew, bimLayerSet, bimLayerStep, bimObjSetLayer, openAddLayerDlg
} from './select-change.js';
import { A3D_LY, BIM_LY_IC, bimLayersPanelHtml, bimLyTgl } from './layers-panel.js';
import { bimDataLayerMove, bimDataLayerStep, bimDataListTopFirst, bimLyListBySet } from './list-by.js';
import {
  bimLyActLayer, bimLyDataRemove, bimLyDeletePicked, bimLyIsPicked, bimLyPickLayer, bimLyPickObj,
  bimLyPickRes, bimLySetLayer
} from './layer-pick.js';
import { bimObjIsOff, bimObjSetShown, bimWireObjRows } from './object-rows.js';
import { bimEsc, bimLayerManagerOpen, bimLayerManagerRefresh } from './layer-manager.js';
import { bimDispNum } from '../properties/palette.js';
import { bimDataStatusText } from '../properties/context-lod-data.js';
import { BIM_SIM_RAMP } from '../analysis/simulation.js';
import {
  BIM_TVIEW_LABEL, bimResById, bimResGone, bimResLayers, bimResOpacity, bimResStale, bimResultLayerMove,
  bimResultLayerRemove, bimResultLayerSet, bimResultLayerUpdate
} from '../analysis/results-layers.js';
import { bimAnzAct } from '../analysis/analyze-tab.js';
import { bimRenderInto } from '../site-analysis/panel.js';
import { bimTlRunById, bimTlStale, bimTlTool } from '../site-tools/tools.js';
import { bimDataLegendHtml, bimDataSwatch } from '../map/data-symbology.js';
import { bimDataFilterText } from '../map/data-filter-ui.js';
import { bimCakeSet } from '../map/layer-cake.js';
import { bimDataById, bimDataFeats } from '../map/data-layers.js';
import { bimDataOpacity, bimDataSet } from '../map/find-open-data.js';
import { paint } from '../map/terrain-3d.js';
import { A3D_BDE, bimBdeSelect } from '../sheets/board-design-edit.js';

  /* ================= __acad3dV148: Analysis and Data, in Layers =================
     A row's key is its section and its id: res:<id> a result layer, data:<id> a data layer. */
  var BIM_LY_IC_UPD='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4.2h-4.2"/></svg>';
  function bimLyKey(k){k=String(k||'');var i=k.indexOf(':');return {t:i>0?k.slice(0,i):'',id:i>0?k.slice(i+1):''};}
  function bimLyTarget(k){var s=bimLyKey(k);return s.t==='res'?bimResById(s.id):s.t==='data'?bimDataById(s.id):null;}
  function bimResSwatch(R){
    if(R.kind==='tool'){var K=(R.data&&R.data.keys)||[];return K.length>1?'linear-gradient(90deg,'+K.map(function(k){return k.col;}).join(',')+')':(K.length?K[0].col:'#888');}   /* __acad3dV172 */
    if(R.kind==='walk')return 'linear-gradient(90deg,#cde2fb,#5598e7,#1c5cab)';   /* __acad3dV161 */
    var c=R.kind==='sunhours'?BIM_SIM_RAMP:R.kind==='rain'?['#7fb6f0','#2f7fe0','#1565c0']:R.mode==='slope'?BIM_SLOPE_COLS:R.mode==='elevation'?BIM_ELEV_COLS:
      R.mode==='cutfill'?BIM_CUTFILL_COLS:BIM_ASPECT.map(function(a){return a.c;});
    return 'linear-gradient(90deg,'+c.join(',')+')';
  }
  function bimResLegendHtml(R){
    var o,b=null,d=R.data;
    if(R.kind==='sunhours'&&d)return '<div class="a3d-anzleg"><span>0 h</span><span class="a3d-anzramp">'+BIM_SIM_RAMP.map(function(c){return '<i style="background:'+c+'"></i>';}).join('')+'</span><span>'+bimDispNum(d.day,1)+' h</span></div>';
    if(R.kind==='rain')return '<div class="a3d-lyleg"><span><i style="background:#2f7fe0"></i>Ponds</span><span><i class="ln" style="background:#1565c0"></i>Flow lines</span></div>';
    if(R.kind==='walk')return bimResGone(R)?'':'<div class="a3d-lyleg">'+['5 min or less','5 to 10 min','10 to 15 min'].map(function(n,j){return '<span><i class="ln" style="background:'+['#cde2fb','#5598e7','#1c5cab'][j]+'"></i>'+n+'</span>';}).join('')+
      '<span><i style="background:#fff;border:1.5px solid #111;border-radius:1px"></i>Bus or tram stop</span><span><i style="background:#fff;border:1.5px solid #111;border-radius:50%"></i>Rail or metro</span></div>';   /* __acad3dV161 */
    if(R.kind==='tool')return d&&d.keys&&d.keys.length?'<div class="a3d-lyleg">'+d.keys.map(function(k){return '<span><i style="background:'+bimEsc(k.col)+'"></i>'+bimEsc(k.name)+'</span>';}).join('')+'</div>':'';   /* __acad3dV172 */
    if(R.kind!=='terrain'||bimResGone(R))return '';
    o=objById(R.src);
    try{b=bimBandsOf(o,R.mode);}catch(eB){b=null;}
    return b?'<div class="a3d-lyleg">'+b.bands.filter(function(x){return x.area>0;}).map(function(x){return '<span><i style="background:'+x.col+'"></i>'+bimEsc(x.label)+'</span>';}).join('')+'</div>':'';
  }
  function bimResMetaText(R){
    var d=R.data,o=objById(R.src),s='';
    if(R.kind==='sunhours'&&d)s='Direct sun on the ground on '+d.date+': '+bimDispNum(d.min,1)+' to '+bimDispNum(d.max,1)+' h of '+bimDispNum(d.day,1)+' h; '+Math.round((d.sixPlus||0)*100)+'% has 6 h or more.';
    else if(R.kind==='rain'&&d)s=d.ponds+' pond'+(d.ponds===1?'':'s')+(d.ponds?', '+bimDispNum(d.pondVolume,1)+' m\u00b3 held, the deepest '+bimDispNum(d.deepest||0,2)+' m':'')+
      '; flow lines where '+bimDispNum(d.threshold*d.cell*d.cell,0)+' m\u00b2 or more drains.';
    else if(R.kind==='walk'){var S=A3D.site&&A3D.site.access;s=bimResGone(R)?'The access data it showed is gone: Get access and people in Site analysis brings it back.':
      'Walk times from the '+(S.lot&&S.lot.ring?'lot':'site point')+' along the streets at '+S.speed+' m a minute, from OpenStreetMap data of '+S.fetched+': 5, 10 and 15 minutes. It follows the access data, so a refresh in Site analysis updates it.';}   /* __acad3dV161 */
    else if(R.kind==='terrain')s=bimResGone(R)?'The surface it showed is gone, or is no longer a proposed one.':BIM_TVIEW_LABEL[R.mode]+' of '+o.name+'. It follows the surface, so it is never out of date.';
    else if(R.kind==='tool'){var th=bimTlRunById(R.run),tt=bimTlTool(R.tool);s=(tt?tt.name:'A tool')+'\'s output'+(th?', from the run of '+th.at+(th.sum?': '+th.sum:''):'')+'. Update runs it again with the same parameters.';   /* __acad3dV172 */
      if(bimTlStale(R))s+=' The lot has changed since: Update runs it on the lot as it is now.';}
    if(R.kind!=='terrain'&&R.kind!=='walk'&&R.kind!=='tool'&&bimResStale(R))s+=' The model has changed since: Update runs it again'+(R.kind==='sunhours'?' for '+(d&&d.date):'')+'.';
    return s+(R.created?' Added '+R.created+(R.updated?', updated '+R.updated:'')+'.':'');
  }
  function bimLyNameHtml(key,name){
    return A3D_LY.redit===key?'<input type="text" class="a3d-lyren" data-lyresren="'+bimEsc(key)+'" value="'+bimEsc(name)+'" aria-label="Name of the layer">':
      '<span class="a3d-lynm" data-lyresname="'+bimEsc(key)+'" title="'+bimEsc(name)+' -- double-click to rename">'+bimEsc(name)+'</span>';
  }
  function bimLyOpacityHtml(key,name,op){
    op=Math.round(op*100);
    return '<label class="a3d-lyopl">Opacity<input type="range" min="10" max="100" step="5" value="'+op+'" data-lyresop="'+bimEsc(key)+'" aria-label="Opacity of '+bimEsc(name)+'"><span class="a3d-lyopv">'+op+'%</span></label>';
  }
  function bimLyResRowHtml(R){
    var key='res:'+R.id,sel=A3D_LY.rsel===key,hid=R.visible===false,gone=bimResGone(R),st=!gone&&bimResStale(R),h;
    h=bimLyResStart(key,'analysis',sel,bimLyIsPicked('res',key),hid,R.name,bimResSwatch(R))+bimLyNameHtml(key,R.name)+
      (gone?'<span class="a3d-lybadge gone" title="'+(R.kind==='walk'?'The access data it showed is gone':'The surface it showed is gone')+'">Gone</span>':st?'<span class="a3d-lybadge" title="The model has changed since it was run">Out of date</span>':'')+'<span class="a3d-lyty">result</span>'+
      bimLyTgl('lyreson',key,hid,hid?'Show '+R.name:'Hide '+R.name,BIM_LY_IC.off,BIM_LY_IC.on)+'<span class="a3d-lyi a3d-lyspc" aria-hidden="true"></span><span class="a3d-lyi a3d-lyspc" aria-hidden="true"></span>'+'</div>';   /* __acad3dV158: in the eye column */
    if(sel)h+='<div class="a3d-lyresd" data-lyresd="'+bimEsc(key)+'">'+bimLyOpacityHtml(key,R.name,bimResOpacity(R))+bimResLegendHtml(R)+
      '<div class="a3d-lyresmeta">'+bimEsc(bimResMetaText(R))+'</div><div class="a3d-lyresacts">'+
      (R.kind!=='terrain'&&R.kind!=='walk'?'<button type="button" data-lyresupd="'+bimEsc(key)+'"'+(st?' class="pri"':'')+'>Update</button>':'')+
      '<button type="button" data-lyresrn="'+bimEsc(key)+'">Rename</button><button type="button" class="danger" data-lyresdel="'+bimEsc(key)+'">Remove</button></div></div>';
    return h;
  }
  function bimLyDataRowHtml(L){
    var key='data:'+L.id,sel=A3D_LY.rsel===key,hid=!L.visible,n=bimDataFeats(L.id).length,h;
    h=bimLyResStart(key,'data',sel,bimLyIsPicked('res',key),hid,L.name,bimDataSwatch(L))+bimLyNameHtml(key,L.name)+   /* __acad3dV173a: its classes */
      (L.status&&L.status.error?'<span class="a3d-lybadge gone" title="'+bimEsc(bimDataStatusText(L))+'">Failed</span>':'')+'<span class="a3d-lyty">data</span>'+
      bimLyTgl('lyreson',key,hid,hid?'Show '+L.name:'Hide '+L.name,BIM_LY_IC.off,BIM_LY_IC.on)+'<span class="a3d-lyi a3d-lyspc" aria-hidden="true"></span><span class="a3d-lyi a3d-lyspc" aria-hidden="true"></span>'+'</div>';
    if(sel)h+='<div class="a3d-lyresd" data-lyresd="'+bimEsc(key)+'">'+bimLyOpacityHtml(key,L.name,bimDataOpacity(L))+bimDataLegendHtml(L)+
      '<div class="a3d-lyresmeta">'+bimEsc(bimDataStatusText(L)+(n?'; '+n+' feature'+(n===1?'':'s'):'')+(L.filter?'. '+bimDataFilterText(L):'')+(L.credit?'. Source: '+L.credit:''))+'</div><div class="a3d-lyresacts">'+
      '<button type="button" data-lydmv="up:'+bimEsc(L.id)+'" title="Draw over the layer above">Up</button><button type="button" data-lydmv="down:'+bimEsc(L.id)+'" title="Draw under the layer below">Down</button>'+   /* __acad3dV173c: for touch screens */
      '<button type="button" data-lyresset="'+bimEsc(key)+'">Settings</button><button type="button" data-lyresrn="'+bimEsc(key)+'">Rename</button>'+
      '<button type="button" class="danger" data-lyresdel="'+bimEsc(key)+'">Remove</button></div></div>';
    return h;
  }
  /* __acad3dV413: in the one list, after the layers, each a row like theirs: no Analysis and Data under it, and nothing when there are none */
  function bimLyMoreRowsHtml(f){
    var h='';
    function hit(s){return !f||String(s).toLowerCase().indexOf(f)>=0;}
    bimResLayers().forEach(function(R){if(hit(R.name))h+=bimLyResRowHtml(R);});
    bimDataListTopFirst().forEach(function(L){if(hit(L.name))h+=bimLyDataRowHtml(L);});   /* __acad3dV173c: the top row draws on top (D3) */
    return h;
  }
  /* a row's start, in a layer row's columns: caret, status, swatch */
  function bimLyResStart(key,kind,open,pick,hid,name,sw){
    var t=(open?'Close ':'Open ')+bimEsc(name);
    return '<div class="a3d-lyres'+(pick?' sel':'')+(hid?' dim':'')+'" data-lyres="'+bimEsc(key)+'" data-lykind="'+kind+'" draggable="true"><button type="button" class="a3d-lycar" data-lyrescar="'+
      bimEsc(key)+'" aria-expanded="'+open+'" title="'+t+'" aria-label="'+t+'">'+(open?BIM_LY_IC.open:BIM_LY_IC.closed)+'</button><span class="a3d-lystat" aria-hidden="true"></span>'+
      '<span class="a3d-lygsw a3d-lyramp" style="background:'+sw+'"></span>';
  }
  /* ---- a row's actions, either section ---- */
  function bimLyResVisible(k){
    var s=bimLyKey(k),T=bimLyTarget(k);
    if(!T)return false;
    if(s.t==='res')return bimResultLayerSet(s.id,'visible',T.visible===false);
    var ok=bimDataSet(s.id,'visible',!T.visible);
    refreshLayers();
    return ok;
  }
  function bimLyResSetOpacity(k,v){
    var s=bimLyKey(k),ok;
    if(s.t==='res')return bimResultLayerSet(s.id,'opacity',v);
    if(s.t!=='data')return false;
    ok=bimDataSet(s.id,'opacity',v);
    refreshLayers();
    return ok;
  }
  function bimLyResRename(k,name){
    var s=bimLyKey(k),ok;
    if(s.t==='res')return bimResultLayerSet(s.id,'name',name);
    if(s.t!=='data')return false;
    ok=bimDataSet(s.id,'name',name);
    refreshLayers();
    return ok;
  }
  function bimLyResRemove(k){
    var s=bimLyKey(k);
    if(s.t==='res')return bimResultLayerRemove(s.id);
    return s.t==='data'&&bimLyDataRemove(k);
  }
  /* the opacity while it is dragged: shown, not yet an edit; let go, it is one undo step */
  function bimLyResOpPreview(inp){
    var k=inp.getAttribute('data-lyresop'),T=bimLyTarget(k),v=Math.max(10,Math.min(100,+inp.value||0))/100,lab;
    if(!T)return;
    if(!A3D_LY.opWas||A3D_LY.opWas.k!==k)A3D_LY.opWas={k:k,had:T.hasOwnProperty('opacity'),v:T.opacity};
    T.opacity=v;
    lab=inp.parentNode?inp.parentNode.querySelector('.a3d-lyopv'):null;
    if(lab)lab.textContent=Math.round(v*100)+'%';
    paint();
  }
  function bimLyResOpCommit(inp){
    var k=inp.getAttribute('data-lyresop'),T=bimLyTarget(k),w=A3D_LY.opWas;
    if(!T)return;
    if(w&&w.k===k){if(w.had)T.opacity=w.v;else delete T.opacity;}
    A3D_LY.opWas=null;
    bimLyResSetOpacity(k,+inp.value);
  }
  function bimLyResFocusEdit(){
    var inp=document.querySelector('#a3d-leftpanel [data-lyresren]');
    if(inp){try{inp.focus();inp.select();}catch(eF){}}
  }
  function bimLyResEndEdit(inp,cancel){
    var k=inp.getAttribute('data-lyresren');
    if(A3D_LY.redit!==k)return;
    A3D_LY.redit=null;
    if(!cancel)bimLyResRename(k,inp.value);
    refreshLayers();
  }
  function bimLyResClick(t){
    var b,k;
    if((b=t.closest('[data-lyrescar]'))){k=b.getAttribute('data-lyrescar');A3D_LY.rsel=A3D_LY.rsel===k?null:k;refreshLayers();return true;}   /* __acad3dV413 */
    if((b=t.closest('[data-lyreson]'))){bimLyResVisible(b.getAttribute('data-lyreson'));return true;}
    if((b=t.closest('[data-lyresupd]'))){bimResultLayerUpdate(bimLyKey(b.getAttribute('data-lyresupd')).id);return true;}
    if((b=t.closest('[data-lyresdel]'))){bimLyResRemove(b.getAttribute('data-lyresdel'));return true;}
    if((b=t.closest('[data-lyresrn]'))){A3D_LY.redit=b.getAttribute('data-lyresrn');refreshLayers();bimLyResFocusEdit();return true;}
    if((b=t.closest('[data-lyresset]'))){bimAnzAct('open:Data Layers');return true;}
    if((b=t.closest('[data-lydmv]'))){k=b.getAttribute('data-lydmv');bimDataLayerStep(k.slice(k.indexOf(':')+1),k.slice(0,k.indexOf(':')));return true;}   /* __acad3dV173c */
    if(t.closest('input')||t.closest('[data-lyresd]'))return !!t.closest('[data-lyresd],[data-lyres]');
    if((b=t.closest('[data-lyres]'))){bimLyPickRes(b.getAttribute('data-lyres'));return true;}   /* __acad3dV413 */
    return false;
  }
  function bimLayersPanelRefresh(){
    var host=document.querySelector('#a3d-leftpanel .a3d-layers-wrap');
    if(host)bimRenderInto(host,bimLayersPanelHtml());
  }
  /* every view of the layers, redrawn from them */
  function refreshLayers(){
    bimLayersPanelRefresh();
    bimLayerManagerRefresh();   /* __acad3dV121 */
  }
  function bimLyFocusEdit(){
    var inp=document.querySelector('#a3d-leftpanel [data-lyren]');
    if(inp){try{inp.focus();inp.select();}catch(eF){console.warn('[BIM] The layer name field could not take the focus',eF);}}
  }
  function bimLyEndEdit(inp,cancel){
    var id=inp.getAttribute('data-lyren');
    if(A3D_LY.edit!==id)return;
    A3D_LY.edit=null;
    if(!cancel)bimLayerSet(id,'name',inp.value);
    refreshLayers();
  }
  function bimLyAct(a){
    if(a==='del'){bimLyDeletePicked();return;}   /* __acad3dV413 */
    var sel=bimLyActLayer(),n;
    if(a==='new'){
      n=bimLayerNew({from:sel?sel.id:null});
      if(n){bimLySetLayer(n.id);A3D_LY.edit=n.id;refreshLayers();bimLyFocusEdit();}
    }else if(a==='sub'){
      if(!sel)return;
      n=bimLayerNew({parent:sel.id});
      if(n){A3D_LY.open[sel.id]=true;bimLySetLayer(n.id);A3D_LY.edit=n.id;refreshLayers();bimLyFocusEdit();}
    }else if(a==='std'){
      openAddLayerDlg();
    }else if(a==='cur'){
      if(sel)bimLayerMakeCurrent(sel.id);
    }else if(a==='lpm'){
      bimLayerManagerOpen();
    }else if(a==='up'||a==='down'){   /* __acad3dV174a: R3 */
      if(sel){bimLySetLayer(sel.id);bimLayerStep(sel.id,a==='up'?-1:1);}
    }
  }
  /* one set of delegated listeners on the left panel, which outlives the Layers tab's markup */
  function bimWireLayersPanel(panel){
    if(!panel||panel.getAttribute('data-lywired'))return;
    panel.setAttribute('data-lywired','1');
    function inLyp(t){return !!(t&&t.closest&&t.closest('.a3d-lyp'));}
    panel.addEventListener('click',function(ev){
      var t=ev.target,b,l;
      if(!inLyp(t))return;
      try{
        if((b=t.closest('[data-lyact]'))){bimLyAct(b.getAttribute('data-lyact'));return;}
        if(t.closest('[data-lycake]')){bimCakeSet();return;}   /* __acad3dV173d */
        if((b=t.closest('[data-lytog]'))){l=b.getAttribute('data-lytog');A3D_LY.open[l]=!A3D_LY.open[l];refreshLayers();return;}
        if((b=t.closest('[data-lycur]'))){bimLayerMakeCurrent(b.getAttribute('data-lycur'));refreshLayers();return;}
        if((b=t.closest('[data-lyon]'))){l=bimLayerById(b.getAttribute('data-lyon'));if(l)bimLayerSet(l.id,'visible',l.visible===false);return;}
        if((b=t.closest('[data-lyfrz]'))){l=bimLayerById(b.getAttribute('data-lyfrz'));if(l)bimLayerSet(l.id,'frozen',!l.frozen);return;}
        if((b=t.closest('[data-lylock]'))){l=bimLayerById(b.getAttribute('data-lylock'));if(l)bimLayerSet(l.id,'locked',!l.locked);return;}
        if((b=t.closest('[data-lypin]'))){var po=objById(b.getAttribute('data-lypin'));if(po)bimSetLocked(po,!bimIsLocked(po));return;}
        if((b=t.closest('[data-lyoon]'))){var eo=objById(b.getAttribute('data-lyoon'));if(eo)bimObjSetShown(eo.id,bimObjIsOff(eo));return;}   /* __acad3dV413 */
        if(t.closest('.a3d-lyres,.a3d-lyresd')){bimLyResClick(t);return;}   /* __acad3dV148: a result or a data layer */
        if(t.closest('input'))return;
        if((b=t.closest('[data-lybo]'))){var bo=b.getAttribute('data-lybo');bimBdeSelect(ev.shiftKey||ev.ctrlKey||ev.metaKey?(A3D_BDE.sel.indexOf(bo)>=0?A3D_BDE.sel.filter(function(x){return x!==bo;}):A3D_BDE.sel.concat([bo])):[bo]);return;}   /* __acad3dV174a: a board's object */
        if((b=t.closest('[data-lyobj]'))){A3D_BDE.sel=[];bimLyPickObj(b.getAttribute('data-lyobj'));return;}   /* __acad3dV174a: a model object: the board's selection let go */
        if((b=t.closest('[data-lyid]'))){bimLyPickLayer(b.getAttribute('data-lyid'));return;}   /* __acad3dV413 */
      }catch(eL){
        console.warn('[BIM] A Layers panel action failed',eL);
        a3dToast('That layer action could not be completed');
      }
    });
    panel.addEventListener('dblclick',function(ev){
      var rn=inLyp(ev.target)?ev.target.closest('[data-lyresname]'):null;   /* __acad3dV148 */
      if(rn){A3D_LY.redit=rn.getAttribute('data-lyresname');refreshLayers();bimLyResFocusEdit();return;}
      var n=inLyp(ev.target)?ev.target.closest('[data-lyname]'):null;
      if(!n)return;
      A3D_LY.edit=n.getAttribute('data-lyname');bimLySetLayer(A3D_LY.edit);
      refreshLayers();bimLyFocusEdit();
    });
    panel.addEventListener('change',function(ev){
      var t=ev.target;
      if(inLyp(t)&&t.hasAttribute('data-lycol'))bimLayerSet(t.getAttribute('data-lycol'),'color',t.value);
      if(inLyp(t)&&t.hasAttribute('data-lylistby'))bimLyListBySet(t.value);   /* __acad3dV173c */
    });
    panel.addEventListener('input',function(ev){
      var t=ev.target;
      if(inLyp(t)&&t.hasAttribute('data-lysearch')){A3D_LY.filter=t.value;refreshLayers();}
    });
    panel.addEventListener('keydown',function(ev){
      var t=ev.target;
      if(!inLyp(t)||!t.hasAttribute('data-lyren'))return;
      if(ev.key==='Enter'){ev.preventDefault();bimLyEndEdit(t,false);}
      else if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();bimLyEndEdit(t,true);}
    });
    panel.addEventListener('focusout',function(ev){
      var t=ev.target;
      if(t&&t.hasAttribute&&t.hasAttribute('data-lyren'))bimLyEndEdit(t,false);
    });
    bimWireObjRows(panel);   /* __acad3dV413 */
    /* drag an object onto a layer to move it there; a layer onto a layer to put it under it, or onto
       the list below the rows to bring it back to the top */
    panel.addEventListener('dragstart',function(ev){
      var t=ev.target;
      if(!inLyp(t))return;
      var o=t.closest('[data-lyobj]'),l=t.closest('[data-lyid]'),rr=t.closest('[data-lyres]'),rk=rr?bimLyKey(rr.getAttribute('data-lyres')):null;   /* __acad3dV148: a result layer, in its stack */
      A3D_LY.drag=o?'obj:'+o.getAttribute('data-lyobj'):(l?'layer:'+l.getAttribute('data-lyid'):(rk&&rk.t==='res'?'rl:'+rk.id:(rk&&rk.t==='data'?'dl:'+rk.id:null)));   /* __acad3dV173c: a data layer too */
      if(A3D_LY.drag){
        try{ev.dataTransfer.setData('text/plain',A3D_LY.drag);ev.dataTransfer.effectAllowed='move';}
        catch(eD){console.warn('[BIM] The drag could not carry its data',eD);}
      }
    });
    panel.addEventListener('dragover',function(ev){
      var t=ev.target;
      if(A3D_LY.drag&&inLyp(t)&&/^(obj|layer):/.test(A3D_LY.drag)&&!t.closest('.a3d-lyres,.a3d-lyresd')&&(t.closest('[data-lyid]')||t.closest('[data-lylist]')))ev.preventDefault();   /* __acad3dV413: not onto a result or a data layer */
      else if(A3D_LY.drag&&A3D_LY.drag.indexOf('rl:')===0&&inLyp(t)&&t.closest('[data-lyres^="res:"]'))ev.preventDefault();
      else if(A3D_LY.drag&&A3D_LY.drag.indexOf('dl:')===0&&inLyp(t)&&t.closest('[data-lyres^="data:"]'))ev.preventDefault();   /* __acad3dV173c */
    });
    panel.addEventListener('drop',function(ev){
      var t=ev.target,v=A3D_LY.drag;
      A3D_LY.drag=null;
      if(!v||!inLyp(t))return;
      ev.preventDefault();
      var row=t.closest('[data-lyid]'),tgt=row?row.getAttribute('data-lyid'):null;
      try{
        var rt=t.closest('[data-lyres]'),rtk=rt?bimLyKey(rt.getAttribute('data-lyres')):null;
        if(v.indexOf('rl:')===0){if(rtk&&rtk.t==='res')bimResultLayerMove(v.slice(3),rtk.id);}
        else if(v.indexOf('dl:')===0){if(rtk&&rtk.t==='data')bimDataLayerMove(v.slice(3),rtk.id);}   /* __acad3dV173c */   /* __acad3dV148: onto a row, to its place */
        else if(v.indexOf('obj:')===0){if(tgt)bimObjSetLayer(v.slice(4),tgt);}
        else if(v.indexOf('layer:')===0&&v.slice(6)!==tgt){
          /* __acad3dV174a: on a row's top or bottom third, before or after it (R3: the order is a board's paint
             order); on its middle, under it, as before */
          var rr=row?row.getBoundingClientRect():null,fy=rr&&rr.height?(ev.clientY-rr.top)/rr.height:0.5;
          if(tgt&&(fy<1/3||fy>2/3))bimLayerMove(v.slice(6),tgt,fy<1/3?'before':'after');
          else{
            if(tgt)A3D_LY.open[tgt]=true;
            bimLayerSet(v.slice(6),'parent',tgt);
          }
        }
      }catch(eX){
        console.warn('[BIM] A layer drop failed',eX);
        a3dToast('That could not be moved');
      }
    });
    panel.addEventListener('dragend',function(){A3D_LY.drag=null;});
    /* __acad3dV148: the Analysis and Data rows -- a name typed, the opacity dragged */
    panel.addEventListener('keydown',function(ev){
      var t=ev.target;
      if(!inLyp(t)||!t.hasAttribute('data-lyresren'))return;
      if(ev.key==='Enter'){ev.preventDefault();bimLyResEndEdit(t,false);}
      else if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();bimLyResEndEdit(t,true);}
    });
    panel.addEventListener('focusout',function(ev){
      var t=ev.target;
      if(t&&t.hasAttribute&&t.hasAttribute('data-lyresren'))bimLyResEndEdit(t,false);
    });
    panel.addEventListener('input',function(ev){
      var t=ev.target;
      if(inLyp(t)&&t.hasAttribute('data-lyresop'))bimLyResOpPreview(t);
    });
    panel.addEventListener('change',function(ev){
      var t=ev.target;
      if(inLyp(t)&&t.hasAttribute('data-lyresop'))bimLyResOpCommit(t);
    });
  }
export {
  bimLayersPanelRefresh, bimLyDataRowHtml, bimLyMoreRowsHtml, bimLyResRowHtml, bimResMetaText, bimResSwatch,
  bimWireLayersPanel, refreshLayers
};
