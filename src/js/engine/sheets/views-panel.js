/* views-panel.js -- V394 (docs/work-orders/v394/SPEC.md): the project's views, listed in Presentation to be dragged onto a sheet, and every
   placed view brought up to date in one press. This file is the arithmetic and the list; the pointer is views-panel-run.js's.
   A view placed by us is fitted to its frame, and af remembers that fit. While a frame still has it, Update may fit it again;
   a scale or a pan a person chose is theirs, and is kept. */
function bimVdSig(n){return [n.den,n.px||0,n.py||0].join('|');}
function bimVd3d(src,views){
  var m=/^view:(.+)$/.exec(src||''),i;
  if(m)for(i=0;i<views.length;i++)if(views[i].id===m[1])return !views[i].flat;
  return false;
}
/* the list, by kind: [{id, name, rows:[{src, name}]}]; elevs [[key, name]] */
function bimVdGroups(levels,elevs,views){
  var out=[{id:'plan',name:'Plans',rows:levels.map(function(l){return {src:'plan:'+l.id,name:l.name};})},
    {id:'elev',name:'Elevations',rows:elevs.map(function(e){return {src:'elevation:'+e[0],name:e[1]};})},
    {id:'flat',name:'Sections and 2D views',rows:[]},{id:'3d',name:'3D views',rows:[]}];
  views.forEach(function(v){out[v.flat?2:3].rows.push({src:'view:'+v.id,name:v.name});});
  return out.filter(function(g){return g.rows.length;});
}
/* the frame a dropped view gets, whole on the page, its middle at the pointer as far as the page allows. pg {w, h} mm */
function bimVdSize(pg){return {w:Math.round(Math.min(180,pg.w*0.42)/5)*5,h:Math.round(Math.min(120,pg.h*0.42)/5)*5};}
function bimVdAt(pg,p,s){
  function put(v,len,all,end){return Math.round(Math.max(10,Math.min(all-end-len,v-len/2))*10)/10;}
  return {x:put(p[0],s.w,pg.w,10),y:put(p[1],s.h,pg.h,16),w:s.w,h:s.h};   /* 16: its title stands under it */
}
/* the first place on the page that covers nothing: as large as a dropped one, else smaller, down to under half; a full page takes it a step
   down from the last view. L: boxes {x, y, w, h} */
function bimVdFree(pg,s,L){
  var k,x,y,i,hit,w,h;
  for(k=0;k<3;k++){
    w=Math.round(s.w*[1,0.7,0.45][k]);h=Math.round(s.h*[1,0.7,0.45][k]);
    for(y=20;y+h+16<=pg.h;y+=5)for(x=30;x+w+10<=pg.w;x+=5){
      hit=false;
      for(i=0;i<L.length&&!hit;i++)hit=x<L[i].x+L[i].w+5&&x+w+5>L[i].x&&y<L[i].y+L[i].h+8&&y+h+8>L[i].y;
      if(!hit)return {x:x,y:y,w:w,h:h};
    }
  }
  i=(L.length%8)*8;
  return bimVdAt(pg,[30+i+s.w/2,20+i+s.h/2],s);
}
/* a placed view brought up to date: the fit it needs now, or null when it is right, locked, or the person's own */
function bimVdRefit(n,fit){
  var F;
  if(!n.af||n.lk||n.af!==bimVdSig(n))return null;
  F=fit(n);
  return bimVdSig(F)===n.af?null:F;
}
/* what an update says. r: {n views, fit, sheets, gone:[words]} */
function bimVdSay(r){
  if(!r.n&&!r.gone.length)return 'No view is on a sheet yet: drag one from the list';
  return r.n+' view'+(r.n===1?'':'s')+' updated on '+r.sheets+' sheet'+(r.sheets===1?'':'s')+
    (r.fit?'; '+r.fit+' fitted again to the design':'')+
    (r.gone.length?'. Not found any more: '+r.gone.slice(0,3).join(', ')+(r.gone.length>3?' and '+(r.gone.length-3)+' more':''):'');
}
export { bimVd3d, bimVdAt, bimVdFree, bimVdGroups, bimVdRefit, bimVdSay, bimVdSig, bimVdSize };
