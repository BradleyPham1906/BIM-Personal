

  /* ================= __acad3dV230: The model graph, the pure part =================
     docs/research/research-adaptive-layout.md and docs/work-orders/v230/SPEC.md. A graph of nodes (each a registered tool
     or a built-in) checked, ordered and run with longest-list lacing, a node run again only when its inputs change; the
     expression node's own safe language. Each function is a work order, added below as it is built; none uses another
     file's names. */

  function bimMgOrder(g){
    var deg=Object.create(null),next=Object.create(null),q=[];
    g.nodes.forEach(function(n){deg[n.id]=0;next[n.id]=[];});
    g.links.forEach(function(l){deg[l.to]++;next[l.from].push(l.to);});
    g.nodes.forEach(function(n){if(!deg[n.id])q.push(n.id);});
    for(var i=0;i<q.length;i++)next[q[i]].forEach(function(k){if(!--deg[k])q.push(k);});
    return q.length===g.nodes.length?q:null;
  }
  function bimMgWouldCycle(g,from,to){
    var seen=Object.create(null),q=[to];
    seen[to]=true;
    for(var i=0;i<q.length;i++){
      if(q[i]===from)return true;
      g.links.forEach(function(l){if(l.from===q[i]&&!seen[l.to]){seen[l.to]=true;q.push(l.to);}});
    }
    return false;
  }
  function bimMgCheck(g,types){
    var ids=Object.create(null),wired=Object.create(null),i,n,l,key;
    if(!g||g.format!=='model-graph'||g.version!==1)return {error:'not a model graph'};
    if(!Array.isArray(g.nodes)||!Array.isArray(g.links))return {error:'nodes and links are lists'};
    function has(list,k){return list.some(function(p){return p.key===k;});}
    for(i=0;i<g.nodes.length;i++){
      n=g.nodes[i];
      if(!n||typeof n.id!=='string'||!/^[a-z][a-z0-9_-]{0,31}$/i.test(n.id))return {error:'bad node id at '+i};
      if(n.id in ids)return {error:'duplicate node id '+n.id};
      if(!Object.prototype.hasOwnProperty.call(types,n.type))return {error:'unknown type '+n.type+' at '+n.id};
      ids[n.id]=n.type;
    }
    for(i=0;i<g.links.length;i++){
      l=g.links[i];
      if(!l||!(l.from in ids)||!(l.to in ids))return {error:'link '+i+' joins a missing node'};
      if(!has(types[ids[l.from]].outputs,l.out))return {error:'link '+i+': '+ids[l.from]+' has no output '+l.out};
      if(!has(types[ids[l.to]].inputs,l.in))return {error:'link '+i+': '+ids[l.to]+' has no input '+l.in};
      key=l.to+'.'+l.in;
      if(wired[key])return {error:'input '+key+' has two links'};
      wired[key]=true;
    }
    return bimMgOrder(g)?{ok:true}:{error:'the links loop'};
  }
  function bimMgDownstream(g,ids){
    var set=Object.create(null);
    ids.forEach(function(k){set[k]=true;});
    return bimMgOrder(g).filter(function(k){
      if(!set[k])return false;
      g.links.forEach(function(l){if(l.from===k)set[l.to]=true;});return true;
    });
  }
  function bimMgStamp(v){
    if(Array.isArray(v))return '['+v.map(bimMgStamp).join(',')+']';
    if(v&&typeof v==='object')return '{'+Object.keys(v).sort().filter(function(k){return v[k]!==undefined;}).map(function(k){
      return JSON.stringify(k)+':'+bimMgStamp(v[k]);
    }).join(',')+'}';
    if(typeof v==='number')return isFinite(v)?String(v):'null';
    return typeof v==='string'||typeof v==='boolean'?JSON.stringify(v):'null';
  }
  function bimMgDepth(v){
    var d=0;
    while(Array.isArray(v)){d++;v=v[0];}
    return d;
  }
  var BIM_MG_DEPTH={number:0,text:0,bool:0,choice:0,id:0,point:1,numbers:1,ids:1,texts:1,points:2,any:Infinity};
  function bimMgRunNode(def,vals,budget){
    var count=0,out={},listed=def.inputs.filter(function(p){
      var d=Object.prototype.hasOwnProperty.call(BIM_MG_DEPTH,p.kind)?BIM_MG_DEPTH[p.kind]:0;
      if(bimMgDepth(vals[p.key])<=d)return false;
      count=Math.max(count,vals[p.key].length);return true;
    });
    budget=budget||{n:0,max:10000};
    if(!listed.length){
      if(++budget.n>budget.max)throw Error('too many runs');
      return def.run(vals);
    }
    def.outputs.forEach(function(p){out[p.key]=[];});
    for(var i=0;i<count;i++){
      var copy={};
      Object.keys(vals).forEach(function(k){copy[k]=vals[k];});
      listed.forEach(function(p){var a=vals[p.key];copy[p.key]=a[Math.min(i,a.length-1)];});
      var item=bimMgRunNode(def,copy,budget)||{};
      def.outputs.forEach(function(p){out[p.key].push(item[p.key]);});
    }
    return out;
  }
  function bimMgRun(g,types,cache,dirty){
    var order=bimMgOrder(g),by=Object.create(null),r={out:{},errors:{},ran:[],skipped:[],cache:{}},own=Object.prototype.hasOwnProperty;
    if(!order)return {error:'the links loop'};
    g.nodes.forEach(function(n){by[n.id]=n;});
    order.forEach(function(id){
      var node=by[id],def=types[node.type],v=node.v||{},vals={},prev=cache&&own.call(cache,id)&&cache[id];
      def.inputs.forEach(function(p){vals[p.key]=own.call(v,p.key)?v[p.key]:p.default;});
      g.links.forEach(function(l){
        if(l.to!==id)return;
        if(own.call(r.errors,l.from))r.errors[id]='upstream';
        else vals[l.in]=(r.out[l.from]||{})[l.out];
      });
      if(own.call(r.errors,id))return;
      var stamp=bimMgStamp(vals);
      if(prev&&prev.stamp===stamp&&(dirty||[]).indexOf(id)<0){
        r.cache[id]=prev;r.out[id]=prev.out;r.skipped.push(id);return;
      }
      r.ran.push(id);
      try{
        r.out[id]=bimMgRunNode(def,vals);
        r.cache[id]={stamp:stamp,out:r.out[id]};
      }catch(e){r.errors[id]=e&&e.message||String(e);}
    });
    return r;
  }
  function bimMgExprTokens(src){
    var s=String(src==null?'':src),t=[],i=0,m;
    while(i<s.length){
      if(/\s/.test(s[i])){i++;continue;}
      m=/^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(s.slice(i));
      if(m){
        i+=m[0].length;
        if(/[a-z_]/i.test(s.charAt(i)))return {error:'a unit or name right after a number at '+i};
        t.push({t:'n',v:+m[0]});continue;
      }
      m=/^[a-z_][a-z0-9_]*/i.exec(s.slice(i))||/^(<=|>=|==|!=|[-+*/%^<>(),])/.exec(s.slice(i));
      if(!m)return {error:'unexpected '+s[i]+' at '+i};
      t.push({t:/^[a-z_]/i.test(m[0])?'id':'op',v:m[0]});i+=m[0].length;
    }
    return {tokens:t};
  }
  var BIM_MG_FUNCS={sin:[1,1],cos:[1,1],tan:[1,1],asin:[1,1],acos:[1,1],atan:[1,1],sqrt:[1,1],exp:[1,1],
    ln:[1,1],log:[1,1],abs:[1,1],sign:[1,1],ceil:[1,1],floor:[1,1],int:[1,1],atan2:[2,2],pow:[2,2],
    round:[1,2],min:[1,99],max:[1,99],'if':[3,3]};
  function bimMgExprParse(src,names){
    var tok=bimMgExprTokens(src),t=tok.tokens,i=0;
    if(tok.error)return tok;
    if(!t.length)return {error:'the expression is empty'};
    function take(s){if(t[i]&&t[i].v===s){i++;return true;}return false;}
    function close(){if(!take(')'))throw Error('a ) is missing');}
    function primary(){
      var a=t[i++],v,args=[],bounds,r;
      if(!a)throw Error('the expression ends too soon');
      v=a.v;
      if(a.t==='n')return {num:v};
      if(v==='('){r=cond();close();return r;}
      if(a.t!=='id')throw Error('unexpected '+v);
      if(take('(')){
        if(!Object.prototype.hasOwnProperty.call(BIM_MG_FUNCS,v))throw Error('unknown function '+v);
        bounds=BIM_MG_FUNCS[v];
        do{args.push(cond());}while(take(','));close();
        if(args.length<bounds[0]||args.length>bounds[1])throw Error(v+'() takes '+(bounds[0]===bounds[1]?bounds[0]:bounds.join(' to '))+' values');
        return {fn:v,args:args};
      }
      if(v==='pi')return {num:Math.PI};
      if(names&&names.indexOf(v)<0)throw Error('unknown name '+v);
      return {name:v};
    }
    function unary(){
      if(take('-'))return {op:'neg',a:unary()};
      if(take('+'))return unary();
      var a=primary();return take('^')?{op:'^',a:a,b:unary()}:a;
    }
    function chain(next,ops,once){
      var a=next();
      while(t[i]&&ops.indexOf(t[i].v)>=0){
        a={op:t[i++].v,a:a,b:next()};if(once)break;
      }
      return a;
    }
    function term(){return chain(unary,['*','/','%']);}
    function sum(){return chain(term,['+','-']);}
    function cond(){return chain(sum,['<','<=','>','>=','==','!='],true);}
    try{var ast=cond();return t[i]?{error:'unexpected '+t[i].v}:{ast:ast};}catch(e){return {error:e.message};}
  }
  function bimMgExprEval(ast,vars){
    var E=1e-9,D=Math.PI/180;
    function finite(x,label){if(!isFinite(x))throw Error(label+' does not give a number');return x;}
    function calc(n){
      var a,b,t,f=n.fn,args,s,d,y;
      if(n.num!==undefined)return n.num;
      if(n.name!==undefined){
        if(!Object.prototype.hasOwnProperty.call(vars||{},n.name)||typeof vars[n.name]!=='number'||!isFinite(vars[n.name]))throw Error(n.name+' has no value');
        return vars[n.name];
      }
      if(!f){
        a=calc(n.a);if(n.op==='neg')return -a;
        b=calc(n.b);t=E*Math.max(1,Math.abs(a),Math.abs(b));
        if((n.op==='/'||n.op==='%')&&!b)throw Error('division by zero');
        switch(n.op){
          case '+':return a+b;case '-':return a-b;case '*':return a*b;case '/':return a/b;
          case '%':return a-b*Math.floor(a/b);case '^':return finite(Math.pow(a,b),'^');
          case '<':return +(a<b-t);case '>':return +(a>b+t);case '<=':return +(a<=b+t);case '>=':return +(a>=b-t);
          case '==':return +(Math.abs(a-b)<=t);case '!=':return +(Math.abs(a-b)>t);
        }
      }
      if(f==='if')return calc(n.args[calc(n.args[0])!==0?1:2]);
      args=n.args.map(calc);a=args[0];b=args[1];s=a<0?-1:a>0?1:0;t=E*Math.max(1,Math.abs(a));
      switch(f){
        case 'sin':case 'cos':y=Math[f](a*D);return Math.abs(y)<1e-12?0:y;
        case 'tan':if(Math.abs(Math.cos(a*D))<1e-12)throw Error('tan() of 90 degrees has no value');return Math.tan(a*D);
        case 'asin':case 'acos':if(Math.abs(a)>1+E)throw Error(f+'() takes a value from -1 to 1');return Math[f](Math.max(-1,Math.min(1,a)))/D;
        case 'atan':case 'atan2':return Math[f](a,b)/D;
        case 'sqrt':if(a< -E)throw Error('sqrt() of a negative number has no value');return Math.sqrt(Math.max(a,0));
        case 'pow':return finite(Math.pow(a,b),f);
        case 'exp':return finite(Math.exp(a),f);
        case 'ln':case 'log':if(a<=0)throw Error(f+'() takes a number above zero');return Math.log(a)/(f==='ln'?1:Math.LN10);
        case 'abs':return Math.abs(a);case 'sign':return s;
        case 'ceil':return Math.ceil(a-t);case 'floor':return Math.floor(a+t);
        case 'int':return s*Math.floor(Math.abs(a)+t);
        case 'round':
          if(b!==undefined&&(b<0||b>10||b%1))throw Error('round(x, digits) needs whole digits from 0 to 10');
          d=Math.pow(10,b||0);y=Math.abs(a)*d;return (a<0?-1:1)*Math.floor(y+0.5+E*Math.max(1,y))/d;
        case 'min':case 'max':return Math[f].apply(null,args);
      }
    }
    try{return {value:finite(calc(ast),'the expression')};}catch(e){return {error:e.message};}
  }
export { bimMgCheck, bimMgExprEval, bimMgExprParse, bimMgRun, bimMgStamp, bimMgWouldCycle };
