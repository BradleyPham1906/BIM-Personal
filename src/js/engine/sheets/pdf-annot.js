/* pdf-annot.js -- __acad3dV430 (docs/work-orders/v430/SPEC.md): what markup-annot.js makes of a markup, written into a PDF with pdf-lib: the annotation with
   its look, its answers and its status as annotations that answer it, and its layer, which another program can turn off. */
var BIM_PN_KEY='BIMSheet';
/* P: pdf-lib; cx: the file's context */
function bimPnWriter(P,cx){
  var layers={},order=[],none=null;
  function val(v){
    var o,k;
    if(v===null||typeof v!=='object'||v instanceof P.PDFObject)return v;
    if(Array.isArray(v))return v.map(val);
    if(v.t!==undefined)return P.PDFHexString.fromText(String(v.t));
    if(v.l!==undefined)return P.PDFString.of(String(v.l).replace(/[\\()]/g,''));
    if(v.d!==undefined)return P.PDFString.of('D:'+String(v.d).slice(0,19).replace(/\D/g,'')+'Z');
    o={};for(k in v)if(v[k]!==undefined)o[k]=val(v[k]);
    return o;
  }
  function reg(d){return cx.register(cx.obj(val(d)));}
  function layer(name){
    if(!layers[name]){layers[name]=reg({Type:'OCG',Name:{t:name}});order.push(layers[name]);}
    return layers[name];
  }
  return {
    /* q: bimAnOf's; o: {rect, look: its appearance's ref, page: its page's ref, layer, op} -> the refs for the page, the markup first */
    put:function(q,o){
      var d={},k,r=o.rect,b=q.box,root,L=[];
      for(k in q.d)d[k]=q.d[k];
      d.Rect=r;d.P=o.page;d.AP={N:o.look};
      if(o.op<1)d.CA=o.op;
      if(o.layer)d.OC=layer(o.layer);
      if(/^(Square|Circle|FreeText)$/.test(d.Subtype))d.RD=[b[0]-r[0],b[1]-r[1],r[2]-b[2],r[3]-b[3]].map(function(v){return Math.max(0,Math.round(v*1000)/1000);});
      if(q.rec){q.rec.r=r.map(function(v){return Math.round(v*1000)/1000;});q.rec.k='#'+q.d.C.map(function(v){return ('0'+Math.round(v*255).toString(16)).slice(-2);}).join('');d[BIM_PN_KEY]={t:JSON.stringify(q.rec)};}
      root=reg(d);
      if(!none)none=cx.register(cx.flateStream('',{Type:'XObject',Subtype:'Form',BBox:[0,0,1,1]}));   /* an answer leaves no mark on the sheet */
      q.thread.forEach(function(a,i){
        var e={Type:'Annot',Subtype:'Text',Rect:[r[0],r[3]-16,r[0]+16,r[3]],F:4,P:o.page,IRT:a.up<0?root:L[a.up],RT:'R',Name:'Comment',Open:false,NM:{t:q.d.NM.t+'/'+(i+1)},T:{t:a.by},Contents:{t:a.s},AP:{N:none}};
        if(a.at)e.M=e.CreationDate={d:a.at};
        if(a.state){e.State={t:a.state};e.StateModel={t:'Review'};}
        if(a.own)e[BIM_PN_KEY]=true;
        L.push(reg(e));
      });
      return [root].concat(L);
    },
    /* a place pressed to go to another page. box: points; to: the page; at: what is shown of it */
    link:function(box,to,at){return reg({Type:'Annot',Subtype:'Link',Rect:box,Border:[0,0,0],F:4,Dest:at?[to,'FitR'].concat(at):[to,'Fit']});},
    /* the layers, once every page is made */
    done:function(catalog){if(order.length)catalog.set(P.PDFName.of('OCProperties'),cx.obj({OCGs:order,D:{Order:order,ON:order}}));}
  };
}
export { bimPnWriter };
