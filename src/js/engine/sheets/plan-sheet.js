/* plan-sheet.js -- V373 (docs/work-orders/v373/SPEC.md): the sheet a plan is printed on, the pure part: its scale and which way
   up the A3 is, and the scale written into the PDF for a reader to measure by. */

/* WO-04: w by d metres on an A3 with a 10 mm margin -> {den, W, H}: the scale 1:den, the paper in mm; null when it does not fit */
function bimPlSheet(w,d){
  var S=[50,100,200,250,500,1000,2000,2500,5000],i,a,b;
  function ok(v){return typeof v==='number'&&isFinite(v)&&v>0;}
  if(!ok(w)||!ok(d))return null;
  for(i=0;i<S.length;i++){
    a=w*1000/S[i]-1e-6;b=d*1000/S[i]-1e-6;
    if(a<=400&&b<=277)return {den:S[i],W:420,H:297};
    if(a<=277&&b<=400)return {den:S[i],W:297,H:420};
  }
  return null;
}
/* WO-05: {den, W, H in points, unit} -> the page's viewport with its measure, as MarkupCraft writes and reads one */
function bimPlMeasure(o){
  var u=o.unit==='ft'?'ft':'m',c;
  if(!(o.den>0))return '';
  c=25.4/72*o.den/(u==='ft'?304.8:1000);
  function n(U,C,D){return '[<< /Type /NumberFormat /U ('+U+') /C '+C+' /D '+D+' >>]';}
  return '/VP [<< /Type /Viewport /BBox [0 0 '+o.W+' '+o.H+'] /Name (Plan) /Measure << /Type /Measure /Subtype /RL /R (1:'+o.den+') /X '+n(u,c.toFixed(10),1000)+' /D '+n(u,1,1000)+' /A '+n('sq '+u,1,100)+' >> >>]';
}
export { bimPlMeasure, bimPlSheet };
