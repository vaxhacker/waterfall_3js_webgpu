import { PIT } from '../sim/hearth'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'

type Species = 'grass' | 'hemp' | 'fern' | 'shrub' | 'palm' | 'fungus' | 'bamboo'
const radius:Record<Species,number>={grass:.08,hemp:.146,fern:.136,shrub:.24,palm:.33,fungus:.11,bamboo:.18}
const siteLimit:Record<Species,number>={grass:3.1,hemp:2.1,fern:6.48,shrub:4.6,palm:2.8,fungus:2.7,bamboo:3.3}
const slope:Record<Species,number>={grass:1.36,hemp:.88,fern:1.62,shrub:1.22,palm:.78,fungus:1.4,bamboo:.93}
type Site={x:number,y:number,z:number,dx:number,dz:number}
const directions=[0,1,2,3,4,5,6,7].map(i=>[Math.cos(i*.25*Math.PI),Math.sin(i*.25*Math.PI)] as const)

export function bankPosition(s:Settings,x:number,z:number){
  return x*(1+(s.opening-1)*Math.min(1,Math.max(0,(z-s.bankStart)/6)))
}

// Place a root on a patch of supporting ground. A tall, narrow discontinuity
// in the height raster generally means this is the edge of a rock or wall.
// Nearby samples also distinguish a damp ledge from an isolated pinnacle.
export function plantSite(terrain:Terrain,x:number,z:number,species:Species,s?:Settings,attempts=1,avoid?:Site[]){
  const footprint=Math.max(terrain.spacing,radius[species])
  const wet=species==='fern'||species==='fungus'||species==='grass'
  const limit=siteLimit[species]
  let best:Site|undefined
  let score=-Infinity
  for(let i=0;i<attempts;i++){
    const u=directions[(i*3)%8]!
    const step=i===0?0:Math.max(.16,footprint)*(.84+Math.floor((i-1)/8)*1.69)
    const px=x+u[0]*step,pz=z+u[1]*step
    const y=terrain.at(px,pz)
    if(y<.054 || y>limit) continue
    if(s?.fire && Math.hypot(px-PIT.x,pz-PIT.z)<(species==='palm'?2.9:1.84))continue
    if(s?.altar && Math.abs(px+.52)<2.19 && Math.abs(pz-3.14)<1.66)continue
    if(avoid?.some(p=>(p.x-px)**2+(p.z-pz)**2<(species==='palm'?.73:.31)**2)) continue
    let support=0,variation=0,dx=0,dz=0
    for(const [ox,oz] of directions){
      const other=terrain.at(px+ox*footprint,pz+oz*footprint)
      const delta=(other-y)/footprint
      if(other<-.05||Math.abs(delta)>slope[species]+.51) continue
      support++
      dx+=delta*ox
      dz+=delta*oz
      variation+=Math.abs(delta)
    }
    if(support<(wet?5:6))continue
    dx*=2/support
    dz*=2/support
    const incline=Math.hypot(dx,dz)
    if(incline>slope[species])continue
    const moisture=Math.exp(-y*(s?.plantLayout==='Waterside'?2.3:1.23))
    const preference=wet||s?.plantLayout==='Waterside'?moisture:.68-.74*Math.abs(.4-moisture)
    const quality=.22*support+.48*preference-.4*incline-.073*variation-.86*step
    if(quality>score){
      score=quality
      best={x:px,y,z:pz,dx,dz}
      if(i===0 && support===8 && incline<.43) break
    }
  }
  return best
}

// Sample placement once for the whole tuft, never independently on leaf tips.
export function patchDensity(chance:number,x:number,z:number,layout:Settings['plantLayout']){
  if(layout==='Cultivated')return chance*.9
  const patch=.57*Math.sin(x*1.21+z*.83)+.28*Math.cos(z*2.3-x*.51)+.15*Math.sin(z*4.41+x*3.8)
  const gain=layout==='Grove'?.74:.35
  return Math.max(.003,Math.min(.992,chance+gain*patch*(1-Math.abs(2*chance-1))))
}

// The upstream reference strip is deformed later by riverBank(). Both the
// mesh and grass must start from the same height before that transformation.
export function riverGround(x:number,z:number){
  const d=-3.26-z
  const r=Math.abs(x+.72)
  const relief=Math.min(1,Math.max(0,(r-2.7)/2.2)+Math.max(0,(d-20)/3))
  const fold=.64*Math.sin(x*.8+z*.74)+.52*Math.cos(z*.64-x*.23)
  const rough=Math.sin(x*4.35+z*2.17)*Math.cos(z*3.71-x)*.24
  return 6.48+relief*(.55+fold+rough)-Math.max(0,r-10,1.7*(d-22))**1.45
}

export function rootedPatches(s:Settings,terrain:Terrain,data:Float32Array){
  const used:Site[]=[]
  for(let i=0;i<32;i++){
    const sign=i%2?1:-1
    const palm=i<16
    const z=i<6?[2.8,1.1,-1.35,-1.6,5.55,5.1][i]!:-1.45+((i*3.31)%8.65)
    const line=s.plantLayout==='Cultivated'
    const dz=line&&palm ? -1.9+Math.floor(i/2)*1.25 : z
    const distance=palm?4.03+(line?0:Math.sin(i*4)*.53):2.32+((i*.791)%1.37)
    const x=bankPosition(s,sign*distance-.52,dz)
    let site:Site|undefined
    for(let j=0;j<7&&!site;j++){
      const side=sign*(j%2===0?.21:-.21)
      site=plantSite(terrain,x+j*side,dz+Math.sin(j*2.74)*.17*j,palm?'palm':'fungus',s,25,used)
    }
    if(site)used.push(site)
    data.set(site?[site.x,site.y-(palm?.18:.068),site.z,sign]:[x,-100,dz,sign],4*i)
  }
}
