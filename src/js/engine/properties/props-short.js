/* props-short.js -- V415 (docs/work-orders/v415/SPEC.md): Properties, short. Each group is one line until it is opened, its name and what it
   says now; what is rarely changed is under More; a search finds any property. Nothing is left out. Here, without the page: the names
   shown, what is open at first, what is under More, what a shut group says, what a search finds. On the page it is props-short-run.js.
   A row: {label, value, field, box, on, of, head, changed}: field, it can be changed; box, it is one tick; on and of, how many ticks of
   how many; head, it is an item of a list; changed, it is not as its type says. */
var BIM_PQ_LOOK='Look in drawings';
var BIM_PQ_LOOKS=[
  {id:'technical',name:'Technical',from:'Graphics \u2014 Technical',say:'Used while Appearance is Technical: working drawings and prints.'},
  {id:'presentation',name:'Presentation',from:'Graphics \u2014 Presentation',say:'Used while Appearance is Presentation: boards and Present.'}];
/* the shown name; the group keeps its own (data-a3dpgrp), which commands and searches still know */
var BIM_PQ_NAMES={
  model:{'Identity Data':'Project details','Site Context':'Surroundings','Data Layers':'Data layers',Usages:'Uses',Statistics:'Counts'},
  obj:{'Identity Data':'Name and class',Constraints:'Position',Graphics:'Layer','Materials and Finishes':'Material',Dependencies:'Links','Make Building':'Make building',
    'Sketch Constraints':'Constraints',LOD:'Level of detail'}};
var BIM_PQ_OPEN={model:['Data Feature','Identity Data','Location','View'],obj:['Dimensions']};
/* under More, by the row's name without its unit; one ending in a space is how several begin */
var BIM_PQ_LESS={
  model:{Location:['UTC Offset','Time Zone','Daylight Saving','Heights Above'],Map:['Opacity','Model 0,0'],
    'Site Context':['Buildings','Ground Grid','Overpass','LOD','Sources'],'Data Layers':['Address','Area','Portals'],
    Statistics:['Version','Graphics'],View:['Walker','Units']},
  obj:{Dimensions:['Perimeter','Perimeter Points','Closed','Closure','Points','Triangles','Point of beginning','Boundary points','Survey Points','Extent','Leg '],
    'Materials and Finishes':['Density','Young\u2019s Modulus','Poisson\u2019s Ratio','Yield Strength','Tensile Strength','Thermal Conductivity','Specific Heat','Thermal Expansion'],
    'Look in drawings':['Opacity','Shadow'],'Identity Data':['Pinned','Classification','Source']}};

