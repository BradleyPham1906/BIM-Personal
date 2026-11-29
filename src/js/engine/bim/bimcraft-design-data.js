import { bimEsc } from '../layers/layer-manager.js';
import { A3D_DSN, bimDsnChange, bimDsnSave, bimDsnSnap, bimDsnStatus } from './bimcraft-design.js';

/* bimcraft-design-data.js -- V314, B8 and B9 of docs/research/plan-bim-mode.md: the building's types and schedules in
   Design, from BimCraft's own code (in runtime/bimcraft): wall types as layered assemblies (wall-assemblies.js
   validateAssembly, model-ops.js saveWallAssembly: an IfcWallType with its layer set, the walls of the type rebuilt), and
   the live schedules of doors, windows, walls by type (gross, deductions, net side area) and rooms (model-schedule.js
   schedules, scheduleCsv). Each change is the project's building (bim/bim-model.js through bimDsnChange). */

/* ---- pure (tests/unit/bimcraft-design-data.test.mjs) ---- */
/* a wall type from the form: its name, and one layer a line, "material thickness function", exterior first; the
   structure layers are its core. A key the model can keep ('wall-' and the name's letters). Errors in words. */
function bimDsnTypeRecipe(name,text,exterior){
  var nm=String(name||'').replace(/\s+/g,' ').trim(),lines=String(text||'').split(/\n/),layers=[],i,m,bad=[];
  if(!nm)return {error:'Give the wall type a name'};
  for(i=0;i<lines.length;i++){
    if(!lines[i].trim())continue;
    m=/^\s*(.+?)\s+(\d+(?:\.\d+)?)\s*(?:mm)?\s+(finish|substrate|structure|insulation|membrane)\s*$/i.exec(lines[i]);
    if(!m){bad.push(i+1);continue;}
    layers.push({mat:m[1].trim(),t:+m[2],function:m[3].toLowerCase(),core:m[3].toLowerCase()==='structure'});
  }
  if(bad.length)return {error:'Line '+bad[0]+' is not "material thickness function" (functions: finish, substrate, structure, insulation, membrane)'};
  if(!layers.length)return {error:'A wall type needs at least one layer'};
  if(!layers.some(function(l){return l.core;}))return {error:'One layer at least must be structure: it is the wall\'s core'};
  var key='wall-'+nm.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60);
  return {recipe:{version:1,key:key,name:nm,exterior:!!exterior,layers:layers}};
}
/* a schedule (head, rows, total) as an HTML table, its CSV a button away */
function bimDsnSchedHtml(title,s,key,esc){
  if(!s||!s.head)return '';
  return '<details class="a3d-dsn-sched"><summary>'+esc(title)+' <span>'+s.rows.length+'</span></summary><table><tr>'+s.head.map(function(h){return '<th>'+esc(h)+'</th>';}).join('')+'</tr>'+
    s.rows.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+esc(c)+'</td>';}).join('')+'</tr>';}).join('')+
    (s.total?'<tr class="a3d-dsn-total">'+s.total.map(function(c){return '<td>'+esc(c)+'</td>';}).join('')+'</tr>':'')+
    '</table><button type="button" data-dsn="csv-'+key+'">CSV</button></details>';
}

