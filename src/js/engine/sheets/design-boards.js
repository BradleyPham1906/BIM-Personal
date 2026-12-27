import { bimSunDayText, bimSunNow } from '../site/sun-position.js';
import { bimDispNum } from '../properties/palette.js';
import { bimUnFeet, bimUnSq } from '../properties/units-project.js';
import { bimClimInt } from '../site-analysis/climate-data.js';
import { bimClbE, bimClbKpi, bimClbLeg, bimClbTable } from '../site-analysis/climate-board.js';
import { bimUsageSummary } from '../bim/usages-live-areas.js';
import { bimLvGroup } from './live-text.js';
import { bimDfKpis, bimDfRows, bimDfStack, bimDfViews } from './design-figures.js';
import {
  BIM_DV_NONE, bimDvAxo, bimDvBox, bimDvElev, bimDvFacts, bimDvLevels, bimDvRest, bimDvShadow, bimDvStreet,
  bimDvStudy
} from './design-views.js';
import { bimOcFig, bimOcWhy } from './design-options.js';

/* design-boards.js -- V367 C-12 (docs/work-orders/v367/SPEC.md): the eight figures of the design, as the boards draw them. Each
   is one SVG, its pictures inside, so it sizes, prints and saves as the other figures do. */
function bimDbFigs(){return [['mdl.kpis','','The design','Key numbers of the design'],['mdl.areas','','The design','Areas by usage'],
  ['mdl.stack','','The design','The storeys'],['mdl.axo','','The design','Axonometric, by usage'],
  ['mdl.shadow','','The design','Shadows at three times'],['mdl.elev','','The design','Four elevations'],['mdl.street','','The design','Two street views'],['mdl.options','','The design','The options compared']];}   /* a function: a project may be read before this file has run */
