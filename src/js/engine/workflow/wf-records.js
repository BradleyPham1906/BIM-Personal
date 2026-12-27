import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimHist, bimHistCommit, bimHistHead } from '../history/element-history.js';
import { bimHistDoCommit, bimHistRestore, bimHistReveal } from '../history/branches-merge.js';
import { bimTriggerDownload } from '../annotation/annotation-pick.js';
import { bimFileStem } from '../io/project-file.js';
import { bimObjTypeLabel } from '../properties/palette.js';
import { bimUnSched } from '../properties/units-amounts.js';
import { BIM_XSET, bimXsetMake, bimXsetOff } from '../io/export-set.js';
import { saveSoon } from '../core/objects-save.js';
import { frData } from '../field/fr-panel.js';
import { frBinder } from '../field/fr-site.js';
import { SCHEDULE_DEFS, bimFmtScheduleValue } from '../structure/analysis-properties.js';
import { bimWfDay, bimWfDur, bimWfIssueAdd, bimWfIssueZip, bimWfNew, bimWfPoints } from './wf-store.js';

/* __acad3dV350b: the workflow's records. The owner, 2026-12-06, decision D5, local only:
   - restore points (F9): a named version of the model in the project's own history (history/element-history.js), listed
     newest first, each one restored with Undo to go back; Project history opens the full history with its branches;
   - issue a set (F10): every file of V347c's export set that can be written now, in one zip numbered Issue 01, 02...,
     the model kept as a restore point at that moment, and the issue entered in the project's issue log;
   - the report binder (F5): one document that gathers the project's reports (its elements, its schedules, its restore
     points, its issue log, its tasks, time, events and notes), saved as a page to read or print to PDF.
   docs/research/research-studio-ui.md, rows F5, F9 and F10. */

var A3D_WFR={busy:false};

/* ---- pure (tests/unit/workflow-records.test.mjs) ---- */
function bimWfrEsc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function bimWfrWhen(ms){var d=new Date(ms);return isNaN(d.getTime())?'':bimWfDay(ms)+' '+(d.getHours()<10?'0':'')+d.getHours()+':'+(d.getMinutes()<10?'0':'')+d.getMinutes();}
/* the Records tab: restore points, issue a set, the report binder */
function bimWfRecordsHtml(w,points,canIssue){
  var h='<section class="a3d-wf-sec"><h4>Restore points</h4>'+
    '<form class="a3d-wf-form a3d-wf-row" data-wfform="point"><input name="title" placeholder="Name this point" aria-label="Restore point name" maxlength="200">'+
    '<button class="a3d-btn a3d-btn-pri">Make a restore point</button></form>';
  h+=points.length?'<ul class="a3d-wf-list">'+points.slice(0,30).map(function(p,i){
    return '<li><div class="a3d-wf-it"><span><b>'+bimWfrEsc(p.msg)+'</b>'+(i===0?' <small>latest</small>':'')+'</span><small>'+bimWfrEsc(bimWfrWhen(Date.parse(p.at)))+'</small>'+
      '<button type="button" class="a3d-btn" data-wfrestore="'+bimWfrEsc(p.id)+'" title="The model as it was at this point; Undo goes back">Restore</button></div></li>';}).join('')+'</ul>':
    '<p class="a3d-wf-empty">No restore points yet.</p>';
  h+='<p><button type="button" class="a3d-btn" data-wfhist>Project history</button></p></section>';
  h+='<section class="a3d-wf-sec"><h4>Issue a set</h4>'+
    '<form class="a3d-wf-form" data-wfform="issue"><div class="a3d-wf-row"><input name="title" placeholder="What it is for (For tender...)" aria-label="What the issue is for" maxlength="300">'+
    '<input name="to" placeholder="To" aria-label="Who it goes to" maxlength="300"></div>'+
    '<div class="a3d-wf-row"><button class="a3d-btn a3d-btn-pri"'+(canIssue?'':' disabled')+'>Issue a set</button>'+
    '<small class="a3d-wf-note">'+(canIssue?'Every file the export set can write now, in one numbered zip':'Nothing can be written yet: draw or open something first')+'</small></div></form>';
  h+=(w.issues||[]).length?'<ul class="a3d-wf-list">'+w.issues.map(function(x){
    return '<li><div class="a3d-wf-it"><b>Issue '+(x.no<10?'0':'')+x.no+'</b><span>'+bimWfrEsc(x.title)+(x.to?', to '+bimWfrEsc(x.to):'')+'</span><small>'+bimWfrEsc(bimWfDay(x.at))+'</small></div>'+
      '<p>'+x.files.length+' file'+(x.files.length===1?'':'s')+(x.left?', '+x.left+' left out':'')+'</p></li>';}).join('')+'</ul>':'<p class="a3d-wf-empty">Nothing issued yet.</p>';
  h+='</section><section class="a3d-wf-sec"><h4>Report binder</h4><p class="a3d-wf-note">One document with the project\'s reports: its elements, schedules, restore points, issues, tasks, time, events and notes. Open it to read, or print it to PDF.</p>'+
    '<p><button type="button" class="a3d-btn a3d-btn-pri" data-wfbinder>Make the report binder</button></p></section>';
  return h;
}
/* the report binder: one page, every report of the project. o: {project, when, counts:[[name,n]], schedules:[{label,
   cols:[label], rows:[[text]]}], points, w} */
