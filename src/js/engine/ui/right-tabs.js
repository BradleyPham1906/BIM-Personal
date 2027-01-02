/* right-tabs.js -- V407 (docs/work-orders/v407/SPEC.md): the right side is one panel beside the drawing, with tabs: Properties, Areas,
   Results, the Assistant. Here, without the page: which tabs there are and which is on, how wide it is, and the order of Properties'
   groups. On the page it is right-tabs-run.js. (bimRt names are the room table's, V392.) */
/* the groups a person changes most; how a thing is filed and drawn in print comes last */
var BIM_RP_FIRST=['Use','Building','Asset','Dimensions','Setbacks','Constraints','Materials and Finishes','Finishes','Clearance','Graphics'];
var BIM_RP_LAST=['Graphics \u2014 Technical','Graphics \u2014 Presentation','Identity Data','LOD','SketchUp','Dependencies','History'];

/* s: {sel, shut, asked, building, results, sheet}: sheet (V418), a sheet or a board is drawn on, and its text styles are a tab; what is selected; what the panel was shut for; the tab pressed last; whether there is a
   building, and an analysis. A tab asked for stays while other things are selected. {open, tabs:[{id, name, on}]} */
function bimRpTabs(s){
  var T=[['props','Properties',true],['styles','Styles',!!s.sheet],['comments','Comments',!!s.sheet],['tools','Tools',!!s.sheet],['areas','Areas',!!s.building&&(!s.sheet||s.asked==='areas')],['results','Results',!!s.results&&!s.sheet],['assistant','Assistant',true]],tabs,on='',open;
  tabs=T.filter(function(t){return t[2];});
  tabs.forEach(function(t){if(t[0]===s.asked)on=t[0];});
  if(!on)on='props';
  open=on==='props'&&s.asked!=='props'?!!s.sel&&s.shut!==s.sel:true;
  return {open:open,tabs:tabs.map(function(t){return {id:t[0],name:t[1],on:t[0]===on};})};
}
/* the width it gets: 280 to 560, the drawing keeping 480 beside the left panel, whose right edge is left; 0: there is no room for both */
function bimRpWide(want,page,left){
  var most=Math.min(560,page-left-480);
  if(page<720||most<280)return 0;
  return Math.min(most,Math.max(280,want||320));
}
/* the groups with rows in them: those named first, in that order, then the others as they came. The same objects, in a new list */
function bimRpOrder(groups,first){
  var full=groups.filter(function(g){return g.rows>0;}),out=[];
  first.forEach(function(t){full.forEach(function(g){if(g.title===t&&out.indexOf(g)<0)out.push(g);});});
  full.forEach(function(g){if(out.indexOf(g)<0)out.push(g);});
  return out;
}
export { BIM_RP_FIRST, BIM_RP_LAST, bimRpOrder, bimRpTabs, bimRpWide };
