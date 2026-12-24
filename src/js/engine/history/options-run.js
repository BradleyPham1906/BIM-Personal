import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimRestoreState, bimSnapshotState, pushUndo } from '../drawing/plan-mode-sketch.js';
import {
  bimHist, bimHistCommit, bimHistCommitById, bimHistHead, bimHistMap, bimHistStateOf, bimHistTreeOf
} from './element-history.js';
import {
  bimHistBranchDelete, bimHistBranchNew, bimHistBranches, bimHistDirty, bimHistSwitch
} from './branches-merge.js';
import { bimOpCarry, bimOpNext } from './options.js';
import { bimIsProperty } from '../site/property.js';
import { bimFileAsk } from '../io/file-save.js';
import { A3D_DST } from '../analysis/design-study.js';
import { refreshProps } from '../site-analysis/panel.js';
import { A3D_MB, bimMbSettle } from '../site-tools/mass-building-run.js';
import { A3D_BLD, bimBldWait } from '../bim/bim-model.js';
import { paint } from '../map/terrain-3d.js';
import { A3D_REV, saveSoon, setA3D_REV } from '../core/objects-save.js';

/* options-run.js -- V369 C-10 and C-11 (docs/work-orders/v369/SPEC.md): design options on the project's history. An option is a branch;
   what is on screen is kept as a version before another opens, and every option opens on the site there is now. An undo state says
   which option it is of, so Undo after opening one goes back to the option it came from, never puts one option's design in another. */
var A3D_OPT={busy:''};
/* the site's own objects: the property line, the neighbours, the terrain, the zoning envelope */
function bimOpSite(o){return !!(bimIsProperty(o)||o.t==='terrain'||o.context||o.envelope);}
function bimOpLive(){return {objs:A3D.objs,site:A3D.site,layers:A3D.layers,views:A3D.views,sheets:A3D.sheets,titleBlock:A3D.titleBlock};}
/* an option's name: the one given, else its branch's */
function bimOpName(b){var N=bimHist().names;return N&&typeof N['$'+b]==='string'?N['$'+b]:b==='main'?'Option A':b;}
function bimOpList(){return bimHistBranches().map(function(b){return {branch:b.name,name:bimOpName(b.name),current:b.current,head:b.head,at:b.at};});}
/* the options' numbers and pictures are worked out with another option's model in place for a moment; everything is put back, and the
   results kept by the project's revision never see it: its revision is one no edit can have */
var BIM_OP_SWAP=['objs','levels','grids','layers','types','site','bimModel','activeLevel','activeLayer','activeWallType','buildings','activeBuilding','roomScheme','classifications'],
  BIM_OP_KEEP=['meshes','sel','sel2','selSet','selGrid','levelFilter','lastShadows','lastPolys'],A3D_OPT_REV=-1;
