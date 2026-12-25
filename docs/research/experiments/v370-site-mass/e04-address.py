"""V370 e04: does an address found by Nominatim land inside a lot? Public buildings only, one search a second."""
import json,time,urllib.parse,urllib.request
def g(u):
    r=urllib.request.Request(u,headers={"User-Agent":"parcel-experiment/1.0","Origin":"https://example.org"});return json.loads(urllib.request.urlopen(r,timeout=25).read())
A="/query?f=json&where=1%3D1&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&returnGeometry=false&"
PH="https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/PWD_PARCELS/FeatureServer/0"
NY="https://services5.arcgis.com/GfwWNkhOj9bNBqoJ/arcgis/rest/services/MAPPLUTO/FeatureServer/0"
def lot(u,x,y,f,d=0):
    j=g(u+A+f"outFields={f}&geometry={x}%2C{y}"+(f"&distance={d}&units=esriSRUnit_Meter" if d else ""));return [a["attributes"][f] for a in j.get("features",[])]
for q,u,f in [("1901 Vine Street, Philadelphia",PH,"address"),("2600 Benjamin Franklin Parkway, Philadelphia",PH,"address"),("1234 Market Street, Philadelphia",PH,"address"),("400 North Broad Street, Philadelphia",PH,"address"),
  ("350 5th Avenue, New York",NY,"Address"),("476 5th Avenue, New York",NY,"Address"),("1000 5th Avenue, New York",NY,"Address"),("200 Eastern Parkway, Brooklyn",NY,"Address"),("120 Broadway, New York",NY,"Address")]:
    h=g("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q="+urllib.parse.quote(q));time.sleep(1.2)
    if not h: print(q,"| not found");continue
    x,y=h[0]["lon"],h[0]["lat"];i=lot(u,x,y,f);n=lot(u,x,y,f,60)
    print(q,"|",h[0]["type"],"| in:",i,"| within 60 m:",len(n))
