import { a3dToast } from '../core/app-util.js';
import { bimSyncStatusHint, pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimTriggerDownload } from '../annotation/annotation-pick.js';
import { bimFileStem } from '../io/project-file.js';
import { bimLayerEff } from '../layers/layer-rules.js';
import { bimLayerSet } from '../layers/select-change.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimPropGroup, bimPropRow } from '../properties/palette.js';
import { A3D_CLB, bimClbOpen } from '../site-analysis/climate-board.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimUtf8 } from '../io/export-set.js';
import { savePaper } from '../core/objects-save.js';
import { frMe, frSetMe } from '../field/fr-panel.js';
import { bimLyLabel } from './layouts.js';
import { bimLoGo } from './layout-open.js';
import { bimPresData, bimPresSeq } from './boards.js';
import { bimBoardLabel, bimBrdRec } from './board-figures.js';
import { bimBobFind } from './board-objects.js';
import {
  A3D_BDE, bimBdeCommit, bimBdeDo, bimBdeSel, bimBdeSelect, bimBdeSet, bimBdeWork
} from './board-design-edit.js';
import { bimTsCan } from './type-panel.js';
import { A3D_LDR, bimLdrK, bimLdrLook, bimLdrOn, bimLdrStage } from './layout-view.js';
import { bimLdrTool } from './layout-draw-run.js';
import { bimRvCloudRow } from './revisions-run.js';
import { bimPuCol, bimPuList, bimPuToday } from './page-punch.js';
import { bimMoAs } from './markup-own.js';
import {
  bimMkCsv, bimMkDashes, bimMkFilled, bimMkFills, bimMkKind, bimMkLine, bimMkLined, bimMkName, bimMkStat,
  bimMkStats
} from './page-markup.js';
import { bimMtCan } from './markup-tools.js';
import { A3D_MK, bimMkDay, bimMkLayer, bimMkNow, bimMkPrints, bimMkValue } from './page-markup-run.js';
import {
  bimPuField, bimPuFields, bimPuFilters, bimPuHead, bimPuLine, bimPuListen
} from './page-punch-run.js';
import { bimMtKeep, bimMtSubjects } from './markup-tools-run.js';
import { bimMlField, bimMlFields } from './markup-table-menu.js';
import { bimMeField, bimMeProps } from './measure-run.js';
import { bimMgField } from './markup-legend-run.js';
import { bimSmkField, bimSmkGo } from './sheet-marks.js';
import { bimMlPut, bimMlTable } from './markup-table-run.js';
import { BIM_BK_SAY, BIM_BK_TIP, bimBkHtml, bimBkListen, bimBkPick } from './markup-back-run.js';
import { bimMbExport } from './markup-bcf.js';
import { bimMuAsk } from './markup-summary-run.js';
import { bimPresPanelRefresh } from './presentation-panel.js';

/* page-markup-panel.js -- __acad3dV421: the Comments tab beside a sheet, and the same thread at the top of a markup's Properties
   (docs/work-orders/v421/SPEC.md): every markup of the set, sheet by sheet, with who made it, its status and what was answered. */
