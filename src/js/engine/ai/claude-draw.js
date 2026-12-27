import { A3D } from '../core/state.js';
import { A3D_PLOT } from '../layers/layer-rules.js';
import { toScreen } from '../io/import-entry.js';
import { bimClRings } from './claude-tools.js';
import { A3D_CL } from './claude-link-run.js';
import { A3D_AS } from './assist-run.js';

/* claude-draw.js -- V398 (docs/work-orders/v398/SPEC.md): what Claude suggests, over the drawing. */
/* the shape a change would make, over the drawing until the person has chosen; never on a sheet or a print.
   One the assistant asks about, and one a Claude outside asks about */
function drawClaudeAsk(ctx,V,W,H){
  var L=[];
  [A3D_CL.ask,A3D_AS.wait&&A3D_AS.wait.q].forEach(function(q){if(q&&q.p.at)L=L.concat(bimClRings(q.p.at));});
  if(!L.length||A3D.sheetCapture||A3D_PLOT.on)return;
  ctx.save();ctx.strokeStyle='#d9773c';ctx.fillStyle='rgba(217,119,60,0.16)';ctx.lineWidth=2;ctx.setLineDash([7,4]);
  L.forEach(function(s){
    [s.y0,s.y1].forEach(function(y,k){
      ctx.beginPath();
      s.ring.forEach(function(p,j){var c=toScreen([p[0],y,p[1]],V,W,H);if(j)ctx.lineTo(c[0],c[1]);else ctx.moveTo(c[0],c[1]);});
      ctx.closePath();if(k)ctx.fill();ctx.stroke();
    });
    ctx.beginPath();
    if(s.ring.length<=24)s.ring.forEach(function(p){var a=toScreen([p[0],s.y0,p[1]],V,W,H),b=toScreen([p[0],s.y1,p[1]],V,W,H);ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);});
    ctx.stroke();
  });
  ctx.restore();
}
export { drawClaudeAsk };
