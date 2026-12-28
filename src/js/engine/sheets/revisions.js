/* revisions.js -- __acad3dV422 (docs/work-orders/v422/SPEC.md): the revisions of a set and the table of them in a title block, the part that needs no
   page. As Revit has it: a revision is the project's, with a date, a description and who made it; a sheet says which it has, and has those of the
   clouds on it too; its number is its place in the project, or on the sheet. The set's record, A3D.pres.rv: {l: [{id, d, s, by}], per: 's', k: 'A'};
   a sheet's are its title block's rv, a list of ids, and a cloud's rv, one id. Functions, not tables, for what a file is read with. */
function bimRvLine(v,most){return typeof v==='string'?v.replace(/\s+/g,' ').trim().slice(0,most):'';}
function bimRvIs(id){return typeof id==='string'&&/^r\d{1,5}$/.test(id);}
function bimRvKeepAll(p){
  var r={l:[]},seen={};
  if(!p||typeof p!=='object')return null;
  (Array.isArray(p.l)?p.l:[]).forEach(function(q){
    if(!q||!bimRvIs(q.id)||seen[q.id]||r.l.length>=500)return;
    seen[q.id]=1;r.l.push({id:q.id,d:typeof q.d==='string'&&/^\d{4}-\d\d-\d\d$/.test(q.d)?q.d:'',s:bimRvLine(q.s,200),by:bimRvLine(q.by,40)});
  });
  if(p.per==='s')r.per='s';
  if(p.k==='A')r.k='A';
  return r.l.length||r.per||r.k?r:null;
}
/* a sheet's list of them, from what a file has, or null */
function bimRvKeepOn(L){
  var out=[];
  (Array.isArray(L)?L:[]).forEach(function(id){if(bimRvIs(id)&&out.indexOf(id)<0&&out.length<500)out.push(id);});
  return out.length?out:null;
}
function bimRvNew(R){var m=0;R.l.forEach(function(q){m=Math.max(m,+q.id.slice(1));});return 'r'+(m+1);}
/* 1, 2, 3 or A, B ... Z, AA */
function bimRvNum(i,k){
  var s='';
  if(k!=='A')return String(i+1);
  for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;
  return s;
}
/* the revisions a sheet has, the oldest first, each with its number and whether a cloud brings it: [{id, d, s, by, no, cloud}] */
function bimRvOn(R,objs){
  var on={},cl={},n=-1;
  (objs||[]).forEach(function(o){if(o.t==='tblock')(o.rv||[]).forEach(function(id){on[id]=1;});else if(o.t==='mk'&&o.rv)on[o.rv]=cl[o.rv]=1;});
  return (R?R.l:[]).map(function(q,i){
    if(!on[q.id])return null;
    n++;
    return {id:q.id,d:q.d,s:q.s,by:q.by,no:bimRvNum(R.per==='s'?n:i,R.k),cloud:!!cl[q.id]};
  }).filter(function(q){return q;});
}

/* ---- the table: an object of a title block, {t:'revs', x, y, w, h, up: the newest at the top, fs: its type, points} ---- */
function bimRvCols(w){
  var no=Math.min(9,w*0.16),d=Math.min(20,w*0.3),by=w>=80?14:0;
  return [['n','No.',no],['s','Description',w-no-d-by],['d','Date',d]].concat(by?[['by','By',by]]:[]);
}
/* where it all goes: {rows: [{y, r: the revision or null}], cols, rh, head: its place down}; the oldest are left out when they do not all fit */
function bimRvLay(n,rows){
  var rh=Math.max(3,(n.fs||7)*0.352778*1.75),most=Math.max(1,Math.floor((n.h+0.01)/rh)-1),L=rows.slice(-most),out=[],i,x=n.x,k=n.up===false?0:n.h-rh;
  for(i=0;i<most;i++)out.push({y:n.up===false?n.y+rh*(i+1):n.y+n.h-rh*(i+2),r:L[i]||null});
  return {rows:out,rh:rh,head:n.y+k,more:rows.length-L.length,cols:bimRvCols(n.w).map(function(c){c={k:c[0],nm:c[1],x:x,w:c[2]};x+=c.w;return c;})};
}
/* its marks as lines and texts of a sheet */
function bimRvDraw(n,rows){
  var P=bimRvLay(n,rows),L=[],i=0,top=n.up===false?P.head:P.rows[P.rows.length-1].y,H=P.rh*(P.rows.length+1),col='#0b0b0b';
  function put(o){o.id='e'+(++i);L.push(o);}
  function words(c,y,s,head){if(s)put({t:'text',x:c.x+0.8,y:y+P.rh*0.16,w:Math.max(1,c.w-1),h:P.rh*0.84,s:s,fit:'fixed',fs:head?(n.fs||7)*0.8:n.fs||7,fw:head||c.k==='n'?700:400,al:'left',col:head?'#52514e':col,lh:1.1});}
  put({t:'rect',x:n.x,y:top,w:n.w,h:H,fill:'none',fop:1,stroke:col,sw:0.25,r:0});
  P.cols.slice(1).forEach(function(c){put({t:'line',x:c.x,y:top,w:0,h:H,stroke:col,sw:0.13});});
  P.rows.concat([{y:P.head}]).forEach(function(r){if(r.y>top+0.01)put({t:'line',x:n.x,y:r.y,w:n.w,h:0,stroke:col,sw:r.y===P.head||(n.up===false&&r.y-P.rh<=P.head+0.01)?0.25:0.13});});
  P.cols.forEach(function(c){words(c,P.head,c.nm,true);});
  P.rows.forEach(function(r){if(r.r)P.cols.forEach(function(c){words(c,r.y,c.k==='n'?r.r.no:r.r[c.k],false);});});
  return L;
}
/* the place to press for each value: [{key: rv:r3:s, or rv:new for the first empty row, x, y, w, h, v}] */
function bimRvCells(n,rows){
  var P=bimRvLay(n,rows),out=[],free=false;
  P.rows.forEach(function(r){
    if(r.r)P.cols.forEach(function(c){out.push({key:'rv:'+r.r.id+':'+c.k,x:c.x,y:r.y,w:c.w,h:P.rh,v:c.k==='n'?r.r.no:r.r[c.k]});});
    else if(!free){free=true;out.push({key:'rv:new',x:n.x,y:r.y,w:n.w,h:P.rh,v:''});}
  });
  if(!free)out.push({key:'rv:new',x:n.x,y:P.head,w:n.w,h:P.rh,v:''});   /* a full table takes one at its head */
  return out;
}
function bimRvAt(L,p){var i;for(i=0;i<L.length;i++)if(p[0]>=L[i].x&&p[0]<=L[i].x+L[i].w&&p[1]>=L[i].y&&p[1]<=L[i].y+L[i].h)return L[i];return null;}
export {
  bimRvAt, bimRvCells, bimRvDraw, bimRvIs, bimRvKeepAll, bimRvKeepOn, bimRvLine, bimRvNew, bimRvNum, bimRvOn
};
