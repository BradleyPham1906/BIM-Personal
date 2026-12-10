import { A3D } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { toggleFlat } from '../drawing/plan-mode-sketch.js';
import { bimSetSun, bimSunSettings } from '../site/sun-position.js';
import { bimCutFillMapCommand } from '../terrain/grading.js';
import { bimTrueNorthDeg } from '../survey/survey-arithmetic.js';
import { startInquiryTool } from '../annotation/inquiry.js';
import { bimMapFind } from '../properties/map-address-site-data.js';
import { bimDgState } from '../standards/registry.js';
import { bimLsPickStart, bimLsVs, bimLsVsSet } from '../site-analysis/land-shape.js';
import { bimDgRunAll } from '../site-analysis/land-use.js';
import { refreshProps } from '../site-analysis/panel.js';
import { BIM_MAP_ORDER, BIM_MAP_STYLES, bimMapSet, bimMapSettings } from './map-tiles.js';
import { BIM_CTX_KINDS, BIM_CTX_LABEL, bimCtxSet, bimCtxSettings } from './site-context.js';
import { bimCompass, bimCtxCards, bimPlaceFacts } from './site-ui.js';
import { bimCtxFetch } from './surroundings-3d.js';
import { paint } from './terrain-3d.js';
import { bimZoomToSelection } from '../ui/chrome-framing.js';
import { bimWsCur } from '../ui/workspaces.js';

  /* ===== __acad3dV202b: the Site and Map interface (docs/work-orders/v202/SPEC.md B2, WO-15 to WO-19) =====
     The Site bar along the top of the drawing area in the Site workspace, the Data layers dialog, the
     place card a context object opens, and the map controls at the bottom right. Each starts what
     already exists (bimMapFind, bimCtxFetch, bimDgRunAll, bimCutFillMapCommand, the Measure tool,
     bimSetSun, bimMapSet, toggleFlat); none is a new analysis. Kept current by a light timer, as the
     status bar is: the workspace, the selection and the camera change from many places. */
  var A3D_SBR={timer:null,bar:null,ctl:null,card:null,dlg:null,menu:null,cardFor:null,closed:null,last:'',lastCard:'',lastNeedle:null,full:false};
  var BIM_SBR_MENUS={
    analysis:[['contours','Contours'],['slope','Slope'],['aspect','Aspect'],['curvature','Curvature'],['rugged','Ruggedness'],['viewshed','Viewshed'],['cutfill','Cut and fill'],['canopy','Surface and canopy']],
    basemap:null
  };

  /* ---- pure (tests/unit/site-bar.test.mjs) ---- */
  /* the bar and the controls show in the Site workspace; the place card there and in All tools */
  function bimSbrShown(ws){return ws==='site';}
  function bimSbrCardShown(ws){return ws==='site'||ws==='all';}
  /* the yaw (radians) that faces true north, for the project's true north in degrees (bimCompass's inverse) */
  function bimSbrNorthYaw(trueNorth){
    var t=(typeof trueNorth==='number'&&isFinite(trueNorth))?trueNorth:0;
    return -t*Math.PI/180;
  }
  /* one zoom step: in (dir > 0) to 80%, out to 125%, held from 2 m to 200 km */
  function bimSbrZoom(dist,dir){
    var d=(typeof dist==='number'&&isFinite(dist)&&dist>0)?dist:50;
    return Math.max(2,Math.min(200000,dir>0?d*0.8:d*1.25));
  }
  /* the place card for an object: bimPlaceFacts of its context, or null when it is not a context object */
  function bimSbrCardFor(o){
    if(!o||!o.context||typeof o.context!=='object')return null;
    return bimPlaceFacts(o.context,o.name);
  }
  /* the Data layers dialog's footer count */
  function bimSbrPicked(cards){
    var n=0,i;
    for(i=0;i<(cards||[]).length;i++)if(cards[i].on)n++;
    return n+(n===1?' layer selected':' layers selected');
  }
  function bimSbrEsc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function bimSbrBarHtml(st){
    var b=function(act,label,tip,extra){return '<button type="button" class="a3d-sbr-b" data-sbr="'+act+'" title="'+bimSbrEsc(tip)+'"'+(extra||'')+'>'+label+'</button>';};
    return '<div class="a3d-sbr-g a3d-sbr-find"><input type="search" data-sbr-in="find" placeholder="Find a place" title="An address or a place: the site moves there (Nominatim)" value="'+bimSbrEsc(st.find||'')+'">'+
      b('find','Find','Find this place and set the site there')+'</div>'+
      '<div class="a3d-sbr-g">'+b('layers','Data layers','Choose the surroundings to bring in from OpenStreetMap and the elevation services')+
      b('menu:analysis','Site analysis','Contours, slope, aspect, cut and fill',' aria-haspopup="true"')+
      b('measure','Measure','Measure a distance between two points')+'</div>'+
      '<div class="a3d-sbr-g">'+b('menu:sun','Sun and time','The date and time the sun and shadows are drawn for',' aria-haspopup="true"')+
      b('menu:basemap','Basemap','The map under the plan and the ground, and the context edges',' aria-haspopup="true"')+'</div>';
  }
  function bimSbrMenuHtml(kind,st){
    var h='',i,k;
    if(kind==='analysis'){
      for(i=0;i<BIM_SBR_MENUS.analysis.length;i++)h+='<button type="button" data-sbr="an:'+BIM_SBR_MENUS.analysis[i][0]+'">'+BIM_SBR_MENUS.analysis[i][1]+'</button>';
      var vs=bimLsVs();   /* __acad3dV248: the viewshed's eye, target and radius, and its point */
      h+='<div class="a3d-sbr-vs"><label>Eye <input type="number" step="0.1" min="0" max="500" data-sbr-in="vs:eye" value="'+vs.eye+'"> m</label>'+
        '<label>Target <input type="number" step="0.1" min="0" max="500" data-sbr-in="vs:tgt" value="'+vs.tgt+'"> m</label>'+
        '<label>Radius <input type="number" step="10" min="10" max="20000" data-sbr-in="vs:r" value="'+vs.r+'"> m</label>'+
        '<button type="button" data-sbr="vspick" title="Click a point on the plan: the viewshed is seen from there">Viewshed: pick a point</button></div>';
      h+='<label><input type="checkbox" data-sbr="keys"'+(st.full?' checked':'')+'> Keys in full</label>';
    }else if(kind==='sun'){
      h='<label>Date <input type="date" data-sbr-in="date" value="'+bimSbrEsc(st.date)+'"></label>'+
        '<label>Time <input type="time" data-sbr-in="time" value="'+bimSbrEsc(st.time)+'"></label>';
    }else if(kind==='basemap'){
      for(i=0;i<st.styles.length;i++){
        k=st.styles[i];
        h+='<button type="button" data-sbr="map:'+k[0]+'"'+(k[0]===st.style?' class="on" aria-pressed="true"':'')+'>'+bimSbrEsc(k[1])+'</button>';
      }
      h+='<label><input type="checkbox" data-sbr="edges"'+(st.edges?' checked':'')+'> Context edges</label>';
    }
    return h;
  }
  function bimSbrLayersHtml(cards,st){
    var h='<div class="a3d-sbr-dh">Data layers<button type="button" class="a3d-sbr-x" data-sbr="dlg:cancel" title="Close">×</button></div><div class="a3d-sbr-cards">',i,c;
    for(i=0;i<cards.length;i++){
      c=cards[i];
      h+='<label class="a3d-sbr-card'+(c.on?' on':'')+'"><input type="checkbox" data-sbr-kind="'+c.kind+'"'+(c.on?' checked':'')+'>'+
        '<b>'+bimSbrEsc(c.title)+'</b><span>'+bimSbrEsc(c.say)+'</span><small>'+bimSbrEsc(c.source)+
        (c.count!==null?' · '+c.count+' last time':'')+'</small></label>';
    }
    h+='</div><details class="a3d-sbr-more"><summary>More options</summary>'+
      '<label>Radius (m) <input type="number" min="50" max="1000" step="10" data-sbr-opt="radius" value="'+st.radius+'"></label>'+
      '<label>Overpass <input type="text" data-sbr-opt="overpass" spellcheck="false" value="'+bimSbrEsc(st.overpass)+'"></label>'+
      '<label><input type="checkbox" data-sbr-opt="onGround"'+(st.onGround?' checked':'')+'> On the terrain</label></details>'+
      '<div class="a3d-sbr-df"><span data-sbr-count>'+bimSbrPicked(cards)+'</span>'+
      '<button type="button" data-sbr="dlg:cancel">Cancel</button><button type="button" class="pri" data-sbr="dlg:add">Add to project</button></div>';
    return h;
  }
  function bimSbrCardHtml(f){
    var h='<div class="a3d-sbr-ch"><div><b>'+bimSbrEsc(f.title)+'</b><span>'+bimSbrEsc(f.kind)+'</span></div>'+
      '<button type="button" class="a3d-sbr-x" data-sbr="card:close" title="Close">×</button></div><table>',i;
    for(i=0;i<f.rows.length;i++)h+='<tr><th>'+bimSbrEsc(f.rows[i][0])+'</th><td>'+bimSbrEsc(f.rows[i][1])+'</td></tr>';
    h+='</table>'+(f.credit?'<p class="a3d-sbr-cr">'+bimSbrEsc(f.credit)+'</p>':'')+'<div class="a3d-sbr-ca">'+
      (f.osmUrl?'<a href="'+bimSbrEsc(f.osmUrl)+'" target="_blank" rel="noopener">Open in OpenStreetMap</a>':'')+
      '<button type="button" data-sbr="card:zoom">Zoom to</button><button type="button" data-sbr="card:props">All properties</button></div>';
    return h;
  }

  /* ---- the page ---- */
  function bimSbrState(){
    var su=bimSunSettings(),ms=bimMapSettings(),cs=bimCtxSettings(),styles=[['off','Off']],i,k;
    for(i=0;i<BIM_MAP_ORDER.length;i++){k=BIM_MAP_ORDER[i];if(k!=='off'&&BIM_MAP_STYLES[k])styles.push([k,BIM_MAP_STYLES[k].name]);}
    return {date:su.date,time:su.time,style:ms.style,styles:styles,edges:cs.edges,full:A3D_SBR.full};
  }
  function bimSbrMake(vp){
    var bar=document.createElement('div'),ctl=document.createElement('div'),card=document.createElement('div');
    bar.id='a3d-sitebar';bar.className='a3d-sbr';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Site');
    ctl.id='a3d-mapctl';ctl.className='a3d-mapctl';
    ctl.innerHTML='<button type="button" data-sbr="north" title="Face north" aria-label="Face north"><span class="a3d-needle">▲</span><i>N</i></button>'+
      '<button type="button" data-sbr="flat" title="Plan from above, or back to the last 3D view">2D</button>'+
      '<button type="button" data-sbr="zin" title="Zoom in" aria-label="Zoom in">+</button>'+
      '<button type="button" data-sbr="zout" title="Zoom out" aria-label="Zoom out">−</button>';
    card.id='a3d-placecard';card.className='a3d-sbr-pc';card.setAttribute('role','dialog');card.setAttribute('aria-label','Place');
    bar.innerHTML=bimSbrBarHtml({});
    vp.appendChild(bar);vp.appendChild(ctl);vp.appendChild(card);
    [bar,ctl,card].forEach(function(el){el.addEventListener('click',bimSbrClick);});
    bar.addEventListener('keydown',function(ev){
      var t=ev.target;
      if(ev.key==='Enter'&&t&&t.getAttribute&&t.getAttribute('data-sbr-in')==='find'){ev.preventDefault();bimMapFind(t.value);}
    });
    bar.addEventListener('change',bimSbrChange);
    A3D_SBR.bar=bar;A3D_SBR.ctl=ctl;A3D_SBR.card=card;
  }
  function bimSbrMenuClose(){
    if(A3D_SBR.menu&&A3D_SBR.menu.parentNode)A3D_SBR.menu.parentNode.removeChild(A3D_SBR.menu);
    A3D_SBR.menu=null;
  }
  function bimSbrMenuOpen(kind,btn){
    var was=A3D_SBR.menu&&A3D_SBR.menu.getAttribute('data-kind');
    bimSbrMenuClose();
    if(was===kind)return;
    var m=document.createElement('div');
    m.className='a3d-sbr-menu';m.setAttribute('data-kind',kind);m.setAttribute('role','menu');
    m.innerHTML=bimSbrMenuHtml(kind,bimSbrState());
    m.addEventListener('click',bimSbrClick);m.addEventListener('change',bimSbrChange);
    A3D_SBR.bar.parentNode.appendChild(m);
    var br=btn.getBoundingClientRect(),pr=A3D_SBR.bar.parentNode.getBoundingClientRect();
    m.style.left=Math.max(4,Math.min(pr.width-m.offsetWidth-4,br.left-pr.left))+'px';
    m.style.top=(br.bottom-pr.top+4)+'px';
    A3D_SBR.menu=m;
  }
  function bimSbrLayersOpen(){
    bimSbrMenuClose();
    var last=A3D.site&&A3D.site.context&&A3D.site.context.last,st=bimCtxSettings(),d=A3D_SBR.dlg;
    if(!d){
      d=document.createElement('div');d.id='a3d-datalayers';d.className='a3d-sbr-dlg';d.setAttribute('role','dialog');d.setAttribute('aria-label','Data layers');
      d.addEventListener('click',bimSbrClick);
      d.addEventListener('change',function(ev){
        var k=ev.target.getAttribute('data-sbr-kind');
        if(k){ev.target.parentNode.classList.toggle('on',ev.target.checked);
          var n=d.querySelectorAll('[data-sbr-kind]:checked').length,c=d.querySelector('[data-sbr-count]');if(c)c.textContent=n+(n===1?' layer selected':' layers selected');}
      });
      A3D_SBR.bar.parentNode.appendChild(d);A3D_SBR.dlg=d;
    }
    d.innerHTML=bimSbrLayersHtml(bimCtxCards(BIM_CTX_KINDS,BIM_CTX_LABEL,st,last&&last.counts),st);
    d.style.display='flex';
  }
  /* Add to project: the kinds and options as chosen, then Get Context */
  function bimSbrLayersAdd(){
    var d=A3D_SBR.dlg,i,k,el,st=bimCtxSettings(),ok=true,any=false,r,o;
    if(!d)return null;
    for(i=0;i<BIM_CTX_KINDS.length;i++){
      k=BIM_CTX_KINDS[i];el=d.querySelector('[data-sbr-kind="'+k+'"]');
      if(el){if(el.checked)any=true;if(el.checked!==st.kinds[k])ok=bimCtxSet('kind:'+k,el.checked)&&ok;}
    }
    if(!any){a3dToast('Choose at least one layer to add');return null;}
    r=d.querySelector('[data-sbr-opt="radius"]');if(r&&parseFloat(r.value)!==st.radius)ok=bimCtxSet('radius',r.value)&&ok;
    o=d.querySelector('[data-sbr-opt="overpass"]');if(o&&o.value!==st.overpass)ok=bimCtxSet('overpass',o.value)&&ok;
    o=d.querySelector('[data-sbr-opt="onGround"]');if(o&&o.checked!==st.onGround)ok=bimCtxSet('onGround',o.checked)&&ok;
    if(!ok)return null;
    d.style.display='none';
    return bimCtxFetch();
  }
  function bimSbrClick(ev){
    var t=ev.target&&ev.target.closest?ev.target.closest('[data-sbr]'):null;
    if(!t||t.tagName==='INPUT')return;
    var a=t.getAttribute('data-sbr'),c=A3D.cam,o;
    if(a.indexOf('menu:')===0){bimSbrMenuOpen(a.slice(5),t);return;}
    if(a.indexOf('an:')===0){
      bimSbrMenuClose();
      if(a==='an:cutfill')bimCutFillMapCommand();else bimDgRunAll(a.slice(3));
      paint();return;
    }
    if(a.indexOf('map:')===0){bimSbrMenuClose();bimMapSet('style',a.slice(4));paint();return;}
    if(a==='find'){var q=A3D_SBR.bar.querySelector('[data-sbr-in="find"]');bimMapFind(q?q.value:'');return;}
    if(a==='layers'){bimSbrLayersOpen();return;}
    if(a==='measure'){bimSbrMenuClose();startInquiryTool('dist');return;}
    if(a==='vspick'){bimSbrMenuClose();bimLsPickStart();return;}   /* __acad3dV248 */
    if(a==='dlg:cancel'){if(A3D_SBR.dlg)A3D_SBR.dlg.style.display='none';return;}
    if(a==='dlg:add'){bimSbrLayersAdd();return;}
    if(a==='north'){c.yaw=bimSbrNorthYaw(bimTrueNorthDeg());paint();bimSbrDraw();return;}
    if(a==='flat'){toggleFlat();bimSbrDraw();return;}
    if(a==='zin'||a==='zout'){c.dist=bimSbrZoom(c.dist,a==='zin'?1:-1);paint();return;}
    if(a==='card:close'){A3D_SBR.closed=A3D_SBR.cardFor;bimSbrDraw();return;}
    if(a==='card:zoom'){bimZoomToSelection();return;}
    if(a==='card:props'){A3D_SBR.closed=A3D_SBR.cardFor;bimSbrDraw();refreshProps();
      o=document.getElementById('a3d-propsbody');if(o&&o.scrollIntoView)o.scrollIntoView({block:'nearest'});return;}
  }
  function bimSbrChange(ev){
    var t=ev.target,a=t.getAttribute('data-sbr'),i=t.getAttribute('data-sbr-in');
    if(a==='edges'){bimCtxSet('edges',t.checked);paint();return;}
    if(a==='keys'){A3D_SBR.full=!!t.checked;paint();return;}
    if(i==='date'||i==='time'){bimSetSun(i,t.value);paint();}
    if(i&&i.indexOf('vs:')===0){if(bimLsVsSet(i.slice(3),t.value)&&bimDgState().runs.viewshed)bimDgRunAll('viewshed');paint();}   /* __acad3dV248 */
  }
  /* the Views key folds to its titles in the Site workspace unless Keys in full is ticked */
  function bimSbrKeysFolded(){
    try{return bimSbrShown(bimWsCur())&&!A3D_SBR.full;}catch(e){return false;}
  }
  function bimSbrDraw(){
    var vp=document.querySelector('#acad3d .a3d-vp'),ws,on,sel,o,f,h,cp;
    if(!vp)return false;
    if(!A3D_SBR.bar||!vp.contains(A3D_SBR.bar))bimSbrMake(vp);
    ws=bimWsCur();on=bimSbrShown(ws);
    A3D_SBR.bar.style.display=on?'':'none';A3D_SBR.ctl.style.display=on?'':'none';
    if(!on){bimSbrMenuClose();if(A3D_SBR.dlg)A3D_SBR.dlg.style.display='none';}
    if(on){
      cp=bimCompass(A3D.cam.yaw,bimTrueNorthDeg());
      if(cp&&cp.needle!==A3D_SBR.lastNeedle){
        var nd=A3D_SBR.ctl.querySelector('.a3d-needle');if(nd)nd.style.transform='rotate('+cp.needle.toFixed(1)+'deg)';
        A3D_SBR.ctl.firstChild.title='Face north (facing '+cp.letter+')';A3D_SBR.lastNeedle=cp.needle;
      }
      var fl=A3D_SBR.ctl.querySelector('[data-sbr="flat"]');if(fl){h=A3D.flat?'3D':'2D';if(fl.textContent!==h)fl.textContent=h;}
    }
    /* the place card: one context object selected, not closed for it */
    sel=(A3D.selSet&&A3D.selSet.length>1)?null:A3D.sel;
    o=sel?objById(sel):null;
    f=(bimSbrCardShown(ws)&&o&&A3D_SBR.closed!==o.id)?bimSbrCardFor(o):null;
    if(!o||o.id!==A3D_SBR.closed)A3D_SBR.closed=null;
    A3D_SBR.cardFor=f?o.id:null;
    h=f?bimSbrCardHtml(f):'';
    if(h!==A3D_SBR.lastCard){A3D_SBR.card.innerHTML=h;A3D_SBR.lastCard=h;}
    A3D_SBR.card.style.display=f?'':'none';
    return true;
  }
  function bimSbrStart(){
    if(A3D_SBR.timer)return;
    A3D_SBR.timer=setInterval(function(){if(!document.hidden)bimSbrDraw();},500);
    document.addEventListener('click',function(ev){
      if(A3D_SBR.menu&&!A3D_SBR.menu.contains(ev.target)&&!(ev.target.closest&&ev.target.closest('[data-sbr^="menu:"]')))bimSbrMenuClose();
    },true);
    bimSbrDraw();
  }
export { bimSbrDraw, bimSbrKeysFolded, bimSbrNorthYaw, bimSbrStart };
