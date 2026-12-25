"""V375 e01: 240 Philadelphia lots drawn at random. What the City's free services say of each: its district, the
limits of that district in ZoningCodeCharacteristics, and the overlays over it."""
import json,random,urllib.parse,urllib.request,collections,sys
from concurrent.futures import ThreadPoolExecutor
B='https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/'
def q(s,**k):
    k['f']='json'; u=B+s+'/query?'+urllib.parse.urlencode(k)
    for t in (1,2,3):
        try:
            d=json.load(urllib.request.urlopen(u,timeout=40))
            if 'error' in d: raise RuntimeError(d['error'])
            return d
        except Exception as e:
            if t==3: raise
random.seed(375)
rng=q('PWD_PARCELS/FeatureServer/0',where='1=1',outStatistics=json.dumps([{'statisticType':'max','onStatisticField':'objectid','outStatisticFieldName':'m'},{'statisticType':'min','onStatisticField':'objectid','outStatisticFieldName':'n'},{'statisticType':'count','onStatisticField':'objectid','outStatisticFieldName':'c'}]))['features'][0]['attributes']
print(rng)
ids=random.sample(range(rng['n'],rng['m']+1),320)
P=[]
for i in range(0,240,80): P+=q('PWD_PARCELS/FeatureServer/0',objectIds=','.join(map(str,ids[i:i+80])),outFields='gross_area',returnGeometry='false',returnCentroid='true',outSR=4326)['features']
T={f['attributes']['ZoningDist']:f['attributes'] for f in json.load(open('zoning-characteristics-2020.json'))['features']}
def one(f):
    c=f.get('centroid') or f.get('geometry'); g='%f,%f'%(c['x'],c['y']); k=dict(geometry=g,geometryType='esriGeometryPoint',inSR=4326,spatialRel='esriSpatialRelIntersects',returnGeometry='false')
    z=q('Zoning_BaseDistricts/FeatureServer/0',outFields='long_code',where='1=1',**k)['features']
    o=q('Zoning_Overlays/FeatureServer/0',outFields='overlay_name,type,code_section',where='1=1',**k)['features']
    return {'area':f['attributes']['gross_area'],'code':z[0]['attributes']['long_code'] if z else None,'over':[x['attributes']['overlay_name'] for x in o]}
with ThreadPoolExecutor(6) as ex: R=list(ex.map(one,P))
json.dump(R,open('e01.json','w'))
n=len(R); C=collections.Counter(r['code'] for r in R)
print('lots',n); print(C.most_common())
num=lambda s:bool(s) and s[0].isdigit()
h=[r for r in R if num(T.get(r['code'],{}).get('MaxHeight'))]; f=[r for r in R if num(T.get(r['code'],{}).get('MaxFAR'))]
e=[r for r in R if r in h or r in f]
print('a height %d, a FAR %d, either %d, no district %d, not in table %d'%(len(h),len(f),len(e),C[None],sum(1 for r in R if r['code'] and r['code'] not in T)))
O=collections.Counter(x[:90] for r in R for x in set(r['over'])); print('under an overlay',sum(1 for r in R if r['over'])); 
for k,v in O.most_common(30): print(v,k)
