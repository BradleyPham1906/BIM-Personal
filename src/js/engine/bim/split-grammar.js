  /* ================= __acad3dV229: A split grammar for facades, the pure part =================
     docs/research/research-algorithmic-design.md and docs/work-orders/v229/SPEC.md. Rules kept as data: sizes resolved in a
     split (absolute, relative, floating), a repeat to the nearest count, the rules checked before anything runs, and the
     derivation of a rectangle into named leaves with their paths. None uses another file's names. Audited 2026-12-10:
     rewritten to the spec (the first pass walked breadth first, dropped an unknown size, cut no floating part, did not
     use the sizes function in the split and changed the scope it was given). */
  function bimSgOwn(o,k){return !!o&&typeof o==='object'&&Object.prototype.hasOwnProperty.call(o,k);}
  /* WO-01: the sizes resolved, in order; nothing is cut here */
  function bimSgSizes(len,sizes){
    var out=[],abs=0,fsum=0,i,s,v,rest;
    function pos(x){return typeof x==='number'&&x>0?x:0;}
    sizes=sizes||[];
    for(i=0;i<sizes.length;i++){
      s=sizes[i];
      if(typeof s==='number')v=pos(s);
      else if(bimSgOwn(s,'rel'))v=pos(s.rel)*len;
      else if(bimSgOwn(s,'fl')){v=null;fsum+=pos(s.fl);}
      else v=0;
      out.push(v);
      if(v!==null)abs+=v;
    }
    rest=Math.max(0,len-abs);
    for(i=0;i<out.length;i++)if(out[i]===null)out[i]=fsum>0?pos(sizes[i].fl)/fsum*rest:0;
    return out;
  }
  /* WO-02: the parts end to end from 0, each cut to what is left */
  function bimSgSplit(len,sizes){
    var S=bimSgSizes(len,sizes),out=[],at=0,i,z;
    for(i=0;i<S.length;i++){
      z=Math.min(S[i],Math.max(0,len-at));
      if(z<=1e-9)continue;
      out.push({i:i,at:at,size:z});at+=z;
    }
    return out;
  }
  /* WO-03: the nearest count, at least one */
  function bimSgRepeat(len,size){
    if(!(len>0&&size>0))return {n:0,size:0};
    var n=Math.max(1,Math.floor(len/size+0.5+1e-9));
    return {n:n,size:len/n};
  }
  /* WO-04: the rules checked before anything runs */
  function bimSgValidate(rules,start){
    var names=[],i,j,n,r,p,state={},bad=null;
    if(!bimSgOwn(rules,start))return {error:'no start rule '+start};
    for(n in rules)if(bimSgOwn(rules,n))names.push(n);
    names.sort();
    for(i=0;i<names.length;i++){
      n=names[i];r=rules[n];
      if(!r||typeof r!=='object'||(r.op!=='split'&&r.op!=='repeat'&&r.op!=='element'))return {error:'unknown op in '+n};
      if((r.op==='split'||r.op==='repeat')&&r.axis!=='x'&&r.axis!=='y')return {error:'bad axis in '+n};
      if(r.op==='split'&&!(r.parts&&r.parts.length))return {error:'no parts in '+n};
      if(r.op==='element'&&!(typeof r.kind==='string'&&r.kind.length))return {error:'no kind in '+n};
      if(r.op==='split')for(j=0;j<r.parts.length;j++){p=r.parts[j]&&r.parts[j][1];if(!bimSgOwn(rules,p))return {error:'missing rule '+p+' in '+n};}
      if(r.op==='repeat'&&!bimSgOwn(rules,r.rule))return {error:'missing rule '+r.rule+' in '+n};
    }
    function walk(m){
      var R=rules[m],k;
      if(state[m]===1){bad=m;return false;}
      if(state[m]===2)return true;
      state[m]=1;
      if(R.op==='split'){for(k=0;k<R.parts.length;k++)if(!walk(R.parts[k][1]))return false;}
      else if(R.op==='repeat'&&!walk(R.rule))return false;
      state[m]=2;
      return true;
    }
    for(i=0;i<names.length;i++)if(!walk(names[i]))return {error:'cycle at '+bad};
    return {ok:true};
  }
  /* WO-05: a rectangle derived into named leaves, depth first */
  function bimSgDerive(rules,start,scope,params,limit){
    var V=bimSgValidate(rules,start),stack,leaves=[],steps=0,sh,R,i,dim,sz,P,cnt,k,nm,rp,child;
    if(V.error)return {error:V.error};
    limit=limit>0?limit:100000;
    scope=scope||{};params=params||{};
    function num(v){
      if(typeof v==='string')v=bimSgOwn(params,v)?params[v]:null;
      return typeof v==='number'&&isFinite(v)&&v>=0?v:null;
    }
    function size(s){
      var v;
      if(bimSgOwn(s,'rel')){v=num(s.rel);return v===null?null:{rel:v};}
      if(bimSgOwn(s,'fl')){v=num(s.fl);return v===null?null:{fl:v};}
      return num(s);
    }
    function kid(s,rule,path,a,z,ax){
      return ax==='x'?{rule:rule,path:path,x:s.x+a,y:s.y,w:z,h:s.h}:{rule:rule,path:path,x:s.x,y:s.y+a,w:s.w,h:z};
    }
    stack=[{rule:start,path:[[start,0]],x:scope.x||0,y:scope.y||0,w:scope.w||0,h:scope.h||0}];
    while(stack.length){
      sh=stack.pop();steps++;
      if(steps>limit)return {error:'more than '+limit+' shapes'};
      R=rules[sh.rule];
      if(R.op==='element'){leaves.push({rule:sh.rule,kind:R.kind,path:sh.path,x:sh.x,y:sh.y,w:sh.w,h:sh.h});continue;}
      dim=R.axis==='x'?sh.w:sh.h;
      child=[];
      if(R.op==='split'){
        sz=[];
        for(i=0;i<R.parts.length;i++){k=size(R.parts[i][0]);if(k===null)return {error:'bad size in '+sh.rule};sz.push(k);}
        P=bimSgSplit(dim,sz);cnt={};
        for(i=0;i<P.length;i++){
          nm=R.parts[P[i].i][1];
          for(k=0,rp=0;k<P[i].i;k++)if(R.parts[k][1]===nm)rp++;
          child.push(kid(sh,nm,sh.path.concat([[nm,rp]]),P[i].at,P[i].size,R.axis));
        }
      }else{
        k=num(R.size);
        if(!(k>0))return {error:'bad size in '+sh.rule};
        P=bimSgRepeat(dim,k);
        for(i=0;i<P.n;i++)child.push(kid(sh,R.rule,sh.path.concat([[R.rule,i]]),i*P.size,P.size,R.axis));
      }
      for(i=child.length-1;i>=0;i--)stack.push(child[i]);
    }
    return {leaves:leaves,steps:steps};
  }
export { bimSgDerive, bimSgValidate };
