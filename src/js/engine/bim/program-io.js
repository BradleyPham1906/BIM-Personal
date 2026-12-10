
  /* ================= __acad3dV234 WO-08: the programme in and out, pure =================
     docs/work-orders/v234/SPEC.md. A programme sheet read from CSV (RFC 4180: fields in double quotes may hold commas,
     line breaks and doubled quotes; lines end in CRLF or LF), its rows as programme items, and the bubble diagram
     written as SVG. None uses another file's names. */
  /* RFC 4180's grammar: rows of fields; a blank last line is not a row */
  function bimPgCsv(text){
    var s=String(text||''),R=[],row=[],f='',i=0,c,q=false,n=s.length;
    if(s.charCodeAt(0)===0xfeff)i=1;
    for(;i<n;i++){
      c=s.charAt(i);
      if(q){
        if(c==='"'){if(s.charAt(i+1)==='"'){f+='"';i++;}else q=false;}
        else f+=c;
        continue;
      }
      if(c==='"'&&f==='')q=true;
      else if(c===','){row.push(f);f='';}
      else if(c==='\r'||c==='\n'){
        if(c==='\r'&&s.charAt(i+1)==='\n')i++;
        row.push(f);f='';R.push(row);row=[];
      }
      else f+=c;
    }
    if(f!==''||row.length){row.push(f);R.push(row);}
    return R.filter(function(r){return !(r.length===1&&r[0]==='');});
  }
  /* a sheet's rows as programme items: a header row names the columns (use or name, count, area, area min, area max,
     group, building, rationale); any other column whose values are numbers is a parameter. {items, skipped, params} */
  function bimPgCsvItems(rows){
    var H,i,j,k,v,it,col={},out=[],skipped=[],params={},num=function(x){var t=String(x).replace(/^\s+|\s+$/g,'');return t!==''&&isFinite(+t)?+t:null;};
    if(!rows||rows.length<1)return {items:[],skipped:[],params:[]};
    H=rows[0].map(function(h){return String(h).toLowerCase().replace(/[^a-z0-9]+/g,'');});
    for(j=0;j<H.length;j++){
      k=H[j];
      if(k==='use'||k==='name'||k==='room'||k==='space')col.use=col.use===undefined?j:col.use;
      else if(k==='count'||k==='number'||k==='qty'||k==='quantity')col.count=j;
      else if(k==='area'||k==='aream2')col.area=j;
      else if(k==='areamin'||k==='minarea'||k==='minimumarea')col.areaMin=j;
      else if(k==='areamax'||k==='maxarea'||k==='maximumarea')col.areaMax=j;
      else if(k==='group'||k==='department'||k==='zone')col.group=j;
      else if(k==='building')col.building=j;
      else if(k==='rationale'||k==='notes'||k==='note')col.rationale=j;
      else if(k)params[j]=String(rows[0][j]).replace(/^\s+|\s+$/g,'');
    }
    if(col.use===undefined)return {items:[],skipped:[{row:1,why:'no column names the use (use, name, room or space)'}],params:[]};
    for(i=1;i<rows.length;i++){
      v=String(rows[i][col.use]||'').replace(/\s+/g,' ').replace(/^ | $/g,'').slice(0,60);
      if(!v){skipped.push({row:i+1,why:'no use'});continue;}
      it={use:v,count:col.count!==undefined&&num(rows[i][col.count])>=1?Math.floor(num(rows[i][col.count])):1,areaMin:null,areaMax:null,params:{}};
      if(col.area!==undefined&&num(rows[i][col.area])!==null)it.areaMin=it.areaMax=num(rows[i][col.area]);
      if(col.areaMin!==undefined&&num(rows[i][col.areaMin])!==null)it.areaMin=num(rows[i][col.areaMin]);
      if(col.areaMax!==undefined&&num(rows[i][col.areaMax])!==null)it.areaMax=num(rows[i][col.areaMax]);
      if(col.group!==undefined)it.group=String(rows[i][col.group]||'').replace(/^\s+|\s+$/g,'');
      if(col.building!==undefined)it.building=String(rows[i][col.building]||'').replace(/^\s+|\s+$/g,'');
      if(col.rationale!==undefined)it.rationale=String(rows[i][col.rationale]||'').slice(0,200);
      for(k in params)if(params.hasOwnProperty(k)&&num(rows[i][k])!==null)it.params[params[k]]=num(rows[i][k]);
      out.push(it);
    }
    return {items:out,skipped:skipped,params:Object.keys(params).map(function(x){return params[x];})};
  }
  function bimPgXml(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  /* the diagram as SVG, in metres scaled to px: d = {parents: [{name, cx, cy, R}], links: [{a: [x, y], b: [x, y],
     strength, suggested}], nodes: [{label, x, y, r, fill, pinned}]}; y down as the plan's z */
  function bimPgSvg(d,px){
    var P=d.parents||[],L=d.links||[],N=d.nodes||[],lo=[Infinity,Infinity],hi=[-Infinity,-Infinity],i,s=px>0?px:10,h,W,H,X,Y,o=[];
    function grow(x,y,r){lo[0]=Math.min(lo[0],x-r);lo[1]=Math.min(lo[1],y-r);hi[0]=Math.max(hi[0],x+r);hi[1]=Math.max(hi[1],y+r);}
    for(i=0;i<P.length;i++)grow(P[i].cx,P[i].cy,P[i].R);
    for(i=0;i<N.length;i++)grow(N[i].x,N[i].y,N[i].r);
    if(!isFinite(lo[0])){lo=[0,0];hi=[1,1];}
    lo[0]-=2;lo[1]-=2;hi[0]+=2;hi[1]+=2;
    W=Math.round((hi[0]-lo[0])*s);H=Math.round((hi[1]-lo[1])*s);
    X=function(x){return ((x-lo[0])*s).toFixed(1);};Y=function(y){return ((y-lo[1])*s).toFixed(1);};
    o.push('<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" font-family="sans-serif">');
    o.push('<rect width="'+W+'" height="'+H+'" fill="#ffffff"/>');
    for(i=0;i<P.length;i++)o.push('<circle cx="'+X(P[i].cx)+'" cy="'+Y(P[i].cy)+'" r="'+(P[i].R*s).toFixed(1)+'" fill="none" stroke="#8a96a3" stroke-dasharray="6 4"/>'+
      '<text x="'+X(P[i].cx)+'" y="'+((P[i].cy-P[i].R-lo[1])*s-4).toFixed(1)+'" text-anchor="middle" font-size="13" fill="#3a4550">'+bimPgXml(P[i].name)+'</text>');
    for(i=0;i<L.length;i++)o.push('<line x1="'+X(L[i].a[0])+'" y1="'+Y(L[i].a[1])+'" x2="'+X(L[i].b[0])+'" y2="'+Y(L[i].b[1])+'" stroke="#4a6378" stroke-width="'+({1:4,2:2.5,3:1.2}[L[i].strength]||2)+'"'+
      (L[i].suggested?' stroke-dasharray="5 4"':'')+'/>'+(L[i].label?'<text x="'+(((L[i].a[0]+L[i].b[0])/2-lo[0])*s).toFixed(1)+'" y="'+(((L[i].a[1]+L[i].b[1])/2-lo[1])*s-3).toFixed(1)+'" font-size="11" text-anchor="middle">'+bimPgXml(L[i].label)+'</text>':''));
    for(i=0;i<N.length;i++)o.push('<circle cx="'+X(N[i].x)+'" cy="'+Y(N[i].y)+'" r="'+(N[i].r*s).toFixed(1)+'" fill="'+bimPgXml(N[i].fill||'#cfe0ef')+'" stroke="'+(N[i].pinned?'#1d2a36':'#5d7389')+'" stroke-width="'+(N[i].pinned?2:1)+'"/>'+
      '<text x="'+X(N[i].x)+'" y="'+(((N[i].y-lo[1])*s)+4).toFixed(1)+'" text-anchor="middle" font-size="11" fill="#1d2a36">'+bimPgXml(N[i].label)+'</text>');
    o.push('</svg>');
    h=o.join('\n');
    return h;
  }
export { bimPgCsv, bimPgCsvItems, bimPgSvg };
