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
export { bimPwNext };
