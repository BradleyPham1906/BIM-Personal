import { a3dToast } from '../core/app-util.js';
import { bimThemeStore } from '../core/storage-theme.js';
import { paint } from '../map/terrain-3d.js';
import { bimObContrast, bimObPasses, bimObTheme } from './openbridge-theme.js';

  /* ================= __acad3dV225: OpenBridge's palettes in the app (WO-05) =================
     docs/work-orders/v225/SPEC.md and docs/research/research-openbridge.md. Appearance, OpenBridge day, dusk or night: the
     app's bars, ribbon, panels, dialogs, fields and buttons in OpenBridge's semantic colours. The colours are the vendored
     kit's (vendor/openbridge/tokens.scoped.css, OpenBridge at eb20130, Apache-2.0; tests/unit/openbridge-ui.test.mjs
     checks this table against it). Before a palette is used, each text colour is checked against its background (WCAG
     AA, 4.5): one that fails falls back to the palette's strongest text colour, and a palette with a pair that still
     fails is not applied. Kept in this browser (localStorage), as the light and dark interface are; day is the light
     interface underneath, dusk and night the dark one, so the model's own colours follow. Icons wait for their licence
     review (SPEC 7). */
  var A3D_OB_KEY='acad3dOpenBridgeV1';
  var BIM_OB_TOKENS={
    'element-active-color':{day:'#1f1f1f',dusk:'#e9e9e9',night:'#eaa75e'},
    'element-neutral-color':{day:'#535353',dusk:'#b0b0b0',night:'#c78842'},
    'element-inactive-color':{day:'#707070',dusk:'#8c8c8c',night:'#9c6a34'},
    'container-global-color':{day:'#fcfcfc',dusk:'#2e2e2e',night:'#000000'},
    'container-background-color':{day:'#f7f7f7',dusk:'#1f1f1f',night:'#000000'},
    'container-section-color':{day:'#f0f0f0',dusk:'#262626',night:'#000000'},
    'container-backdrop-color':{day:'#e0e0e0',dusk:'#0f0f0f',night:'#000000'},
    'border-outline-color':{day:'#dddddd',dusk:'#373737',night:'#271b10'},
    'border-divider-color':{day:'#dddddd',dusk:'#434343',night:'#271b10'},
    'normal-enabled-background-color':{day:'#ffffff',dusk:'#434343',night:'#000000'},
    'normal-enabled-border-color':{day:'#bebebe',dusk:'#505050',night:'#48341f'},
    'normal-hover-background-color':{day:'#f0f0f0',dusk:'#505050',night:'#000000'},
    'normal-focused-border-color':{day:'#4271b3',dusk:'#5e5e5e',night:'#48341f'},
    'raised-enabled-background-color':{day:'#1d3c67',dusk:'#96c4fe',night:'#271b10'},
    'raised-enabled-border-color':{day:'#152f53',dusk:'#b1d6ff',night:'#48341f'},
    'raised-hover-background-color':{day:'#152f53',dusk:'#96c4fe',night:'#271b10'},
    'on-raised-active-color':{day:'#e4eefd',dusk:'#232e3c',night:'#eaa75e'},
    'alert-alarm-color':{day:'#e30019',dusk:'#e1000e',night:'#e90f20'},
    'alert-warning-color':{day:'#fe9413',dusk:'#fa7d00',night:'#ba5a00'},
    'alert-caution-color':{day:'#ffdb42',dusk:'#ffcc16',night:'#897300'},
    'on-alarm-color':{day:'#ffffff',dusk:'#ffffff',night:'#000000'},
    'on-warning-color':{day:'#1a1a1a',dusk:'#000000',night:'#000000'},
    'on-caution-color':{day:'#3d3d3d',dusk:'#252525',night:'#000000'},
    'alert-running-color':{day:'#008300',dusk:'#198100',night:'#008800'},
    'data-categorical-qualitative-01':{day:'#5d8fd5',dusk:'#678fc3',night:'#425c82'},
    'data-categorical-qualitative-02':{day:'#c47e3c',dusk:'#b38350',night:'#78532c'},
    'data-categorical-qualitative-03':{day:'#1d9da1',dusk:'#379a9a',night:'#146566'},
    'data-categorical-qualitative-04':{day:'#7665b2',dusk:'#9384c0',night:'#595682'}
  };
  var BIM_OB_MODES=['day','dusk','night'];
  /* the text the app draws, each on its background: [name, text token, background token] */
  var BIM_OB_ROLES=[
    ['Bar text','element-active-color','container-global-color'],
    ['Panel text','element-active-color','container-background-color'],
    ['Secondary text','element-neutral-color','container-background-color'],
    ['Section text','element-active-color','container-section-color'],
    ['Field and button text','element-active-color','normal-enabled-background-color'],
    ['Hover text','element-active-color','normal-hover-background-color'],
    ['Selected text','on-raised-active-color','raised-enabled-background-color'],
    ['Alarm text','on-alarm-color','alert-alarm-color']
  ];
  var A3D_OB={mode:null};
  /* a mode's colours and each text role checked: {mode, theme, roles: [{name, fg, bg, ratio, pass, fallback}], ok} */
  function bimObCheck(mode){
    var T=bimObTheme(BIM_OB_TOKENS,mode),roles=[],ok=true;
    BIM_OB_ROLES.forEach(function(r){
      var fg=T[r[1]],bg=T[r[2]],c=bimObContrast(fg,bg),fb=false;
      if(!bimObPasses(c,'AA')&&r[1]!=='element-active-color'){
        var c2=bimObContrast(T['element-active-color'],bg);
        if(bimObPasses(c2,'AA')){fg=T['element-active-color'];c=c2;fb=true;}
      }
      if(!bimObPasses(c,'AA'))ok=false;
      roles.push({name:r[0],fg:fg,bg:bg,ratio:c,pass:bimObPasses(c,'AA'),fallback:fb});
    });
    return {mode:mode,theme:T,roles:roles,ok:ok};
  }
  /* the stylesheet for a checked mode: the app's surfaces (measured in the page, 2026-12-10) in the palette's roles */
  function bimObCss(C){
    var T=C.theme,R={},i;
    for(i=0;i<C.roles.length;i++)R[C.roles[i].name]=C.roles[i].fg;
    var B='body.a3d-ob ';
    return '/* OpenBridge '+C.mode+' (Apache-2.0, eb20130): vendor/openbridge */\n'+
      B+'#acad-qat,'+B+'#acad-doctabs,'+B+'#a3d-ribbon,'+B+'.a3d-rib-tabs,'+B+'.a3d-vtabs,'+B+'#a3d-statusbar,'+B+'#a3d-rail,'+B+'#a3d-navbar,'+B+'.a3d-tb,'+B+'.a3d-xvbar'+
        '{background:'+T['container-global-color']+'!important;color:'+R['Bar text']+'!important;border-color:'+T['border-outline-color']+'!important}\n'+
      B+'#acad3d,'+B+'#a3d-leftpanel,'+B+'#a3d-right,'+B+'.a3d-ptabs,'+B+'#a3d-uimenu,'+B+'.a3d-fop,'+B+'#a3d-cmdpal,'+B+'#a3d-toast,'+B+'.a3d-hands'+
        '{background:'+T['container-background-color']+'!important;color:'+R['Panel text']+'!important;border-color:'+T['border-outline-color']+'!important}\n'+
      B+'.a3d-fop-h span,'+B+'.a3d-fop-note,'+B+'.a3d-pfm-t th,'+B+'.a3d-fld-wait,'+B+'#a3d-statusbar span{color:'+R['Secondary text']+'!important}\n'+
      B+'.a3d-cmdinput,'+B+'.a3d-pfm-sec,'+B+'.a3d-rusep{background:'+T['container-section-color']+'!important;color:'+R['Section text']+'!important}\n'+
      B+'input,'+B+'select,'+B+'textarea,'+B+'button,'+B+'.a3d-pedit,'+B+'.acad-doctab'+
        '{background:'+T['normal-enabled-background-color']+'!important;color:'+R['Field and button text']+'!important;border-color:'+T['normal-enabled-border-color']+'!important}\n'+
      B+'button:hover,'+B+'.a3d-ruitem:hover{background:'+T['normal-hover-background-color']+'!important;color:'+R['Hover text']+'!important}\n'+
      B+'input:focus,'+B+'select:focus,'+B+'textarea:focus,'+B+'button:focus-visible{outline:2px solid '+T['normal-focused-border-color']+'!important;outline-offset:1px}\n'+
      B+'button.on,'+B+'button.pri,'+B+'.a3d-vt.on,'+B+'.a3d-ruitem.on,'+B+'.a3d-bleaf.sel,'+B+'.acad-doctab.dt-doc'+
        '{background:'+T['raised-enabled-background-color']+'!important;color:'+R['Selected text']+'!important;border-color:'+T['raised-enabled-border-color']+'!important}\n'+
      B+'.a3d-bad,'+B+'.a3d-alarm{background:'+T['alert-alarm-color']+'!important;color:'+R['Alarm text']+'!important}\n';
  }
  /* mode 'day', 'dusk' or 'night' applies that palette; null takes it off (the light or dark interface stays as it is) */
  function bimObApply(mode,keep){
    var st=document.getElementById('a3d-ob-style'),C;
    if(mode!==null&&BIM_OB_MODES.indexOf(mode)<0)return null;
    if(mode===null){
      if(st)st.parentNode.removeChild(st);
      document.body.classList.remove('a3d-ob');document.body.removeAttribute('data-ob');
      A3D_OB.mode=null;
      if(!keep)bimObStore(null);
      return {mode:null,ok:true,roles:[]};
    }
    C=bimObCheck(mode);
    if(!C.ok){
      a3dToast('OpenBridge '+mode+' was not applied: a text colour fails WCAG AA against its background');
      return C;
    }
    if(!st){st=document.createElement('style');st.id='a3d-ob-style';document.head.appendChild(st);}
    st.textContent=bimObCss(C);
    document.body.classList.add('a3d-ob');document.body.setAttribute('data-ob',mode);
    document.body.classList.toggle('light-theme',mode==='day');
    A3D_OB.mode=mode;
    if(!keep){bimObStore(mode);bimThemeStore(mode==='day');}
    if(!keep){try{paint();}catch(eP){console.warn('[BIM] The view could not be drawn again after the theme',eP);}}
    return C;
  }
  function bimObStore(mode){
    try{if(mode)localStorage.setItem(A3D_OB_KEY,mode);else localStorage.removeItem(A3D_OB_KEY);}
    catch(eS){console.warn('[BIM] The OpenBridge palette could not be kept in browser storage.',eS);a3dToast('The palette could not be kept in this browser');}
  }
  /* at start: the palette kept in this browser */
  function bimObRestore(){
    var v=null;
    try{v=localStorage.getItem(A3D_OB_KEY);}catch(eR){console.warn('[BIM] The OpenBridge palette could not be read from browser storage.',eR);}
    if(BIM_OB_MODES.indexOf(v)>=0)bimObApply(v,true);
    return v;
  }
  /* the contrast of the current palette, for the menu's line */
  function bimObSummary(){
    if(!A3D_OB.mode)return '';
    var C=bimObCheck(A3D_OB.mode),lo=Infinity;
    C.roles.forEach(function(r){if(r.ratio<lo)lo=r.ratio;});
    return 'Every text at least '+lo.toFixed(1)+':1 (WCAG AA 4.5)';
  }
  var A3D_OB_AT_START=bimObRestore();
export { A3D_OB, bimObApply, bimObCheck, bimObSummary };
