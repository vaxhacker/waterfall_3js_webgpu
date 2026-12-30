import { SHAPES, type ShapeId, type ShapeInfo } from '@waterfallsim/donut/math/shapes'
import type { UV } from '@waterfallsim/donut/math/measure'

export const easings = ['Linear','Smooth','Smoother','Sine','Ease in','Ease out'] as const
export const fronts = ['Together','Along U','Along V','From center','From edges','Diagonal','Wave'] as const
export const matches = ['Direct','Reverse U','Reverse V','Reverse both','Swap axes'] as const
export const motionDials = {
  delay: ['Stagger',0,85,1,'%'],
  spin: ['Spin',-360,360,1,'°'],
  twist: ['Twist',-360,360,1,'°'],
  lift: ['Lift',-1,1,.01,''],
  inflate: ['Swell',-80,80,1,'%'],
  ripple: ['Ripple height',0,.5,.01,''],
  waves: ['Ripple count',1,12,1,''],
} as const
export type MotionKey = keyof typeof motionDials
export type MorphStyle = Record<MotionKey,number> & {
  ease:typeof easings[number]
  front:typeof fronts[number]
  match:typeof matches[number]
}
export const defaultMotion: Readonly<MorphStyle> = Object.freeze({
  ease:'Linear',front:'Together',match:'Direct',delay:45,spin:0,twist:0,lift:0,inflate:0,ripple:0,waves:3,
})

export function validMotion(m:MorphStyle) {
  return !!m && easings.includes(m.ease) && fronts.includes(m.front) && matches.includes(m.match) &&
    Object.keys(m).length===Object.keys(defaultMotion).length &&
    (Object.keys(motionDials) as MotionKey[]).every(k => {
      const [,lo,hi,step] = motionDials[k]
      return Number.isFinite(m[k]) && m[k]>=lo && m[k]<=hi && (step!==1 || Number.isInteger(m[k]))
    })
}

export function unitUV(id:ShapeId, p:UV):UV {
  const {u,v} = SHAPES[id]
  return {u:(p.u-u.min)/(u.max-u.min),v:(p.v-v.min)/(v.max-v.min)}
}
export function nativeUV(id:ShapeId, p:UV):UV {
  const {u,v} = SHAPES[id]
  return {u:u.min+p.u*(u.max-u.min),v:v.min+p.v*(v.max-v.min)}
}
export function mapUV({u,v}:UV, match:MorphStyle['match']):UV {
  switch (match) {
    case 'Reverse U': return {u:1-u,v}
    case 'Reverse V': return {u,v:1-v}
    case 'Reverse both': return {u:1-u,v:1-v}
    case 'Swap axes': return {u:v,v:u}
    case 'Direct': return {u,v}
  }
}
export function easeMorph(t:number, curve:MorphStyle['ease']) {
  if (t<=0 || t>=1) return t<=0?0:1
  switch (curve) {
    case 'Linear': return t
    case 'Smooth': return t*t*(3-2*t)
    case 'Smoother': return t*t*t*(t*(t*6-15)+10)
    case 'Sine': return .5-.5*Math.cos(Math.PI*t)
    case 'Ease in': return t*t
    case 'Ease out': return t*(2-t)
  }
}

/** Position of one material point on the A→B rail. A stagger delays its
 * start, then shortens travel time so every point reaches B at t=1. */
export function localMix(style:MorphStyle,t:number,u:number,v:number) {
  if (style.front==='Together' || t<=0 || t>=1) return easeMorph(t,style.ease)
  const fraction = style.delay/100
  let rank:number
  switch(style.front) {
    case 'Along U': rank=u; break
    case 'Along V': rank=v; break
    case 'Diagonal': rank=(u+v)*.5; break
    case 'From center': rank=Math.hypot(u-.5,v-.5)*Math.SQRT2; break
    case 'From edges': rank=1-Math.hypot(u-.5,v-.5)*Math.SQRT2; break
    case 'Wave': rank=.5-.5*Math.cos(2*Math.PI*style.waves*u); break
  }
  return easeMorph((t-fraction*rank)/(1-fraction),style.ease)
}

/** Apply the same endpoint-preserving transform to a sampled vertex or a
 * point queried by a measuring instrument. f is localMix(), in [0,1]. */
