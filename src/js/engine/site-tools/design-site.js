import { A3D } from '../core/state.js';
import { bimIsLot } from '../site/property.js';
import { bimPointInPoly, bimPolyArea } from '../bim/rooms.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimRainFlow } from '../analysis/simulation.js';
import { bimStd, bimStdPick, bimStdRec, bimStdResolve } from '../standards/registry.js';
import { bimIslandSolve, bimTreesRequired } from './parking-landscape.js';
import { bimPathMst, bimPathProfile, bimPathSlope } from './site-paths.js';
import { BIM_NYS_BIO, bimBioArea, bimWqv } from './bioretention.js';
import { civilCraftAppDoc, civilCraftAppWin } from '../civil/civilcraft-app.js';
import { bimDesignCall } from '../commands/design-tools.js';
import { bimAdBounds, bimAdOutline } from '../bim/adaptive-plan.js';

  /* __acad3dV359-361. Site design shares the model's terrain and standards.
     Civil records are copied out, never rebuilt into the source project. */
  function bimDsWater(a){
    var edition=a.edition||bimStdResolve('water.nys').ed.id.split('.').pop();
    if(!Object.prototype.hasOwnProperty.call(BIM_NYS_BIO,edition))return {error:'unknown edition'};
    var rain=bimWqv(a.rain,a.impervious,a.acres,BIM_NYS_BIO[edition].minP);
    if(rain.error)return rain;
    var bio=bimBioArea(rain.cubicFeet,a.depth,a.head,edition);
    if(bio.error)return bio;
    return {edition:edition,P:rain.P,Rv:rain.Rv,acreFeet:rain.acreFeet,cubicFeet:rain.cubicFeet,area:bio.area};
  }
  function bimDsDrainage(){
    var boundary=A3D.objs.filter(bimIsLot)[0],rings=boundary?bimAdOutline(boundary):[],hard=[],box,area=0,covered=0,total=0;
    A3D.objs.forEach(function(o){
      var kind=(o.bim||{}).type;
      if(o.way){o.way.rings.forEach(function(P){hard.push([P]);});return;}   /* __acad3dV397 */
      if(o.park){o.park.rings.forEach(function(P){hard.push([P]);});return;}   /* __acad3dV396: its paving is in many pieces */
      if(o.impervious===true||kind==='roof'||kind==='floor'||kind==='paving'||o.massing){
        var loops=bimAdOutline(o);if(loops.length)hard.push(loops);
      }
    });
    if(!rings.length)return {};
    area=bimPolyArea(rings[0]);box=bimAdBounds(rings[0]);
    // Sample the union so overlapping roofs and stacked floor surfaces count once.
    for(var j=0;j<100;j++)for(var i=0;i<100;i++){
      var p=[box[0]+(i+0.5)*(box[2]-box[0])/100,box[1]+(j+0.5)*(box[3]-box[1])/100];
      if(!bimPointInPoly(p,rings[0]))continue;
      total++;
      if(hard.some(function(loops){return bimPointInPoly(p,loops[0])&&!loops.slice(1).some(function(h){return bimPointInPoly(p,h);});}))covered++;
    }
    return {name:boundary.name,acres:area/4046.8564224,impervious:total&&hard.length?covered*100/total:null};
  }
  function bimDsParking(a){
    var ny=a.place==='nyc',topic=ny?'lot.nyc':'lot.nc',spaces=0,existing=0,added=[],blocked=[],rows=[];
    var ft=a.sqft||0,per=bimStd(topic,'per'),check,apply,rule,result;
    if(!a.rows.length||a.rows.length>1000)return {error:'Choose 1 to 1,000 parking rows.'};
    a.rows.forEach(function(row){
      var positions=row.positions,islands=row.islands||[];
      if(!(positions>0&&positions<=10000&&positions%1===0)||!Array.isArray(islands))return;
      if(islands.some(function(x,i){return !(x>=0&&x<positions&&x%1===0)||islands.indexOf(x)!==i;}))return;
      spaces+=positions-islands.length;existing+=islands.length;
      rows.push({positions:positions,islands:islands.slice()});
    });
    if(rows.length!==a.rows.length||spaces>20000)return {error:'Check row sizes and island positions (20,000 stalls maximum).'};
    apply=spaces>=bimStd(topic,'spaces')||(ny&&ft>=bimStd(topic,'area'));
    rule={perSpaces:per,round:ny?'half-up':'up'};
    check={spaces:spaces,existing:existing,interior:apply,required:apply?bimTreesRequired(spaces,rule):0,
      frontage:ny&&!!a.frontage&&(spaces>=bimStd('lot.edge','spaces')||ft>=bimStd('lot.edge','area'))};
    if(!apply||!a.solve)return check;
    function mark(i,k){
      var reserved=a.rows[i].reserved||[];
      if(reserved.indexOf(k)>=0){blocked.push([i,k]);return;}
      added.push([i,k]);
    }
    if(ny)rows.forEach(function(row,i){
      var count=row.positions-row.islands.length,max=bimStd(topic,'run'),ends=bimStd(topic,'ends'),run=0,k;
      function island(pos){
        if(row.islands.indexOf(pos)>=0)return;
        mark(i,pos);row.islands.push(pos);
      }
      if(count>=ends){island(0);island(row.positions-1);}
      for(k=0;k<row.positions;k++){
        if(row.islands.indexOf(k)>=0)run=0;
        else if(run===max){island(k);run=0;}
        else run++;
      }
    });
    result=bimIslandSolve(rows,rule,a.trees,mark);
    if(result.error)return result;
    check.added=added;check.blocked=blocked;check.proposal=blocked.length?null:result;
    return check;
  }
  function bimDsRoute(grid,points,limit,neighbours,threshold){
    var n=points.length,paths=[],cost=[],i,j,r,tree;
    if(n<2||n>20)return {error:'Pick 2 to 20 terrain points.'};
    for(i=0;i<n;i++){
      var pt=points[i];
      if(!Array.isArray(pt)||pt.length!==2||!pt.every(function(x){return typeof x==='number'&&x>=0&&x%1===0;})||
          pt[0]>=grid.nx||pt[1]>=grid.ny||grid.z[pt[1]*grid.nx+pt[0]]===null)return {error:'Pick points inside the terrain.'};
      paths.push([]);cost.push([]);
    }
    for(i=0;i<n;i++)for(j=i+1;j<n;j++){
      r=bimPathSlope(grid.z,grid.nx,grid.ny,grid.cell,points[i],points[j],{maxSlope:limit,neighbours:neighbours});
      cost[i][j]=cost[j][i]=r.error?Infinity:r.length;
      if(!r.error)paths[i][j]={path:r.path,profile:bimPathProfile(r.path,grid.z,grid.nx,grid.cell,threshold)};
    }
    tree=bimPathMst(n,cost);
    if(tree.error)return tree;
    return {total:tree.total,segments:tree.edges.map(function(e){
      var pair=paths[Math.min(e[0],e[1])][Math.max(e[0],e[1])];
      return {from:e[0],to:e[1],path:e[0]<e[1]?pair.path:pair.path.slice().reverse(),profile:pair.profile};
    })};
  }
  function bimDsTerrain(){
    var r=bimRainFlow(null,{res:96}),z=[];
    if(r.error)return r;
    for(var i=0;i<r.H.length;i++)z.push(r.ok[i]?r.H[i]:null);
    return {name:r.name,z:z,nx:r.nx,ny:r.nz,cell:r.cell,x:r.x0,y:r.z0};
  }
  function bimDsTools(add,read){
    var num={type:'number',minimum:0},fields={place:{type:'string',enum:['nyc','nc'],default:'nyc'},
      rows:{type:'array',items:{type:'object',required:['positions'],properties:{positions:{type:'integer',minimum:1},islands:{type:'array'},reserved:{type:'array'}}}},
      sqft:num,frontage:{type:'boolean'},trees:{type:'integer',minimum:1,default:1}};
    ['parking_check','parking_solve'].forEach(function(k,i){
      add(k,i?'Propose parking islands':'Check parking landscape','read',fields,['rows'],read(function(a){a.solve=!!i;return bimDsParking(a);}));
    });
    add('slope_paths','Join terrain grid points','read',{points:{type:'array',minItems:2},limit:{type:'number',minimum:0.00001,default:0.05},
      neighbours:{type:'integer',enum:[8,16],default:8}},['points'],read(function(a){
      var g=bimDsTerrain();
      return g.error?g:bimDsRoute(g,a.points,a.limit,a.neighbours,bimStd('route.ada','walk'));
    }));
    add('bioretention','Size a bioretention filter','read',{rain:num,acres:num,impervious:{type:'number',minimum:0,maximum:100},
      depth:{type:'number',minimum:0.001,default:2.5},head:{type:'number',minimum:0,default:0.5},edition:{type:'string',enum:['2015','2024']}},
      ['rain','acres','impervious'],read(bimDsWater));
  }
  function bimDsCivil(rec,units,done){
    var doc=civilCraftAppDoc();
    if(!doc){done({error:'Open Civil mode first.'});return;}
    var script=doc.createElement('script');
    script.type='module';
    script.textContent="import {computeLot} from './assets/apps/civilcraft/0.13/parking-apply.js';"+
      "document.dispatchEvent(new CustomEvent('design-lot',{detail:computeLot}));";
    doc.addEventListener('design-lot',function(e){
      try{
        var lot=e.detail(JSON.parse(JSON.stringify(rec)),{units:units}).layout;
        done(bimDsRows(lot,units));
      }catch(err){done({error:err.message});}
    },{once:true});
    script.onerror=function(){done({error:'Civil parking module unavailable.'});};
    doc.head.appendChild(script);
  }
  function bimDsRows(lot,units){
    var by=Object.create(null),rows=[],angle=lot.orientation*Math.PI/180;
    function centre(poly){
      var x=0,y=0;poly.forEach(function(p){x+=p.x;y+=p.y;});
      return {x:x/poly.length,y:y/poly.length};
    }
    function item(poly,kind){
      var p=centre(poly);
      return {at:p.x*Math.cos(angle)+p.y*Math.sin(angle),across:p.y*Math.cos(angle)-p.x*Math.sin(angle),kind:kind,poly:poly};
    }
    lot.stalls.forEach(function(s){if(!by[s.row])by[s.row]=[];by[s.row].push(item(s.poly,s.kind));});
    var keys=Object.keys(by);
    if(!keys.length)return {error:'The lot has no stalls.'};
    lot.islands.forEach(function(island){
      var v=item(island.poly,'island'),best=Infinity,which;
      keys.forEach(function(k){
        var d=Math.abs(by[k][0].across-v.across);
        if(d<best){best=d;which=k;}
      });
      by[which].push(v);
    });
    keys.forEach(function(k){
      var line=by[k].sort(function(a,b){return a.at-b.at;}),r={positions:line.length,islands:[],reserved:[],cells:line};
      line.forEach(function(v,i){if(v.kind==='island')r.islands.push(i);else if(v.kind!=='standard')r.reserved.push(i);});
      rows.push(r);
    });
    return {rows:rows,sqft:lot.area.lot*(units==='m'?10.763910417:1)};
  }
  function bimDsHtml(){
    var state=bimDsCivilState(),lots=state&&state.parking||[],site=bimDsDrainage(),ed=bimStdResolve('water.nys').ed;
    function field(key,label,value){
      return '<label>'+label+'<input data-ds="'+key+'" type="number" min="0" step="any" value="'+(value==null?'':value)+'"></label>';
    }
    return '<section class="ad-box"><h3>Water quality &amp; bioretention</h3>'+
      '<div class="ad-note">'+(site.acres?'Drainage from '+bimEsc(site.name||'property')+'. Review the sampled roof, floor and paving coverage.':'Enter drainage area and surface coverage or draw a property.')+
      ' Use the 90th percentile rainfall from NYS Figure 4.1.</div><div class="ad-fields">'+
      '<label>NYS manual<select data-ds="edition">'+bimStdRec('water.nys').eds.map(function(e){return '<option value="'+e.id.slice(-4)+'"'+(e.id===ed.id?' selected':'')+'>'+e.id.slice(-4)+'</option>';}).join('')+'</select></label>'+
      field('rain','Rain (in)',null)+field('acres','Drainage (ac)',site.acres&&site.acres.toFixed(4))+
      field('impervious','Impervious (%)',site.impervious!=null?site.impervious.toFixed(1):null)+field('depth','Filter depth (ft)',2.5)+field('head','Mean head (ft)',0.5)+
      '</div><button data-ds="water">Calculate</button><output data-ds="volume"></output></section>'+
      '<section class="ad-box"><h3>Parking landscape</h3><div class="ad-fields">'+
      '<label>Ordinance<select data-ds="place"><option value="nyc">NYC · 37-921 / 922</option><option value="nc">Henderson County · 42-171</option></select></label>'+
      '<label>Lot<select data-ds="lot"><option value="">Draw rows by count</option>'+lots.map(function(l,i){return '<option value="'+i+'">'+bimEsc(l.name||l.id)+'</option>';}).join('')+'</select></label>'+
      '<label>Positions by row<input data-ds="rows" value="40, 40, 40, 40"></label>'+field('sqft','Lot area (ft²)',null)+field('trees','Trees per island',1)+
      '<label>Street frontage<input data-ds="frontage" type="checkbox"></label></div>'+
      '<div class="ad-note">Open a lot in Civil to read its geometry here. Blue shows reserved stalls, green shows existing islands and orange shows proposed islands. Check planting dimensions separately.</div>'+
      '<button data-ds="parking">Check and propose</button><output data-ds="counts"></output><canvas hidden width="560" height="210" data-ds="lotcv"></canvas></section>'+
      '<section class="ad-box"><h3>Paths on terrain</h3><div class="ad-line"><select data-ds="slope" aria-label="Grade limit">'+
      '<option value="walk">ADA walk · 1:20</option><option value="ramp">ADA ramp · 1:12</option><option value="trail">ABA trail · 1:8</option></select>'+
      '<select data-ds="steps" aria-label="Neighbours"><option>8</option><option>16</option></select><button data-ds="sample">Sample terrain</button>'+
      '<button data-ds="route">Join points</button><button data-ds="clear">Clear</button></div>'+
      '<div class="ad-note">Click at least two points on the sampled terrain. Running slope only. Check cross slopes, resting intervals and landings separately.</div>'+
      '<canvas hidden data-ds="map" width="560" height="270"></canvas><output data-ds="profile"></output></section>';
  }
  function bimDsCivilState(){
    var win=civilCraftAppWin();
    try{return win&&win.civilcraft&&win.civilcraft.project.state;}catch(e){return null;}
  }
  function bimDsLotDraw(cv,rows,add){
    var g=cv.getContext('2d'),shapes=[],points=[],box,s;
    rows.forEach(function(r,i){
      for(var k=0;k<r.positions;k++){
        var poly=r.cells?r.cells[k].poly.map(function(p){return [p.x,p.y];}):[[k,3*i],[k+1,3*i],[k+1,3*i+2],[k,3*i+2]];
        var color=r.islands.indexOf(k)>=0?'#5a986b':(r.reserved||[]).indexOf(k)>=0?'#5897ce':'#d5e1e4';
        if(add.some(function(pair){return pair[0]===i&&pair[1]===k;}))color='#e58b36';
        shapes.push({poly:poly,color:color});Array.prototype.push.apply(points,poly);
      }
    });
    box=bimAdBounds(points);s=Math.min(540/(box[2]-box[0]),190/(box[3]-box[1]));
    cv.hidden=false;g.clearRect(0,0,560,210);g.strokeStyle='#526776';
    shapes.forEach(function(shape){
      g.beginPath();shape.poly.forEach(function(p){g.lineTo(10+s*(p[0]-box[0]),200-s*(p[1]-box[1]));});
      g.closePath();g.fillStyle=shape.color;g.fill();g.stroke();
    });
  }
  function bimDsWire(d){
    function q(k){return d.querySelector('[data-ds="'+k+'"]');}
    function val(k){return q(k).value;}
    function msg(k,m){q(k).textContent=m;}
    var grid=null,pts=[],cv=q('map'),g=cv.getContext('2d'),scale,ox,oy;
    q('water').onclick=function(){
      var a={edition:val('edition')};
      ['rain','acres','impervious','depth','head'].forEach(function(k){if(val(k)!=='')a[k]=+val(k);});
      var r=bimDesignCall('bioretention',a),w=r.result;
      msg('volume',r.ok?'P '+w.P+' in · Rv '+w.Rv.toFixed(3)+' · '+w.acreFeet.toFixed(4)+' ac-ft · '+w.cubicFeet.toFixed(1)+' ft³ · Filter '+w.area.toFixed(1)+' ft²':r.why);
    };
    q('edition').onchange=function(){bimStdPick('water.nys','water.nys.'+val('edition'));msg('volume','');};
    function lot(data){
      if(data.error){msg('counts',data.error);return;}
      if(data.sqft!==undefined)q('sqft').value=data.sqft.toFixed(1);
      var a={rows:data.rows,place:val('place'),sqft:+val('sqft'),trees:+val('trees'),frontage:q('frontage').checked};
      var result=bimDesignCall('parking_solve',a),r=result.result;
      if(!result.ok){msg('counts',result.why);return;}
      var note=r.spaces+' stalls · '+r.required+' trees initially · '+r.existing+' existing islands. ';
      note+=!r.interior?'Below interior threshold.':r.proposal?'Add '+r.added.length+' islands → '+r.proposal.stalls+' stalls, '+r.proposal.trees+' trees.':
        'A proposed island conflicts with reserved parking. Adjust the lot.';
      if(r.frontage)note+=' NYC perimeter threshold met.';
      msg('counts',note);bimDsLotDraw(q('lotcv'),data.rows,r.added||[]);
    }
    q('lot').onchange=function(){q('rows').disabled=val('lot')!=='';q('lotcv').hidden=true;msg('counts','');};
    q('parking').onclick=function(){
      var state=bimDsCivilState(),idx=val('lot');
      q('lotcv').hidden=true;
      if(idx==='')lot({rows:val('rows').split(',').map(function(n){return {positions:+n,islands:[]};})});
      else if(state&&state.parking[idx])bimDsCivil(state.parking[idx],state.units,lot);
      else msg('counts','Reopen the Site tab to refresh Civil lots.');
    };
    function draw(links){
      if(!grid)return;
      cv.hidden=false;
      scale=Math.min(548/grid.nx,258/grid.ny);ox=(560-scale*grid.nx)/2;oy=(270-scale*grid.ny)/2;
      var heights=grid.z.filter(function(z){return z!==null;}),lo=Math.min.apply(null,heights),hi=Math.max.apply(null,heights);
      g.clearRect(0,0,560,270);
      grid.z.forEach(function(z,k){
        if(z===null)return;
        g.fillStyle='hsl(166,23%,'+(87-42*(z-lo)/Math.max(0.001,hi-lo))+'%)';
        g.fillRect(ox+k%grid.nx*scale,oy+Math.floor(k/grid.nx)*scale,scale+0.5,scale+0.5);
      });
      (links||[]).forEach(function(link){
        g.beginPath();g.lineWidth=3;g.strokeStyle='#963926';
        link.path.forEach(function(p){g.lineTo(ox+(p[0]+0.5)*scale,oy+(p[1]+0.5)*scale);});g.stroke();
      });
      pts.forEach(function(p,i){
        var x=ox+(p[0]+0.5)*scale,y=oy+(p[1]+0.5)*scale;
        g.beginPath();g.arc(x,y,8,0,2*Math.PI);g.fillStyle='#163453';g.fill();g.fillStyle='white';g.textAlign='center';g.fillText(String(i+1),x,y+3);
      });
    }
    q('sample').onclick=function(){
      var r=bimDsTerrain();
      if(r.error){msg('profile',r.error);return;}
      grid=r;pts=[];draw();msg('profile',grid.name+' · '+grid.cell.toFixed(2)+' m grid. Pick points.');
    };
    cv.onclick=function(e){
      var box=cv.getBoundingClientRect(),x=Math.floor(((e.clientX-box.left)*560/box.width-ox)/scale),y=Math.floor(((e.clientY-box.top)*270/box.height-oy)/scale);
      if(x<0||y<0||x>=grid.nx||y>=grid.ny||grid.z[y*grid.nx+x]===null)return;
      if(pts.length>=20||pts.some(function(p){return x===p[0]&&y===p[1];}))return;
      pts.push([x,y]);draw();msg('profile',pts.length+' points');
    };
    q('clear').onclick=function(){pts=[];draw();msg('profile','');};
    q('route').onclick=function(){
      if(!grid){msg('profile','Sample terrain first.');return;}
      var trail=val('slope')==='trail',limit=bimStd(trail?'route.aba':'route.ada',val('slope'));
      var result=bimDsRoute(grid,pts,limit,+val('steps'),trail?bimStd('route.aba','steep'):bimStd('route.ada','walk'));
      draw(result.segments);
      if(result.error){msg('profile',result.error);return;}
      msg('profile',result.total.toFixed(1)+' m total\n'+result.segments.map(function(seg){
        var p=seg.profile;
        return (seg.from+1)+' → '+(seg.to+1)+' · '+p.length.toFixed(1)+' m · max '+(100*p.steepest).toFixed(1)+'% · '+p.over.toFixed(1)+
          ' m above '+(trail?'1:12':'1:20')+' · longest run '+p.longestRunOver.toFixed(1)+' m'+(trail&&p.over>p.length*bimStd('route.aba','share')?' · review steep share':'');
      }).join('\n'));
    };
  }
export { bimDsHtml, bimDsTools, bimDsWire };
