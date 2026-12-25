import { robotMount, weldMount, wristOffset } from '../../../simulation/buildings/machines/machines'
import type { Settings } from '../../../simulation/settings/settings'
import type { Point } from '../architecture'
import {
  add,
  arc,
  armor,
  axis,
  banks,
  beacon,
  caution,
  chalk,
  chrome,
  copper,
  curve,
  enamel,
  front,
  grate,
  hose,
  iron,
  lamp,
  louver,
  mix,
  primer,
  spark,
  status,
  steel,
  tau,
  toolCaution,
  toolChrome,
  toolEnamel,
  toolHose,
  toolIron,
  toolLamp,
  up,
  visor,
  type Shop,
} from './machine-kit'

// The deck runs back to the edge of the yard. Tire fenders sit on the
// outside, leaving the pool under the swinging inspection hook unobstructed.
function robotPier({ block, beam, foot, railing, rod, torus, panel }: Shop, x: number, z: number, k: number) {
  const w = 1.18 * k
  for (const side of banks) {
    const px = x + side * 0.77 * w
    foot([px, 0.23, z], 0.24 * k, iron)
    block(px, 0.33, z, 0.21 * k, 0.16, 1.43 * k, copper)
    block(px, 0.5, z + 0.52 * k, 0.26 * k, 0.09, 0.17 * k, steel)
    rod([px - 0.17 * k, 0.59, z + 0.52 * k], [px + 0.17 * k, 0.59, z + 0.52 * k], 0.05, chrome, 7)
    block(x + side * 0.59 * w, 0.24, z + 0.71 * k, 0.53 * w, 0.19, 0.06, caution)
    const tire: Point = [px, 0.19, z + 0.81 * k]
    torus(tire, 0.16 * k, 0.067 * k, hose)
    rod([px, 0.38, z + 0.68 * k], add(tire, up, 0.14 * k), 0.034, iron)
  }
  block(x, 0.36, z, 2 * w, 0.24, 1.41 * k, grate)
  block(x, 0.17, z, 1.81 * w, 0.15, 1.32 * k, iron)
  block(x - w - 1.23, 0.36, z, 2.46, 0.24, 1.41 * k, grate)
  beam([x - 0.69 * w, 0.01, z], [x - w - 1.4, 0.24, z], 0.13, 0.47, steel)
  railing([x - w - 2.43, 0.46, z + 0.63 * k], [x - w - 0.08, 0.46, z + 0.63 * k], 0.89, steel)
  railing([x - w - 2.43, 0.46, z - 0.63 * k], [x - 0.35 * w, 0.46, z - 0.63 * k], 0.89, primer)
  panel([x - w - 1.25, 0.86, z + 0.66 * k], 0.74, 0.42, 0.07, iron)
  block(x - w - 1.25, 0.96, z + 0.71 * k, 0.48, 0.06, 0.08, lamp)
}