function bimWfBinderHtml(o){
  var w=o.w||bimWfNew(),E=bimWfrEsc,sec=[],toc=[],n=0;
  function add(title,body){n++;toc.push('<li><a href="#s'+n+'">'+E(title)+'</a></li>');sec.push('<section id="s'+n+'"><h2>'+n+'. '+E(title)+'</h2>'+body+'</section>');}
  function table(head,rows,empty){
    if(!rows.length)return '<p class="none">'+E(empty)+'</p>';
    return '<table><thead><tr>'+head.map(function(c){return '<th>'+E(c)+'</th>';}).join('')+'</tr></thead><tbody>'+
      rows.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+E(c)+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table>';
  }
  var total=(o.counts||[]).reduce(function(s,c){return s+c[1];},0);
  add('The model',table(['Element','Count'],(o.counts||[]).map(function(c){return [c[0],String(c[1])];}),'The model has no elements yet.')+(total?'<p>'+total+' elements in all.</p>':''));
  (o.schedules||[]).forEach(function(s){add('Schedule: '+s.label,table(s.cols,s.rows,'No '+String(s.label).toLowerCase()+' in the model yet.'));});
  add('Restore points',table(['Point','Made','Items'],(o.points||[]).map(function(p){return [p.msg,bimWfrWhen(Date.parse(p.at)),String(p.objs)];}),'No restore points yet.'));
  add('Issue log',table(['Issue','For','To','Date','Files','Left out'],(w.issues||[]).map(function(x){return [String(x.no),x.title,x.to,bimWfDay(x.at),String(x.files.length),String(x.left)];}),'Nothing issued yet.'));
  add('Tasks',table(['Task','Due','Done'],w.tasks.map(function(t){return [t.title,t.due,t.done?'yes':'no'];}),'No tasks yet.'));
  var ms=w.time.reduce(function(s,t){return s+t.ms;},0);
  add('Time',table(['Day','Time','For'],w.time.map(function(t){return [bimWfDay(t.start),bimWfDur(t.ms),t.note];}),'No time kept yet.')+(ms?'<p>'+E(bimWfDur(ms))+' in all.</p>':''));
  add('Events',table(['Day','Time','Event','Where'],w.events.slice().sort(function(a,b){return (a.day+a.time)<(b.day+b.time)?-1:1;}).map(function(e){return [e.day,e.time,e.title,e.where];}),'No events yet.'));
  add('Notes',w.notes.length?w.notes.map(function(x){return '<h3>'+E(x.title)+'</h3><p class="note">'+E(x.text)+'</p>';}).join(''):'<p class="none">No notes yet.</p>');
  if(o.field){   /* __acad3dV374e */
    add('Items on site',table(['No.','Item','Status','Who','Due','Where','Photos'],o.field.items,'No items yet.'));
    add('Daily reports',table(['Day','By','Sky','People','Work done','Items that day'],o.field.days,'No daily reports yet.'));
  }
  return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>'+E(o.project)+': report binder</title><style>'+
    'body{font:13px/1.5 system-ui,"Segoe UI",sans-serif;color:#1d2126;max-width:900px;margin:30px auto;padding:0 20px}'+
    'h1{font-size:22px;margin:0}h2{font-size:16px;border-bottom:2px solid #1d2126;padding-bottom:3px;margin-top:28px}h3{font-size:13px;margin:12px 0 2px}'+
    'table{border-collapse:collapse;width:100%;margin:6px 0}th,td{border:1px solid #c7ccd2;padding:3px 6px;text-align:left;vertical-align:top}th{background:#eef0f3}'+
    '.none,.sub{color:#68707a}.note{white-space:pre-wrap;margin:0}ol{columns:2}'+
    '@media print{body{margin:0;max-width:none}section{break-inside:auto}h2{break-after:avoid}a{color:inherit;text-decoration:none}}'+
    '</style></head><body><h1>'+E(o.project)+'</h1><p class="sub">Report binder, made '+E(bimWfrWhen(o.when))+'</p><h2>Contents</h2><ol>'+toc.join('')+'</ol>'+sec.join('')+'</body></html>';
}

