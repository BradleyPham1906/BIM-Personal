import { A3D } from '../core/state.js';
import { bimThemeStore } from '../core/storage-theme.js';
import { A3D_PLOT } from '../layers/layer-rules.js';
import { paint } from '../map/terrain-3d.js';
import { bimObApply } from './openbridge-ui.js';

/* light-look.js -- V394 (docs/work-orders/v394/SPEC.md): light or dark by one press in the top bar, and a light ground for the drawing in the
   light look. The model keeps its own colours. Analyze has its own two looks (site-analysis/analysis-workspace.js) and a sheet is always paper. */
var BIM_LK={ground:'#eef0f2',grid:'#d8dce0'};
function bimLkLight(){return document.body.classList.contains('light-theme');}
/* the drawing stands on a light ground now */
function bimLkOn(){return bimLkLight()&&!A3D.sheetCapture&&!A3D_PLOT.on;}
function bimLkGround(){return bimLkOn()?BIM_LK.ground:null;}
function bimLkGrid(){return bimLkOn()?BIM_LK.grid:'#282c31';}
/* a line's colour made to read on the light ground: as it is when it is dark enough, else its own hue darkened to 3 to 1 or better */
function bimLkLum(c){return c.reduce(function(s,v,i){v/=255;return s+(v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4))*[0.2126,0.7152,0.0722][i];},0);}
function bimLkDark(col){
  var m=/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(col||''),r=!m&&/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(col||''),c,k=1,q;
  if(!m&&!r)return col;
  c=[1,2,3].map(function(i){return m?parseInt(m[i],16):+r[i];});q=c;
  while(0.92/(bimLkLum(q)+0.05)<3.2&&k>0.1){k-=0.05;q=c.map(function(v){return Math.round(v*k);});}   /* 0.92: the ground's 0.87 and the 0.05 of the rule */
  if(k===1)return col;
  return m?'#'+q.map(function(v){return ('0'+v.toString(16)).slice(-2);}).join(''):'rgba('+q.join(',')+','+(r[4]===undefined?1:r[4])+')';
}
function bimLkInk(col){return bimLkOn()?bimLkDark(col):col;}
/* the app's own light or dark, OpenBridge's palette off; kept in this browser */
function bimLkSet(light){
  bimObApply(null);
  document.body.classList.toggle('light-theme',!!light);
  bimThemeStore(!!light);
  bimLkSync();paint();
  return bimLkLight();
}
function bimLkSync(){
  var b=document.querySelector('#a3d-cbar [data-cs="light"]'),on=bimLkLight();
  if(!b)return;
  b.setAttribute('aria-pressed',String(on));b.title=on?'Dark look':'Light look';b.setAttribute('aria-label',b.title);
}
function bimLkBtn(){
  return '<button type="button" data-cs="light" class="a3d-cb a3d-clight"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path class="half" d="M12 4a8 8 0 0 1 0 16z"/></svg></button>';
}
export { bimLkBtn, bimLkGrid, bimLkGround, bimLkInk, bimLkLight, bimLkSet, bimLkSync };
