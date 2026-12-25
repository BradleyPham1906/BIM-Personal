"""V375 e04: 120 Philadelphia lots at random, each with the lots around it. A side with no other lot within reach of its middle faces a
street (or a gap). Which side is the front? The app takes the first one, whatever it is. And: is the lot on a corner?
     python3 -I e04-front.py"""
import json,math,random,urllib.parse,urllib.request,collections
from concurrent.futures import ThreadPoolExecutor
U='https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/PWD_PARCELS/FeatureServer/0/query'
def q(**k):
    k['f']='json'
    for t in (1,2,3):
        try:
            d=json.load(urllib.request.urlopen(urllib.request.Request(U,data=urllib.parse.urlencode(k).encode()),timeout=40))
            if 'error' in d: raise RuntimeError(d['error'])
            return d['features']
        except Exception:
            if t==3: raise
random.seed(3754)
ids=random.sample(range(1,547421),120)
L=q(objectIds=','.join(map(str,ids)),outFields='objectid',returnGeometry='true',outSR=4326)
M=111320.0
def simp(R):   # the app's own legs: corners that turn less than about 3 degrees are dropped
    R=R[:-1] if R[0]==R[-1] else R; out=[]
    for i in range(len(R)):
        a,b,c=R[i-1],R[i],R[(i+1)%len(R)]; u=(b[0]-a[0],b[1]-a[1]); v=(c[0]-b[0],c[1]-b[1]); n=math.hypot(*u)*math.hypot(*v)
        if n and abs(u[0]*v[1]-u[1]*v[0])/n>0.05: out.append(b)
    return out
def inside(p,R):
    o=False
    for i in range(len(R)):
        a,b=R[i-1],R[i]
        if (a[1]>p[1])!=(b[1]>p[1]) and p[0]<a[0]+(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1]): o=not o
    return o
def one(f):
    g=f['geometry']['rings'][0]; y0,x0=g[0][1],g[0][0]; k=math.cos(math.radians(y0)); to=lambda r:[((p[0]-x0)*k*M,(p[1]-y0)*M) for p in r]
    xs=[p[0] for p in g]; ys=[p[1] for p in g]; m=0.0002
    N=[to(r) for o in q(geometry='%f,%f,%f,%f'%(min(xs)-m,min(ys)-m,max(xs)+m,max(ys)+m),geometryType='esriGeometryEnvelope',inSR=4326,spatialRel='esriSpatialRelIntersects',outFields='objectid',returnGeometry='true',outSR=4326) if o['attributes']['objectid']!=f['attributes']['objectid'] for r in o['geometry']['rings']]
    R=simp(to(g))
    if len(R)<3: return None
    s=sum(R[i-1][0]*R[i][1]-R[i][0]*R[i-1][1] for i in range(len(R))); S=[]
    for i in range(len(R)):
        a,b=R[i],R[(i+1)%len(R)]; d=math.hypot(b[0]-a[0],b[1]-a[1]); n=((b[1]-a[1])/d,-(b[0]-a[0])/d) if s>0 else (-(b[1]-a[1])/d,(b[0]-a[0])/d)
        hit=0
        for t in (.25,.5,.75):
            c=(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
            if any(inside((c[0]+n[0]*r,c[1]+n[1]*r),q2) for q2 in N for r in (0.6,1.5,2.5)): hit+=1
        S.append((d,hit<2))
    st=[i for i,x in enumerate(S) if x[1] and x[0]>3]
    return {'sides':len(S),'street':len(st),'first':0 in st}
with ThreadPoolExecutor(6) as ex: R=[r for r in ex.map(one,L) if r]
n=len(R); print('lots',n); print('streets a lot:',sorted(collections.Counter(r['street'] for r in R).items()))
print('the first side faces a street: %d of %d'%(sum(r['first'] for r in R),n)); print('four sides exactly: %d'%sum(r['sides']==4 for r in R))
