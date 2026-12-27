/* object-menu.js -- V376 B5 (docs/work-orders/v376/SPEC.md): the rows of the menu a right click opens, and why one is off. Pure.
   F: {n selected, locked how many of them are, mass, straight, storeys, most, face, full, kind} for a selection (V391: up, can it go to another storey; twins, is it a linked copy);
   {lot, own, hidden, undo, any} for the ground (V393: clip, is anything copied; roof, is it a building that a paste goes onto; prop, is it the lot;
   last, the last commands as rows). A row: {k, t, off (the reason, or ''), sep (a line above it)}. */
function bimOmRows(F){
  var R=[],all=F.locked>=F.n,one=F.n===1,pin=all?'It is locked':'';
  function add(k,t,off,sep){R.push({k:k,t:t,off:off||'',sep:!!sep});}
  if(!F.n){
    if(F.lot){add('lot','Use this lot','');add('join','Merge with the next lot...','');}
    if(F.lot||F.own)add('shape',F.part?'Make a shape from '+F.part:'Make a shape from the lot','');   /* V393 */
    if(F.own)add('split',F.part?'Smaller lots...':'Split into smaller lots','');   /* V397 */
    add('mass','Draw a mass','',!!(F.lot||F.own));
    if(F.clip)add('paste','Paste here','');
    add('showall','Show all'+(F.hidden?' ('+F.hidden+' hidden)':''),F.hidden?'':'Nothing is hidden');
    add('fit','Zoom to fit',F.any?'':'Nothing is drawn yet');
    if(F.any)add('choose','Choose all...','');
    add('undo','Undo',F.undo?'':'Nothing to undo');
    return R.concat((F.last||[]).map(function(r,i){return {k:r.k,t:r.t,off:'',sep:!i};}));
  }
  add('clip','Copy','');
  add('copy','Duplicate','');   /* V393: it was called Copy; Copy now waits for a Paste */
  if(F.clip&&one)add('paste',F.roof?'Paste on top':'Paste here','');
  if(one&&F.prop)add('shape','Make a shape from the lot','');
  if(F.up)add('up','Copy to the storey above','');   /* V391 */
  if(F.up)add('down','Copy to the storey below','');
  if(F.twins)add('unique','Make unique','');
  add('turn','Turn 90 degrees',pin);
  if(!one)add('even','Space evenly',F.n<3?'Select three or more':'');   /* V380 */
  if(!one)add('gap','Set the gap...','');   /* V383 */
  if(one&&F.mass){
    var so=pin||(F.straight?'':'Not straight up');
    add('more','One storey more',so||(F.storeys>=F.most?'As many as a mass can have':''),true);
    add('less','One storey less',so||(F.storeys<=1?'It has one storey':''));
    add('use','Use...',pin);
  }
  add('push','Push a face',pin||(one?(F.face?'':'It has no face to push'):'Choose one object'),!(one&&F.mass));
  add('zoom','Zoom to it','',true);
  add('same','Select the same...','');   /* V393 */
  add('only','Show only this','');
  add('hide','Hide','');
  if(F.hidden)add('showall','Show all ('+F.hidden+' hidden)','');
  add('lock',all?'Unlock':'Lock','');
  add('props','Properties','');
  add('handles',F.full?'Simple handles':'All handles','');
  (F.last||[]).slice(0,1).forEach(function(r){add(r.k,r.t,'',true);});
  add('delete','Delete',pin,true);
  return R;
}
/* the row the arrow keys go to from i: the next one that can run, round the ends */
function bimOmStep(R,i,d){
  var n=R.length,k=i,c;
  for(c=0;c<n;c++){
    k=i<0&&c===0?(d>0?0:n-1):(k+d+n)%n;
    if(!R[k].off)return k;
  }
  return -1;
}
export { bimOmRows, bimOmStep };
