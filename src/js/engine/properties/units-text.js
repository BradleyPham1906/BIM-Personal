/* units-text.js -- V374 WO-02 to WO-04 (docs/work-orders/v374/SPEC.md): a length read from text, a length written as text,
   and the one key every sister app reads its unit from. Pure. The units: m, cm, mm, ft (0.3048 m exactly), and ft-in, feet
   and inches, in which a bare number is inches, as in the sister apps. What the project does with them is in palette.js and
   units-project.js. No table in a variable: a project is read before this file's own code has run. */
function bimUnMetres(u){
  return u==='m'?1:u==='cm'?0.01:u==='mm'?0.001:u==='ft'||u==="'"?0.3048:u==='in'||u==='"'?0.0254:null;
}
function bimUnKnown(key){return key==='m'||key==='cm'||key==='mm'||key==='ft'||key==='ft-in';}
/* WO-02: metres, or null; never half a reading. A phone types curly marks: they are the straight ones. */
function bimUnRead(s,key){
  var N='(\\d+\\.?\\d*|\\.\\d+)',F='(?:(\\d+) )?(\\d+)\\/(\\d+)',bare=key==='ft-in'?'in':key,sg=1,m,v,u;
  if(s===null||s===undefined||!bimUnKnown(key))return null;
  s=String(s).toLowerCase().replace(/[\u2018\u2019\u2032]/g,"'").replace(/[\u201c\u201d\u2033]/g,'"').replace(/^\s+|\s+$/g,'');
  if(s.charAt(0)==='-'){sg=-1;s=s.slice(1);}
  m=new RegExp('^'+N+' ?(mm|cm|m|ft|in|\'|")?$').exec(s);
  if(m){
    u=m[2]||bare;
    v=u==='cm'?m[1]/100:u==='mm'?m[1]/1000:m[1]*bimUnMetres(u);   /* divided, as a metric field always was */
    return sg*v;
  }
  function frac(w,a,b){return +b?(+(w||0)+a/b)*0.0254:null;}
  m=new RegExp('^'+F+' ?("|in)?$').exec(s);
  if(m){
    if(!m[4]&&key!=='ft-in')return null;
    v=frac(m[1],m[2],m[3]);
    return v===null?null:sg*v;
  }
  m=new RegExp('^'+N+' ?(?:\'|ft) ?-? ?(?:'+N+'|'+F+') ?(?:"|in)?$').exec(s);
  if(!m)return null;
  v=m[2]!==undefined?m[2]*0.0254:frac(m[3],m[4],m[5]);
  return v===null?null:sg*(m[1]*0.3048+v);
}
/* WO-03: with its unit; feet and inches to the nearest 1/16 inch, carried up */
function bimUnText(m,key,dp){
  var n,ft,r,a,b,s;
  if(typeof m!=='number'||!isFinite(m))return '\u2014';
  if(key==='ft-in'){
    n=Math.round(Math.abs(m)/0.0254*16);ft=Math.floor(n/192);r=n-ft*192;a=r%16;b=16;
    while(a&&a%2===0){a/=2;b/=2;}
    return (m<0&&n?'-':'')+ft+"'-"+Math.floor(r/16)+(a?' '+a+'/'+b:'')+'"';
  }
  s=(m/bimUnMetres(key)).toFixed(dp===undefined||dp===null?2:dp);
  if(s.indexOf('.')>=0)s=s.replace(/0+$/,'').replace(/\.$/,'');
  return (/^-0$/.test(s)?'0':s)+' '+key;
}
/* V402: a volume (cubic metres) or a mass (kilograms) in the project's unit, [label, text]; no more figures than are known */
function bimUnMatter(kind,v,feet){
  var vol=kind==='volume',unit=vol?(feet?'ft\u00b3':'m\u00b3'):(feet?'lb':'kg'),x,d,p;
  var label=(vol?'Volume':'Mass')+' ('+unit+')';
  if(typeof v!=='number'||!isFinite(v))return [label,'\u2014'];
  x=feet?v/(vol?0.028316846592:0.45359237):v;
  d=Math.abs(x)<10?2:Math.abs(x)<100?1:0;
  p=x.toFixed(d).split('.');
  p[0]=p[0].replace(/\B(?=(\d{3})+$)/g,',');
  return [label,p.join('.')];
}
/* V402: a type's name that states its size, in a project in feet: Generic - 200mm is Generic - 7 7/8". Only a size the type has (sizes, in
   metres), so a figure a person wrote for something else stays as it is. */
function bimUnNamed(name,sizes,key){
  var s=String(name);
  if(key!=='ft'&&key!=='ft-in')return s;
  return s.replace(/\d+(?:\.\d+)?(?: ?x ?\d+(?:\.\d+)?)* ?mm\b/g,function(t){
    var all=true,out=t.replace(/ ?mm$/,'').split(/ ?x ?/).map(function(n){
      var m=(sizes||[]).filter(function(v){return typeof v==='number'&&Math.abs(v*1000-n)<=0.5+1e-6;})[0];
      if(m===undefined){all=false;return '';}
      return bimUnText(m,key).replace(/^0'-(?:0 (?=\d))?/,'');
    });
    return all?out.join(' x '):t;
  });
}
function bimUnPlain(o){return !!o&&typeof o==='object'&&!Array.isArray(o);}
/* WO-04: what to keep under cc-units, with the length's unit set and all else a person chose kept */
function bimUnStar(raw,key){
  var p=null;
  if(!bimUnKnown(key))return raw;
  try{p=JSON.parse(raw);}catch(e){p=null;}   /* a broken entry starts again */
  if(!bimUnPlain(p))p={};
  p={v:1,on:bimUnPlain(p.on)?p.on:{},star:bimUnPlain(p.star)?p.star:{}};
  p.star.length=key;
  return JSON.stringify(p);
}
/* the length's unit under cc-units, or '' */
function bimUnStarOf(raw){
  var p=null;
  try{p=JSON.parse(raw);}catch(e){p=null;}
  return bimUnPlain(p)&&bimUnPlain(p.star)&&typeof p.star.length==='string'?p.star.length:'';
}
/* D3: a new project's unit: the one starred, else feet and inches in a US English browser, else metres. A starred unit this
   app does not have (yards) is left as it is: such a project has not set one (no own). */
function bimUnNew(raw,lang){
  var s=bimUnStarOf(raw),r={key:bimUnKnown(s)?s:/^en-us$/i.test(String(lang))?'ft-in':'m',dp:null};
  if(!s||bimUnKnown(s))r.own=true;
  return r;
}
export { bimUnKnown, bimUnMatter, bimUnNamed, bimUnNew, bimUnRead, bimUnStar, bimUnStarOf, bimUnText };
