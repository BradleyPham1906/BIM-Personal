import { A3D_BCA, bimCraftAppPanels } from './bimcraft-app.js';
import { bimRibMode } from '../ui/ribbon.js';

/* __acad3dV412: Building in a narrow place, such as half of the drawing beside the model (Split, view-split.js).
   Under 761 px its page goes over to its layout for a phone and takes its Properties, its Project Browser and its ribbon
   out, which our panels and ribbon copy: they were left empty. On a computer the page is given the width it needs and is
   drawn smaller to fit. On a phone or tablet its own layout for one stays. */

var BIM_BFF={need:764};   /* what its page needs (its styles: max-width 760px), with a little over */

/* how much smaller it is drawn: 1 where there is the width */
function bimBffScale(width,desktop){
  if(!desktop||!(width>0)||width>=BIM_BFF.need)return 1;
  return width/BIM_BFF.need;
}
function bimBffFit(){
  var f=A3D_BCA.frame,w=f&&f.parentNode&&f.parentNode.clientWidth,k,s;
  if(!w)return 1;
  k=bimBffScale(w,!document.body.classList.contains('a3d-tier-overlay'));s=f.style;
  if(k===1){s.flex=s.width=s.height=s.transform=s.transformOrigin='';}
  else{s.flex='none';s.width=BIM_BFF.need+'px';s.height=f.parentNode.clientHeight/k+'px';s.transformOrigin='0 0';s.transform='scale('+k+')';}
  return k;
}
/* its page went from one layout to the other: what is copied from it is found again */
function bimBffWatch(){
  var f=A3D_BCA.frame,t=0;
  f.contentWindow.addEventListener('resize',function(){
    clearTimeout(t);
    t=setTimeout(function(){
      var D=A3D_BCA,P=null;
      try{P=D.frame.contentDocument.querySelector('section.ws-properties');}catch(e){return;}
      if(D.open&&D.ready&&P!==(D.mirP?D.mirP.src:null)){bimRibMode('bim');bimCraftAppPanels();}
    },300);
  });
}
export { bimBffFit, bimBffWatch };
