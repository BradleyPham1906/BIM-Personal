import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimEnsureBuildings } from '../bim/building-site-hierarchy.js';
import { bimAltPareto, bimAltRng } from '../bim/layout-alternatives.js';
import { bimPgBid, bimPgGraphOf, bimPgRender } from '../bim/program-panel.js';
import { saveSoon } from '../core/objects-save.js';
import { bimExpr } from '../bim/usages-live-areas.js';
import { bimDefCheck } from './definitions.js';
import { bimDesignCall, bimDesignRegistry } from './design-tools.js';
import { bimFlowOrder } from './flows.js';

  /* V230. Serializable definitions never own editor positions or evaluation caches.
     A wire maps an argument name to a node id and an optional output path. */
  function bimMgOrder(nodes){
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
  function bimMgRun(nodes,previous,params,refresh){
    var sort=bimMgOrder(nodes),cache={},values={},ran=[],own=Object.prototype.hasOwnProperty;
    if(sort.error)return sort;
    try{
      sort.order.forEach(function(id){
        var n=nodes[id],old=previous&&previous[id],a=JSON.parse(JSON.stringify(n.args||{})),deps=[],result;
        var val=params&&own.call(params,id)?params[id]:n.value;
        Object.keys(n.wires||{}).forEach(function(k){
          var path=n.wires[k].split('.'),src=path.shift(),v=values[src];
          deps.push(cache[src].stamp);
          path.forEach(function(field){
            if(v==null||!own.call(v,field))throw Error(id+' needs '+n.wires[k]);
            v=v[field];
          });
          a[k]=v;
        });
        var key=JSON.stringify([n,val,deps]),dirty=!old||key!==old.key||(refresh&&n.op==='tool');
        if(!dirty){cache[id]=old;values[id]=old.value;return;}
        ran.push(id);
        if(n.op==='value')result=val;
        else if(n.op==='expr'){
          var vars={};
          Object.keys(a).forEach(function(k){vars[k.toLowerCase()]=a[k];});
          var r=bimExpr(n.formula,vars);
          if(r.error)throw Error(id+' '+r.error);
          result=r.value;
        }else if(n.op==='tool'){
          var t=bimDesignRegistry()[n.tool];
          if(!t||t.group!=='read'||n.tool==='toast')throw Error('Use a read-only design tool.');
          var out=bimDesignCall(n.tool,a);
          if(!out.ok)throw Error(id+' '+out.why);
          result=out.result;
        }else throw Error('Unsupported operation '+n.op);
        if(result===undefined||typeof result==='number'&&!isFinite(result))throw Error('Invalid value at '+id);
        var stamp=old?old.stamp:0;
        if(!old||JSON.stringify(result)!==JSON.stringify(old.value))stamp++;
        cache[id]={stamp:stamp,key:key,value:result};
        values[id]=result;
      });
    }catch(e){return {error:e.message};}
    return {cache:cache,values:values,ran:ran};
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
      var r=bimMgRun(nodes,cache,args,false);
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
    check=bimMgOrder(model.nodes);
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
      }else if(n.op==='value')inputs[k]={type:'number',default:n.value,minimum:n.min,maximum:n.max};
      if(n.goal)outputs[k]={type:'number'};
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
      var r=bimMgOrder(next.nodes);
      if(r.error){say(r.error);return;}
      pushUndo();version=record.model=m=next;saveSoon();render();
    }
    function render(){
      root.innerHTML='';
      var line=el('div',root),keys=Object.keys(m.nodes),options=['value','expr'];
      line.className='ad-line';
      selected=keys.indexOf(selected)<0?keys[0]:selected;
      var tools=bimDesignRegistry();
      Object.keys(tools).forEach(function(k){if(tools[k].group==='read'&&k!=='toast')options.push(k);});
      if(!m.foreign){
        var kind=menu(line,options,'expr');
        button(line,'Add node',function(){
          var next=clone(m),i=1,k=kind.value;
          while(next.nodes['n'+i])i++;
          selected='n'+i;
          next.nodes[selected]=k==='value'?{op:k,value:1,min:0,max:10,step:1}:
            k==='expr'?{op:k,formula:'x',wires:{x:keys[0]}}:{op:'tool',tool:k,args:{}};
          commit(next);
        });
        button(line,'Run',function(){render();});
      }else button(line,'Preview script',function(){bimMgPreview(bimMgExport(m),say);});
      var file=el('input',line);file.type='file';file.accept='.json';file.style.maxWidth='140px';
      file.onchange=function(){
        if(!file.files.length)return;
        var reader=new FileReader();
        reader.onload=function(){try{var next=bimMgImport(JSON.parse(reader.result));cache=null;commit(next);}catch(e){say(e.message);}};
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
      var res=m.foreign?{}:bimMgRun(m.nodes,cache,{},true);
      if(res.cache)cache=res.cache;
      say(m.foreign?'BimCraft script · Preview skips model edits. Export to run in BIM.':res.error||res.ran.length+' recalculated · '+keys.length+' nodes');
      var board=el('div',root);board.className='mg-board';
      var svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
      board.appendChild(svg);
      var pos={},cards={},edges=[];
      function paint(){
        var W=520,H=240;
        keys.forEach(function(k){
          var p=pos[k],style=cards[k].style;
          style.left=p[0]+'px';style.top=p[1]+'px';W=Math.max(W,p[0]+178);H=Math.max(H,p[1]+90);
        });
        svg.setAttribute('width',W);svg.setAttribute('height',H);
        edges.forEach(function(edge){
          var a=pos[edge.from],z=pos[edge.to],x=a[0]+158,y=a[1]+34,v=z[1]+34;
          edge.path.setAttribute('d','M'+x+' '+y+' C'+(x+60)+' '+y+' '+(z[0]-60)+' '+v+' '+z[0]+' '+v);
        });
      }
      keys.forEach(function(k,i){
        var n=m.nodes[k],p=m.positions[k]||[10+i%3*180,10+Math.floor(i/3)*90],drag;
        pos[k]=[Math.max(0,+p[0]||0),Math.max(0,+p[1]||0)];
        var card=cards[k]=el('button',board);card.className='mg-card'+(k===selected?' active':'');
        el('b',card,k+' · '+(n.tool||n.type||n.op));
        var txt=res.values?JSON.stringify(res.values[k]):n.formula||JSON.stringify(n.args||{});
        el('span',card,txt.slice(0,75));card.title=txt.slice(0,1000);
        Object.keys(n.wires||{}).forEach(function(key){
          var path=doc.createElementNS(svg.namespaceURI,'path');
          svg.appendChild(path);edges.push({path:path,from:n.wires[key].split('.')[0],to:k});
          el('title',path,n.wires[key]+' → '+k+'.'+key);
        });
        card.onpointerdown=function(e){
          drag=[e.clientX-pos[k][0],e.clientY-pos[k][1]];card.setPointerCapture(e.pointerId);
        };
        card.onpointermove=function(e){
          if(!drag)return;
          pos[k]=[Math.max(0,e.clientX-drag[0]),Math.max(0,e.clientY-drag[1])];paint();
        };
        card.onpointercancel=function(){drag=null;render();};
        card.onpointerup=function(){
          if(!drag)return;
          drag=null;selected=k;
          if(p[0]!==pos[k][0]||p[1]!==pos[k][1]){
            var next=clone(m);next.positions[k]=pos[k];commit(next);
          }else render();
        };
        card.onclick=function(e){if(e.detail===0){selected=k;render();}};
      });
      paint();
      var n=m.nodes[selected],box=el('div',root);box.className='ad-box';
      el('b',box,selected+' · '+(n.tool||n.type||n.op));
      var fields=el('div',box);fields.className='ad-line';
      var inputs={},goal,config;
      if(n.op==='value'){
        ['value','min','max','step'].forEach(function(k){inputs[k]=input(fields,k,n[k]==null?'':n[k]);});
      }else if(n.op==='expr')config=input(fields,'Formula',n.formula,'text');
      else{
        if(n.tool&&tools[n.tool])el('div',fields,'Inputs: '+Object.keys(tools[n.tool].inputSchema.properties).join(', '));
        config=el('textarea',fields);config.value=JSON.stringify(n.args||{});config.title='Constant arguments as JSON';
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
          else v.args=JSON.parse(config.value);
        }
        if(goal)v.goal=goal.value;
        commit(next);
      });
      if(n.tool==='study_plan'&&res.values)button(fields,'Place rooms',function(){
        if(bimPgBid()!==bid||record.model!==version){say('Reopen the graph for the active building.');return;}
        var placed=bimDesignCall('apply_plan',res.values[selected].settings);
        say(placed.ok?'Applied to the model. Open Layout to inspect.':placed.why);
      });
      button(fields,'Remove',function(){
        var next=clone(m);delete next.nodes[selected];delete next.positions[selected];
        Object.keys(next.nodes).forEach(function(k){
          var wires=next.nodes[k].wires||{};
          Object.keys(wires).forEach(function(f){if(wires[f].split('.')[0]===selected)delete wires[f];});
        });commit(next);
      });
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
      if(res.values)el('pre',box,JSON.stringify(res.values[selected],null,2).slice(0,2000));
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
    var msg;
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
export { bimMgRun, bimMgWire };
