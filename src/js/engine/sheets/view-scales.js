/* view-scales.js -- V433 (docs/work-orders/v433/SPEC.md): the scales a view on a sheet can have, in the project's own units, said and read as a
   drawing says them. Pure: tests/unit/view-scales.test.mjs. A scale is its denominator: 96 is 1:96, which is 1/8" = 1'-0". */
var BIM_SC_M=[1,2,5,10,20,25,50,100,200,250,500,1000,1250,2000,2500,5000];
var BIM_SC_F=[[1,'Full size'],[4,'3" = 1\'-0"'],[8,'1 1/2" = 1\'-0"'],[12,'1" = 1\'-0"'],[16,'3/4" = 1\'-0"'],[24,'1/2" = 1\'-0"'],[32,'3/8" = 1\'-0"'],[48,'1/4" = 1\'-0"'],
  [64,'3/16" = 1\'-0"'],[96,'1/8" = 1\'-0"'],[128,'3/32" = 1\'-0"'],[192,'1/16" = 1\'-0"'],[384,'1/32" = 1\'-0"'],[120,'1" = 10\''],[240,'1" = 20\''],[360,'1" = 30\''],
  [480,'1" = 40\''],[600,'1" = 50\''],[720,'1" = 60\''],[1200,'1" = 100\''],[2400,'1" = 200\''],[4800,'1" = 400\''],[6000,'1" = 500\''],[12000,'1" = 1000\'']];
function bimScOf(feet){return feet?BIM_SC_F:BIM_SC_M.map(function(d){return [d,'1:'+d];});}
/* the denominators, smallest first: the steps the wheel takes, and what a view is fitted to */
function bimScDens(feet){return bimScOf(feet).map(function(s){return s[0];}).sort(function(a,b){return a-b;});}
function bimScNext(d,dir,feet){
  var L=bimScDens(feet),i;
  if(dir<0){for(i=L.length-1;i>=0;i--)if(L[i]<d-1e-9)return L[i];return d;}
  for(i=0;i<L.length;i++)if(L[i]>d+1e-9)return L[i];
  return d;
}
/* a scale in words. gap: as it is printed under a view, 1 : 100 */
function bimScSaid(d,feet,gap){
  var L=feet?BIM_SC_F:[],i;
  for(i=0;i<L.length;i++)if(Math.abs(L[i][0]-d)<1e-6)return L[i][1];
  return '1'+(gap?' : ':':')+Math.round(d*100)/100;
}
/* inches from a length: 1/8", 1 1/2", 20', 1'-0", 6; u is the mark a bare number has */
function bimScInches(s,u){
  var N='(?:(\\d+(?:\\.\\d+)?|\\.\\d+)|(?:(\\d+)[ -]+)?(\\d+)\\/(\\d+))',m;
  function v(a,w,p,q){return a!==undefined?+a:+q?+(w||0)+p/q:NaN;}
  if((m=new RegExp('^(\\d+(?:\\.\\d+)?) ?\'[ -]*'+N+' ?"?$').exec(s)))return +m[1]*12+v(m[2],m[3],m[4],m[5]);
  if((m=new RegExp('^'+N+' ?([\'"]?)$').exec(s)))return v(m[1],m[2],m[3],m[4])*((m[5]||u)==='\''?12:1);
  return NaN;
}
/* what is typed -> its denominator, or null: 1:300, 300, 1/8" = 1', 1/8, 1" = 25' */
function bimScRead(s){
  var t=String(s||'').toLowerCase().replace(/[\u2018\u2019\u2032]/g,'\'').replace(/[\u201c\u201d\u2033]/g,'"').replace(/\binch(es)?\b|\bin\b/g,'"').replace(/\bfeet\b|\bfoot\b|\bft\b/g,'\'').replace(/\s+/g,' ').trim(),m,d=NaN,p;
  if((m=/^(?:(\d+(?:\.\d+)?) ?: ?)?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)$/.exec(t)))d=+m[2].replace(/,/g,'')/(m[1]===undefined?1:+m[1]);
  else{
    p=t.split('=');
    if(p.length===2)d=bimScInches(p[1].trim(),'\'')/bimScInches(p[0].trim(),'"');
    else if(/[\/"]/.test(t))d=12/bimScInches(t,'"');   /* 1/8 alone is to the foot */
  }
  return isFinite(d)&&d>=1&&d<=1e7?Math.round(d*1e4)/1e4:null;
}
/* the choices: the project's own first, the other kind after; a scale of neither is listed as it is */
function bimScOptions(d,feet){
  var hit=false,h;
  function esc(x){return x.replace(/"/g,'&quot;');}
  function grp(f){return '<optgroup label="'+(f?'Feet and inches':'Metric')+'">'+bimScOf(f).filter(function(s){return f===feet||s[0]!==1;}).map(function(s){
    var on=!hit&&Math.abs(s[0]-d)<1e-6;if(on)hit=true;
    return '<option value="'+s[0]+'"'+(on?' selected':'')+'>'+esc(s[1])+'</option>';}).join('')+'</optgroup>';}
  h=grp(feet)+grp(!feet);
  return (hit?'':'<option value="'+d+'" selected>'+bimScSaid(d,false)+'</option>')+'<option value="own">Type a scale\u2026</option>'+h;
}
export { bimScDens, bimScNext, bimScOptions, bimScRead, bimScSaid };
