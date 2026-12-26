"""e06: Google's video model watches a public YouTube video and answers seven fixed questions about its interface.
GEMINI_API_KEY=... M=gemini-3.7-flash python3 e06-videos.py <video id> ...   Answers go to ./out/<id>.txt.
2026-12-25: 30 answered (table 4.9 of the note), 5 refused by Google (403). Free tier: 20 requests a day for each model."""
import json,os,re,sys,time,urllib.request,urllib.error
from concurrent.futures import ThreadPoolExecutor
K=os.environ['GEMINI_API_KEY']   # never written in this repository
MODEL=os.environ.get('M','gemini-3.7-flash')
IDS=sys.argv[1:]
os.makedirs('out',exist_ok=True)
P="""Watch this software video closely. I am studying how the interface behaves, not the marketing. Report only what is visible on screen or said, each with a timestamp [mm:ss]. Write "not shown" when something does not appear; never guess.
1. SCREEN: what is on the left, right, top, bottom; about how many tools or buttons are visible at once; what is hidden until needed; what changes when an object is selected.
2. DRAW AND EDIT: for each action shown (draw, select, move, turn, copy, push/pull, split, snap, edit points): the exact presses, what appears at the pointer (lengths, guides, highlights, typed numbers), and how many presses it took.
3. LIVE NUMBERS: which figures (area, storeys, units, cost) are on screen and whether they change during the drag or after.
4. KEYBOARD, right-click menus and typed values shown.
5. AI: where the box is, what is typed, what it does, whether it asks before changing.
6. ROUGH SPOTS: waits, spinners, cuts or speeded-up parts, mistakes, repeated tries.
7. Three things done unusually well for ease of use.
Under 450 words. Plain bullets."""
def one(v):
    f=f'out/{v}.txt'
    if os.path.exists(f): return v,'have'
    b=json.dumps({"contents":[{"parts":[{"file_data":{"file_uri":"https://www.youtube.com/watch?v="+v}},{"text":P}]}],"generationConfig":{"temperature":0.1}}).encode()
    for n in range(6):
        try:
            r=urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent',b,{'content-type':'application/json','x-goog-api-key':K})
            d=json.load(urllib.request.urlopen(r,timeout=300)); c=d['candidates'][0]
            t=''.join(p.get('text','') for p in c['content']['parts'] if not p.get('thought'))
            open(f,'w').write(t+f"\n\n[{MODEL} finish={c.get('finishReason')} tokens={d['usageMetadata'].get('promptTokenCount')}]"); return v,'ok'
        except urllib.error.HTTPError as e:
            m=e.read().decode(); e1=m
            if e.code not in(429,500,503): return v,f'{e.code} {m[:250]}'
            if 'PerDay' in m: return v,'DAILY LIMIT '+m[:600]
            s=re.search(r'"retryDelay": "(\d+)',m); time.sleep(min(int(s[1])+2 if s else 15*(n+1),70))
        except Exception as e: e1=repr(e); time.sleep(5)
    return v,'gave up '+e1[:300]
with ThreadPoolExecutor(5) as x:
    for v,s in x.map(one,IDS): print(v,s,flush=True)
