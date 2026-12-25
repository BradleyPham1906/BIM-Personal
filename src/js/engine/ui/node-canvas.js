

  /* ================= __acad3dV232: The graph canvas, the pure part =================
     docs/research/research-adaptive-layout.md and docs/work-orders/v232/SPEC.md. Where a node and its ports sit, what a
     pointer is over, a wire's curve, zoom about the pointer and by two fingers, a BimCraft visual script brought in, a
     first layout, snapping. Each function is a work order, added below as it is built; none uses another file's names. */

  var BIM_NC={w:160,head:28,row:44,pad:8,port:22,minScale:0.25,maxScale:4};
  function bimNcBox(pos,def){
    return {x:pos.x,y:pos.y,w:BIM_NC.w,h:BIM_NC.head+Math.max(1,def.inputs.length,def.outputs.length)*BIM_NC.row+BIM_NC.pad};
  }
  function bimNcPort(pos,def,key,side){
    var ports=side==='out'?def.outputs:def.inputs;
    for(var i=0;i<ports.length;i++)if(ports[i].key===key)return [pos.x+(side==='out'?BIM_NC.w:0),pos.y+BIM_NC.head+(i+0.5)*BIM_NC.row];
    return null;
  }
  function bimNcHit(graph,types,layout,view,sx,sy){
    var x=(sx-view.x)/view.scale,y=(sy-view.y)/view.scale,r=BIM_NC.port/view.scale;
    for(var i=graph.nodes.length-1;i>=0;i--){
      var n=graph.nodes[i],def=types[n.type],p=layout[n.id];
      if(!p||!def||!Object.prototype.hasOwnProperty.call(types,n.type))continue;
      for(var j=0;j<2;j++){
        var list=j?def.inputs:def.outputs,side=j?'in':'out';
        for(var k=0;k<list.length;k++){
          var pt=bimNcPort(p,def,list[k].key,side),dx=x-pt[0],dy=y-pt[1];
          if(dx*dx+dy*dy<=r*r)return {node:n.id,port:list[k].key,side:side};
        }
      }
      var box=bimNcBox(p,def);
      if(x>=p.x&&y>=p.y&&x<=p.x+box.w&&y<=p.y+box.h)return {node:n.id};
    }
    return null;
  }
  function bimNcWire(a,b){
    var d=Math.max(40,Math.abs(b[0]-a[0])/2);
    function pair(x,y){return Math.round(x*10)/10+' '+Math.round(y*10)/10;}
    return 'M '+pair(a[0],a[1])+' C '+pair(a[0]+d,a[1])+', '+pair(b[0]-d,b[1])+', '+pair(b[0],b[1]);
  }
  function bimNcZoomAt(view,factor,sx,sy){
    if(!(factor>0))return {x:view.x,y:view.y,scale:view.scale};
    var s=Math.max(BIM_NC.minScale,Math.min(BIM_NC.maxScale,view.scale*factor));
    return {x:sx-(sx-view.x)/view.scale*s,y:sy-(sy-view.y)/view.scale*s,scale:s};
  }
  function bimNcPinch(view,a0,b0,a1,b1){
    function dist(a,b){var x=a[0]-b[0],y=a[1]-b[1];return Math.sqrt(x*x+y*y);}
    var x=(a0[0]+b0[0])/2,y=(a0[1]+b0[1])/2,d=dist(a0,b0),v=bimNcZoomAt(view,d?dist(a1,b1)/d:0,x,y);
    v.x+=(a1[0]+b1[0])/2-x;v.y+=(a1[1]+b1[1])/2-y;return v;
  }
  function bimNcFromBimcraft(g,map){
    if(!g||g.format!=='bimcraft-visual-script'||g.version!==1)return {error:'not a BimCraft visual script, version 1'};
    var graph={format:'model-graph',version:1,nodes:[],links:[]},layout={},unknown=[],own=Object.prototype.hasOwnProperty;
    (g.nodes||[]).forEach(function(n){
      if(!own.call(map,n.type)){if(unknown.indexOf(n.type)<0)unknown.push(n.type);return;}
      var v={};Object.keys(n.v||{}).forEach(function(k){v[k]=n.v[k];});
      graph.nodes.push({id:n.id,type:map[n.type],v:v});layout[n.id]={x:Number(n.x)||0,y:Number(n.y)||0};
    });
    (g.links||[]).forEach(function(l){
      if(own.call(layout,l.from)&&own.call(layout,l.to))graph.links.push({from:l.from,out:l.out,to:l.to,in:l.in});
    });
    return {graph:graph,layout:layout,unknown:unknown};
  }
  function bimNcAutoLayout(graph){
    var depth=Object.create(null),rows={},layout={},changed=true,i=0;
    graph.nodes.forEach(function(n){depth[n.id]=0;});
    while(changed){
      if(++i>graph.nodes.length+1)return {error:'the links loop'};
      changed=false;
      graph.links.forEach(function(l){
        if(depth[l.to]<depth[l.from]+1){depth[l.to]=depth[l.from]+1;changed=true;}
      });
    }
    graph.nodes.forEach(function(n){
      var d=depth[n.id],r=rows[d]||0;
      layout[n.id]={x:d*220,y:r*160};rows[d]=r+1;
    });return layout;
  }
  function bimNcSnap(v,step){return step>0?Math.round(v/step)*step||0:v;}
export {
  bimNcAutoLayout, bimNcBox, bimNcFromBimcraft, bimNcHit, bimNcPinch, bimNcPort, bimNcSnap, bimNcWire,
  bimNcZoomAt
};
