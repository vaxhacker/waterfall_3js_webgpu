import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { ModelKit, type Point3 } from './kit'

// Length is measured from rump to snout. Positive Z faces forward.
// The body is one continuous loft, widening again just behind the eyes.
// Rows give Z, half width, underside and dorsal height in body lengths.
const crossSections = [
  [-0.49, 0.004, 0.146, 0.152],
  [-0.472, 0.087, 0.103, 0.216],
  [-0.421, 0.143, 0.057, 0.276],
  [-0.348, 0.186, 0.036, 0.336],
  [-0.24, 0.219, 0.021, 0.38],
  [-0.137, 0.235, 0.018, 0.396],
  [-0.044, 0.221, 0.024, 0.393],
  [0.048, 0.216, 0.041, 0.386],
  [0.125, 0.255, 0.064, 0.401],
  [0.213, 0.263, 0.079, 0.411],
  [0.298, 0.245, 0.097, 0.401],
  [0.376, 0.213, 0.132, 0.373],
  [0.436, 0.168, 0.171, 0.344],
  [0.479, 0.112, 0.207, 0.315],
  [0.502, 0.062, 0.237, 0.298],
  [0.51, 0.004, 0.264, 0.274],
] as const

// Wrap each ring without a seam. Ink identifies the articulated skin region.
function loft(kit: ModelKit, ink: number, rows: number, around: number,
  point: (t: number, u: number, row: number) => Vector3) {
  const positions = [], indices = []
  for (let j = 0; j <= rows; j++) {
    for (let k = 0; k < around; k++) {
      const a = j * around + k
      const b = j * around + (k + 1) % around
      positions.push(...point(j / rows, k * 2 * Math.PI / around, j).toArray())
      if (j < rows) indices.push(a, b, a + around, b, b + around, a + around)
    }
  }
  // Cap the tiny end rings and the concealed joint planes as well.
  const last = rows * around
  for (let k = 1; k < around - 1; k++) {
    indices.push(0, k + 1, k, last, last + k, last + k + 1)
  }
  const surface = new BufferGeometry()
  surface.setAttribute('position', new Float32BufferAttribute(positions, 3))
  surface.setIndex(indices)
  surface.computeVertexNormals()
  kit.add(surface, ink)
}

// The same contour rings describe every quality. Interpolate the loft
// before triangulation so the orbit, nape and lower jaw stay rounded.
function contour(u: number, field: number) {
  const i = Math.floor(u), t = u - i
  const sample = (k: number) => crossSections[Math.min(crossSections.length - 1, Math.max(0, i + k))]![field]!
  const a = sample(-1), b = sample(0), c = sample(1), d = sample(2)
  return b + t * 0.5 * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
}

