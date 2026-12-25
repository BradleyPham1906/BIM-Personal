import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimUnAreaOr, bimUnFeet } from '../properties/units-project.js';
import { bimPfmLine, bimPfmMetrics, bimPfmTotals } from './proforma.js';
import { bimDlCosts, bimDlDeal, bimDlRate } from './deal.js';
import { A3D_REV, saveSoon } from '../core/objects-save.js';
import { bimUsageSummary, bimUsages } from './usages-live-areas.js';
import { bimDvFacts } from '../sheets/design-views.js';

  /* ================= __acad3dV214: the Pro forma panel (WO-05) =================
     docs/work-orders/v214/SPEC.md. Program, Pro forma: income lines (each a usage's measured area, NSA or GFA, from
     V131's usages, or a fixed quantity; a rate, periods a year, vacancy), operating costs, cost items and a cap rate;
     it shows gross and effective income, NOI, yield on cost, value at the cap rate, profit and margin on cost, worked
     again whenever the model's areas change. Every rate is the owner's: none is shipped as market data. USD; unlevered
     and stabilised, no financing or tax: a calculator, not a valuation. Saved with the project (A3D.proforma), each
     change one undo. */
  var BIM_PFM_BASES={sum:'a sum',lot:'by lot area',gba:'by gross area (GBA)',gfa:'by GFA',nsa:'by net area (NSA)',home:'by home',pct:'% of the building work'};
  var A3D_PFM={open:false,wired:false};
  function bimPfmNum(v,lo,hi){var x=+v;return typeof v!=='boolean'&&v!==''&&v!==null&&isFinite(x)&&x>=lo&&x<=hi?x:null;}
  /* the stored pro forma, as saved, kept only where its shape is right */
  function bimPfmClean(p){
    var out={lines:[],opex:null,cap:null,costs:[]},i,l,c;
    if(!p||typeof p!=='object')return out;
    if(Array.isArray(p.lines))for(i=0;i<p.lines.length&&out.lines.length<100;i++){
      l=p.lines[i];if(!l||typeof l!=='object')continue;
      out.lines.push({name:typeof l.name==='string'?l.name.slice(0,80):'',usage:typeof l.usage==='string'?l.usage.slice(0,60):'',
        basis:l.basis==='HOME'?'HOME':l.basis==='GFA'?'GFA':'NSA',qty:bimPfmNum(l.qty,0,1e9),rate:bimPfmNum(l.rate,-1e9,1e9),periods:bimPfmNum(l.periods,0,366),vacancy:bimPfmNum(l.vacancy,0,0.99)});
      if(l.id==='rent')out.lines[out.lines.length-1].id=l.id;
    }
    if(Array.isArray(p.costs))for(i=0;i<p.costs.length&&out.costs.length<100;i++){
      c=p.costs[i];if(!c||typeof c!=='object')continue;
      var row={name:typeof c.name==='string'?c.name.slice(0,80):''};
      if(typeof c.basis==='string'&&Object.prototype.hasOwnProperty.call(BIM_PFM_BASES,c.basis)){
        row.kind=c.kind==='land'||c.kind==='soft'?c.kind:'hard';
        row.basis=c.basis;row.rate=bimPfmNum(c.rate,-1e12,1e12);
        if(['land','build','soft'].indexOf(c.id)>=0)row.id=c.id;
      }else row.amount=bimPfmNum(c.amount,-1e12,1e12);
      out.costs.push(row);
    }
    if(bimPfmNum(p.opexPct,0,99)!=null)out.opexPct=+p.opexPct;
    out.opex=bimPfmNum(p.opex,0,1e12);out.cap=bimPfmNum(p.cap,0,1);
    return out;
  }
  function bimPfmData(){if(!A3D.proforma||!Array.isArray(A3D.proforma.lines))A3D.proforma=bimPfmClean(A3D.proforma);return A3D.proforma;}
  /* a line's quantity: its usage's measured area when it has one, else what was typed */
  function bimPfmQty(l,S){
    var i;
    if(!l.usage)return l.qty;
    for(i=0;i<S.rows.length;i++)if(S.rows[i].usage===l.usage){
      var r=S.rows[i];
      return l.basis==='HOME'?(r.values&&r.values.units||0):l.basis==='GFA'?r.GFA:r.NSA;
    }
    return 0;
  }
  /* everything the panel shows, worked out now */
  function bimPfmWork(){
    var P=bimPfmData(),S,lines,T,M,F,C,missing=[],D;
    try{S=bimUsageSummary(null);}catch(eU){console.warn('[BIM] Pro forma: the usages could not be measured',eU);S={rows:[]};}
    lines=P.lines.map(function(l){return {name:l.name,qty:bimPfmQty(l,S),rate:l.rate,periods:l.periods,vacancy:l.vacancy};});
    F=bimDvFacts();
    C=bimDlCosts(P.costs,{lot:F.site,gba:F.gba,gfa:F.gfa,nsa:F.nsa,homes:F.units});
    P.costs.forEach(function(c,i){
      if(c.basis&&C.rows[i].amount==null)missing.push(c.name||BIM_PFM_BASES[c.basis]);
    });
    if(P.costs.some(function(c){return c.basis;})&&!P.costs.some(function(c){
      return !c.basis?c.amount!=null:c.kind==='hard'&&c.basis!=='pct';
    }))missing.push('Building');
    T=bimPfmTotals(lines,P.opex);
    D=bimDlDeal({income:lines.some(function(l){return l.rate!=null&&l.qty>0;})?T.effective:null,
      opex:T.opex,opexPct:P.opexPct,cost:C.total,cap:P.cap,missing:missing});
    T.opex+=T.effective*(P.opexPct||0)/100;T.noi=T.effective-T.opex;
    M=bimPfmMetrics(T.noi,C.total,P.cap);
    if(missing.length)M.yieldOnCost=M.profit=M.marginOnCost=null;
    return {lines:lines.map(bimPfmLine).map(function(r,i){r.qty=lines[i].qty;return r;}),totals:T,cost:C.total,
      costs:C.rows,missing:missing,deal:D,metrics:M};
  }
  function bimPfmMoney(v){if(v===null||!isFinite(v))return 'Not available';var s=Math.round(Math.abs(v)).toString().replace(/\B(?=(\d{3})+(?!\d))/g,',');return (v<0?'-':'')+'$'+s;}
  function bimPfmPct(v){return v===null||!isFinite(v)?'Not available':(v*100).toFixed(2)+'%';}
  function bimPfmIn(k,v,w,ph){return '<input data-pfm="'+k+'" value="'+(v===null||v===undefined?'':bimEsc(String(v)))+'"'+(ph?' placeholder="'+ph+'"':'')+' style="width:'+(w||70)+'px" inputmode="decimal">';}
  function bimPfmRateOut(v,basis){
    var r=bimDlRate(v,basis,'m2',bimUnFeet()?'ft2':'m2');
    return r==null?null:+r.toFixed(4);
  }
  function bimPfmRateIn(path,v){
    var m=/^(lines|costs)\.(\d+)\.rate$/.exec(path),l=m&&bimPfmData()[m[1]][+m[2]];
    return !l||(m[1]==='lines'&&!l.usage)?v:bimDlRate(v,l.basis,bimUnFeet()?'ft2':'m2','m2');
  }
  function bimPfmSelect(path,v,choices){
    return '<select data-pfm="'+path+'">'+Object.keys(choices).map(function(k){
      return '<option value="'+k+'"'+(v===k?' selected':'')+'>'+choices[k]+'</option>';
    }).join('')+'</select>';
  }
  function bimPfmRender(){
    var d=document.getElementById('a3d-pfm'),P=bimPfmData(),W=bimPfmWork(),U=bimUsages(),h,i,l;
    if(!A3D_PFM.open){if(d)d.parentNode.removeChild(d);return;}
    if(!d){d=document.createElement('div');d.id='a3d-pfm';d.className='a3d-fop a3d-pfm';d.setAttribute('role','dialog');d.setAttribute('aria-label','Pro forma');document.body.appendChild(d);}
    h='<div class="a3d-fop-h"><b>Pro forma</b><span>USD, a year, unlevered: a calculator, not a valuation</span><button type="button" data-pfmact="close">Close</button></div>'+
      '<div class="a3d-pfm-sec">Income <button type="button" data-pfmact="addline">+ Line</button></div><div class="a3d-pfm-scroll"><table class="a3d-pfm-t"><tr><th>Name</th><th>Area of usage</th><th>Quantity</th><th>Rate</th><th>Periods</th><th>Vacancy</th><th>Effective</th><th></th></tr>';
    for(i=0;i<P.lines.length;i++){
      l=P.lines[i];var q=W.lines[i].qty||0;
      h+='<tr><td>'+bimPfmIn('lines.'+i+'.name',l.name,110,'Rent')+'</td><td><select data-pfm="lines.'+i+'.usage"><option value="">Typed quantity</option>'+
        U.map(function(u){return '<option value="'+bimEsc(u.id)+'"'+(u.id===l.usage?' selected':'')+'>'+bimEsc(u.name)+'</option>';}).join('')+'</select>'+
        (l.usage?' <select data-pfm="lines.'+i+'.basis"><option'+(l.basis==='NSA'?' selected':'')+'>NSA</option><option'+(l.basis==='GFA'?' selected':'')+'>GFA</option><option value="HOME"'+(l.basis==='HOME'?' selected':'')+'>Homes</option></select>':'')+'</td>'+
        '<td>'+(l.usage?'<span data-pfmqty="'+i+'">'+(l.basis==='HOME'?q+' homes':bimUnAreaOr(q,q.toFixed(1)+' m²'))+'</span>':bimPfmIn('lines.'+i+'.qty',l.qty,70))+'</td>'+
        '<td>'+bimPfmIn('lines.'+i+'.rate',l.usage?bimPfmRateOut(l.rate,l.basis):l.rate,70)+'</td><td>'+bimPfmIn('lines.'+i+'.periods',l.periods,44,'1')+'</td><td>'+bimPfmIn('lines.'+i+'.vacancy',l.vacancy,50,'0')+'</td>'+
        '<td class="n">'+bimPfmMoney(W.lines[i].effective)+'</td><td><button type="button" data-pfmdel="lines.'+i+'" aria-label="Remove line '+(i+1)+'">Remove</button></td></tr>';
    }
    h+='</table></div><div class="a3d-pfm-sec">Operating costs a year '+bimPfmIn('opex',P.opex,100,'0')+' and '+bimPfmIn('opexPct',P.opexPct,55)+' % of the income</div>'+
      '<div class="a3d-pfm-sec">Costs <button type="button" data-pfmact="addcost">+ Item</button></div><table class="a3d-pfm-t">';
    for(i=0;i<P.costs.length;i++){
      var c=P.costs[i],key='costs.'+i+'.',amt=W.costs[i].amount;
      h+='<tr><td>'+bimPfmIn(key+'name',c.name,110,'Construction')+'</td><td>'+
        (c.basis?bimPfmSelect(key+'kind',c.kind,{land:'Land',hard:'Building work',soft:'Soft cost'})+
          bimPfmSelect(key+'basis',c.basis,BIM_PFM_BASES)+bimPfmIn(key+'rate',bimPfmRateOut(c.rate,c.basis),90):
          'a sum '+bimPfmIn(key+'amount',amt,110))+'</td><td>'+(amt==null?'Price needed':bimPfmMoney(amt))+
        '</td><td><button type="button" data-pfmdel="costs.'+i+'" aria-label="Remove cost '+(i+1)+'">Remove</button></td></tr>';
    }
    h+='</table><div class="a3d-pfm-sec">Cap rate '+bimPfmIn('cap',P.cap,60)+' (a fraction)</div>'+
      '<dl class="a3d-pfm-r" data-pfmres="1">'+
      '<dt>Gross income</dt><dd>'+bimPfmMoney(W.totals.gross)+'</dd><dt>Effective income</dt><dd>'+bimPfmMoney(W.totals.effective)+'</dd>'+
      '<dt>Net operating income</dt><dd data-pfmnoi="1">'+bimPfmMoney(W.totals.noi)+'</dd><dt>Total cost</dt><dd>'+bimPfmMoney(W.cost)+(W.missing.length?' so far':'')+'</dd>'+
      '<dt>Yield on cost</dt><dd>'+bimPfmPct(W.metrics.yieldOnCost)+'</dd><dt>Value at the cap rate</dt><dd>'+bimPfmMoney(W.metrics.value)+'</dd>'+
      '<dt>Profit</dt><dd>'+bimPfmMoney(W.metrics.profit)+'</dd><dt>Margin on cost</dt><dd>'+bimPfmPct(W.metrics.marginOnCost)+'</dd></dl>'+
      '<div class="a3d-fop-note">Prices by area are a square '+(bimUnFeet()?'foot':'metre')+'. Every rate is yours.</div>';
    d.innerHTML=h;
  }
  function bimPfmOpen(){A3D_PFM.open=true;bimPfmWire();bimPfmRender();return true;}
  function bimPfmClose(){A3D_PFM.open=false;bimPfmRender();}
  /* one field set: "lines.0.rate", "opex", ... ; one undo */
  function bimPfmSet(path,v){
    var P=bimPfmData(),k=String(path).split('.'),T,f,c;
    if(k.length===3){T=P[k[0]];if(!T||!T[+k[1]])return false;f=k[2];}
    else if(k.length===1&&(k[0]==='opex'||k[0]==='opexPct'||k[0]==='cap')){T=null;f=k[0];}
    else return false;
    c=JSON.parse(JSON.stringify(P));
    if(T)c[k[0]][+k[1]][f]=v;else c[f]=v;
    if(k[0]==='costs'&&f==='amount'){delete c.costs[+k[1]].basis;delete c.costs[+k[1]].rate;}
    c=bimPfmClean(c);
    pushUndo();A3D.proforma=c;saveSoon();bimPfmRender();
    return true;
  }
  function bimPfmAdd(kind){
    var P=bimPfmData();
    pushUndo();
    if(kind==='line')P.lines.push({name:'',usage:'',basis:'NSA',qty:null,rate:null,periods:12,vacancy:0.05});
    else P.costs.push({name:'',kind:'hard',basis:'sum',rate:null});
    saveSoon();bimPfmRender();
    return true;
  }
  function bimPfmDel(path){
    var P=bimPfmData(),k=String(path).split('.');
    if(!P[k[0]]||!P[k[0]][+k[1]])return false;
    pushUndo();P[k[0]].splice(+k[1],1);saveSoon();bimPfmRender();
    return true;
  }
  /* the model changed: the open panel works again (paint calls this) */
  function bimPfmTick(){
    if(!A3D_PFM.open)return;
    var key=A3D_REV+'|'+JSON.stringify(A3D.proforma||null);
    if(key===A3D_PFM.key)return;
    A3D_PFM.key=key;
    var a=document.activeElement;
    if(a&&a.closest&&a.closest('#a3d-pfm'))return;   /* never while a field is being typed in */
    bimPfmRender();
  }
  function bimPfmWire(){
    if(A3D_PFM.wired)return;
    A3D_PFM.wired=true;
    document.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('#a3d-pfm [data-pfmact],#a3d-pfm [data-pfmdel]'):null,a;
      if(!b)return;
      if(b.hasAttribute('data-pfmdel')){bimPfmDel(b.getAttribute('data-pfmdel'));return;}
      a=b.getAttribute('data-pfmact');
      if(a==='close')bimPfmClose();else if(a==='addline')bimPfmAdd('line');else if(a==='addcost')bimPfmAdd('cost');
    });
    document.addEventListener('change',function(ev){
      var t=ev.target,k=t&&t.getAttribute?t.getAttribute('data-pfm'):null,v;
      if(!k||!t.closest('#a3d-pfm'))return;
      v=t.value;
      if(!/\.(name|usage|basis|kind)$/.test(k)){v=v.replace(/[$,\s%]/g,'');v=v===''?null:+v;if(v!==null&&!isFinite(v)){a3dToast('Not a number: '+t.value);bimPfmRender();return;}}
      bimPfmSet(k,bimPfmRateIn(k,v));
    });
  }
export {
  bimPfmAdd, bimPfmClean, bimPfmClose, bimPfmData, bimPfmMoney, bimPfmOpen, bimPfmRateOut, bimPfmRender,
  bimPfmSet, bimPfmTick, bimPfmWork
};
