import glob,json,gzip,collections
from pathlib import Path
p=Path(__file__).resolve().parent
import sys
keys=['Layerize','Commit','Paint','RasterTask','Layout','UpdateLayoutTree','EventDispatch','V8.StackGuard','IntersectionObserverController::computeIntersections']
print('scenario',' '.join(s[:11] for s in keys))
for f in sorted(p.glob("*.json.gz")):
 if len(sys.argv)>1 and not any(k in f.name for k in sys.argv[1:]):continue
 try:rows=json.load(gzip.open(f))['traceEvents']
 except:continue
 stats=collections.defaultdict(int)
 for r in rows:
  if r['ph']=='X':
   stats[r['name']]+=r.get('tdur',0)
 print(f.stem.removesuffix('.json'),*[round(stats[k]/1000,1) for k in keys])
