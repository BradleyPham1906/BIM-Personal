/* mark-symbols.js -- __acad3dV428 (docs/work-orders/v428/SPEC.md): the symbols of the Tools tab, drawn by us: [key, name, its lines]. Each stands in a box of
   24 by 24 and is drawn in one colour: M, L and Z as in a path, O x y r a ring, D x y r a dot, T words in the middle. A function: a file is read early. */
function bimMsAll(){
  return [['tick','Checked','M4 13L10 19L20 5'],['cross','Not right','M5 5L19 19M19 5L5 19'],['ask','Question','O12 12 10T?'],['warn','Take care','M12 3L22 21L2 21ZM12 9L12 15D12 18 1'],
    ['hold','On hold','M8 2L16 2L22 8L22 16L16 22L8 22L2 16L2 8ZT\u2013'],['here','Photo from here','O12 14 8D12 14 1.5M6 7L12 1L18 7'],
    ['sock','Socket','O12 12 10M8 7L8 17M12 7L12 17'],['light','Light','O12 12 10M5 5L19 19M19 5L5 19'],['switch','Switch','D7 17 3M7 17L19 5L22 8'],['data','Data','M12 3L22 21L2 21ZT'],
    ['smoke','Smoke detector','O12 12 10TS'],['heat','Heat detector','O12 12 10TH'],['spr','Sprinkler','O12 12 6M12 1L12 23M1 12L23 12'],['ext','Fire extinguisher','M2 2L22 2L22 22L2 22ZTFE'],
    ['cam','Camera','M2 7L14 7L14 17L2 17ZM14 12L22 6L22 18Z'],['therm','Thermostat','O12 12 10TT'],['drain','Floor drain','M2 2L22 2L22 22L2 22ZO12 12 6D12 12 1.5'],['acc','Access panel','M2 2L22 2L22 22L2 22ZM2 2L22 22']];
}
function bimMsOf(k){var L=bimMsAll(),i;for(i=0;i<L.length;i++)if(L[i][0]===k)return L[i];return null;}
function bimMsIs(k){return typeof k==='string'&&!!bimMsOf(k);}
function bimMsName(k){var s=bimMsOf(k);return s?s[1]:'Symbol';}
/* drawn in the box b; c: its colour, w: its line, mm */
function bimMsSvg(k,b,c,w){
  var s=bimMsOf(k),z=Math.min(b.w,b.h)/24,x=b.x+(b.w-24*z)/2,y=b.y+(b.h-24*z)/2,h='',d='',words='',st=' stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"';
  function f(v){return Math.round(v*1000)/1000;}
  if(!s)return '';
  s[2].replace(/T.*$/,function(t){words=t.slice(1);return '';}).replace(/([MLOD])([^MLODZ]+)|Z/g,function(q,c1,a){
    a=a?a.split(' ').map(Number):[];
    if(q==='Z')d+='Z';
    else if(c1==='O'||c1==='D')h+='<circle cx="'+f(x+a[0]*z)+'" cy="'+f(y+a[1]*z)+'" r="'+f(a[2]*z)+'"'+(c1==='D'?' fill="'+c+'"':' fill="#ffffff" fill-opacity="0.8"')+st+'/>';
    else d+=c1+f(x+a[0]*z)+' '+f(y+a[1]*z);
  });
  d=d?'<path d="'+d+'"'+(/Z/.test(d)?' fill="#ffffff" fill-opacity="0.8"':' fill="none"')+st+'/>':'';
  h=/Z/.test(s[2])?d+h:h+d;   /* what is filled lies under the rest */
  if(words)h+='<text x="'+f(x+12*z)+'" y="'+f(y+(k==='data'?19.5:16.4)*z)+'" text-anchor="middle" font-size="'+f((words.length>1?10:12)*z)+'" font-weight="700" fill="'+c+'">'+words+'</text>';
  return h;
}
export { bimMsAll, bimMsIs, bimMsName, bimMsSvg };