export function frog(level: number) {
  const indices: number[] = []
  const kit = new ModelKit(indices)
  const sides = 6 + level * 5
  const rows = (crossSections.length - 1) * (1 + level)
  loft(kit, 0, rows, 16 + level * 14, (t, a) => {
    const u = t * (crossSections.length - 1)
    const z = contour(u, 0), width = contour(u, 1)
    const bottom = contour(u, 2), top = contour(u, 3)
    const x = -width * Math.sin(a), y = Math.cos(a)
    const jaw = y * (1 + Math.min(1, Math.max(0, 7 * z)) * 0.209 * (1 - y * y))
    const ridge = Math.exp(-730 * (Math.abs(x) - 0.65 * width) ** 2)
    const orbit = Math.exp(-59 * (z - 0.248) ** 2)
    return new Vector3(x, 0.5 * (top + bottom + jaw * (top - bottom)) +
      Math.max(0, y) * ridge * (0.012 + 0.047 * orbit), z)
  })
  for (const side of [-1, 1]) {
    const at = ([x, y, z]: Point3) => new Vector3(side * x, y, z)
    function bone(ink: number, start: Point3, end: Point3, radius: number,
      taper: number, bulge: number, bend = 0, toe = false) {
      const a = at(start), b = at(end)
      const axis = b.clone().sub(a).normalize()
      const x = new Vector3(0, 1, 0).cross(axis).normalize()
      const y = axis.clone().cross(x)
      loft(kit, ink, toe ? 3 + level : 5 + 2 * level, toe ? 4 + level : sides, (t, u) => {
        const r = radius * (1 + t * (taper - 1) + bulge * Math.sin(Math.PI * t))
        const p = a.clone().lerp(b, t)
        p.y += bend * Math.sin(t * Math.PI)
        return p.addScaledVector(x, r * Math.cos(u)).addScaledVector(y, r * Math.sin(u) * (toe ? 0.69 : 1))
      })
    }
    // Bony orbit and exposed cornea. The iris and eyelids follow the
    // cornea normal in the shader, so the two eyes face outwards.
    kit.ball([side * 0.162, 0.376, 0.246], [0.109, 0.116, 0.141], 1, 0, 8 + level * 9)
    kit.ball([side * 0.192, 0.395, 0.301], [0.078, 0.078, 0.078], 2, 0, 10 + level * 10)

    const hip: Point3 = [0.148, 0.169, -0.37]
    const knee: Point3 = [0.291, 0.131, -0.023]
    const heel: Point3 = [0.334, 0.069, -0.478]
    const ankle: Point3 = [0.399, 0.029, -0.179]
    // The outer calf folds back past the hip. Keep the knee and heel
    // rounded instead of ending both shafts along the cut plane.
    bone(3, hip, knee, 0.078, 0.94, 0.65, 0.037)
    kit.ball([side * knee[0], knee[1], knee[2]], [0.073, 0.075, 0.071], 3, 0, sides)
    bone(4, knee, heel, 0.068, 0.53, 0.49, -0.021)
    kit.ball([side * heel[0], heel[1], heel[2]], [0.038, 0.04, 0.044], 4, 0, sides)
    bone(5, heel, ankle, 0.033, 0.82, 0.05)
    const elbow: Point3 = [0.297, 0.151, 0.052]
    const wrist: Point3 = [0.321, 0.03, 0.271]
    bone(7, [0.176, 0.23, 0.153], elbow, 0.075, 0.71, 0.08)
    kit.ball([side * elbow[0], elbow[1], elbow[2]], [0.055, 0.052, 0.057], 7, 0, sides)
    bone(8, elbow, wrist, 0.047, 0.69, 0.36, -0.018)
    for (const fore of [true, false]) {
      const palm = fore ? wrist : ankle
      const ink = fore ? 9 : 6
      kit.ball([side * palm[0], 0.025, palm[2]], [0.049, 0.024, 0.047], ink, 0, sides)
      const digits = fore ? 4 : 5
      let previous: Point3 | undefined
      for (let i = 0; i < digits; i++) {
        const spread = i / (digits - 1) - 0.5
        const turn = (fore ? 0.29 : 0.58) + spread * 1.78
        const length = (fore ? 0.143 : 0.173) * (1 - 1.12 * spread ** 2)
        const tip: Point3 = [palm[0] + length * Math.sin(turn), 0.011, palm[2] + length * Math.cos(turn)]
        bone(ink, [palm[0] + spread * 0.054, 0.024, palm[2]], tip, 0.014, 0.47, 0.01, 0.009, true)
        if (level) kit.ball([side * tip[0], tip[1], tip[2]], [0.016, 0.009, 0.019], ink, 0, 6)
        if (!fore && previous) {
          // Scalloped webbing stops short of the free tips on the hind feet.
          const joint = at(palm)
          const a = joint.clone().lerp(at(previous), 0.72)
          const b = joint.clone().lerp(at(tip), 0.72)
          const scallop = a.clone().lerp(b, 0.5).lerp(joint, 0.35)
          scallop.y -= 0.006
          const web = new BufferGeometry().setFromPoints([joint, a, scallop, b])
          web.setIndex(side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2])
          web.computeVertexNormals()
          kit.add(web, ink)
        }
        previous = tip
      }
    }
  }
  return { vertices: kit.mesh(), indices: new Uint32Array(indices) }
}
