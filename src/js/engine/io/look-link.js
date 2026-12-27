/* io/look-link.js -- V401 (docs/work-orders/v401/SPEC.md): a design as a link that others open to look at. There is no server: the design itself, drawn and
   packed small, is in the address after the #, which a browser never sends. The page that shows it is src/look/look.html, on Pages and here (look-page.js),
   and it knows only what is packed below: shapes, colours, names, the lot, the numbers chosen. No place on earth, no costs, no notes.
   {n name, d date, g ground, c colours, m meshes [corners, faces with their counts], o parts [mesh, x, y, z, colour, name, use, 1 for a neighbour],
   lot rings, k numbers [name, value, limit, over], u uses [name, colour, area], a credit}; lengths in whole centimetres, about the design's middle. */
/* good: RFC 9110 4.1 asks every server to take 8,000 letters of address, so programs that handle one mostly do; most: past this a file is the honest way */
var BIM_LNK={v:'1',good:8000,most:60000,tris:400000,near:80};
/* parts: [{v, f, p, col, name, use, near}]; ex: {name, date, ground, lot, nums, uses, credit}. Shapes that are the same are kept once */
function bimLnkPack(parts,ex){
  var D={n:String(ex.name||'').slice(0,120),d:String(ex.date||''),g:0,c:[],m:[],o:[],lot:[],k:ex.nums||[],u:[]},seen={},cols={},lo=[Infinity,Infinity],hi=[-Infinity,-Infinity],cx,cz,tris=0;
  function cm(x){return Math.round(x*100);}
  function col(h){
    h=/^#[0-9a-f]{6}$/i.test(h)?h.toLowerCase():'#b8c0c8';
    if(!cols.hasOwnProperty(h)){cols[h]=D.c.length;D.c.push(h);}
    return cols[h];
  }
  parts.forEach(function(q){if(!q.near)q.v.forEach(function(p){[0,1].forEach(function(k){var x=p[k*2]+q.p[k*2];lo[k]=Math.min(lo[k],x);hi[k]=Math.max(hi[k],x);});});});
  if(!isFinite(lo[0]))return null;
  cx=(lo[0]+hi[0])/2;cz=(lo[1]+hi[1])/2;D.g=cm(ex.ground||0);
  parts.forEach(function(q){
    var V=q.v.map(function(p){return [cm(p[0]+q.p[0]-cx),cm(p[1]+q.p[1]),cm(p[2]+q.p[2]-cz)];}),m=[Infinity,Infinity,Infinity],at={},vs=[],to=[],fs=[],key;
    V.forEach(function(p){for(var k=0;k<3;k++)m[k]=Math.min(m[k],p[k]);});
    V.forEach(function(p){   /* corners less than a centimetre apart are one */
      var r=[p[0]-m[0],p[1]-m[1],p[2]-m[2]],k=r.join();
      if(!at.hasOwnProperty(k)){at[k]=vs.length/3;vs.push(r[0],r[1],r[2]);}
      to.push(at[k]);
    });
    q.f.forEach(function(f){
      var g=[];
      f.forEach(function(i){var t=to[i];if(t!==undefined&&t!==g[g.length-1])g.push(t);});
      if(g.length>1&&g[0]===g[g.length-1])g.pop();
      if(g.length<3)return;
      tris+=g.length-2;fs.push(g.length);g.forEach(function(i){fs.push(i);});
    });
    if(!fs.length)return;
    key=vs.join()+'|'+fs.join();
    if(!seen.hasOwnProperty(key)){seen[key]=D.m.length;D.m.push([vs,fs]);}
    D.o.push([seen[key],m[0],m[1],m[2],col(q.col),String(q.name||'').slice(0,80),String(q.use||'').slice(0,60)].concat(q.near?[1]:[]));
  });
  if(!D.o.length)return null;
  D.lot=(ex.lot||[]).map(function(R){var a=[];R.forEach(function(p){a.push(cm(p[0]-cx),cm(p[1]-cz));});return a;});
  D.u=(ex.uses||[]).map(function(u){return [String(u[0]).slice(0,60),col(u[1]),u[2]];});
  if(ex.credit)D.a=String(ex.credit).slice(0,300);
  D.tris=tris;
  return D;
}
/* packed letters an address may hold (RFC 4648's own alphabet for one), the form's number first */
function bimLnkText(D){
  if(typeof CompressionStream!=='function')return Promise.reject(new Error('this browser is too old to pack a design into a link'));
  return new Response(new Blob([JSON.stringify(D,function(k,v){return k==='tris'?undefined:v;})]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer().then(function(b){
    var u=new Uint8Array(b),s='',i;
    for(i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));
    return BIM_LNK.v+'.'+btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  });
}
/* the page as one file, the design in it */
function bimLnkFile(page,text){
  var at='<script id="design" type="text/plain">',i=page.indexOf(at);
  if(i<0||!/^[A-Za-z0-9._-]+$/.test(text))throw new Error('the page could not be made');
  return page.slice(0,i+at.length)+text+page.slice(i+at.length);
}
/* how the link does for its length: 'good', 'long' (some programs cut it) or 'file' (too long to send) */
function bimLnkFit(url){return url.length<=BIM_LNK.good?'good':url.length<=BIM_LNK.most?'long':'file';}
/* the window: S {st: 'wait'|'ready'|'none'|'big'|'bad', why, nums, near, has: neighbours there are, len, fit, share} */
function bimLnkHtml(S,esc){
  var ok=S.st==='ready',file=ok&&S.fit==='file',long=ok&&S.fit!=='good',n=ok?String(S.len).replace(/\B(?=(\d{3})+$)/g,','):'';
  function b(k,t,pri){return '<button type="button" class="a3d-btn'+(pri?' a3d-btn-pri':'')+'" data-lnk="'+k+'"'+(ok||k==='close'?'':' disabled')+'>'+t+'</button>';}
  function tick(k,t,on){return '<label><input type="checkbox" data-lnktick="'+k+'"'+(on?' checked':'')+'>'+t+'</label>';}
  return '<b id="a3d-lnkh">Send a link to look</b><p>Whoever opens it sees the design in 3D, on a phone or a computer, with nothing to install. They cannot change it.</p>'+
    (S.st==='none'?'<p class="say" role="status">Nothing is drawn yet. Draw a mass first.</p>':
      tick('nums','Show the numbers',S.nums)+(S.has?tick('near','Show the buildings around it',S.near):'')+
      '<p role="status"'+(long||S.st==='big'||S.st==='bad'?' class="say"':'')+'>'+(S.st==='wait'?'Making the link\u2026':S.st==='big'?'This design has too many small parts to send. Hide some layers, such as trees or furniture, and try again.':S.st==='bad'?'The link could not be made: '+esc(S.why)+'.':
        file?'This design is too big for a link. Save it as a page and send the file.':long?'This link is long, '+n+' letters, and some mail and message apps cut long links. The page as a file is safer.':'The link is ready.')+'</p>')+
    '<div class="a3d-pacb">'+(S.st==='none'?'':(file?'':b('copy','Copy the link',!long)+(S.share?b('share','Send\u2026',false):''))+b('file','Save as a page',long)+(file?'':b('see','See it',false)))+b('close','Close',false)+'</div>'+
    (S.st==='none'?'':'<small>The design is inside the link itself; no server keeps it. So anyone who has the link can see it, it cannot be taken back, and a later change needs a new link. The place, the costs and your notes are not in it'+(S.has&&S.near?', but the buildings around it can show where it is':'')+'.</small>');
}
export { BIM_LNK, bimLnkFile, bimLnkFit, bimLnkHtml, bimLnkPack, bimLnkText };