// A low-slung salvage unit, balanced on split feet. Hydraulic shins brace
// the torso while the rear counterweight balances the moving magnetic hook.
export function salvageRobot(kit: Shop, s: Settings) {
  const { block, beam, disc, rod, tube, panel, torus, preview } = kit
  const { x, z, reach: k, elbow } = robotMount(s)
  robotPier(kit, x, z, Math.max(0.63, k))
  const p = (dx: number, y: number, d: number): Point => [x + k * dx, 0.48 + k * y, z + k * d]
  const pivot = (at: Point, r: number, depth: number, f: number) => {
    disc(at, r * k, depth * k, iron, 14)
    disc(add(at, front, (depth / 2 + 0.012) * k), r * 0.79 * k, 0.045 * k, f, 12)
    disc(add(at, front, (depth / 2 + 0.053) * k), r * 0.36 * k, 0.059 * k, chrome, 6)
  }
  for (const side of banks) {
    const ankle = p(0.36 * side - 0.047, 0.23, 0.17 * side)
    const knee = p(0.36 * side + 0.121, 0.807, 0.23 * side)
    const hip = p(0.186 * side, 1.37, 0.043 * side)
    const boot = add(ankle, [0.067, -0.139, 0.05], k)
    block(...boot, 0.47 * k, 0.18 * k, 0.54 * k, hose)
    panel(add(boot, up, 0.088 * k), 0.47 * k, 0.17 * k, 0.54 * k, steel)
    panel(add(boot, [0.16, 0.046, 0.13], k), 0.22 * k, 0.146 * k, 0.36 * k, caution)
    for (const d of banks) {
      rod(add(ankle, front, 0.114 * k * d), add(knee, front, 0.114 * k * d), 0.049 * k, chrome, 7)
      rod(
        add(ankle, front, 0.114 * k * d),
        add(mix(ankle, knee, 0.63), front, 0.114 * k * d),
        0.078 * k,
        iron,
        7,
      )
    }
    beam(add(ankle, front, 0.161 * k), add(knee, front, 0.161 * k), 0.133 * k, 0.11 * k, chalk, 0.24 * k)
    beam(hip, knee, 0.282 * k, 0.269 * k, iron, 0.185 * k)
    beam(
      add(hip, front, 0.141 * k),
      add(mix(hip, knee, 0.68), front, 0.141 * k),
      0.264 * k,
      0.11 * k,
      side > 0 ? chalk : enamel,
      0.192 * k,
    )
    beam(
      add(mix(hip, knee, 0.27), front, 0.21 * k),
      add(mix(hip, knee, 0.43), front, 0.21 * k),
      0.241 * k,
      0.022 * k,
      primer,
    )
    pivot(ankle, 0.117, 0.38, enamel)
    pivot(knee, 0.162, 0.37, side > 0 ? enamel : chalk)
    pivot(hip, 0.141, 0.33, steel)
    const hoseLine = curve(hip, add(hip, [-0.42, 0.03, -0.09], k), add(knee, [-0.29, -0.1, -0.12], k), knee)
    tube(hoseLine, 0.036 * k, hose, 8, 6)
  }
  panel(p(0, 1.391, 0), 0.571 * k, 0.293 * k, 0.44 * k, steel)
  panel(p(0.023, 1.42, 0.229), 0.431 * k, 0.17 * k, 0.043 * k, caution)
  rod(p(0, 1.48, 0), p(0.06, 2.06, 0), 0.156 * k, chrome)
  for (const side of banks) {
    const a = p(0.168 * side, 1.5, 0),
      b = p(0.27 * side + 0.072, 2.07, 0.044)
    rod(a, b, 0.079 * k, iron)
    rod(mix(a, b, 0.21), mix(a, b, 0.79), 0.093 * k, copper)
    tube(
      curve(p(0.19 * side, 1.57, -0.075), p(0.44 * side, 1.73, -0.24), p(0.52 * side, 1.87, -0.24), b),
      0.042 * k,
      hose,
      8,
    )
  }
  // A battery sled, pressure cylinder, service conduit and whip aerial
  // give the silhouette a clear working side and a weighted side.
  panel(p(-0.159, 2.12, -0.288), 0.87 * k, 0.92 * k, 0.38 * k, steel)
  panel(p(-0.508, 2.12, -0.271), 0.27 * k, 0.76 * k, 0.41 * k, primer)
  rod(p(-0.45, 2.51, -0.249), p(-0.55, 3.38, -0.249), 0.021 * k, iron, 6)
  rod(p(-0.544, 3.32, -0.249), p(-0.55, 3.4, -0.249), 0.034 * k, beacon, 6)
  tube(
    curve(p(-0.41, 2.32, -0.21), p(-0.65, 2.89, -0.32), p(0.28, 2.72, -0.42), p(0.34, 2.25, -0.28)),
    0.054 * k,
    hose,
    13,
  )
  panel(p(0.028, 2.18, 0), 0.81 * k, 0.657 * k, 0.57 * k, steel, -0.092)
  panel(p(0.072, 2.22, 0.258), 0.702 * k, 0.463 * k, 0.19 * k, chalk, -0.092)
  panel(p(0.014, 2.26, 0.369), 0.436 * k, 0.174 * k, 0.079 * k, louver, -0.092)
  panel(p(0.232, 2.094, 0.387), 0.272 * k, 0.093 * k, 0.048 * k, primer, -0.092)
  for (let i = 0; i < 3; i++)
    block(...p(-0.213 + i * 0.074, 2.11, 0.39), 0.043 * k, 0.09 * k, 0.026 * k, i === 2 ? beacon : status)
  rod(p(0.116, 2.38, 0), p(0.174, 2.87, 0.086), 0.141 * k, hose)
  rod(p(0.139, 2.512, 0), p(0.175, 2.64, 0.064), 0.187 * k, chrome)
  // A wide rangefinder with a recessed lens, two smaller stereo cameras
  // and a rigid crash bar. The lenses sit behind the bar at every scale.
  panel(p(0.185, 2.831, 0.078), 0.706 * k, 0.491 * k, 0.532 * k, enamel, -0.09)
  panel(p(0.216, 2.841, 0.319), 0.626 * k, 0.341 * k, 0.166 * k, iron, -0.09)
  panel(p(0.2, 3.073, 0.113), 0.763 * k, 0.132 * k, 0.592 * k, chalk, -0.09)
  for (const [dx, y, r, f] of [
    [0.21, 2.86, 0.132, lamp],
    [-0.004, 2.862, 0.061, status],
    [0.42, 2.837, 0.062, beacon],
  ] as const) {
    disc(p(dx, y, 0.403), r * k, 0.067 * k, visor, 14)
    disc(p(dx, y, 0.443), r * 0.75 * k, 0.027 * k, f, 14)
    if (!preview) torus(p(dx, y, 0.436), r * 0.85 * k, r * 0.088 * k, chrome)
  }
  for (const i of banks)
    rod(p(0.21 + i * 0.32, 2.61, 0.431), p(0.21 + i * 0.32, 2.98, 0.427), 0.021 * k, iron, 6)
  rod(p(-0.11, 2.61, 0.431), p(0.53, 2.61, 0.431), 0.028 * k, chrome, 6)
  // The far hand is closed around a recovered bearing race.
  const shoulder = p(-0.468, 2.31, -0.026),
    knuckle = p(-0.84, 1.746, 0.059),
    wrist = p(-0.692, 1.254, 0.084)
  beam(shoulder, knuckle, 0.241 * k, 0.22 * k, iron)
  beam(knuckle, wrist, 0.199 * k, 0.26 * k, enamel, 0.16 * k)
  rod(add(knuckle, front, 0.14 * k), add(wrist, front, 0.14 * k), 0.043 * k, chrome)
  panel(add(shoulder, front, 0.087 * k), 0.412 * k, 0.37 * k, 0.33 * k, enamel, -0.36)
  pivot(shoulder, 0.152, 0.57, chalk)
  pivot(knuckle, 0.13, 0.32, steel)
  pivot(wrist, 0.124, 0.29, chalk)
  torus(p(-0.72, 0.911, 0.077), 0.236 * k, 0.062 * k, copper)
  for (const i of banks) {
    beam(wrist, p(-0.69 + i * 0.087, 1.104, 0.087), 0.071 * k, 0.155 * k, iron)
    beam(p(-0.69 + i * 0.087, 1.104, 0.087), p(-0.7 + i * 0.04, 1.053, 0.087), 0.071 * k, 0.155 * k, steel)
  }
  // The front forearm, hoses and hook share a single elbow transform.
  const a = p(0.524, 2.35, 0.152),
    b = p(1.353, 1.78, 0.29),
    end = p(1.53, 1.61, 0.29)
  beam(a, elbow, 0.212 * k, 0.274 * k, iron)
  rod(add(a, front, 0.133 * k), add(elbow, front, 0.133 * k), 0.054 * k, copper)
  panel(a, 0.403 * k, 0.317 * k, 0.376 * k, armor, -0.12)
  pivot(a, 0.146, 0.42, enamel)
  beam(elbow, b, 0.241 * k, 0.234 * k, toolIron, 0.154 * k)
  beam(
    add(elbow, front, 0.111 * k),
    add(mix(elbow, b, 0.74), front, 0.111 * k),
    0.217 * k,
    0.135 * k,
    toolEnamel,
    0.169 * k,
  )
  beam(
    add(mix(elbow, b, 0.31), front, 0.194 * k),
    add(mix(elbow, b, 0.57), front, 0.194 * k),
    0.152 * k,
    0.041 * k,
    toolCaution,
  )
  tube(
    curve(elbow, add(elbow, [0.09, 0.31, 0], k), add(b, [-0.12, 0.31, 0], k), b),
    0.031 * k,
    toolHose,
    8,
    6,
  )
  pivot(elbow, 0.157, 0.432, chalk)
  disc(b, 0.139 * k, 0.26 * k, toolIron, 12)
  disc(add(b, front, 0.144 * k), 0.075 * k, 0.059 * k, toolLamp, 9)
  rod(b, end, 0.082 * k, toolChrome, 8)
  for (const i of banks) {
    const joint = add(end, [i * 0.176, -0.171, 0], k)
    beam(end, joint, 0.108 * k, 0.143 * k, toolIron, 0.091 * k)
    beam(joint, add(end, [i * 0.074, -0.332, 0], k), 0.082 * k, 0.123 * k, toolChrome, 0.031 * k)
  }
}

