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

/** Chord survey in a right-handed Cartesian frame. Azimuth runs from +X toward +Y. */
export function sightLine(a: XYZ, b: XYZ) {
  const delta = subtract(b,a)
  const [x,y,rise] = delta
  const run = Math.hypot(x,y), chord = norm(delta)
  return { delta, chord, run, rise,
    midpoint: scale(subtract(a,scale(b,-1)),.5),
    azimuth: run < 1e-12 ? null : (Math.atan2(y,x)*180/Math.PI + 360)%360,
    elevation: chord < 1e-12 ? null : Math.atan2(rise,run)*180/Math.PI,
    grade: run < 1e-12 ? null : 100*rise/run }
}

/** Triangle and unique planar circle through three points in space.
 * The measured arc goes from a through b to c and can exceed half a turn. */
export function threePointArc(a: XYZ, b: XYZ, c: XYZ) {
  const u = subtract(b,a), v = subtract(c,a), n = cross(u,v)
  const twiceArea = norm(n), angle = angle3(a,b,c)
  const span = Math.max(norm(u),norm(v),distance(b,c))
  const triangle = { angle, area: twiceArea/2, perimeter: norm(u)+norm(v)+distance(b,c) }
  if (angle === null || twiceArea <= 1e-10*span*span) return { ...triangle, circle: null }
  // Solve offset·u = |u|²/2, offset·v = |v|²/2 in the plane ⟂ n.
  const offset = scale(cross(subtract(scale(v,dot(u,u)),scale(u,dot(v,v))),n),.5/dot(n,n))
  const radius = norm(offset), radians = 2*(180-angle)*Math.PI/180
  return { ...triangle, circle: { center: subtract(a,scale(offset,-1)), radius, radians,
    length: radius*radians, sector: .5*radius*radius*radians } }
}

/** Signed projections of the closed chord polygon, plus unsigned triangle
 * areas from the first vertex. Concave or folded fans may overlap. */
export function polygon3(vertices: readonly XYZ[]) {
  let vector: XYZ = [0,0,0]
  let fanArea = 0, perimeter = 0
  for (const [i,p] of vertices.entries()) {
    const q = vertices[(i+1)%vertices.length]!, origin = vertices[0]!
    perimeter += distance(p,q)
    const area = scale(cross(subtract(p,origin),subtract(q,origin)),.5)
    vector = [vector[0]+area[0],vector[1]+area[1],vector[2]+area[2]]
    fanArea += norm(area)
  }
  return { vector, projectedArea: norm(vector), fanArea, perimeter }
}
