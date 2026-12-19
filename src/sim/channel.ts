import { Vector3, type Ray } from 'three'
import { riverFlow, riverVelocity } from './environment'
import type { Settings } from './settings'

// Keep the mean surface registered to channel.wgsl and falls.wgsl. Geometry
// upstream is deformed in the vertex stage, after terrain rasterization.
const x0 = -0.72
const y0 = 6.48
const z0 = -3.26
const saturate = (n: number) => Math.min(1, Math.max(0, n))
const smooth = (n: number) => {
  const u = saturate(n)
  return u * u * (3 - 2 * u)
}
const lerp = (a: number,b: number,t: number) => a + t * (b-a)

function center(s: Settings, d: number) {
  const t=saturate(d/s.riverLength)
  const head=smooth((t-.71)/.29)
  return x0 + s.meander*Math.min(1,s.riverLength/12)*(Math.sin(5*t)*smooth(t/.3)-.41*head)
}

function section(s: Settings,d: number) {
  const head=smooth((d/s.riverLength-.71)/.29)
  const taper=smooth(d/Math.min(4.5,s.riverLength*.51))
  const width=lerp(3.9*s.lip,s.riverWidth*(1+.052*Math.sin(d*1.45)+.033*Math.sin(d*2.7)),taper)
  return {
    x:center(s,d),
    half:width*(.5-.21*head),
    y:y0+s.riverGrade*d+.11*smooth(d/1.35),
  }
}

function sill(x: number,d: number) {
  return z0-d+(.115*Math.sin(x*2.11)+.053*Math.sin(x*5.18))*(1-smooth(d/1.45))
}

function relief(s: Settings,d: number,u: number) {
  const ledge=Math.sin(4.6*u+d*.67)
  const bar=Math.cos(5.1*u-d*1.32)
  const across=d+.48*ledge+u*.65+.24*bar
  const peak=Math.max(0,Math.cos(across*2.23+.73*Math.sin(d*.89-2.7*u)))
  const shoal=smooth((.69+bar*.67+Math.sin(8.7*u+d*.96)*.51)/1.27)
  return s.riverRiffles*peak*peak*lerp(.08,1,shoal)*smooth((d-.66)/1.58)
}

function lipX(s: Settings,d: number,u: number) {
  const amount=s.fallStrength*.01*(1-smooth(d/5))
  if(s.waterfallShape==='Victoria') return 3.1*u*amount
  if(s.waterfallShape!=='Horseshoe') return 0
  return 3.7*amount*(Math.sin(2.73*u)-1.75*u+17.6*u**5*(1-smooth(d/3)))
}

function lipZ(s: Settings,d: number,u: number) {
  const amount=s.fallStrength*.01*(1-smooth(d/5))
  if(s.waterfallShape==='Victoria') return (.23*Math.sin(12*u)+.17*Math.sin(27*u))*amount
  if(s.waterfallShape!=='Horseshoe') return 0
  return 3.7*amount*(1-Math.cos(2.73*u))
}

function level(s:Settings,d:number,base:number,shoal:number){
  const standing=shoal*Math.min(.18,.22*s.riverDepth)*s.rapids*saturate(Math.abs(riverVelocity(s)))
  return base+standing-.22*(1-smooth(riverFlow(s)/.35))*(1-smooth(d/.96))
}

/** A station in metres upstream, across in [-0.5, 0.5] from bank to bank. */
export function riverPoint(s: Settings,d: number,across=0) {
  const {x,y,half}=section(s,d)
  const lateral=x+2*half*across
  return new Vector3(lateral+lipX(s,d,across),level(s,d,y,relief(s,d,2*across)),sill(lateral,d)+lipZ(s,d,across))
}

function acrossAt(s:Settings,d:number,x:number,half:number){
  if(d>=5 || (s.waterfallShape!=='Horseshoe' && s.waterfallShape!=='Victoria')) return x/(2*half)
  if(s.waterfallShape==='Victoria') return x/(2*half+3.1*s.fallStrength*.01*(1-smooth(d/5)))
  // Invert the stretched sides of a horseshoe crest.
  let left=-.6, right=.6
  for(let i=0;i<12;i++){
    const u=(left+right)*.5
    if(u*2*half+lipX(s,d,u)<x) left=u
    else right=u
  }
  return (left+right)*.5
}

