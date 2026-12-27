from spectra import *
names,raw=read('raw.csv')
xyz=raw[:,:,:,1:]
rgb=xyz@srgb.T
shades=lab(xyz)
train=[0,2,4,6,8]
test=[1,3,5,7,9]
# Color classes defined from the initial sample means, never from a dry-stage observation.
initial=shades[:,train,0].mean(axis=1)
classes=np.select([initial[:,1]>5,initial[:,1]<-7],[2,0],1)
print('training a*',initial[:,1].round(1),'classes',classes)
for i in range(3):
 c=classes==i
 a=rgb[c][:,train].mean(axis=(0,1))
 print('class',i,np.array(names)[c],'means',a[[0,-1]].round(4).tolist(),'difference',(a[-1]-a[0]).round(4))
print('change in lightness by stage',np.median(shades[...,0]-shades[:,:,0:1,0],(0,1)))
x=rgb[:,train]
mean=x.mean(axis=(0,1))
cases={}
for variant in ['fixed','shift','paired','specimen']:
 pred=np.zeros((9,5,3))
 for i in range(9):
  mask=np.ones(9,bool) if variant in ['fixed','shift'] else (classes==classes[i])
  if variant=='specimen':mask=np.arange(9)==i
  group=x[mask].mean(axis=(0,1))
  pred[i]=group[-1] if variant=='fixed' else rgb[i,test,0]+group[-1]-group[0]
 target=shades[:,test,-1,:]
 err=np.linalg.norm(lab(np.maximum(pred,0)@np.linalg.inv(srgb.T))-target,axis=2)
 print(variant,'avg dE',np.mean(err).round(2),'med',np.median(err).round(2),'by species',np.mean(err,1).round(2))
 cases[variant]=err.tolist()
Path('validation.json').write_text(json.dumps(cases))
