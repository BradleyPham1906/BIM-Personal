import {
  FR_ITEM_F, FR_KINDS, FR_MAX, frElemTotal, frId, frItemsShown, frNow, frStr, frTime, frUuid
} from './fr-model.js';

  /* ================= __acad3dV363: the field report as BCF (pure) =================
     docs/research/research-field-report.md D2 and D6; BCF-XML 2.1 (buildingSMART, release_2_1: markup.xsd, visinfo.xsd,
     Documentation/README.md, read 2026-12-24). A report leaves as a BCF 2.1 zip that any BCF tool opens, plus a sidecar
     (field-report.json) that carries what BCF has no place for (daily reports, site edits, the structure's results)
     and the exact camera. Coordinates in BCF are the IFC model's own, in metres, Z up; the app's are the IFC's with
     Y up (bim-model.js: app = viewer minus the coordination shift), so IFC (x, y, z) is app (x, z, -y), measured on
     tests/fixtures/ifc/v363_frame.ifc (docs/research/experiments/field-report/h5-globalids.out.txt). 2.1's field of
     view is horizontal and its schema keeps it within 45 to 60 degrees: the app's own is a fixed vertical 45.24
     degrees (webgl.js: f = 1.2 H), so the horizontal one is worked out from the view's shape and kept within the
     range. A pin is the selected element and a Line whose start and end are the pin, which BCF defines as a point. */
  var FR_VFOV=2*Math.atan(1/2.4);
  var FR_SIDECAR='field-report.json';

  /* ---- XML ---- */
  function frXmlEsc(s){
    return String(s===null||s===undefined?'':s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'')
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
  }
  function frXmlEnt(s){
    return s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g,function(m,e){
      if(e==='amp')return '&';if(e==='lt')return '<';if(e==='gt')return '>';if(e==='quot')return '"';if(e==='apos')return "'";
      var c=e.charAt(1)==='x'?parseInt(e.slice(2),16):parseInt(e.slice(1),10);
      return c>0&&c<0x110000?(c<0x10000?String.fromCharCode(c):String.fromCharCode(0xD800+((c-0x10000)>>10),0xDC00+((c-0x10000)&1023))):'';
    });
  }
  function frLocal(n){var k=n.indexOf(':');return k>=0?n.slice(k+1):n;}
  /* a small XML reader for what BCF holds: elements, attributes and text, by local name (prefixes dropped); no DTDs */
  function frXmlParse(src,big){   /* __acad3dV424: big, a drawing of our own */
    var s=String(src||''),i=0,root={n:'#doc',a:{},c:[],t:''},stack=[root],count=0,m,top,nd,j,k,end,body,re,am,name,txt;
    if(s.length>(big?128:8)*1024*1024)throw new Error('the XML is too large');
    if(s.charCodeAt(0)===0xFEFF)s=s.slice(1);
    while(i<s.length){
      j=s.indexOf('<',i);
      if(j<0)j=s.length;
      if(j>i){txt=s.slice(i,j);stack[stack.length-1].t+=frXmlEnt(txt);}
      if(j>=s.length)break;
      if(s.substr(j,4)==='<!--'){k=s.indexOf('-->',j+4);if(k<0)throw new Error('an XML comment is not closed');i=k+3;continue;}
      if(s.substr(j,9)==='<![CDATA['){k=s.indexOf(']]>',j+9);if(k<0)throw new Error('a CDATA section is not closed');stack[stack.length-1].t+=s.slice(j+9,k);i=k+3;continue;}
      if(s.substr(j,2)==='<?'){k=s.indexOf('?>',j+2);if(k<0)throw new Error('a processing instruction is not closed');i=k+2;continue;}
      if(s.substr(j,2)==='<!')throw new Error('XML with a document type is not read');
      end=s.indexOf('>',j);
      if(end<0)throw new Error('a tag is not closed');
      body=s.slice(j+1,end);
      if(body.charAt(0)==='/'){
        name=frLocal(body.slice(1).replace(/\s+$/,''));
        top=stack.pop();
        if(!top||top===root||top.n!==name)throw new Error('the XML is not well formed near </'+name+'>');
        i=end+1;continue;
      }
      m=/^([A-Za-z_][\w.\-:]*)([\s\S]*?)(\/?)$/.exec(body);
      if(!m)throw new Error('a tag could not be read');
      nd={n:frLocal(m[1]),a:{},c:[],t:''};
      re=/([A-Za-z_][\w.\-:]*)\s*=\s*("([^"]*)"|'([^']*)')/g;
      while((am=re.exec(m[2])))nd.a[frLocal(am[1])]=frXmlEnt(am[3]!==undefined?am[3]:am[4]);
      if(++count>(big?3000000:200000))throw new Error('the XML has too many elements');
      stack[stack.length-1].c.push(nd);
      if(m[3]!=='/'){stack.push(nd);if(stack.length>80)throw new Error('the XML is nested too deeply');}
      i=end+1;
    }
    if(stack.length!==1)throw new Error('the XML ends before its elements close');
    return root;
  }
  function frX1(nd,name){var i;if(nd)for(i=0;i<nd.c.length;i++)if(nd.c[i].n===name)return nd.c[i];return null;}
  function frXall(nd,name){return nd?nd.c.filter(function(x){return x.n===name;}):[];}
  function frXt(nd,name){var x=name?frX1(nd,name):nd;return x?x.t.replace(/^\s+|\s+$/g,''):'';}
  function frXpt(nd){
    if(!nd)return null;
    var p=[+frXt(nd,'X'),+frXt(nd,'Y'),+frXt(nd,'Z')];
    return frXt(nd,'X')!==''&&p.every(function(v){return isFinite(v)&&Math.abs(v)<1e9;})?p:null;
  }

  /* ---- the camera, the app's and BCF's ---- */
  function frToIfc(p){return [p[0],-p[2],p[1]];}
  function frFromIfc(p){return [p[0],p[2],-p[1]];}
  function frNorm3(v){var l=Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];}
  /* mesh-primitives.js camVecs, here so this file stays pure */
  function frCamVecs(c){
    var cy=Math.cos(c.yaw),sy=Math.sin(c.yaw),cp=Math.cos(c.pitch),sp=Math.sin(c.pitch),d=[cp*sy,sp,cp*cy];
    var r=frNorm3([d[2],0,-d[0]]),u=[d[1]*r[2]-d[2]*r[1],d[2]*r[0]-d[0]*r[2],d[0]*r[1]-d[1]*r[0]];
    return {d:d,r:r,u:u,eye:[c.tx+d[0]*c.dist,c.ty+d[1]*c.dist,c.tz+d[2]*c.dist]};
  }
  function frHfov(aspect){return 2*Math.atan(Math.tan(FR_VFOV/2)*(aspect>0?aspect:1))*180/Math.PI;}
  /* the app's camera as BCF writes it: eye, direction and up in IFC metres; fov kept within 2.1's 45 to 60 */
  function frCamToBcf(cam,aspect){
    var V=frCamVecs(cam),h=frHfov(aspect);
    return {flat:!!cam.flat,eye:frToIfc(V.eye),dir:frToIfc([-V.d[0],-V.d[1],-V.d[2]]),up:frToIfc(V.u),hfov:h,fov:Math.max(45,Math.min(60,h)),scale:cam.dist/1.2};
  }
  /* a BCF camera ({kind 'persp'|'ortho', eye, dir, fov, aspect, scale, ver}) as the app's, looking at the pin when there is
     one; the distance chosen so the view is as wide at the pin as the sender's was */
  function frCamFromBcf(v,aspect,pinIfc){
    if(!v||!v.eye||!v.dir)return null;
    var eye=frFromIfc(v.eye),dir=frNorm3(frFromIfc(v.dir)),d=[-dir[0],-dir[1],-dir[2]],D=10,P,t,th,ours,dist;
    if(pinIfc){P=frFromIfc(pinIfc);t=(P[0]-eye[0])*dir[0]+(P[1]-eye[1])*dir[1]+(P[2]-eye[2])*dir[2];if(t>0.1&&t<1e6)D=t;}
    dist=D;
    if(v.kind==='ortho'){if(v.scale>0&&isFinite(v.scale))dist=Math.max(0.5,v.scale*1.2);}
    else if(v.fov>0&&v.fov<180){
      th=v.ver==='3.0'?2*Math.atan(Math.tan(v.fov*Math.PI/360)*(v.aspect>0?v.aspect:1)):v.fov*Math.PI/180;
      ours=frHfov(aspect)*Math.PI/180;
      dist=Math.max(0.5,Math.min(1e6,D*Math.tan(th/2)/Math.tan(ours/2)));
    }
    return {yaw:Math.atan2(d[0],d[2]),pitch:Math.asin(Math.max(-1,Math.min(1,d[1]))),dist:dist,
      tx:eye[0]+dir[0]*D,ty:eye[1]+dir[1]*D,tz:eye[2]+dir[2]*D,flat:v.kind==='ortho'};
  }

  /* ---- writing ---- */
  var FR_XMLHEAD='<?xml version="1.0" encoding="UTF-8"?>\n';
  function frPt(tag,p){return '<'+tag+'><X>'+frNumTxt(p[0])+'</X><Y>'+frNumTxt(p[1])+'</Y><Z>'+frNumTxt(p[2])+'</Z></'+tag+'>';}
  function frNumTxt(v){var x=Math.round(v*1e6)/1e6;return String(x===0?0:x);}
  function frBcfVersion(){
    return FR_XMLHEAD+'<Version VersionId="2.1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="version.xsd">\n'+
      '  <DetailedVersion>2.1</DetailedVersion>\n</Version>\n';
  }
  function frBcfProject(pid,name){
    return FR_XMLHEAD+'<ProjectExtension xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="project.xsd">\n'+
      '  <Project ProjectId="'+frXmlEsc(pid)+'"><Name>'+frXmlEsc(name)+'</Name></Project>\n  <ExtensionSchema></ExtensionSchema>\n</ProjectExtension>\n';
  }
  /* the latest change to a record: [time, author] */
  function frModified(it){
    var t=it.c,by=it.by,k;
    for(k in it.f)if(it.f.hasOwnProperty(k)&&it.f[k].t>t){t=it.f[k].t;by=it.f[k].by;}
    return [t,by];
  }
  function frElemText(e){
    if(!e)return '';
    var s='Element condition (SNBI): element '+e.no+(e.parent?' on '+e.parent:'')+', total '+frElemTotal(e)+' '+e.unit,i;
    for(i=0;i<4;i++)s+=', condition state '+(i+1)+' '+e.cs[i];
    return s+'.';
  }
  function frBcfMarkup(it,num,o){
    var md=frModified(it),x=FR_XMLHEAD+'<Markup xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="markup.xsd">\n',
      desc=it.desc,pin=it.pin;
    if(o.ifcName)x+='  <Header><File'+(o.ifcProject?' IfcProject="'+frXmlEsc(o.ifcProject)+'"':'')+' isExternal="true"><Filename>'+frXmlEsc(o.ifcName)+'</Filename></File></Header>\n';
    x+='  <Topic Guid="'+it.id+'" TopicType="'+frXmlEsc(it.kind)+'" TopicStatus="'+frXmlEsc(it.status)+'">\n'+
      '    <Title>'+frXmlEsc(it.title||('Item '+num))+'</Title>\n    <Priority>'+frXmlEsc(it.priority)+'</Priority>\n    <Index>'+num+'</Index>\n';
    if(it.elem)x+='    <Labels>SNBI element '+it.elem.no+'</Labels>\n';
    x+='    <CreationDate>'+it.c+'</CreationDate>\n    <CreationAuthor>'+frXmlEsc(it.by||'unknown')+'</CreationAuthor>\n';
    if(md[0]!==it.c)x+='    <ModifiedDate>'+md[0]+'</ModifiedDate>\n    <ModifiedAuthor>'+frXmlEsc(md[1]||'unknown')+'</ModifiedAuthor>\n';
    if(it.due)x+='    <DueDate>'+it.due+'T12:00:00Z</DueDate>\n';
    if(it.assignee)x+='    <AssignedTo>'+frXmlEsc(it.assignee)+'</AssignedTo>\n';
    if(it.elem)desc=(desc?desc+'\n\n':'')+frElemText(it.elem);
    if(pin&&pin.sta!==null&&pin.sta!==undefined&&o.fmtSta)desc=(desc?desc+'\n\n':'')+'Station '+o.fmtSta(pin.sta)+(pin.soff!==null&&pin.soff!==undefined?', offset '+pin.soff.toFixed(2)+' m '+(pin.soff>=0?'right':'left'):'')+(pin.aln?' on '+pin.aln:'')+'.';
    if(desc)x+='    <Description>'+frXmlEsc(desc)+'</Description>\n';
    it.photos.forEach(function(p){
      if(!o.have||!o.have[p.h])return;
      x+='    <DocumentReference Guid="'+p.id+'" isExternal="false"><ReferencedDocument>../'+p.h+'.'+o.have[p.h]+'</ReferencedDocument><Description>'+
        frXmlEsc(p.note||('Site photo, '+p.at.slice(0,16).replace('T',' ')+(p.by?', '+p.by:'')))+'</Description></DocumentReference>\n';
    });
    x+='  </Topic>\n';
    it.comments.forEach(function(c){
      x+='  <Comment Guid="'+c.id+'"><Date>'+c.at+'</Date><Author>'+frXmlEsc(c.by||'unknown')+'</Author><Comment>'+frXmlEsc(c.text)+'</Comment></Comment>\n';
    });
    if(pin&&pin.vp)x+='  <Viewpoints Guid="'+pin.vp+'"><Viewpoint>viewpoint.bcfv</Viewpoint>'+(o.snapOk?'<Snapshot>snapshot.png</Snapshot>':'')+'</Viewpoints>\n';
    return x+'</Markup>\n';
  }
  function frBcfViewpoint(it,aspect){
    var p=it.pin,cam=p.cam?frCamToBcf(p.cam,aspect):null,P=frToIfc(p.at),x=FR_XMLHEAD+'<VisualizationInfo Guid="'+p.vp+'" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="visinfo.xsd">\n  <Components>\n';
    if(p.guid)x+='    <Selection><Component IfcGuid="'+p.guid+'"/></Selection>\n';
    x+='    <Visibility DefaultVisibility="true"/>\n  </Components>\n';
    if(cam&&cam.flat)x+='  <OrthogonalCamera>'+frPt('CameraViewPoint',cam.eye)+frPt('CameraDirection',cam.dir)+frPt('CameraUpVector',cam.up)+'<ViewToWorldScale>'+frNumTxt(cam.scale)+'</ViewToWorldScale></OrthogonalCamera>\n';
    else if(cam)x+='  <PerspectiveCamera>'+frPt('CameraViewPoint',cam.eye)+frPt('CameraDirection',cam.dir)+frPt('CameraUpVector',cam.up)+'<FieldOfView>'+frNumTxt(cam.fov)+'</FieldOfView></PerspectiveCamera>\n';
    x+='  <Lines><Line>'+frPt('StartPoint',P)+frPt('EndPoint',P)+'</Line></Lines>\n</VisualizationInfo>\n';
    return x;
  }
  /* every file of the zip, as text or bytes: [{name, text|bytes}]. o: {name, ifcName, ifcProject, aspect, fmtSta, sent, by,
     imgs: {hash: {b: bytes, ext: 'png'|'jpg'}}}. A PNG snapshot goes in its topic as snapshot.png; every other image once,
     at the root, by its hash (a receiving copy of this app finds each image by its hash). */
  function frBcfFiles(R,o){
    var out=[{name:'bcf.version',text:frBcfVersion()},{name:'project.bcfp',text:frBcfProject(R.pid,o.name||'Field report')}],
      imgs=o.imgs||{},have={},done={},used=[],h;
    for(h in imgs)if(imgs.hasOwnProperty(h))have[h]=imgs[h].ext;
    var use=function(x){if(x&&have[x]&&used.indexOf(x)<0)used.push(x);};
    frItemsShown(R).forEach(function(it,k){
      var sn=it.pin&&it.pin.snap,snapOk=!!(sn&&have[sn]==='png');
      out.push({name:it.id+'/markup.bcf',text:frBcfMarkup(it,k+1,{ifcName:o.ifcName,ifcProject:o.ifcProject,fmtSta:o.fmtSta,have:have,snapOk:snapOk})});
      if(it.pin&&it.pin.vp){
        out.push({name:it.id+'/viewpoint.bcfv',text:frBcfViewpoint(it,o.aspect||1.333)});
        if(snapOk){out.push({name:it.id+'/snapshot.png',bytes:imgs[sn].b});done[sn]=1;}
        else use(sn);
      }
      it.photos.forEach(function(p){use(p.h);});
    });
    (R.days||[]).forEach(function(d){if(!d.del)d.photos.forEach(function(p){use(p.h);});});
    used.forEach(function(x){if(!done[x])out.push({name:x+'.'+have[x],bytes:imgs[x].b});});
    out.push({name:FR_SIDECAR,text:JSON.stringify({format:'acad3d-field-report',version:1,report:R,sent:o.sent||'',by:o.by||''})});
    return out;
  }

  /* ---- reading: the entries of a zip ({name: bytes}) as topics; BCF 2.1 and 3.0 ---- */
  function frBcfText(u){return typeof TextDecoder!=='undefined'?new TextDecoder('utf-8').decode(u):String.fromCharCode.apply(null,[].slice.call(u));}
  function frBcfCam(vi,ver){
    var P=frX1(vi,'PerspectiveCamera'),O=frX1(vi,'OrthogonalCamera'),C=P||O,out;
    if(!C)return null;
    out={kind:P?'persp':'ortho',ver:ver,eye:frXpt(frX1(C,'CameraViewPoint')),dir:frXpt(frX1(C,'CameraDirection')),up:frXpt(frX1(C,'CameraUpVector')),
      fov:+frXt(C,'FieldOfView')||0,scale:+frXt(C,'ViewToWorldScale')||0,aspect:+frXt(C,'AspectRatio')||0};
    return out.eye&&out.dir?out:null;
  }
  function frBcfVp(text,ver){
    var vi=frX1(frXmlParse(text),'VisualizationInfo'),comps=frX1(vi,'Components'),sel=frX1(comps,'Selection'),L=frX1(vi,'Lines'),pts=[];
    if(!vi)return null;
    frXall(L,'Line').forEach(function(l){
      var a=frXpt(frX1(l,'StartPoint')),b=frXpt(frX1(l,'EndPoint'));
      if(a&&b&&Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2])<1e-6)pts.push(a);
    });
    return {guid:vi.a.Guid||'',sel:frXall(sel,'Component').map(function(c){return c.a.IfcGuid||'';}).filter(function(g){return /^[0-9A-Za-z_$]{22}$/.test(g);}),
      cam:frBcfCam(vi,ver),pts:pts};
  }
  /* entries: {path: Uint8Array}. Returns {ver, sidecar (the parsed JSON or null), topics: [...], warn: [...]} */
  function frBcfRead(entries){
    var out={ver:'2.1',sidecar:null,topics:[],warn:[]},name,dirs={},ver,tx,m;
    if(entries['bcf.version']){try{ver=frX1(frXmlParse(frBcfText(entries['bcf.version'])),'Version');if(ver&&/^3/.test(ver.a.VersionId||''))out.ver='3.0';}catch(eV){out.warn.push('bcf.version: '+eV.message);}}
    if(entries[FR_SIDECAR]){
      try{tx=JSON.parse(frBcfText(entries[FR_SIDECAR]));if(tx&&tx.format==='acad3d-field-report'&&tx.report&&typeof tx.report==='object')out.sidecar=tx;}
      catch(eS){out.warn.push(FR_SIDECAR+' could not be read: '+eS.message);}
    }
    for(name in entries)if(entries.hasOwnProperty(name)){m=/^([^\/]+)\/markup\.bcf$/i.exec(name);if(m)dirs[m[1]]=1;}
    for(name in dirs)if(dirs.hasOwnProperty(name)){
      try{out.topics.push(frBcfTopic(name,entries,out.ver));}catch(eT){out.warn.push(name+': '+eT.message);}
    }
    return out;
  }
  function frBcfTopic(dir,entries,ver){
    var mk=frX1(frXmlParse(frBcfText(entries[dir+'/markup.bcf'])),'Markup'),T=frX1(mk,'Topic'),t,vpsNode,docs=[];
    if(!T)throw new Error('the markup has no topic');
    t={dir:dir,guid:T.a.Guid||dir,type:T.a.TopicType||frXt(T,'TopicType'),status:T.a.TopicStatus||frXt(T,'TopicStatus'),title:frXt(T,'Title'),
      priority:frXt(T,'Priority'),created:frXt(T,'CreationDate'),author:frXt(T,'CreationAuthor'),modified:frXt(T,'ModifiedDate'),
      modAuthor:frXt(T,'ModifiedAuthor'),due:frXt(T,'DueDate'),assigned:frXt(T,'AssignedTo'),desc:frXt(T,'Description'),
      labels:frXall(T,'Labels').map(function(l){return frXt(l);}),comments:[],vps:[],docs:docs};
    if(!t.labels.length&&frX1(T,'Labels'))t.labels=frXall(frX1(T,'Labels'),'Label').map(function(l){return frXt(l);});   /* 3.0 nests them */
    frXall(T,'DocumentReference').forEach(function(d){docs.push({guid:d.a.Guid||'',ref:frXt(d,'ReferencedDocument')||frXt(d,'Url'),desc:frXt(d,'Description')});});
    (frX1(T,'Comments')?frXall(frX1(T,'Comments'),'Comment'):frXall(mk,'Comment')).forEach(function(c){
      t.comments.push({guid:c.a.Guid||'',date:frXt(c,'Date'),author:frXt(c,'Author'),text:frXt(c,'Comment'),mod:frXt(c,'ModifiedDate')});
    });
    vpsNode=frX1(T,'Viewpoints')?frXall(frX1(T,'Viewpoints'),'ViewPoint'):frXall(mk,'Viewpoints');
    vpsNode.forEach(function(v){
      var file=frXt(v,'Viewpoint')||'viewpoint.bcfv',snap=frXt(v,'Snapshot'),e=entries[dir+'/'+file],vp=null;
      if(e){try{vp=frBcfVp(frBcfText(e),ver);}catch(eP){vp=null;}}
      t.vps.push({guid:v.a.Guid||'',file:file,snap:snap&&entries[dir+'/'+snap]?dir+'/'+snap:'',vp:vp});
    });
    if(!t.vps.length&&entries[dir+'/viewpoint.bcfv']){
      try{t.vps.push({guid:'',file:'viewpoint.bcfv',snap:entries[dir+'/snapshot.png']?dir+'/snapshot.png':'',vp:frBcfVp(frBcfText(entries[dir+'/viewpoint.bcfv']),ver)});}catch(eQ){t.vps=[];}
    }
    return t;
  }
  /* a document reference's path in the zip: relative to the topic's folder ("../x.jpg" is at the root) */
  function frBcfDocPath(dir,ref){
    var parts=(dir+'/'+String(ref||'').replace(/\\/g,'/')).split('/'),out=[],i;
    for(i=0;i<parts.length;i++){if(parts[i]==='..')out.pop();else if(parts[i]&&parts[i]!=='.')out.push(parts[i]);}
    return out.join('/');
  }
  function frBcfStatus(s){
    s=String(s||'').toLowerCase().replace(/[\s_\-]/g,'');
    if(/^(inprogress|assigned|active|started)$/.test(s))return 'In progress';
    if(/^(resolved|done|fixed|answered)$/.test(s))return 'Resolved';
    if(/^(closed|completed|archived)$/.test(s))return 'Closed';
    return 'Open';
  }
  function frBcfPriority(s){
    s=String(s||'').toLowerCase();
    if(/critical|blocker|urgent/.test(s))return 'Critical';if(/high|major/.test(s))return 'High';if(/low|minor/.test(s))return 'Low';
    return 'Normal';
  }
  /* topics as the app's items. img(path) gives an image kept for a file of the zip: {h, w, hgt} or null. The pin is
     the first viewpoint's point, or its first selected element (its place found from the model by the caller). */
  function frBcfItems(read,aspect,img,now){
    return read.topics.map(function(t){
      var id=frId(t.guid)||frUuid(),c=frTime(t.created)||now||frNow(),mt=frTime(t.modified)||c,mb=t.modAuthor||t.author||'',it,V,s,k;
      it={id:id,c:c,by:frStr(t.author,80),title:frStr(t.title,200),kind:FR_KINDS.indexOf(t.type)>=0?t.type:'Issue',status:frBcfStatus(t.status),
        priority:frBcfPriority(t.priority),assignee:frStr(t.assigned,80),due:/^\d{4}-\d\d-\d\d/.test(t.due)?t.due.slice(0,10):'',desc:frStr(t.desc,4000),
        pin:null,elem:null,del:false,f:{},comments:[],photos:[]};
      if(mt!==c)FR_ITEM_F.forEach(function(f){if(f!=='pin'&&f!=='elem'&&f!=='del')it.f[f]={t:mt,by:frStr(mb,80),b:c};});
      t.comments.forEach(function(x){
        var cid=frId(x.guid);
        if(cid&&x.text)it.comments.push({id:cid,at:frTime(x.date)||c,by:frStr(x.author,80),text:x.text.slice(0,4000)});
      });
      V=t.vps.length?t.vps[0]:null;
      if(V&&V.vp&&(V.vp.pts.length||V.vp.sel.length)){
        s=V.snap?img(V.snap):null;
        it.pin={at:V.vp.pts.length?frFromIfc(V.vp.pts[0]):null,guid:V.vp.sel[0]||'',off:null,n:null,name:'',
          cam:V.vp.cam?frCamFromBcf(V.vp.cam,aspect,V.vp.pts[0]||null):null,rev:0,sta:null,soff:null,aln:'',snap:s?s.h:'',vp:frId(V.vp.guid)||frId(V.guid)||frUuid()};
      }
      for(k=0;k<t.docs.length;k++){
        s=/\.(jpe?g|png)$/i.test(t.docs[k].ref)?img(frBcfDocPath(t.dir,t.docs[k].ref)):null;
        if(s&&it.photos.length<FR_MAX.photos)it.photos.push({id:frId(t.docs[k].guid)||frUuid(),at:c,by:it.by,h:s.h,w:s.w||1,hgt:s.hgt||1,note:frStr(t.docs[k].desc,200)});
      }
      return it;
    });
  }
export {
  FR_XMLHEAD, frBcfFiles, frBcfItems, frBcfProject, frBcfRead, frBcfVersion, frToIfc, frXmlEsc, frXmlParse
};