/* ---- the schedules ---- */
function bimDsnSchedules(){
  var D=A3D_DSN,C=D.C,snap=bimDsnSnap(),loops=new Map(),i;
  for(i=0;i<snap.levels.length;i++){try{loops.set(snap.levels[i].id,C.modelOps.loopsOf(D.ed,snap.levels[i].id));}catch(eL){}}
  return C.modelSchedule.schedules(snap,loops,{fmtLen:function(v){return (Math.round(v)/1000).toFixed(2);},fmtArea:function(v){return (v/1e6).toFixed(2);},
    t:C.i18n.t,unit:'m'});
}
/* Design's side panel gains the schedules and the types (after its own lists) */
function bimDsnDataSide(){
  var S;
  try{S=bimDsnSchedules();}catch(e){console.warn('[BIM] Design: schedules',e);return '<p>The schedules could not be read: '+bimEsc(String(e&&e.message||e))+'</p>';}
  return '<h4>Schedules</h4>'+bimDsnSchedHtml('Doors',S.doors,'doors',bimEsc)+bimDsnSchedHtml('Windows',S.windows,'windows',bimEsc)+
    bimDsnSchedHtml('Walls by type',S.walls,'walls',bimEsc)+bimDsnSchedHtml('Rooms',S.rooms,'rooms',bimEsc)+
    '<h4>Wall types</h4><div class="a3d-dsn-types">'+bimDsnTypeList()+'</div>'+
    '<details class="a3d-dsn-newtype"><summary>New wall type</summary><label>Name <input data-dsnnt="name" maxlength="100"></label>'+
    '<label><input type="checkbox" data-dsnnt="ext" checked> Exterior</label>'+
    '<label>Layers, exterior first: material, mm, function<textarea data-dsnnt="layers" rows="4">brick 100 finish\ncavity insulation 50 insulation\nconcrete block 140 structure\ngypsum 13 finish</textarea></label>'+
    '<button type="button" data-dsn="walltype">Save the type</button></details>';
}
/* the wall types the building knows: BimCraft's starter types and those made here (its assemblies) */
function bimDsnWallTypes(){
  var D=A3D_DSN,C=D.C,out=C.modelWalls.WALL_TYPES.map(function(x){return {key:x.key,name:x.key,t:x.layers.reduce(function(a,l){return a+l.t;},0),own:false};});
  try{
    var w=new C.modelWrite.ModelWriter(C.ifc,D.ed.api,D.ed.mid);
    C.wallAssemblies.readAssemblies(w,'wall').forEach(function(r){out.push({key:r.key,name:r.name||r.key,t:(r.layers||[]).reduce(function(a,l){return a+(+l.t||0);},0),own:true});});
  }catch(eA){}
  return out;
}
function bimDsnTypeList(){
  return '<table><tr><th>Type</th><th>mm</th></tr>'+bimDsnWallTypes().map(function(x){return '<tr><td>'+bimEsc(x.name)+(x.own?' (made here)':'')+'</td><td>'+Math.round(x.t)+'</td></tr>';}).join('')+'</table>';
}
/* the wall type list of the bar, with the types made here */
function bimDsnTypeOptions(){
  var D=A3D_DSN,sel=D.el&&D.el.querySelector('[data-dsntype="wall"]');
  if(!sel)return;
  sel.innerHTML=bimDsnWallTypes().map(function(x){return '<option value="'+bimEsc(x.key)+'"'+(x.key===D.wallType?' selected':'')+'>'+bimEsc(x.name)+'</option>';}).join('');
}
/* a button of the side panel: a CSV, or a new wall type; true when it took it */
function bimDsnDataAct(a){
  var D=A3D_DSN,m=/^csv-(doors|windows|walls|rooms)$/.exec(a);
  if(m){
    var S=bimDsnSchedules()[m[1]];
    bimDsnSave(D.C.modelSchedule.scheduleCsv(S),D.name+' '+m[1]+'.csv','text/csv');
    bimDsnStatus('The '+m[1]+' schedule saved as CSV ('+S.rows.length+' rows)');
    return true;
  }
  if(a!=='walltype')return false;
  var q=function(k){return D.el.querySelector('[data-dsnnt="'+k+'"]');};
  var R=bimDsnTypeRecipe(q('name')&&q('name').value,q('layers')&&q('layers').value,q('ext')&&q('ext').checked);
  if(R.error){bimDsnStatus(R.error);return true;}
  try{D.C.wallAssemblies.validateAssembly(R.recipe);}catch(eV){bimDsnStatus('The wall type is not valid: '+String(eV&&eV.message||eV));return true;}
  if(bimDsnChange(D.C.modelOps.saveWallAssembly(R.recipe),'The wall type')){
    D.wallType=R.recipe.key;bimDsnTypeOptions();
    bimDsnStatus('Wall type '+R.recipe.name+' saved in the building ('+R.recipe.layers.reduce(function(a,l){return a+l.t;},0)+' mm); the Wall tool draws it now');
  }
  return true;
}
export { bimDsnDataAct, bimDsnDataSide, bimDsnTypeOptions };
