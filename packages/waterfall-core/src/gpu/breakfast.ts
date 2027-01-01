import { BoxGeometry, Vector3 } from 'three'

// Rounded enamel panels and brass inlays share the eight-float prop format.
// Mark the hinge side in the last lane for the vertex shader.
function kitchen(loose: boolean) {
  const out: number[] = []
  const normal = new Vector3(),
    p = new Vector3()
  function part(
    type: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
    hinge = 0,
    tilt = 0,
  ) {
    const segments = r > 0.055 ? 5 : r > 0.01 ? 3 : 1
    const shape = new BoxGeometry(w, h, d, segments, segments, segments)
    const a = shape.getAttribute('position'),
      index = shape.getIndex()!
    const hi = new Vector3(w / 2 - r, h / 2 - r, d / 2 - r),
      lo = hi.clone().negate()
    const axis = new Vector3(0, 0, 1)
    for (let i = 0; i < index.count; i++) {
      const j = index.getX(i)
      p.fromBufferAttribute(a, j)
      if (r) {
        normal.copy(p)
        p.clamp(lo, hi)
        normal.sub(p).normalize()
        p.addScaledVector(normal, r)
      } else normal.fromBufferAttribute(shape.getAttribute('normal'), j)
      if (tilt) {
        p.applyAxisAngle(axis, tilt)
        normal.applyAxisAngle(axis, tilt)
      }
      out.push(p.x + x, p.y + y, p.z + z, normal.x, normal.y, normal.z, type, hinge)
    }
    shape.dispose()
  }
  const slice = (y: number, z: number, pop: number) => {
    part(6, 0, y, z, 0.58, 0.54, 0.115, 0.055, pop)
    part(6, 0, y + 0.2, z, 0.65, 0.23, 0.116, 0.057, pop)
    for (const side of [-1, 1]) {
      part(7, 0, y + 0.023, z + 0.058 * side, 0.507, 0.49, 0.008, 0, pop)
      part(7, 0, y + 0.19, z + 0.058 * side, 0.553, 0.176, 0.009, 0, pop)
      if (loose) part(8, -0.045, y + 0.051, z + 0.079 * side, 0.18, 0.152, 0.043, 0.019, pop, 0.29)
    }
  }
  if (loose) slice(0, 0, 3)
  else {
    part(0, 0, 0, 0, 0.93, 0.614, 0.543, 0.109)
    part(1, 0, -0.259, 0, 0.95, 0.096, 0.56, 0.044)
    part(2, 0, -0.327, 0, 0.812, 0.069, 0.465, 0.033)
    part(1, 0, 0.282, 0, 0.76, 0.07, 0.421, 0.034)
    for (const side of [-1, 1]) {
      part(2, 0, 0.317, side * 0.093, 0.682, 0.015, 0.158, 0)
      part(3, 0, 0.329, side * 0.093, 0.62, 0.012, 0.128, 0)
      part(2, side * 0.464, 0.003, 0, 0.029, 0.269, 0.034, 0)
      part(1, side * 0.524, 0.038, 0, 0.13, 0.041, 0.037, 0)
      part(3, side * 0.583, 0.04, 0, 0.084, 0.082, 0.163, 0.038)
      part(1, 0, 0.002, 0.27 * side, 0.217, 0.144, 0.04, 0.019)
      part(2, 0, 0.002, 0.29 * side, 0.182, 0.11, 0.03, 0.014)
      for (let k = -1; k <= 1; k++) part(3, k * 0.046, 0, 0.31 * side, 0.022, 0.069, 0.02, 0)
      // Intake slots and a pair of black feet sit below the pilot lights.
      for (let k = -1; k <= 1; k++) part(2, 0, -0.115 + k * 0.028, 0.272 * side, 0.31, 0.011, 0.01, 0)
      part(2, side * 0.322, -0.381, 0, 0.095, 0.064, 0.37, 0.02)
      // Overlapping enamel flight feathers pivot about the case.
      for (let k = 0; k < 7; k++) {
        const long = 0.967 - 0.088 * k
        part(
          4 + (k % 2),
          side * (0.381 + long * 0.46),
          0.274 - 0.051 * k,
          0.012 - 0.052 * k,
          long,
          0.124,
          0.129,
          0.061,
          side,
          side * (0.513 - 0.127 * k),
        )
      }
    }
    slice(0.151, 0.093, 2)
  }
  return new Float32Array(out)
}
export const bread = () => kitchen(true)
export const toaster = () => kitchen(false)
