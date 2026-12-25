import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimEnsureBuildings } from '../bim/building-site-hierarchy.js';
import { bimAltPareto, bimAltRng } from '../bim/layout-alternatives.js';
import { bimPgBid, bimPgGraphOf, bimPgRender } from '../bim/program-panel.js';
import { saveSoon } from '../core/objects-save.js';
import {
  bimNcAutoLayout, bimNcBox, bimNcFromBimcraft, bimNcHit, bimNcPinch, bimNcPort, bimNcSnap, bimNcWire,
  bimNcZoomAt
} from '../ui/node-canvas.js';
import { bimDefCheck } from './definitions.js';
import { bimDesignCall, bimDesignLocal, bimDesignRegistry } from './design-tools.js';
import {
  bimMgCheck, bimMgExprEval, bimMgExprParse, bimMgRun, bimMgStamp, bimMgWouldCycle
} from './model-graph.js';
import { bimFlowOrder } from './flows.js';

  /* V230. Serializable definitions never own editor positions or evaluation caches.
     A wire maps an argument name to a node id and an optional output path. */
  function bimStudyOrder(nodes){
    var edges={},ids=Object.keys(nodes),problem;
    if(!ids.length||ids.length>500)return {error:'Use 1 to 500 nodes.'};
    ids.forEach(function(id){
      var n=nodes[id],deps=[];
      if(!/^[a-z][a-z0-9_-]*$/i.test(id)||id in Object.prototype||!n||typeof n.op!=='string'){
        problem='Invalid node '+id;return;
      }
      Object.keys(n.wires||{}).forEach(function(k){
        var w=n.wires[k];
        if(!/^[a-z][a-z0-9_]*$/i.test(k)||k in Object.prototype||typeof w!=='string'){problem='Invalid input '+k;return;}
        var src=w.split('.')[0];
        if(deps.indexOf(src)<0)deps.push(src);
      });
      edges[id]={in:deps};
    });
    return problem?{error:problem}:bimFlowOrder(edges);
  }
  /* Project the editor records onto the typed graph. Each expression has its
     own ports. Nested tool result fields are addressed by their dotted path. */
  function bimStudyCompile(nodes,params){
    var graph={format:'model-graph',version:1,nodes:[],links:[]},types=Object.create(null),own=Object.prototype.hasOwnProperty;
    function kind(s){
      if(!s)return 'any';
      if(s.enum)return 'choice';
      if(s.type==='array')return s.items&&s.items.type==='array'?'points':s.items&&s.items.type==='number'?'numbers':'any';
      return ({string:'text',number:'number',integer:'number',boolean:'bool'})[s.type]||'any';
    }
    Object.keys(nodes).forEach(function(id){
      var n=nodes[id],tool=n.op==='tool'&&bimDesignRegistry()[n.tool],schema=tool?tool.inputSchema.properties:{};
      var inputs=[],outputs=[{key:'value',kind:'any'}],v=JSON.parse(JSON.stringify(n.args||{})),parsed;
      function add(k,type,d){
        if(!inputs.some(function(p){return p.key===k;}))inputs.push({key:k,kind:type,default:d});
      }
      if(n.op==='value'){v.value=params&&own.call(params,id)?params[id]:n.value;add('value','any');}
      if(n.op==='expr'){
        parsed=bimMgExprParse(n.formula);
        var visit=function(a){
          if(!a)return;
          if(a.name)add(a.name,'number');
          visit(a.a);visit(a.b);(a.args||[]).forEach(visit);
        };
        visit(parsed.ast);
      }
      if(n.op==='definition')schema=n.definition.inputs;
      if(n.op==='series'){add('start','number',0);add('step','number',1);add('count','number',5);}
      if(n.op==='watch')add('value','any',null);
      Object.keys(schema).forEach(function(k){add(k,kind(schema[k]),schema[k].default);});
      Object.keys(v).forEach(function(k){add(k,'any');});
      Object.keys(n.wires||{}).forEach(function(k){
        add(k,n.op==='expr'?'number':'any');
        var path=n.wires[k].split('.'),from=path.shift();
        graph.links.push({from:from,out:path.join('.')||'value',to:id,in:k});
      });
      graph.nodes.push({id:id,type:id,v:v});
      types[id]={inputs:inputs,outputs:outputs,run:function(a){
        var result,r,i;
        if(n.op==='value'||n.op==='watch')result=a.value;
        else if(n.op==='expr'){
          r=parsed.error?parsed:bimMgExprEval(parsed.ast,a);
          if(r.error)throw Error(r.error);
          result=r.value;
        }else if(n.op==='series'){
          if(!(a.count>=0&&a.count<=1000&&a.count%1===0))throw Error('Use 0 to 1000 items.');
          result=[];for(i=0;i<a.count;i++)result.push(a.start+i*a.step);
        }else if(n.op==='definition'){
          r=bimDesignLocal(n.definition,a);if(r.error)throw Error(r.error);result=r.values;
        }else if(tool){
          Object.keys(a).forEach(function(k){if(a[k]===undefined)delete a[k];});
          if(tool.group!=='read'||n.tool==='toast'){
            if(!n.manual)throw Error('Use a read-only design tool.');
            result={pending:a};
          }else{
            r=bimDesignCall(n.tool,a);if(!r.ok)throw Error(r.why);result=r.result;
          }
        }else throw Error('Unknown node type');
        var out={value:result};
        outputs.slice(1).forEach(function(p){
          var field=result;
          p.key.split('.').forEach(function(k){field=field!=null&&own.call(field,k)?field[k]:undefined;});
          out[p.key]=field;
        });
        return out;
      }};
    });
    graph.links.forEach(function(l){
      var out=types[l.from].outputs;
      if(!out.some(function(p){return p.key===l.out;}))out.push({key:l.out,kind:'any'});
    });
    return {graph:graph,types:types};
  }
  function bimStudyRun(nodes,previous,params,refresh){
    var order=bimStudyOrder(nodes),dirty=[],values={};
    if(order.error)return order;
    try{
      var plan=bimStudyCompile(nodes,params),check=bimMgCheck(plan.graph,plan.types);
      if(check.error)return check;
      var stamps={};
      order.order.forEach(function(id){
        stamps[id]=bimMgStamp([nodes[id],plan.types[id].outputs]);
        if(!previous||!previous[id]||previous[id].config!==stamps[id]||refresh&&nodes[id].op==='tool')dirty.push(id);
      });
      var r=bimMgRun(plan.graph,plan.types,previous,dirty);
      r.ran.forEach(function(id){if(r.cache[id])r.cache[id].config=stamps[id];});
      Object.keys(r.out).forEach(function(id){values[id]=r.out[id].value;});
      r.values=values;r.plan=plan;
      var first=Object.keys(r.errors)[0];
      if(first)r.error=first+' '+r.errors[first];
      return r;
    }catch(e){return {error:e.message};}
  }
  function bimMgExample(){
    return {nodes:{
      width:{op:'value',value:12,min:6,max:20,step:1},
      depth:{op:'value',value:9,min:5,max:16,step:1},
      area:{op:'expr',formula:'w*d',wires:{w:'width',d:'depth'},goal:'max'},
      perimeter:{op:'expr',formula:'2*(w+d)',wires:{w:'width',d:'depth'},goal:'min'}
    },positions:{width:[12,20],depth:[12,140],area:[300,20],perimeter:[300,140]}};
  }
  /* V231. Each poll considers both neighbours on every stepped axis. Keep the
     full nondominated set even though the first objective directs local search. */
  function bimMgExplore(nodes,count,seed,pattern){
    var keys=Object.keys(nodes),axes=keys.filter(function(k){return nodes[k].op==='value'&&nodes[k].step!=null;});
    var goals=keys.filter(function(k){return ['max','min'].indexOf(nodes[k].goal)>=0;});
    var senses=goals.map(function(k){return nodes[k].goal;}),rand=bimAltRng(seed),seen={},rows=[],cache,steps=[],best;
    if(!axes.length||!goals.length)return {error:'Set a stepped input and a min or max objective.'};
    if(!(count>=1&&count<=500&&count%1===0))return {error:'Choose 1 to 500 samples.'};
    function visit(indices){
      var key=indices.join(','),args={},row={};
      if(seen[key]||rows.length>=count)return;
      seen[key]=true;
      axes.forEach(function(k,i){args[k]=row[k]=nodes[k].min+indices[i]*nodes[k].step;});
      var r=bimStudyRun(nodes,cache,args,false);
      if(r.error)throw Error(r.error);
      cache=r.cache;
      goals.forEach(function(k){
        var v=r.values[k];
        if(typeof v!=='number'||!isFinite(v))throw Error('Choose a numeric objective at '+k);
        row[k]=v;
      });
      rows.push(row);
      var score=row[goals[0]]*(senses[0]==='max'?1:-1);
      if(!best||score>best.score)best={score:score,indices:indices};
    }
    try{
      axes.forEach(function(k){
        var n=nodes[k];
        if(!(typeof n.min==='number'&&typeof n.max==='number'&&n.max>=n.min&&n.step>0&&isFinite((n.max-n.min)/n.step)))throw Error('Check range for '+k);
        steps.push(Math.floor((n.max-n.min)/n.step+1e-9));
      });
      var i,limit=pattern?Math.ceil(count/2):count;
      for(i=0;i<count*8&&rows.length<limit;i++)visit(steps.map(function(m){return Math.floor(rand()*(m+1));}));
      if(pattern){
        var stride=steps.map(function(m){return Math.max(1,Math.floor(m/4));});
        while(rows.length<count){
          var base=best;
          axes.forEach(function(_,j){
            [-1,1].forEach(function(dir){
              var next=base.indices.slice();
              next[j]+=stride[j]*dir;
              if(next[j]>=0&&next[j]<=steps[j])visit(next);
            });
          });
          if(best===base){
            if(Math.max.apply(null,stride)===1)break;
            stride=stride.map(function(v){return Math.max(1,Math.floor(v/2));});
          }
        }
      }
    }catch(e){return {error:e.message};}
    return {axes:axes,goals:goals,rows:rows,front:bimAltPareto(rows,goals,senses)};
  }
  function bimMgImport(d){
    var model={nodes:{},positions:{}},check;
    if(d.format==='bimcraft-visual-script'&&d.version===1){
      d.nodes.forEach(function(n){
        if(!/^[a-z][a-z0-9_-]*$/i.test(n.id)||n.id in model.nodes)throw Error('Invalid node id');
        model.nodes[n.id]={op:'bim',type:n.type,args:n.v||{},wires:{}};
        model.positions[n.id]=[+n.x||0,+n.y||0];
      });
      d.links.forEach(function(l){
        if(!model.nodes[l.to]||l.in in Object.prototype)throw Error('Invalid link');
        model.nodes[l.to].wires[l.in]=l.from+'.'+l.out;
      });
      model.foreign=true;
    }else{
      check=bimDefCheck(d);
      if(check.error||d.body.kind!=='graph'||!d.body.model)throw Error(check.error||'Choose a model graph definition.');
      model=d.body.model;
    }
    check=bimStudyOrder(model.nodes);
    if(check.error)throw Error(check.error);
    if(!model.positions||typeof model.positions!=='object')model.positions={};
    return model;
  }
  function bimMgExport(m){
    var inputs={},outputs={},links=[],nodes=[];
    Object.keys(m.nodes).forEach(function(k){
      var n=m.nodes[k],pos=m.positions[k]||[0,0];
      if(m.foreign){
        nodes.push({id:k,type:n.type,x:pos[0],y:pos[1],v:n.args});
        Object.keys(n.wires).forEach(function(key){
          var p=n.wires[key].split('.');
          links.push({from:p[0],out:p[1],to:k,in:key});
        });
      }else if(n.op==='value')inputs[k]={type:typeof n.value,default:n.value,minimum:n.min,maximum:n.max};
      if(n.goal&&n.goal!=='observe')outputs[k]={type:'number'};
    });
    return m.foreign?{format:'bimcraft-visual-script',version:1,nodes:nodes,links:links}:
      {format:'design-definition',id:'local::model',version:'1.0.0',inputs:inputs,outputs:outputs,body:{kind:'graph',model:m}};
  }
  /* V232. Both views edit the building record. Runtime results stay in this view. */
  function bimMgWire(root,bid){
    var b=bimEnsureBuildings().filter(function(v){return v.id===bid;})[0];
    var record=bimPgGraphOf(b),m=record.model||bimMgExample(),cache,selected,doc=root.ownerDocument;
    function clone(v){return JSON.parse(JSON.stringify(v));}
    function el(tag,parent,txt){
      var e=doc.createElement(tag);
      parent.appendChild(e);
      if(txt!==undefined)e.textContent=txt;
      return e;
    }
    function button(parent,label,fn){
      var e=el('button',parent,label);
      e.onclick=function(){try{fn();}catch(err){say(err.message);}};
      return e;
    }
    function input(parent,label,value,type){
      var e=el('input',el('label',parent,label+' '));
      e.type=type||'number';e.value=value;e.step='any';return e;
    }
    function menu(parent,options,value){
      var s=el('select',parent);
      options.forEach(function(k){el('option',s,k).value=k;});
      if(options.indexOf(value)>=0)s.value=value;return s;
    }
    function say(t){msg.textContent=t;}
    var version=record.model;
    function commit(next){
      var current=bimEnsureBuildings().filter(function(v){return v.id===bid;})[0];
      if(!current||current.progGraph!==record||record.model!==version){
        say('The model changed in another view. Reopen the graph.');return;
      }
      var r=bimStudyOrder(next.nodes);
      if(r.error){say(r.error);return;}
      pushUndo();version=record.model=m=next;saveSoon();render();
    }
    function render(){
      root.innerHTML='';
      var line=el('div',root),keys=Object.keys(m.nodes),options=['number','slider','series','expr','watch'];
      line.className='ad-line';
      selected=keys.indexOf(selected)<0?keys[0]:selected;
      var tools=bimDesignRegistry();
      Object.keys(tools).forEach(function(k){options.push(k);});
      if(!m.foreign){
        var search=input(line,'Search','','text'),kind=menu(line,options,'expr');
        search.oninput=function(){
          var first='';
          Array.prototype.forEach.call(kind.options,function(o){
            o.hidden=o.value.indexOf(search.value.toLowerCase())<0;
            if(!o.hidden&&!first)first=o.value;
          });
          kind.value=first;
        };
        button(line,'Add node',function(){
          var next=clone(m),i=1,k=kind.value;
          if(!k)return;
          i=next.nextId||1;
          while(next.nodes['n'+i])i++;
          next.nextId=i+1;
          selected='n'+i;
          next.nodes[selected]=k==='slider'?{op:'value',value:1,min:0,max:10,step:1}:
            k==='number'?{op:'value',value:1}:k==='series'?{op:k,args:{start:0,step:1,count:5}}:
            k==='watch'?{op:k,wires:{value:keys[0]}}:
            k==='expr'?{op:k,formula:'x',wires:{x:keys[0]}}:{op:'tool',tool:k,args:{},manual:true};
          commit(next);
        });
        button(line,'Run',function(){render();});
      }else{
        button(line,'Preview script',function(){bimMgPreview(bimMgExport(m),say);});
        button(line,'Convert to nodes',function(){
          var data=bimNcFromBimcraft(bimMgExport(m),{number:'value',text:'value',toggle:'value',expression:'expr',series:'series',range:'series',watch:'watch'});
          var next={nodes:{},positions:m.positions};
          data.graph.nodes.forEach(function(node){
            var v=node.v,n={op:node.type,wires:{}};
            if(n.op==='value')n.value=v.value;
            if(n.op==='expr'){n.formula=v.formula||'a+b';n.args={a:v.a||0,b:v.b||0,c:v.c||0};}
            if(n.op==='series')n.args=v.from===undefined?v:{start:v.from,count:v.count,step:v.count>1?(v.to-v.from)/(v.count-1):0};
            next.nodes[node.id]=n;
          });
          data.graph.links.forEach(function(l){next.nodes[l.to].wires[l.in]=l.from;});
          if(data.unknown.length)a3dToast('Kept in BIM only: '+data.unknown.join(', '));
          commit(next);
        });
      }
      var file=el('input',line);file.type='file';file.accept='.json';file.style.maxWidth='140px';
      file.onchange=function(){
        if(!file.files.length)return;
        var reader=new FileReader();
        reader.onload=function(){try{var d=JSON.parse(reader.result),next;
          if(d.format==='design-definition'&&d.body&&d.body.kind==='graph'&&!d.body.model){
            var check=bimDefCheck(d);
            if(check.error)throw Error(check.error);
            next=clone(m);var key='definition';
            while(next.nodes[key])key+='1';
            next.nodes[key]={op:'definition',definition:d,args:{}};selected=key;
          }else next=bimMgImport(d);
          cache=null;commit(next);}catch(e){say(e.message);}};
        reader.readAsText(file.files[0]);
      };
      button(line,'Export',function(){
        var a=doc.createElement('a');a.download='model-graph.json';
        a.href=URL.createObjectURL(new Blob([JSON.stringify(bimMgExport(m),null,2)],{type:'application/json'}));
        a.click();setTimeout(function(){URL.revokeObjectURL(a.href);},1000);
      });
      button(line,'Programme study',function(){
        var model=bimMgExample();
        model.nodes={
          depth:{op:'value',value:6,min:4,max:9,step:0.5},
          corridor:{op:'value',value:1.8,min:1.2,max:2.4,step:0.3},
          plan:{op:'tool',tool:'study_plan',wires:{depth:'depth',corridor:'corridor'}},
          fill:{op:'expr',formula:'x',wires:{x:'plan.fill'},goal:'max'},
          error:{op:'expr',formula:'x',wires:{x:'plan.score.maxAreaError'},goal:'min'}
        };
        model.positions={depth:[4,15],corridor:[4,145],plan:[185,80],fill:[365,15],error:[365,145]};
        cache=null;selected='plan';commit(model);
      });
      button(line,'Example',function(){cache=null;commit(bimMgExample());});
      if(doc===document)button(line,'Pop out',function(){
        var w=window.open('','_blank','width=920,height=780');
        if(!w){say('Allow pop-ups for this app.');return;}
        var wd=w.document;wd.title='Model graph';
        Array.prototype.forEach.call(document.querySelectorAll('style'),function(s){wd.head.appendChild(s.cloneNode(true));});
        wd.body.style.cssText='overflow:auto;background:#222930;color:white;padding:16px;font:14px system-ui';
        var panel=el('div',wd.body);panel.className='ad-box';
        bimMgWire(panel,bid);
        w.addEventListener('pagehide',function(){if(root.isConnected)bimPgRender();});
      });
      msg=el('div',root);msg.setAttribute('role','status');
      var res=m.foreign?{}:bimStudyRun(m.nodes,cache,{},true);
      if(res.cache)cache=res.cache;
      say(m.foreign?'BimCraft script · Preview skips model edits. Export to run in BIM.':res.error||res.ran.length+' recalculated · '+keys.length+' nodes');
      var frame=el('div',root);frame.className='mg-board';
      var board=el('div',frame);board.style.cssText='position:absolute;inset:0;transform-origin:0 0';
      frame.style.touchAction='none';frame.style.overflow='hidden';
      function project(){board.style.transform='translate('+view.x+'px,'+view.y+'px) scale('+view.scale+')';}
      project();
      var svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
      board.appendChild(svg);
      var pos={},cards={},ports=[],edges=[],fingers={},wire,hold,menuNode,plan=res.plan;
      var auto=plan?bimNcAutoLayout(plan.graph):{};
      function point(e){var r=frame.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
      function location(k){return {x:pos[k][0],y:pos[k][1]};}
      function portAt(k,key,side){return bimNcPort(location(k),plan.types[k],key,side);}
      function paint(){
        var W=520,H=240;
        keys.forEach(function(k){
          var p=pos[k],style=cards[k].style;
          style.left=p[0]+'px';style.top=p[1]+'px';W=Math.max(W,p[0]+178);H=Math.max(H,p[1]+cards[k].offsetHeight);
        });
        svg.setAttribute('width',W);svg.setAttribute('height',H);
        ports.forEach(function(p){
          var a=portAt(p.id,p.key,p.side);
          p.el.style.left=(a[0]-9)+'px';p.el.style.top=(a[1]-9)+'px';
        });
        edges.forEach(function(edge){
          var a=plan?portAt(edge.from,edge.out,'out'):[pos[edge.from][0]+160,pos[edge.from][1]+34];
          var z=plan?portAt(edge.to,edge.input,'in'):[pos[edge.to][0],pos[edge.to][1]+34];
          edge.path.setAttribute('d',bimNcWire(a,z));
        });
      }
      function openMenu(k){
        if(menuNode)menuNode.remove();
        menuNode=el('div',root);frame.insertAdjacentElement('afterend',menuNode);
        el('b',menuNode,k+' ');
        button(menuNode,'Rename',function(){
          var name=doc.defaultView.prompt('Node label',m.nodes[k].label||k);
          if(name){var next=clone(m);next.nodes[k].label=name;commit(next);}
        });
        button(menuNode,'Delete',function(){
          selected=k;render();root.querySelector('[data-mg-remove]').click();
        });
        button(menuNode,'Run',function(){selected=k;cache=null;render();});
        button(menuNode,'Open definition',function(){
          selected=k;render();el('pre',root,JSON.stringify(m.nodes[k],null,2));
        });
      }
      keys.forEach(function(k,i){
        var n=m.nodes[k],p=m.positions[k]||(auto[k]?[auto[k].x+20,auto[k].y+20]:[10+i%3*180,10+Math.floor(i/3)*90]),drag;
        pos[k]=[Math.max(0,+p[0]||0),Math.max(0,+p[1]||0)];
        var card=cards[k]=el('button',board);card.className='mg-card'+(k===selected?' active':'');
        el('b',card,(n.label||k)+' · '+(n.tool||n.type||n.op));
        var txt=(res.errors&&res.errors[k])||(res.values&&JSON.stringify(res.values[k]))||n.formula||JSON.stringify(n.args||{});
        el('span',card,txt.slice(0,75));card.title=txt.slice(0,1000);
        if(plan){
          var def=plan.types[k],size=bimNcBox(location(k),def);
          card.style.width=size.w+'px';card.style.height=size.h+'px';
          [def.inputs,def.outputs].forEach(function(list,side){
            list.forEach(function(item){
              var dot=el('button',board),dir=side?'out':'in';
              dot.className='mg-port '+dir;dot.title=k+'.'+item.key;dot.setAttribute('aria-label',dir+' '+dot.title);
              ports.push({id:k,side:dir,key:item.key,el:dot});
              if(side)dot.onpointerdown=function(e){
                e.stopPropagation();frame.setPointerCapture(e.pointerId);
                var path=doc.createElementNS(svg.namespaceURI,'path');svg.appendChild(path);
                wire={id:k,key:item.key,path:path};
              };
            });
          });
        }
        Object.keys(n.wires||{}).forEach(function(key){
          var path=doc.createElementNS(svg.namespaceURI,'path'),bits=n.wires[key].split('.');
          svg.appendChild(path);edges.push({path:path,from:bits.shift(),to:k,out:bits.join('.')||'value',input:key});
          el('title',path,n.wires[key]+' → '+k+'.'+key);
        });
        card.oncontextmenu=function(e){e.preventDefault();openMenu(k);};
        card.onpointerdown=function(e){
          if(e.button!==0)return;
          e.stopPropagation();drag=[e.clientX,e.clientY];card.setPointerCapture(e.pointerId);
          hold=setTimeout(function(){drag=null;openMenu(k);},600);
        };
        card.onpointermove=function(e){
          if(!drag)return;
          var dx=(e.clientX-drag[0])/view.scale,dy=(e.clientY-drag[1])/view.scale;
          if(Math.abs(dx)+Math.abs(dy)<4)return;
          clearTimeout(hold);
          pos[k]=[Math.max(0,bimNcSnap(p[0]+dx,20)),Math.max(0,bimNcSnap(p[1]+dy,20))];paint();
        };
        card.onpointercancel=function(){clearTimeout(hold);drag=null;render();};
        card.onpointerup=function(){
          clearTimeout(hold);if(!drag)return;
          drag=null;selected=k;
          if(p[0]!==pos[k][0]||p[1]!==pos[k][1]){
            var next=clone(m);next.positions[k]=pos[k];commit(next);
          }else render();
        };
        card.onclick=function(e){if(e.detail===0){selected=k;render();}};
      });
      frame.onwheel=function(e){
        e.preventDefault();var a=point(e);view=bimNcZoomAt(view,Math.exp(-e.deltaY*0.001),a[0],a[1]);project();
      };
      frame.onpointerdown=function(e){fingers[e.pointerId]=point(e);frame.setPointerCapture(e.pointerId);};
      frame.onpointermove=function(e){
        var old=fingers[e.pointerId],a=point(e);
        if(wire){
          wire.path.setAttribute('d',bimNcWire(portAt(wire.id,wire.key,'out'),[(a[0]-view.x)/view.scale,(a[1]-view.y)/view.scale]));return;
        }
        if(!old)return;
        var other=Object.keys(fingers).filter(function(id){return +id!==e.pointerId;})[0];
        if(other)view=bimNcPinch(view,old,fingers[other],a,fingers[other]);
        else{view.x+=a[0]-old[0];view.y+=a[1]-old[1];}
        fingers[e.pointerId]=a;project();
      };
      frame.onpointerup=function(e){
        delete fingers[e.pointerId];if(!wire)return;
        var w=wire,layout={},a=point(e);wire=null;w.path.remove();
        keys.forEach(function(k){layout[k]=location(k);});
        var hit=bimNcHit(plan.graph,plan.types,layout,view,a[0],a[1]);
        if(!hit||hit.side!=='in')return;
        if(bimMgWouldCycle(plan.graph,w.id,hit.node)){say('The links loop');a3dToast('The links loop');return;}
        var next=clone(m),target=next.nodes[hit.node];
        if(!target.wires)target.wires={};
        target.wires[hit.port]=w.id+(w.key==='value'?'':'.'+w.key);commit(next);
      };
      frame.onpointercancel=function(){fingers={};if(wire)wire.path.remove();wire=null;};
      paint();
      var n=m.nodes[selected],box=el('div',root);box.className='ad-box';
      el('b',box,selected+' · '+(n.tool||n.type||n.op));
      var fields=el('div',box);fields.className='ad-line';
      var inputs={},goal,config;
      if(n.op==='value'&&typeof n.value==='number'){
        if(n.step>0&&n.max>n.min){
          var slider=input(fields,'Adjust',n.value,'range');
          slider.min=n.min;slider.max=n.max;slider.step=n.step;slider.value=n.value;
          slider.onchange=function(){var next=clone(m);next.nodes[selected].value=+slider.value;commit(next);};
        }
        ['value','min','max','step'].forEach(function(k){inputs[k]=input(fields,k,n[k]==null?'':n[k]);});
      }else if(n.op==='expr')config=input(fields,'Formula',n.formula,'text');
      else{
        if(n.tool&&tools[n.tool])el('div',fields,'Inputs: '+Object.keys(tools[n.tool].inputSchema.properties).join(', '));
        config=el('textarea',fields);config.value=JSON.stringify(n.op==='value'?n.value:n.args||{});config.title='Constant arguments as JSON';
      }
      if(!m.foreign)goal=menu(fields,['observe','min','max'],n.goal);
      button(fields,'Update',function(){
        var next=clone(m),v=next.nodes[selected];
        Object.keys(inputs).forEach(function(k){
          if(inputs[k].value===''){if(k==='value')throw Error('Enter a value.');delete v[k];}
          else v[k]=+inputs[k].value;
        });
        if(config){
          if(n.op==='expr')v.formula=config.value;
          else if(v.op==='value')v.value=JSON.parse(config.value);else v.args=JSON.parse(config.value);
        }
        if(goal)v.goal=goal.value;
        commit(next);
      });
      if(n.manual&&res.values&&res.values[selected]&&res.values[selected].pending)button(fields,'Run edit',function(){
        if(record.model!==version||bimPgBid()!==bid)return say('Reopen the graph.');
        var result=bimDesignCall(n.tool,res.values[selected].pending);
        say(result.ok?JSON.stringify(result.result):result.why);
      });
      if(n.tool==='study_plan'&&res.values&&res.values[selected])button(fields,'Place rooms',function(){
        if(bimPgBid()!==bid||record.model!==version){say('Reopen the graph for the active building.');return;}
        var placed=bimDesignCall('apply_plan',res.values[selected].settings);
        say(placed.ok?'Applied to the model. Open Layout to inspect.':placed.why);
      });
      var removeButton=button(fields,'Remove',function(){
        var next=clone(m);delete next.nodes[selected];delete next.positions[selected];
        Object.keys(next.nodes).forEach(function(k){
          var wires=next.nodes[k].wires||{};
          Object.keys(wires).forEach(function(f){if(wires[f].split('.')[0]===selected)delete wires[f];});
        });commit(next);
      });
      removeButton.setAttribute('data-mg-remove','');
      Object.keys(n.wires||{}).forEach(function(k){
        button(box,n.wires[k]+' → '+k+' ×',function(){var next=clone(m);delete next.nodes[selected].wires[k];commit(next);});
      });
      var wires=el('div',box);wires.className='ad-line';
      var from=menu(wires,keys.filter(function(k){return k!==selected;}));
      var path=input(wires,'Output path',m.foreign?'value':'','text'),port=input(wires,'To input','x','text');
      button(wires,'Connect',function(){
        var next=clone(m),v=next.nodes[selected];
        if(v.op==='value')throw Error('Connect to a formula or tool.');
        if(!/^[a-z][a-z0-9_]*$/i.test(port.value)||port.value in Object.prototype)throw Error('Invalid input name.');
        if(!v.wires)v.wires={};
        v.wires[port.value]=from.value+(path.value?'.'+path.value:'');commit(next);
      });
      if(m.foreign)return;
      if(res.values)el('pre',box,(JSON.stringify(res.values[selected],null,2)||res.errors[selected]||'').slice(0,2000));
      var bar=el('div',root);bar.className='ad-line';
      var count=input(bar,'Samples',48),seed=input(bar,'Seed',1),mode=menu(bar,['Sample','Pattern search']);
      var results=el('div',root);
      button(bar,'Explore',function(){
        var study=bimMgExplore(m.nodes,+count.value,+seed.value,mode.selectedIndex===1);
        if(study.error){say(study.error);return;}
        results.innerHTML='';
        var cols=study.axes.concat(study.goals),rows=study.rows;
        say(rows.length+' unique · '+study.front.length+' Pareto · pattern search follows the first objective');
        var cv=el('canvas',results);cv.width=Math.max(510,cols.length*90);cv.height=184;
        var g=cv.getContext('2d'),ranges=[];
        cols.forEach(function(k,i){
          var vs=rows.map(function(row){return row[k];}),lo=Math.min.apply(null,vs),hi=Math.max.apply(null,vs);
          var x=46+i*(cv.width-92)/Math.max(1,cols.length-1);
          ranges.push([x,lo,hi]);g.textAlign='center';g.fillStyle='#ebf4fa';g.fillText(k,x,13);g.fillText(hi.toFixed(2),x,29);g.fillText(lo.toFixed(2),x,178);
          g.fillRect(x,34,1,128);
        });
        [false,true].forEach(function(front){
          rows.forEach(function(row,i){
            if((study.front.indexOf(i)>=0)!==front)return;
            g.beginPath();g.strokeStyle=front?'#3ce3bc':'rgba(170,190,210,.22)';
            cols.forEach(function(k,j){
              var a=ranges[j];g.lineTo(a[0],162-128*(row[k]-a[1])/(a[2]-a[1]||1));
            });g.stroke();
          });
        });
        var table=el('table',results),head=el('tr',table);
        cols.forEach(function(k){el('th',head,k);});
        study.front.forEach(function(i){
          var tr=el('tr',table);
          cols.forEach(function(k){el('td',tr,Number(rows[i][k].toPrecision(6)));});
          button(el('td',tr),'Use',function(){
            var next=clone(m);study.axes.forEach(function(k){next.nodes[k].value=rows[i][k];});commit(next);
          });
        });
      });
    }
    var msg,view={x:0,y:0,scale:1};
    render();
  }
  function bimMgPreview(graph,say){
    if(!/^https?:$/.test(location.protocol)){say('Serve the app over HTTP to preview BIM scripts.');return;}
    var script=document.createElement('script'),base='./runtime/bimcraft-app/0.13.0/assets/apps/bimcraft/0.13/addons/visual-script/';
    script.type='module';
    script.textContent="import {runGraph,cleanGraph} from '"+base+"graph.js';import {NODE_TYPES} from '"+base+"nodes.js';"+
      "window.dispatchEvent(new CustomEvent('mg-ready',{detail:{runGraph,cleanGraph,NODE_TYPES}}));";
    function ready(e){
      var api=e.detail,types=new Map();
      api.NODE_TYPES.forEach(function(t){types.set(t.type,t);});
      api.runGraph(api.cleanGraph(graph,types),types,{draw:function(){throw Error('Use BIM for model access');}}).then(function(r){
        var rows=[];r.out.forEach(function(v,k){rows.push(k+' '+JSON.stringify(v).slice(0,120));});
        r.errors.forEach(function(v,k){rows.push(k+' '+v);});say(rows.join(' · '));
      }).catch(function(err){say(err.message);});
      script.remove();
    }
    window.addEventListener('mg-ready',ready,{once:true});
    script.onerror=function(){window.removeEventListener('mg-ready',ready);say('BIM script runtime unavailable.');script.remove();};
    document.head.appendChild(script);
  }
export { bimMgWire, bimStudyRun };
