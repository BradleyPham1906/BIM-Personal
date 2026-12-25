import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimEnsureBuildings } from '../bim/building-site-hierarchy.js';
import { bimIntProgOf } from '../bim/interiors-model.js';
import {
  bimCraftSavings, bimFlowDistance, bimGridCentroids, bimQapPairwise, bimRelMatrix, bimRelTcr
} from '../bim/adjacency-score.js';
import { A3D_PG, bimPgBid, bimPgGraphOf, bimPgOpen, bimPgRender } from '../bim/program-panel.js';
import { bimLyBuild, bimLyPlace } from '../bim/program-layout-panel.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimStdResolve } from '../standards/registry.js';
import { bimMassGenerate } from '../site-tools/massing.js';
import { A3D_BCA, bimCraftAppClose, bimCraftAppOpen } from '../bim/bimcraft-app.js';
import { bimSgDerive } from '../bim/split-grammar.js';
import { saveSoon } from '../core/objects-save.js';
import { bimDefCheck, bimDefForm, bimDefFromHeader, bimToolArgs, bimToolCheck } from './definitions.js';
import { bimStudyRun } from './graph-editor.js';
import { bimDsTools } from '../site-tools/design-site.js';
import { bimFlowEval } from './flows.js';
import { bimSdkRun } from './flows-panel.js';

  /* __acad3dV353. The SDK checks origin and command before entering this registry.
     The same-origin BIM frame gets namespaced tools. Imported code only runs on explicit Run. */
  var BIM_DESIGN={tools:null,definition:null,runner:null,mirrored:null,tool:'programme'};
  function bimDesignPanelOpen(tab){A3D_PG.tab=tab;return bimPgOpen();}
  function bimDesignRegistry(){
    if(BIM_DESIGN.tools){
      BIM_DESIGN.tools.bioretention.inputSchema.properties.edition.default=bimStdResolve('water.nys').ed.id.slice(-4);
      return BIM_DESIGN.tools;
    }
    var tools=Object.create(null);
    function add(name,title,group,props,required,run){
      var t={name:name,title:title,description:title,group:group,inputSchema:{type:'object',properties:props,required:required},
        outputSchema:{},run:run},check=bimToolCheck(t);
      if(check.error||tools[name])throw new Error(name+' '+(check.error||'already registered'));
      tools[name]=t;
    }
    function read(fn){
      return function(a){
        var v=fn(a);
        return v&&v.error?{ok:false,why:v.error}:{ok:true,result:v};
      };
    }
    function building(){return bimEnsureBuildings().filter(function(b){return b.id===bimPgBid();})[0];}
    add('snapshot','Copy model fields','read',{fields:{type:'array',items:{type:'string'}}},[],function(a){return bimSdkRun('snapshot',a);});
    add('select','Select an object by ID','edit',{ids:{type:'array',items:{type:'string'}}},[],function(a){return bimSdkRun('select',a);});
    add('toast','Display a message','read',{text:{type:'string'}},[],function(a){return bimSdkRun('toast',a);});
    add('programme','Read the active programme','read',{},[],read(function(){return bimIntProgOf(building());}));
    add('layout','Preview the current layout','read',{},[],read(function(){
      var p=bimLyBuild(bimPgBid());return p.error?p:{rects:p.rects,score:p.metrics};
    }));
    var studyFields={depth:{type:'number',minimum:2,maximum:30,default:6},
      corridor:{type:'number',minimum:0.8,maximum:10,default:1.8},
      order:{type:'string',enum:['programme','corelap','aldep'],default:'corelap'}};
    add('study_plan','Generate a programme option','read',studyFields,[],read(function(a){
      var p=bimLyBuild(bimPgBid(),a);
      return p.error?p:{settings:a,rects:p.rects,score:p.metrics,length:p.length,fill:p.score.fill};
    }));
    add('apply_plan','Apply a programme option','edit',studyFields,[],read(function(a){
      var id=bimPgBid(),p=bimLyBuild(id,a);
      if(p.error)return p;
      p.study=true;
      return bimLyPlace(id,p);
    }));
    add('place_layout','Place the current layout','edit',{},[],read(function(){return bimLyPlace(bimPgBid());}));
    add('split_grammar','Derive facade leaves','read',{rules:{type:'object'},start:{type:'string'},scope:{type:'object'},params:{type:'object'}},
      ['rules','start','scope'],read(function(a){return bimSgDerive(a.rules,a.start,a.scope,a.params,10000);}));
    add('massing','Generate the zoning mass','edit',{},[],read(function(){
      var ids=bimMassGenerate();return ids?{ids:ids}:{error:'Check the site and zoning envelope.'};
    }));
    add('adjacency','Calculate REL and total closeness','read',{scale:{type:'string',enum:['muther','aldep','corelap'],default:'muther'}},[],read(function(a){
      var p=bimIntProgOf(building()),ids=p.items.map(function(x){return x.use;}),M=bimRelMatrix(ids,p.relations);
      return {ids:ids,letters:M,tcr:bimRelTcr(M,a.scale)};
    }));
    add('qap','Improve a department assignment','read',{
      flow:{type:'array',items:{type:'array',items:{type:'number'}}},distances:{type:'array',items:{type:'array',items:{type:'number'}}},
      order:{type:'array',items:{type:'integer'}}},['flow','distances','order'],read(function(a){
        var n=a.order.length;
        if(n>40||a.flow.length!==n||a.distances.length!==n||a.flow.concat(a.distances).some(function(r){return r.length!==n;})||
            a.order.some(function(v,i){return v<0||v>=n||a.order.indexOf(v)!==i;}))return {error:'Use matching square matrices and a permutation of 0 through n-1 (up to 40).'};
        return bimQapPairwise(a.flow,a.distances,a.order);
      }));
    add('craft','Estimate CRAFT swaps','read',{grid:{type:'array',items:{type:'array'}},flow:{type:'array',items:{type:'array',items:{type:'number'}}},
      side:{type:'number',minimum:0.001,default:1}},['grid','flow'],read(function(a){
      if(a.flow.length>100||a.flow.some(function(r){return r.length!==a.flow.length;}))return {error:'Use a square flow matrix with at most 100 departments.'};
      var c=bimGridCentroids(a.grid,a.flow.length,a.side);
      return {distance:bimFlowDistance(c,a.flow),swaps:bimCraftSavings(a.grid,a.flow.length,a.flow,a.side)};
    }));
    bimDsTools(add,read);
    tools.bioretention.inputSchema.properties.edition.default=bimStdResolve('water.nys').ed.id.slice(-4);
    BIM_DESIGN.tools=tools;
    return tools;
  }
  function bimDesignCall(name,args){
    var t=bimDesignRegistry()[name],parsed,out;
    if(!t)return {ok:false,why:'unknown command '+name};
    try{
      parsed=bimToolArgs(t,args);
      if(parsed.errors)return {ok:false,why:parsed.errors.join(', ')};
      out=t.run(parsed.args);
      return JSON.parse(JSON.stringify(out));
    }catch(e){console.warn('[BIM] Design tool failed',name,e);return {ok:false,why:e.message};}
  }
  function bimDesignMirror(frame,attempt){
    if(!frame||frame!==A3D_BCA.frame)return;
    var control=frame.contentWindow.bimcraftControl;
    if(!control||!control.tool){
      if(attempt<120)setTimeout(function(){bimDesignMirror(frame,attempt+1);},250);
      return;
    }
    if(BIM_DESIGN.mirrored===control)return;
    var tools=bimDesignRegistry();
    Object.keys(tools).forEach(function(k){
      var t=tools[k];
      control.tool({name:'design_'+k,group:t.group,title:t.title,description:t.description,inputSchema:t.inputSchema,
        run:function(args){
          var result=bimDesignCall(k,args);
          if(!result.ok)throw new Error(result.why);
          return result.result;
        }});
    });
    BIM_DESIGN.mirrored=control;
  }
  function bimDesignRead(file,text){
    var d,h,check;
    if(/\.py$/i.test(file)){
      h=bimDefFromHeader(text);
      if(h.error)return h;
      d={format:'design-definition',id:'local::script',version:'1.0.0',inputs:h.inputs,order:h.order,outputs:{},body:{kind:'python',source:text}};
    }else{
      try{d=JSON.parse(text);}catch(e){return {error:'Invalid JSON. '+e.message};}
    }
    check=bimDefCheck(d);
    if(check.error)return check;
    if(d.body.kind==='python'&&typeof d.body.source!=='string')return {error:'Missing Python source.'};
    if(d.body.kind==='graph'&&!d.body.nodes&&!d.body.model)return {error:'Missing graph nodes.'};
    if(d.body.kind==='rules'&&(!d.body.rules||!d.body.start))return {error:'Provide rules and a start rule.'};
    return d;
  }
  function bimDesignLocal(d,args){
    var b=d.body,parsed=bimToolArgs({inputSchema:{type:'object',properties:d.inputs,required:Object.keys(d.inputs)}},args);
    if(parsed.errors)return {error:parsed.errors.join(', ')};
    if(b.kind==='rules')return bimSgDerive(b.rules,b.start,b.scope||parsed.args,parsed.args,10000);
    if(b.kind==='graph'){
      if(b.model){
        var result=bimStudyRun(b.model.nodes,null,parsed.args,true);
        return result.error?result:{values:result.values};
      }
      var nodes=JSON.parse(JSON.stringify(b.nodes));
      Object.keys(parsed.args).forEach(function(k){
        if(Object.prototype.hasOwnProperty.call(nodes,k)&&nodes[k].op==='value')nodes[k].value=parsed.args[k];
      });
      return bimFlowEval(nodes);
    }
    return {inputs:parsed.args};
  }
  /* Keep module loading, WASI and its worker inside the already pinned BIM frame.
     This constant bootstrap never interpolates user data into JavaScript. */
  function bimDesignPython(source,inputs,edit,write){
    if(!/^https?:$/.test(location.protocol)){write('Python needs a served project. Open the app over HTTP or HTTPS.');return;}
    if(BIM_DESIGN.runner){write('A Python script is already running.');return;}
    if(!A3D_BCA.frame){bimCraftAppOpen();bimCraftAppClose();}
    var frame=A3D_BCA.frame,tools=bimDesignRegistry(),defs=[],output='',job={host:null},tries=0;
    BIM_DESIGN.runner=job;
    Object.keys(tools).forEach(function(k){if(edit||tools[k].group==='read')defs.push(tools[k]);});
    function finish(msg){
      if(BIM_DESIGN.runner!==job)return;
      if(job.host)job.host.dispose();
      BIM_DESIGN.runner=null;write(msg);
    }
    function start(){
      if(BIM_DESIGN.runner!==job)return;
      if(++tries>150){finish('The BIM Python runtime did not become ready.');return;}
      if(!frame||!A3D_BCA.ready||!frame.contentWindow.bimcraftControl){setTimeout(start,200);return;}
      var doc=frame.contentDocument,script=doc.createElement('script');
      script.type='module';
      script.textContent="import {createPyHost} from './assets/apps/bimcraft/0.13/addons/python/lib/client.js';"+
        "import {makeToolHost} from './assets/apps/bimcraft/0.13/addons/python/lib/bridge.js';"+
        "window.dispatchEvent(new CustomEvent('design-python-ready',{detail:{createPyHost,makeToolHost}}));";
      var runtime=new URL('assets/vendor/cpython-wasi/3.14.7/',doc.baseURI).href;
      var timer=setTimeout(function(){finish('Could not load the BIM Python modules.');},15000);
      frame.contentWindow.addEventListener('design-python-ready',function(ev){
        clearTimeout(timer);
        if(BIM_DESIGN.runner!==job)return;
        try{
          var bridge=ev.detail.makeToolHost({list:function(){return defs;},app:'Design',call:function(k,args){
            if(BIM_DESIGN.runner!==job)throw new Error('Script stopped');
            var r=bimDesignCall(k,args);if(!r.ok)throw new Error(r.why);return r.result;
          }});
          job.host=ev.detail.createPyHost({workerUrl:new URL('assets/apps/bimcraft/0.13/addons/python/lib/worker.js',doc.baseURI).href,
            runtime:{wasm:runtime+'python.wasm',stdlib:runtime+'python-stdlib.zip'},
            onOutput:function(stream,s){output=(output+s).slice(-32000);write(output);},
            handler:bridge.handler});
          job.host.run({app:'Design',tools:bridge.job().tools,source:source,inputs:inputs,timeMs:60000}).then(function(r){
            finish(output+(r.ok?(output?'':'Done'):r.error.message));
          },function(err){finish(err.message);});
        }catch(e){finish(e.message);}
      },{once:true});
      script.onerror=function(){clearTimeout(timer);finish('Could not load the BIM Python modules.');};
      doc.head.appendChild(script);
    }
    write('Starting sealed Python in BIM…');start();
  }
  function bimDesignHtml(){
    var tools=bimDesignRegistry(),def=BIM_DESIGN.definition;
    return '<section class="ad-box"><div class="ad-line"><label>Tool <select data-dt-list>'+
      Object.keys(tools).map(function(k){return '<option value="'+k+'"'+(!def&&k===BIM_DESIGN.tool?' selected':'')+'>'+bimEsc(tools[k].title)+'</option>';}).join('')+
      (def?'<option value="" selected>'+bimEsc(def.id)+'</option>':'')+'</select></label></div>'+
      '<label>Open a definition or Python file <input type="file" accept=".json,.py" data-dt-file></label>'+
      '<div data-dt-form></div><pre data-dt-out role="status"></pre></section>';
  }
  function bimDesignFields(inputs,order){
    return bimDefForm(inputs,order).map(function(f){
      var s=inputs[f.name],key=' data-dt-key="'+bimEsc(f.name)+'"',field,kind=f.control;
      if(s.type==='array'||s.type==='object')field='<textarea'+key+' rows="3" placeholder="JSON '+s.type+'"></textarea>';
      else if(kind==='select')field='<select'+key+'>'+f.choices.map(function(x){
        return '<option'+(x===f.value?' selected':'')+'>'+bimEsc(String(x))+'</option>';
      }).join('')+'</select>';
      else if(kind==='checkbox')field='<input type="checkbox"'+key+(f.value?' checked':'')+'>';
      else field='<input type="'+kind+'"'+key+' step="'+f.step+'"'+(typeof f.min==='number'?' min="'+f.min+'"':'')+
        (typeof f.max==='number'?' max="'+f.max+'"':'')+' value="'+bimEsc(f.value===undefined?'':String(f.value))+'">';
      return '<label>'+bimEsc(f.label)+' '+field+'</label>';
    }).join('');
  }
  function bimDesignWire(d,bid){
    var method=d.querySelector('[data-ad-method]'),list=d.querySelector('[data-dt-list]');
    if(method)method.onchange=function(){
      var b=bimEnsureBuildings().filter(function(v){return v.id===bid;})[0];
      pushUndo();bimPgGraphOf(b).relMethod=method.value;saveSoon();bimPgRender();
    };
    if(!list)return;
    var form=d.querySelector('[data-dt-form]'),out=d.querySelector('[data-dt-out]'),file=d.querySelector('[data-dt-file]');
    function write(msg){out.textContent=msg;}
    function render(){
      var t=bimDesignRegistry()[list.value],def=t?null:BIM_DESIGN.definition;
      var inputs=t?t.inputSchema.properties:def.inputs,py=def&&def.body.kind==='python';
      if(t)BIM_DESIGN.tool=t.name;
      write('');
      form.innerHTML='<h3>'+bimEsc(t?t.name+' · '+t.group:def.id+' · '+def.version)+'</h3><div class="ad-fields">'+
        bimDesignFields(inputs,def&&def.order)+'</div>'+(py?'<label><input data-dt-edit type="checkbox"> Allow this script to edit the model</label>'+
        '<div class="ad-note">Run trusted scripts only. Python can read model data. Each editing call has its own undo.</div>':'')+
        '<button data-dt-run>Run</button>'+(py?' <button data-dt-stop>Stop</button>':'');
      if(py)form.querySelector('[data-dt-stop]').onclick=function(){
        var r=BIM_DESIGN.runner;
        if(r&&r.host)r.host.stop();
        else if(r){BIM_DESIGN.runner=null;write('Stopped');}
      };
      form.querySelector('[data-dt-run]').onclick=function(){
        var args=Object.create(null),r;
        try{
          Array.prototype.forEach.call(form.querySelectorAll('[data-dt-key]'),function(el){
            var key=el.getAttribute('data-dt-key'),type=inputs[key].type;
            if(el.value===''&&el.type!=='checkbox'&&type!=='string')return;
            args[key]=el.type==='checkbox'?el.checked:el.tagName==='TEXTAREA'?JSON.parse(el.value):type==='string'?el.value:+el.value;
          });
          if(def){
            r=bimDesignLocal(def,args);
            if(py&&!r.error){bimDesignPython(def.body.source,r.inputs,form.querySelector('[data-dt-edit]').checked,write);return;}
          }else{
            r=bimDesignCall(t.name,args);r=r.ok?r.result:{error:r.why};
          }
          write(JSON.stringify(r,null,2));
        }catch(e){write(e.message);}
      };
    }
    list.onchange=render;render();
    file.onchange=function(){
      var f=file.files[0],reader=new FileReader();
      if(!f)return;
      reader.onload=function(){
        var def=bimDesignRead(f.name,reader.result);
        if(def.error){write(def.error);return;}
        BIM_DESIGN.definition=def;bimPgRender();
      };
      reader.onerror=function(){write('Cannot read this file.');};
      reader.readAsText(f);
    };
  }
  if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('click',function(ev){
    var button=ev.target.closest&&ev.target.closest('[data-design-open]');
    if(button)bimDesignPanelOpen(button.getAttribute('data-design-open'));
  });
export {
  bimDesignCall, bimDesignHtml, bimDesignLocal, bimDesignMirror, bimDesignPanelOpen, bimDesignRegistry,
  bimDesignWire
};
