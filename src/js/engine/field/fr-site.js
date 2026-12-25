import { a3dToast } from '../core/app-util.js';
import { bimFmtStation } from '../site/alignment-profile.js';
import { bimFileStem } from '../io/project-file.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimMapOrigin } from '../map/map-tiles.js';
import { FR_STATUS_COLOR, frByC, frItemsShown, frSet } from './fr-model.js';
import { A3D_FR, frChange, frData, frDayRec, frImageHashes, frItem, frMe } from './fr-panel.js';
import { frCsvDownload } from './fr-day.js';
import { A3D_BIMG, bimBimgLoad } from '../sheets/board-images.js';

  /* ================= __acad3dV374e: the Field report on site =================
     docs/work-orders/v374/SPEC.md part E, on V363's record (the owner, 2026-12-25: the Field report, not a second list).
     What is open with the late ones first, one day added up, the site's weather for a day (Open-Meteo, when asked), and
     a day as a page to print. The first functions are pure: tests/unit/work-by-role.test.mjs. Days are the person's own
     days, not UTC's. An item is done when its status is Resolved or Closed. */
  function frDayKey(t){var d=new Date(t),p=function(n){return ('0'+n).slice(-2);};return isFinite(d.getTime())?d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()):'';}
  function frDone(it){return it.status==='Resolved'||it.status==='Closed';}
  /* the day its status was last set, for an item that is done; '' while it is open */
  function frDoneDay(it){return frDone(it)?frDayKey(it.f&&it.f.status?it.f.status.t:it.c):'';}
  function frLate(it,day){return !frDone(it)&&!!it.due&&it.due<day;}   /* due that day is not late */
  /* open: late first, by its day; then what is due, by its day; then the rest, newest first. done: the last done first */
  function frSiteLists(R){
    var L=frItemsShown(R);
    return {open:L.filter(function(it){return !frDone(it);}).sort(function(a,b){
        return a.due!==b.due?(!a.due?1:!b.due?-1:a.due<b.due?-1:1):-frByC(a,b);}),
      done:L.filter(frDone).sort(function(a,b){var x=frDoneDay(a),y=frDoneDay(b);return x===y?-frByC(a,b):x<y?1:-1;})};
  }
  /* one day added up: open and late are what they were at that day's end, not what they are now */
  function frDaySum(R,day){
    var s={day:day,opened:[],closed:[],open:0,late:0,photos:0,reports:0,crew:0};
    frItemsShown(R).forEach(function(it){
      var c=frDayKey(it.c),e=frDoneDay(it);
      if(c===day)s.opened.push(it.id);
      if(e===day)s.closed.push(it.id);
      if(c<=day&&(!e||e>day)){s.open++;if(it.due&&it.due<day)s.late++;}
      it.photos.forEach(function(p){if(frDayKey(p.at)===day)s.photos++;});
    });
    R.days.forEach(function(d){
      if(d.del||d.date!==day)return;
      s.reports++;s.photos+=d.photos.length;
      d.crews.forEach(function(r){if(!r.del)s.crew+=r.n||0;});
    });
    return s;
  }
  function frDaySumText(s){
    return s.opened.length+' opened, '+s.closed.length+' closed, '+s.open+' still open'+(s.late?', '+s.late+' late':'')+(s.photos?', '+s.photos+' photo'+(s.photos===1?'':'s'):'');
  }
  /* open items with a day, for Home and the calendar: {id, title, due} */
  function frDueItems(R){
    return R?frSiteLists(R).open.filter(function(it){return !!it.due;}).map(function(it){return {id:it.id,title:it.title||'(no title)',due:it.due};}):[];
  }

  /* ---- the day's weather, from Open-Meteo (CC BY 4.0; no key), asked only when pressed ----
     https://open-meteo.com/en/docs and /en/docs/historical-weather-api, read 2026-12-25. The forecast service keeps about
     three months; an older day is asked of the archive. The place is sent to two decimals, about a kilometre. */
  function frWxUrl(lat,lon,date,today){
    var ok=function(v,m){return typeof v==='number'&&isFinite(v)&&Math.abs(v)<=m;},age;
    if(!ok(lat,90)||!ok(lon,180)||!/^\d{4}-\d\d-\d\d$/.test(date||'')||date>today)return null;
    age=(Date.parse(today)-Date.parse(date))/864e5;
    return (age>85?'https://archive-api.open-meteo.com/v1/archive':'https://api.open-meteo.com/v1/forecast')+'?latitude='+lat.toFixed(2)+'&longitude='+lon.toFixed(2)+
      '&start_date='+date+'&end_date='+date+'&hourly=temperature_2m,weather_code,precipitation,snowfall,wind_speed_10m,wind_direction_10m&timezone=auto';
  }
  /* a WMO weather interpretation code in a word, as the service's documentation lists them */
  function frWxWord(c){
    return c===0?'Clear':c===1?'Mostly clear':c===2?'Partly cloudy':c===3?'Overcast':c<50?'Fog':c<60?'Drizzle':c<70?'Rain':c<80?'Snow':c<83?'Showers':c<90?'Snow showers':'Thunderstorms';
  }
  /* the answer as the report's fields, or null: the hours gone by only. The sky is what most of 7:00 to 17:00 had, the
     wind the strongest hour of it; the temperatures at 7:00, 12:00 and 16:00, or the last hour there is */
  function frWxDay(resp,nowMs,tu){
    var H=resp&&resp.hourly,T=H&&H.time,by={},sky='',n=0,mm=0,cm=0,W=null,temps=[],last=-1,F=tu==='F',now,num=function(k,i){var v=H[k]&&H[k][i];return typeof v==='number'&&isFinite(v)?v:null;},t,put;
    if(!Array.isArray(T))return null;
    now=new Date(nowMs+(resp.utc_offset_seconds||0)*1000).toISOString().slice(0,16);
    put=function(i){t=num('temperature_2m',i);if(t!==null)temps.push({time:T[i].slice(11,16),t:Math.round(F?t*9/5+32:t)});};
    T.forEach(function(k,i){
      var h=+String(k).slice(11,13),c=num('weather_code',i),v=num('wind_speed_10m',i),w;
      if(String(k)>now||num('temperature_2m',i)===null)return;
      last=i;mm+=num('precipitation',i)||0;cm+=num('snowfall',i)||0;
      if(h===7||h===12||h===16)put(i);
      if(h<7||h>17)return;
      if(c!==null){w=frWxWord(c);by[w]=(by[w]||0)+1;if(by[w]>=n){n=by[w];sky=w;}}
      if(v!==null&&(!W||v>W.v))W={v:v,d:num('wind_direction_10m',i)};
    });
    if(last<0)return null;
    if(!temps.length)put(last);
    if(!sky&&num('weather_code',last)!==null)sky=frWxWord(num('weather_code',last));
    return {sky:sky,precip:mm<0.05?'None':(F?(mm/25.4).toFixed(2)+' in':mm.toFixed(1)+' mm')+(cm>=0.1?', '+(F?(cm/2.54).toFixed(1)+' in':cm.toFixed(1)+' cm')+' of snow':''),
      wind:W?'to '+Math.round(F?W.v/1.609344:W.v)+(F?' mph':' km/h')+(W.d===null?'':' from the '+['N','NE','E','SE','S','SW','W','NW'][Math.round(W.d/45)%8]):'',temps:temps};
  }
  var FR_WX_BY=' (Open-Meteo)';   /* kept in the words themselves, so the credit goes where they go: the CSV, the print, a teammate */
  function frWxOwn(v){return !v||v.slice(-FR_WX_BY.length)===FR_WX_BY;}
  /* what is empty, or came from here before, is filled; what a person typed stays */
  function frWxFill(d,w,me){
    var n=0,own=!d.temps.length||(!!d.sky&&frWxOwn(d.sky));
    ['sky','precip','wind'].forEach(function(k){if(w[k]&&frWxOwn(d[k])&&frSet(d,k,w[k]+FR_WX_BY,me))n++;});
    if(own&&w.temps.length&&frSet(d,'temps',w.temps,me))n++;
    return n;
  }
  function frWxGet(id){
    var d=frDayRec(id),a=bimMapOrigin(),today=frDayKey(Date.now()),url;
    if(!d)return false;
    if(!a){a3dToast('Set up the site first (Site, on the path): the weather is asked for its place');return false;}
    url=frWxUrl(a.lat,a.lon,d.date,today);
    if(!url){a3dToast('That day has not come yet');return false;}
    a3dToast('Asking Open-Meteo for '+d.date);
    fetch(url).then(function(r){return r.json();}).then(function(j){
      var x=frDayRec(id),w,n=0;
      if(j&&j.error)throw new Error(String(j.reason||'the service refused').slice(0,160));
      w=frWxDay(j,Date.now(),x?x.tu:'C');
      if(!w)throw new Error('it has no hours for that day yet');
      if(!x||x.del)return;
      frChange(function(){n=frWxFill(x,w,frMe());});
      a3dToast(n?'The weather is filled in':'The weather was typed by hand and stays; clear a field to fill it from Open-Meteo');
    }).then(null,function(e){
      console.warn('[Field] The weather could not be read',e);
      a3dToast(navigator.onLine===false?'No network: the weather waits, everything else works':'Open-Meteo did not answer: '+(e&&e.message||'no reason given'));
    });
    return true;
  }

  /* ---- the first page: three buttons, today, what is open ---- */
  function frCamHtml(kind,id,words){
    return '<label class="a3d-frp-file a3d-frp-cam">'+words+'<input type="file" accept="image/*" capture="environment" data-frcam="'+kind+'" data-frid="'+bimEsc(id)+'"></label>';
  }
  function frSiteTop(){
    return '<div class="a3d-frp-go"><button type="button" class="pri" data-fract="additemnp">Punch item</button><button type="button" data-fract="newday">Daily report</button>'+frCamHtml('new','','Photo')+'</div>';
  }
  function frSiteRow(it,num,today){
    var p=it.pin,done=frDone(it),late=frLate(it,today);
    return '<li'+(late?' class="late"':'')+'><button type="button" class="a3d-frp-row" data-fropen="'+it.id+'"><span class="a3d-frp-dot" style="background:'+(FR_STATUS_COLOR[it.status]||'#888')+'"></span><b>#'+num+' '+bimEsc(it.title||'(no title)')+'</b>'+
      '<span class="a3d-frp-meta">'+(late?'<em>Late, due '+bimEsc(it.due)+'</em>, ':it.due&&!done?'due '+bimEsc(it.due)+', ':'')+(it.assignee?bimEsc(it.assignee)+', ':'')+bimEsc(it.kind)+', '+bimEsc(it.status)+
      (p&&p.name?', '+bimEsc(p.name):'')+(p&&p.sta!==null?', station '+bimFmtStation(p.sta):'')+(it.photos.length?', '+it.photos.length+' photo'+(it.photos.length===1?'':'s'):'')+
      (it.comments.length?', '+it.comments.length+' comment'+(it.comments.length===1?'':'s'):'')+(it.elem&&it.elem.cs[3]>0?', condition state 4':'')+'</span></button>'+
      '<button type="button" data-fract="'+(done?'reopen:':'closeit:')+it.id+'" aria-label="'+(done?'Open again':'Close')+' item '+num+'">'+(done?'Reopen':'Close')+'</button></li>';
  }
  function frSiteHtml(){
    var R=frData(),L=frSiteLists(R),all=frItemsShown(R),today=frDayKey(Date.now()),h=frSiteTop(),
      row=function(it){return frSiteRow(it,all.indexOf(it)+1,today);};
    h+='<div class="a3d-fop-note">'+(all.length?'<b>Today:</b> '+frDaySumText(frDaySum(R,today))+'.':'Nothing here yet. A punch item takes a photo, a few words and a place on the plan.')+'</div>';
    if(L.open.length)h+='<ol class="a3d-frp-list">'+L.open.map(row).join('')+'</ol>';
    if(L.done.length)h+='<div class="a3d-pfm-sec">Done ('+L.done.length+')</div><ol class="a3d-frp-list">'+L.done.map(row).join('')+'</ol>';
    return h+'<div class="a3d-fop-bar"><button type="button" data-fract="additem">Add a pin first, then the item</button>'+(all.length?'<button type="button" data-fract="listcsv">Save the list (CSV)</button>':'')+'</div>';
  }
  /* a daily report's top: the day added up, and what was opened and closed by name */
  function frDayTopHtml(d){
    var R=frData(),s=frDaySum(R,d.date),all=frItemsShown(R),name=function(id){var it=frItem(id);return '#'+(all.indexOf(it)+1)+' '+bimEsc(it.title||'(no title)');};
    return '<div class="a3d-fop-note"><b>Items that day:</b> '+frDaySumText(s)+'.'+(s.opened.length?'<br>Opened: '+s.opened.map(name).join('; '):'')+(s.closed.length?'<br>Closed: '+s.closed.map(name).join('; '):'')+'</div>'+
      '<div class="a3d-fop-bar"><button type="button" data-fract="weather">Fill in the weather</button><span class="a3d-frp-meta">A weather model\'s hours for the site, by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a> (CC BY 4.0). Needs a network.</span></div>';
  }
  /* this page's own buttons; false when the action is not one of them */
  function frSiteAct(a){
    var p=a.split(':'),it;
    if(a==='weather'){if(A3D_FR.day)frWxGet(A3D_FR.day);return true;}
    if(a==='printday'){if(A3D_FR.day)frDayPrint(A3D_FR.day);return true;}
    if(a==='listcsv'){frCsvDownload('');return true;}
    if(p[0]!=='closeit'&&p[0]!=='reopen')return false;
    it=frItem(p[1]);
    if(it){frChange(function(){frSet(it,'status',p[0]==='closeit'?'Closed':'Open',frMe());});a3dToast(p[0]==='closeit'?'Closed: '+(it.title||'the item')+' (Undo opens it again)':'Open again: '+(it.title||'the item'));}
    return true;
  }

  /* ---- on paper: one day, on A4 or Letter as the printer has it; imgs: the photos in memory, by hash ---- */
  function frDayPrintHtml(R,d,project,imgs){
    var E=bimEsc,s=frDaySum(R,d.date),all=frItemsShown(R),h='',ids=s.opened.concat(s.closed.filter(function(x){return s.opened.indexOf(x)<0;})),ph;
    function sec(t,b){if(b)h+='<h2>'+t+'</h2>'+b;}
    function para(v){return v?'<p>'+E(v).replace(/\n/g,'<br>')+'</p>':'';}
    function table(head,rows){return rows.length?'<table><tr>'+head.map(function(c){return '<th>'+c+'</th>';}).join('')+'</tr>'+rows.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+E(c===null||c===undefined?'':String(c))+'</td>';}).join('')+'</tr>';}).join('')+'</table>':'';}
    function live(k){return d[k].filter(function(r){return !r.del;});}
    sec('Weather',table(['Sky','Precipitation','Wind','Temperatures'],d.sky||d.precip||d.wind||d.temps.length?[[d.sky,d.precip,d.wind,d.temps.map(function(t){return t.time+' '+t.t+' \u00b0'+d.tu;}).join(', ')]]:[]));
    sec('People',table(['Company','Trade','Workers','Hours'],live('crews').map(function(r){return [r.who,r.trade,r.n,r.hours];})));
    sec('Equipment',table(['What','Number','Hours'],live('equip').map(function(r){return [r.what,r.n,r.hours];})));
    sec('Work done',table(['What','Where','Station'],live('work').map(function(r){return [r.what,r.where,r.sta===null?'':bimFmtStation(r.sta)];})));
    [['deliveries','Deliveries'],['visitors','Visitors'],['inspections','Inspections'],['delays','Delays'],['safety','Safety']].forEach(function(f){sec(f[1],para(d[f[0]]));});
    h+='<h2>Items</h2><p>'+frDaySumText(s)+'.</p>'+table(['No.','Item','Status','Who','Due','Where'],all.filter(function(it){return ids.indexOf(it.id)>=0;}).map(function(it){
      return [all.indexOf(it)+1,it.title||'(no title)',it.status,it.assignee,it.due,it.pin?it.pin.name:''];}));
    ph=d.photos.map(function(p){return [p,''];});
    all.forEach(function(it){it.photos.forEach(function(p){if(frDayKey(p.at)===d.date)ph.push([p,'#'+(all.indexOf(it)+1)+' '+(it.title||'')]);});});
    sec('Photos',ph.filter(function(x){return !!imgs[x[0].h];}).map(function(x){return '<figure><img src="'+imgs[x[0].h]+'" alt=""><figcaption>'+E(x[1]||x[0].by||'')+'</figcaption></figure>';}).join(''));
    return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>'+E(project+', daily report '+d.date)+'</title><style>@page{margin:14mm}body{font:12px/1.45 system-ui,"Segoe UI",sans-serif;color:#1d2126;margin:0}'+
      'h1{font-size:19px;margin:0}h2{font-size:13px;margin:14px 0 3px;border-bottom:1.5px solid #1d2126;break-after:avoid}p{margin:3px 0}table{border-collapse:collapse;width:100%}th,td{border:1px solid #c7ccd2;padding:3px 6px;text-align:left;vertical-align:top}th{background:#eef0f3}'+
      'figure{display:inline-block;width:47%;margin:4px 1% 4px 0;break-inside:avoid;vertical-align:top}img{width:100%;max-height:90mm;object-fit:contain}figcaption{font-size:10px;color:#565d66}</style></head><body>'+
      '<h1>'+E(project)+'</h1><p>Daily report, '+E(d.date)+(d.author?', by '+E(d.author):'')+'. '+(d.sign?'Signed by '+E(d.sign.name)+', '+E(d.sign.at.slice(0,16).replace('T',' '))+' UTC.':'Not signed.')+'</p>'+h+'</body></html>';
  }
  function frDayPrint(id){
    var d=frDayRec(id),w;
    if(!d)return false;
    w=window.open('','_blank');
    if(!w){a3dToast('The print window was blocked: allow pop-ups for this page and try again');return false;}
    bimBimgLoad(frImageHashes(frData()),function(){
      try{
        w.document.write(frDayPrintHtml(frData(),d,bimFileStem()||'Project',A3D_BIMG.data).replace('</body>','<script>window.onload=function(){window.focus();window.print();};<\/script></body>'));
        w.document.close();
      }catch(eW){console.warn('[Field] The day could not be put in the print window',eW);a3dToast('The day could not be printed: see the console');}
    });
    return true;
  }
  /* for the report binder: {items, days}, rows of text */
  function frBinder(R){
    if(!R)return null;
    var all=frItemsShown(R),L=frSiteLists(R);
    return {items:L.open.concat(L.done).map(function(it){return [String(all.indexOf(it)+1),it.title||'(no title)',it.status,it.assignee,it.due,it.pin?it.pin.name:'',String(it.photos.length)];}),
      days:R.days.filter(function(d){return !d.del;}).sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:frByC(a,b);}).map(function(d){
        return [d.date,d.author,d.sky,d.crews.filter(function(r){return !r.del;}).map(function(r){return (r.who||r.trade)+(r.n?' '+r.n:'');}).join(', '),
          d.work.filter(function(r){return !r.del;}).map(function(r){return r.what;}).join('; '),frDaySumText(frDaySum(R,d.date))];})};
  }
export {
  frBinder, frCamHtml, frDaySum, frDaySumText, frDayTopHtml, frDone, frDueItems, frSiteAct, frSiteHtml
};
