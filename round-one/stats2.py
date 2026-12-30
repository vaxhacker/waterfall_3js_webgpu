from pathlib import Path
import json,gzip,statistics as st,sys,csv,collections
p=Path(__file__).resolve().parent
suffix=sys.argv[1] if len(sys.argv)>1 else '1'
fields=['LayoutCount','ThreadTime','elapsed','p95','LayoutDuration','ScriptDuration','RecalcStyleDuration']
def group(file,kind):
 raw=[json.loads(s) for s in file.read_text().splitlines() if s]
 meta=raw.pop(0)
 z=collections.defaultdict(list)
 for item in raw:
  name=item.get('scene',item.get('work'))
  if 'scene' not in item:
   item.update(ThreadTime=item['thread'],LayoutCount=item['layouts'],LayoutDuration=item['layout'],p95=item['p95gap'])
  if item['pair']!=0:z[name,item['version']].append(item)
 for name in dict.fromkeys(k[0] for k in z):
  a,b=z[name,'base'],z[name,'next']
  if not (len(a)==len(b)==6):continue
  assert {tuple(x['endpoint']) for x in a+b}.__len__()==1
  if 'scene' in a[0]:
   assert all(x['events']==36 for x in a+b),[x['events'] for x in a+b]
   assert {tuple(x['pos']) for x in a+b}.__len__()==1
  print(name,'at',a[0]['endpoint'])
  rows=[]
  for field in fields+(['opening','openElapsed'] if name=='mixer' else []):
   if field not in a[0]:continue
   x=[r[field] for r in a]
   y=[r[field] for r in b]
   before=st.median(x)
   after=st.median(y)
   if not before:continue
   change=round((after/before-1)*100,1)
   better=sum(1 for i,j in zip(x,y) if j<i)
   text=lambda x:f'{st.median(x):.1f} ({min(x):.1f}–{max(x):.1f})'
   rows.append(f'| {name} | {field} | {text(x)} | {text(y)} | {change:+.1f}% | {better}/6 |')
   print(rows[-1])
  yield from rows
def summary():
 rows=['| Drag | Metric | 1.25.0 | Follow-up | Median change | Lower in |','| --- | --- | ---: | ---: | ---: | ---: |']
 for kind in ['samples','native']:
  f=p/(kind+suffix+'.jsonl')
  if f.exists():rows.extend(group(f,kind))
 (p/'summary.md').write_text('\n'.join(rows)+'\n')
if __name__=='__main__':summary()

