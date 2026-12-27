"""Can water loss explain changes that look like pigment effects? Only the fresh and final observation of each mat are used."""
from spectra import *
names,data=read('raw.csv')
x=data[...,1:]
rgb=x@srgb.T
L=lab(x)
water=data[:,:,0,0]-data[:,:,-1,0]
a=L[:,:,0,1].mean(axis=1,keepdims=True)*np.ones_like(water)
change=L[:,:,-1,0]-L[:,:,0,0]
def corr(x,y):return np.corrcoef(x.ravel(),y.ravel())[0,1]
def within(x):return x-x.mean(axis=1,keepdims=True)
print('r pooled loss vs lightness',corr(water,change))
print('r within species loss vs lightness',corr(within(water),within(change)))
print('r group mean fresh a* vs loss',corr(a[:,0],water.mean(axis=1)))
result={}
for name,features in [('base',[]),('pigment',[a]),('water',[water]),('both',[a,water])]:
 X=np.stack([np.ones_like(water),*features],axis=-1)
 e=[]
 for i in range(9):
  mask=np.arange(9)!=i
  y=(rgb[mask,:,-1]-rgb[mask,:,0]).reshape(-1,3)
  slope=np.linalg.lstsq(X[mask].reshape(len(y),-1),y,rcond=None)[0]
  pred=rgb[i,:,0]+X[i]@slope
  err=lab(np.maximum(pred,0)@np.linalg.inv(srgb.T))-L[i,:,-1]
  e.append(np.linalg.norm(err,axis=1))
 result[name]=np.array(e)
 print(name,round(float(np.mean(e)),3),round(float(np.median(e)),3),np.mean(e,axis=1).round(2))
for i,n in enumerate(names):
 print(n,round(float(water[i].mean()),3),round(float(change[i].mean()),3),round(float(corr(water[i],change[i])),3))
print('mean difference linear minus single by leaving each test group out of the summary')
print(np.round([np.delete(result['pigment']-result['base'],i,axis=0).mean() for i in range(9)],3))
Path('moisture.json').write_text(json.dumps({k:v.tolist() for k,v in result.items()}))
