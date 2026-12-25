import { a3dToast } from '../core/app-util.js';
import { bimFmtStation } from '../site/alignment-profile.js';
import { bimTriggerDownload } from '../annotation/annotation-pick.js';
import { bimFileStem } from '../io/project-file.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimUtf8 } from '../io/export-set.js';
import {
  FR_DAY_F, FR_MAX, FR_ROW_F, frByC, frCopy, frCsv, frDayNew, frItemsShown, frNow, frRowNew, frSame, frSet
} from './fr-model.js';
import {
  A3D_FR, frChange, frData, frDayRec, frItem, frMe, frPanelRender, frSelect, frThumb, frWhen
} from './fr-panel.js';
import { frCamHtml, frDaySum, frDaySumText, frDayTopHtml } from './fr-site.js';

  /* ================= __acad3dV363: the daily report (D9) =================
     docs/research/research-field-report/practice.md 4.2: the short core five independent sources share: the date and
     author, the weather with temperatures at stated times, who was on site (crews, numbers, hours), equipment, the work
     done and where (by a pin's place or by station and offset), delays, safety, visitors and inspections, photos, and
     a signature. It does not replace an agency's own record (PennDOT's PSA app is the official one): the CSV export is
     what an inspector would otherwise type again. One report per author and day; each teammate's arrives as their own. */
  var FR_ROW_COLS={crews:[['who','Company'],['trade','Trade'],['n','Workers'],['hours','Hours']],equip:[['what','What'],['n','Number'],['hours','Hours']],
    work:[['what','What'],['where','Where'],['sta','Station (m)'],['soff','Offset (m, right +)']]};
  var FR_ROW_NAMES={crews:'Crews',equip:'Equipment',work:'Work done'};
  function frToday(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
  function frTempUnit(){
    var D=frData().days.filter(function(d){return !d.del;}).sort(frByC);
    if(D.length)return D[D.length-1].tu;
    return /^en-us$/i.test(String(typeof navigator!=='undefined'&&navigator.language||''))?'F':'C';
  }
  function frDaysHtml(){
    var D=frData().days.filter(function(d){return !d.del;}).sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:frByC(a,b);}),
      h='<div class="a3d-fop-bar"><button type="button" class="pri" data-fract="newday">Today\'s daily report</button></div>';
    if(!D.length)return h+'<div class="a3d-fop-note">No daily report yet. It starts with today\'s date and your name; for another day, change its date.</div>';
    h+='<ol class="a3d-fop-list a3d-frp-items">';
    D.forEach(function(d){
      var live=function(k){return d[k].filter(function(r){return !r.del;}).length;};
      h+='<li><b>'+bimEsc(d.date)+'</b> '+bimEsc(d.author||'')+' <span class="a3d-frp-meta">'+(d.sign?'signed '+frWhen(d.sign.at):'not signed')+
        ', '+live('crews')+' crews, '+live('work')+' work entries; '+frDaySumText(frDaySum(frData(),d.date))+'</span><button type="button" data-fropenday="'+d.id+'">Open</button></li>';
    });
    return h+'</ol>';
  }
  function frRowsHtml(d,k){
    var cols=FR_ROW_COLS[k],rows=d[k].filter(function(r){return !r.del;}),pins=frItemsShown(frData()).filter(function(it){return !!it.pin;}),
      h='<div class="a3d-pfm-sec">'+FR_ROW_NAMES[k]+'<button type="button" data-fract="addrow:'+k+'">Add</button></div>';
    if(!rows.length)return h;
    h+='<div class="a3d-frp-rows">';
    rows.forEach(function(r){
      h+='<div class="a3d-fop-bar">'+cols.map(function(c){
        var num=c[0]==='n'||c[0]==='hours'||c[0]==='sta'||c[0]==='soff',v=r[c[0]];
        return '<input data-frrow="'+k+':'+r.id+':'+c[0]+'" value="'+(v===null||v===undefined?'':bimEsc(String(v)))+'" aria-label="'+c[1]+'"'+
          (num?' inputmode="decimal" style="width:80px"':' style="width:140px"')+' placeholder="'+c[1]+'">';
      }).join('');
      if(k==='work'&&pins.length)h+='<select data-frrowpin="'+r.id+'" aria-label="Where: a pin"><option value="">At a pin</option>'+
        pins.map(function(it){return '<option value="'+it.id+'">#'+(frItemsShown(frData()).indexOf(it)+1)+' '+bimEsc((it.title||'(no title)').slice(0,40))+'</option>';}).join('')+'</select>';
      if(k==='work'&&r.sta!==null)h+='<span class="a3d-frp-meta">'+bimFmtStation(r.sta)+'</span>';
      h+='<button type="button" data-fract="delrow:'+k+':'+r.id+'">Remove</button></div>';
    });
    return h+'</div>';
  }
  function frDayHtml(d){
    var me=frMe(),h='<div class="a3d-fop-bar"><button type="button" data-fract="backday">Back to the list</button><b>'+bimEsc(d.date)+'</b>'+
      '<button type="button" data-fract="csv">Export for the agency (CSV)</button><button type="button" data-fract="printday">Print</button><button type="button" data-fract="delday">Delete</button></div>'+frDayTopHtml(d)+
      '<div class="a3d-frp-grid"><label>Date<input type="date" data-frd="date" value="'+bimEsc(d.date)+'"></label>'+
      '<label>Author<input data-frd="author" value="'+bimEsc(d.author)+'" maxlength="80"></label>'+
      '<label>Sky<input data-frd="sky" value="'+bimEsc(d.sky)+'" maxlength="80" list="a3d-frp-sky"></label>'+
      '<label>Precipitation<input data-frd="precip" value="'+bimEsc(d.precip)+'" maxlength="80"></label>'+
      '<label>Wind<input data-frd="wind" value="'+bimEsc(d.wind)+'" maxlength="80"></label>'+
      '<label>Temperatures in'+frSelect('data-frd="tu"',['F','C'],d.tu,'Temperature unit')+'</label></div>'+
      '<datalist id="a3d-frp-sky"><option>Clear</option><option>Partly cloudy</option><option>Overcast</option><option>Fog</option><option>Rain</option><option>Snow</option></datalist>'+
      '<div class="a3d-pfm-sec">Temperatures</div><div class="a3d-fop-bar">'+d.temps.map(function(t,i){
        return '<span class="a3d-frp-chip">'+bimEsc(t.time)+' '+t.t+'&deg;'+d.tu+'<button type="button" data-fract="deltemp:'+i+'" aria-label="Remove '+bimEsc(t.time)+'">Remove</button></span>';}).join('')+
      '<input type="time" data-frtt="'+d.id+'" aria-label="Time"><input data-frtv="'+d.id+'" inputmode="decimal" style="width:60px" aria-label="Temperature"><button type="button" data-fract="addtemp">Add</button></div>';
    ['crews','equip','work'].forEach(function(k){h+=frRowsHtml(d,k);});
    [['deliveries','Deliveries'],['delays','Delays'],['safety','Safety'],['visitors','Visitors'],['inspections','Inspections']].forEach(function(f){
      h+='<label class="a3d-frp-wide">'+f[1]+'<textarea data-frd="'+f[0]+'" rows="2" maxlength="2000">'+bimEsc(d[f[0]]||'')+'</textarea></label>';
    });
    h+='<div class="a3d-pfm-sec">Photos</div><div class="a3d-frp-photos">'+d.photos.map(frThumb).join('')+'</div>'+
      frCamHtml('day',d.id,'Take a photo')+'<label class="a3d-frp-file">Add photos<input type="file" accept="image/*" multiple data-frphoto="day" data-frid="'+d.id+'"></label>'+
      '<div class="a3d-pfm-sec">Signature</div>'+(d.sign?'<div class="a3d-fop-bar">Signed by <b>'+bimEsc(d.sign.name)+'</b> '+frWhen(d.sign.at)+
        '<button type="button" data-fract="unsign">Take the signature back</button></div>':
        '<div class="a3d-fop-bar"><button type="button" class="pri" data-fract="sign"'+(me?'':' disabled')+'>Sign as '+bimEsc(me||'(type your name above)')+'</button></div>');
    return h;
  }
  function frDayRow(d,k,id){return d&&Array.isArray(d[k])?d[k].filter(function(r){return r.id===id;})[0]||null:null;}
  /* the daily report's buttons; false when the action is not one of them */
  function frDayAct(a,panel){
    var d=A3D_FR.day?frDayRec(A3D_FR.day):null,me=frMe(),p,i,tt,tv,n;
    if(a==='newday'){   /* one a day for each person: today's opens again */
      A3D_FR.view='day';
      var td=frData().days.filter(function(x){return !x.del&&x.date===frToday()&&(x.author===me||x.by===me);})[0];
      if(td){A3D_FR.day=td.id;frPanelRender();return true;}
      var nd=frChange(function(R){var x=frDayNew(me,frToday(),frTempUnit());R.days.push(x);return x;});A3D_FR.day=nd.id;frPanelRender();return true;}
    if(a==='backday'){A3D_FR.day=null;frPanelRender();return true;}
    if(!d)return a==='csv'||a==='delday'||a==='sign'||a==='unsign'||a==='addtemp'||/^(deltemp|addrow|delrow):/.test(a);
    if(a==='delday'){frChange(function(){frSet(d,'del',true,me);});A3D_FR.day=null;frPanelRender();a3dToast('Daily report deleted (Undo brings it back)');return true;}
    if(a==='csv'){frCsvDownload(d.id);return true;}
    if(a==='sign'){if(!me){a3dToast('Type your name first');return true;}frChange(function(){frSet(d,'sign',{name:me,at:frNow()},me);});return true;}
    if(a==='unsign'){frChange(function(){frSet(d,'sign',null,me);});return true;}
    if(a==='addtemp'){
      tt=panel.querySelector('[data-frtt]');tv=panel.querySelector('[data-frtv]');n=tv?+tv.value:NaN;
      if(!tt||!/^\d\d:\d\d$/.test(tt.value)||!tv||tv.value===''||!(n>=-100&&n<=200)){a3dToast('Give the time and the temperature');return true;}
      if(d.temps.length>=FR_MAX.temps){a3dToast('A report keeps '+FR_MAX.temps+' temperatures');return true;}
      var tm=tt.value;tt.value='';tv.value='';
      frChange(function(){var L=frCopy(d.temps);L.push({time:tm,t:n});L.sort(function(x,y){return x.time<y.time?-1:1;});frSet(d,'temps',L,me);});
      return true;
    }
    if(a.indexOf('deltemp:')===0){i=+a.slice(8);frChange(function(){var L=frCopy(d.temps);L.splice(i,1);frSet(d,'temps',L,me);});return true;}
    if(a.indexOf('addrow:')===0){p=a.slice(7);if(!FR_ROW_F[p])return true;
      if(d[p].length>=FR_MAX.rows){a3dToast('A report keeps '+FR_MAX.rows+' rows of each kind');return true;}
      frChange(function(){d[p].push(frRowNew(p,me));});return true;}
    if(a.indexOf('delrow:')===0){p=a.split(':');var r=frDayRow(d,p[1],p[2]);if(r)frChange(function(){frSet(r,'del',true,me);});return true;}
    return false;
  }
  /* the daily report's fields; false when the field is not one of them */
  function frDayChange(t){
    var d=A3D_FR.day?frDayRec(A3D_FR.day):null,me=frMe(),k,v,p,r,n,it;
    if(t.hasAttribute('data-frd')){
      if(!d)return true;
      k=t.getAttribute('data-frd');v=t.value;
      if(k==='date'&&!/^\d{4}-\d\d-\d\d$/.test(v)){a3dToast('Pick a date');frPanelRender();return true;}
      if(k==='tu'&&v!=='F'&&v!=='C')return true;
      if(FR_DAY_F.indexOf(k)<0||k==='temps'||k==='sign'||k==='del')return true;
      v=String(v).slice(0,k==='delays'||k==='safety'||k==='visitors'||k==='inspections'||k==='deliveries'?2000:80);
      if(!frSame(d[k],v))frChange(function(){frSet(d,k,v,me);});
      return true;
    }
    if(t.hasAttribute('data-frrow')){
      p=t.getAttribute('data-frrow').split(':');r=frDayRow(d,p[0],p[1]);k=p[2];
      if(!r||FR_ROW_F[p[0]].indexOf(k)<0)return true;
      if(k==='n'||k==='hours'||k==='sta'||k==='soff'){
        n=t.value===''?null:+t.value;
        if(n!==null&&!(isFinite(n)&&(k==='sta'||k==='soff'||n>=0))){a3dToast('That is not a number this field takes');frPanelRender();return true;}
        v=n;
      }else v=String(t.value).slice(0,200);
      if(!frSame(r[k],v))frChange(function(){frSet(r,k,v,me);});
      return true;
    }
    if(t.hasAttribute('data-frrowpin')){
      r=frDayRow(d,'work',t.getAttribute('data-frrowpin'));it=frItem(t.value);
      if(!r||!it||!it.pin)return true;
      frChange(function(){
        frSet(r,'item',it.id,me);
        frSet(r,'where','Item #'+(frItemsShown(frData()).indexOf(it)+1)+(it.title?' '+it.title.slice(0,60):'')+(it.pin.name?', '+it.pin.name.slice(0,60):''),me);
        if(it.pin.sta!==null){frSet(r,'sta',Math.round(it.pin.sta*100)/100,me);frSet(r,'soff',it.pin.soff===null?null:Math.round(it.pin.soff*100)/100,me);}
      });
      return true;
    }
    return false;
  }
  /* D9's export: one CSV, to copy from into the agency's own system */
  function frCsvDownload(dayId){
    var R=frData(),d=dayId?frDayRec(dayId):null,s=frCsv(R,dayId||'',bimFmtStation);
    bimTriggerDownload(bimUtf8('\ufeff'+s),bimFileStem()+(d?'-daily-report-'+d.date:'-field-items-'+frToday())+'.csv','text/csv');
    a3dToast('Saved the CSV');
    return s;
  }
export { frCsvDownload, frDayAct, frDayChange, frDayHtml, frDaysHtml, frToday };
