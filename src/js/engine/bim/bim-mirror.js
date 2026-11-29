/* bim-mirror.js -- V319: one left panel and one right panel for both modes. The owner, 2026-11-29, on the BIM mode's
   panels: "The same thing in the normal mode this is duplicate"; "why this is separate from our main app? we also have a
   separate prop right pane too? why cant they merge with us". In the BIM mode the app's own left panel (the rail's BIM tab)
   and right panel carry BimCraft's: its Properties and Project Browser, and its Properties and library (Color, Issues,
   Library, Analysis, Points, Assets, Daylight, Calculations, Energy/Cost, Print stage). A panel of BimCraft's page is
   copied into the app's (its markup, values and states; what it hides stays hidden; a chart's canvas as a picture of it
   repainted every 900 ms, V320), each copy
   remembering its original, and what a person does in the copy is done to the original in BimCraft's page: a click, a value
   typed or chosen, a box ticked, Enter. BimCraft's page redraws its panel; the copy follows (not while a field in it is
   being typed in). BimCraft's own panels are hidden in its page (brand.css html.a3d-embedded). */

var A3D_MIR={list:[]};

/* ---- pure (tests/unit/bim-mirror.test.mjs) ---- */
/* the attributes a copy keeps: not event handlers, not ids (the app's page has its own), the rest as they are */
function bimMirAttrOk(name){var n=String(name).toLowerCase();return n.indexOf('on')!==0&&n!=='id'&&n!=='for'&&n!=='autofocus';}
/* elements that are not copied but held by a stand-in: scripts and styles (nothing), media (a blank box) */
function bimMirKind(tag){
  var t=String(tag).toLowerCase();
  if(t==='script'||t==='style'||t==='link'||t==='template')return 'skip';
  if(t==='canvas'||t==='iframe'||t==='video'||t==='object')return 'media';
  return 'copy';
}

