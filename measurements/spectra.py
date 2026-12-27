"""Integrate published reflectance factors under D65 with the CIE 1931 2 degree observer. Run in the study directory."""
from pathlib import Path
import numpy as np,csv,hashlib,json
def table(name,expected):
 data=Path(name+'.csv')
 assert hashlib.md5(data.read_bytes()).hexdigest()==expected
 t=np.loadtxt(data,delimiter=',')
 return t[(t[:,0]>=360)&(t[:,0]<=830)]
observer=table('CIE_xyz_1931_2deg','17cca777db64b17170f06f67ce9d3ab7')
daylight=table('CIE_std_illum_D65','03d4eb9b837c60671627c946fb534deb')
assert np.array_equal(daylight[:,0],observer[:,0])
mat=daylight[:,1,None]*observer[:,1:]
mat/=mat[:,1].sum()
white=mat.sum(axis=0)
srgb=np.array([[3.2404542,-1.5371385,-.4985314],[-.9692660,1.8760108,.0415560],[.0556434,-.2040259,1.0572252]])
def lab(x):
 t=x/white
 f=np.where(t>(6/29)**3,np.cbrt(t),t*(29/6)**2/3+4/29)
 return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],axis=-1)
def color(x):
 y=np.clip(srgb@x,0,1)
 return '#'+''.join('%02x'%round(c*255) for c in np.where(y>.0031308,1.055*y**(1/2.4)-.055,12.92*y))
time=['0h','24h','48h','1w']
def read(name):
 with open(name,encoding='utf-8-sig') as f:
  r=csv.reader(f)
  for i in range(3):next(r)
  header=next(r)
  cols=[header.index('wl'+str(int(x))) for x in daylight[:,0]]
  data={}
  for row in r:
   label,sample,t=row[1].split()[1],int(row[2]),row[4]
   key=(label,sample,t)
   assert key not in data
   data[key]=[float(row[3]),*(np.array([float(row[j]) for j in cols])@mat)]
  assert len(data)==360
  species=sorted(set(k[0] for k in data))
  return species,np.array([[[data[sp,i,t] for t in time] for i in range(1,11)] for sp in species])
if __name__=='__main__':
 names,raw=read('raw.csv')
 _,smooth=read('smoothed.csv')
 water=raw[:,:,:,0]
 xyz=raw[:,:,:,1:]
 l=lab(xyz)
 de=np.linalg.norm(l-lab(smooth[:,:,:,1:]),axis=-1)
 print('Raw vs smoothed median/max dE',np.median(de),de.max())
 assert np.isfinite(raw).all()
 print('species, average moisture, fresh/dried L*a*b*, swatches, relative increase in luminance, pairs lighter')
 result=[]
 for i,name in enumerate(names):
  avg=xyz[i].mean(axis=0)
  delta=l[i,:,-1,0]-l[i,:,0,0]
  print(name,water[i].mean(axis=0).round(1),lab(avg)[[0,-1]].round(1).tolist(),[color(x) for x in avg],(avg[-1,1]/avg[0,1]).round(2),sum(delta>0))
  result.append(dict(species=name,water=water[i].mean(axis=0).tolist(),color=[color(x) for x in avg],lab=lab(avg).tolist(),rgb=(avg@srgb.T).tolist(),lighter=int(sum(delta>0)),delta=delta.tolist()))
 diff=l[:,:,-1]-l[:,:,0]
 print('mean Lab change',diff.mean(axis=(0,1)),'lighter',sum((diff[...,0]>0).flat))
 print('nonmonotone moisture',np.sum((np.diff(water,axis=2)>0).any(axis=2)))
 Path('means.json').write_text(json.dumps(result,indent=2))
 with open('observations.csv','w') as f:
  w=csv.writer(f)
  w.writerow(['species','sample','time','moisture_pct','L*','a*','b*','color','raw_vs_smoothed_DE76'])
  for i,name in enumerate(names):
   for j in range(10):
    for k,t in enumerate(time):w.writerow([name,j+1,t,water[i,j,k],*l[i,j,k],color(xyz[i,j,k]),de[i,j,k]])
