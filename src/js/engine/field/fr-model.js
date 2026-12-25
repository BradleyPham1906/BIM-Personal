  /* ================= __acad3dV363: the field report's record (pure) =================
     docs/work-orders/v363/SPEC.md; docs/research/research-field-report.md D3 (merge), D5 (the app's own record, random
     ids), D6 (pins), D9 (the daily report). No DOM: tests/unit/field-report.test.mjs runs it in Node.
     The project's A3D.freport holds items (pinned issues and observations), days (daily reports), edits (loads and
     supports changed on site) and struct (the structure's stored results). Each record has a random id (UUID 4), its
     creation time c and author by, and for each field the time t of its value, who set it (by) and the time of the
     value it replaced (b). Two copies of a record merge field by field: the later value wins; when the losing value was
     set after the value the winner replaced, the winner's author never saw it, and the loss is listed. Comments and
     photos are only ever added. Times are UTC ISO strings, so they compare as text. */
  var FR_KINDS=['Issue','Observation','Inspection','Safety'];
  var FR_STATUS=['Open','In progress','Resolved','Closed'];
  var FR_PRIORITY=['Low','Normal','High','Critical'];
  var FR_STATUS_COLOR={'Open':'#e0603a','In progress':'#e0a030','Resolved':'#3aa860','Closed':'#8a929a'};
  /* FHWA SNBI (FHWA-HIF-22-017, 2022), Figure 181: element numbers named there, in our words; any other number is typed */
  var FR_SNBI=[[12,'Reinforced concrete deck'],[107,'Steel open girder or beam'],[109,'Prestressed concrete open girder or beam'],
    [113,'Steel stringer'],[120,'Steel truss'],[152,'Steel floor beam'],[161,'Pin and hanger assembly'],[162,'Gusset plate'],
    [205,'Reinforced concrete column'],[210,'Reinforced concrete pier wall'],[215,'Reinforced concrete abutment'],
    [510,'Wearing surface'],[515,'Steel protective coating'],[521,'Concrete protective coating']];
  var FR_CS=['Good','Fair','Poor','Severe'];
  var FR_UNITS=['each','ft','sq ft'];
  var FR_ITEM_F=['title','kind','status','priority','assignee','due','desc','pin','elem','del'];
  var FR_DAY_F=['date','author','sky','precip','wind','tu','temps','delays','safety','visitors','inspections','deliveries','sign','del'];   /* __acad3dV374e: deliveries */
  var FR_ROW_F={crews:['who','trade','n','hours','del'],equip:['what','n','hours','del'],work:['what','where','sta','soff','item','del']};
  var FR_EDIT_F=['kind','guid','at','P','w','fix','note','del'];
  var FR_MAX={items:2000,days:1000,rows:200,comments:500,photos:200,edits:200,conflicts:200,temps:8};
  var FR_ID_RE=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

  /* a random UUID 4 (RFC 9562), from the browser's random source */
  function frUuid(){
    var b=new Uint8Array(16),i,h=[],c=typeof crypto!=='undefined'&&crypto&&crypto.getRandomValues?crypto:null;
    if(c)c.getRandomValues(b);else for(i=0;i<16;i++)b[i]=Math.floor(Math.random()*256);
    b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;
    for(i=0;i<16;i++)h.push(('0'+b[i].toString(16)).slice(-2));
    h=h.join('');
    return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
  }
  function frNow(){return new Date().toISOString();}
  function frCopy(v){return v===undefined?undefined:JSON.parse(JSON.stringify(v));}
  function frSame(a,b){return JSON.stringify(a===undefined?null:a)===JSON.stringify(b===undefined?null:b);}
  function frStr(v,n){return typeof v==='string'?v.slice(0,n):'';}
  function frNum(v,lo,hi){return typeof v==='number'&&isFinite(v)&&v>=lo&&v<=hi?v:null;}
  /* a time from anywhere (a BCF file may carry an offset), as UTC ISO text, or '' */
  function frTime(v){
    if(typeof v!=='string'||v.length>40||!/^\d{4}-\d\d-\d\d(T[\d:.]+(Z|[+-]\d\d:?\d\d)?)?$/.test(v))return '';
    var t=Date.parse(v);
    return isFinite(t)?new Date(t).toISOString():'';
  }
  function frId(v){var s=typeof v==='string'?v.toLowerCase():'';return FR_ID_RE.test(s)?s:'';}
  function frV3(v){
    return Array.isArray(v)&&v.length===3&&v.every(function(x){return typeof x==='number'&&isFinite(x)&&Math.abs(x)<1e8;})?v.slice():null;
  }

  /* ---- records made and changed ---- */
  function frItemNew(by,now){
    var t=now||frNow();
    return {id:frUuid(),c:t,by:frStr(by,80),title:'',kind:'Issue',status:'Open',priority:'Normal',assignee:'',due:'',desc:'',
      pin:null,elem:null,del:false,f:{},comments:[],photos:[]};
  }
  function frDayNew(by,date,tu,now){
    var t=now||frNow();
    return {id:frUuid(),c:t,by:frStr(by,80),date:/^\d{4}-\d\d-\d\d$/.test(date||'')?date:t.slice(0,10),author:frStr(by,80),sky:'',precip:'',wind:'',
      tu:tu==='C'?'C':'F',temps:[],delays:'',safety:'',visitors:'',inspections:'',deliveries:'',sign:null,del:false,f:{},crews:[],equip:[],work:[],photos:[]};
  }
  function frRowNew(list,by,now){
    var t=now||frNow(),r={id:frUuid(),c:t,by:frStr(by,80),del:false,f:{}};
    (FR_ROW_F[list]||[]).forEach(function(k){if(k!=='del')r[k]=(k==='n'||k==='hours'||k==='sta'||k==='soff')?null:'';});
    return r;
  }
  function frEditNew(kind,guid,at,by,now){
    var t=now||frNow();
    return {id:frUuid(),c:t,by:frStr(by,80),kind:kind==='udl'||kind==='support'?kind:'point',guid:frStr(guid,22),at:frV3(at),
      P:null,w:null,fix:'pinned',note:'',del:false,f:{}};
  }
  /* one field set: its time, who set it, and the time of the value it replaced; false when nothing changed */
  function frSet(rec,field,value,by,now){
    if(frSame(rec[field],value))return false;
    var old=rec.f&&rec.f[field];
    rec[field]=frCopy(value);
    if(!rec.f)rec.f={};
    rec.f[field]={t:now||frNow(),by:frStr(by,80),b:old?old.t:(rec.c||'')};
    return true;
  }
  function frComment(rec,text,by,now){
    var s=frStr(String(text||'').replace(/^\s+|\s+$/g,''),4000);
    if(!s||!Array.isArray(rec.comments)||rec.comments.length>=FR_MAX.comments)return null;
    var c={id:frUuid(),at:now||frNow(),by:frStr(by,80),text:s};
    rec.comments.push(c);
    return c;
  }
  function frPhoto(rec,h,w,hgt,by,note,now){
    if(!/^h[0-9a-f]{16}$/.test(h||'')||!Array.isArray(rec.photos)||rec.photos.length>=FR_MAX.photos)return null;
    var p={id:frUuid(),at:now||frNow(),by:frStr(by,80),h:h,w:Math.round(frNum(w,1,1e5)||1),hgt:Math.round(frNum(hgt,1,1e5)||1),note:frStr(note,200)};
    rec.photos.push(p);
    return p;
  }
  /* the size a photo is kept at (D10): the long side at most max, never enlarged */
  function frFit(w,h,max){
    w=+w||1;h=+h||1;
    var k=Math.min(1,max/Math.max(w,h));
    return [Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k))];
  }
  /* B.E.03: an element's total quantity is the sum of its four condition states */
  function frElemTotal(e){return e&&Array.isArray(e.cs)?e.cs.reduce(function(s,x){return s+(+x||0);},0):0;}
  /* the items shown, in the order they were made; their number is their place */
  function frItemsShown(R){
    return (R&&Array.isArray(R.items)?R.items:[]).filter(function(it){return !it.del;}).sort(frByC);
  }
  function frByC(a,b){return a.c<b.c?-1:a.c>b.c?1:a.id<b.id?-1:a.id>b.id?1:0;}

  /* ---- a record read back (saved, or from a teammate's file): kept only where its shape is right ---- */
  function frMetaClean(f,fields){
    var out={},i,k,m;
    if(!f||typeof f!=='object')return out;
    for(i=0;i<fields.length;i++){
      k=fields[i];m=f[k];
      if(m&&typeof m==='object'&&frTime(m.t))out[k]={t:frTime(m.t),by:frStr(m.by,80),b:frTime(m.b)};
    }
    return out;
  }
  function frBase(r,fields){
    var id=frId(r&&r.id);
    if(!id)return null;
    return {id:id,c:frTime(r.c)||'1970-01-01T00:00:00.000Z',by:frStr(r.by,80),del:r.del===true,f:frMetaClean(r.f,fields)};
  }
  function frCleanCam(c){
    if(!c||typeof c!=='object')return null;
    var k=['yaw','pitch','dist','tx','ty','tz'],out={},i;
    for(i=0;i<k.length;i++){if(typeof c[k[i]]!=='number'||!isFinite(c[k[i]])||Math.abs(c[k[i]])>1e8)return null;out[k[i]]=c[k[i]];}
    out.dist=Math.max(0.05,Math.min(1e6,out.dist));out.pitch=Math.max(-1.5707,Math.min(1.5707,out.pitch));out.flat=c.flat===true;
    return out;
  }
  function frCleanPin(p){
    if(!p||typeof p!=='object')return null;
    var at=frV3(p.at);
    if(!at)return null;
    return {at:at,guid:typeof p.guid==='string'&&/^[0-9A-Za-z_$]{22}$/.test(p.guid)?p.guid:'',off:frV3(p.off),n:frV3(p.n),name:frStr(p.name,120),
      cam:frCleanCam(p.cam),rev:Math.round(frNum(p.rev,0,1e9)||0),sta:frNum(p.sta,-1e8,1e8),soff:frNum(p.soff,-1e6,1e6),aln:frStr(p.aln,80),snap:/^h[0-9a-f]{16}$/.test(p.snap||'')?p.snap:'',vp:frId(p.vp)||frUuid()};
  }
  function frCleanElem(e){
    if(!e||typeof e!=='object')return null;
    var no=frNum(e.no,1,9999),cs=[0,0,0,0],i,par=frNum(e.parent,1,9999);
    if(no===null)return null;
    for(i=0;i<4;i++)cs[i]=Array.isArray(e.cs)?(frNum(e.cs[i],0,1e8)||0):0;
    return {no:Math.round(no),parent:par===null?null:Math.round(par),unit:FR_UNITS.indexOf(e.unit)>=0?e.unit:'each',cs:cs};
  }
  function frCleanAdds(list,max,photo){
    var out=[],seen={},i,x,id;
    if(!Array.isArray(list))return out;
    for(i=0;i<list.length&&out.length<max;i++){
      x=list[i];id=frId(x&&x.id);
      if(!id||seen[id])continue;
      if(photo){
        if(!/^h[0-9a-f]{16}$/.test(x.h||''))continue;
        out.push({id:id,at:frTime(x.at),by:frStr(x.by,80),h:x.h,w:Math.round(frNum(x.w,1,1e5)||1),hgt:Math.round(frNum(x.hgt,1,1e5)||1),note:frStr(x.note,200)});
      }else{
        if(typeof x.text!=='string'||!x.text)continue;
        out.push({id:id,at:frTime(x.at),by:frStr(x.by,80),text:x.text.slice(0,4000)});
      }
      seen[id]=1;
    }
    return out;
  }
  function frCleanItem(r){
    var o=frBase(r,FR_ITEM_F);
    if(!o)return null;
    o.title=frStr(r.title,200);o.kind=FR_KINDS.indexOf(r.kind)>=0?r.kind:'Issue';o.status=FR_STATUS.indexOf(r.status)>=0?r.status:'Open';
    o.priority=FR_PRIORITY.indexOf(r.priority)>=0?r.priority:'Normal';o.assignee=frStr(r.assignee,80);
    o.due=/^\d{4}-\d\d-\d\d$/.test(r.due||'')?r.due:'';o.desc=frStr(r.desc,4000);o.pin=frCleanPin(r.pin);o.elem=frCleanElem(r.elem);
    o.comments=frCleanAdds(r.comments,FR_MAX.comments,false);o.photos=frCleanAdds(r.photos,FR_MAX.photos,true);
    return o;
  }
  function frCleanRow(list,r){
    var o=frBase(r,FR_ROW_F[list]);
    if(!o)return null;
    FR_ROW_F[list].forEach(function(k){
      if(k==='del')return;
      if(k==='n'||k==='hours')o[k]=frNum(r[k],0,1e5);
      else if(k==='sta'||k==='soff')o[k]=frNum(r[k],-1e8,1e8);
      else if(k==='item')o[k]=frId(r[k]);
      else o[k]=frStr(r[k],200);
    });
    return o;
  }
  function frCleanList(list,max,one){
    var out=[],seen={},i,x;
    if(!Array.isArray(list))return out;
    for(i=0;i<list.length&&out.length<max;i++){x=one(list[i]);if(x&&!seen[x.id]){seen[x.id]=1;out.push(x);}}
    return out;
  }
  function frCleanDay(r){
    var o=frBase(r,FR_DAY_F);
    if(!o)return null;
    o.date=/^\d{4}-\d\d-\d\d$/.test(r.date||'')?r.date:o.c.slice(0,10);o.author=frStr(r.author,80);
    o.sky=frStr(r.sky,80);o.precip=frStr(r.precip,80);o.wind=frStr(r.wind,80);o.tu=r.tu==='C'?'C':'F';
    o.temps=[];
    if(Array.isArray(r.temps))r.temps.forEach(function(x){
      if(o.temps.length<FR_MAX.temps&&x&&/^\d\d:\d\d$/.test(x.time||'')&&frNum(x.t,-100,200)!==null)o.temps.push({time:x.time,t:x.t});
    });
    o.delays=frStr(r.delays,2000);o.safety=frStr(r.safety,2000);o.visitors=frStr(r.visitors,2000);o.inspections=frStr(r.inspections,2000);o.deliveries=frStr(r.deliveries,2000);
    o.sign=r.sign&&typeof r.sign==='object'&&frStr(r.sign.name,80)&&frTime(r.sign.at)?{name:frStr(r.sign.name,80),at:frTime(r.sign.at)}:null;
    ['crews','equip','work'].forEach(function(k){o[k]=frCleanList(r[k],FR_MAX.rows,function(x){return frCleanRow(k,x);});});
    o.photos=frCleanAdds(r.photos,FR_MAX.photos,true);
    return o;
  }
  function frCleanEdit(r){
    var o=frBase(r,FR_EDIT_F);
    if(!o)return null;
    o.kind=r.kind==='udl'||r.kind==='support'?r.kind:'point';
    o.guid=typeof r.guid==='string'&&/^[0-9A-Za-z_$]{22}$/.test(r.guid)?r.guid:'';
    o.at=frV3(r.at);o.P=frNum(r.P,-1e6,1e6);o.w=frNum(r.w,-1e5,1e5);o.fix=r.fix==='fixed'?'fixed':'pinned';o.note=frStr(r.note,400);
    return o.guid||o.at?o:null;
  }
  /* the stored results (fr-struct.js): per GlobalId [utilisation or null, status, check, clause, My max, My min (kN m),
     V (kN), N (kN), deflection L/x] */
  function frCleanStruct(s){
    if(!s||typeof s!=='object'||!s.m||typeof s.m!=='object')return null;
    var out={at:frTime(s.at),by:frStr(s.by,80),rev:Math.round(frNum(s.rev,0,1e9)||0),ifc:typeof s.ifc==='string'&&/^h[0-9a-f]{16}$/.test(s.ifc)?s.ifc:'',
      code:frStr(s.code,120),max:frNum(s.max,0,1e6),so:s.so===true,site:s.site===true,edits:[],n:0,m:{}},g,v,n=0;
    if(Array.isArray(s.edits))out.edits=s.edits.map(frId).filter(function(x){return !!x;}).slice(0,FR_MAX.edits);
    for(g in s.m)if(s.m.hasOwnProperty(g)&&/^[0-9A-Za-z_$]{22}$/.test(g)&&n<20000){
      v=s.m[g];
      if(!Array.isArray(v)||v.length!==9)continue;
      out.m[g]=[frNum(v[0],0,1e6),frStr(v[1],20),frStr(v[2],40),frStr(v[3],80),frNum(v[4],-1e9,1e9),frNum(v[5],-1e9,1e9),frNum(v[6],0,1e9),frNum(v[7],-1e9,1e9),frNum(v[8],0,1e9)];
      n++;
    }
    out.n=n;
    return out;
  }
  function frClean(R){
    var out={v:1,pid:'',items:[],days:[],edits:[],struct:null,merge:null};
    if(!R||typeof R!=='object')return out;
    out.pid=frId(R.pid);
    out.items=frCleanList(R.items,FR_MAX.items,frCleanItem);
    out.days=frCleanList(R.days,FR_MAX.days,frCleanDay);
    out.edits=frCleanList(R.edits,FR_MAX.edits,frCleanEdit);
    out.struct=frCleanStruct(R.struct);
    if(R.merge&&typeof R.merge==='object'&&Array.isArray(R.merge.conflicts))out.merge={at:frTime(R.merge.at),from:frStr(R.merge.from,200),
      added:Math.round(frNum(R.merge.added,0,1e6)||0),changed:Math.round(frNum(R.merge.changed,0,1e6)||0),
      conflicts:R.merge.conflicts.slice(0,FR_MAX.conflicts).filter(function(c){return c&&typeof c==='object';}).map(function(c){
        return {kind:frStr(c.kind,10),id:frId(c.id),label:frStr(c.label,200),field:frStr(c.field,20),kept:frStr(c.kept,300),keptBy:frStr(c.keptBy,80),
          lost:frStr(c.lost,300),lostBy:frStr(c.lostBy,80),lostAt:frTime(c.lostAt)};
      })};
    return out;
  }

  /* ---- two copies merged (D3) ---- */
  function frShow(v){
    if(v===null||v===undefined||v==='')return '(empty)';
    if(typeof v==='object'){if(v.at&&Array.isArray(v.at))return 'a pin';if(Array.isArray(v.cs))return 'element '+v.no;return JSON.stringify(v).slice(0,300);}
    return String(v).slice(0,300);
  }
  /* one record in two copies (the same id): {rec, changed} with the losses pushed to cf */
  function frMergeRec(a,b,fields,kind,label,cf){
    var out=frCopy(a),changed=false,i,k,ma,mb,bw,win,lose,wm,lm;
    out.f=out.f||{};
    for(i=0;i<fields.length;i++){
      k=fields[i];
      ma=(a.f&&a.f[k])||{t:a.c||'',by:a.by||'',b:''};
      mb=(b.f&&b.f[k])||{t:b.c||'',by:b.by||'',b:''};
      if(frSame(a[k],b[k])){if(mb.t>ma.t)out.f[k]=frCopy(mb);continue;}
      bw=mb.t>ma.t||(mb.t===ma.t&&(mb.by>ma.by||(mb.by===ma.by&&JSON.stringify(b[k])>JSON.stringify(a[k]))));
      win=bw?b:a;lose=bw?a:b;wm=bw?mb:ma;lm=bw?ma:mb;
      if(bw){out[k]=frCopy(b[k]);out.f[k]=frCopy(mb);changed=true;}
      if(lm.t>(wm.b||'')&&cf.length<FR_MAX.conflicts)cf.push({kind:kind,id:a.id,label:label,field:k,kept:frShow(win[k]),keptBy:wm.by||'',lost:frShow(lose[k]),lostBy:lm.by||'',lostAt:lm.t||''});
    }
    return {rec:out,changed:changed};
  }
  /* what is only ever added (comments, photos): both sides' entries, each once */
  function frUnion(A,B){
    var out=frCopy(A||[]),seen={},n=0;
    out.forEach(function(x){seen[x.id]=1;});
    (B||[]).forEach(function(x){if(!seen[x.id]){seen[x.id]=1;out.push(frCopy(x));n++;}});
    out.sort(function(x,y){return x.at<y.at?-1:x.at>y.at?1:x.id<y.id?-1:1;});
    return {list:out,added:n};
  }
  function frMergeList(A,B,fields,kind,cf,label,deep,st){
    var byId={},out=[],i,m;
    (A||[]).forEach(function(r){byId[r.id]=out.length;out.push(frCopy(r));});
    for(i=0;i<(B||[]).length;i++){
      if(byId.hasOwnProperty(B[i].id)){
        m=frMergeRec(out[byId[B[i].id]],B[i],fields,kind,label(out[byId[B[i].id]]),cf);
        if(deep&&deep(m.rec,out[byId[B[i].id]],B[i],st))m.changed=true;
        out[byId[B[i].id]]=m.rec;
        if(m.changed&&st)st.changed++;
      }else{byId[B[i].id]=out.length;out.push(frCopy(B[i]));if(st)st.added++;}
    }
    return out.sort(frByC);
  }
  /* mine and theirs (both clean): the merged record, what came in, and what was lost */
  function frMerge(mine,theirs,from,now){
    var cf=[],st={added:0,changed:0},sti={added:0,changed:0},out={v:1,pid:mine.pid||theirs.pid||frUuid(),items:[],days:[],edits:[],struct:mine.struct,merge:null};
    var shown=frItemsShown(mine),num=function(it){var k=shown.indexOf(it);return k>=0?'#'+(k+1)+' ':'';};
    out.items=frMergeList(mine.items,theirs.items,FR_ITEM_F,'item',cf,function(r){return 'Item '+num(mine.items.filter(function(x){return x.id===r.id;})[0])+(r.title||'(no title)');},
      function(o,a,b){var c=frUnion(a.comments,b.comments),p=frUnion(a.photos,b.photos);o.comments=c.list;o.photos=p.list;return c.added+p.added>0;},sti);
    out.days=frMergeList(mine.days,theirs.days,FR_DAY_F,'day',cf,function(r){return 'Daily report '+r.date+(r.author?' by '+r.author:'');},
      function(o,a,b){
        var ch=false,p=frUnion(a.photos,b.photos);
        o.photos=p.list;if(p.added)ch=true;
        ['crews','equip','work'].forEach(function(k){
          var s={added:0,changed:0};
          o[k]=frMergeList(a[k],b[k],FR_ROW_F[k],'row',cf,function(r){return 'Daily report '+a.date+', '+(k==='equip'?'equipment':k)+' '+(r.who||r.what||'');},null,s);
          if(s.added||s.changed)ch=true;
        });
        return ch;
      },st);
    out.edits=frMergeList(mine.edits,theirs.edits,FR_EDIT_F,'edit',cf,function(r){return 'Site edit '+(r.kind==='support'?'support':'load')+(r.note?' '+r.note:'');},null,st);
    if(theirs.struct&&(!mine.struct||theirs.struct.at>mine.struct.at)){out.struct=frCopy(theirs.struct);st.changed++;}
    out.merge={at:now||frNow(),from:frStr(from,200),added:sti.added+st.added,changed:sti.changed+st.changed,conflicts:cf};
    return {rec:out,conflicts:cf,items:sti,other:st};
  }

  /* ---- the export for the agency's own system (D9): a table to copy from, not a replacement ---- */
  function frCsvCell(v,text){
    var s=v===null||v===undefined?'':String(v);
    if(text&&/^[=+\-@\t\r]/.test(s))s="'"+s;   /* a spreadsheet must not run a teammate's text as a formula */
    return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
  }
  function frCsvRow(cells){return cells.map(function(c){return typeof c==='number'?frCsvCell(c,false):frCsvCell(c,true);}).join(',');}
  function frCsv(R,dayId,fmtSta){
    var rows=[],D=(R.days||[]).filter(function(d){return d.id===dayId&&!d.del;})[0],items=frItemsShown(R),st=fmtSta||function(s){return s===null||s===undefined?'':String(s);};
    if(D){
      rows.push(frCsvRow(['Daily report','Field','Value']));
      [['Date',D.date],['Author',D.author],['Sky',D.sky],['Precipitation',D.precip],['Wind',D.wind]].forEach(function(r){rows.push(frCsvRow(['Daily report',r[0],r[1]]));});
      D.temps.forEach(function(t){rows.push(frCsvRow(['Daily report','Temperature at '+t.time+' ('+D.tu+')',t.t]));});
      [['Delays',D.delays],['Safety',D.safety],['Visitors',D.visitors],['Inspections',D.inspections],['Deliveries',D.deliveries]].forEach(function(r){rows.push(frCsvRow(['Daily report',r[0],r[1]]));});
      rows.push(frCsvRow(['Daily report','Signed',D.sign?D.sign.name+' '+D.sign.at:'not signed']));
      rows.push('');
      rows.push(frCsvRow(['Crew','Company or trade','Workers','Hours']));
      D.crews.filter(function(r){return !r.del;}).forEach(function(r){rows.push(frCsvRow(['Crew',(r.who||'')+(r.trade?' ('+r.trade+')':''),r.n,r.hours]));});
      rows.push('');
      rows.push(frCsvRow(['Equipment','What','Number','Hours']));
      D.equip.filter(function(r){return !r.del;}).forEach(function(r){rows.push(frCsvRow(['Equipment',r.what,r.n,r.hours]));});
      rows.push('');
      rows.push(frCsvRow(['Work','What','Where','Station','Offset (m, right +)']));
      D.work.filter(function(r){return !r.del;}).forEach(function(r){rows.push(frCsvRow(['Work',r.what,r.where,st(r.sta),r.soff===null?'':r.soff]));});
      rows.push('');
    }
    rows.push(frCsvRow(['Item','Number','Title','Kind','Status','Element (GlobalId)','Station','Offset (m, right +)','B.E.01','B.E.02','B.E.03','B.CS.01','B.CS.02','B.CS.03','B.CS.04','Unit','Priority','Assigned to','Due','Raised','Raised by','Where','Photos']));   /* __acad3dV374e: from Priority on */
    items.forEach(function(it,k){
      var e=it.elem,p=it.pin;
      rows.push(frCsvRow(['Item',k+1,it.title,it.kind,it.status,p&&p.guid?p.guid:'',p?st(p.sta):'',p&&p.soff!==null&&p.soff!==undefined?p.soff:'',
        e?e.no:'',e&&e.parent?e.parent:'',e?frElemTotal(e):'',e?e.cs[0]:'',e?e.cs[1]:'',e?e.cs[2]:'',e?e.cs[3]:'',e?e.unit:'',it.priority,it.assignee,it.due,it.c,it.by,p?p.name:'',it.photos.length]));
    });
    return rows.join('\r\n')+'\r\n';
  }
export {
  FR_CS, FR_DAY_F, FR_ITEM_F, FR_KINDS, FR_MAX, FR_PRIORITY, FR_ROW_F, FR_SNBI, FR_STATUS, FR_STATUS_COLOR,
  FR_UNITS, frByC, frClean, frCleanStruct, frComment, frCopy, frCsv, frDayNew, frEditNew, frElemTotal, frFit,
  frId, frItemNew, frItemsShown, frMerge, frNow, frPhoto, frRowNew, frSame, frSet, frStr, frTime, frUuid
};