/** Inverse coordinates for the moving channel. The fast path for most of
 * the bed is just z0 − z. Only the last five metres need a crest solve. */
export function riverAt(s:Settings,x:number,z:number,padding=0){
  if(!s.riverEnabled || z>z0+(s.waterfallShape==='Horseshoe'?3.2:.58) || z<z0-s.riverLength || Math.abs(x-x0)>14) return
  const station=z0-z
  let d=station
  if(d<5 && (s.waterfallShape==='Horseshoe'||s.waterfallShape==='Victoria')) {
    let near=0,far=Math.min(5,s.riverLength)
    for(let i=0;i<12;i++){
      const mid=i===0 ? 0 : (near+far)*.5
      const sec=section(s,mid)
      const u=acrossAt(s,mid,x-sec.x,sec.half)
      const delta=sill(sec.x+u*2*sec.half,mid)+lipZ(s,mid,u)-z
      if(i===0 && delta<-.002) return
      if(delta>0) near=mid
      else far=mid
    }
    d=(near+far)*.5
  } else if(d<1.45){
    if(z>sill(x,0)) return
    for(let i=0;i<4;i++) d=Math.max(0,d+sill(x,d)-z)
  }
  if(d<0||d>s.riverLength) return
  const {x:middle,y,half}=section(s,d)
  const u=acrossAt(s,d,x-middle,half)
  if(Math.abs(u)>.5+padding/(2*half)) return
  const shoal=relief(s,d,2*u)
  const height=level(s,d,y,shoal)
  const bed=lerp(.18,s.riverDepth,smooth(d/2.9))*(1-.68*shoal)
  const margin=(.5-Math.abs(u))*2*half
  const slope=(center(s,d-.05)-center(s,d+.05))/.1
  const speed=riverVelocity(s)*(1-s.riverShear*.79*smooth((Math.abs(u)-.13)/.36))
  const vz=speed/Math.hypot(1,slope)
  return {d,u,height,margin,bed:y-bed,vx:slope*vz,vz}
}

/** Intersect the ray with the sloping river, including its standing waves.
 * Only descend through the near surface, so clicks below the brink still
 * reach the pool. Marching is confined to the river's narrow height band. */
export function pickRiver(ray:Ray,s:Settings):Vector3|null {
  if(!s.riverEnabled || ray.direction.y>=0 || ray.origin.y<y0-.23) return null
  const maxY=y0+.66+s.riverLength*s.riverGrade
  const from=Math.max(0,(maxY-ray.origin.y)/ray.direction.y)
  const to=Math.min(140,(y0-.23-ray.origin.y)/ray.direction.y)
  const p=new Vector3()
  const step=Math.max(.044,(to-from)/480)
  let prev=from
  for(let t=from;t<=to;t+=step){
    ray.at(t,p)
    const surface=riverAt(s,p.x,p.z)
    if(surface && p.y<=surface.height){
      if(p.y<surface.height-step-.005) return null
      let end=t
      for(let i=0;i<10;i++){
        const half=(prev+end)*.5
        ray.at(half,p)
        const sample=riverAt(s,p.x,p.z)
        if(sample && p.y<=sample.height) end=half
        else prev=half
      }
      return ray.at(end,p)
    }
    prev=t
  }
  return null
}

export type RiverContact=NonNullable<ReturnType<typeof riverAt>>

/** Impacts on the upper river are independent from the pool wave grid.
 * Pool a short jet's many tiny droplets into a single travelling crest. */
export class RiverWakes {
  readonly data=new Float32Array(8*4)
  private cursor=0
  clear(){
    this.cursor=0
    this.data.fill(0)
  }
  hit(p:Vector3,time:number,strength:number) {
    if(strength<=0) return
    const a=this.data
    for(let j=0;j<a.length;j+=4){
      if(a[j+3]!>0 && time-a[j+2]!<.07 && (p.x-a[j]!)**2+(p.z-a[j+1]!)**2<.26**2){
        a[j+3]=Math.min(1.8,Math.hypot(a[j+3]!,strength))
        return
      }
    }
    a.set([p.x,p.z,time,Math.min(1.8,strength)],this.cursor)
    this.cursor=(this.cursor+4)%a.length
  }
}
