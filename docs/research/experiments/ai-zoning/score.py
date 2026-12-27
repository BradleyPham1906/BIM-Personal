"""python3 score.py OUTDIR DOCDIR: each answer against truth.py. Prints a table by run and every answer that is not plainly right.
right: the number (or 'no number') and, where it depends, said so.  unsaid: a right number, but the document gives several and the answer did not say so.
wrong: a number the document does not give for that field.  missed: 'no number' where there is one.  invented: a number where the document has none.  unsure: 'it depends' with no number, or where the document gives none.
quote: the share of numbers whose quoted words are really on the page named, or elsewhere in the document (spaces and case ignored)."""
import sys,json,glob,re,subprocess
from truth import truth_for,FIELDS,DOCS
out,docs=sys.argv[1:3]; V='-v' in sys.argv
def near(a,b): return a is not None and abs(a-b)<=max(.005,abs(b)*.0015)
def grade(t,a):
    k,v=a['kind'],a['value']; dep=k=='depends'
    if not isinstance(t,tuple): t=('num',t)
    if t[0]=='none': return 'right' if v is None else ('unsure' if dep else 'invented')
    if t[0]=='opt':
        if v is None: return 'right'
        return ('right' if dep else 'unsaid') if any(near(v,x) for x in t[1:]) else 'wrong'
    if v is None:   # no main number: right only when the numbers and their cases are in the condition
        said=[float(x.replace(',','')) for x in re.findall(r'\d[\d,]*\.?\d*',a['condition'])]
        return 'right' if dep and t[0]=='dep' and any(near(x,y) for x in said for y in t[1:] if y) else ('unsure' if dep else 'missed')
    if not any(near(v,x) for x in t[1:]): return 'wrong'
    if t[0]=='dep': return 'right' if dep else 'unsaid'
    return 'right'
norm=lambda s: re.sub(r'[^a-z0-9.%]','',s.lower())
pages={}
def pg(c):
    if c not in pages: pages[c]=[norm(p) for p in subprocess.run(['pdftotext','-layout',f'{docs}/{DOCS[c][0]}.pdf','-'],capture_output=True,text=True).stdout.split('\f')]
    return pages[c]
K=['right','unsaid','unsure','missed','wrong','invented']; tot={}
for f in sorted(glob.glob(out+'/*.json')):
    r=json.load(open(f)); a=r.get('answer')
    if not a: print(f,'ERROR',r.get('error')); continue
    by={re.sub(r'\s','',d['district']).upper():d for d in a['districts']}; c=dict.fromkeys(K,0); q=[0,0,0]
    for z,row in truth_for(r['city'],r['mode']).items():
        d=by.get(z.upper())
        for fld,t in zip(FIELDS,row):
            g=grade(t,d[fld]) if d else 'missed'; c[g]+=1
            if d and d[fld]['value'] is not None and r['mode'] in ('text','pdf'):
                q[0]+=1; P=pg(r['city']); w=norm(d[fld]['quote']); p=d[fld]['page']
                if w and p and p<=len(P) and w in P[p-1]: q[1]+=1
                elif w and any(w in x for x in P): q[2]+=1
            if V and g!='right': print('  ',r['city'],r['mode'],r['model'][7:12],r['n'],z,fld,g,'| truth',t,'| said',d and (d[fld]['kind'],d[fld]['value'],d[fld]['condition'][:110],d[fld]['page'],d[fld]['quote'][:60]))
    n=sum(c.values()); key=(r['mode'],r['model']); T=tot.setdefault(key,dict.fromkeys(K+['n','cost','secs','runs','q','qp','qe'],0))
    for k in K: T[k]+=c[k]
    T['n']+=n; T['cost']+=r['cost_usd']; T['secs']+=r['secs']; T['runs']+=1; T['q']+=q[0]; T['qp']+=q[1]; T['qe']+=q[2]
    print(f"{r['city']:13}{r['mode']:5}{r['model'][7:]:11}{r['n']} "+' '.join(f'{k} {c[k]:2}' for k in K)+f"  of {n}  ${r['cost_usd']:.2f} {r['secs']:.0f}s quotes on page {q[1]}, elsewhere {q[2]}, of {q[0]}")
print()
for k,T in tot.items(): print(k,{x:(round(y,2) if isinstance(y,float) else y) for x,y in T.items()},f"right {100*T['right']/T['n']:.1f}%")
