/* site-zone.js -- V373 (docs/work-orders/v373/SPEC.md): the site's time zone, the pure part: read from Open-Meteo's answer, and
   kept with the site's sun record. What the owner typed is never replaced; what the app found goes when the site moves. */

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
export { bimSzKeep, bimSzRead };
