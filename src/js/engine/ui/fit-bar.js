/* fit-bar.js -- V402 (docs/work-orders/v402/SPEC.md): the room the step's toolbar has between the left panel and whatever stands at the
   right, and how many of its tools fit in it; the rest go under More. Pure: the wiring is in clean-screen.js. */
/* the free room, {x, w}. o: {w: the page's width, left: where the left panel ends, right: what a panel takes at the right, nav: the zoom buttons' width, gap} */
function bimFbRoom(o){
  var g=o.gap||0,x=(o.left||0)+g,end=o.w-(o.right||0)-g-(o.nav?o.nav+g:0);
  return {x:x,w:Math.max(0,end-x)};
}
/* the first n tools that fit, and whether More is there for the rest; none jumps the order */
function bimFbFit(sizes,room,gap,more){
  var i,sum=0,n=0;
  for(i=0;i<sizes.length;i++)sum+=sizes[i]+(i?gap:0);
  if(sum<=room)return {n:sizes.length,more:false};
  sum=more;
  for(i=0;i<sizes.length;i++){sum+=sizes[i]+gap;if(sum>room)break;n++;}
  return {n:n,more:true};
}
export { bimFbFit, bimFbRoom };
