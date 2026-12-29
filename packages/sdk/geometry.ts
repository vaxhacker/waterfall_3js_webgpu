export type XYZ = readonly [number, number, number]
export const subtract = (p: XYZ,q: XYZ): XYZ => [p[0]-q[0],p[1]-q[1],p[2]-q[2]]
export const dot = (p: XYZ,q: XYZ) => p[0]*q[0]+p[1]*q[1]+p[2]*q[2]
export const scale = (p: XYZ,f:number): XYZ => [p[0]*f,p[1]*f,p[2]*f]
export const cross = (a:XYZ,b:XYZ): XYZ => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const norm = (p:XYZ) => Math.hypot(...p)
export const distance = (p: XYZ,q: XYZ) => norm(subtract(p,q))

export function angle3(a: XYZ, vertex: XYZ, b: XYZ) {
  const p = subtract(a,vertex), q = subtract(b,vertex)
  if (norm(p) < 1e-12 || norm(q) < 1e-12) return null
  return Math.atan2(norm(cross(p,q)),dot(p,q))*180/Math.PI
}

/** Sample a 3D curve on [0,1]. Compare its inscribed polygon with the
 * polygon at half resolution. The difference is not an error bound. */
export function measureCurve(route: (f:number) => XYZ, segments = 512) {
  if (!Number.isInteger(segments) || segments < 2 || segments > 65536 || segments%2) throw RangeError('Use 2 to 65536 even segments')
  const start = route(0)
  if (!start.every(Number.isFinite)) throw RangeError('Invalid curve point')
  let last = start, prior = start, length = 0, coarse = 0
  for (let i = 1; i <= segments; i++) {
    const next = route(i/segments)
    if (!next.every(Number.isFinite)) throw RangeError('Invalid curve point')
    length += distance(last,next)
    if (i%2 === 0) { coarse += distance(prior,next); prior = next }
    last = next
  }
  return { length, chord:distance(start,last), change:Math.abs(length-coarse), segments }
}
