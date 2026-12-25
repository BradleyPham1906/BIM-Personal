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
