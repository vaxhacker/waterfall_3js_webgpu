import { betweenMove, circlePoint, directionOf, measurePath, SHAPES, turnBetween, wrapPosition, type UV } from '@waterfallsim/donut/math'
import { readPoint, type Scene } from '@waterfallsim/donut/scene'

import { angle3, cross, dot, measureCurve, norm, scale, subtract } from '@waterfallsim/sdk/geometry'

/** All lengths use the mathematical surface before display relief. */
export function point3(s: Scene, at: UV) {
  const sh = SHAPES[s.shapeId]
  const p = wrapPosition(sh,at)
  return sh.point(p.u,p.v)
}

export function lengthEstimate(s: Scene, route: (f:number) => UV, segments = 512) {
  return measureCurve(f => point3(s,route(f)),segments)
}

export function ruler(s: Scene, segments = 512) {
  const sh = SHAPES[s.shapeId]
  const route = measurePath(sh,'between',s.probe,s.probe2,s.loop,s.loopSize,segments)
  const first = readPoint(s), last = readPoint(s,s.probe2)
  const a = directionOf(first), b = directionOf(last)
  return { ...lengthEstimate(s,route.pointAt,segments), ...betweenMove(sh,s.probe,s.probe2),
    first,last, phase: a === null || b === null ? null : turnBetween(a,b),
    separation:Math.hypot(last.x-first.x,last.y-first.y),
    angle:angle3(point3(s,s.probe),point3(s,s.pin),point3(s,s.probe2)), route }
}

export function compassPoint(s: Scene, degrees: number) {
  const sh = SHAPES[s.shapeId]
  return circlePoint(sh,s.probe,s.loopSize,degrees/360)
}

export function arcRoute(s: Scene, full = false, segments = 512) {
  if (!Number.isInteger(segments) || segments < 2 || segments > 65536) throw RangeError('Invalid arc resolution')
  const sweep = full ? 360 : s.arcSweep
  const routeAt = (f:number) => compassPoint(s,s.arcStart+f*sweep)
  const pointAt = (f:number) => wrapPosition(SHAPES[s.shapeId],routeAt(f))
  return { routeAt,pointAt,points:Array.from({length:segments+1},(_,i) => routeAt(i/segments)) }
}
export function arcReading(s: Scene, full = false, segments = 512) {
  const route = arcRoute(s,full,segments)
  const radians = (full?360:s.arcSweep)*Math.PI/180
  return { ...lengthEstimate(s,route.pointAt,segments), route, radians,
    flatLength:s.loopSize*Math.abs(radians), flatSector:.5*s.loopSize**2*radians,
    first:readPoint(s,route.pointAt(0)),last:readPoint(s,route.pointAt(1)) }
}

/** Local metric in native coordinates. Use the available side at a boundary.
 * A collapsed parameter direction cannot define a normal via this chart. */
export function inspectPoint(s: Scene, at = s.probe) {
  const sh = SHAPES[s.shapeId]
  const derivative = (key:'u'|'v') => {
    const c = sh[key], h = (c.max-c.min)*1e-5
    const left = Math.max(c.min,at[key]-h), right = Math.min(c.max,at[key]+h)
    const atValue = (v:number) => sh.point(key==='u'?v:at.u,key==='v'?v:at.v)
    return scale(subtract(atValue(right),atValue(left)),1/(right-left))
  }
  const u = derivative('u'), v = derivative('v')
  const n = cross(u,v), area = norm(n)
  return { xyz:sh.point(at.u,at.v), value:readPoint(s,at), u,v,E:dot(u,u),F:dot(u,v),G:dot(v,v),
    area, normal:area<1e-11 ? null : scale(n,sh.outward/area) }
}
