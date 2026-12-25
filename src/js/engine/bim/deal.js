/* __acad3dV375: cost and income from the measured design and the owner's rates. */

function bimDlCosts(items,Q){
  var hard=0,total=0,missing=[];
  function num(x){return typeof x==='number'&&isFinite(x);}
  var rows=items.map(function(c){
    var b=c.basis,q=b==='sum'?1:Q[b==='home'?'homes':b];
    var a=!b?c.amount:(b!=='pct'&&num(q)&&num(c.rate)?q*c.rate:null);
    if(c.kind==='hard'&&b!=='pct')hard=hard!=null&&num(a)?hard+a:null;
    return {name:c.name,amount:num(a)?a:null};
  });
  rows.forEach(function(r,i){
    var c=items[i];
    if(c.basis==='pct'&&hard!=null&&num(c.rate))r.amount=hard*c.rate/100;
    if(r.amount==null)missing.push(r.name);else total+=r.amount;
  });
  return {rows:rows,total:total,missing:missing};
}

function bimDlDeal(W){
  var needs=[],cost=W.cost>0&&!W.missing.length?W.cost:null;
  var noi=W.income==null?null:W.income-(W.opex||0)-W.income*(W.opexPct||0)/100;
  var value=noi!=null&&W.cap>0?noi/W.cap:null,profit=value!=null&&cost?value-cost:null;
  if(noi==null)needs.push('rent');
  if(!cost)needs.push('cost');
  if(!(W.cap>0))needs.push('cap');
  return {noi:noi,yield:noi!=null&&cost?noi/cost:null,value:value,profit:profit,
    margin:profit==null?null:profit/cost,needs:needs};
}

function bimDlRate(rate,basis,from,to){
  if(typeof rate!=='number'||!isFinite(rate))return null;
  if(from===to||!/^(lot|gba|gfa|nsa)$/i.test(basis))return rate;
  return from==='ft2'?rate/0.09290304:rate*0.09290304;
}

function bimDlRead(P){
  function pct(x){return x==null?null:+(100*x).toFixed(10);}
  var r=P.lines.filter(function(l){return l.id==='rent';})[0]||{};
  var e={use:r.usage||'',by:r.basis==='HOME'?'home':'area',rent:r.rate==null?null:r.rate,
    vacancy:pct(r.vacancy),opex:P.opexPct==null?null:P.opexPct,land:null,build:null,soft:null,cap:pct(P.cap)};
  P.costs.forEach(function(c){
    if(['land','build','soft'].indexOf(c.id)>=0&&c.rate!=null)e[c.id]=c.rate;
  });
  return e;
}

function bimDlWrite(P,k,v,use){
  var p=JSON.parse(JSON.stringify(P)),r,c;
  var def={land:['Land','land','sum'],build:['Building','hard','gba'],soft:['Soft costs','soft','pct']};
  if(k==='opex')p.opexPct=v;
  else if(k==='cap')p.cap=v==null?null:v/100;
  else if(Object.prototype.hasOwnProperty.call(def,k)){
    c=p.costs.filter(function(x){return x.id===k;})[0];
    if(!c){
      c={id:k,name:def[k][0],kind:def[k][1],basis:def[k][2]};
      p.costs.push(c);
    }
    c.rate=v;
  }else if(['use','by','rent','vacancy'].indexOf(k)>=0){
    r=p.lines.filter(function(x){return x.id==='rent';})[0];
    if(!r){
      r={id:'rent',name:'Rent',usage:use,basis:'NSA',qty:null,rate:null,periods:12,vacancy:null};
      p.lines.unshift(r);
    }
    if(k==='use')r.usage=v;
    if(k==='by')r.basis=v==='home'?'HOME':'NSA';
    if(k==='rent')r.rate=v;
    if(k==='vacancy')r.vacancy=v==null?null:v/100;
  }
  return p;
}
export { bimDlCosts, bimDlDeal, bimDlRate, bimDlRead, bimDlWrite };
