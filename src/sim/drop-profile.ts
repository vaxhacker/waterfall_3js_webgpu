import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const beadShape=defineDials({
  dropAspect:[1,'Drop length',0.4,3,0.01,'×','Change the length along the flight direction and narrow the other two axes. One is round at rest. The base ellipsoid keeps its volume.'],
  dropTaper:[0,'Drop taper',-100,100,1,'%','Narrow the tail with positive values or the leading edge with negative values. Heat, foam and mist use separate shapes.'],
  dropWaist:[0,'Drop waist',0,90,1,'%','Pinch the middle to form two connected lobes. This changes the visible surface, not the collision radius.'],
  dropBend:[0,'Drop bend',-100,100,1,'%','Bend the profile sideways along the direction of motion. The drop centre follows its original trajectory.'],
  dropPulse:[0,'Drop oscillation',0,100,1,'%','Let the length breathe as the drop flies. Each bead starts at a different phase. Zero holds the chosen length.'],
  dropHertz:[2.4,'Drop frequency',0,12,0.05,'Hz','Set cycles per simulation second when oscillation is active. Zero holds the initial phase.'],
})
export type DropProfile=typeof beadShape.defaults
export function shapeUniforms(s: DropProfile) {
  return [s.dropAspect,s.dropTaper*.01,s.dropWaist*.01,s.dropBend*.01,s.dropPulse*.004,2*Math.PI*s.dropHertz,+(!!s.dropWaist||!!s.dropTaper||!!s.dropBend),0]
}
export function dropletRadius(s:Pick<Settings,'dropMin'|'dropMax'|'dropBias'>,quantile:number) {
  // For uniform quantiles q, the mean of q^b is ∫₀¹ q^b dq = 1/(b+1). From 2 to 42
  // mm with bias 2, the median radius is 12 mm and the mean is 15.33 mm. The 0.001
  // converts to metres.
  return .001*(s.dropMin+(s.dropMax-s.dropMin)*quantile**s.dropBias)
}

/** Half-width and offset at a normalized station. Positive y points
 * forward along the drop's path. Match shapeAt() in drop-profile.wgsl. */
export function shapeAt(s:DropProfile,y:number){
  const r2=Math.max(0,1-y*y)
  const taper=1-.009* Math.max(0,-y*s.dropTaper)
  // At y = 0.5 only (3/4)⁴ ≈ 32% of the waist adjustment remains. The y² bend
  // shifts both tips to the same side.
  const waist=1-.01*s.dropWaist*r2**4
  const offset=.004*s.dropBend*y*y
  const width=taper*waist
  return {offset,width,radius:Math.sqrt(r2)*width}
}

/** Same shape reference as bodiesVS(). Radius is sampled before nozzle
 * and lens effects. Values are semiaxes in mm, speed in metres per second. */
export function dropSample(s:Settings,quantile=.5,time=0,speed=5,seed=.5) {
  const radius=1000*dropletRadius(s,quantile)*s.beads
  const strain=s.stretch*s.variance*.01*(.27+seed)*speed/(9+s.tension*.064)
  // At 100% pulse the length multiplier ranges from 0.6 to 1.4. Each transverse
  // radius scales by 1/√length, so x²y stays at radius³ before taper and waist
  // reshape the outline.
  const pulse=1+s.dropPulse*.004*Math.sin(2*Math.PI*(time*s.dropHertz+seed))
  const length=(1+strain)*s.dropAspect*pulse
  return {radius,x:radius/Math.sqrt(length),y:radius*length}
}
