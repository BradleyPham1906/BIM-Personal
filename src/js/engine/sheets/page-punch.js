import { bimMoAs } from './markup-own.js';

/* page-punch.js -- __acad3dV427 (docs/work-orders/v427/SPEC.md): what has to be done about a markup, and by whom. Any markup of a sheet may have
   to, who it is for, and due, the day it is due (2027-01-31). One on the punch list has no, its number in the set, drawn beside it; the Punch tool
   makes a pin that is only that. Its status says where it stands: Open, Completed by who does it, then Accepted, or Rejected, which is to do again. */
function bimPuDay(v){   /* a real day, or '' */
  var m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(String(v||'')),d=m?new Date(Date.UTC(+m[1],m[2]-1,+m[3])):null;
  return d&&+m[1]>1999&&d.toISOString().slice(0,10)===v?v:'';
}
function bimPuNo(v){return typeof v==='number'&&isFinite(v)&&v>=1&&v<1e5&&Math.floor(v)===v?v:0;}
/* today here, as a due day is written. now: a Date */
function bimPuToday(now){var d=now||new Date(),p=function(n){return (n<10?'0':'')+n;};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());}
function bimPuDayText(v){var q=v.split('-');return +q[2]+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][q[1]-1]+' '+q[0];}
/* still to do; late: it was due before today */
function bimPuToDo(n){var s=bimMoAs(n.st);return !s||s==='rej';}
function bimPuLate(n,today){return !!n.due&&bimPuToDo(n)&&n.due<today;}
/* the next number. L: markups; used: the highest ever given, so the number of one that was deleted is not given again */
function bimPuNext(L,used){return L.reduce(function(m,n){return Math.max(m,n.no||0);},used||0)+1;}
/* those of new that have a number L or an earlier one of new has, given the next. -> the highest number */
function bimPuRenumber(add,L,used){
  var S={},top=bimPuNext(L.concat(add),used)-1;
  L.forEach(function(n){if(n.no)S[n.no]=1;});
  add.forEach(function(n){if(!n.no)return;if(S[n.no])n.no=++top;S[n.no]=1;});
  return top;
}
/* everyone something is for, as first written, A to Z; B after A whatever their capitals */
function bimPuPeople(L){
  var S={},out=[];
  L.forEach(function(n){var k=(n.to||'').toLowerCase();if(k&&!S[k]){S[k]=1;out.push(n.to);}});
  return out.sort(function(a,b){a=a.toLowerCase();b=b.toLowerCase();return a<b?-1:a>b?1:0;});
}
/* L: [{B, n}] in the set's order, as the list shows it. f: {st, who, pun, late, sort}; who '-': for nobody */
function bimPuList(L,f,today){
  var who=(f.who||'').toLowerCase(),R=L.filter(function(q){
    var n=q.n;
    return (!f.st||(n.st||'open')===f.st)&&(!who||(who==='-'?!n.to:(n.to||'').toLowerCase()===who))&&(!f.pun||!!n.no)&&(!f.late||bimPuLate(n,today));
  }).map(function(q,i){return {q:q,i:i};});
  function key(n){return f.sort==='who'?(n.to?'0'+n.to.toLowerCase():'1'):f.sort==='due'?n.due||'9':f.sort==='no'?('0000'+(n.no||99999)).slice(-5):'';}
  R.sort(function(a,b){var x=key(a.q.n),y=key(b.q.n);return x<y?-1:x>y?1:f.sort==='who'&&(a.q.n.due||'9')!==(b.q.n.due||'9')?((a.q.n.due||'9')<(b.q.n.due||'9')?-1:1):a.i-b.i;});
  return R.map(function(r){return r.q;});
}
/* red while it is to do, orange when it is said to be done, green when that is accepted; full while it is to do, so it reads in black and white too */
function bimPuCol(n){var s=bimMoAs(n.st);return s==='acc'?'#1e8c3a':s==='done'?'#c25e00':'#d0021b';}
/* its number in a disc: cx, cy, r in millimetres */
function bimPuBadge(n,cx,cy,r){
  var c=bimPuCol(n),full=bimPuToDo(n),s=String(n.no||'!'),z=r*(s.length>3?0.72:s.length>2?0.92:1.15);
  function f(v){return Math.round(v*1000)/1000;}
  return '<circle cx="'+f(cx)+'" cy="'+f(cy)+'" r="'+f(r*0.93)+'" fill="'+(full?c:'#ffffff')+'" stroke="'+(full?'#ffffff':c)+'" stroke-width="'+f(r*0.14)+'"/>'+
    '<text x="'+f(cx)+'" y="'+f(cy+z*0.36)+'" text-anchor="middle" font-size="'+f(z)+'" font-weight="700" fill="'+(full?'#ffffff':c)+'">'+s+'</text>';
}
/* where the number of a markup that is not a pin goes: the corner of it, or the first thing measured */
function bimPuAt(b,P){return P&&P.length?[P[0][0]-2.6,P[0][1]-2.6]:[b.x,b.y];}
export {
  bimPuAt, bimPuBadge, bimPuCol, bimPuDay, bimPuDayText, bimPuLate, bimPuList, bimPuNext, bimPuNo,
  bimPuPeople, bimPuRenumber, bimPuToDo, bimPuToday
};
