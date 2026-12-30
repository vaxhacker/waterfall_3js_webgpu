from pathlib import Path
from PIL import Image,ImageChops,ImageStat
p=Path(__file__).resolve().parent
for tag in ('initial','moving','released','bank','mixed','reset'):
 a,b=(Image.open(p/(prefix+'-'+tag+'.png')).convert('RGB') for prefix in ('base','next'))
 assert a.size==b.size
 delta=ImageChops.difference(a,b)
 r,g,b=delta.split()
 hist=ImageChops.lighter(ImageChops.lighter(r,g),b).histogram()
 total=sum(hist)
 print(tag, 'different pixels',total-hist[0],'of',total, 'max',max(i for i,n in enumerate(hist) if n),'mean max channel difference',round(sum(n*i for i,n in enumerate(hist))/total,4),'>16',sum(hist[17:]),'bounds',delta.getbbox())
