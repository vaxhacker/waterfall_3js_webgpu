from pathlib import Path
from statistics import median
from collections import defaultdict
import sys,json
p=Path(__file__).resolve().parent
def read(fn):
 lines=(p/f'{fn}.log').read_text().splitlines()
 if not lines:return {},[]
 return json.loads(lines[0]),[json.loads(x) for x in lines[1:] if x.startswith('{"scene"')]
def stats(fn):
 meta,data=read(fn)
 groups=defaultdict(list)
 print(fn,len(data))
 for row in data:
  row['all']=sum(row['cpus'].values())
  row.update(row['cpus'])
  if row['pair']>0:groups[row['scene'],row['version']].append(row)
 if not data:return
 lines=['| Gesture | Metric (ms) | Before | After | Median change | Improved pairs |','|---|---|---:|---:|---:|---:|']
 for scene in meta['names'].split(','):
  a,b=groups[scene,'base'],groups[scene,'next']
  n=len(a)
  if len(b)!=n or not n:continue
  for col in ['endpoint','pos','strips','events','switches','active','x','y','dx','dy']:
   values={str(x[col]) for x in a+b}
   assert len(values)==1,(col,values)
  for row in a+b:
   assert row['active']==meta['shared'] and row['events']==36 and row['strips']==35 and row['switches']==0 and not row['dragging'],row
  for i,(x,y) in enumerate(zip(a,b),1):assert x['pair']==y['pair']==i
  print(scene,n,a[0]['endpoint'])
  for k,key in [('elapsed','Elapsed'),('GPU','Chrome GPU process CPU'),('all','All Chrome CPU'),('ThreadTime','Renderer thread CPU'),('p95','95th percentile move gap'),('max','Longest move gap'),('first','First move gap'),('median','Median move gap'),('settle','Release through settle'),('RecalcStyleDuration','Style recalculation'),('LayoutDuration','Layout')]:
   x,y=([v[k] for v in z] for z in (a,b))
   win=sum(i<j for i,j in zip(y,x))
   diff=round((median(y)/median(x)-1)*100,1) if median(x) else None
   show=lambda x:f'{median(x):.1f} ({min(x):.1f}–{max(x):.1f})'
   lines.append(f'| {scene} | {key} | {show(x)} | {show(y)} | {diff}% | {win}/{n} |')
   print(f'{k} {median(x):.1f} {median(y):.1f} {diff}% {win}/{n}')
 if len(data)==(1+int(meta['cycles']))*len(meta['names'].split(','))*2:
  (p/f'{fn}-table.md').write_text('\n'.join(lines)+'\n')
for f in sys.argv[1:]:
 stats(f)

