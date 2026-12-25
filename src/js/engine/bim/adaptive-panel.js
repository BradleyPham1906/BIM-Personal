import { A3D } from '../core/state.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimEnsureBuildings } from './building-site-hierarchy.js';
import { bimIsProperty } from '../site/property.js';
import { bimRectTopology, bimRedim } from './layout-redim.js';
import { BIM_GROW_COL, BIM_GROW_CORE, BIM_GROW_OUT } from './layout-grow.js';
import { bimPgRender } from './program-panel.js';
import { bimLyDraw, bimLyPlace } from './program-layout-panel.js';
import { bimEsc } from '../layers/layer-manager.js';
import { saveSoon } from '../core/objects-save.js';
import {
  bimAdAlternatives, bimAdBands, bimAdEvaluate, bimAdGrid, bimAdPlates, bimAdScreen
} from './adaptive-plan.js';

  /* __acad3dV355-358. Preview and compare without creating geometry. Only a choice or
     a successful release reconciles generated rooms. */
  function bimAdMethods(key){
    return '<label>REL scale <select data-ad-method>'+['muther','aldep','corelap'].map(function(k){
      return '<option value="'+k+'"'+(k===key?' selected':'')+'>'+(k==='muther'?'Muther':k.toUpperCase())+'</option>';
    }).join('')+'</select></label>';
  }
  function bimAdScore(p){
    var m=p.metrics;
    return '<b>'+p.ctx.method.toUpperCase()+' score '+m.score+'</b> &nbsp; Required '+m.met+'/'+m.required+
      ' &nbsp; Forbidden '+m.forbidden+' &nbsp; Worst area error '+(100*m.maxAreaError).toFixed(1)+'%';
  }
  function bimAdSummary(p){
    var h='<div class="a3d-ly-s" data-ly="score">'+bimAdScore(p)+'<br>'+p.length.toFixed(2)+' × '+p.height.toFixed(2)+' m';
    if(p.floors){
      if(p.floors.length>1)h+=' · Vertical cost '+p.cost;
      p.floors.forEach(function(f){
        var m=f.measure;
        h+='<br><b>'+bimEsc(f.name)+'</b> · '+f.cell.toFixed(3)+' m cells · '+m.met+'/'+m.required+' links ('+
          Math.round(m.weighted*100)+'% weighted) · '+(m.spare*f.cell*f.cell).toFixed(1)+' m² spare'+
          (m.noWindow.length?' · Short of window edges: '+m.noWindow.map(function(i){return bimEsc(p.ctx.ids[f.index[i]]);}).join(', '):'')+
          '<br>'+f.index.map(function(i){return bimEsc(p.ctx.ids[i]);}).join(', ')+bimAdScreenHtml(f.screen);
      });
    }
    return h+'</div>';
  }
  function bimAdScreenHtml(s){
    return '<div class="ad-note">Deepest cell '+s.depth.maxDepth.toFixed(1)+' m · '+Math.round(100*s.depth.deepShare)+'% beyond TAMU guidance. '+
      (s.span?'':'Core span unknown. ')+s.findings.map(function(a){
        return (a.ok?'Pass · ':'Review · ')+bimEsc(a.check)+(typeof a.value==='number'?' '+a.value.toFixed(2)+' m (guide '+a.limit.toFixed(2)+' m)':'');
      }).join(' / ')+'</div>';
  }
  function bimAdPanel(p){
    if(!p.ctx||p.error&&!p.source)return '';
    var b=bimEnsureBuildings().filter(function(v){return v.id===p.bid;})[0];
    var list=A3D.objs.filter(function(o){return !o.gen&&(bimIsProperty(o)||o.t==='room'||(o.bim||{}).type==='floor'||
      (o.pts&&o.pts.length>=3&&o.closed)||o.massing);});
    return '<section class="ad-box"><div class="ad-line">'+bimAdMethods(p.ctx.method)+
      '<label>Boundary <select data-ad-source><option value="">Two bands</option>'+
      list.map(function(o){return '<option value="'+bimEsc(o.id)+'"'+(o.id===p.source?' selected':'')+'>'+bimEsc(o.name||o.id)+'</option>';}).join('')+
      '<option value="stack"'+(p.source==='stack'?' selected':'')+'>Stack by floor plates</option></select></label>'+
      '<label><input type="checkbox" data-ad-fill'+(p.fill?' checked':'')+'> Fill spare</label><button data-ad="solve">Preview</button></div>'+
      '<div class="ad-line"><label>Options <input type="number" min="1" max="40" value="8" data-ad-count></label>'+
      '<button data-ad="compare">Alternatives</button><button data-ad="fresh">Fresh bands</button>'+
      (p.floors&&p.floors.length>1?'<label>Show <select data-ad-floor>'+p.floors.map(function(f,i){return '<option value="'+i+'">'+bimEsc(f.name)+'</option>';}).join('')+'</select></label>':'')+'</div>'+
      '<details><summary>Existing building and conversion checks</summary><div class="ad-fields">'+
      '<label>Zoning eligibility<select data-ad-zone><option value="">Unknown</option><option value="yes"'+(b.zoningEligible===true?' selected':'')+'>Eligible</option><option value="no"'+(b.zoningEligible===false?' selected':'')+'>Ineligible</option></select></label>'+
      '<label>NYC unit width (m)<input data-unit="unitWidth" type="number" min="0" step="any" value="'+(+b.unitWidth||'')+'"></label>'+
      '<label>Depth (m)<input data-unit="unitDepth" type="number" min="0" step="any" value="'+(+b.unitDepth||'')+'"></label></div>'+
      '<button data-ad="screen">Check selected boundary</button><div class="ad-note">TAMU 2374 guidance. Enter the average width and depth only for multi-unit NYC conversions under ZR 15-112(c).</div></details>'+
      '<div class="ad-note">Drag the lower-right corner to resize. Release to apply. A grid uses the model outline and reserves columns, stairs and rooms named Core or Shaft.</div>'+
      '<div data-ad-status role="status"></div><div data-ad-results></div></section>';
  }
  function bimAdHandle(cv,p,ox,oy,s){
    var g=cv.getContext('2d'),x=ox+p.length*s,y=oy+p.height*s;
    cv.adView={ox:ox,oy:oy,s:s,x:x,y:y};
    if(p.floors&&p.floors.length>1)return;
    g.strokeStyle='#22746d';g.lineWidth=1.5;g.strokeRect(ox,oy,p.length*s,p.height*s);
    g.fillStyle='#075f58';g.fillRect(x-7,y-7,14,14);
  }
  function bimAdDraw(cv,p,view,index,mini){
    var g=cv.getContext('2d'),W=cv.width,H=cv.height,margin=mini?3:18;
    var f=p.floors&&p.floors[index||0],w=f?f.grid.X*f.cell:p.length,h=f?f.grid.Y*f.cell:p.height;
    var s=view?view.s:Math.min((W-2*margin)/w,(H-2*margin)/h),ox=view?view.ox:(W-w*s)/2,oy=view?view.oy:(H-h*s)/2;
    var labels=Object.create(null),colors=['#bddcd6','#b6d2ed','#f7d4a3','#dbcfed','#e9bec3','#c3dfae'];
    g.fillStyle='#f7fafb';g.fillRect(0,0,W,H);
    if(f){
      f.state.g.forEach(function(v,i){
        var size=f.cell*s;
        if(v===BIM_GROW_OUT)return;
        g.fillStyle=v===BIM_GROW_CORE?'#485966':v===BIM_GROW_COL?'#161e25':'#eadfc9';
        g.fillRect(ox+i%f.grid.X*size,oy+Math.floor(i/f.grid.X)*size,size+0.4,size+0.4);
      });
    }
    p.rects.forEach(function(r){
      if(f&&r.level!==f.level)return;
      var x=ox+(r.x+(f?p.offset[0]-f.x:0))*s,y=oy+(r.y+(f?p.offset[1]-f.y:0))*s;
      g.fillStyle=colors[p.ctx.ids.indexOf(r.id)%colors.length];g.fillRect(x,y,r.w*s,r.h*s);
      g.lineWidth=mini?0.5:1;g.strokeStyle='#57717b';g.strokeRect(x,y,r.w*s,r.h*s);
      if(!labels[r.id]||labels[r.id].area<r.w*r.h)labels[r.id]={x:x+r.w*s/2,y:y+r.h*s/2,width:r.w*s,area:r.w*r.h};
    });
    if(!mini){
      g.font='12px sans-serif';g.textAlign='center';g.fillStyle='#203541';
      Object.keys(labels).forEach(function(name){var r=labels[name];g.fillText(name,r.x,r.y+4,Math.max(1,r.width-4));});
      bimAdHandle(cv,p,ox,oy,s);
    }
    return p.rects.length;
  }
  function bimAdResize(p,topo,w,h){
    if(p.floors)return bimAdGrid(p.ctx,p.source,p.seed,p.fill,[w,h],p);
    var areas=p.rects.map(function(r){return p.ctx.targets[p.ctx.ids.indexOf(r.id)];});
    var res=bimRedim(p.rects,topo,w,h,areas,{});
    if(res.error)return res;
    return bimAdEvaluate(p.ctx,{adaptive:true,length:w,height:h,rects:res.rects});
  }
  function bimAdWire(d,p){
    function q(s){return d.querySelector(s);}
    var cv=q('[data-lycv]'),status=q('[data-ad-status]'),results=q('[data-ad-results]'),floor=q('[data-ad-floor]');
    if(!status)return;
    var c=p.ctx,drag=null,raf=0;
    function say(msg){status.textContent=msg;}
    function apply(candidate){
      var result=bimLyPlace(p.bid,candidate);
      if(result.error)say(result.error);
      else bimPgRender();
    }
    function show(options){
      if(options.error){say(options.error);return;}
      var items=options.items,front=options.front;
      say(items.length+' distinct · '+front.length+' Pareto optimal in this set. Use applies an option to the model.');
      results.innerHTML='<table><thead><tr><th>Plan</th><th>Score</th><th>Met</th><th>Forbidden</th><th>Error</th><th>Apply</th></tr></thead><tbody>'+
        items.map(function(v,i){
          var m=v.metrics;
          return '<tr><td><canvas width="112" height="60"></canvas></td><td>'+m.score+'</td><td>'+m.met+'/'+m.required+'</td><td>'+
            m.forbidden+'</td><td>'+(m.maxAreaError*100).toFixed(1)+'%</td><td><button data-use="'+i+'">Use '+(v.seed||i+1)+'</button>'+
            (front.indexOf(i)>=0?'<div>Pareto</div>':'')+'</td></tr>';
        }).join('')+'</tbody></table>';
      Array.prototype.forEach.call(results.querySelectorAll('canvas'),function(t,i){bimAdDraw(t,items[i],null,0,true);});
      results.onclick=function(e){
        var i=e.target.getAttribute('data-use');
        if(i!==null)apply(items[+i]);
      };
    }
    function generate(action){
      var source=q('[data-ad-source]').value,fill=q('[data-ad-fill]').checked,n=+q('[data-ad-count]').value,choice;
      results.innerHTML='';
      if(action==='screen'){
        var plates=bimAdPlates(c,source),b=bimEnsureBuildings().filter(function(item){return item.id===p.bid;})[0];
        if(plates.error){say(plates.error);return;}
        var zone=q('[data-ad-zone]').value;
        pushUndo();
        if(zone)b.zoningEligible=zone==='yes';else delete b.zoningEligible;
        Array.prototype.forEach.call(d.querySelectorAll('[data-unit]'),function(el){
          var name=el.getAttribute('data-unit');
          if(+el.value>0)b[name]=+el.value;else delete b[name];
        });
        saveSoon();say('Existing building checks');
        results.innerHTML=plates.map(function(f){
          var check=bimAdScreen(f,b);
          return '<b>'+bimEsc(f.name)+'</b>'+bimAdScreenHtml(check);
        }).join('');
        return;
      }
      if(action==='compare'){
        if(!(n>=1&&n<=40&&n%1===0)){say('Choose 1 to 40 options.');return;}
        show(bimAdAlternatives(c,n,source,fill));return;
      }
      choice=action!=='fresh'&&source?bimAdGrid(c,source,undefined,fill):bimAdBands(c);
      if(choice.error){say(choice.error);return;}
      show({items:[choice],front:[0]});
      if(choice.floors)results.insertAdjacentHTML('beforeend',bimAdSummary(choice));
    }
    Array.prototype.forEach.call(d.querySelectorAll('[data-ad]'),function(btn){
      btn.onclick=function(){generate(btn.getAttribute('data-ad'));};
    });
    if(!cv)return;
    if(floor)floor.onchange=function(){bimAdDraw(cv,p,null,+floor.value);};
    if(floor)return;
    function point(e){
      var r=cv.getBoundingClientRect();
      return [(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height];
    }
    function preview(){
      raf=0;
      if(!drag)return;
      var t=drag.candidate=bimAdResize(p,drag.topo,drag.w,drag.h);
      if(t.error){say(t.error+'. Try Fresh bands or another boundary.');return;}
      bimAdDraw(cv,t,drag.view);
      say(t.length.toFixed(2)+' × '+t.height.toFixed(2)+' m · '+(t.floors?(t.repaired?'Repaired':'Regenerated'):'Arrangement kept'));
    }
    cv.onpointerdown=function(e){
      var a=point(e),v=cv.adView;
      if(!v||Math.abs(a[0]-v.x)>16||Math.abs(a[1]-v.y)>16)return;
      if(!p.floors&&p.rects.length>40){say('Live resizing supports up to 40 rooms. Use a grid for larger plans.');return;}
      drag={view:v,start:a,topo:p.floors?null:bimRectTopology(p.rects),id:e.pointerId};
      cv.setPointerCapture(e.pointerId);e.preventDefault();
    };
    cv.onpointermove=function(e){
      var a=point(e),v=cv.adView;
      if(!drag){cv.style.cursor=v&&Math.abs(a[0]-v.x)<16&&Math.abs(a[1]-v.y)<16?'nwse-resize':'default';return;}
      if(drag.id!==e.pointerId)return;
      drag.w=Math.max(0.1,p.length+(a[0]-drag.start[0])/drag.view.s);
      drag.h=Math.max(0.1,p.height+(a[1]-drag.start[1])/drag.view.s);
      if(!raf)raf=requestAnimationFrame(preview);
    };
    cv.onpointerup=function(e){
      if(!drag||drag.id!==e.pointerId)return;
      if(raf){cancelAnimationFrame(raf);preview();}
      var candidate=drag.candidate;drag=null;
      if(candidate&&!candidate.error)apply(candidate);
      else bimLyDraw();
    };
    cv.onpointercancel=function(){drag=null;if(raf)cancelAnimationFrame(raf);raf=0;bimLyDraw();};
  }
export { bimAdDraw, bimAdHandle, bimAdMethods, bimAdPanel, bimAdScore, bimAdSummary, bimAdWire };
