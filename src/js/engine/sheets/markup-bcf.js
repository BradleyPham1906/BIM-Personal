import { a3dToast } from '../core/app-util.js';
import { bimTriggerDownload } from '../annotation/annotation-pick.js';
import { bimFileStem } from '../io/project-file.js';
import { bimUtf8, bimZipStore } from '../io/export-set.js';
import { bimProjectLabel } from '../ui/project-tabs.js';
import { FR_XMLHEAD, frBcfProject, frBcfVersion, frXmlEsc } from '../field/fr-bcf.js';
import { bimLyLabel } from './layouts.js';
import { bimPresData } from './boards.js';
import { bimBoardLabel } from './board-figures.js';
import { bimMkKind, bimMkStat } from './page-markup.js';
import { bimPdfHash } from './pdf-store.js';

/* markup-bcf.js -- __acad3dV424: the markups on the sheets as issues other programs open (BCF 2.1, buildingSMART): one topic each, its words, its status, its
   answers, and the sheet it is on. The same markup gives the same topic each time, so a second file updates the first. */
function bimMbId(s){   /* always the same one for the same markup */
  var h=bimPdfHash(bimUtf8(s)).slice(1)+bimPdfHash(bimUtf8(s+'#')).slice(1);
  return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-a'+h.slice(17,20)+'-'+h.slice(20,32);
}
/* one markup. q: {B, n}; k: its place; pid: the project's */
function bimMbTopic(q,k,pid){
  var n=q.n,sh=bimLyLabel(q.B.num||'',bimBoardLabel(q.B)),id=bimMbId(pid+'|'+q.B.id+'|'+n.id),at=n.at||new Date().toISOString(),s=(n.s||'').trim(),x,last=null;
  (n.rp||[]).forEach(function(r){if(r.at)last=r;});
  x=FR_XMLHEAD+'<Markup xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="markup.xsd">\n  <Topic Guid="'+id+'" TopicType="'+(n.no?'Punch item':'Comment')+'" TopicStatus="'+frXmlEsc(bimMkStat(n.st))+'">\n'+
    '    <Title>'+frXmlEsc((sh+': '+(n.no?'Punch item '+n.no+', ':'')+(s.split('\n')[0]||bimMkKind(n.k)[1])).slice(0,200))+'</Title>\n    <Index>'+k+'</Index>\n    <Labels>'+frXmlEsc(q.B.num||bimBoardLabel(q.B))+'</Labels>\n'+
    '    <CreationDate>'+frXmlEsc(at)+'</CreationDate>\n    <CreationAuthor>'+frXmlEsc(n.by||'unknown')+'</CreationAuthor>\n'+
    (last?'    <ModifiedDate>'+frXmlEsc(last.at)+'</ModifiedDate>\n    <ModifiedAuthor>'+frXmlEsc(last.by||'unknown')+'</ModifiedAuthor>\n':'')+
    (n.due?'    <DueDate>'+n.due+'T12:00:00Z</DueDate>\n':'')+(n.to?'    <AssignedTo>'+frXmlEsc(n.to)+'</AssignedTo>\n':'')+   /* __acad3dV427 */
    '    <Description>'+frXmlEsc((s?s+'\n\n':'')+bimMkKind(n.k)[1]+' on sheet '+sh)+'</Description>\n  </Topic>\n';
  (n.rp||[]).forEach(function(r,i){
    var t=[r.st?bimMkStat(r.st):'',r.s||''].filter(Boolean).join(': ');
    if(t)x+='  <Comment Guid="'+bimMbId(id+'|'+i)+'"><Date>'+frXmlEsc(r.at||at)+'</Date><Author>'+frXmlEsc(r.by||'unknown')+'</Author><Comment>'+frXmlEsc(t)+'</Comment></Comment>\n';
  });
  return {name:id+'/markup.bcf',text:x+'</Markup>\n'};
}
function bimMbFiles(L,name){
  var pid=bimMbId(name+'|'+(bimPresData().boards[0]||{id:''}).id);
  return [{name:'bcf.version',text:frBcfVersion()},{name:'project.bcfp',text:frBcfProject(pid,name)}].concat(L.map(function(q,i){return bimMbTopic(q,i+1,pid);}));
}
function bimMbZip(L){return bimZipStore(bimMbFiles(L,bimProjectLabel()).map(function(f){return {name:f.name,bytes:bimUtf8(f.text)};}));}
function bimMbExport(L){
  if(!L.length){a3dToast('There are no markups to send');return null;}
  var z=bimMbZip(L),nm=bimFileStem()+'-markups.bcf';
  bimTriggerDownload(z,nm,'application/octet-stream');
  a3dToast(nm+': '+L.length+' markup'+(L.length===1?'':'s')+' as issues');
  return z;
}
export { bimMbExport, bimMbFiles, bimMbZip };
