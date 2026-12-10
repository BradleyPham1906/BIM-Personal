import { A3D } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { UNDO_STACK, bimRestoreState, bimSnapshotState, pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimFopAlongToXZ, bimFopPath, bimFopWallOk } from './facade-openings-ui.js';
import { bimCutOpeningsIntoWall, bimOpeningSpecsFor } from './columns-openings.js';
import { bimEsc } from '../layers/layer-manager.js';
import { paint } from '../map/terrain-3d.js';
import { bimGelApply, bimGelKey, bimGelOverrides, bimGelReconcile } from './generated-elements.js';
import { bimSgDerive, bimSgValidate } from './split-grammar.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshHud } from './region-regenerate.js';
import { refreshTree } from '../sheets/presentation-panel.js';

  /* ================= __acad3dV228 WO-06, __acad3dV229 WO-06: the facade generator =================
     docs/work-orders/v228/SPEC.md and docs/work-orders/v229/SPEC.md. A generator on a wall: its face (x along the wall,
     y up from its base) is the scope, the split grammar's rules divide it, and each window and door leaf becomes one of
     the app's openings in that wall. The wall leaves are the wall itself and make nothing. The generator is a record in
     A3D.site.generators ({id, kind, host, params, rules, overrides}); each opening it makes carries bim.gen {g, k}, k the
     key of how it was made, so a run again updates the same openings in place (their ids kept), makes the new ones and
     removes the ones whose place is gone: one undo step, one cut of the wall, one repaint, one save. A hand edit is an
     override (key, property, value) kept on the generator and applied on every run; one whose place is gone for now is
     dormant, one whose rule is gone is listed. The rules are data, shown as text beside the form and checked before
     anything runs. */
  var BIM_FG_PARAMS={ground:4,storey:3.2,bay:3,win:1.4,winh:1.6,sill:0.9,door:1.2,doorh:2.4};
  var BIM_FG_PROPS={width:1,height:1,sill:1};   /* what a hand edit may set on an opening */
  var BIM_FG_RULES={
    Facade:{op:'split',axis:'y',parts:[['ground','Ground'],[{fl:1},'Upper']]},
    Ground:{op:'repeat',axis:'x',size:'bay',rule:'GroundBay'},
    GroundBay:{op:'split',axis:'x',parts:[[{fl:1},'Pier'],['door','DoorColumn'],[{fl:1},'Pier']]},
    DoorColumn:{op:'split',axis:'y',parts:[['doorh','Door'],[{fl:1},'Wall']]},
    Upper:{op:'repeat',axis:'y',size:'storey',rule:'Floor'},
    Floor:{op:'repeat',axis:'x',size:'bay',rule:'Bay'},
    Bay:{op:'split',axis:'x',parts:[[{fl:1},'Pier'],['win','WindowColumn'],[{fl:1},'Pier']]},
    WindowColumn:{op:'split',axis:'y',parts:[['sill','Wall'],['winh','Window'],[{fl:1},'Wall']]},
    Pier:{op:'element',kind:'wall'},
    Wall:{op:'element',kind:'wall'},
    Window:{op:'element',kind:'window'},
    Door:{op:'element',kind:'door'}
  };
  var A3D_FG={open:false,wired:false,gen:null,note:'',last:null};
  function bimFgCopy(x){return JSON.parse(JSON.stringify(x));}
  /* one undo step for a change and its run; a run that fails puts everything back and leaves no step */
  function bimFgTxn(fn){
    var s0=bimSnapshotState(),r;
    pushUndo();
    try{r=fn();}catch(eT){r={error:String(eT&&eT.message?eT.message:eT)};}
    if(r&&r.error){bimRestoreState(s0);UNDO_STACK.pop();}
    return r;
  }
  /* the project's generators, cleaned: what is kept is plain data */
  function bimFgClean(a){
    var out=[],i,g,p,k,ov;
    if(!Array.isArray(a))return out;
    for(i=0;i<a.length;i++){
      g=a[i];if(!g||typeof g!=='object'||typeof g.id!=='string'||!/^[A-Za-z0-9_-]+$/.test(g.id))continue;
      p={};for(k in BIM_FG_PARAMS)if(BIM_FG_PARAMS.hasOwnProperty(k))p[k]=g.params&&typeof g.params[k]==='number'&&isFinite(g.params[k])&&g.params[k]>=0?g.params[k]:BIM_FG_PARAMS[k];
      ov=Array.isArray(g.overrides)?g.overrides.filter(function(o){return o&&typeof o.key==='string'&&BIM_FG_PROPS.hasOwnProperty(o.prop)&&typeof o.value==='number'&&isFinite(o.value)&&o.value>=0;})
        .map(function(o){return {key:o.key,prop:o.prop,value:o.value};}):[];
      out.push({id:g.id,kind:'facade',host:typeof g.host==='string'?g.host:'',params:p,
        rules:g.rules&&typeof g.rules==='object'&&!bimSgValidate(g.rules,'Facade').error?bimFgCopy(g.rules):bimFgCopy(BIM_FG_RULES),overrides:ov});
    }
    return out;
  }
  function bimFgList(){
    if(!A3D.site)A3D.site={};
    if(!Array.isArray(A3D.site.generators)||A3D.site.generators.some(function(g){return !g||!g.params||!g.rules;}))A3D.site.generators=bimFgClean(A3D.site.generators);
    return A3D.site.generators;
  }
  function bimFgById(id){var L=bimFgList(),i;for(i=0;i<L.length;i++)if(L[i].id===id)return L[i];return null;}
  function bimFgOf(wallId){var L=bimFgList(),i;for(i=0;i<L.length;i++)if(L[i].host===wallId)return L[i];return null;}
  function bimFgMarkers(gid){return A3D.objs.filter(function(o){return o.t==='opening'&&o.bim&&o.bim.gen&&o.bim.gen.g===gid;});}
  /* the items of a run: each window and door leaf with its key and its props (along the wall: its centre; sill; size) */
  function bimFgItems(g,len,height){
    var D=bimSgDerive(g.rules,'Facade',{x:0,y:0,w:len,h:height},g.params),out=[],i,lf,K;
    if(D.error)return D;
    for(i=0;i<D.leaves.length;i++){
      lf=D.leaves[i];
      if(lf.kind!=='window'&&lf.kind!=='door')continue;
      K=bimGelKey(g.id,lf.path);
      if(K.error)return {error:K.error};
      out.push({key:K.key,kind:lf.kind,props:{along:lf.x+lf.w/2,width:lf.w,height:lf.h,sill:lf.y}});
    }
    return {items:out,steps:D.steps};
  }
  /* a run: derive, apply the hand edits, reconcile with the openings made before, cut the wall once */
  function bimFgRun(gid,inTxn){
    if(!inTxn)return bimFgTxn(function(){return bimFgRun(gid,true);});
    var g=bimFgById(gid),o=g?objById(g.host):null,P,R,keys,O,ex,M,i,it,m,byId={},specs,res,t0,made=0,kept=0,gone=0,lost=0,xz,cl,c;
    if(!g)return {error:'No such generator'};
    if(!bimFopWallOk(o))return {error:'The generator\'s wall is gone'};
    P=bimFopPath(o);
    R=bimFgItems(g,P.len,o.bim.height||3);
    if(R.error)return {error:R.error};
    keys=R.items.map(function(x){return x.key;});
    O=bimGelOverrides(g.overrides,keys);
    R.items=R.items.map(function(x){return bimGelApply(x,O.apply);});
    ex=bimFgMarkers(g.id);
    M=bimGelReconcile(ex.map(function(x){return {id:x.id,key:x.bim.gen.k};}),R.items);
    if(M.error)return {error:M.error};
    ex.forEach(function(x){byId[x.id]=x;});
    function put(mk,item){
      var p=item.props,door=item.kind==='door';
      xz=bimFopAlongToXZ(P,p.along);
      mk.bim.type=door?'door':'window';mk.bim.hostWallId=o.id;mk.bim.center=xz;
      mk.bim.width=p.width;mk.bim.height=p.height;mk.bim.sillHeight=door?0:p.sill;
      mk.bim.gen={g:g.id,k:item.key,ov:item.ov.slice()};
      mk.layer=o.layer;
    }
    for(i=0;i<M.remove.length;i++){A3D.objs=A3D.objs.filter(function(x){return x.id!==M.remove[i];});gone++;}
    for(i=0;i<M.update.length;i++){put(byId[M.update[i].id],M.update[i].item);kept++;}
    for(i=0;i<M.create.length;i++){
      it=M.create[i];c=it.kind==='door'?'door':'window';
      A3D.counts[c]=(A3D.counts[c]||0)+1;
      m={id:'a3d-'+Date.now().toString(36)+'-'+(A3D.seq++),t:'opening',name:(c==='door'?'Door_':'Window_')+A3D.counts[c],layer:o.layer,bim:{}};
      put(m,it);A3D.objs.push(m);made++;
    }
    /* one cut of the wall with every opening it carries; a generated one that would not sit where its rule puts it is
       not moved: it stays a marker, listed as not cut */
    specs=bimOpeningSpecsFor(o);
    t0=(typeof performance!=='undefined'&&performance.now)?performance.now():Date.now();
    res=bimCutOpeningsIntoWall(o,specs);
    A3D_FG.cutMs=((typeof performance!=='undefined'&&performance.now)?performance.now():Date.now())-t0;
    if(res.error)return {error:'The wall could not be cut: '+res.error};
    o.mesh=res.mesh;
    cl=res.cut.length;
    for(i=0;i<res.cut.length;i++)if(res.cut[i].spec.op)res.cut[i].spec.op.bim.dir=res.cut[i].dir;
    lost=res.skipped.length;
    A3D_FG.last={gen:g.id,made:made,kept:kept,removed:gone,cut:cl,notCut:lost,skipped:res.skipped.map(function(s){return (s.spec&&s.spec.op?s.spec.op.name:'an opening')+': '+s.reason;}),
      dormant:O.dormant.length,listed:O.listed.length,steps:R.steps,ms:A3D_FG.cutMs};
    refreshTree();refreshHud();paint();saveSoon();
    return A3D_FG.last;
  }
  /* a generator on the selected wall (or the one already there) */
  function bimFgNew(wallId){
    var o=objById(wallId||A3D.sel),g,L;
    if(!bimFopWallOk(o))return {error:'Select a wall first: its face is the generator\'s scope'};
    g=bimFgOf(o.id);
    if(g)return g;
    L=bimFgList();
    g={id:'g'+(A3D.seq+1),kind:'facade',host:o.id,params:bimFgCopy(BIM_FG_PARAMS),rules:bimFgCopy(BIM_FG_RULES),overrides:[]};
    var r=bimFgTxn(function(){A3D.seq++;bimFgList().push(g);return bimFgRun(g.id,true);});
    return r.error?r:bimFgById(g.id);
  }
  function bimFgSetParam(gid,k,v){
    var g=bimFgById(gid);
    v=typeof v==='number'?v:parseFloat(v);
    if(!g||!BIM_FG_PARAMS.hasOwnProperty(k)||!(isFinite(v)&&v>=0))return {error:'Not a valid value for '+k};
    if(g.params[k]===v)return A3D_FG.last;
    return bimFgTxn(function(){bimFgById(gid).params[k]=v;return bimFgRun(gid,true);});
  }
  function bimFgSetRules(gid,text){
    var g=bimFgById(gid),R,V;
    if(!g)return {error:'No such generator'};
    try{R=JSON.parse(text);}catch(eJ){return {error:'The rules are not valid JSON: '+(eJ&&eJ.message?eJ.message:eJ)};}
    V=bimSgValidate(R,'Facade');
    if(V.error)return {error:V.error};
    return bimFgTxn(function(){bimFgById(gid).rules=R;return bimFgRun(gid,true);});
  }
  /* a hand edit on a generated opening: kept on its generator, applied on every run */
  function bimFgOverride(openingId,prop,v){
    var m=objById(openingId),g,i;
    v=typeof v==='number'?v:parseFloat(v);
    if(!m||!m.bim||!m.bim.gen)return {error:'That opening was not made by a generator'};
    if(!BIM_FG_PROPS.hasOwnProperty(prop)||!(isFinite(v)&&v>=0))return {error:'Not a valid hand edit'};
    g=bimFgById(m.bim.gen.g);
    if(!g)return {error:'Its generator is gone'};
    var key=m.bim.gen.k,gid=g.id;
    return bimFgTxn(function(){
      var G=bimFgById(gid);
      for(i=G.overrides.length-1;i>=0;i--)if(G.overrides[i].key===key&&G.overrides[i].prop===prop)G.overrides.splice(i,1);
      G.overrides.push({key:key,prop:prop,value:v});
      return bimFgRun(gid,true);
    });
  }
  function bimFgDropOverride(gid,ix){
    var g=bimFgById(gid);
    if(!g||!(ix>=0&&ix<g.overrides.length))return false;
    return !bimFgTxn(function(){bimFgById(gid).overrides.splice(ix,1);return bimFgRun(gid,true);}).error;
  }
  /* ---------- the panel: Openings, Facade Generator ---------- */
  function bimFgSort(g){
    var o=objById(g.host),R;
    if(!bimFopWallOk(o))return {apply:[],dormant:[],listed:g.overrides.slice()};
    R=bimFgItems(g,bimFopPath(o).len,o.bim.height||3);
    return R.error?{apply:[],dormant:[],listed:g.overrides.slice()}:bimGelOverrides(g.overrides,R.items.map(function(x){return x.key;}));
  }
  function bimFgRender(){
    var d=document.getElementById('a3d-fg'),g=A3D_FG.gen?bimFgById(A3D_FG.gen):null,h,k,S,L=A3D_FG.last,sel=objById(A3D.sel),lab={ground:'Ground floor',storey:'Storey',bay:'Bay',win:'Window width',winh:'Window height',sill:'Sill',door:'Door width',doorh:'Door height'};
    if(!A3D_FG.open){if(d)d.parentNode.removeChild(d);return;}
    if(!d){d=document.createElement('div');d.id='a3d-fg';d.className='a3d-fop a3d-pfm a3d-fg';d.setAttribute('role','dialog');d.setAttribute('aria-label','Facade Generator');document.body.appendChild(d);}
    h='<div class="a3d-fop-h"><b>Facade Generator</b><span>windows and doors from rules</span><button type="button" data-fgact="close">Close</button></div>';
    if(!g){
      h+='<div class="a3d-pfm-sec"><button type="button" data-fgact="new">Generate on the selected wall</button></div><div class="a3d-fop-note" data-fg="note">'+bimEsc(A3D_FG.note||'Select a wall: its face is divided into a ground floor and storeys, bays, and a window or a door in each bay.')+'</div>';
      d.innerHTML=h;return;
    }
    h+='<div class="a3d-pfm-sec">';
    for(k in BIM_FG_PARAMS)if(BIM_FG_PARAMS.hasOwnProperty(k))h+='<label>'+lab[k]+' <input data-fgp="'+k+'" value="'+g.params[k]+'" style="width:52px" inputmode="decimal"> m</label> ';
    h+='</div><div class="a3d-pfm-sec"><button type="button" data-fgact="run">Run again</button> ';
    if(sel&&sel.t==='opening'&&sel.bim&&sel.bim.gen&&sel.bim.gen.g===g.id)
      h+='Hand edit on '+bimEsc(sel.name)+': <select data-fg="prop"><option value="width">width</option><option value="height">height</option><option value="sill">sill</option></select> <input data-fg="val" style="width:52px" inputmode="decimal"> m <button type="button" data-fgact="ov">Keep</button>';
    h+='</div>';
    if(A3D_FG.note)h+='<div class="a3d-fop-note" data-fg="note">'+bimEsc(A3D_FG.note)+'</div>';
    else if(L&&L.gen===g.id)h+='<div class="a3d-fop-note" data-fg="note">'+L.cut+' opening'+(L.cut===1?'':'s')+' in the wall ('+L.made+' made, '+L.kept+' kept, '+L.removed+' removed)'+
      (L.notCut?'; '+L.notCut+' not cut: '+bimEsc(L.skipped.slice(0,3).join('; ')):'')+'. The wall cut took '+Math.round(L.ms)+' ms.</div>';
    S=bimFgSort(g);
    if(g.overrides.length){
      h+='<table class="a3d-pfm-t" data-fg="ovs">';
      g.overrides.forEach(function(o,i){
        var st=S.apply.indexOf(o)>=0?'applied':S.dormant.indexOf(o)>=0?'dormant: its place is gone for now':'listed: its rule is gone';
        h+='<tr><td>'+bimEsc(o.key.replace(/^[^|]*\|/,''))+'</td><td>'+bimEsc(o.prop)+' '+o.value+' m</td><td data-fgst="'+i+'">'+st+'</td><td><button type="button" data-fgdel="'+i+'">Remove</button></td></tr>';
      });
      h+='</table>';
    }
    h+='<div class="a3d-pfm-sec">The rules (checked before they run)<br><textarea data-fg="rules" rows="8" style="width:100%;font:11px/1.3 monospace">'+bimEsc(JSON.stringify(g.rules,null,1))+'</textarea><br><button type="button" data-fgact="rules">Apply the rules</button></div>';
    d.innerHTML=h;
  }
  function bimFgOpen(){
    var o=objById(A3D.sel),g=null;
    if(o&&o.t==='opening'&&o.bim&&o.bim.gen)g=bimFgById(o.bim.gen.g);
    else if(o)g=bimFgOf(o.id);
    A3D_FG.open=true;A3D_FG.gen=g?g.id:null;A3D_FG.note='';
    bimFgWire();bimFgRender();
    return true;
  }
  function bimFgClose(){A3D_FG.open=false;bimFgRender();}
  function bimFgSay(r){A3D_FG.note=r&&r.error?r.error:'';if(r&&r.error)a3dToast('Facade generator: '+r.error);bimFgRender();}
  function bimFgWire(){
    if(A3D_FG.wired)return;
    A3D_FG.wired=true;
    document.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('#a3d-fg button'):null,a,d,r;
      if(!b)return;
      d=document.getElementById('a3d-fg');
      if(b.hasAttribute('data-fgdel')){bimFgDropOverride(A3D_FG.gen,parseInt(b.getAttribute('data-fgdel'),10));bimFgRender();return;}
      a=b.getAttribute('data-fgact');
      if(a==='close')bimFgClose();
      else if(a==='new'){r=bimFgNew();if(r&&r.id)A3D_FG.gen=r.id;bimFgSay(r);}
      else if(a==='run')bimFgSay(bimFgRun(A3D_FG.gen));
      else if(a==='rules')bimFgSay(bimFgSetRules(A3D_FG.gen,d.querySelector('[data-fg="rules"]').value));
      else if(a==='ov')bimFgSay(bimFgOverride(A3D.sel,d.querySelector('[data-fg="prop"]').value,d.querySelector('[data-fg="val"]').value));
    });
    document.addEventListener('change',function(ev){
      var t=ev.target;
      if(!t||!t.closest||!t.closest('#a3d-fg')||!t.hasAttribute('data-fgp'))return;
      bimFgSay(bimFgSetParam(A3D_FG.gen,t.getAttribute('data-fgp'),t.value));
    });
  }
export {
  A3D_FG, bimFgById, bimFgClose, bimFgList, bimFgMarkers, bimFgNew, bimFgOpen, bimFgOverride, bimFgRun,
  bimFgSetParam, bimFgSetRules, bimFgSort
};
