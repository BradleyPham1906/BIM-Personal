/* claude-link.js -- V398 (docs/work-orders/v398/SPEC.md): what the person's own Claude sends, checked, and the words of the cards. Pure.
   What arrives is written by a program that may have read any document: every text is clipped, cleaned and escaped, every number has to be
   one the app's own fields would take, and nothing here changes the project. Lengths leave in metres. */
var BIM_CL_V='1',BIM_CL_FILE='bim-claude-link-'+BIM_CL_V+'.mjs',BIM_CL_FT=0.3048;
/* what a limit is called, the field it goes in (site-analysis/zoning-envelope.js), its kind */
var BIM_CL_LIMITS={
  height:['Height, at most','maxH','len'],storeys:['Storeys, at most','maxStoreys','int'],floor_area_ratio:['Floor area ratio, at most','far','num'],
  coverage_percent:['Coverage, at most','cover','pct'],homes:['Homes, at most','homes','int'],
  front_setback:['Front setback','front','len'],side_setback:['Side setbacks','side','len'],rear_setback:['Rear setback','rear','len']};
/* what the app has no field for, so that Claude says it in place of forcing it into another */
var BIM_CL_NOPLACE=['a street side setback on a corner lot (each side takes the same setback)','a limit on paved or impervious ground','different limits for different uses on one lot','parking rules beyond spaces per home and per floor area'];
/* one line of plain text: no control or direction marks, no more than n letters */
function bimClText(v,n){
  var s=v===undefined||v===null?'':String(v).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]+/g,' ').replace(/\s+/g,' ').replace(/^ | $/g,'');
  return s.length>n?s.slice(0,n-1)+'\u2026':s;
}
/* twenty letters and figures no one can guess, from thirteen random bytes or more */
function bimClCode(bytes){
  var A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',out='',i;
  for(i=0;i<20;i++)out+=A.charAt(bytes[i]&31);
  return out;
}
/* the line to copy: $HOME is read by Terminal and by PowerShell alike. origin: the page's, 'null' for one opened from a file */
function bimClLine(code,origin){return 'node "$HOME/Downloads/'+BIM_CL_FILE+'" setup '+code+' '+(/^https?:\/\//.test(origin)?origin:'file');}
function bimClUnit(u){return u==='ft'?BIM_CL_FT:u==='m'?1:0;}
function bimClNum(v){return typeof v==='number'&&isFinite(v);}
/* suggest_limits: {rows:[{k, label, kind, v, given, where, quote, condition, check}], units, source, district, noPlace} or {error}.
   F: the fields' own ranges, key: [kind, least, most] */
function bimClReadLimits(a,F){
  var u=bimClUnit(a&&a.units),L=a&&a.limits,out={rows:[],units:a&&a.units,source:'',district:'',noPlace:''},seen={},i,q,D,v,f;
  if(!u)return {error:'Say units: "ft" or "m".'};
  out.source=bimClText(a.source,160);out.district=bimClText(a.district,40);out.noPlace=bimClText(a.no_place,400);
  if(!out.source)return {error:'Say the source: the document or page the numbers come from.'};
  if(!Array.isArray(L)||!L.length)return {error:'Give at least one limit.'};
  for(i=0;i<L.length;i++){
    q=L[i]||{};D=Object.prototype.hasOwnProperty.call(BIM_CL_LIMITS,q.what)?BIM_CL_LIMITS[q.what]:null;
    if(!D)return {error:'"'+bimClText(q.what,40)+'" is not one of: '+Object.keys(BIM_CL_LIMITS).join(', ')+'.'};
    if(seen[q.what])return {error:q.what+' is there twice. Send the one that holds for this lot, with its condition.'};
    seen[q.what]=1;v=q.value;f=F[D[1]];
    if(!bimClNum(v))return {error:q.what+' needs a number.'};
    if(D[2]==='int'&&v!==Math.round(v))return {error:q.what+' needs a whole number.'};
    if(D[2]==='len')v=v*u;
    if(v<f[1]||v>f[2]||v<=0&&!/setback$/.test(q.what))return {error:q.what+' of '+q.value+' is not one the app can use.'};
    if(!bimClText(q.where,80)||!bimClText(q.quote,240))return {error:q.what+' needs where it is in the document and the words it comes from.'};
    out.rows.push({what:q.what,label:D[0],k:D[1],kind:D[2],v:v,given:q.value,where:bimClText(q.where,80),quote:bimClText(q.quote,240),condition:bimClText(q.condition,200),check:q.check===true});
  }
  return out;
}
function bimClStoreys(v,most){return bimClNum(v)&&v===Math.round(v)&&v>=1&&v<=most;}
/* place_mass: {n, w, d, use, name} or {error}; w and d in metres, 0 for the app's own footprint */
function bimClReadMass(a,most){
  var u=bimClUnit(a&&a.units),w,d;
  if(!u)return {error:'Say units: "ft" or "m".'};
  if(!bimClStoreys(a.storeys,most))return {error:'storeys is a whole number from 1 to '+most+'.'};
  w=a.width===undefined||a.width===null?0:a.width;d=a.depth===undefined||a.depth===null?0:a.depth;
  if((w!==0||d!==0)&&!(bimClNum(w)&&bimClNum(d)&&w*u>=1&&d*u>=1&&w*u<=2000&&d*u<=2000))return {error:'Give both width and depth, from '+(u===1?'1 to 2000 m':'3.3 to 6500 ft')+', or neither.'};
  return {n:a.storeys,w:w*u,d:d*u,use:bimClText(a.use,60),name:bimClText(a.name,60)};
}
/* the usage a name means: the same words, whatever their case; null when there is none */
function bimClUse(name,L){
  var s=name.toLowerCase();
  return L.filter(function(u){return u.id===name||String(u.name).toLowerCase()===s;})[0]||null;
}
/* ---- room for a rectangle ---- */
function bimClIn(p,R){
  var c=false,i,a,b;
  for(i=0;i<R.length;i++){a=R[i];b=R[(i+1)%R.length];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}
  return c;
}
/* how far a ring goes along n and across it: {w, d} and its corner there */
function bimClSpan(ring,n){
  var t=[-n[1],n[0]],A=ring.map(function(p){return p[0]*t[0]+p[1]*t[1];}),B=ring.map(function(p){return p[0]*n[0]+p[1]*n[1];}),a=Math.min.apply(null,A),b=Math.min.apply(null,B);
  return {t:t,a:a,b:b,w:Math.max.apply(null,A)-a,d:Math.max.apply(null,B)-b};
}
/* a rectangle w along the front by d back from it, inside the ring and clear of what hit() finds, nearest the ring's middle. n: the way in from
   the front, of length one. {ring}, or {why: 'big' it fits nowhere, 'full' something stands in every place} */
function bimClFit(ring,n,w,d,hit){
  var S=bimClSpan(ring,n),t=S.t,N=40,best=null,room=false,i,j,a,b,P,k;
  function at(x,y){return [x*t[0]+y*n[0],x*t[1]+y*n[1]];}
  function inside(P,a,b){
    /* every corner in, drawn in a hair so that a side on the line counts, and no corner of the ring inside it */
    var c=at(a+w/2,b+d/2),e=1e-6,ok=P.every(function(p){return bimClIn([p[0]+(c[0]-p[0])*e,p[1]+(c[1]-p[1])*e],ring);});
    return ok&&!ring.some(function(p){var x=p[0]*t[0]+p[1]*t[1],y=p[0]*n[0]+p[1]*n[1];return x>a+1e-4&&x<a+w-1e-4&&y>b+1e-4&&y<b+d-1e-4;})&&!crossed(a,b);
  }
  /* a side of the ring that runs right through it */
  function crossed(a,b){
    return ring.some(function(p,i){
      var q=ring[(i+1)%ring.length],x0=p[0]*t[0]+p[1]*t[1],y0=p[0]*n[0]+p[1]*n[1],dx=q[0]*t[0]+q[1]*t[1]-x0,dy=q[0]*n[0]+q[1]*n[1]-y0,lo=0,hi=1;
      function cut(o,v,l,h){var u0,u1;if(Math.abs(v)<1e-12)return o>l&&o<h;u0=(l-o)/v;u1=(h-o)/v;lo=Math.max(lo,Math.min(u0,u1));hi=Math.min(hi,Math.max(u0,u1));return true;}
      return cut(x0,dx,a+1e-4,a+w-1e-4)&&cut(y0,dy,b+1e-4,b+d-1e-4)&&hi-lo>1e-9;
    });
  }
  if(w>S.w+1e-6||d>S.d+1e-6)return {why:'big'};
  for(i=0;i<=N;i++)for(j=0;j<=N;j++){
    a=S.a+(S.w-w)*i/N;b=S.b+(S.d-d)*j/N;k=Math.pow((S.w-w)*(i/N-0.5),2)+Math.pow((S.d-d)*(j/N-0.5),2);
    if(best&&k>=best.k)continue;
    P=[at(a,b),at(a+w,b),at(a+w,b+d),at(a,b+d)];
    if(!inside(P,a,b))continue;
    room=true;
    if(!hit||!hit(P))best={k:k,ring:P};
  }
  return best?{ring:best.ring}:{why:room?'full':'big'};
}
/* the limits a design would go past: [text]. now: {height, storeys, gfa, cover} with it there; L: {heightMax, storeysMax, gfaMax, coverMax} */
function bimClOver(now,L,len,area){
  var out=[];
  if(L.heightMax>0&&now.height>L.heightMax+0.005)out.push(len(now.height)+' high; the limit is '+len(L.heightMax));
  if(L.storeysMax>0&&now.storeys>L.storeysMax)out.push(now.storeys+' storeys; the limit is '+L.storeysMax);
  if(L.gfaMax>0&&now.gfa>L.gfaMax*1.0005)out.push(area(now.gfa)+' of floor in all; the limit is '+area(L.gfaMax));
  if(L.coverMax>0&&now.cover>L.coverMax*1.0005)out.push(area(now.cover)+' of the lot covered; the limit is '+area(L.coverMax));
  return out;
}
/* the limits' source kept in the project (200 letters): the old one stays named while a number of it is still in use */
function bimClSource(was,now,kept){
  was=bimClText(was,200);
  return bimClText(kept&&was&&was!==now&&was.indexOf(now)<0?now+'; the rest: '+was:now,200);
}
/* ---- the cards ---- */
function bimClBtn(a,t,pri){return '<button type="button" class="a3d-btn'+(pri?' a3d-btn-pri':'')+'" data-cl="'+a+'">'+t+'</button>';}
/* S: {st: off, wait, on; phone, known: this browser has been connected before, line, say, open: the setup shown again} */
function bimClCardHtml(S,esc){
  var h='<b id="a3d-clh">Connect Claude</b>',setup=!S.known||S.open;
  if(S.phone)return h+'<p>This works on a computer, in Chrome or Edge: Claude reaches the project through a small program there. On this device there is nothing to connect to yet.</p><div class="a3d-pacb">'+bimClBtn('close','Close',true)+'</div>';
  if(S.st==='on')return h+'<p class="on" role="status"><i></i>Connected</p><p>Ask in Claude, for example:</p><ul><li>Read my project. What do the limits leave me?</li><li>Here is the zoning code. My lot is SF-2: put its limits in.</li><li>Place a 4-storey building, 60 by 90 ft.</li></ul>'+
    '<p>You see each change here first. Undo takes back one you used.</p><div class="a3d-pacb">'+bimClBtn('close','Close',true)+bimClBtn('off','Disconnect')+'</div>';
  if(S.st==='wait')return h+'<p class="wait" role="status"><i></i>'+(S.say?esc(S.say):'Looking for Claude on this computer')+'</p><p>Open Claude: the desktop app, or type <code>claude</code> in a terminal. If the browser asks to reach apps on this device, allow it.</p>'+
    (setup?bimClSetupHtml(S,esc):'')+'<div class="a3d-pacb">'+bimClBtn('close','Close')+bimClBtn('off','Stop')+(setup?'':bimClBtn('setup','Set up again'))+'</div>';
  return h+'<p>Your own Claude can read this project and suggest limits, a mass and its storeys. You see each change first, and nothing changes until you say so.</p>'+(S.say?'<p class="say" role="status">'+esc(S.say)+'</p>':'')+
    (setup?bimClSetupHtml(S,esc):'')+'<div class="a3d-pacb">'+bimClBtn('on','Connect',true)+(setup?'':bimClBtn('setup','Set up again'))+bimClBtn('close','Close')+'</div>'+
    '<small>When Claude reads the project it gets its name, address, limits and masses. The app never sees your Claude sign-in.</small>';
}
function bimClSetupHtml(S,esc){
  return '<ol><li>'+bimClBtn('save','Save the helper')+'<span>A small program for this computer. It needs <a href="https://nodejs.org" target="_blank" rel="noopener">Node.js</a>.</span></li>'+
    '<li><span>Open Terminal (on Windows, PowerShell), paste this line and press Enter.</span><div class="a3d-clline"><code tabindex="0" aria-label="The line to copy">'+esc(S.line)+'</code>'+bimClBtn('copy','Copy')+'</div></li>'+
    '<li><span>Open Claude again, then press Connect'+(S.st==='wait'?'; the app is looking for it now':'')+'.</span></li></ol>';
}
var BIM_CL_YES={limits:'Use these',place:'Place it',remove:'Take it out',option:'Make it',open:'Open it',rooms:'Use these',make:'Make them',copy:'Copy it',add:'Add them',building:'Make the building',park:'Lay it out',study:'Run it',sheets:'Make them',words:'Use it'};
/* what a change is, in the card that asks. A: {kind, title, lines:[text], over:[text], rows, source, district, noPlace}; f(row): {now, next} as text */
function bimClAskHtml(A,f,esc){
  var h='<b id="a3d-clah">'+esc(A.title)+'</b>';
  if(A.kind==='limits'){
    h+='<p>From '+esc(A.source)+(A.district?', district '+esc(A.district):'')+'</p><ul class="a3d-clrows">'+A.rows.map(function(r,i){
      var t=f(r);
      return '<li><label><input type="checkbox" data-clrow="'+i+'"'+(r.off?'':' checked')+'><span>'+esc(r.label)+'</span><b>'+esc(t.next)+'</b></label><div>'+(t.now===t.next?'The same as now':t.now?'Now '+esc(t.now):'Not set now')+'. '+esc(r.where)+': \u201c'+esc(r.quote)+'\u201d</div>'+
        (r.condition?'<div class="warn">Only if: '+esc(r.condition)+'</div>':'')+(r.check?'<div class="warn">Claude is not sure of this one: check it in the document</div>':'')+'</li>';
    }).join('')+'</ul>'+(A.noPlace?'<p class="warn">The app has no place for: '+esc(A.noPlace)+'</p>':'')+'<small>The words are as Claude gave them. The city\u2019s own text decides.</small>';
  }else if(A.kind==='rooms')h+=f();
  else h+='<p>'+A.lines.map(esc).join('<br>')+'</p>'+(A.over.length?'<p class="warn">Past the limits: '+A.over.map(esc).join('; ')+'</p>':'');
  return h+'<div class="a3d-pacb">'+bimClBtn('yes',BIM_CL_YES[A.kind]||'Change it',true)+bimClBtn('no','No, leave it')+'</div>';
}
export {
  BIM_CL_FILE, BIM_CL_FT, BIM_CL_LIMITS, BIM_CL_NOPLACE, BIM_CL_V, bimClAskHtml, bimClCardHtml, bimClCode,
  bimClFit, bimClLine, bimClOver, bimClReadLimits, bimClReadMass, bimClSource, bimClSpan, bimClStoreys,
  bimClText, bimClUse
};
