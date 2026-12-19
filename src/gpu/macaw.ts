import { Vector3 } from 'three'

type Section = readonly [x: number, centerY: number, radiusY: number, radiusZ: number]
type Point = readonly [x: number, y: number, z: number]
type Patch = (u: number, v: number) => Vector3
const scarlet = 0,
  gold = 1,
  cobalt = 2,
  teal = 3,
  ivory = 4,
  charcoal = 5

// A macaw faces +X. The two wings extend along ±Z from the shoulder at
// y=.05. Keep the shared 32-byte vertex layout, including both material
// slots. The last float is zero on the body, or an exactly representable
// integer carrying the wing layer and two 8-bit feather coordinates.
export function macaw(quality = 2): Float32Array {
  const level = quality >= 2 ? 2 : quality >= 1 ? 1 : 0
  const detail = (low: number, high: number, ultra: number) => [low, high, ultra][level]!
  const data: number[] = []
  const pi = Math.PI

  function surface(color: number, cols: number, rows: number, sample: Patch, layer = 0, closed = false) {
    const grid: number[] = []
    const row = cols + 1
    const du = 0.001,
      dv = 0.001
    for (let j = 0; j <= rows; j++) {
      const v = j / rows
      for (let i = 0; i <= cols; i++) {
        const u = i / cols
        const p = sample(u, v)
        const a = sample(Math.min(1, u + du), v).sub(sample(Math.max(0, u - du), v))
        const b = sample(u, closed ? v + dv : Math.min(1, v + dv)).sub(
          sample(u, closed ? v - dv : Math.max(0, v - dv)),
        )
        const n = a.cross(b).normalize()
        if (!n.lengthSq()) n.set(0, Math.sin(v * 2 * pi), Math.cos(v * 2 * pi))
        const tag = layer ? layer * 65536 + Math.round(255 * u) * 256 + Math.round(255 * v) : 0
        grid.push(p.x, p.y, p.z, n.x, n.y, n.z, color, tag)
      }
    }
    function vertex(k: number) {
      for (let c = 0; c < 8; c++) data.push(grid[8 * k + c]!)
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const k = j * row + i
        vertex(k)
        vertex(k + 1)
        vertex(k + row)
        vertex(k + row)
        vertex(k + 1)
        vertex(k + row + 1)
      }
    }
  }
  // Elliptical cross sections allow a tapered chest, raised nape and a
  // curved upper mandible without seams between overlapping spheres.
  function loft(color: number, profile: Section[], sides: number, z = 0) {
    const count = profile.length - 1
    surface(
      color,
      count,
      sides,
      (u, v) => {
        const i = Math.min(count - 1, Math.floor(u * count))
        const a = profile[i]!,
          b = profile[i + 1]!
        const mix = (k: number) => a[k]! + (b[k]! - a[k]!) * (u * count - i)
        return new Vector3(
          mix(0),
          mix(1) + mix(2) * Math.sin(v * 2 * pi),
          z + mix(3) * Math.cos(v * 2 * pi),
        )
      },
      0,
      true,
    )
  }
  function oval(color: number, center: Point, radii: Point, rings: number) {
    // Leave finite polar rings so the vane normals stay well defined.
    surface(
      color,
      rings,
      rings * 2,
      (u, v) => {
        const angle = (u - 0.5) * (pi - 0.003)
        return new Vector3(
          center[0] + radii[0] * Math.sin(angle),
          center[1] + radii[1] * Math.cos(angle) * Math.sin(2 * pi * v),
          center[2] + radii[2] * Math.cos(angle) * Math.cos(2 * pi * v),
        )
      },
      0,
      true,
    )
  }
  loft(
    scarlet,
    [
      [-0.298, -0.031, 0.005, 0.007],
      [-0.229, -0.018, 0.049, 0.064],
      [-0.159, -0.012, 0.076, 0.091],
      [-0.064, -0.003, 0.099, 0.108],
      [0.033, 0.009, 0.116, 0.113],
      [0.095, 0.025, 0.119, 0.109],
      [0.156, 0.053, 0.111, 0.099],
      [0.195, 0.086, 0.107, 0.103],
      [0.233, 0.104, 0.103, 0.102],
      [0.27, 0.11, 0.094, 0.093],
      [0.298, 0.111, 0.076, 0.077],
      [0.321, 0.115, 0.045, 0.051],
      [0.334, 0.117, 0.006, 0.01],
    ],
    detail(9, 16, 24),
  )

  // Horn-coloured hook curling around a dark lower mandible. The tip
  // curves back into the bill instead of protruding straight forward.
  loft(
    charcoal,
    [
      [0.266, 0.061, 0.018, 0.029],
      [0.3, 0.062, 0.04, 0.057],
      [0.341, 0.057, 0.036, 0.051],
      [0.368, 0.064, 0.026, 0.039],
      [0.386, 0.077, 0.008, 0.014],
    ],
    detail(6, 10, 14),
  )
  loft(
    ivory,
    [
      [0.283, 0.138, 0.031, 0.042],
      [0.305, 0.134, 0.05, 0.062],
      [0.334, 0.134, 0.048, 0.067],
      [0.362, 0.127, 0.043, 0.06],
      [0.384, 0.112, 0.037, 0.046],
      [0.395, 0.088, 0.029, 0.03],
      [0.397, 0.061, 0.023, 0.016],
      [0.39, 0.038, 0.015, 0.008],
      [0.382, 0.023, 0.002, 0.001],
    ],
    detail(8, 12, 18),
  )
  for (const side of [-1, 1]) {
    const eye = detail(3, 5, 7)
    // Bare cheek, orbital rim, iris, pupil and a corneal catchlight.
    oval(ivory, [0.258, 0.108, 0.083 * side], [0.074, 0.058, 0.025], eye + 1)
    oval(charcoal, [0.266, 0.13, 0.106 * side], [0.018, 0.017, 0.005], eye)
    oval(gold, [0.266, 0.13, 0.11 * side], [0.0118, 0.0117, 0.0035], eye)
    oval(charcoal, [0.267, 0.13, 0.113 * side], [0.0077, 0.008, 0.0023], eye)
    if (level > 0) {
      oval(ivory, [0.27, 0.134, 0.115 * side], [0.0028, 0.0027, 0.0009], 3)
      oval(charcoal, [0.334, 0.16, 0.056 * side], [0.008, 0.004, 0.003], 3)
      // The fine lines of facial feathers follow the curved cheek.
      for (let j = 0; j < 4; j++) {
        surface(j === 0 ? scarlet : charcoal, detail(4, 7, 10), 1, (u, v) => {
          const x = 0.213 + 0.005 * j + u * (0.072 - 0.008 * j)
          const y = 0.108 - j * 0.009 - 0.006 * Math.sin(u * pi) + (v - 0.5) * 0.002 * (1 - 0.5 * u)
          const r = 1 - ((x - 0.258) / 0.074) ** 2 - ((y - 0.108) / 0.058) ** 2
          return new Vector3(x, y, side * (0.0836 + 0.025 * Math.sqrt(Math.max(0.01, r))))
        })
      }
    }
    // Feet tuck into the flank. Small opposed toes curl under the belly.
    oval(charcoal, [-0.131, -0.077, side * 0.043], [0.053, 0.014, 0.014], detail(3, 4, 5))
    if (level === 2)
      for (let k = -1; k <= 1; k++) {
        loft(
          charcoal,
          [
            [-0.194, -0.073, 0.001, 0.001],
            [-0.181, -0.081, 0.004, 0.004],
            [-0.165, -0.089, 0.005, 0.005],
            [-0.136, -0.091, 0.005, 0.005],
          ],
          6,
          side * (0.044 + 0.009 * k),
        )
      }
  }

  // Overlapping cambered vanes, swept back from the rachis with different
  // widths on the leading and trailing sides. The final third tapers to a tip.
  function vane(
    color: number,
    side: number,
    root: Point,
    tip: Point,
    width: number,
    arch: number,
    layer: number,
  ) {
    const [x, y, z] = root
    const dx = tip[0] - x,
      dy = tip[1] - y,
      dz = tip[2] - z
    const length = Math.hypot(dx, dz)
    const acrossX = dz / length,
      acrossZ = -dx / length
    surface(
      color,
      detail(4, 7, 10),
      detail(2, 4, 6),
      (u, v) => {
        const l = 2 * v - 1
        const taper = (0.54 + 0.46 * Math.sin(pi * u)) * (1 - 0.94 * u ** 5)
        const curl = 4 * u * (1 - u)
        const cross = width * (l * (1 - 0.16 * l) * taper + 0.24 * curl)
        return new Vector3(
          x + dx * u + acrossX * cross,
          y + dy * u + arch * curl + width * (0.19 - 0.24 * l * l) * taper,
          side * (z + dz * u + acrossZ * cross),
        )
      },
      layer,
    )
  }
  // Long central red rectrices, with shorter blue feathers fanned either side.
  const tails = detail(3, 4, 5)
  for (let j = -tails; j <= tails; j++) {
    const f = Math.abs(j) / tails
    vane(
      f > 0.59 ? cobalt : scarlet,
      Math.sign(j) || 1,
      [-0.15, -0.012 - 0.028 * f, 0.05 * f],
      [-0.728 + 0.241 * f ** 1.3, -0.084 - 0.023 * f, 0.125 * f],
      0.141 / tails,
      0.019,
      0,
    )
  }
  for (const side of [-1, 1]) {
    // Airfoil at the leading edge. The root sits inside the breast and
    // the outermost point follows the wrist instead of the shoulder.
    surface(
      scarlet,
      detail(5, 9, 14),
      detail(6, 10, 14),
      (u, v) => {
        const depth = 0.164 * (1 - 0.65 * u ** 2)
        const camber = 0.05 + 0.024 * Math.sin(pi * u) - 0.024 * u
        return new Vector3(
          0.013 + 0.06 * u + depth * Math.cos(2 * pi * v),
          camber + (0.048 - 0.037 * u) * Math.sin(2 * pi * v),
          side * (0.058 + 0.423 * u),
        )
      },
      5,
      true,
    )
    // The fan of long blue primaries opens beyond the wrist. Shorter
    // secondaries close the trailing edge back towards the body.
    const primaries = detail(6, 9, 10)
    for (let j = 0; j < primaries; j++) {
      const f = j / (primaries - 1)
      vane(
        cobalt,
        side,
        [0.138 - 0.148 * f, 0.041 + 0.015 * f, 0.348 - 0.071 * f],
        [0.068 - 0.357 * f, 0.016 - 0.034 * f, 0.658 + 0.029 * Math.sin(2 * pi * f) - 0.217 * f ** 1.7],
        0.37 / primaries,
        0.021,
        1,
      )
    }
    const secondaries = detail(5, 8, 11)
    for (let j = 0; j < secondaries; j++) {
      const f = j / (secondaries - 1)
      vane(
        j === 0 ? cobalt : teal,
        side,
        [0.027, 0.063, 0.298 - 0.174 * f],
        [-0.275 - 0.037 * Math.sin(f * pi), -0.006 - 0.022 * f, 0.447 - 0.324 * f],
        0.251 / secondaries,
        0.019,
        1,
      )
    }
    // Layered coverts form a curved gold band, narrower green edging
    // and a red shoulder. Offset the rows so their tips interlock.
    for (let row = 0; row <= level + 1; row++) {
      const count = detail(7, 11, 16) - row
      const pigment = row === 0 ? gold : row === 1 ? scarlet : row === 2 ? scarlet : teal
      const scale = [1, 0.7, 0.47, 1.13][row]!
      for (let j = 0; j < count; j++) {
        const f = (j + 0.22 * (row % 2)) / (count - 1 + 0.22 * (row % 2))
        const inward = f * f
        const startX = 0.151 - 0.081 * inward
        const startZ = 0.367 - 0.27 * f
        const base = row === 3 ? 0.056 : 0.067 + 0.014 * row
        vane(
          pigment,
          side,
          [startX, base, startZ],
          [
            startX - (0.076 + 0.221 * Math.sin(1.86 * f)) * scale,
            base - 0.027 - 0.021 * f,
            startZ + (0.166 - 0.128 * inward) * scale,
          ],
          0.419 / count,
          0.021,
          row === 0 ? 2 : row === 3 ? 1 : 3,
        )
      }
    }
    // A final short row merges the moving wing into the stationary neck.
    if (level === 2)
      for (let j = 0; j < 9; j++) {
        const f = j / 8
        vane(
          scarlet,
          side,
          [0.168 - 0.075 * f, 0.093, 0.064 + 0.09 * f],
          [0.083 - 0.23 * f, 0.043 - 0.019 * f, 0.108 + 0.055 * f],
          0.023,
          0.024,
          4,
        )
      }
  }
  return new Float32Array(data)
}
