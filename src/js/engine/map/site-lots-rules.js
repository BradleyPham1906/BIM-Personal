/* __acad3dV375: apply recorded limits to a selected parcel.
   Overlays are advisory and never alter the base figures. */

function bimSltNear(l){
  var S=A3D_SLT;
  if(S.own&&S.own.lot===l)return S.own.near;
  var p=bimMbSeed(bimSltOuter(l));
  return S.lots.filter(function(o){return o!==l;}).map(bimSltOuter).filter(function(r){
    return r&&(!p||!bimPointInPoly(p,r));
  });
}
function bimSltRules(L,ring,area,near,front){
  var svc=A3D_SLT.svc;
  if(!ring||!ring.length||!svc.table)return L;
  var T=bimStd(svc.table,'districts'),f=bimLfFront(ring,bimLfOpen(ring,near,2.5),front);
  L.frontLeg=f.front;L.run=f.run;L.corner=f.corner;
  L.sure=f.sure&&(front!=null||!ring.some(function(p){return Math.max(Math.abs(p[0]),Math.abs(p[1]))>=BIM_SL_HALF-2.5;}));
  var d=bimZdLimits(T,L.district,{depth:bimLfDepth(ring,f.front),corner:f.corner});
  if(!d)return L;
  L.base=true;L.missing=[];L.say=d.say;
  if(L.far===null)L.far=d.far;
  if(L.maxH===null)L.maxH=d.maxH;
  L.maxStoreys=d.maxStoreys;L.cover=d.cover;L.front=d.front;L.side=d.side;L.rear=d.rear;
  L.homes=bimZdHomes(T[d.district].homes,area,null);
  return L;
}
function bimSltFace(z,L){
  z.frontLeg=L.frontLeg;z.legRoles=[];
  L.run.forEach(function(i){
    if(i===L.frontLeg)return;
    while(z.legRoles.length<=i)z.legRoles.push('');
    z.legRoles[i]='front';
  });
}

function bimSltOver(l){
  var S=A3D_SLT,url=S.svc.over,seq=S.seq;
  if(!url)return;
  var p=bimMbSeed(bimSltOuter(l)),geo=bimModelToGeo(p[0],p[1],bimMapOrigin());
  S.over={st:'busy',list:[],why:''};
  function current(){return seq===S.seq&&S.st==='used'&&S.own&&S.own.lot===l;}
  return bimSltAsk(url+'/query?where=1%3D1&geometry='+encodeURIComponent(geo[0].toFixed(7)+','+geo[1].toFixed(7))+
    '&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields='+
    encodeURIComponent('overlay_name,code_section,code_section_link')+'&returnGeometry=false&f=json').then(function(js){
    if(!current())return;
    if(!js||!Array.isArray(js.features))throw {bad:true};
    S.over={st:'ok',list:bimZdOverlays(js.features.map(function(f){return f&&f.attributes;})),why:''};
  }).catch(function(e){
    if(!current())return;
    console.warn('[BIM] Zoning overlays',e);
    S.over={st:'err',list:[],why:bimCtxErr(bimMapHost(url),e)};
  }).then(function(){if(current())bimSltDraw();});
}
function bimSltOverHtml(){
  var O=A3D_SLT.over,main=[],minor=[];
  if(!O)return '';
  if(O.st==='busy')return '<p>Looking for overlays ...</p>';
  if(O.st==='err')return '<p>The overlays could not be read: '+bimEsc(O.why)+'. They may change these limits.</p>';
  if(!O.list.length)return '<p>No overlay was found here.</p>';
  O.list.forEach(function(r){
    var name=bimEsc(r.name);
    if(r.minor){minor.push(name);return;}
    if(r.link)name='<a href="'+bimEsc(r.link)+'" target="_blank" rel="noopener noreferrer">'+name+'</a>';
    main.push('<li>'+name+' <span>'+bimEsc(r.section)+'</span></li>');
  });
  return '<p>Overlays here may change these limits:</p>'+(main.length?'<ul>'+main.join('')+'</ul>':'')+
    (minor.length?'<p>About uses or signs: '+minor.join('; ')+'</p>':'');
}

function bimSltFrontHtml(){
  var L=A3D_SLT.lim,P=bimZnProperty();
  if(!P||!L||!L.run)return '';
  var legs=bimZnLegs(P,bimZn().frontLeg,[]).legs;
  var len=L.run.reduce(function(sum,i){return sum+(legs[i]?legs[i].len:0);},0);
  return '<p>Front: the thick side, '+bimFmtLen(len)+(L.corner?', a corner lot':'')+
    (L.sure?'':' (not sure)')+'. Press another side on the plan to change it.</p>';
}
function bimSltSayHtml(L){
  if(!L||!L.say||!L.say.length)return '';
  return '<ul>'+L.say.map(function(k){return '<li>'+bimEsc(BIM_ZD_SAY[k])+'</li>';}).join('')+'</ul>';
}
