import { BIM_RT_FT2, bimRtKey } from '../bim/room-table.js';
import { bimClText } from './claude-link.js';

/* claude-rooms.js -- V399 (docs/work-orders/v399/SPEC.md): a client's brief as Claude sends it, checked, and the card that shows it. Pure. An
   area is that of one room, in square metres from here on. */
var BIM_CLR_MOST=120,BIM_CLR_BIG=200000;
/* suggest_rooms: {rows: [{what: its key, name, area (null: the brief gives none), count, dept, where, own, check}], out: [names], units, source, note} or {error} */
function bimClReadRooms(a){
  var u=a&&a.units==='sq ft'?BIM_RT_FT2:a&&a.units==='m2'?1:0,L=a&&a.rooms||[],X=a&&a.take_out||[],out={rows:[],units:a&&a.units,source:'',note:''},seen={},i,q,n,k,v,c;
  if(!u)return {error:'Say units: "sq ft" or "m2".'};
  out.source=bimClText(a.source,160);out.note=bimClText(a.left_out,400);
  if(!out.source)return {error:'Say the source: the brief, or what the person asked for.'};
  if(!Array.isArray(L)||!Array.isArray(X)||!(L.length+X.length))return {error:'Give at least one room.'};
  if(L.length+X.length>BIM_CLR_MOST)return {error:'At most '+BIM_CLR_MOST+' lines at a time.'};
  for(i=0;i<L.length;i++){
    q=L[i]||{};n=bimClText(q.name,60);k=bimRtKey(n);v=q.area;c=q.count;
    if(!n)return {error:'Every line needs a name.'};
    if(seen['k'+k])return {error:'"'+n+'" is there twice. One line for each kind of room, with how many.'};
    seen['k'+k]=1;
    if(v!==undefined&&v!==null&&!(typeof v==='number'&&v*u>0.1&&v*u<=BIM_CLR_BIG))return {error:'The area of "'+n+'" is not one the app can use.'};
    if(!(typeof c==='number'&&c===Math.round(c)&&c>=1&&c<=500))return {error:'How many of "'+n+'": a whole number from 1 to 500.'};
    out.rows.push({what:k,name:n,area:v>0?v*u:null,count:c,dept:bimClText(q.department,60),where:bimClText(q.where,120),own:q.basis==='assumed',check:q.check===true});
  }
  for(i=0;i<X.length;i++){
    n=bimClText(X[i],60);k=bimRtKey(n);
    if(seen['k'+k])return {error:'"'+n+'" is both a line and one to take out.'};
    seen['k'+k]=1;out.rows.push({what:k,name:n,out:true});
  }
  return out;
}
/* what the ticked lines come to: {n: rooms, area, some: one has no area} */
function bimClRoomsSum(rows){
  var s={n:0,area:0,some:false};
  rows.forEach(function(r){if(r.off||r.out)return;s.n+=r.count;if(r.area)s.area+=r.area*r.count;else s.some=true;});
  return s;
}
/* the card. area(m2) as text; a row's now: {count, area, dept}, the line there is, or null */
function bimClRoomsHtml(A,area,esc){
  var s=bimClRoomsSum(A.rows),dept=null;
  function say(count,a){return (count===1?'':count+' \u00d7 ')+(a?area(a):'no area');}
  return '<p>From '+esc(A.source)+'</p><ul class="a3d-clrows">'+A.rows.map(function(r,i){
    var h='',next=r.out?'take out':say(r.count,r.area),now=r.now?say(r.now.count,r.now.area):'',d=r.out?'Taken out of the program':r.dept||'No department';
    if(d!==dept){dept=d;h='<li class="dept">'+esc(d)+'</li>';}
    return h+'<li><label><input type="checkbox" data-clrow="'+i+'"'+(r.off?'':' checked')+'><span>'+esc(r.name)+'</span><b>'+esc(next)+'</b></label>'+
      '<div>'+(r.out?'Now '+esc(now)+'. Rooms already drawn stay':(now===''?'New':now===next&&r.now.dept===r.dept?'The same as now':'Now '+esc(now)+(r.now.dept!==r.dept&&r.now.dept?', '+esc(r.now.dept):''))+(r.where?'. '+esc(r.where):''))+'</div>'+
      (r.own?'<div class="warn">Claude\u2019s own figure: the brief does not give it</div>':'')+(r.check?'<div class="warn">Claude is not sure of this one: check it in the brief</div>':'')+'</li>';
  }).join('')+'</ul>'+(s.n?'<p>'+s.n+(s.n===1?' room':' rooms')+(s.area?', '+esc(area(s.area))+' in all':'')+(s.some&&s.area?', not counting those without an area':'')+'</p>':'')+
    (A.note?'<p class="warn">Not in these lines: '+esc(A.note)+'</p>':'');
}
export { bimClReadRooms, bimClRoomsHtml };
