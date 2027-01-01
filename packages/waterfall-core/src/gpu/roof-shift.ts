// Indexed profiles in metres. Each moving section has its own joint at
// (0,0,0), with a sign for left/right. Overlapping cuffs and folds cover
// the hinge even when a knee bends on the return swing.
type Ring = readonly [height: number, depth: number, width: number, forward?: number]

function mesh() {
  const vertices: number[] = []
  const indices: number[] = []
  function box(mat: number, bone: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const centre = [x, y, z],
      radii = [w / 2, h / 2, d / 2]
    for (let face = 0; face < 3; face++)
      for (const side of [-1, 1]) {
        const first = vertices.length / 8
        const normal = [0, 0, 0]
        normal[face] = side
        for (let corner = 0; corner < 4; corner++) {
          const p = centre.slice()
          const u = (face + 1) % 3,
            v = (face + 2) % 3
          p[face] = centre[face]! + side * radii[face]!
          p[u] = centre[u]! + (corner === 1 || corner === 2 ? 1 : -1) * radii[u]! * side
          p[v] = centre[v]! + (corner < 2 ? -1 : 1) * radii[v]!
          vertices.push(...p, ...normal, mat, bone)
        }
        indices.push(first, first + 1, first + 2, first, first + 2, first + 3)
      }
  }
  function profile(mat: number, bone: number, rings: readonly Ring[], count = 10) {
    const first = vertices.length / 8
    for (const [row, [y, rx, rz, dx = 0]] of rings.entries()) {
      const a = rings[row - 1] ?? rings[row]!,
        b = rings[row + 1] ?? rings[row]!
      for (let i = 0; i < count; i++) {
        const theta = (i * 2 * Math.PI) / count
        const c = Math.cos(theta),
          s = Math.sin(theta)
        // The cross product of the profile and the elliptical tangent.
        const nx = rz * c,
          nz = rx * s
        const run = (b[3] ?? 0) - (a[3] ?? 0) + c * (b[1] - a[1])
        const ny = -(nx * run + nz * s * (b[2] - a[2])) / (b[0] - a[0])
        const k = 1 / Math.hypot(nx, ny, nz)
        vertices.push(dx + rx * c, y, rz * s, nx * k, ny * k, nz * k, mat, bone)
        if (!row) continue
        const prev = first + (row - 1) * count
        const l = prev + i,
          r = prev + ((i + 1) % count)
        indices.push(l, l + count, r, r, l + count, r + count)
      }
    }
    for (const end of [0, rings.length - 1]) {
      const [y, rx, rz, dx = 0] = rings[end]!
      const base = vertices.length / 8
      const sign = end ? 1 : -1
      for (let i = 0; i < count; i++) {
        const theta = (-sign * i * 2 * Math.PI) / count
        vertices.push(dx + rx * Math.cos(theta), y, rz * Math.sin(theta), 0, sign, 0, mat, bone)
        if (i > 1) indices.push(base, base + i - 1, base + i)
      }
    }
  }
  return {
    box,
    profile,
    result: () => ({ vertices: new Float32Array(vertices), indices: new Uint32Array(indices) }),
  }
}

const canvas = 0,
  coat = 1,
  tape = 2,
  leather = 3,
  skin = 4,
  hardHat = 5,
  gasket = 6,
  visor = 7
const metal = 8,
  zinc = 9,
  lamp = 10,
  brick = 11,
  trim = 12

