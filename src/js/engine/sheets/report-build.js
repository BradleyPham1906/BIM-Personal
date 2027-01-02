import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimFileStem } from '../io/project-file.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimUnAreaOr, bimUnLenOr } from '../properties/units-project.js';
import { A3D_REV, saveSoon } from '../core/objects-save.js';
import { bimProjectLabel } from '../ui/project-tabs.js';
import { bimLtMenuOpen } from './layout-tabs.js';
import { bimBoardById, bimBoardPrintHtml, bimClbCss, bimPresData, bimPresSeq } from './boards.js';
import { bimBrdKeep } from './board-figures.js';
import { bimPgBoardPage } from './page-sizes.js';
import { bimLvFormat } from './live-text.js';
import { bimLiveGet, bimLiveKey } from './live-sources.js';
import { bimDvStudyValid } from './design-views.js';
import {
  BIM_RPT_DA, BIM_RPT_SA, bimCompDetach, bimCompResolve, bimCompSync, bimRptDatum, bimRptFromLive,
  bimRptIssue, bimRptManifest, bimRptPlan, bimRptStale, bimRptText
} from './report-model.js';
import { bimPageReady, bimPdfInline } from './pdf-page.js';
import { bimPresPanelRefresh } from './presentation-panel.js';

  /* ================= __acad3dV178: the report on the boards (WO-13, WO-14) =================
     docs/work-orders/v178/SPEC.md part 5. New report lays out the eight Site Analysis boards (and the six DA sheets)
     from report-model.js's plan, each with its figures and its live numbers; every number on them goes through
     bimRptText, so missing is said, never shown as zero. The report's title is a component: each board's heading is an
     instance, synced or detached. Export binds the PDF and the PNGs to a frozen manifest of the numbers and the
     model's revision. */
  /* each entry: the figures it starts with and the live fields its numbers line shows */
  var BIM_RPT_CONTENT={
    'SA-01':{f:['acc.streets','ppl.compare'],k:['site.area']},
    'SA-02':{f:['zn.table','zn.rules'],k:['site.area','far.gfa']},
    'SA-03':{f:['zn.plan'],k:['site.area','cut','fill']},
    'SA-04':{f:['clim.temp','clim.wind','clim.sun'],k:['sun.sixplus']},
    'SA-05':{f:['acc.walk','acc.needs','acc.stops'],k:[]},
    'SA-06':{f:['risk.quake','risk.air'],k:[]},
    'SA-07':{f:['zn.plan','acc.conn'],k:[]},
    'SA-08':{f:['zn.yield','zn.plates'],k:['far.gfa','gfa']},
    /* __acad3dV367: the design's own figures; [figure, columns, rows] where it is not half a row */
    'DA-01':{f:['zn.plan','clim.sun','clim.wind'],k:[]},
    'DA-02':{f:[['mdl.kpis',12,2],['mdl.areas',12,4]],k:['site.area','gfa','gba','far','cover']},
    'DA-03':{f:[['mdl.shadow',12,5],['mdl.axo',12,6]],k:['height','sun.sixplus']},
    'DA-04':{f:[['mdl.stack',6,6],['mdl.areas',6,6]],k:['gfa','units','storeys','nsa','rooms','rooms.area']},
    'DA-05':{f:[['mdl.elev',12,7],'zn.secA','zn.secB'],k:['height','storeys']},
    'DA-06':{f:[['mdl.street',12,6]],k:[]}
  };
  var BIM_RPT_KEYNAME={'site.area':'Site area','far.gfa':'Floor area allowed','cut':'Cut','fill':'Fill','sun.sixplus':'Sun 6 h or more',
    'gfa':'Gross floor area','levels':'Levels','rooms':'Rooms','rooms.area':'Room area',
    'gba':'Gross building area','nsa':'Net sellable area','units':'Homes','storeys':'Storeys','height':'Height','far':'Floor area ratio','cover':'Site coverage'};
  /* a live field as a report datum */
  function bimRptLiveDatum(key,B){
    var q;
    try{q=bimLiveGet(key,null,null,B||null);}
    catch(eL){console.warn('[BIM] A report number could not be read: '+key,eL);return bimRptDatum({state:'failed'});}
    return bimRptDatum({value:q&&q.v!==null&&typeof q.v!=='undefined'?String(q.v):null,state:bimRptFromLive(q&&q.st),source:'live:'+key});
  }
  /* V399: a live number as words, in the project's unit */
  function bimRptSay(k,B){
    var d=bimRptLiveDatum(k,B),q,kind=bimLiveKey(k)[2];
    try{q=bimLiveGet(k,null,null,B||null);}catch(e){q=null;}
    if(q&&typeof q.v==='number')d=bimRptDatum({value:kind==='area'?bimUnAreaOr(q.v,bimLvFormat(q.v,kind,0)):kind==='len'?bimUnLenOr(q.v,bimLvFormat(q.v,kind)):bimLvFormat(q.v,kind),state:d.state,source:d.source});
    return bimRptText(d);
  }
  /* a text with {{key}} tokens, each replaced by its number's words */
  function bimRptTokens(t,B){
    if(typeof t!=='string'||t.indexOf('{{')<0)return t;
    return t.replace(/\{\{([a-z.]{2,20})\}\}/g,function(m,k){return bimLiveKey(k)?bimRptSay(k,B):m;});
  }
  function bimRptHas(){var P=bimPresData();return !!(P.report&&Array.isArray(P.report.boards));}
  function bimRptGet(){return bimRptHas()?bimPresData().report:null;}
  /* a stored report, as saved, kept only when its shape is right */
  function bimRptValid(r){
    if(!r||typeof r!=='object'||!Array.isArray(r.boards))return null;
    var out={id:typeof r.id==='string'?r.id.slice(0,40):'rpt',families:{sa:!!(r.families&&r.families.sa),da:!!(r.families&&r.families.da)},
      boards:r.boards.filter(function(b){return typeof b==='string'&&/^board-c\d{1,6}$/.test(b);}).slice(0,40),
      entries:{},def:{id:'rpt-title',version:1,props:{project:'',kind:'Site analysis'}},insts:{},manifest:null},k,st=bimDvStudyValid(r.study);
    if(st)out.study=st;   /* __acad3dV367: the shadow study's day and times */
    if(r.entries&&typeof r.entries==='object')for(k in r.entries)if(r.entries.hasOwnProperty(k)&&out.boards.indexOf(k)>=0&&typeof r.entries[k]==='string')out.entries[k]=r.entries[k].slice(0,8);
    if(r.def&&r.def.props&&typeof r.def.props==='object'){
      out.def.version=typeof r.def.version==='number'&&isFinite(r.def.version)?r.def.version:1;
      for(k in out.def.props)if(typeof r.def.props[k]==='string')out.def.props[k]=r.def.props[k].slice(0,120);
    }
    if(r.insts&&typeof r.insts==='object')for(k in r.insts)if(r.insts.hasOwnProperty(k)&&out.boards.indexOf(k)>=0&&r.insts[k]){
      var I=r.insts[k],ov={},p;
      if(I.overrides&&typeof I.overrides==='object')for(p in I.overrides)if(I.overrides.hasOwnProperty(p)&&typeof I.overrides[p]==='string')ov[p]=I.overrides[p].slice(0,120);
      out.insts[k]={id:k,defId:'rpt-title',version:typeof I.version==='number'?I.version:1,overrides:ov};
    }
    if(r.manifest&&typeof r.manifest==='object'&&typeof r.manifest.revision==='number')out.manifest=bimRptManifest({id:r.manifest.id,boards:r.manifest.boards,data:r.manifest.data},r.manifest.revision,String(r.manifest.generated||''));
    return out;
  }
  /* a board's heading, from the title component as its instance resolves it */
  function bimRptHeading(R,bid){
    var e=R.entries[bid]||'',P=R.insts[bid]?bimCompResolve(R.def,R.insts[bid]):null,E=bimRptEntry(e);
    return (e?e+' ':'')+(E?E.title:'')+(P?' | '+(P.kind||'')+(P.project?', '+P.project:''):'');
  }
  function bimRptEntry(id){
    var L=BIM_RPT_SA.concat(BIM_RPT_DA),i;
    for(i=0;i<L.length;i++)if(L[i].id===id)return L[i];
    return null;
  }
  /* the figures of one entry: its heading, its figures two to a row, its numbers line */
  function bimRptFigs(e,head){
    var C=BIM_RPT_CONTENT[e.id]||{f:[],k:[]},F=[{f:'text',x:0,y:0,w:12,h:1,o:{t:head}}],y=1,x=0,rh=0,i,t;
    C.f.forEach(function(c){   /* __acad3dV367: each in turn along the row, then the next row */
      var f=Array.isArray(c)?c:[c,6,8];
      if(x+f[1]>12){y+=rh;x=0;rh=0;}
      F.push({f:f[0],x:x,y:y,w:f[1],h:f[2]});x+=f[1];rh=Math.max(rh,f[2]);
    });
    y+=rh;
    if(C.k.length){
      t=C.k.map(function(k){return (BIM_RPT_KEYNAME[k]||k)+' {{'+k+'}}';}).join(' | ');
      F.push({f:'text',x:0,y:y,w:12,h:1,o:{t:t}});
    }
    return F;
  }
  /* the plan's boards, put last in the set and in the report */
  function bimRptAdd(P,R,plan){
    var n=0;
    P.boards.forEach(function(x){var m=/^board-c(\d+)$/.exec(x.id);if(m&&+m[1]>n)n=+m[1];});
    plan.forEach(function(e,i){
      var id='board-c'+(n+1+i);
      R.boards.push(id);R.entries[id]=e.id;R.insts[id]={id:id,defId:'rpt-title',version:R.def.version,overrides:{}};
      P.boards.push(bimBrdKeep({id:id,kind:'custom'},{name:e.id+' '+e.title,figs:bimRptFigs(e,bimRptHeading(R,id))}));P.order.push(id);
    });
  }
  /* __acad3dV367: the report's sheets that show no figure yet: nothing but headings, and no objects of the user's */
  function bimRptEmpty(){
    var R=bimRptGet();
    return R?R.boards.filter(function(id){
      var B=bimBoardById(id),C=BIM_RPT_CONTENT[R.entries[id]];
      return B&&C&&C.f.length&&!(B.objs&&B.objs.length)&&(B.figs||[]).every(function(f){return f.f==='text';});
    }):[];
  }
  /* the figures those sheets start with, and the DA sheets when the report has none; every other sheet is left as it is.
     One undo step -> how many sheets changed */
  function bimRptFill(da){
    var R=bimRptGet(),P=bimPresData(),E=bimRptEmpty(),plan;
    if(!R)return 0;
    plan=da&&!R.families.da?bimRptPlan({da:true}):[];
    if(!E.length&&!plan.length)return 0;
    pushUndo();
    E.forEach(function(id){
      var B=bimBoardById(id),e=bimRptEntry(R.entries[id]),own=(B.figs||[]).slice(),y=0,F=bimRptFigs(e,bimRptHeading(R,id));
      if(own.length>2){own.forEach(function(f){y=Math.max(y,f.y+f.h);});F=own.concat(F.slice(1).map(function(f){f.y+=y-1;return f;}));}   /* the user's own headings stay, on top */
      else if(own.length)F[0].o.t=own[0].o&&own[0].o.t||F[0].o.t;
      bimBrdKeep(B,{name:B.name,figs:F,num:B.num});
    });
    if(plan.length){P.order=bimPresSeq().map(function(q){return q.id;});bimRptAdd(P,R,plan);R.families.da=true;}
    saveSoon();bimPresPanelRefresh();
    return E.length+plan.length;
  }
  /* New report: its boards, the last pages of the set, in one undo */
  function bimRptNew(fam){
    var plan=bimRptPlan(fam||{sa:true}),P=bimPresData(),R;
    if(!plan.length){a3dToast('Choose the Site Analysis boards, the DA sheets, or both');return null;}
    pushUndo();
    P.order=bimPresSeq().map(function(q){return q.id;});
    R={id:'rpt-'+Date.now().toString(36),families:{sa:!!fam.sa,da:!!fam.da},boards:[],entries:{},
      def:{id:'rpt-title',version:1,props:{project:bimProjectLabel(),kind:fam.da?(fam.sa?'Site analysis and DA':'Development application'):'Site analysis'}},insts:{},manifest:null};
    bimRptAdd(P,R,plan);
    P.report=R;
    saveSoon();bimPresPanelRefresh();
    a3dToast('The report is '+plan.length+' board'+(plan.length===1?'':'s')+' at the end of the set: a number with no source says Not available');
    return R;
  }
  /* write a board's heading figure from its instance */
  function bimRptSetHead(R,bid){
    var B=bimBoardById(bid),F;
    if(!B||!B.figs||!B.figs.length)return false;
    F=B.figs[0];
    if(F.f!=='text')return false;
    F.o=F.o||{};F.o.t=bimRptHeading(R,bid).slice(0,200);
    return true;
  }
  /* Sync: the title component takes the project's name now, and every instance its version, keeping its overrides */
  function bimRptSync(){
    var R=bimRptGet(),k,n=0,nm;
    if(!R){a3dToast('There is no report yet: Report, New report makes one');return 0;}
    nm=bimProjectLabel();
    pushUndo();
    if(R.def.props.project!==nm){R.def.props.project=nm;R.def.version++;}
    for(k in R.insts)if(R.insts.hasOwnProperty(k)&&bimBoardById(k)){R.insts[k]=bimCompSync(R.insts[k],R.def);if(bimRptSetHead(R,k))n++;}
    saveSoon();bimPresPanelRefresh();
    a3dToast(n+' heading'+(n===1?'':'s')+' synced to the report title (version '+R.def.version+')');
    return n;
  }
  /* Detach: a board's heading stops following the title, keeping what it shows */
  function bimRptDetach(bid){
    var R=bimRptGet(),D;
    if(!R||!R.insts[bid])return false;
    pushUndo();
    D=bimCompDetach(R.def,R.insts[bid]);
    delete R.insts[bid];
    var B=bimBoardById(bid);
    if(B&&B.figs[0]&&B.figs[0].f==='text'){B.figs[0].o=B.figs[0].o||{};B.figs[0].o.t=(R.entries[bid]?R.entries[bid]+' ':'')+(bimRptEntry(R.entries[bid])||{title:''}).title+' | '+(D.props.kind||'')+(D.props.project?', '+D.props.project:'');}
    saveSoon();bimPresPanelRefresh();
    return true;
  }
  /* the report's numbers, frozen with the model's revision */
  function bimRptFreeze(){
    var R=bimRptGet(),data={},i,C,j,k;
    if(!R)return null;
    for(i=0;i<R.boards.length;i++){
      C=BIM_RPT_CONTENT[R.entries[R.boards[i]]];
      if(C)for(j=0;j<C.k.length;j++){k=C.k[j];if(!data.hasOwnProperty(k))data[k]=bimRptLiveDatum(k,null);}
    }
    R.manifest=bimRptManifest({id:R.id,boards:R.boards.slice(),data:data},A3D_REV,new Date().toISOString());
    return R.manifest;
  }
  /* one line for the panel: the boards, the numbers marked, and whether the manifest still matches the model */
  function bimRptStatus(){
    var R=bimRptGet(),I;
    if(!R)return '';
    I=R.manifest?bimRptIssue(R.manifest.data):null;
    return 'Report: '+R.boards.length+' board'+(R.boards.length===1?'':'s')+
      (I?', '+I.marked.length+' number'+(I.marked.length===1?'':'s')+' marked':'')+
      (R.manifest?(bimRptStale(R.manifest,A3D_REV)?'; exported before the model changed':'; the export matches the model'):'; not exported yet');
  }
  function bimRptManifestHtml(M){
    var h='<div class="a3d-clb prt w-l"><div class="a3d-clb-page" style="padding:28px 32px;font:13px sans-serif"><h1 style="font-size:20px">Report manifest</h1>'+
      '<p>Report '+bimEsc(M.id)+', model revision '+M.revision+', generated '+bimEsc(M.generated)+'. Boards: '+bimEsc(M.boards.join(', '))+'.</p>'+
      '<table style="border-collapse:collapse"><tr><th style="text-align:left;padding:2px 12px 2px 0">Number</th><th style="text-align:left;padding:2px 12px 2px 0">Shows</th><th style="text-align:left">State</th></tr>',k;
    for(k in M.data)if(M.data.hasOwnProperty(k))h+='<tr><td style="padding:2px 12px 2px 0">'+bimEsc(BIM_RPT_KEYNAME[k]||k)+'</td><td style="padding:2px 12px 2px 0">'+bimEsc(bimRptText(M.data[k]))+'</td><td>'+bimEsc(M.data[k].state)+'</td></tr>';
    return h+'</table></div></div>';
  }
  /* Export PDF: the report's boards and its manifest page in one print window; Save as PDF makes the file */
  function bimRptExportPdf(){
    var R=bimRptGet(),M,w;
    if(!R){a3dToast('There is no report yet: Report, New report makes one');return false;}
    M=bimRptFreeze();
    w=window.open('','_blank');
    if(!w){a3dToast('The print window was blocked -- allow pop-ups for this page and try again');return false;}
    bimPageReady(function(){
      var body='',lost=[];
      R.boards.forEach(function(id,i){
        if(!bimBoardById(id)){lost.push(i+1);return;}
        try{body+='<div style="page:a3drpt;break-after:page">'+bimBoardPrintHtml(id)+'</div>';}
        catch(eB){console.warn('[BIM] Report board '+id+' could not be put together',eB);lost.push(i+1);}
      });
      try{
        w.document.write('<html><head><title>'+bimEsc(bimProjectLabel()+' - report')+'</title><style>'+bimClbCss()+
          '@page a3drpt{size:420mm 297mm;margin:10mm}@page{size:420mm 297mm;margin:10mm}body{margin:0;background:#fff}</style></head><body>'+body+bimRptManifestHtml(M)+
          '<script>window.onload=function(){window.focus();window.print();};<\/script></body></html>');
        w.document.close();
      }catch(eW){console.warn('[BIM] The report could not be put in the print window',eW);a3dToast('The report could not be printed -- see the console');return;}
      a3dToast('Printing the report, '+R.boards.length+' boards and its manifest'+(lost.length?' -- board'+(lost.length===1?' ':'s ')+lost.join(', ')+' could not be drawn':'')+' -- Save as PDF in the print dialog makes a PDF');
    });
    return true;
  }
  function bimRptDownload(url,name){
    var a=document.createElement('a');
    a.href=url;a.download=name;document.body.appendChild(a);a.click();
    setTimeout(function(){try{document.body.removeChild(a);}catch(eR){}},0);
  }
  /* Export manifest: the frozen numbers as JSON, the file the PDF and PNGs are bound to */
  function bimRptExportManifest(){
    var M=bimRptFreeze(),u;
    if(!M){a3dToast('There is no report yet: Report, New report makes one');return null;}
    u=URL.createObjectURL(new Blob([JSON.stringify(M,null,2)],{type:'application/json'}));
    bimRptDownload(u,bimFileStem()+'-report-manifest.json');
    setTimeout(function(){URL.revokeObjectURL(u);},4000);
    return M;
  }
  /* one board as a PNG: the board's print markup through an SVG picture onto a canvas. A board whose picture taints the
     canvas (an image from elsewhere) cannot be read back: it is named, never skipped silently. done(ok, url|why) */
  function bimRptBoardPng(id,done,o){   /* __acad3dV424: o, {k: how many times finer, h: a board with no page, 1488 wide with its margin, and as tall as this} */
    var B=bimBoardById(id),pg,wPx,hPx,svg,img;
    if(!B){done(false,'it is not in the set');return;}
    pg=B.objs?bimPgBoardPage(B):null;
    wPx=o&&o.h?1488:Math.round((pg?pg.w:420)*96/25.4);hPx=o&&o.h||Math.round((pg?pg.h:297)*96/25.4);
    try{
      svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+wPx+'" height="'+hPx+'"><foreignObject width="100%" height="100%">'+
        '<div xmlns="http://www.w3.org/1999/xhtml" style="background:#fff;width:'+wPx+'px;height:'+hPx+'px;overflow:hidden'+(o&&o.h?';padding:28px 32px;box-sizing:border-box':'')+'"><style>'+bimClbCss()+'</style>'+
        bimPdfInline(bimBoardPrintHtml(id)).replace(/<br>/g,'<br/>').replace(/<svg(?![^>]*\sxmlns=)/g,'<svg xmlns="http://www.w3.org/2000/svg"')+'</div></foreignObject></svg>';
    }catch(eS){console.warn('[BIM] Report board '+id+' could not be put together',eS);done(false,'it could not be put together');return;}
    img=new Image();
    img.onload=function(){
      var cv=document.createElement('canvas'),cx;
      cv.width=Math.round(wPx*(o&&o.k||1));cv.height=Math.round(hPx*(o&&o.k||1));cx=cv.getContext('2d');
      cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
      try{cx.drawImage(img,0,0,cv.width,cv.height);done(true,cv.toDataURL('image/png'));}
      catch(eT){console.warn('[BIM] Report board '+id+': its canvas cannot be read',eT);done(false,'its canvas cannot be read (a picture from another site)');}
    };
    img.onerror=function(){done(false,'its picture could not be drawn');};
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  }
  /* Export PNG: each board, one file each, and the manifest they are bound to */
  function bimRptExportPng(cb){
    var R=bimRptGet(),M,i=0,ok=0,bad=[],out=[];
    if(!R){a3dToast('There is no report yet: Report, New report makes one');return false;}
    M=bimRptFreeze();
    function next(){
      if(i>=R.boards.length){
        a3dToast(ok+' of '+R.boards.length+' boards saved as PNG, with the manifest of revision '+M.revision+(bad.length?' -- not saved: '+bad.join('; '):''));
        if(cb)cb({ok:ok,bad:bad,urls:out,manifest:M});
        return;
      }
      var id=R.boards[i++],nm=(R.entries[id]||id);
      bimRptBoardPng(id,function(good,v){
        if(good){ok++;out.push(v);if(!cb)bimRptDownload(v,bimFileStem()+'-'+nm+'.png');}
        else bad.push(nm+': '+v);
        next();
      });
    }
    if(!cb)bimRptExportManifest();
    next();
    return true;
  }
  /* the Report menu, from the presentation panel */
  function bimRptMenu(x,y){
    var has=bimRptHas(),items=[['New report: Site Analysis','sa'],['New report: Site Analysis and DA','sada']];
    if(has)items=items.concat(['-',['Sync the headings to the title','sync'],['Export PDF','pdf'],['Export PNG, each board','png'],['Export manifest','man']]);
    if(bimRptEmpty().length)items.push(['Fill the empty sheets','fill']);   /* __acad3dV367 */
    bimLtMenuOpen(x,y,items,function(k){
      if(k==='sa')bimRptNew({sa:true});
      else if(k==='sada')bimRptNew({sa:true,da:true});
      else if(k==='sync')bimRptSync();
      else if(k==='pdf')bimRptExportPdf();
      else if(k==='png')bimRptExportPng();
      else if(k==='man')bimRptExportManifest();
      else if(k==='fill'){var n=bimRptFill(false);a3dToast(n+' sheet'+(n===1?'':'s')+' filled; the others are as you left them');}
    });
    return true;
  }
export {
  bimRptBoardPng, bimRptDetach, bimRptExportPdf, bimRptFill, bimRptFreeze, bimRptGet, bimRptHas, bimRptMenu,
  bimRptNew, bimRptSetHead, bimRptStatus, bimRptSync, bimRptTokens, bimRptValid
};