function bimPqName(name,kind){var N=BIM_PQ_NAMES[kind]||{};return N.hasOwnProperty(name)?N[name]:name;}
/* open at first: for the model, the groups named; for a thing, its first group, its sizes, and the words it is made of; a board's, all */
function bimPqStart(name,kind,first,rows){
  if(kind!=='model'&&kind!=='obj')return true;
  if(BIM_PQ_OPEN[kind].indexOf(name)>=0)return true;
  if(kind==='model')return false;
  return !!first||rows.some(function(r){return r.field&&(r.label==='Text'||r.label==='Title');});
}
function bimPqBare(label){return String(label||'').replace(/\s*\([^()]*\)\s*$/,'');}
function bimPqUnit(label){var m=/\(([^()]*)\)\s*$/.exec(String(label||''));return m&&m[1]!=='ft-in'&&m[1]!=='approx.'?m[1]:'';}
/* whether a row is under More. One that still needs an answer, or that was changed, stays in view */
function bimPqLess(name,kind,row){
  var L=(BIM_PQ_LESS[kind]||{})[name],b=bimPqBare(row.label);
  if(!L||row.changed)return false;
  if(!L.some(function(x){return x.charAt(x.length-1)===' '?b.indexOf(x)===0:b===x;}))return false;
  if(b==='UTC Offset')return row.value!=='';
  if(b==='Pinned')return !row.on;
  if(b==='Classification')return row.value==='(none)';
  return true;
}
function bimPqAt(rows,label){
  var i;
  for(i=0;i<rows.length;i++)if(bimPqBare(rows[i].label)===label)return rows[i];
  return {label:'',value:'',on:0,of:0};
}
function bimPqMany(n,one){return n+' '+one+(n===1?'':'s');}
function bimPqSize(rows){
  var L=['Length','Width','Depth','Height','Thickness'],u='',V=rows.filter(function(r){return L.indexOf(bimPqBare(r.label))>=0&&/\d/.test(r.value);}).slice(0,3);
  if(!V.length)return '';
  u=bimPqUnit(V[0].label);
  return V.map(function(r){return r.value;}).join(' x ')+(u?' '+u:'');
}
/* what a shut group says. x: {changed, state, items}: values changed in the looks, a state said in words, the items of a list with no rows */
function bimPqSum(name,kind,rows,x){
  var a,b,i,n,v=function(l){return bimPqAt(rows,l).value;};
  x=x||{};
  if(name===BIM_PQ_LOOK)return x.changed?bimPqMany(x.changed,'change'):'As its type';
  if(name==='History')return x.state||(x.items?'In '+bimPqMany(x.items,'version'):'Not in a version yet');
  if(kind==='model'){
    if(name==='Identity Data')return v('Project')||'Not named';
    if(name==='Location'){
      a=v('Latitude');b=v('Longitude');
      if(a===''||b==='')return 'Not set';
      return Math.abs(+a).toFixed(2)+(+a<0?' S, ':' N, ')+Math.abs(+b).toFixed(2)+(+b<0?' W':' E');
    }
    if(name==='Map')return v('Basemap');
    if(name==='Site Context'){a=bimPqAt(rows,'Get');return v('Radius')+' m, '+(a.on===a.of?'all kinds':a.on+' of '+a.of+' kinds');}
    if(name==='Data Layers'||name==='Usages'){
      n=rows.filter(function(r){return r.head;}).length;
      return name==='Usages'?bimPqMany(n,'use'):n?bimPqMany(n,'layer'):'None';
    }
    if(name==='Standards')return /^Not set/.test(v('Place'))?'Place not set':v('Place');
    if(name==='View')return [v('Active Level'),v('View')].filter(Boolean).join(', ');
    if(name==='Statistics')return bimPqMany(+v('Objects')||0,'object');
  }
  if(kind==='obj'){
    if(name==='Dimensions'){a=bimPqSize(rows);if(a)return a;}
    if(name==='Constraints')return v('Level')&&v('Level')!=='-'?v('Level'):v('Base Offset')?'At '+v('Base Offset')+(bimPqUnit(bimPqAt(rows,'Base Offset').label)?' '+bimPqUnit(bimPqAt(rows,'Base Offset').label):''):'';
    if(name==='Materials and Finishes')return /none/.test(v('Material'))?'None':v('Material');
    if(name==='Identity Data')return v('Name');
    if(name==='Make Building')return v('Made')?'Made':'Not made';
    if(name==='Dependencies'){n=rows.filter(function(r){return r.value!=='';}).length;return n?bimPqMany(n,'link'):'Not linked';}
    if(name==='Sketch Constraints'){n=rows.filter(function(r){return bimPqBare(r.label)!=='Degrees of Freedom';}).length;return n?String(n):'None';}
  }
  for(i=0;i<rows.length;i++)if(rows[i].value!==''&&!rows[i].box)return rows[i].value+(bimPqUnit(rows[i].label)&&/^-?[\d.,]+$/.test(rows[i].value)?' '+bimPqUnit(rows[i].label):'');
  return '';
}
/* every word typed is in the text, whatever its case */
function bimPqHit(q,text){
  text=String(text||'').toLowerCase();
  return String(q||'').toLowerCase().split(/\s+/).every(function(w){return text.indexOf(w)>=0;});
}
/* what a search shows of a group: all of it (its name was typed), some rows (which ones), or none */
function bimPqFind(q,name,kind,rows){
  var all=bimPqHit(q,bimPqName(name,kind)+' '+name),at=[];
  rows.forEach(function(r,i){if(r.label&&bimPqHit(q,r.label+' '+(r.words||'')))at.push(i);});
  return {all:all,rows:at,any:all||at.length>0};
}
export { BIM_PQ_LOOK, BIM_PQ_LOOKS, bimPqFind, bimPqLess, bimPqName, bimPqStart, bimPqSum };
