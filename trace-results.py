from pathlib import Path
import json,gzip,collections
p=Path(__file__).resolve().parent
def stats(filename):
 items=json.load(gzip.open(filename))['traceEvents']
 threads={(e['pid'],e['tid']):e['args']['name'] for e in items if e.get('name')=='thread_name'}
 stats=collections.Counter()
 for e in items:
  if e.get('ph')!='X': continue
  category=threads.get((e['pid'],e['tid']),'')
  stats[(category,e['name'])]+=e.get('tdur',0)
 return stats
lines=['| Window | Software compositor, draw and swap | Main thread, style and layout tree | Main thread, paint |','|---|---:|---:|---:|']
for scene,label in [('tool','WaterfallScript'),('console','Mixer'),('agate','Agate')]:
 paths=[p/f'timing-{v}-{scene}.json.gz' for v in ['base','next']]
 samples=[stats(f) for f in paths]
 cols=[]
 for thread,event in [('VizCompositorThread','Display::DrawAndSwap'),('CrRendererMain','UpdateLayoutTree'),('CrRendererMain','Paint')]:
  pair=[r[thread,event]/1000 for r in samples]
  cols.append(' → '.join('%.1f'%x for x in pair))
 lines.append(f'| {label} ([before]({paths[0].name}) · [after]({paths[1].name})) | '+' | '.join(cols)+' |')
print('\n'.join(lines))
