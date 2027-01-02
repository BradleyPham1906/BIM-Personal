import { bimEsc } from '../layers/layer-manager.js';
import { bimLtMenuOpen } from './layout-tabs.js';
import { bimPresSeq } from './boards.js';
import { bimPresAct, bimPresPanelRefresh } from './presentation-panel.js';

/* present-tabs.js -- V433 (docs/work-orders/v433/SPEC.md): the Presentation panel in three tabs, its pages first. Pages is the pictures of the pages;
   Views is what can be put on one; Setup is what sheets are made with, and what was issued. */
var A3D_PTB={tab:'pages'},BIM_PT_TABS=[['pages','Pages'],['views','Views'],['setup','Setup']];
function bimPtHtml(n,busy,P){
  var h='<div class="a3d-prpbar"><button type="button" class="a3d-prpbtn" data-prpact="layout" title="A new page: a drawing sheet, a board, or the pages of a PDF" aria-haspopup="menu">+ Page</button>'+
    '<button type="button" class="a3d-prpbtn pri" data-prpact="present"'+(n?'':' disabled')+' title="'+(n?'Present the pages full screen, one at a time':'No pages to present yet')+'">Present</button>'+
    '<button type="button" class="a3d-prpbtn a3d-ptmore" data-prpact="more" aria-haspopup="menu" aria-label="Print, export and report" title="Print, export and report">\u22ef</button></div>';
  if(busy)h+='<div class="a3d-prpempty" role="status">'+bimEsc(busy)+'</div>';
  h+='<div class="a3d-pttabs" role="tablist" aria-label="Presentation">'+BIM_PT_TABS.map(function(t){
    var on=A3D_PTB.tab===t[0];
    return '<button type="button" class="u-tab" role="tab" data-pt="'+t[0]+'" aria-selected="'+on+'" tabindex="'+(on?0:-1)+'">'+t[1]+(t[0]==='pages'&&n?' <span class="a3d-prpcount">'+n+'</span>':'')+'</button>';
  }).join('')+'</div>';
  return h+BIM_PT_TABS.map(function(t){return '<div class="a3d-ptp" role="tabpanel" data-ptp="'+t[0]+'" aria-label="'+t[1]+'"'+(A3D_PTB.tab===t[0]?'':' hidden')+'>'+P[t[0]]+'</div>';}).join('');
}
function bimPtPick(k){
  if(!BIM_PT_TABS.some(function(t){return t[0]===k;}))return false;
  A3D_PTB.tab=k;
  return bimPresPanelRefresh();
}
/* Print, export and report */
function bimPtMore(b){
  var r=b.getBoundingClientRect(),n=bimPresSeq().length,L=n?[['Export PDF','pdf'],['Print set\u2026','print'],'-']:[];
  L.push(['Report\u2026','report'],['Make the design\'s sheets, and present them','design']);
  bimLtMenuOpen(r.left,r.bottom+4,L,function(k){bimPresAct(k,document.querySelector('.a3d-prp .a3d-ptmore'));});
  return true;
}
function bimPtWire(panel){
  panel.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('[data-pt]');if(b)bimPtPick(b.getAttribute('data-pt'));});
  panel.addEventListener('keydown',function(ev){
    var b=ev.target.closest&&ev.target.closest('[data-pt]'),i,e;
    if(!b||(ev.key!=='ArrowLeft'&&ev.key!=='ArrowRight'))return;
    ev.preventDefault();
    for(i=0;i<BIM_PT_TABS.length;i++)if(BIM_PT_TABS[i][0]===b.getAttribute('data-pt'))break;
    bimPtPick(BIM_PT_TABS[(i+(ev.key==='ArrowRight'?1:2))%3][0]);
    e=panel.querySelector('[data-pt][aria-selected="true"]');if(e)e.focus();
  });
}
export { A3D_PTB, bimPtHtml, bimPtMore, bimPtWire };
