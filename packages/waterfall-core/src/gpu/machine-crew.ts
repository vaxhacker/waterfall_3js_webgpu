import { weldMount, wristOffset } from '@waterfallsim/studio/scene/machines'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Point } from '@waterfallsim/studio/graphics/architecture'
import {
  add,
  arc,
  armor,
  axis,
  banks,
  beacon,
  caution,
  chrome,
  copper,
  curve,
  enamel,
  hose,
  iron,
  spark,
  steel,
  tau,
  up,
  type Shop,
} from '@waterfallsim/studio/graphics/machine-kit'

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