/* ---- live ---- */
function bimWfrPoints(){try{return bimWfPoints(bimHist());}catch(e){return [];}}
function bimWfrIssuable(){return BIM_XSET.filter(function(r){try{return !bimXsetOff(r);}catch(e){return false;}}).map(function(r){return r.id;});}
/* what the binder gathers, from the model on screen */
function bimWfBinderData(project){
  var by={},counts=[],k,sch=[];
  (A3D.objs||[]).forEach(function(o){var t='Other';try{t=String(bimObjTypeLabel(o)||'Other').split(' : ')[0];}catch(e){}by[t]=(by[t]||0)+1;});
  for(k in by)if(by.hasOwnProperty(k))counts.push([k,by[k]]);
  counts.sort(function(a,b){return b[1]-a[1]||(a[0]<b[0]?-1:1);});
  for(k in SCHEDULE_DEFS)if(SCHEDULE_DEFS.hasOwnProperty(k)){
    var d=SCHEDULE_DEFS[k],rows=[];
    try{rows=d.build()||[];}catch(eS){console.warn('[BIM] Report binder: schedule '+k,eS);rows=[];}
    var U=bimUnSched(d.cols,rows);   /* __acad3dV410 */
    sch.push({label:d.label,cols:U.cols.map(function(c){return c.label;}),rows:U.rows.map(function(r){return U.cols.map(function(c){return bimFmtScheduleValue(r[c.key],c.fmt);});})});
  }
  return {project:project,when:Date.now(),counts:counts,schedules:sch,points:bimWfrPoints(),w:A3D.workflow||bimWfNew(),field:A3D.freport?frBinder(frData()):null};
}
function bimWfBinderSave(){
  var stem=bimFileStem()||'project',h=bimWfBinderHtml(bimWfBinderData(stem));
  bimTriggerDownload(h,stem+' report binder.html','text/html');
  a3dToast('Saved '+stem+' report binder.html: open it to read, or print it to PDF');
  return h;
}
function bimWfPointMake(name){
  var r=bimHistDoCommit(String(name||'').trim()||'Restore point');
  return !r.error;
}
function bimWfPointRestore(id){
  var r=bimHistRestore(id);
  if(r.error){a3dToast(r.error);return false;}
  a3dToast('Restored "'+r.msg+'": Undo goes back');
  return true;
}
/* issue a set: the model kept as a restore point, the set written, the zip numbered and the issue logged */
function bimWfIssueSet(w,title,to,redraw){
  var ids=bimWfrIssuable(),no,point,c,hd;
  if(A3D_WFR.busy){a3dToast('An issue is being written');return Promise.resolve(null);}
  if(!ids.length){a3dToast('Nothing can be written yet: draw or open something first');return Promise.resolve(null);}
  no=(w.issues||[]).reduce(function(m,x){return Math.max(m,x.no);},0)+1;
  title=String(title||'').trim()||'Issue';
  try{c=bimHistCommit('Issue '+no+': '+title);}catch(eC){c={error:String(eC)};}
  hd=bimHistHead();point=c&&!c.error?c.id:(hd?hd.id:'');
  A3D_WFR.busy=true;
  return bimXsetMake(ids,false).then(function(res){
    var name=bimWfIssueZip(bimFileStem(),no);
    bimTriggerDownload(res.zip,name,'application/zip');
    bimWfIssueAdd(w,{title:title,to:to,point:point,files:res.done.map(function(f){return f.path;}),left:res.left.length},Date.now());
    saveSoon();
    a3dToast('Issued '+name+': '+res.done.length+' file'+(res.done.length===1?'':'s')+(res.left.length?'; '+res.left.length+' left out (README.txt says why)':''));
    return res;
  })['catch'](function(e){console.warn('[BIM] Issue a set failed',e);a3dToast('Issue a set failed: '+(e&&e.message?e.message:e));return null;}).then(function(res){
    A3D_WFR.busy=false;if(redraw)redraw();return res;
  });
}
/* the panel's Records tab, its buttons and its forms (wf-panel.js hands them on) */
function bimWfRecordsTab(w){return bimWfRecordsHtml(w,bimWfrPoints(),bimWfrIssuable().length>0);}
function bimWfRecordsClick(b,redraw){
  if(b.hasAttribute('data-wfrestore')){bimWfPointRestore(b.getAttribute('data-wfrestore'));redraw();return true;}
  if(b.hasAttribute('data-wfhist')){bimHistReveal(false);return true;}
  if(b.hasAttribute('data-wfbinder')){bimWfBinderSave();return true;}
  return false;
}
function bimWfRecordsSubmit(kind,w,v,redraw){
  if(kind==='point'){if(bimWfPointMake(v('title')))redraw();return true;}
  if(kind==='issue'){bimWfIssueSet(w,v('title'),v('to'),redraw);return true;}
  return false;
}
export { bimWfRecordsClick, bimWfRecordsSubmit, bimWfRecordsTab };
