"""V375: writes lots.json for e02: a real lot for each of eight Philadelphia districts, 400 m2 or more where there is one: a point inside the district polygon, then the parcels there"""
import json,urllib.parse,urllib.request
from concurrent.futures import ThreadPoolExecutor
B='https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/'
def q(s,**k):
    k['f']='json'; d=json.load(urllib.request.urlopen(urllib.request.Request(B+s+'/query',data=urllib.parse.urlencode(k).encode()),timeout=40)); 
    if 'error' in d: raise RuntimeError(d['error'])
    return d['features']
want={'RSA-5':(1000,2000),'RM-1':(1500,6000),'CMX-2':(1500,8000),'CMX-2.5':(3000,12000),'CMX-3':(8000,40000),'RM-4':(5000,60000),'CMX-4':(8000,40000),'ICMX':(8000,60000)}
def one(it):
    c,(a,b)=it
    for z in q('Zoning_BaseDistricts/FeatureServer/0',where="long_code='%s'"%c,outFields='long_code',outSR=4326,returnGeometry='true',resultRecordCount=12,orderByFields='Shape__Area DESC'):
        R=z['geometry']['rings']
        P=q('PWD_PARCELS/FeatureServer/0',where='gross_area>%d AND gross_area<%d'%(a,b),geometry=json.dumps({'rings':R[:1]}),geometryType='esriGeometryPolygon',inSR=4326,spatialRel='esriSpatialRelContains',outFields='gross_area',returnGeometry='false',returnCentroid='true',outSR=4326,resultRecordCount=30)
        if P:
            p=P[len(P)//2]; return c,[p['centroid']['y'],p['centroid']['x']],round(p['attributes']['gross_area'])
    return c,None,None
with ThreadPoolExecutor(4) as ex: L=list(ex.map(one,want.items()))
json.dump(L,open('lots.json','w')); print(*L,sep='\n')