export function deformXYZ(style:MorphStyle,u:number,v:number,f:number,
  ax:number,ay:number,az:number,bx:number,by:number,bz:number):[number,number,number] {
  if (f===0) return [ax,ay,az]
  if (f===1) return [bx,by,bz]
  const envelope = 4*f*(1-f)
  const radius = 1+style.inflate*.01*envelope
  const theta = (style.spin+style.twist*(v-.5))*envelope*Math.PI/180
  const x = radius*(ax+(bx-ax)*f), y = radius*(ay+(by-ay)*f)
  const c = Math.cos(theta), s = Math.sin(theta)
  const ripple = style.ripple ? style.ripple*Math.sin(2*Math.PI*(u*style.waves-f)) : 0
  return [x*c-y*s,x*s+y*c,az+(bz-az)*f+envelope*(style.lift+ripple)]
}

export interface ShapeTransition {
  source:ShapeId
  target:ShapeId
  t:number
  style:MorphStyle
}

export function morphPoint(m:ShapeTransition,p:UV):[number,number,number] {
  const {source,target,t,style} = m
  const unit = unitUV(source,p)
  const dest = nativeUV(target,mapUV(unit,style.match))
  const a = SHAPES[source].point(p.u,p.v)
  const b = SHAPES[target].point(dest.u,dest.v)
  return deformXYZ(style,unit.u,unit.v,localMix(style,t,unit.u,unit.v),...a,...b)
}

/** The most waves a morph can put over the whole of each coordinate. A front counts for the places it
 * sets off and arrives. How steep it is there is left to the measuring, which halves its steps. */
function waviness(style:MorphStyle) {
  const [u,v] = {
    Together:[0,0],'Along U':[2,0],'Along V':[0,2],Diagonal:[1,1],'From center':[2,2],'From edges':[2,2],
    Wave:[2*style.waves,0],
  }[style.front] as [number,number]
  return {u:3+(style.ripple?style.waves:0)+u,v:3+Math.abs(style.twist)/360+v}
}

/** A front can turn round between three places on a line, and leave a narrow band that none of them is in.
 * Where it turns is known. The answer is how far the mix there is from any mix the three have. */
function hiddenFront(m:ShapeTransition) {
  const {style,t,source} = m
  if (style.delay===0 || !['Wave','From center','From edges'].includes(style.front)) return
  return (from:UV,half:UV,to:UV) => {
    const [a,b,c] = [from,half,to].map(p => unitUV(source,p)) as [UV,UV,UV]
    // Paths run on past the end of a coordinate that wraps.
    const turn = Math.floor(b.u), du = c.u-a.u, dv = c.v-a.v
    const mix = (p:UV) => localMix(style,t,p.u-turn,p.v)
    let bend:UV|undefined
    if (style.front==='Wave') {
      const next = Math.ceil(Math.min(a.u,c.u)*2*style.waves)/(2*style.waves)
      if (next<Math.max(a.u,c.u)) bend = {u:next,v:b.v}
    } else {
      const along = -((a.u-turn-.5)*du+(a.v-.5)*dv)/(du*du+dv*dv)
      if (along>0 && along<1) bend = {u:a.u+along*du,v:a.v+along*dv}
    }
    if (!bend) return 0
    const x = mix(bend), seen = [mix(a),mix(b),mix(c)]
    return Math.max(0,x-Math.max(...seen),Math.min(...seen)-x)
  }
}

/** Only identify edges when both surfaces and the deformation agree.
 * An opening seam remains two distinct edges for picking and measuring. */
export function transitionChart(m:ShapeTransition): ShapeInfo {
  const a = SHAPES[m.source], b = SHAPES[m.target], style=m.style
  const swap = style.match==='Swap axes'
  const strip = a.family==='strip' || b.family==='strip'
  const stagger = style.front!=='Together' && style.delay!==0
  const alongU = stagger && ['Along U','Diagonal'].includes(style.front)
  const alongV = stagger && ['Along V','Diagonal'].includes(style.front)
  const mirror = a.family==='strip' && b.family==='strip' && !swap && !style.twist && !alongV
  const wrapsU = a.u.wraps && (swap?b.v:b.u).wraps && !alongU && (!strip || mirror)
  const wrapsV = a.v.wraps && (swap?b.u:b.v).wraps && !alongV && !style.twist && !strip
  return {...a, family:a.family==='strip' && !wrapsU?'tube':a.family,
    u:{...a.u,wraps:wrapsU},v:{...a.v,wraps:wrapsV},detail:waviness(style),hidden:hiddenFront(m),point:(u,v)=>morphPoint(m,{u,v})}
}
