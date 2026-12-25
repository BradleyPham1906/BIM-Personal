import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import {
  bimPfmClean, bimPfmData, bimPfmMoney, bimPfmRateOut, bimPfmRender, bimPfmWork
} from './proforma-panel.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimUnFeet } from '../properties/units-project.js';
import { bimSaToday } from '../site-analysis/workspace.js';
import { bimDlRate, bimDlRead, bimDlWrite } from './deal.js';
import { saveSoon } from '../core/objects-save.js';
import { bimUsageSummary } from './usages-live-areas.js';

/* __acad3dV375: yield on cost, backed by the project pro forma. */

function bimDcRows(){
  return bimUsageSummary(null).rows.slice().sort(function(a,b){return b.NSA-a.NSA;});
}
function bimDcBasis(k,E){return k==='build'?'gba':k==='rent'&&E.by==='area'?'nsa':'';}
function bimDcValue(k,E){
  var b=bimDcBasis(k,E),v=b?bimPfmRateOut(E[k],b):E[k];
  return v==null?'':String(v);
}
function bimDcValid(k,v){
  if(v==null)return true;
  if(typeof v!=='number'||!isFinite(v)||v<0)return false;
  if(k==='vacancy'||k==='opex')return v<=99;
  if(k==='cap')return v>0&&v<=50;
  return k!=='soft'||v<=500;
}
function bimDcCommit(P){
  pushUndo();A3D.proforma=bimPfmClean(P);saveSoon();bimPfmRender();
  var v=bimDlRead(A3D.proforma);
  delete v.use;
  try{localStorage.setItem('a3d-deal-v1',JSON.stringify({at:bimSaToday(),v:v}));}
  catch(e){console.warn('[BIM] Prices could not be kept',e);}
  bimDcLive();
}
function bimDcSet(k,text){
  var P=bimPfmData(),E=bimDlRead(P),v=text,b=bimDcBasis(k,E),use;
  if(!Object.prototype.hasOwnProperty.call(E,k))return false;
  if(k!=='use'&&k!=='by'){
    v=String(text).replace(/[$,%\s]/g,'');v=v===''?null:+v;
    if(!bimDcValid(k,v)){a3dToast('Check that number');bimDcFill();return false;}
    if(b&&v!=null&&String(v)===bimDcValue(k,E))return true;
    if(b)v=bimDlRate(v,b,bimUnFeet()?'ft2':'m2','m2');
  }
  if(E[k]===v)return true;
  use=E.use||(bimDcRows()[0]||{}).usage||'';
  P=bimDlWrite(P,k,v,use);
  if(k==='by')P=bimDlWrite(P,'rent',null,use);
  bimDcCommit(P);
  if(k==='by')bimDcFill();
  return true;
}
function bimDcChip(D){return D.yield==null?'Add prices':'Yield '+(D.yield*100).toFixed(2)+' %';}
function bimDcResults(){
  var P=bimPfmData(),W=bimPfmWork(),D=W.deal,needs=[],h,n;
  function row(name,v){return '<tr><th>'+name+'</th><td>'+(v==null?'\u2014':bimPfmMoney(v))+'</td></tr>';}
  h='<table>'+row('Total cost',W.missing.length||!W.cost?null:W.cost)+row('Income after running costs, a year',D.noi)+
    '<tr><th>Yield on cost</th><td><b>'+(D.yield==null?'\u2014':(D.yield*100).toFixed(2)+' %')+'</b></td></tr>';
  if(P.cap&&W.cost)h+=row('Value at the cap rate',D.value)+row('Profit',D.profit);
  h+='</table>';
  if(P.costs.length&&!P.costs.some(function(c){return c.basis?c.kind==='land'&&c.rate!=null:c.amount!=null;}))
    h+='<p>Land is not counted yet.</p>';
  if(D.noi==null)needs.push('the rent');
  if(W.missing.length)needs.push('the price of '+bimEsc(W.missing.join(', ')));
  else if(!W.cost)needs.push('the costs');
  if(needs.length)h+='<p>Still needed: '+needs.join('; ')+'.</p>';
  n=P.lines.concat(P.costs).filter(function(l){return !l.id;}).length;
  if(n)h+='<p>'+n+(n===1?' other line of the Pro forma is':' other lines of the Pro forma are')+' counted too.</p>';
  return h;
}
function bimDcHtml(){
  var E=bimDlRead(bimPfmData()),rows=bimDcRows(),use=E.use||(rows[0]||{}).usage,unit=bimUnFeet()?'ft\u00b2':'m\u00b2';
  var h='<div class="a3d-dc"><b>Yield on cost</b>';
  if(!rows.length)return h+'<p>Draw a mass first: the prices are for its areas.</p></div>';
  function option(k,t,on){return '<option value="'+bimEsc(k)+'"'+(k===on?' selected':'')+'>'+bimEsc(t)+'</option>';}
  function input(k,t,extra){
    return '<label><span>'+t+'</span><input type="text" inputmode="decimal" autocomplete="off" data-dc="'+k+'" value="'+
      bimEsc(bimDcValue(k,E))+'">'+(extra||'')+'</label>';
  }
  var last=bimDcLast();
  if(!bimDcAny(E)&&last&&bimDcAny(last.v))h+='<button type="button" class="a3d-btn a3d-btn-pri" data-paact="dc:last">Use my prices of '+bimEsc(last.at)+'</button>';
  h+=input('rent','Rent, a month','<select data-dc="by" aria-label="The rent is">'+option('area','$ a '+unit,E.by)+option('home','$ a home',E.by)+'</select>');
  if(rows.length>1||use!==rows[0].usage)h+='<label><span>The rent is for</span><select data-dc="use">'+
    rows.map(function(r){return option(r.usage,r.name,use);}).join('')+'</select></label>';
  return h+input('vacancy','Vacancy, %')+input('opex','Running costs, % of income')+input('land','Land, $')+
    input('build','Building, $ a '+unit+' of gross area')+input('soft','Soft costs, % of building')+input('cap','Cap rate, %')+
    '<div data-dcres="1" aria-live="polite">'+bimDcResults()+'</div>'+
    '<div class="a3d-pacb"><button type="button" class="a3d-btn" data-paact="dc:lines">All lines</button></div>'+
    '<small>A calculator, not a valuation: no loan and no tax. The prices are yours; none comes with the app.</small></div>';
}
function bimDcFill(){
  var E=bimDlRead(bimPfmData());
  document.querySelectorAll('#a3d-pacard input[data-dc]').forEach(function(t){t.value=bimDcValue(t.getAttribute('data-dc'),E);});
}
function bimDcLive(){
  var el=document.querySelector('#a3d-pacard [data-dcres]'),h;
  if(!el)return false;
  h=bimDcResults();
  if(el._last!==h){el.innerHTML=h;el._last=h;}
  return true;
}