/* what a figure lacks: {hint: for its empty card, say and act: the button that gets it}, or null when it can be drawn. Draws nothing */
function bimDbWhy(f){
  var none={hint:'Nothing is drawn yet: draw a mass, or make a building in BIM.',say:'Draw a mass or a building',act:''},m;
  if(f==='mdl.areas')return bimUsageSummary(null).total.GBA>0?null:{hint:'No usage yet: select the masses or the building, and choose a usage in Properties.',say:'Give the design a usage',act:'usage'};
  if(f==='mdl.options')return bimOcWhy();   /* __acad3dV369 */
  if(f==='mdl.stack')return bimDvLevels().length?null:none;
  if(!bimDfViews(bimDvBox()).length)return none;
  if(f==='mdl.shadow'){
    m=bimSunNow(true).missing;
    if(m)return {hint:'The site has no '+m.join(', ')+' yet: Properties, Location.',say:'Set the site\'s location',act:'location'};
  }
  return null;
}
function bimDbInt(v){return bimClimInt(v);}
function bimDbNum(v,dp){return bimLvGroup(bimDispNum(v,dp));}
function bimDbPicTxt(x,y,t,cls,anchor){return '<text class="'+cls+'" x="'+x+'" y="'+y+'"'+(anchor?' text-anchor="'+anchor+'"':'')+'>'+bimClbE(t)+'</text>';}
/* V399: an area and a length as the project writes them: au and lu are their units, for a column's head */
function bimDbAu(){return bimUnFeet()?'ft\u00b2':'m\u00b2';}
function bimDbLu(){return bimUnFeet()?'ft':'m';}
function bimDbA(v){return bimUnFeet()?bimUnSq(v):bimDbInt(v);}
function bimDbL(v,dp){return bimDispNum(bimUnFeet()?v/0.3048:v,dp);}
/* a length that reads well on a scale bar no longer than px pixels */
function bimDbBar(k,px){var L=[200,100,50,20,10,5,2,1],i;for(i=0;i<L.length;i++)if(L[i]*k<=px)return L[i];return 0;}
/* the pictures in cols columns, each with its caption, and a scale bar and north where it has them */
function bimDbPics(P,cols,label){
  var w=P[0].w,h=P[0].h,cap=26,gap=14,W=cols*w+(cols-1)*gap,rows=Math.ceil(P.length/cols),H=rows*(h+cap)+(rows-1)*gap,s;
  s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+bimClbE(label)+'">';
  P.forEach(function(p,i){
    var x=(i%cols)*(w+gap),y=Math.floor(i/cols)*(h+cap+gap),ft=bimUnFeet()?0.3048:1,b=p.k?bimDbBar(p.k*ft,w*0.3):0,a;
    if(p.url)s+='<image href="'+p.url+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/>';
    else s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="var(--page)"/>'+bimDbPicTxt(x+w/2,y+h/2,p.sub||'Could not be drawn','dvx','middle');
    s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="none" stroke="var(--ring)"/>'+bimDbPicTxt(x,y+h+17,p.cap,'lb');
    if(p.url&&p.sub)s+=bimDbPicTxt(x+w,y+h+17,p.sub,'dvx','end');
    if(p.url&&b){
      s+='<path d="M'+(x+12)+' '+(y+h-16)+'v5h'+(b*p.k*ft).toFixed(2)+'v-5" fill="none" stroke="#333" stroke-width="1.4"/><text x="'+(x+12+b*p.k*ft+6).toFixed(2)+'" y="'+(y+h-9)+'" font-size="11" fill="#333">'+b+' '+bimDbLu()+'</text>';
    }
    if(p.url&&typeof p.north==='number'){
      a=x+w-22;
      s+='<g transform="translate('+a+' '+(y+26)+') rotate('+p.north.toFixed(2)+')"><path d="M0 -14L6 8L0 4L-6 8Z" fill="#333"/><text y="-17" font-size="11" fill="#333" text-anchor="middle">N</text></g>';
    }
  });
  return '<div class="a3d-clb-chart">'+s+'</svg></div>';
}
function bimDbKpis(){
  var F=bimDvFacts(),K=bimDfKpis({gfa:F.gfa,units:F.units,storeys:F.storeys,height:F.height,site:F.site,cover:F.cover,gfaMax:F.gfaMax,heightMax:F.heightMax,farMax:F.farMax,coverMax:F.coverMax}),
    ft=bimUnFeet(),U={gfa:[bimDbAu(),0],units:['',0],storeys:['',0],height:[bimDbLu(),1],far:['',2],cover:['%',1]},
    no={gfa:'Not computed: nothing is drawn yet',units:'No usage counts homes',storeys:'Not computed: nothing is drawn yet',height:'Not computed: nothing is drawn yet',
      far:F.site?'Not computed':'Needs the property line',cover:F.site?'Not computed':'Needs the property line'};
  if(!K.some(function(k){return k.v!==null;}))return null;
  if(ft)K.forEach(function(k){var by=k.k==='gfa'?0.3048*0.3048:k.k==='height'?0.3048:1;if(k.v!==null)k.v/=by;if(k.max!==null)k.max/=by;});
  return {kpis:K.map(function(k){
    var u=U[k.k],lim=k.max===null?'':bimDbNum(k.max,u[1])+(u[0]?' '+u[0]:'');
    return bimClbKpi(k.label,k.v===null?'\u2014':bimDbNum(k.v,u[1]),k.v===null?'':u[0],
      k.v===null?no[k.k]:lim?'Limit '+lim:k.k==='gfa'?(F.use?'As zoning counts it':'Gross: no usage yet'):'',k.over?'serious':'').replace('</svg>Serious','</svg>Over the limit');
  })};
}
function bimDbRows(){
  var L=bimUsageSummary(null).rows.map(function(r){return {name:r.name,col:r.color,GBA:r.GBA,GFA:r.GFA,NSA:r.NSA,units:r.values.units};}),x=L.length?bimDvRest():0;
  if(x>0)L.push({name:'No usage',col:BIM_DV_NONE,GBA:x,GFA:x,NSA:0});   /* __acad3dV370 */
  return bimDfRows(L);
}
function bimDbAreas(){
  var R=bimDbRows(),T=R.total,x=0,s='';
  if(!R.rows.length)return null;
  R.rows.forEach(function(r){s+='<rect x="'+(x*10)+'" y="0" width="'+(r.share*10)+'" height="26" fill="'+r.col+'" stroke="var(--surf)"/>';x+=r.share;});
  function tr(c,n,a,b,d,u,p,tag){return '<tr><'+tag+' class="n">'+(c?'<i style="background:'+c+'"></i>':'')+bimClbE(n)+'</'+tag+'>'+[a,b,d].map(function(v){return '<td>'+bimDbA(v)+'</td>';}).join('')+'<td>'+(u===null?'\u2014':bimDbInt(u))+'</td><td>'+p+' %</td></tr>';}
  return {cls:['a3d-clb-dv'],title:'Areas by usage',dek:bimDbA(T.GFA)+' '+bimDbAu()+' of gross floor area as zoning counts it, of '+bimDbA(T.GBA)+' '+bimDbAu()+' built',
    body:'<div class="a3d-clb-chart a3d-clb-dvbar"><svg viewBox="0 0 1000 26" preserveAspectRatio="none" role="img" aria-label="Share of the built area by usage">'+s+'</svg></div>'+
      '<table class="a3d-clb-dvt"><thead><tr><th class="n">Usage</th><th>Built, GBA '+bimDbAu()+'</th><th>Zoning, GFA '+bimDbAu()+'</th><th>Net, NSA '+bimDbAu()+'</th><th>Homes</th><th>Share</th></tr></thead><tbody>'+
      R.rows.map(function(r){return tr(r.col,r.name,r.GBA,r.GFA,r.NSA,r.units,r.share,'td');}).join('')+tr('','Total',T.GBA,T.GFA,T.NSA,T.units,100,'th')+'</tbody></table>',
    src:'the model\'s floors, with each usage\'s own ratios'};
}
function bimDbStack(narrow){
  var L=bimDvLevels(),H=Math.max(200,Math.min(420,L.length*26)),W=narrow?170:330,S=bimDfStack(L,W,H),s,last=Infinity,leg=[],seen={},tot=0;
  if(!S.length)return null;
  s='<svg viewBox="0 0 '+(W+(narrow?180:250))+' '+(H+8)+'" role="img" aria-label="The storeys, by area">';
  S.forEach(function(b,i){
    var y=b.y+b.h/2+8;
    s+='<rect x="'+b.x+'" y="'+(b.y+4)+'" width="'+b.w+'" height="'+b.h+'" fill="'+(b.col||'var(--base)')+'" stroke="var(--surf)"/>';
    if(last-y>=12||i===S.length-1&&last-y>=9){
      s+='<path d="M'+(b.x+b.w+3)+' '+(b.y+b.h/2+4)+'H'+(W+8)+'" stroke="var(--grid)"/>'+bimDbPicTxt(W+12,y,String(b.name).slice(0,18),'lb')+bimDbPicTxt(W+(narrow?178:248),y,bimDbA(b.gross)+' '+bimDbAu(),'dvx','end');
      last=y;
    }
  });
  L.forEach(function(l){tot+=l.gross;if(l.usage&&!seen['$'+l.usage]){seen['$'+l.usage]=1;leg.push([l.col,l.usage]);}});
  return {cls:['a3d-clb-dv'],title:'The storeys',dek:L.length+' storey'+(L.length===1?'':'s')+', '+bimDbA(tot)+' '+bimDbAu()+' built; each as wide as its area, as high as its height',
    body:'<div class="a3d-clb-chart">'+s+'</svg></div>'+(leg.length?bimClbLeg(leg):'')+bimClbTable(['Storey','From, '+bimDbLu(),'Height, '+bimDbLu(),'Built, '+bimDbAu()],L.map(function(l){return [l.name,bimDbL(l.elev,2),bimDbL(l.h,2),bimDbA(l.gross)];})),
    src:'the model\'s floors'};
}
function bimDbAxo(narrow){
  var P=bimDvAxo(narrow?360:900,narrow?320:480),R=bimDbRows();
  if(!P.length)return null;
  return {cls:['a3d-clb-dv'],title:'The design by usage',dek:'An axonometric from the south-east; the neighbours in grey',
    body:bimDbPics(P,1,'Axonometric of the design')+(R.rows.length?bimClbLeg(R.rows.map(function(r){return [r.col,r.name];})):'')+
      bimClbTable(['Usage','Built, '+bimDbAu(),'Share'],R.rows.map(function(r){return [r.name,bimDbA(r.GBA),r.share+' %'];})),src:'the model'};
}
function bimDbShadow(narrow){
  var P=bimDvShadow(narrow?340:440),S=bimDvStudy(),b=bimDvBox(),F;
  if(!P.length)return null;
  F=bimDvFacts();
  return {cls:['a3d-clb-dv'],title:'Shadows on '+bimSunDayText(S.date),dek:'On level ground, at '+S.times.join(', ')+', local time; the neighbours\' shadows too',
    body:bimDbPics(P,narrow?1:3,'Shadow plans')+bimClbTable(['Time','Sun\'s height','Azimuth','Shadow, m'],P.map(function(p){
      var up=p.sun&&p.sun.elevation>0;
      return [p.cap,up?bimDispNum(p.sun.elevation,1)+'\u00b0':'down',up?bimDispNum(p.sun.azimuth,1)+'\u00b0':'',up?bimDispNum((b.y1-F.ground)/Math.tan(p.sun.elevation*Math.PI/180),1):''];
    })),src:'the model and the sun\'s position; the ground is drawn level'};
}
function bimDbElev(narrow){
  var P=bimDvElev(narrow?360:640,narrow?230:330),F;
  if(!P.length)return null;
  F=bimDvFacts();
  return {cls:['a3d-clb-dv'],title:'Elevations',dek:(F.height?bimDbL(F.height,1)+' '+bimDbLu()+' above the ground':'The design')+'; the four sides to one scale, by the plan\'s north',
    body:bimDbPics(P,narrow?1:2,'Four elevations')+bimClbTable(['Storey','From, '+bimDbLu(),'To, '+bimDbLu()],bimDvLevels().map(function(l){return [l.name,bimDbL(l.elev,2),bimDbL(l.elev+l.h,2)];})),src:'the model, without its neighbours'};
}
function bimDbStreet(narrow,o){
  var P=bimDvStreet(narrow?360:680,narrow?260:460,o);
  if(!P.length)return null;
  return {cls:['a3d-clb-dv'],title:'From the street',dek:'Two perspectives of the model; a saved view can take the place of either (Options)',
    body:bimDbPics(P,narrow?1:2,'Street views')+bimClbTable(['View','Seen from'],P.map(function(p){return [p.cap,p.sub];})),src:'the model; not to scale'};
}
function bimDbFig(f,o,narrow){
  if(bimDbWhy(f)&&f!=='mdl.kpis')return null;
  if(f==='mdl.kpis')return bimDbKpis();
  if(f==='mdl.areas')return bimDbAreas();
  if(f==='mdl.stack')return bimDbStack(!!narrow);
  if(f==='mdl.axo')return bimDbAxo(!!narrow);
  if(f==='mdl.shadow')return bimDbShadow(!!narrow);
  if(f==='mdl.elev')return bimDbElev(!!narrow);
  if(f==='mdl.options')return bimOcFig();
  return f==='mdl.street'?bimDbStreet(!!narrow,o):null;
}
export { bimDbFig, bimDbFigs, bimDbRows, bimDbWhy };