/* every markup: [{B, n}], in the set's order */
function bimMkAll(){
  var out=[];
  bimPresSeq().forEach(function(e){if(e.t==='board')(e.b.objs||[]).forEach(function(n){if(n.t==='mk')out.push({B:e.b,n:n});});});
  return out;
}
function bimMkTabOn(){return A3D_MK.tab&&bimTsCan();}
function bimMkTitle(n){
  var v=bimMkValue(n),s=(n.s||'').replace(/\s+/g,' ').trim();
  return bimMkName(n)+(n.no?(n.k==='punch'?' ':', punch item ')+n.no:'')+(v?' '+v:'')+(s?': '+s:'');
}
function bimMkBtn(a,label,title,danger){return '<button type="button" class="a3d-pedit'+(danger?' a3d-tsdel':'')+'" data-mka="'+a+'"'+(title?' title="'+bimEsc(title)+'"':'')+'>'+bimEsc(label)+'</button>';}
function bimMkBy(q){return [q.by||'No name',bimMkDay(q.at)].filter(function(x){return x;}).join(', ');}
/* __acad3dV428: what it is about, one word or two, which lists are sorted by; those used already are offered */
function bimMkSubjects(){var S={};bimMkAll().forEach(function(q){if(q.n.sj)S[q.n.sj]=1;});bimMtSubjects().forEach(function(s){S[s]=1;});return Object.keys(S).sort();}
function bimMkSubject(L){
  var a=L[0].sj||'',same=L.every(function(n){return (n.sj||'')===a;});
  return bimPropRow('Subject','<input type="text" data-mkf="sj" list="a3d-mk-subj" maxlength="60" autocomplete="off" aria-label="Subject" value="'+bimEsc(same?a:'')+'" placeholder="'+(same?bimEsc(bimMkName(L[0])):'Several')+'"><datalist id="a3d-mk-subj">'+bimMkSubjects().map(function(s){return '<option value="'+bimEsc(s)+'"></option>';}).join('')+'</datalist>');
}
function bimMkPick(f,label,now,O){return bimPropRow(label,'<select data-mkf="'+f+'" aria-label="'+label+'">'+O.map(function(o){return '<option value="'+o[0]+'"'+((now||'')===o[0]?' selected':'')+'>'+bimEsc(o[1])+'</option>';}).join('')+'</select>');}
/* one markup's words, status and answers. id: its own, for the fields */
function bimMkThread(n){
  var h='';
  h+=bimPropRow(n.k==='cnt'?'What is counted':n.k==='stamp'?'It says':'Comment','<textarea data-mkf="s" rows="2" maxlength="2000" aria-label="'+(n.k==='cnt'?'What is counted':'Its words')+'">'+bimEsc(n.s||'')+'</textarea>');
  h+=bimPropRow('Status','<select data-mkf="st" aria-label="Status">'+bimMkStats().map(function(q){return '<option value="'+q[0]+'"'+((n.st||'open')===q[0]?' selected':'')+'>'+q[1]+'</option>';}).join('')+'</select>');
  h+=bimMkSubject([n])+bimPuFields([n])+bimMlFields([n]);   /* __acad3dV429 */   /* __acad3dV428 */   /* __acad3dV427 */
  if(n.k==='cloud')h+=bimRvCloudRow(n);   /* __acad3dV422 */
  (n.rp||[]).forEach(function(q){
    h+='<div class="a3d-mkans"><small>'+bimEsc(bimMkBy(q))+(q.st?' \u00b7 '+bimMkStat(q.st):'')+'</small>'+(q.s?'<div>'+bimEsc(q.s).replace(/\n/g,'<br>')+'</div>':'')+'</div>';
  });
  h+='<div class="a3d-mkre"><textarea data-mkre="1" rows="1" maxlength="1000" placeholder="Answer" aria-label="An answer"></textarea>'+bimMkBtn('answer','Send','Ctrl+Enter sends it too')+'</div>';
  h+='<div class="a3d-bdeacts">'+(n.k==='cnt'?bimMkBtn('more','Count more','Click the others; they are added to this count'):'')+(bimMtCan(n)?bimMkBtn('keep','Add to my tools','To draw another like it: a click in Tools, or a key from 1 to 9'):'')+bimMkBtn('del','Delete','Ctrl+Z brings it back',true)+'</div>';
  return h;
}
/* the markups selected on the sheet */
function bimMkSel(){
  var W=bimBdeWork();
  return W?bimBdeSel(W).map(function(id){return bimBobFind(W.objs,id).n;}).filter(function(n){return n.t==='mk';}):[];
}
/* at the top of Properties */
function bimMkPropsHtml(n,S){
  if(S.length>1)return bimPropGroup('Comments',bimPropRow('Status','<select data-mkf="st" aria-label="Status of all of them"><option value="">\u2014</option>'+bimMkStats().map(function(q){return '<option value="'+q[0]+'">'+q[1]+'</option>';}).join('')+'</select>')+bimMkSubject(bimMkSel())+bimPuFields(bimMkSel())+bimMlFields(bimMkSel()));
  return bimPropGroup('Comment','<div class="a3d-pnote">'+bimEsc(bimMkBy(n))+(bimMkValue(n)?' \u00b7 '+bimEsc(bimMkValue(n))+(n.k==='cnt'?' counted':n.fr||n.den>1?' at 1:'+(n.den>=100?Math.round(n.den):Math.round(n.den*10)/10):' on the paper'):'')+'</div>'+bimMkThread(n));
}
/* the marks of what a markup is drawn with, under Other */
function bimMkLook(n,num,col){
  if(n.k==='punch')return '<div class="a3d-pnote">Red is to do, orange is completed, green is accepted.</div>';   /* __acad3dV427 */
  return col('Colour','col',n.col,false)+(n.k==='hi'?'':num('Line (mm)','sw',n.sw,0.05,0,10))+(bimMkLined(n.k)?bimMkPick('ls','Line style',n.ls,bimMkDashes()):'')+(bimMkFilled(n)?bimMkPick('fi','Fill',n.fi,bimMkFills().map(function(q){return q[0]||n.k!=='area'?q:['','Light'];})):'')+
    (n.k==='line'?'<label class="a3d-vlc"><input type="checkbox" data-mkf="ar"'+(n.ar?' checked':'')+'> <span class="nm">Arrow at its end</span></label>':'')+   /* __acad3dV428 */
    bimMeProps(n)+(/^(call|cnt|len|area|ang|rad)$/.test(n.k)?num('Text (pt)','ts',n.ts,1,3,200):'');
}
/* ---- the tab ---- */
function bimMkListed(){
  var B=bimBrdRec();
  return bimPuList(bimMkAll().filter(function(q){return !A3D_MK.only||(B&&q.B.id===B.id);}),A3D_MK,bimPuToday());   /* __acad3dV427 */
}
function bimMkTabHtml(){
  var all=bimMkAll(),fil=bimPuFilters(all),L=bimMkListed(),sel=A3D_BDE.sel,B=bimBrdRec(),last='',h,ly=bimMkLayer(),open=all.filter(function(q){return !bimMoAs(q.n.st);}).length;
  h=bimBkHtml()+bimPropRow('Your name','<input type="text" data-mkf="me" maxlength="80" value="'+bimEsc(frMe())+'" placeholder="Signs what you add">');
  if(!all.length)return h+'<div class="a3d-pnote">No markups yet. On a sheet, press <b>Markup</b> in the row of tools, then a cloud, a callout, a note, a punch item, a stamp, a count or a measure.</div><div class="a3d-bdeacts">'+bimMkBtn('back',BIM_BK_SAY,BIM_BK_TIP)+'</div>';
  h+=bimPropRow('Show','<select data-mkf="fst" aria-label="Which ones"><option value="">All ('+all.length+')</option>'+bimMkStats().map(function(q){
    var c=all.filter(function(x){return (x.n.st||'open')===q[0];}).length;return '<option value="'+q[0]+'"'+(A3D_MK.st===q[0]?' selected':'')+'>'+q[1]+' ('+c+')</option>';}).join('')+'</select>');
  h+=fil+'<label class="a3d-vlc"><input type="checkbox" data-mkf="only"'+(A3D_MK.only?' checked':'')+'> <span class="nm">This sheet only</span></label>'+
    (ly?'<label class="a3d-vlc"><input type="checkbox" data-mkf="on"'+(bimLayerEff(ly).on&&!bimLayerEff(ly).frozen?' checked':'')+'> <span class="nm">Show them on the sheets</span></label>':'')+
    '<label class="a3d-vlc"><input type="checkbox" data-mkf="print"'+(bimMkPrints()?' checked':'')+'> <span class="nm">In Present, print and exports</span></label>';
  h+='<div class="a3d-pnote" role="status">'+(open?open+' of '+all.length+' still open':'All '+all.length+' answered')+'</div><div class="a3d-mkl">';
  L.forEach(function(q){
    var n=q.n,name=bimLyLabel(q.B.num||'',bimBoardLabel(q.B)),hd=bimPuHead(n,name),on=B&&q.B.id===B.id&&sel.length===1&&sel[0]===n.id;
    if(last!==hd){last=hd;h+='<div class="a3d-vlh">'+bimEsc(hd)+'</div>';}
    h+='<div class="a3d-mki'+(on?' on':'')+'"><button type="button" class="a3d-mkgo" data-mkgo="'+bimEsc(q.B.id+'/'+n.id)+'" aria-expanded="'+!!on+'"><span class="a3d-lydot" style="background:'+(n.no?bimPuCol(n):n.col)+'"></span><span class="tx"><b>'+bimEsc(bimMkTitle(n))+
      '</b>'+bimPuLine(n)+'<small>'+(A3D_MK.sort?bimEsc(name)+' \u00b7 ':'')+bimEsc(bimMkBy(n))+(n.rp&&n.rp.some(function(x){return x.s;})?' \u00b7 '+n.rp.filter(function(x){return x.s;}).length+' answered':'')+'</small></span><span class="st '+(bimMoAs(n.st)||'open')+'">'+bimMkStat(n.st)+'</span></button>'+
      (on?'<div class="a3d-mkth">'+bimMkThread(n)+'</div>':'')+'</div>';
  });
  if(!L.length)h+='<div class="a3d-pnote">None of them.</div>';
  return h+'</div><div class="a3d-bdeacts">'+bimMkBtn('back',BIM_BK_SAY,BIM_BK_TIP)+bimMkBtn('table','As a table','Along the bottom of the sheet: sort, filter, group, and change several at once')+bimMkBtn('sum','PDF summary','Each with a picture of its place, to print or to send')+bimMkBtn('csv','Export the list','As a table for a spreadsheet (CSV)')+bimMkBtn('bcf','Export as issues','A BCF file: Revit, Navisworks, Solibri, BIMcollab and others open it')+'</div>';
}
/* ---- what they do ---- */
/* to one of them: its sheet open, it selected and in sight */
function bimMkGo(key){
  var at=key.lastIndexOf('/'),bid=key.slice(0,at),id=key.slice(at+1),B=bimBrdRec(),W,f,S,q,x,y;
  if(!B||B.id!==bid){if(!bimLoGo(bid))return false;A3D_CLB.edit=true;bimClbOpen();}
  else if(A3D_BDE.sel.length===1&&A3D_BDE.sel[0]===id){bimBdeSelect([]);return true;}
  W=bimBdeWork();f=W&&bimBobFind(W.objs,id);
  if(!f)return false;
  bimBdeSelect([id]);
  S=bimLdrOn()&&bimLdrStage();
  if(S){
    q=A3D_LDR.z*bimLdrK();x=A3D_LDR.x+(f.n.x+f.n.w/2)*q;y=A3D_LDR.y+(f.n.y+f.n.h/2)*q;
    if(x<20||y<20||x>S.clientWidth-20||y>S.clientHeight-20)bimLdrLook({x:f.n.x-40,y:f.n.y-30,w:f.n.w+80,h:f.n.h+60});
  }
  return true;
}
/* onto one. false: it has that status already */
function bimMkSaid(f,o,me){
  var r={at:bimMkNow()};
  if(o.st&&o.st===(f.st||'open'))return false;
  if(me)r.by=me;
  if(o.s)r.s=o.s;
  if(o.st){r.st=o.st;if(o.st==='open')delete f.st;else f.st=o.st;}
  f.rp=(f.rp||[]).concat([r]);
  return true;
}
/* an answer, or a status, onto the markups selected; both are signed and dated */
function bimMkSay2(o){
  var L=bimMkSel(),W=bimBdeWork(),me=bimMkLine(frMe(),80),n=0;
  if(!L.length)return false;
  L.forEach(function(x){
    if(bimMkSaid(bimBobFind(W.objs,x.id).n,o,me))n++;
  });
  return n?bimBdeCommit(W,null,bimBdeSel(W)):false;
}
function bimMkAnswer(t){var s=t?t.value.trim():'';if(!s){a3dToast('Type the answer first');return;}t.value='';bimMkSay2({s:s});}
function bimMkExport(){
  var R=[['Sheet','Punch item','Markup','Comment','Value','For','Due','Status','By','Date','Answers','Subject']],nm=bimFileStem()+'-markups.csv';
  bimMkListed().forEach(function(q){
    var n=q.n;
    R.push([bimLyLabel(q.B.num||'',bimBoardLabel(q.B)),n.no||'',bimMkKind(n.k)[1],n.s||'',bimMkValue(n),n.to||'',n.due||'',bimMkStat(n.st),n.by||'',(n.at||'').slice(0,10),
      (n.rp||[]).map(function(x){return (x.by||'No name')+': '+[x.st?bimMkStat(x.st):'',x.s||''].filter(function(v){return v;}).join(', ');}).join('\n'),n.sj||'']);
  });
  bimTriggerDownload(bimUtf8('\ufeff'+bimMkCsv(R)),nm,'text/csv');
  a3dToast('Exported '+(R.length-1)+' markup'+(R.length===2?'':'s')+' as '+nm);
}
function bimMkDo(a,t){
  var n=bimMkSel()[0];
  if(a==='table')bimMlTable(true);   /* __acad3dV429 */
  if(a==='bcf')bimMbExport(bimMkAll());   /* __acad3dV424 */
  if(a==='sum')bimMuAsk();   /* __acad3dV430 */
  if(a==='back')bimBkPick();   /* __acad3dV435 */
  else if(a==='csv')bimMkExport();
  else if(!n)return;
  else if(a==='answer')bimMkAnswer(t.parentNode.querySelector('textarea'));
  else if(a==='del')bimBdeDo('del');
  else if(a==='keep')bimMtKeep('look');   /* __acad3dV428 */
  else if(a==='nocut')bimBdeSet(null,{ho:null});   /* __acad3dV431 */
  else if(a==='more'){bimLdrTool('mkcnt');A3D_MK.add=n.id;bimSyncStatusHint();}
}
function bimMkField(t){
  var f=t.getAttribute('data-mkf'),v=t.value,ly;
  if(bimPuField(f,t))return;   /* __acad3dV427 */
  if(f.indexOf('cv:')===0){ly=bimMlField(f,t);if(ly)bimMlPut(bimMkSel().map(function(n){return bimBrdRec().id+'/'+n.id;}),ly);else refreshProps();return;}   /* __acad3dV429 */
  if(f.indexOf('sm:')===0){bimSmkField(f.slice(3),t);return;}   /* __acad3dV432 */
  if(f.indexOf('mg:')===0){bimMgField(f.slice(3),t);return;}   /* __acad3dV431 */
  if(bimMeField(f,v))return;
  if(f==='s'){bimBdeSet(null,{s:v.trim()?v:null});return;}
  if(f==='st'){if(v)bimMkSay2({st:v});return;}
  if(f==='sj'||f==='ls'||f==='fi'){bimBdeSet(null,f==='sj'?{sj:bimMkLine(v,60)||null}:f==='ls'?{ls:v||null}:{fi:v||null});return;}   /* __acad3dV428 */
  if(f==='ar'){bimBdeSet(null,{ar:t.checked||null});return;}
  if(f==='rv'){bimBdeSet(null,{rv:v||null});return;}   /* __acad3dV422 */
  if(f==='me')frSetMe(v);
  else if(f==='fst')A3D_MK.st=v;
  else if(f==='only')A3D_MK.only=t.checked;
  else if(f==='on'){ly=bimMkLayer();if(ly){bimLayerSet(ly.id,'visible',t.checked);if(t.checked&&ly.frozen)bimLayerSet(ly.id,'frozen',false);}return;}
  else if(f==='print'){pushUndo();if(t.checked)delete bimPresData().mkoff;else bimPresData().mkoff=true;savePaper();bimPresPanelRefresh();}
  refreshProps();
}
/* once, on the panel */
function bimMkListen(body){
  if(!body||body.getAttribute('data-mkwired'))return;
  body.setAttribute('data-mkwired','1');bimBkListen(body);bimPuListen(body);
  body.addEventListener('click',function(ev){
    var t=ev.target&&ev.target.closest?ev.target.closest('[data-mka],[data-mkgo],[data-smgo]'):null;
    if(!t)return;
    ev.stopPropagation();
    if(t.hasAttribute('data-smgo')){bimSmkGo();return;}   /* __acad3dV432 */
    if(t.hasAttribute('data-mkgo'))bimMkGo(t.getAttribute('data-mkgo'));else bimMkDo(t.getAttribute('data-mka'),t);
  });
  body.addEventListener('change',function(ev){var t=ev.target;if(t&&t.hasAttribute&&t.hasAttribute('data-mkf')){ev.stopPropagation();bimMkField(t);}},true);
  body.addEventListener('keydown',function(ev){
    if(ev.key==='Enter'&&(ev.ctrlKey||ev.metaKey)&&ev.target.hasAttribute&&ev.target.hasAttribute('data-mkre')){ev.preventDefault();ev.stopPropagation();bimMkAnswer(ev.target);}
  });
}
export {
  bimMkAll, bimMkBy, bimMkGo, bimMkListed, bimMkListen, bimMkLook, bimMkPropsHtml, bimMkSaid, bimMkSay2,
  bimMkSubjects, bimMkTabHtml, bimMkTabOn, bimMkTitle
};
