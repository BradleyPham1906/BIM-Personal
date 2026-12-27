/* press-wait.js -- V373 (docs/work-orders/v373/SPEC.md): a tool pressed before its building is open, the pure part: what the
   waiting press does next. bim/bim-press.js asks it and does it. */

/* WO-01: {ready, open, building, started, there, off, ms, max} -> 'press', 'wait', 'new' (start an empty building) or 'stop' */
function bimPwNext(s){
  if(s.ready&&s.there&&!s.off)return 'press';
  if(s.ms>=s.max)return 'stop';
  if(!s.ready)return 'wait';
  if(s.open)return s.there?'stop':'wait';
  return s.building||s.started?'wait':'new';
}
/* why a tool is off, '' when it is on. BimCraft 0.16 keeps its drawing tools on with nothing open, where a press brings up its own New
   building window: for one that draws (its row in hub/bim-tools.js says so), no building open is a reason to wait, as it was in 0.13 */
function bimPwOff(off,draws,open){
  return off||(draws&&!open?'Open an IFC first.':'');
}
export { bimPwNext, bimPwOff };
