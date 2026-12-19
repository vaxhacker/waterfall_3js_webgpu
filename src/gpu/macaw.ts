import { Matrix4, SphereGeometry, Vector3 } from 'three'

// X points along the flight path. The second material coordinate marks
// flight feathers so the wrist can lag behind the shoulder during a stroke.
export function macaw() {
  const vertices: number[] = []
  const sphere = new SphereGeometry(1, 14, 10)
  const vane = new SphereGeometry(1, 8, 6)
  const v = new Vector3(),
    n = new Vector3()
  const roll = new Matrix4()
  function part(
    color: number,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    angle = 0,
    wing = false,
    beak = false,
  ) {
    const geo = wing || color === 5 ? vane : sphere
    const p = geo.getAttribute('position'),
      indices = geo.getIndex()!
    roll.makeRotationY(angle)
    for (let k = 0; k < indices.count; k++) {
      v.fromBufferAttribute(p, indices.getX(k))
      n.set(v.x / a, v.y / b, v.z / c)
        .normalize()
        .applyMatrix4(roll)
      if (beak) v.y -= Math.max(0, v.x) ** 2 * 0.97
      if (wing) v.x *= 1 - Math.abs(v.z) * 0.39
      v.set(v.x * a, v.y * b, v.z * c).applyMatrix4(roll)
      vertices.push(x + v.x, y + v.y, z + v.z, n.x, n.y, n.z, color, +wing)
    }
  }
  part(0, 0, 0, 0, 0.247, 0.117, 0.11)
  part(0, 0.15, 0.073, 0, 0.135, 0.134, 0.113)
  part(0, 0.235, 0.139, 0, 0.111, 0.109, 0.107)
  part(4, 0.336, 0.127, 0, 0.074, 0.071, 0.068, 0, false, true)
  part(5, 0.326, 0.069, 0, 0.048, 0.032, 0.055)
  for (let i = -3; i <= 3; i++) {
    const l = 0.285 - Math.abs(i) * 0.037
    part(Math.abs(i) > 1 ? 2 : 0, -0.17 - l * 0.76, -0.043, i * 0.027, l, 0.014, 0.027, i * 0.037)
  }
  for (const side of [-1, 1]) {
    part(4, 0.257, 0.13, 0.085 * side, 0.073, 0.059, 0.027)
    part(5, 0.27, 0.151, 0.111 * side, 0.021, 0.021, 0.009)
    part(1, 0.27, 0.151, 0.118 * side, 0.013, 0.013, 0.007)
    part(5, 0.273, 0.151, 0.123 * side, 0.009, 0.01, 0.005)
    for (let j = 0; j < 3; j++)
      part(5, 0.24, 0.126 - j * 0.012, 0.109 * side, 0.033 - j * 0.004, 0.0018, 0.0026)
    part(5, -0.104, -0.09, 0.046 * side, 0.062, 0.019, 0.017)
    part(0, 0.018, 0.047, 0.157 * side, 0.156, 0.054, 0.175, 0.035 * side, true)
    for (let j = 0; j < 13; j++) {
      const f = j / 12
      const length = 0.226 - 0.065 * f
      part(
        j < 8 ? 2 : 3,
        0.044 - 0.254 * f,
        0.033 - 0.036 * f,
        side * (0.388 - 0.216 * f),
        0.034,
        0.012,
        length,
        -side * (0.14 + 0.94 * f),
        true,
      )
      part(
        1,
        0.084 - 0.229 * f,
        0.047 - 0.021 * f,
        side * (0.269 - 0.127 * f),
        0.044,
        0.018,
        length * 0.63,
        -side * (0.19 + 0.83 * f),
        true,
      )
      part(
        0,
        0.108 - 0.172 * f,
        0.064 - 0.017 * f,
        side * (0.198 - 0.104 * f),
        0.043,
        0.023,
        length * 0.47,
        -side * (0.17 + 0.78 * f),
        true,
      )
    }
  }
  sphere.dispose()
  vane.dispose()
  return new Float32Array(vertices)
}