export function welding(kit: Shop, s: Settings, side: number) {
  const { block, foot, beam, panel, rod, tube, preview } = kit
  const { y, z } = weldMount(s)
  const x = axis + side * wristOffset(s)
  const at = (dx: number, dy: number, dz: number): Point => [x + dx * side, y + dy, z + dz]
  foot(at(0.15, -0.23, -0.19), 0.439, steel)
  for (let j = 0; j < 3; j++) {
    const q = -0.31 - j * 0.27
    rod(at(0.15, q - 0.059, -0.19), at(0.15, q + 0.059, -0.19), 0.464, j === 1 ? enamel : iron, 14)
  }
  for (const i of banks)
    beam(at(0.15 + i * 0.31, -0.69, -0.19), at(0.15 + i * 0.64, -0.27, -0.19), 0.084, 0.35, chrome)
  block(...at(0.21, -0.221, -0.17), 1.62, 0.197, 0.98, iron)
  block(...at(0.21, -0.217, 0.34), 1.46, 0.132, 0.034, caution)
  panel(at(0.21, -0.091, -0.21), 1.38, 0.123, 0.81, armor)
  block(...at(0.29, -0.023, 0.013), 0.56, 0.048, 0.063, beacon)
  for (const k of banks) {
    const p = at(0.24 + k * 0.54, 0.003, -0.19)
    rod(add(p, up, -0.17), add(p, up, 0.087), 0.057, steel, 7)
    block(...p, 0.26, 0.111, 0.16, copper)
  }
  if (s.machineArms < 0.5) {
    beam(at(0.71, -0.19, -0.27), at(0.71, 0.93, -0.27), 0.141, 0.21, steel)
    beam(at(0.71, 0.91, -0.27), at(0, 0.91, -0.27), 0.139, 0.19, steel)
  } else {
    const root = at(s.machineWidth - wristOffset(s), 1.52 - y, 0.12)
    tube(
      curve(root, add(root, [-side * 0.83, -0.41, 0]), at(0.47, -0.69, -0.16), at(0.38, -0.16, -0.14)),
      0.058,
      hose,
      13,
      7,
    )
  }
  panel(at(0.034, 0.796, -0.14), 0.288, 0.386, 0.387, steel)
  tube(
    curve(at(0.031, 0.86, -0.2), at(0.63, 0.95, -0.2), at(0.54, 0.43, -0.07), at(0.01, 0.46, -0.04)),
    0.047,
    hose,
    9,
    6,
  )
  rod(at(0.061, 0.683, -0.114), at(0.026, 0.27, -0.045), 0.119, copper)
  rod(at(0.027, 0.31, -0.052), at(0, 0.078, 0), 0.076, chrome)
  rod(at(0, 0.089, 0), at(0, -0.009, 0), 0.078, arc, 10)
  // Fractional finish IDs select a launch phase. They stay below 170.5
  // so rounding to a material index always chooses the same hot metal.
  const count = Math.round(s.machineWeld)
  for (let i = 0; i < count; i += preview ? 2 : 1) {
    const len = 0.033 + 0.019 * Math.sin(tau * 0.29 * i)
    rod(at(0, -len, 0), at(0, 0.003, 0), 0.014 + 0.005 * Math.sin(i * 2.7), spark + i / 256, 5)
  }
}
