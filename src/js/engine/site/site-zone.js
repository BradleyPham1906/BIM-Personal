import { BIM_SZ_ONE } from './zone-table.js';

/* site-zone.js -- V373 (docs/work-orders/v373/SPEC.md): the site's time zone, the pure part: read from Open-Meteo's answer, and
   kept with the site's sun record. What the owner typed is never replaced; what the app found goes when the site moves.
   V395 (docs/work-orders/v395/SPEC.md): where the zone comes from. A country that keeps one time all over is answered here, with no
   service; anywhere else the free services are asked in turn, the next one as soon as one fails or keeps us waiting. */

/* WO-02: the service's answer -> {tz, zone}: hours from UTC and the zone's IANA name; null when it holds no offset */
function bimSzRead(js){
  var o=js&&js.utc_offset_seconds;
  if(typeof o!=='number'||!isFinite(o)||o< -43200||o>50400)return null;
  return {tz:Math.round(o/36)/100,zone:String(js.timezone||'').replace(/^\s+|\s+$/g,'').slice(0,60)};
}
/* WO-03: the sun record with the zone got put in, or with the app's own zone taken out (got null); std: the zone's standard offset */
function bimSzKeep(sun,got,std){
  var o={},k,typed;
  for(k in sun)o[k]=sun[k];
  typed=typeof o.tz==='number'&&isFinite(o.tz)&&!o.tzAuto;
  delete o.zone;
  if(!typed){delete o.tz;delete o.tzAuto;}
  if(!got)return o;
  if(!typed){o.tz=typeof std==='number'?std:got.tz;o.tzAuto=true;}
  if(got.zone)o.zone=got.zone;
  return o;
}
/* V395: the zone of a country that keeps one time all over; '' for any other, and where the place is too far from that zone's hours to be
   the country's own land (Reunion and Guadeloupe are found as France). std: a zone's name -> its standard hours from UTC, or null */
function bimSzHome(cc,lon,std){
  var i,j,at,W,z,h;
  cc=String(cc||'').toLowerCase();
  if(!/^[a-z]{2}$/.test(cc)||typeof lon!=='number'||!isFinite(lon))return '';
  for(i=0;i<BIM_SZ_ONE.length;i++){
    at=BIM_SZ_ONE[i].indexOf('/');W=BIM_SZ_ONE[i].slice(at+1).split(' ');
    for(j=0;j<W.length;j++)if(W[j].slice(0,2)===cc){
      z=BIM_SZ_ONE[i].slice(0,at+1)+W[j].slice(2);h=std(z);
      if(h===null)return '';
      at=Math.abs(h-lon/15)%24;
      return Math.min(at,24-at)<=1.9?z:'';
    }
  }
  return '';
}
/* the services for a place, in the order they are asked: {host, url, gov}. The National Weather Service knows the United States only:
   cc says so where the country is known, else the place does */
function bimSzAsks(lat,lon,cc){
  var us=cc?String(cc).toLowerCase()==='us':(lat>=24.4&&lat<=49.5&&lon>= -125&&lon<= -66.9)||(lat>=51&&lat<=71.6&&lon<= -129)||(lat>=18.8&&lat<=28.5&&lon>= -178.5&&lon<= -154.7);
  var q='?latitude='+lat.toFixed(4)+'&longitude='+lon.toFixed(4)+'&timezone=auto';
  var L=[{host:'api.open-meteo.com',url:'https://api.open-meteo.com/v1/forecast'+q},{host:'air-quality-api.open-meteo.com',url:'https://air-quality-api.open-meteo.com/v1/air-quality'+q}];
  if(us)L.push({host:'api.weather.gov',url:'https://api.weather.gov/points/'+Math.round(lat*1e3)/1e3+','+Math.round(lon*1e3)/1e3,gov:true});
  return L;
}
/* the National Weather Service's answer -> {tz, zone}, in standard time; null when it names no zone this browser knows */
function bimSzReadGov(js,std){
  var z=js&&js.properties&&js.properties.timeZone,h=typeof z==='string'&&z?std(z):null;
  return typeof h==='number'?{tz:h,zone:z}:null;
}
/* the first good answer of ask(L[0]), ask(L[1]) ...: the next is asked when the newest fails, or has said nothing for wait ms. None:
   rejects with each one's error, in order */
function bimSzFirst(L,ask,wait){
  return new Promise(function(res,rej){
    var E=[],i=0,left=L.length,over=false,t=0;
    function end(f,v){over=true;clearTimeout(t);f(v);}
    function next(){
      var k=i;
      clearTimeout(t);
      if(over||k>=L.length)return;
      i++;
      if(i<L.length)t=setTimeout(next,wait);
      ask(L[k]).then(function(g){if(!over)end(res,g);},function(e){
        E[k]=e;left--;
        if(over)return;
        if(!left)end(rej,E);else if(k===i-1)next();
      });
    }
    next();
  });
}
export { bimSzAsks, bimSzFirst, bimSzHome, bimSzKeep, bimSzRead, bimSzReadGov };