function bimDcAny(E){
  return ['rent','vacancy','opex','land','build','soft','cap'].some(function(k){return E[k]!=null&&bimDcValid(k,E[k]);});
}
function bimDcLast(){
  try{
    var raw=localStorage.getItem('a3d-deal-v1'),x;
    if(raw==null)return null;
    x=JSON.parse(raw);
    if(x&&x.v&&typeof x.v==='object'&&!Array.isArray(x.v)&&typeof x.at==='string'&&
      /^\d{4}-\d\d-\d\d$/.test(x.at)&&new Date(x.at).toISOString().slice(0,10)===x.at)return x;
    throw new Error('Invalid saved prices');
  }catch(e){console.warn('[BIM] Last prices could not be read',e);return null;}
}
function bimDcUseLast(){
  var last=bimDcLast(),P=bimPfmData(),E=bimDlRead(P),use=E.use||(bimDcRows()[0]||{}).usage||'',changed=false;
  if(!last||!bimDcAny(last.v))return false;
  var v=last.v;
  if(E.rent==null&&(v.by==='home'||v.by==='area')&&v.by!==E.by)P=bimDlWrite(P,'by',v.by,use);
  ['rent','vacancy','opex','land','build','soft','cap'].forEach(function(k){
    if(E[k]==null&&v[k]!=null&&bimDcValid(k,v[k])){P=bimDlWrite(P,k,v[k],use);changed=true;}
  });
  if(changed)bimDcCommit(P);
  return changed;
}
export { bimDcChip, bimDcHtml, bimDcLive, bimDcSet, bimDcUseLast };
