/* start-window.js -- V387 (docs/work-orders/v387/SPEC.md): the small window a new project starts with: its address, its name, its unit.
   Pure: what it says and what its answers mean. The page is start-window-run.js. */
var BIM_STW_UNITS=[['m','Metres'],['cm','Centimetres'],['mm','Millimetres'],['ft','Feet'],['ft-in','Feet and inches']];
function bimStwClean(s,n){return String(s===null||s===undefined?'':s).replace(/\s+/g,' ').replace(/^ | $/g,'').slice(0,n);}
/* a name the app gave, not the person */
function bimStwAuto(name){return /^(Project\d*|Untitled project|)$/i.test(bimStwClean(name,80));}
/* a project named by its address: the street, or the town. used: the other projects' names. '' when the address has no words in it */
function bimStwName(address,used){
  var t=bimStwClean(bimStwClean(address,200).split(',')[0],60),n,k=1;
  if(!/[^\d\s.,+\-]/.test(t))return '';
  function taken(x){return (used||[]).some(function(u){return bimStwClean(u,80).toLowerCase()===x.toLowerCase();});}
  for(n=t;taken(n);)n=t+' '+(++k);
  return n;
}
/* what the fields change: v {name, units}, was the same as the project has them. An emptied name keeps the one there was */
function bimStwDiff(v,was){
  var n=bimStwClean(v.name,80);
  return {name:n&&n!==was.name?n:null,units:v.units!==was.units&&BIM_STW_UNITS.some(function(u){return u[0]===v.units;})?v.units:null};
}
/* why a button cannot go on: '' when it can. go: 'find' or 'draw' */
function bimStwWhy(go,address){
  if(bimStwClean(address,200))return '';
  return go==='draw'?'Type an address or a town first: the lot is drawn over its map.':'Type the address first, or press Skip.';
}
/* s: {name, address, units, from: the template's name or ''}; esc: the page's own escape */
function bimStwHtml(s,esc){
  return '<form novalidate><b id="a3d-swh">New project</b>'+(s.from?'<span class="a3d-swf">From the template '+esc(s.from)+'</span>':'')+
    '<label>Address<input type="search" name="address" maxlength="200" autocomplete="off" placeholder="Street and town" value="'+esc(s.address)+'"></label>'+
    '<label>Name<input type="text" name="project" maxlength="80" autocomplete="off" spellcheck="false" value="'+esc(s.name)+'"></label>'+
    '<label>Units<select name="units">'+BIM_STW_UNITS.map(function(u){return '<option value="'+u[0]+'"'+(u[0]===s.units?' selected':'')+'>'+u[1]+'</option>';}).join('')+'</select></label>'+
    '<p role="status"></p><div class="a3d-pacb"><button type="submit" class="a3d-btn a3d-btn-pri">Find the lot</button>'+
    '<button type="button" class="a3d-btn" data-sw="draw">Draw the lot</button><button type="button" class="a3d-btn" data-sw="skip">Skip</button></div>'+
    '<small>The address is looked up by Nominatim, \u00a9 OpenStreetMap contributors.</small></form>';
}
export { bimStwAuto, bimStwDiff, bimStwHtml, bimStwName, bimStwWhy };