/* ---- the copy ---- */
function bimMirClone(s,win,map,root){
  if(s.nodeType===3)return document.createTextNode(s.nodeValue);
  if(s.nodeType!==1)return document.createComment('');
  var k=bimMirKind(s.tagName),c,i,a,cs=null;
  if(k==='skip'){c=document.createElement('i');c.hidden=true;return c;}
  if(k==='media'&&String(s.tagName).toUpperCase()==='CANVAS'){   /* __acad3dV320: a chart, copied as a picture of it, kept current */
    c=document.createElement('canvas');c.width=s.width||1;c.height=s.height||1;c.className='a3d-mir-canvas';
    var r0=s.getBoundingClientRect();if(r0.width>0){c.style.width=Math.round(r0.width)+'px';c.style.height=Math.round(r0.height)+'px';}
    bimMirPaint(c,s);map.set(c,s);(map.canvases||(map.canvases=[])).push([c,s]);return c;
  }
  if(k==='media'){c=document.createElement('div');c.className='a3d-mir-media';map.set(c,s);return c;}
  if(s!==root&&s.namespaceURI==='http://www.w3.org/1999/xhtml'){try{cs=win.getComputedStyle(s);}catch(e){cs=null;}}
  if(s!==root&&(s.hidden||(cs&&cs.display==='none'))){c=document.createElement('i');c.hidden=true;return c;}
  if(s.namespaceURI==='http://www.w3.org/2000/svg'){c=document.importNode(s,true);map.set(c,s);return c;}
  c=document.createElement(s.tagName.toLowerCase());
  for(i=0;i<s.attributes.length;i++){a=s.attributes[i];if(bimMirAttrOk(a.name)){try{c.setAttribute(a.name,a.value);}catch(eA){}}}
  for(i=0;i<s.childNodes.length;i++)c.appendChild(bimMirClone(s.childNodes[i],win,map,root));
  if(/^(INPUT|TEXTAREA|SELECT)$/.test(s.tagName)){c.value=s.value;if(s.type==='checkbox'||s.type==='radio')c.checked=s.checked;c.disabled=s.disabled;}
  if(s.tagName==='DETAILS')c.open=s.open;
  map.set(c,s);
  return c;
}
/* a chart's picture: the original canvas drawn into the copy (same origin; a WebGL canvas that keeps no buffer comes out blank) */
function bimMirPaint(c,s){
  try{if(c.width!==s.width||c.height!==s.height){c.width=s.width||1;c.height=s.height||1;}var g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.drawImage(s,0,0);}catch(e){}
}
/* the original of what was acted on in the copy: the nearest copied element and its original */
function bimMirSource(M,t){
  while(t&&t!==M.dst){var s=M.map.get(t);if(s)return {c:t,s:s};t=t.parentNode;}
  return null;
}
/* a mirror of src (an element of BimCraft's page) into dst (an element of the app's), kept up to date */
function bimMirStart(src,dst,win){
  var M={src:src,dst:dst,win:win,map:new WeakMap(),obs:null,pend:false,raf:0};
  M.sync=function(){
    if(dst.contains(document.activeElement)&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)){M.pend=true;return;}
    var top=dst.scrollTop,map=new WeakMap(),c=bimMirClone(src,win,map,src);
    M.map=map;M.pend=false;M.canvases=map.canvases||[];
    dst.innerHTML='';dst.appendChild(c);dst.scrollTop=top;
  };
  M.soon=function(){if(M.raf)return;M.raf=setTimeout(function(){M.raf=0;M.sync();},60);};
  M.obs=new MutationObserver(M.soon);
  M.tick=setInterval(function(){(M.canvases||[]).forEach(function(p){bimMirPaint(p[0],p[1]);});},900);   /* charts redraw without a change to the markup */
  M.obs.observe(src,{subtree:true,childList:true,attributes:true,characterData:true});
  var fire=function(el,type){el.dispatchEvent(new win.Event(type,{bubbles:true}));};
  M.on={
    click:function(ev){
      var o=bimMirSource(M,ev.target);if(!o)return;
      var tag=o.s.tagName;
      if(tag==='INPUT'&&(o.s.type==='checkbox'||o.s.type==='radio')){o.s.checked=o.c.checked;fire(o.s,'input');fire(o.s,'change');return;}
      if(/^(INPUT|TEXTAREA|SELECT|OPTION)$/.test(tag))return;
      if(tag==='SUMMARY'){ev.preventDefault();}
      if(tag==='A'||(o.c.closest&&o.c.closest('a[href]')))ev.preventDefault();
      if(tag==='CANVAS'){   /* a click on a chart: at the same place of the original */
        var a=o.c.getBoundingClientRect(),b=o.s.getBoundingClientRect();
        var x=b.left+(ev.clientX-a.left)*(b.width/(a.width||1)),y=b.top+(ev.clientY-a.top)*(b.height/(a.height||1));
        ['pointerdown','mousedown','pointerup','mouseup','click'].forEach(function(t){o.s.dispatchEvent(new win.MouseEvent(t,{bubbles:true,clientX:x,clientY:y}));});
        M.soon();return;
      }
      if(typeof o.s.click==='function')o.s.click();else o.s.dispatchEvent(new win.MouseEvent('click',{bubbles:true}));
      M.soon();
    },
    input:function(ev){var o=bimMirSource(M,ev.target);if(!o||!('value' in o.s))return;o.s.value=o.c.value;fire(o.s,'input');},
    change:function(ev){var o=bimMirSource(M,ev.target);if(!o||!('value' in o.s))return;if(o.s.type==='checkbox'||o.s.type==='radio')return;o.s.value=o.c.value;fire(o.s,'change');M.soon();},
    keydown:function(ev){
      if(ev.key!=='Enter'&&ev.key!=='Escape')return;
      var o=bimMirSource(M,ev.target);if(!o)return;
      o.s.dispatchEvent(new win.KeyboardEvent('keydown',{key:ev.key,bubbles:true}));
      if(ev.key==='Enter'&&o.s.form&&o.s.tagName==='INPUT')ev.preventDefault();
    },
    focusout:function(){if(M.pend)setTimeout(M.sync,0);},
    submit:function(ev){ev.preventDefault();}
  };
  Object.keys(M.on).forEach(function(k){dst.addEventListener(k,M.on[k],k==='click');});
  M.sync();
  A3D_MIR.list.push(M);
  return M;
}
function bimMirStop(M){
  if(!M)return;
  if(M.obs)M.obs.disconnect();
  if(M.tick)clearInterval(M.tick);
  Object.keys(M.on).forEach(function(k){M.dst.removeEventListener(k,M.on[k],k==='click');});
  A3D_MIR.list=A3D_MIR.list.filter(function(x){return x!==M;});
}
export { bimMirStart, bimMirStop };
