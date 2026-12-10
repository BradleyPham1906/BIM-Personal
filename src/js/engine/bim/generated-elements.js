  /* ================= __acad3dV228: Generated elements, the pure part =================
     docs/research/research-algorithmic-design.md and docs/work-orders/v228/SPEC.md. An element a generator makes is keyed
     by how it was made (the generator and its path of rules and semantic indexes), kept in place when the generator runs
     again, and a hand edit stored beside the generator is re-applied, kept dormant or listed. None uses another file's
     names. Audited 2026-12-10: ES5 again (the first pass used Set, includes and Number.isInteger), keys looked up as own
     properties only, the removals in the spec's order, and the whole item copied. */
  function bimGelOwn(o,k){return Object.prototype.hasOwnProperty.call(o,k);}
  function bimGelName(s){return typeof s==='string'&&s.length>0&&!/[|\/:]/.test(s);}
  /* WO-01: the key of a generated element */
  function bimGelKey(gen,path){
    var parts=[],i,e,ix;
    if(!bimGelName(gen))return {error:'bad generator id'};
    if(!path||typeof path.length!=='number'||!path.length)return {error:'empty path'};
    for(i=0;i<path.length;i++){
      e=path[i]||[];
      if(!bimGelName(e[0]))return {error:'bad rule name at '+i};
      ix=e[1];
      if(!((typeof ix==='number'&&ix>=0&&Math.floor(ix)===ix&&isFinite(ix))||bimGelName(ix)))return {error:'bad index at '+i};
      parts.push(e[0]+':'+ix);
    }
    return {key:gen+'|'+parts.join('/')};
  }
  /* WO-02: a key with its counted indexes made '*' */
  function bimGelShape(key){
    var s=String(key),k=s.indexOf('|');
    if(k<0)return s;
    return s.slice(0,k+1)+s.slice(k+1).split('/').map(function(p){
      var c=p.indexOf(':');
      return c<0?p:(/^[0-9]+$/.test(p.slice(c+1))?p.slice(0,c+1)+'*':p);
    }).join('/');
  }
  /* WO-03: this run's items matched with the elements made before: update, create, remove */
  function bimGelReconcile(existing,derived){
    var seen={},have={},rep=[],used={},up=[],cr=[],rm=[],i,e,d;
    existing=existing||[];derived=derived||[];
    for(i=0;i<derived.length;i++){
      d=derived[i];
      if(bimGelOwn(seen,d.key))return {error:'duplicate key '+d.key};
      seen[d.key]=1;
    }
    for(i=0;i<existing.length;i++){
      e=existing[i];
      if(bimGelOwn(have,e.key))rep.push(e.id);else have[e.key]=e;
    }
    for(i=0;i<derived.length;i++){
      d=derived[i];
      if(bimGelOwn(have,d.key)){up.push({id:have[d.key].id,item:d});used[d.key]=1;}
      else cr.push(d);
    }
    for(i=0;i<rep.length;i++)rm.push(rep[i]);
    for(i=0;i<existing.length;i++){
      e=existing[i];
      if(have[e.key]===e&&!bimGelOwn(used,e.key))rm.push(e.id);
    }
    return {update:up,create:cr,remove:rm};
  }
  /* WO-04: the hand edits sorted: apply, dormant (the place is gone for now), listed (the rule is gone) */
  function bimGelOverrides(overrides,keys){
    var K={},S={},ap=[],dm=[],ls=[],i,o;
    keys=keys||[];overrides=overrides||[];
    for(i=0;i<keys.length;i++){K[keys[i]]=1;S[bimGelShape(keys[i])]=1;}
    for(i=0;i<overrides.length;i++){
      o=overrides[i];
      if(bimGelOwn(K,o.key))ap.push(o);
      else if(bimGelOwn(S,bimGelShape(o.key)))dm.push(o);
      else ls.push(o);
    }
    return {apply:ap,dormant:dm,listed:ls};
  }
  /* WO-05: an item with its hand edits applied, and the names of the properties so set */
  function bimGelApply(item,overrides){
    var out={},pr={},ov=[],had={},k,i,o;
    for(k in item)if(bimGelOwn(item,k))out[k]=item[k];
    if(item.props&&typeof item.props==='object')for(k in item.props)if(bimGelOwn(item.props,k))pr[k]=item.props[k];
    overrides=overrides||[];
    for(i=0;i<overrides.length;i++){
      o=overrides[i];
      if(o.key!==item.key)continue;
      pr[o.prop]=o.value;
      if(!bimGelOwn(had,o.prop)){had[o.prop]=1;ov.push(o.prop);}
    }
    out.props=pr;out.ov=ov;
    return out;
  }
export { bimGelApply, bimGelKey, bimGelOverrides, bimGelReconcile };
