from statistics import median
import sys,csv,json
from collections import defaultdict
rows=list(csv.DictReader(open(sys.argv[1])))
buckets=defaultdict(list)
for r in rows:buckets[(r['projection'],r['near'])].append(r)
data=[]
for (method,near),g in buckets.items():
 med=lambda key:median(float(x[key]) for x in g)
 metric=[median(float(r[k])/float(r['typical']) for r in g) for k in ('seam','peak')]+[med('ms')*1000,med('mean_abs_error')*100,med('normal_xy_mae')*100,med('frac_above_0.1')*100]
 data.append([method,near,*metric])
 print(method,near,len(g),' '.join(f'{m:.2f}' for m in metric))
json.dump(data,open(sys.argv[1]+'.summary.json','w'))
