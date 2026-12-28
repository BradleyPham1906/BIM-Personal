import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimFmtStation } from '../site/alignment-profile.js';
import { bimEsc } from '../layers/layer-manager.js';
import { paint } from '../map/terrain-3d.js';
import { A3D_REV, saveSoon } from '../core/objects-save.js';
import { bimIdbPut } from '../core/idb-store.js';
import {
  FR_CS, FR_KINDS, FR_PRIORITY, FR_SNBI, FR_STATUS, FR_UNITS, frClean, frComment, frCopy, frEditNew,
  frElemTotal, frFit, frItemNew, frItemsShown, frPhoto, frSame, frSet, frUuid
} from './fr-model.js';
import { A3D_FRS, frStructAct, frStructChange, frStructHtml, frStructRun, frStructTab } from './fr-struct.js';
import {
  A3D_FRPIN, frByGuid, frPinCancel, frPinPlace, frPinView, frPinWire, frPinWorld, frSnapshot
} from './fr-pins.js';
import { frDayAct, frDayChange, frDayHtml, frDaysHtml } from './fr-day.js';
import { frCamHtml, frDone, frSiteAct, frSiteHtml } from './fr-site.js';
import { frReceiveFile, frShareAct, frShareHtml, frZipPrepare } from './fr-share.js';
import {
  A3D_BIMG, bimBimgHash, bimBimgKeep, bimBimgLoad, bimBimgMissing, bimBimgOk, bimBimgUrl
} from '../sheets/board-images.js';

  /* ================= __acad3dV363: the Field report panel =================
     docs/work-orders/v363/SPEC.md. Site, Field report (command FIELDREPORT): items pinned to the model, with photos and
     comments, a bridge element's condition states (SNBI) and the member's stored results; the daily report
     (fr-day.js); the structure on site (fr-struct.js); sending and receiving the report as a BCF file (fr-share.js).
     A floating panel like Field's (site/field-panel.js), one undo per change, saved with the project (A3D.freport).
     Your name is kept in this browser, not in the project: a project goes to teammates, who each sign as themselves.
     On a wide screen it stands at the right, so the model and its pins stay in view; it shrinks to one line while a pin
     is placed, and on request (Hide: on a phone the panel covers the screen), and a tap on a pin opens it again. */
  var A3D_FR={open:false,wired:false,view:'items',item:null,day:null,show:true,key:'',zip:null,prep:0,min:false,rec:null,fold:{},hold:0,pend:0,from:null,pop:null};
  var FR_ME_KEY='a3d-fr-me';
  function frData(){
    var R=A3D.freport;
    if(!R||typeof R!=='object'||!Array.isArray(R.items)||!Array.isArray(R.days)||!Array.isArray(R.edits))R=A3D.freport=frClean(R);
    if(!R.pid)R.pid=frUuid();
    R.days.forEach(function(d){if(d.deliveries===undefined)d.deliveries='';});   /* __acad3dV374e: a report kept before the field */
    return R;
  }
  function frMe(){
    var s='';
    try{s=localStorage.getItem(FR_ME_KEY)||'';}catch(eL){s='';}
    return String(s||(A3D.titleBlock&&A3D.titleBlock.drawnBy)||'').slice(0,80);
  }
  function frSetMe(v){try{localStorage.setItem(FR_ME_KEY,String(v||'').replace(/^\s+|\s+$/g,'').slice(0,80));}catch(eS){console.warn('[Field] Your name could not be kept in this browser',eS);}}
  function frItem(id){return frData().items.filter(function(x){return x.id===id;})[0]||null;}
  function frDayRec(id){return frData().days.filter(function(x){return x.id===id;})[0]||null;}
  /* one change: undo first, saved, the zip made again before the next Send */
  function frChange(fn){
    var r;
    pushUndo();
    r=fn(frData());
    A3D_FR.zip=null;
    saveSoon();
    try{paint();}catch(eP){console.warn('[Field] The view could not be drawn again',eP);}
    frPanelRender();
    return r;
  }
  function frSelect(attr,list,val,label){
    return '<select '+attr+' aria-label="'+bimEsc(label)+'">'+list.map(function(x){return '<option'+(x===val?' selected':'')+'>'+bimEsc(x)+'</option>';}).join('')+'</select>';
  }
  function frWhen(t){return bimEsc(String(t||'').slice(0,16).replace('T',' '));}
  function frThumb(p){
    var u=bimBimgUrl(p.h);
    return '<figure class="a3d-frp-ph">'+(u?'<img alt="Site photo" src="'+u+'">':'<span>'+(bimBimgMissing(p.h)?'not in this browser':'loading')+'</span>')+
      '<figcaption>'+frWhen(p.at)+(p.by?' '+bimEsc(p.by):'')+'</figcaption></figure>';
  }
  /* a photo the person took or chose: scaled to 2048 px on its long side (D10), JPEG, kept once by its hash; cb(h, w, hgt),
     or cb(null) when it could not be kept */
  function frPhotoFile(file,cb){
    if(!file){cb(null);return;}
    var url=URL.createObjectURL(file),im=new Image();
    im.onload=function(){
      var s=frFit(im.naturalWidth||1,im.naturalHeight||1,2048),c=document.createElement('canvas'),d,h,q;
      c.width=s[0];c.height=s[1];c.getContext('2d').drawImage(im,0,0,s[0],s[1]);
      URL.revokeObjectURL(url);
      for(q=0.85;q>=0.45;q-=0.2){d=c.toDataURL('image/jpeg',q);if(bimBimgOk(d))break;}
      if(!bimBimgOk(d)){a3dToast('That photo could not be kept: it is over 4 MB even when scaled');cb(null);return;}
      h=bimBimgHash(d);
      bimBimgKeep(h,d);
      bimIdbPut('img:'+h,{data:d,saved:Date.now(),v:1},function(err){
        if(err){console.warn('[Field] A photo could not be kept in the browser\'s database',err);a3dToast('The photo is in the report, but the browser would not keep it: send or save the project before you reload.');}
      });
      cb(h,s[0],s[1]);
    };
    im.onerror=function(){URL.revokeObjectURL(url);a3dToast((file.name||'That file')+' is not a picture this browser can read');cb(null);};
    im.src=url;
  }
  /* the photos chosen, one at a time (a phone's photos are large: each is drawn small before the next is opened), each
     added to the item or day it was chosen for, even if the panel has moved on meanwhile */
  function frPhotosAdd(files,kind,id){   /* __acad3dV374e: kind new, the first photo makes the item */
    var L=Array.prototype.slice.call(files||[],0,24),next=function(){
      var f=L.shift();
      if(!f)return;
      frPhotoFile(f,function(h,w,hg){
        var x;
        if(h&&kind==='new'){
          x=frChange(function(R){var n=frItemNew(frMe());n.kind='Observation';frPhoto(n,h,w,hg,frMe());R.items.push(n);return n;});
          A3D_FR.view='items';A3D_FR.item=x.id;kind='item';id=x.id;frPanelRender();next();return;
        }
        x=h?(kind==='day'?frDayRec(id):frItem(id)):null;
        if(x)frChange(function(){frPhoto(x,h,w,hg,frMe());});
        next();
      });
    };
    if(files&&files.length>24)a3dToast('24 photos at a time: the first 24 are added');
    next();
  }
  /* a file input's own listener: a picker stays open for seconds, and the panel may be drawn again meanwhile, leaving the
     input out of the page, where a listener on the document never hears it */
  function frFileChosen(ev){
    var t=ev.currentTarget,fs=t.files;
    if(fs&&fs.length){
      if(t.hasAttribute('data-frrecv'))frReceiveFile(fs[0]);
      else frPhotosAdd(fs,t.getAttribute('data-frphoto')||t.getAttribute('data-frcam'),t.getAttribute('data-frid'));
    }
    try{t.value='';}catch(eV){}
  }
  /* what is typed but not yet added (a comment, a site load, a temperature) and where the caret was, kept across a redraw */
  var FR_KEEP=['data-frcomment','data-frload','data-frtt','data-frtv'];
  function frKeepGet(d){
    var k={v:{},f:null},a=document.activeElement;
    FR_KEEP.forEach(function(n){var x=d.querySelector('['+n+']'),key;if(!x)return;key=n+'='+x.getAttribute(n);if(x.value)k.v[key]=x.value;if(x===a)k.f={key:key,s:x.selectionStart,e:x.selectionEnd};});
    /* __acad3dV374e: the field gone to next keeps the caret, and what is typed in it already */
    if(a&&a!==document.body&&!k.f&&d.contains(a)&&a.tagName!=='SUMMARY'&&a.type!=='file')[].some.call(a.attributes,function(t){
      if(t.name.indexOf('data-fr')!==0||!t.value)return false;
      k.at={q:'['+t.name+'="'+t.value.replace(/"/g,'\\"')+'"]',v:a.type==='checkbox'?null:a.value};
      try{k.at.s=a.selectionStart;k.at.e=a.selectionEnd;}catch(eS){}
      return true;
    });
    return k;
  }
  function frKeepPut(d,k){
    var y=k.at?d.querySelector(k.at.q):null;
    if(y){
      if(k.at.v!==null&&/^(INPUT|TEXTAREA)$/.test(y.tagName))y.value=k.at.v;
      try{y.focus({preventScroll:true});if(typeof k.at.s==='number')y.setSelectionRange(k.at.s,k.at.e);}catch(eA){}
    }
    FR_KEEP.forEach(function(n){
      var x=d.querySelector('['+n+']'),key;
      if(!x)return;
      key=n+'='+x.getAttribute(n);
      if(k.v[key])x.value=k.v[key];
      if(k.f&&k.f.key===key){try{x.focus();if(typeof k.f.s==='number')x.setSelectionRange(k.f.s,k.f.e);}catch(eF){}}
    });
  }

  /* ---- items (the list: fr-site.js) ---- */
  function frElemHtml(e){
    var known=!!e&&FR_SNBI.some(function(x){return x[0]===e.no;}),h,i;
    h='<div class="a3d-fop-bar"><select data-frel="pick" aria-label="Bridge element"><option value="">No element</option>'+
      FR_SNBI.map(function(x){return '<option value="'+x[0]+'"'+(e&&e.no===x[0]?' selected':'')+'>'+x[0]+' '+bimEsc(x[1])+'</option>';}).join('')+
      '<option value="other"'+(e&&!known?' selected':'')+'>Another number</option></select>';
    if(e)h+='<label>Number <input data-frel="no" inputmode="numeric" value="'+e.no+'" style="width:60px"></label>'+
      '<label>On element <input data-frel="parent" inputmode="numeric" value="'+(e.parent||'')+'" style="width:60px" aria-label="Parent element number"></label>'+
      '<label>Unit '+frSelect('data-frel="unit"',FR_UNITS,e.unit,'Unit')+'</label>';
    h+='</div>';
    if(e){
      h+='<div class="a3d-fop-bar">';
      for(i=0;i<4;i++)h+='<label>CS'+(i+1)+' '+FR_CS[i]+' <input data-frel="cs'+i+'" inputmode="decimal" value="'+e.cs[i]+'" style="width:64px"></label>';
      h+='<span>Total '+frElemTotal(e)+' '+bimEsc(e.unit)+'</span></div>';
    }
    return h+'<div class="a3d-fop-note">Element numbers as the FHWA SNBI (2022) lists them; pier caps (231 to 236), joints (300 to 306), bearings (310 to 316) and railings (330 to 334) are typed under Another number. The four condition states add up to the total quantity.</div>';
  }
  function frEditBar(){
    return '<div class="a3d-fop-bar">Site load <input data-frload="'+bimEsc(A3D_FR.item||'')+'" inputmode="decimal" style="width:70px" aria-label="Site load, kN or kN per metre, downward">'+
      '<button type="button" data-fract="loadpt">Add at the pin (kN)</button><button type="button" data-fract="loadudl">Add along the member (kN/m)</button></div>'+
      '<div class="a3d-fop-bar">Site support <select data-frfix aria-label="Support"><option value="pinned">Pinned</option><option value="fixed">Fixed</option></select>'+
      '<button type="button" data-fract="support">Add at the pin</button><button type="button" data-fract="solve">Work out again</button></div>';
  }
  /* __acad3dV374e: what a person on site fills in first is first: words, photo, place, who and when; a bridge's element
     and the structure are folded on a phone until one is there */
  function frItemHtml(it){
    var p=it.pin,e=it.elem,num=frItemsShown(frData()).indexOf(it)+1,gone=!!(p&&p.guid&&!frByGuid()[p.guid]),done=frDone(it),h;
    h='<div class="a3d-fop-bar"><button type="button" data-fract="back">Back to the list</button><b>#'+num+'</b>'+
      '<button type="button" data-fract="'+(done?'reopen:':'closeit:')+it.id+'">'+(done?'Open it again':'Close the item')+'</button></div>'+
      '<label class="a3d-frp-wide">Title<input data-fri="title" value="'+bimEsc(it.title)+'" maxlength="200" placeholder="What is wrong, in a few words" enterkeyhint="done"></label>'+
      '<div class="a3d-fop-bar">'+frCamHtml('item',it.id,'Take a photo')+'<label class="a3d-frp-file">Add photos<input type="file" accept="image/*" multiple data-frphoto="item" data-frid="'+it.id+'"></label>'+
      '<button type="button" data-fract="repin">'+(p?'Move the pin':'Place it on the plan')+'</button>'+(p&&p.cam?'<button type="button" data-fract="view">Show its view</button>':'')+'</div>'+
      '<div class="a3d-frp-photos">'+it.photos.map(frThumb).join('')+'</div>';
    h+=p?'<div class="a3d-fop-note">On '+bimEsc(p.name||'the model')+(p.guid?' ('+p.guid+')':'')+(gone?', which is not in the model now: the pin stays where it was placed':'')+
      (p.sta!==null?' &middot; station '+bimFmtStation(p.sta)+(p.soff!==null?', offset '+Math.abs(p.soff).toFixed(2)+' m '+(p.soff>=0?'right':'left'):'')+(p.aln?' on '+bimEsc(p.aln):''):'')+'</div>'
      :'<div class="a3d-fop-note">No place yet: tap Place it on the plan, then the spot.</div>';
    h+='<div class="a3d-frp-grid"><label>Assigned to<input data-fri="assignee" value="'+bimEsc(it.assignee)+'" maxlength="80"></label>'+
      '<label>Due<input type="date" data-fri="due" value="'+bimEsc(it.due)+'"></label>'+
      '<label>Kind'+frSelect('data-fri="kind"',FR_KINDS,it.kind,'Kind')+'</label><label>Status'+frSelect('data-fri="status"',FR_STATUS,it.status,'Status')+'</label>'+
      '<label>Priority'+frSelect('data-fri="priority"',FR_PRIORITY,it.priority,'Priority')+'</label></div>'+
      '<label class="a3d-frp-wide">Description<textarea data-fri="desc" rows="3" maxlength="4000">'+bimEsc(it.desc)+'</textarea></label>'+
      '<details data-frfold="elem"'+((A3D_FR.fold.elem===undefined?!frPhone()||!!e:A3D_FR.fold.elem)?' open':'')+'><summary>Bridge element and structure</summary>'+frElemHtml(e);
    if((p&&p.guid)||(e&&e.cs[3]>0)){
      h+='<div class="a3d-pfm-sec">Structure</div>'+(e&&e.cs[3]>0?'<div class="a3d-fop-note">Condition state 4 often calls for a structural review: the member\'s results follow.</div>':'')+
        (p&&p.guid?frStructHtml(p.guid)+frEditBar():'<div class="a3d-fop-note">Place the pin on the member to see its results.</div>');
    }
    h+='</details><div class="a3d-pfm-sec">Comments</div><ol class="a3d-fop-list">'+it.comments.map(function(c){
        return '<li><b>'+bimEsc(c.by||'someone')+'</b> <span class="a3d-frp-meta">'+frWhen(c.at)+'</span><br>'+bimEsc(c.text)+'</li>';}).join('')+'</ol>'+
      '<div class="a3d-fop-bar"><textarea data-frcomment="'+it.id+'" rows="2" aria-label="A comment" style="flex:1"></textarea><button type="button" class="pri" data-fract="comment">Add the comment</button></div>'+
      '<div class="a3d-fop-bar"><span class="a3d-frp-meta">Raised by '+bimEsc(it.by||'someone')+' '+frWhen(it.c)+'</span><button type="button" data-fract="delitem">Delete</button></div>';
    return h;
  }
  /* a new item, with a pin when the person taps the model (its snapshot taken with the pin drawn in) */
  function frAddItem(withPin){
    var me=frMe();
    if(!withPin){var it=frChange(function(R){var x=frItemNew(me);R.items.push(x);return x;}),ti;A3D_FR.view='items';A3D_FR.item=it.id;frPanelRender();ti=document.querySelector('#a3d-frp [data-fri="title"]');if(ti)ti.focus();return it;}
    var ok=frPinPlace(function(pin){
      var it=frChange(function(R){var x=frItemNew(me);x.pin=pin;R.items.push(x);return x;});
      A3D_FR.item=it.id;
      it.pin.snap=frSnapshot();
      if(it.pin.snap)saveSoon();
      frPanelRender();
    });
    frPanelRender();
    return ok;
  }
  function frRepin(id){
    var ok=frPinPlace(function(pin){
      frChange(function(R){var it=frItem(id);if(it)frSet(it,'pin',pin,frMe());});
      var it=frItem(id);
      if(it&&it.pin){it.pin.snap=frSnapshot();if(it.pin.snap)saveSoon();}
      frPanelRender();
    });
    frPanelRender();
    return ok;
  }
  function frOpenItem(id){A3D_FR.view='items';A3D_FR.item=id;A3D_FR.min=false;frPanelOpen();try{paint();}catch(eP){}}
  function frItemField(id,k,v){
    var it=frItem(id),val=v;
    if(!it)return false;
    if(k==='title'||k==='assignee'||k==='desc')val=String(v||'').slice(0,k==='desc'?4000:k==='title'?200:80);
    else if(k==='due')val=/^\d{4}-\d\d-\d\d$/.test(v||'')?v:'';
    else if((k==='kind'&&FR_KINDS.indexOf(v)<0)||(k==='status'&&FR_STATUS.indexOf(v)<0)||(k==='priority'&&FR_PRIORITY.indexOf(v)<0))return false;
    if(frSame(it[k],val))return false;
    frChange(function(){frSet(it,k,val,frMe());});
    return true;
  }
  /* the bridge element: picked from the list or typed; the condition states as quantities */
  function frElemField(id,k,v){
    var it=frItem(id),e,n;
    if(!it)return false;
    e=it.elem?frCopy(it.elem):null;
    if(k==='pick'){
      if(v==='')e=null;
      else if(v==='other')e=e||{no:800,parent:null,unit:'each',cs:[0,0,0,0]};
      else{n=+v;e=e?(e.no=n,e):{no:n,parent:null,unit:'each',cs:[0,0,0,0]};}
    }else{
      if(!e)return false;
      if(k==='no'){n=Math.round(+v);if(!(n>=1&&n<=9999)){a3dToast('An element number is 1 to 9999');frPanelRender();return false;}e.no=n;}
      else if(k==='parent'){n=Math.round(+v);e.parent=v===''?null:(n>=1&&n<=9999?n:e.parent);}
      else if(k==='unit'){if(FR_UNITS.indexOf(v)<0)return false;e.unit=v;}
      else if(/^cs[0-3]$/.test(k)){n=+v;if(!(n>=0&&isFinite(n))){a3dToast('A quantity is a number, 0 or more');frPanelRender();return false;}e.cs[+k.charAt(2)]=n;}
    }
    frChange(function(){frSet(it,'elem',e,frMe());});
    return true;
  }
  /* a load or a support changed on site, at an item's pin (D7) */
  function frAddEdit(id,kind,val,fix){
    var it=frItem(id),p=it&&it.pin,n=+val;
    if(!p||!p.guid){a3dToast('Place the pin on a member first');return false;}
    if(kind!=='support'&&!(isFinite(n)&&n!==0&&Math.abs(n)<1e5)){a3dToast('Type the load first: kN at the pin, or kN per metre along the member, downward');return false;}
    frChange(function(R){
      var e=frEditNew(kind,kind==='support'?'':p.guid,frPinWorld(p),frMe());
      if(kind==='udl')e.w=n;else if(kind==='point')e.P=n;else e.fix=fix==='fixed'?'fixed':'pinned';
      e.note='Item #'+(frItemsShown(R).indexOf(it)+1)+(it.title?' '+it.title.slice(0,60):'');
      R.edits.push(e);
    });
    a3dToast(kind==='support'?'Support added: work the structure out again to see it':'Load added: work the structure out again to see it');
    return true;
  }

  /* ---- the panel ---- */
  function frPhone(){return window.innerWidth<760;}
  /* __acad3dV374e: leaving a typed field for a button or another field changes the record before the click, or the next
     field's focus, has come; drawn again there, what was pressed is gone and the tap does nothing. So the panel waits for
     it, a second at most, and while a list or a calendar just gone to is open it waits until that is left (frTick) */
  function frHold(ms){A3D_FR.hold=ms?Date.now()+ms:0;}
  function frLater(){
    var a=document.activeElement;
    A3D_FR.pend=0;
    if(a&&a===A3D_FR.pop&&a!==A3D_FR.from&&(a.tagName==='SELECT'||/^(date|time)$/.test(a.type)))return;
    frPanelRender();
  }
  function frHeld(){
    if(Date.now()>=A3D_FR.hold)return false;
    if(!A3D_FR.pend)A3D_FR.pend=setTimeout(frLater,Math.max(20,A3D_FR.hold-Date.now()+10));
    return true;
  }
  /* your name and the pins: at the top beside a wide view, folded at the foot of a phone's until there is no name */
  function frSetBar(){
    var b='<div class="a3d-fop-bar"><label>Your name <input data-frme value="'+bimEsc(frMe())+'" maxlength="80" style="width:150px"></label>'+
      '<label><input type="checkbox" data-frshow'+(A3D_FR.show?' checked':'')+'> Pins shown</label></div>',o=A3D_FR.fold.set;
    return frPhone()?'<details data-frfold="set"'+((o===undefined?!frMe():o)?' open':'')+'><summary>Your name and pins</summary>'+b+'</details>':b;
  }
  function frPanelRender(){
    if(A3D_FR.open&&frHeld())return;
    var d=document.getElementById('a3d-frp'),R,it,dy,h,top,n,keep;
    if(!A3D_FR.open){if(d)d.parentNode.removeChild(d);return;}
    R=frData();
    A3D_FR.rec=R;   /* frTick: an undo or another project puts a new record in its place */
    if(!d){d=document.createElement('div');d.id='a3d-frp';d.className='a3d-fop a3d-frp';d.setAttribute('role','dialog');d.setAttribute('aria-label','Field report');document.body.appendChild(d);}
    top=d.scrollTop;n=frItemsShown(R).length;keep=frKeepGet(d);
    if(A3D_FR.min||A3D_FRPIN.placing){   /* one line: the model in view while a pin is placed, or on request */
      d.className='a3d-fop a3d-frp a3d-frp-min';
      d.innerHTML='<div class="a3d-fop-h"><b>Field report</b><span>'+(A3D_FRPIN.placing?'Tap the model where the pin goes':n+' item'+(n===1?'':'s')+(A3D_FR.show&&n?'; tap a pin to open it':''))+'</span>'+
        (A3D_FRPIN.placing?'<button type="button" data-fract="cancelpin">Cancel</button>':'<button type="button" class="pri" data-fract="expand">Show</button>')+
        '<button type="button" data-fract="close">Close</button></div>';
      return;
    }
    d.className='a3d-fop a3d-frp';
    it=A3D_FR.item?frItem(A3D_FR.item):null;if(it&&it.del)it=null;
    dy=A3D_FR.day?frDayRec(A3D_FR.day):null;if(dy&&dy.del)dy=null;
    h='<div class="a3d-fop-h"><b>Field report</b><span>kept in this project; it leaves only as a file you send</span><button type="button" data-fract="mini">Hide</button><button type="button" data-fract="close">Close</button></div>'+
      (frPhone()?'':frSetBar())+'<div class="a3d-frp-tabs" role="tablist">'+[['items','Items ('+n+')'],['day','Daily report'],['struct','Structure'],['share','Send and receive']].map(function(t){
        return '<button type="button" role="tab" aria-selected="'+(A3D_FR.view===t[0])+'" data-fract="tab:'+t[0]+'">'+t[1]+'</button>';}).join('')+'</div>';
    if(A3D_FR.view==='day')h+=dy?frDayHtml(dy):frDaysHtml();
    else if(A3D_FR.view==='struct')h+=frStructTab();
    else if(A3D_FR.view==='share')h+=frShareHtml();
    else h+=it?frItemHtml(it):frSiteHtml();
    if(frPhone()&&!it&&!(dy&&A3D_FR.view==='day'))h+=frSetBar();
    else if(frPhone()&&!frMe())h+=frSetBar();
    d.innerHTML=h;
    d.scrollTop=top;
    frKeepPut(d,keep);
    Array.prototype.forEach.call(d.querySelectorAll('input[type="file"]'),function(x){x.addEventListener('change',frFileChosen);});
    if(A3D_FR.view==='share')frZipPrepare();
  }
  function frPanelOpen(){A3D_FR.open=true;frPanelWire();frPinWire();frPanelRender();frImagesLoad();return true;}
  function frPanelClose(){A3D_FR.open=false;frPinCancel();frPanelRender();try{paint();}catch(eP){}}
  function frCommand(){if(A3D_FR.open)frPanelClose();else frPanelOpen();}
  /* the report's images, from the browser's database, for the panel and the project file */
  function frImageHashes(R){
    var out=[],add=function(h){if(h&&out.indexOf(h)<0)out.push(h);};
    (R.items||[]).forEach(function(it){it.photos.forEach(function(p){add(p.h);});if(it.pin)add(it.pin.snap);});
    (R.days||[]).forEach(function(d){d.photos.forEach(function(p){add(p.h);});});
    return out;
  }
  function frImagesLoad(){var hs=frImageHashes(frData());if(hs.length)bimBimgLoad(hs,function(){if(A3D_FR.open)frPanelRender();});}
  /* for the project file (project-file.js): the report's images that are in memory */
  function frImagesForFile(){
    var out={},n=0;
    frImageHashes(frData()).forEach(function(h){if(A3D_BIMG.data[h]){out[h]=A3D_BIMG.data[h];n++;}});
    return n?out:null;
  }
  function frPanelWire(){
    if(A3D_FR.wired)return;
    A3D_FR.wired=true;
    document.addEventListener('pointerdown',function(ev){var t=ev.target;A3D_FR.pop=t;frHold(t&&t.closest&&t.closest('#a3d-frp button,#a3d-frp label,#a3d-frp summary')?1000:0);},true);
    document.addEventListener('click',function(){frHold(0);if(A3D_FR.pend){clearTimeout(A3D_FR.pend);A3D_FR.pend=setTimeout(frLater,0);}},true);
    document.addEventListener('toggle',function(ev){var t=ev.target,k=t&&t.getAttribute&&t.getAttribute('data-frfold');if(k&&t.isConnected)A3D_FR.fold[k]=t.open;},true);
    document.addEventListener('click',function(ev){
      var b=ev.target&&ev.target.closest?ev.target.closest('#a3d-frp [data-fract],#a3d-frp [data-fropen],#a3d-frp [data-fropenday]'):null,a,d;
      if(!b)return;
      d=document.getElementById('a3d-frp');
      if(b.hasAttribute('data-fropen')){A3D_FR.item=b.getAttribute('data-fropen');frPanelRender();try{paint();}catch(eP){}return;}
      if(b.hasAttribute('data-fropenday')){A3D_FR.day=b.getAttribute('data-fropenday');frPanelRender();return;}
      a=b.getAttribute('data-fract');
      if(a==='close')frPanelClose();
      else if(a==='mini'||a==='expand'){A3D_FR.min=a==='mini';frPanelRender();}
      else if(a==='cancelpin'){frPinCancel();frPanelRender();}
      else if(a.indexOf('tab:')===0){A3D_FR.view=a.slice(4);frPinCancel();frPanelRender();}
      else if(a==='additem')frAddItem(true);
      else if(a==='additemnp')frAddItem(false);
      else if(a==='back'){A3D_FR.item=null;frPinCancel();frPanelRender();try{paint();}catch(eP2){}}
      else if(a==='view'){var it=frItem(A3D_FR.item);if(it)frPinView(it.pin);}
      else if(a==='repin')frRepin(A3D_FR.item);
      else if(a==='delitem'){var di=frItem(A3D_FR.item);if(di){frChange(function(){frSet(di,'del',true,frMe());});A3D_FR.item=null;frPanelRender();a3dToast('Item deleted (Undo brings it back)');}}
      else if(a==='comment'){var ta=d.querySelector('[data-frcomment]'),ci=frItem(A3D_FR.item),txt=ta?ta.value:'';if(ci&&txt.replace(/\s+/g,'')){ta.value='';frChange(function(){frComment(ci,txt,frMe());});}else a3dToast('Write the comment first');}
      else if(a==='loadpt'||a==='loadudl'){var lv=d.querySelector('[data-frload]'),lt=lv?lv.value:'';if(frAddEdit(A3D_FR.item,a==='loadpt'?'point':'udl',lt)&&lv)lv.value='';}
      else if(a==='support'){var fx=d.querySelector('[data-frfix]');frAddEdit(A3D_FR.item,'support',0,fx?fx.value:'pinned');}
      else if(a==='solve')frStructRun(false);
      else if(!frSiteAct(a)&&!frDayAct(a,d)&&!frStructAct(a)&&!frShareAct(a))console.warn('[Field] Nothing does '+a);
    });
    document.addEventListener('focusout',function(ev){if(ev.target&&ev.target.closest&&ev.target.closest('#a3d-frp'))setTimeout(frTick,0);});   /* what changed while typing */
    document.addEventListener('change',function(ev){
      var t=ev.target;
      if(!t||!t.closest||!t.closest('#a3d-frp')||t.type==='file')return;   /* files: frFileChosen */
      A3D_FR.from=t;if(Date.now()+30>A3D_FR.hold)frHold(30);
      if(t.hasAttribute('data-frme')){frSetMe(t.value);frPanelRender();}
      else if(t.hasAttribute('data-frshow')){A3D_FR.show=!!t.checked;try{paint();}catch(eP){}}
      else if(t.hasAttribute('data-fri'))frItemField(A3D_FR.item,t.getAttribute('data-fri'),t.value);
      else if(t.hasAttribute('data-frel'))frElemField(A3D_FR.item,t.getAttribute('data-frel'),t.value);
      else frDayChange(t)||frStructChange(t);
    });
  }
  /* the model or the report changed (undo, a teammate's report merged): the open panel shows it, never mid-typing */
  /* the panel is being typed in: a redraw now would take the caret away (frTick draws it once the field is left) */
  function frTyping(){var a=document.activeElement;return !!(a&&a.closest&&a.closest('#a3d-frp')&&a.tagName!=='BUTTON');}
  function frTick(){
    if(!A3D_FR.open)return;
    var key=A3D_REV+'|'+A3D_FRS.st+'|'+(A3D_FRS.prog?A3D_FRS.prog.done:'');
    if(key===A3D_FR.key&&A3D.freport===A3D_FR.rec)return;   /* undo restores the record before the revision moves */
    if(frTyping())return;
    A3D_FR.key=key;
    frPanelRender();
  }
export {
  A3D_FR, frChange, frCommand, frData, frDayRec, frImageHashes, frImagesForFile, frItem, frMe, frOpenItem,
  frPanelOpen, frPanelRender, frSelect, frSetMe, frThumb, frTick, frTyping, frWhen
};