export function roofWorker() {
  const { profile, box, result } = mesh()
  // High collar, layered storm jacket, reflective yoke and utility belt.
  profile(
    canvas,
    1,
    [
      [-0.086, 0.088, 0.136],
      [-0.05, 0.127, 0.192],
      [0.055, 0.137, 0.189],
      [0.134, 0.122, 0.173],
    ],
    12,
  )
  profile(
    coat,
    1,
    [
      [0.03, 0.148, 0.195],
      [0.074, 0.152, 0.199],
      [0.099, 0.133, 0.187],
      [0.128, 0.146, 0.196],
      [0.185, 0.134, 0.189],
      [0.32, 0.149, 0.207],
      [0.415, 0.141, 0.217],
      [0.463, 0.119, 0.213],
      [0.503, 0.092, 0.115],
    ],
    14,
  )
  profile(
    tape,
    1,
    [
      [0.184, 0.138, 0.195],
      [0.229, 0.143, 0.201],
    ],
    14,
  )
  profile(
    tape,
    1,
    [
      [0.382, 0.149, 0.219],
      [0.418, 0.145, 0.221],
    ],
    14,
  )
  profile(
    canvas,
    1,
    [
      [0.464, 0.113, 0.137],
      [0.512, 0.119, 0.128],
      [0.541, 0.11, 0.123],
    ],
    12,
  )
  profile(
    leather,
    1,
    [
      [0.069, 0.157, 0.204],
      [0.112, 0.156, 0.203],
    ],
    12,
  )
  box(trim, 1, 0.148, 0.092, 0, 0.024, 0.041, 0.064)
  box(canvas, 1, 0.147, 0.309, -0.075, 0.038, 0.112, 0.092)
  box(gasket, 1, 0.159, 0.356, -0.075, 0.028, 0.019, 0.096)
  box(leather, 1, -0.064, 0.084, 0.196, 0.097, 0.154, 0.058)
  box(leather, 1, 0.145, 0.315, 0, 0.012, 0.213, 0.012)
  // Neck, jaw, cheekbones, nose, dark protective lenses and a projecting brim.
  profile(
    skin,
    2,
    [
      [-0.036, 0.066, 0.062],
      [0.053, 0.068, 0.064],
      [0.075, 0.082, 0.071, 0.026],
      [0.112, 0.094, 0.084, 0.017],
      [0.172, 0.105, 0.087],
      [0.24, 0.087, 0.078],
    ],
    12,
  )
  profile(
    gasket,
    2,
    [
      [0.063, 0.071, 0.079, -0.029],
      [0.115, 0.087, 0.088, -0.027],
      [0.21, 0.093, 0.09, -0.026],
    ],
    10,
  )
  profile(
    skin,
    2,
    [
      [0.113, 0.013, 0.019, 0.112],
      [0.127, 0.018, 0.019, 0.115],
      [0.161, 0.01, 0.018, 0.103],
    ],
    7,
  )
  profile(
    visor,
    2,
    [
      [0.141, 0.095, 0.088, 0.019],
      [0.156, 0.101, 0.09, 0.018],
      [0.18, 0.1, 0.091, 0.017],
    ],
    12,
  )
  profile(
    gasket,
    2,
    [
      [0.181, 0.124, 0.108],
      [0.203, 0.127, 0.11],
    ],
    12,
  )
  profile(
    hardHat,
    2,
    [
      [0.187, 0.158, 0.124, 0.025],
      [0.201, 0.155, 0.124, 0.024],
      [0.215, 0.12, 0.113],
      [0.253, 0.114, 0.109],
      [0.281, 0.097, 0.093],
      [0.304, 0.058, 0.066],
      [0.31, 0.032, 0.045],
    ],
    16,
  )
  box(hardHat, 2, 0.009, 0.301, 0, 0.134, 0.026, 0.028)
  for (const side of [-1, 1]) {
    const thigh = 3 * side,
      calf = 4 * side,
      boot = 5 * side,
      arm = 6 * side,
      wrist = 7 * side
    profile(canvas, thigh, [
      [-0.48, 0.04, 0.044],
      [-0.44, 0.082, 0.079],
      [-0.395, 0.09, 0.083],
      [-0.313, 0.094, 0.086],
      [-0.16, 0.101, 0.098],
      [0.003, 0.111, 0.096],
      [0.062, 0.074, 0.075],
    ])
    box(canvas, thigh, -0.007, -0.199, 0.091 * side, 0.119, 0.145, 0.039)
    box(gasket, thigh, -0.007, -0.137, 0.109 * side, 0.121, 0.023, 0.016)
    profile(canvas, calf, [
      [-0.375, 0.069, 0.069],
      [-0.342, 0.088, 0.073],
      [-0.301, 0.077, 0.077],
      [-0.244, 0.083, 0.074, -0.007],
      [-0.159, 0.093, 0.081, -0.012],
      [-0.094, 0.074, 0.078],
      [-0.046, 0.084, 0.08],
      [0.033, 0.075, 0.066],
    ])
    profile(tape, calf, [
      [-0.286, 0.083, 0.08],
      [-0.257, 0.085, 0.079],
    ])
    profile(
      leather,
      boot,
      [
        [-0.089, 0.142, 0.068, 0.051],
        [-0.055, 0.144, 0.069, 0.052],
        [-0.034, 0.131, 0.068, 0.047],
        [0.004, 0.092, 0.067, 0.008],
        [0.112, 0.076, 0.069, -0.003],
      ],
      12,
    )
    profile(
      gasket,
      boot,
      [
        [-0.105, 0.144, 0.071, 0.051],
        [-0.08, 0.146, 0.071, 0.051],
      ],
      12,
    )
    profile(coat, arm, [
      [-0.343, 0.058, 0.061],
      [-0.298, 0.079, 0.074],
      [-0.238, 0.073, 0.076],
      [-0.109, 0.085, 0.085],
      [-0.052, 0.091, 0.084],
      [0.002, 0.079, 0.077],
      [0.048, 0.052, 0.052],
      [0.066, 0.026, 0.031],
    ])
    profile(tape, arm, [
      [-0.185, 0.085, 0.084],
      [-0.14, 0.088, 0.087],
    ])
    profile(canvas, wrist, [
      [-0.27, 0.049, 0.048],
      [-0.236, 0.058, 0.053],
      [-0.114, 0.077, 0.063],
      [-0.065, 0.073, 0.068],
      [0.02, 0.064, 0.057],
    ])
    profile(
      leather,
      wrist,
      [
        [-0.376, 0.026, 0.023],
        [-0.352, 0.046, 0.037],
        [-0.298, 0.051, 0.04],
        [-0.271, 0.043, 0.042],
        [-0.23, 0.064, 0.059],
      ],
      8,
    )
    box(gasket, wrist, 0.036, -0.315, -0.026 * side, 0.048, 0.058, 0.029)
  }
  return result()
}

