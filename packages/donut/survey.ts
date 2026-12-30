import { betweenMove, circlePoint, directionOf, isMorph, measurePath, turnBetween, wrapPosition, type UV } from '@waterfallsim/donut/math'
import { readPoint, sceneShape, type Scene } from '@waterfallsim/donut/scene'

import { raysFor } from '@waterfallsim/donut/math/ray'
import { pinLegs, surveyFor } from '@waterfallsim/donut/math/pins'
import { polygon3, sightLine, angle3, cross, dot, measureCurve, norm, scale, subtract } from '@waterfallsim/sdk/geometry'

/** All lengths use the mathematical surface before display relief. */
export function point3(s: Scene, at: UV) {
  const sh = sceneShape(s)
  const p = wrapPosition(sh,at)
  return sh.point(p.u,p.v)
}

export function lengthEstimate(s: Scene, route: (f:number) => UV, segments = 512) {
  const sh = sceneShape(s)
  return measureCurve(f => {
    const p = wrapPosition(sh,route(f))
    return sh.point(p.u,p.v)
  },segments)
}

export function ruler(s: Scene, segments = 512) {
  const sh = sceneShape(s)
  const route = measurePath(sh,'between',s.probe,s.probe2,s.loop,s.loopSize,segments)
  const first = readPoint(s), last = readPoint(s,s.probe2)
  const a = directionOf(first), b = directionOf(last)
  return { ...lengthEstimate(s,route.pointAt,segments), ...betweenMove(sh,s.probe,s.probe2),
    first,last, phase: a === null || b === null ? null : turnBetween(a,b),
    separation:Math.hypot(last.x-first.x,last.y-first.y),
    angle:angle3(point3(s,s.probe),point3(s,s.pin),point3(s,s.probe2)), route }
}

export function compassPoint(s: Scene, degrees: number) {
  const sh = sceneShape(s)
  return circlePoint(sh,s.probe,s.loopSize,degrees/360)
}

/** On a morph a circle whose rays take too much work gets fewer segments (raysFor). */
export function arcRoute(s: Scene, full = false, segments = 512) {
  if (!Number.isInteger(segments) || segments < 2 || segments > 65536) throw RangeError('Invalid arc resolution')
  const sweep = full ? 360 : s.arcSweep
  const sh = sceneShape(s)
  if (isMorph(sh)) segments = raysFor(sh,s.probe,s.loopSize,segments)
  const routeAt = (f:number) => circlePoint(sh,s.probe,s.loopSize,(s.arcStart+f*sweep)/360)
  const pointAt = (f:number) => wrapPosition(sh,routeAt(f))
  if (!full || !isMorph(sh)) return { shape:sh,routeAt,pointAt,points:Array.from({length:segments+1},(_,i) => routeAt(i/segments)) }
  // A closed circle on a morph is the same circle whatever bearing it is drawn from: always these places,
  // and the start of the drawing between two of them.
  const ring = Array.from({length:segments},(_,i) => circlePoint(sh,s.probe,s.loopSize,i/segments))
  const start = (((s.arcStart%360)+360)%360)*segments/360, on = Number.isInteger(start), next = Math.ceil(start)
  const round = Array.from({length:segments},(_,i) => ring[(next+i)%segments]!)
  return { shape:sh,routeAt,pointAt,ring,points:on ? [...round,round[0]!] : [routeAt(0),...round,routeAt(0)] }
}
export function arcReading(s: Scene, full = false, segments = 512) {
  const route = arcRoute(s,full,segments)
  const radians = (full?360:s.arcSweep)*Math.PI/180
  const sh = route.shape
  const points = route.ring ? [...route.ring,route.ring[0]!] : route.points, n = points.length-1
  const length = isMorph(sh) ? measureCurve(f => {
    const p = wrapPosition(sh,points[Math.round(f*n)]!)
    return sh.point(p.u,p.v)
  },n) : lengthEstimate(s,route.pointAt,segments)
  const touchesBoundary = points.some(p => (['u','v'] as const).some(k =>
    !sh[k].wraps && (p[k] <= sh[k].min || p[k] >= sh[k].max)))
  return { ...length, route, radians, touchesBoundary, short:points.some(p => 'short' in p),
    flatLength:s.loopSize*Math.abs(radians), flatSector:.5*s.loopSize**2*radians,
    first:readPoint(s,route.pointAt(0)),last:readPoint(s,route.pointAt(1)) }
}

/** Local metric in native coordinates. Use the available side at a boundary.
 * A collapsed parameter direction cannot define a normal via this chart. */
export function inspectPoint(s: Scene, at = s.probe) {
  const sh = sceneShape(s)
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

/** Measure straight and coordinate-interpolated legs using the same rule as Ruler. */
export function measurePins(s: Scene, segments = 512) {
  const sh = sceneShape(s)
  const board = surveyFor(s)
  const points = board.pins.map(pin => ({ pin, ...inspectPoint(s,pin) }))
  let length = 0, chordSum = 0, ascent = 0, descent = 0
  const legs = pinLegs(board).map(({a,b}) => {
    const {du,dv} = betweenMove(sh,a,b)
    const path = (f:number) => ({u:a.u+du*f,v:a.v+dv*f})
    const estimate = lengthEstimate(s,path,segments)
    const line = sightLine(point3(s,a),point3(s,b))
    length += estimate.length
    chordSum += line.chord
    ascent += Math.max(0,line.rise)
    descent += Math.max(0,-line.rise)
    return {a,b,...estimate,...line,cumulative:length,mid:wrapPosition(sh,path(.5))}
  })
  return {points,legs,length,chordSum,ascent,descent,
    polygon: board.closed ? polygon3(points.map(p => p.xyz)) : null}
}

/** One row per stop, optionally followed by its outgoing leg. */
export function surveyCSV(s: Scene) {
  const {points,legs} = measurePins(s)
  const rows = ['shape,id,name,color,u,v,x,y,z,fieldX,fieldY,to,chord,path,cumulativePath,rise,run,azimuthDeg,elevationDeg,gradePercent,change']
  for (const [i,{pin,xyz,value}] of points.entries()) {
    const leg = legs[i]
    const name = (/^\s*[=+@-]/.test(pin.name) ? "'" : '') + pin.name
    rows.push([s.shapeId,pin.id,'"'+name.replaceAll('"','""')+'"',pin.color,pin.u,pin.v,...xyz,value.x,value.y,
      leg?.b.id,leg?.chord,leg?.length,leg?.cumulative,leg?.rise,leg?.run,leg?.azimuth,leg?.elevation,leg?.grade,leg?.change].join(','))
  }
  return rows.join('\r\n')+'\r\n'
}
