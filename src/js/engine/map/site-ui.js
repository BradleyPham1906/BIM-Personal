
  /* ===== __acad3dV202u: the Site and Map interface (docs/work-orders/v202/SPEC.md, part B) =====
     What the Site bar, the Data layers dialog, the place card and the compass show, as pure functions;
     the DOM that draws them is WO-15 to WO-19. */

  /* WO-12: the Data layers dialog's cards, one per kind in kinds' order:
     {kind, title, say, source, on, count}. st is bimCtxSettings()'s shape, counts the last fetch's
     {kind:n} (or null); labels the kinds' titles. A kind not in labels is left out. Audit 2026-12-08:
     rewritten to the spec (its sentences; no kind beyond those asked); terrain's source is 3DEP's first (V202 part A) */
  var BIM_CTX_SAY={buildings:'Footprints raised to their height, with roofs where tagged',roads:'Streets, footways and cycleways as surfaces on the ground',
    water:'Rivers, lakes and the sea',green:'Parks, woods and grass',trees:'Single trees and rows of trees',rail:'Tracks, platforms and stations',
    airports:'Runways, taxiways and aprons',power:'Pylons and power lines',landuse:'What the land is used for, as a tint on the ground',terrain:'The ground, from elevation tiles',surface:'Heights of roofs and trees from Google\'s 15 m surface model'};
  function bimCtxCards(kinds,labels,st,counts){
    var out=[],i,k;
    if(!kinds||!kinds.length||!labels)return out;
    for(i=0;i<kinds.length;i++){
      k=kinds[i];
      if(!labels[k])continue;
      out.push({kind:k,title:labels[k],say:BIM_CTX_SAY[k]||labels[k],source:k==='terrain'?'USGS 3DEP (United States), AWS Terrain Tiles (Terrarium) elsewhere':(k==='surface'?'Google GEM-15 (CC BY 4.0)':'OpenStreetMap'),
        on:!!(st&&st.kinds&&st.kinds[k]),count:(counts&&typeof counts[k]==='number')?counts[k]:null});
    }
    return out;
  }
  /* WO-13: a context object's place card: {title, kind, rows:[[label,value],...], credit, osmUrl}.
     ctx is the object's o.context, name its o.name. null when ctx is missing. Audit 2026-12-08:
     rewritten to the spec (the heights, the kinds and the rows' order) */
  var BIM_PLACE_KIND={buildings:'Building',roads:'Road',water:'Water',green:'Green space',trees:'Tree',rail:'Railway',airports:'Airport',power:'Power',landuse:'Land use',terrain:'Terrain'};
  var BIM_PLACE_FROM={city:'measured',height:'OpenStreetMap height',levels:'storeys x 3 m',assumed:'assumed',gem15:'GEM-15 surface model'};
  function bimPlaceFacts(ctx,name){
    if(!ctx)return null;
    var t=ctx.tags||{},rows=[],u='',i,K=['building','amenity','highway','railway','landuse','leisure','natural','waterway'],ad;
    function num(v){return Math.round(v*100)/100;}
    if(typeof ctx.height==='number'&&isFinite(ctx.height))rows.push(['Height',num(ctx.height)+' m'+(BIM_PLACE_FROM[ctx.heightFrom]?' ('+BIM_PLACE_FROM[ctx.heightFrom]+')':'')]);
    if(t['building:levels'])rows.push(['Levels',String(t['building:levels'])]);
    if(t['addr:street']){ad=(String(t['addr:housenumber']||'')+' '+t['addr:street']).replace(/^\s+|\s+$/g,'');rows.push(['Address',ad]);}
    for(i=0;i<K.length;i++)if(t[K[i]]&&t[K[i]]!=='yes'){u=String(t[K[i]]).replace(/_/g,' ');break;}
    if(u)rows.push(['Use',u]);
    if(typeof ctx.width==='number'&&isFinite(ctx.width))rows.push(['Width',num(ctx.width)+' m']);
    if(ctx.bridge&&typeof ctx.deck==='number'&&isFinite(ctx.deck))rows.push(['Deck',num(ctx.deck)+' m over the ground']);
    if(t.start_date)rows.push(['Built',String(t.start_date)]);
    if(t.operator)rows.push(['Operator',String(t.operator)]);
    if(ctx.fetched)rows.push(['Fetched',String(ctx.fetched)]);
    return {title:t.name||name||'Unnamed',kind:ctx.bridge?'Bridge':(ctx.tunnel?'Tunnel':(BIM_PLACE_KIND[ctx.kind]||'Context')),rows:rows,
      credit:ctx.credit||null,osmUrl:(ctx.osm&&ctx.id!=null)?'https://www.openstreetmap.org/'+ctx.osm+'/'+ctx.id:null};
  }
  /* WO-14: the compass: the needle's angle in degrees, 0 to under 360, for the camera's yaw (radians,
     0 looking down -z, positive turning left) and the project's true north (degrees, clockwise);
     and its letter, N, NE, E, SE, S, SW, W or NW, for the way the camera faces. NaN in, null out. */
  function bimCompass(yaw,trueNorth){
    if(typeof yaw!=='number'||typeof trueNorth!=='number'||!isFinite(yaw)||!isFinite(trueNorth))return null;   /* audit 2026-12-08: not finite, as the spec says */
    var R=Math.PI/180;
    var deg=-yaw/R; // convert radians to degrees
    var h=((deg-trueNorth)%360+360)%360; // heading adjusted by trueNorth: 0=north, 90=east, etc
    var n=((360-h)%360+360)%360; // needle: opposite direction of heading
    var letter;
    if(h>=337.5||h<22.5)letter='N';
    else if(h<67.5)letter='NE';
    else if(h<112.5)letter='E';
    else if(h<157.5)letter='SE';
    else if(h<202.5)letter='S';
    else if(h<247.5)letter='SW';
    else if(h<292.5)letter='W';
    else letter='NW';
    return {needle:n,heading:h,letter:letter};
  }
export { bimCompass, bimCtxCards, bimPlaceFacts };