// The two stair heads conceal the beginning and end of each crossing.
// Set their walls behind the copper flashing with a deep, unlit opening
// facing along the roof. Rail posts terminate in bolted steel shoes.
export function roofAccess() {
  const { box, result } = mesh()
  for (const k of [-1, 1]) {
    const x = 5.37 * k
    box(brick, 0, 5.97 * k, 0.99, 0, 0.144, 1.98, 1.43)
    for (const side of [-1, 1]) {
      box(metal, 0, x, 0.981, 0.654 * side, 1.238, 1.962, 0.156)
      box(brick, 0, 4.82 * k, 0.994, 0.563 * side, 0.168, 1.988, 0.281)
      for (let j = -2; j <= 2; j++) box(zinc, 0, x + 0.198 * j, 1, 0.737 * side, 0.024, 1.948, 0.038)
    }
    box(gasket, 0, 5.87 * k, 0.959, 0, 0.022, 1.918, 1.24)
    box(metal, 0, x, 1.971, 0, 1.324, 0.117, 1.528)
    box(zinc, 0, x, 2.063, 0, 1.42, 0.083, 1.611)
    box(brick, 0, 4.83 * k, 1.91, 0, 0.19, 0.176, 1.245)
    box(gasket, 0, 4.687 * k, 1.979, 0, 0.145, 0.083, 0.612)
    box(lamp, 0, 4.665 * k, 1.925, 0, 0.126, 0.033, 0.457)
    box(zinc, 0, x, 0.108, 0.739, 1.24, 0.165, 0.044)
    box(metal, 0, x, 1.419, 0.759, 0.811, 0.601, 0.067)
    for (let j = 0; j < 6; j++) box(trim, 0, x, 1.192 + j * 0.09, 0.812, 0.738, 0.033, 0.076)
  }
  for (let j = -4; j <= 4; j++) {
    box(metal, 0, j * 1.385, 0.505, 0.893, 0.031, 1.01, 0.031)
    box(trim, 0, j * 1.385, 0.053, 0.893, 0.102, 0.106, 0.089)
  }
  box(zinc, 0, 0, 1.01, 0.893, 11.15, 0.036, 0.041)
  box(metal, 0, 0, 0.495, 0.893, 11.15, 0.023, 0.026)
  return result()
}
