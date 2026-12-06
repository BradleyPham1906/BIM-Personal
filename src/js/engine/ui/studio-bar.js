import { A3D } from '../core/state.js';
import { bimViewById, bimViewCur, bimViewNote } from './view-tabs.js';
import { A3D_SPLIT } from './view-split.js';

/* __acad3dV349f: one status bar and the prompt line. The owner, 2026-12-06, the reference studio's frame:
   - the status bar (W13) says, whatever app draws the view, which view is on screen (and what it is split with), what
     is selected in the model, and what is going on (an app starting up, or ready);
   - the prompt line (W6), at the end of the views row under the ribbon, says what to do next: the tool's prompt in the
     model, or where another view's tools and panels are.
   docs/research/research-studio-ui.md, rows W6 and W13. */

var A3D_SBAR={timer:0,last:''};

/* ---- pure (tests/unit/studio-bar.test.mjs) ---- */
function bimSbarEsc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
/* what the status bar says: the view (and Split), the selection (only the model's is known here), the activity */
function bimSbarHtml(o){
  var v=(o.view||'Project model')+(o.split?' | Project model':''),sel='',act=o.note||'Ready';
  if(o.own)sel=o.sel>0?(o.sel===1?'1 selected':o.sel+' selected'):'Nothing selected';
  return '<span class="a3d-sbi" title="The view on screen">'+bimSbarEsc(v)+'</span>'+
    (sel?'<span class="a3d-sbi" title="What is selected in the model">'+bimSbarEsc(sel)+'</span>':'')+
    '<span class="a3d-sbi a3d-sbi-act'+(o.note?' busy':'')+'" role="status" title="What is going on">'+bimSbarEsc(act)+'</span>';
}
/* the prompt line: the model's own prompt when it has one, a plain next step when not; another view's where-to-look */
function bimSbarPrompt(own,viewName,hint){
  if(!own)return viewName+': its tools are on the ribbon, its panels in the docks';
  hint=String(hint||'').trim();
  return hint&&!/^ready\.?$/i.test(hint)?hint:'Pick something in a view, or choose a tool from the ribbon';   /* the model idle says only Ready */
}

/* ---- live ---- */
function bimSbarSel(){return (A3D.selSet&&A3D.selSet.length)?A3D.selSet.length:(A3D.sel?1:0);}
function bimSbarDraw(){
  var sb=document.getElementById('a3d-statusbar'),box,cur,v,own,h,pr,hint,txt;
  if(!sb)return false;
  box=document.getElementById('a3d-stinfo');
  if(!box){
    box=document.createElement('span');box.id='a3d-stinfo';box.className='a3d-stinfo';
    var sp=sb.querySelector('.a3d-stspring');sb.insertBefore(box,sp?sp.nextSibling:null);
  }
  cur=bimViewCur();v=bimViewById(cur);own=cur==='own';
  h=bimSbarHtml({view:v&&v.name,own:own,split:!!A3D_SPLIT.on,sel:own?bimSbarSel():0,note:bimViewNote(cur)});
  if(h!==A3D_SBAR.last){box.innerHTML=h;A3D_SBAR.last=h;}
  pr=document.querySelector('#a3d-ribbon .a3d-vt-prompt');
  if(pr){
    hint=document.getElementById('a3d-sthint');
    txt=bimSbarPrompt(own,v?v.name:'',own&&hint?hint.textContent:'');
    if(pr.textContent!==txt){pr.textContent=txt;pr.title=txt;}
  }
  return true;
}
/* kept current by a light timer: the view, the selection and the apps' loading change from many places */
function bimSbarStart(){
  if(A3D_SBAR.timer)return;
  A3D_SBAR.timer=setInterval(function(){if(!document.hidden)bimSbarDraw();},600);
  bimSbarDraw();
}
export { bimSbarDraw, bimSbarStart };
