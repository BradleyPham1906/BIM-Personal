/* object-menu.js -- V376 B5 (docs/work-orders/v376/SPEC.md): the rows of the menu a right click opens, and why one is off. Pure.
   F: {n selected, locked how many of them are, mass, straight, storeys, most, face, full, kind} for a selection (V391: up, can it go to another storey; twins, is it a linked copy);
   {lot, hidden, undo, any} for the ground. A row: {k, t, off (the reason, or ''), sep (a line above it)}. */
function bimOmRows(F){
  var R=[],all=F.locked>=F.n,one=F.n===1,pin=all?'It is locked':'';
  function add(k,t,off,sep){R.push({k:k,t:t,off:off||'',sep:!!sep});}
  if(!F.n){
    if(F.lot)add('lot','Use this lot','');
    add('mass','Draw a mass','',!!F.lot);
    add('showall','Show all'+(F.hidden?' ('+F.hidden+' hidden)':''),F.hidden?'':'Nothing is hidden');
    add('fit','Zoom to fit',F.any?'':'Nothing is drawn yet');
    add('undo','Undo',F.undo?'':'Nothing to undo');
    return R;
  }
  add('copy','Copy','');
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
  add('hide','Hide','');
  add('lock',all?'Unlock':'Lock','');
  add('props','Properties','');
  add('handles',F.full?'Simple handles':'All handles','');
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
