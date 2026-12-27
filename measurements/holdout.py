from spectra import *
names,data=read('raw.csv')
rgb=data[...,1:]@srgb.T
truth=lab(data[...,1:])
def score(pred):
 return np.linalg.norm(lab(np.maximum(pred,0)@np.linalg.inv(srgb.T))-truth[:,:,-1],axis=2)
# Predict the final colour of every sample without any final colour from its species.
g=truth[:,:,0,1].mean(axis=1)
category=np.select([g>5,g< -7],[2,0],1)
results={}
for model in ['fixed','shift','pigment','linear']:
 pred=[]
 for i in range(len(names)):
  mask=np.arange(9)!=i
  if model=='pigment':mask&=category==category[i]
  r=rgb[mask]
  mu=r.mean(axis=(0,1))
  if model=='fixed':value=mu[-1]+np.zeros((10,3))
  else:
   delta=mu[-1]-mu[0]
   if model=='linear':
    # One coefficient for fresh colour on the red-green axis, plus intercept.
    design=np.stack((g,np.ones_like(g)),axis=-1)
    delta=design[i]@np.linalg.lstsq(design[mask],(r[:,:,-1]-r[:,:,0]).mean(axis=1),rcond=None)[0]
   value=rgb[i,:,0]+delta
  pred.append(value)
 err=score(np.array(pred))
 results[model]=err.tolist()
 print(model,round(float(err.mean()),3),round(float(np.median(err)),3),err.mean(axis=1).round(2))
print('class',category)
d=truth[:,:,-1,0]-truth[:,:,0,0]
rng=np.random.default_rng(710)
sims=[]
for i in range(10000):
 sp=rng.integers(0,9,size=(9,1))
 sims.append(d[sp,rng.integers(0,10,size=(9,10))].mean())
print('clustered bootstrap of mean delta L*',np.quantile(sims,[.025,.975]))
Path('unseen.json').write_text(json.dumps(results))
