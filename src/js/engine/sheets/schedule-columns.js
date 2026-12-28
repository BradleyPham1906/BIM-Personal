/* schedule-columns.js -- V413 (docs/work-orders/v413/SPEC.md): how wide each column of a schedule drawn on a sheet is. It was the same for all of them, so a long
   heading ran over the next one. Pure; sheets/sheets.js draws with it. */
/* need: what each column's longest text takes, its margins with it; w: what there is. {k: the text's size, 1 or less; cols: [{x, w}]}. What is left over is shared
   out; where there is too little the text gets smaller, to `least` of its size, and past that every column gives up the same share */
function bimScCols(need,w,least){
  var sum=need.reduce(function(s,v){return s+v;},0),n=need.length,k=sum>w&&sum>0?Math.max(least,w/sum):1,more=sum<=w&&n?(w-sum)/n:0,f=sum>w&&sum>0?w/sum:1,x=0;
  return {k:k,cols:need.map(function(v){var c={x:x,w:v*f+more};x+=c.w;return c;})};
}
/* a text cut to a width, with an ellipsis; len measures one */
function bimScCut(t,w,len){
  t=String(t);
  if(len(t)<=w)return t;
  while(t.length>1&&len(t+'\u2026')>w)t=t.slice(0,-1);
  return t+'\u2026';
}
export { bimScCols, bimScCut };