function bimOpWith(st,f){
  var keep={},rev=A3D_REV,bad=A3D_BLD.bad;
  BIM_OP_SWAP.concat(BIM_OP_KEEP).forEach(function(k){keep[k]=A3D[k];});
  try{
    setA3D_REV(--A3D_OPT_REV);
    BIM_OP_SWAP.forEach(function(k){if(st[k]!==undefined&&(st[k]!==null||k==='bimModel'))A3D[k]=st[k];});
    if(!st.bimModel)A3D.bimModel=null;
    A3D.meshes={};A3D.sel=null;A3D.sel2=null;A3D.selSet=[];A3D.selGrid=null;A3D.levelFilter=false;
    A3D_BLD.bad=A3D.bimModel;   /* a building not measured yet is not measured from here */
    return f();
  }finally{
    for(var k in keep)if(keep.hasOwnProperty(k))A3D[k]=keep[k];
    A3D_BLD.bad=bad;setA3D_REV(rev);
  }
}
/* whether the option on screen is more than its last version on today's site */
function bimOpChanged(){
  var c=bimHistHead(),st,S,W,k;
  if(!c)return true;
  if(!bimHistDirty())return false;
  st=bimHistStateOf(c);
  if(!st)return true;
  S=bimHistMap(bimHistTreeOf(bimOpCarry(st,bimOpLive(),bimOpSite)).tree);
  W=bimHistMap(bimHistTreeOf(JSON.parse(bimSnapshotState())).tree);
  for(k in W)if(k!=='#meta'&&W[k]!==S[k])return true;
  for(k in S)if(k!=='#meta'&&!W.hasOwnProperty(k))return true;
  return false;
}
function bimOpKeep(msg){
  var r;
  if(!bimOpChanged())return true;
  r=bimHistCommit(msg);
  return !r.error||!!bimHistHead();
}
/* one at a time, with what was drawn in BIM applied and the building measured first: a promise of f's, or {error} */
function bimOpDo(what,f){
  if(A3D_OPT.busy||A3D_MB.busy||A3D_DST.busy){a3dToast('Wait for what is running to finish first');return Promise.resolve({error:'busy'});}
  A3D_OPT.busy=what;
  return bimMbSettle().then(function(){return bimBldWait();}).then(f).then(function(r){A3D_OPT.busy='';return r;},function(e){
    A3D_OPT.busy='';console.warn('[BIM] '+what,e);
    a3dToast(what+': '+(e&&e.message?e.message:'it could not be done, see the console'));return {error:'failed'};
  });
}
function bimOpShown(){A3D.selSet=[];refreshProps();paint();saveSoon();}
/* a new option from the design on screen (kind 'copy') or with only the site on it ('empty') */
function bimOpNew(kind,name){
  return bimOpDo('New option',function(){
    var H=bimHist(),names=[],from=bimOpName(H.branch),k,n,r,st;
    for(k in H.branches)if(H.branches.hasOwnProperty(k))names.push(k,bimOpName(k));
    n=String(name||'').replace(/\s+/g,' ').replace(/^ | $/g,'')||bimOpNext(names);
    if(names.some(function(x){return x.toLowerCase()===n.toLowerCase();})){a3dToast('There is an option "'+n+'" already');return {error:'name'};}
    if(!bimOpKeep('Kept on making '+n)){a3dToast('New option: the design on screen could not be kept');return {error:'keep'};}
    pushUndo();
    r=bimHistBranchNew(n);
    if(r.error){a3dToast(r.error);return r;}
    if(kind==='empty'){
      st=JSON.parse(bimSnapshotState());
      st.objs=st.objs.filter(bimOpSite);st.bimModel=null;st.grids=[];
      if(st.site)delete st.site.design;
      delete st.opt;
      bimRestoreState(JSON.stringify(st));
    }
    bimOpShown();
    a3dToast(n+': '+(kind==='empty'?'an empty site':'a copy of '+from)+'. '+from+' is kept');
    return {branch:n,name:n};
  });
}
/* another option on screen; the one there is kept first */
function bimOpOpen(b){
  var H=bimHist();
  if(!H.branches.hasOwnProperty(b))return Promise.resolve({error:'There is no option "'+b+'"'});
  if(b===H.branch)return Promise.resolve({branch:b,same:true});
  return bimOpDo('Open an option',function(){
    var r;
    if(!bimOpKeep('Kept on opening '+bimOpName(b))){a3dToast('The design on screen could not be kept, so nothing was opened');return {error:'keep'};}
    r=bimHistSwitch(b,true);
    a3dToast(r.error||bimOpName(b)+' is on screen');
    return r.error?r:{branch:b,name:bimOpName(b)};
  });
}
function bimOpRename(b,name){
  var H=bimHist(),n=String(name||'').replace(/\s+/g,' ').replace(/^ | $/g,'').slice(0,40);
  if(!n||!H.branches.hasOwnProperty(b))return {error:'An option needs a name'};
  if(bimOpList().some(function(o){return o.branch!==b&&(o.name.toLowerCase()===n.toLowerCase()||o.branch.toLowerCase()===n.toLowerCase());}))return {error:'There is an option "'+n+'" already'};
  if(!H.names)H.names={};
  if(n===(b==='main'?'Option A':b))delete H.names['$'+b];else H.names['$'+b]=n;
  saveSoon();refreshProps();
  return {branch:b,name:n};
}
/* the option on screen deleted, after asking: another opens in its place. Its versions stay in the history */
function bimOpDelete(){
  var L=bimOpList(),me=L.filter(function(o){return o.current;})[0],next=L.filter(function(o){return !o.current;})[0];
  if(!me||!next){a3dToast('This is the only option');return Promise.resolve({error:'only'});}
  return new Promise(function(res){
    bimFileAsk('Delete "'+me.name+'"?',next.name+' opens in its place. Undo brings it back, and its versions stay in the project\'s history.',
      [{k:'yes',label:'Delete it',pri:true},{k:'cancel',label:'Cancel'}],res);
  }).then(function(k){
    if(k!=='yes')return {cancel:true};
    return bimOpOpen(next.branch).then(function(r){
      if(r.error)return r;
      r=bimHistBranchDelete(me.branch);
      if(!r.error)a3dToast('"'+me.name+'" deleted. '+next.name+' is on screen');
      refreshProps();
      return r;
    });
  });
}
/* what an undo state says of its option, and that option back on screen with it (bimSnapshotState, bimRestoreState) */
function bimOpMark(){var H=A3D.history;return H&&H.branches&&H.branch?{b:H.branch,h:H.branches[H.branch]||null}:null;}
function bimOpBack(m){
  var H=bimHist();
  if(!m||typeof m.b!=='string'||m.b===H.branch)return false;
  if(!H.branches.hasOwnProperty(m.b)){if(!m.h||!bimHistCommitById(m.h))return false;H.branches[m.b]=m.h;}   /* deleted since */
  H.branch=m.b;H.head=H.branches[m.b];
  return true;
}
export {
  bimOpBack, bimOpChanged, bimOpDelete, bimOpList, bimOpLive, bimOpMark, bimOpName, bimOpNew, bimOpOpen,
  bimOpRename, bimOpSite, bimOpWith
};
