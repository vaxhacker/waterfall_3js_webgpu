import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Point } from '@waterfallsim/studio/graphics/architecture'
import {
  add,
  armor,
  axis,
  banks,
  beacon,
  caution,
  chalk,
  chrome,
  concrete,
  copper,
  curve,
  front,
  glass,
  grate,
  hose,
  iron,
  lamp,
  louver,
  mix,
  primer,
  steel,
  up,
  type Shop,
} from '@waterfallsim/studio/graphics/machine-kit'

// A cargo hull lies at an angle to the channel. Frames and the inner
// bulkhead remain visible where plates have torn away from the outer skin.
export function wreck(kit: Shop, s: Settings) {
  const { block, beam, rod, disc, torus, face, railing, panel, tube, preview } = kit
  const h = s.machineHull
  const deck = h + 0.07
  const bow = axis + s.machineWidth + 4.11
  const z = s.machineZ + 6.37
  const back = (t: number): Point => [bow + 3.12 * (1 - t), 0, z - 15.86 * (1 - t)]
  const at = (t: number, y: number, d: number): Point => add(back(t), [0.981 * d, y, 0.193 * d])
  const breadth = (t: number) => 3.07 * Math.sqrt(Math.max(0, 1 - t ** 5)) + 0.021
  const sidePoint = (side: number, t: number, rise: number, inset = 0) => {
    const d = Math.max(0.014, breadth(t) - inset) * (0.78 + 0.22 * rise)
    return at(t, h * rise, side * d)
  }
  const bays = 16
  const rows = 6
  const damage = s.machineBreach
  // The contact strip follows the keel below the visible plating. The deck
  // and every tall fitting remain outside the shallow-water height field.
  for (const t of [0.16, 0.32, 0.48, 0.64, 0.8, 0.91])
    kit.foot(at(t, Math.min(0.16, 0.34 * h), 0), 0.76 * breadth(t), iron)
  for (let i = 0; i < bays; i++) {
    const a = i / bays,
      b = (i + 1) / bays
    face(sidePoint(-1, a, 1), sidePoint(-1, b, 1), sidePoint(1, b, 1), sidePoint(1, a, 1), grate)
    for (const side of banks) {
      const section = (t: number, y: number, inset = 0) => sidePoint(side, t, y, inset)
      const o = section(a, 1),
        p = section(b, 1)
      const low = section(a, 0),
        end = section(b, 0)
      const hull = (m: Point, n: Point, q: Point, r: Point, f: number) => {
        if (side < 0) face(m, n, q, r, f)
        else face(r, q, n, m, f)
      }
      hull(add(low, up, -3), add(end, up, -3), end, low, primer)
      hull(section(a, 0, 0.54), section(b, 0, 0.54), section(b, 1, 0.54), section(a, 1, 0.54), iron)
      // Exposed ribs and a torn edge reveal the depth of the breach.
      if (i > 0 && i < bays - 1) {
        rod(section(a, 0.04, 0.15), section(a, 1, 0.15), 0.107, primer, 7)
        rod(section(a, 0.17, 0.13), section(b, 0.17, 0.13), 0.076, copper, 6)
      }
      const damageCenter = 0.729 + 0.027 * Math.sin(i)
      for (let j = 0; j < rows; j++) {
        const y = j / rows,
          v = (j + 1) / rows
        const dist = Math.hypot(((a + b) * 0.5 - damageCenter) * 3.3, ((y + v) * 0.5 - 0.57) * 1.37)
        const rip = side < 0 ? damage * (0.71 + 0.15 * Math.sin(i * 2.61 + j * 7.43)) - dist : -1
        if (rip > 0.071) continue
        const fold = rip > 0 ? -0.43 : 0
        const f = j === 0 ? primer : j === rows - 1 ? chalk : i % 7 === 4 && j === 1 ? armor : steel
        hull(section(a, y), section(b, y, fold), section(b, v), section(a, v), f)
      }
      rod(o, p, 0.103, iron, 7)
      if (side > 0 || a < 0.46 || a > 0.79 || damage < 0.43) railing(o, p, 0.81, steel)
      else {
        // The rail tips towards the missing plating.
        rod(o, add(o, [-damage * 0.66, 0.64, damage * 0.31]), 0.042, primer, 6)
      }
      if (i === bays - 1) {
        rod(p, end, 0.094, primer, 8)
        for (let j = 1; j < 11; j++) {
          const y = j * 0.061
          rod(section(0.979, y, -0.032), section(j % 2 ? 0.994 : 0.987, y, -0.065), 0.036, chalk, 6)
        }
      }
    }
  }
  // A reinforced hawse pipe and anchor chain follow the flare of the bow.
  const port = sidePoint(-1, 0.947, 0.76, -0.11)
  disc(port, 0.416, 0.25, primer, 16)
  disc(add(port, front, 0.13), 0.31, 0.061, hose, 16)
  torus(add(port, front, 0.17), 0.35, 0.054, steel)
  const chain = curve(
    add(port, front, 0.21),
    add(port, [0.24, -1.17, 0.54]),
    at(1.02, 0.17, -1.33),
    at(1.06, -0.78, -1.22),
  )
  tube(chain, 0.068, iron, 19, 7)
  if (!preview) for (let j = 0; j < 18; j += 2) rod(chain(j / 18), chain((j + 1) / 18), 0.09, copper, 6)
  // A short foredeck, two vents and a glazed bridge behind the damaged bow.
  const bridge = at(0.27, deck, 0)
  const q = (dx: number, dy: number, dz: number) => add(bridge, [dx, dy, dz])
  block(...q(0, 1.01, 0), 4.13, 2.02, 3.97, chalk)
  block(...q(0, 2.11, 0), 4.37, 0.19, 4.21, steel)
  panel(q(-0.17, 2.98, 0.32), 4.61, 1.61, 3.47, chalk)
  for (let j = 0; j < 6; j++) {
    block(...q(-2 + j * 0.72, 3.08, 2.082), 0.605, 0.81, 0.143, glass)
    block(...q(-2 + j * 0.72, 1.06, 2.007), 0.603, 0.73, 0.12, louver)
  }
  block(...q(-0.19, 3.24, 2.17), 4.33, 0.06, 0.061, steel)
  for (const side of banks) {
    const bollard = at(0.84, deck, side * 1.09)
    rod(bollard, add(bollard, up, 0.57), 0.084, steel, 8)
    rod(add(bollard, [0, 0.56, -0.2]), add(bollard, [0, 0.56, 0.2]), 0.071, chrome, 7)
  }
  for (let j = 0; j < 4; j++) block(...q(-2.481, 3.08, -0.86 + j * 0.79), 0.18, 0.81, 0.63, glass)
  block(...q(-0.12, 3.86, 0.31), 4.99, 0.21, 3.81, steel)
  railing(q(-2.29, 4, 2), q(2.13, 4, 2), 0.83)
  for (const side of banks) {
    const v = at(0.56, deck, 1.79 * side)
    rod(v, add(v, up, 1.03), 0.284, primer, 10)
    rod(add(v, up, 0.94), add(v, up, 1.16), 0.328, steel, 10)
    block(...at(0.76, deck + 0.26, side * 0.81), 0.33, 0.52, 0.46, iron)
    const a = q(1.21 * side, 4.17, 0),
      b = q(0.21, 7.87, 0.53)
    rod(a, b, 0.032, hose, 6)
  }
  rod(q(0.21, 3.81, 0.53), q(0.21, 8.41, 0.53), 0.093, steel)
  block(...q(0.21, 7.14, 0.53), 2.43, 0.106, 0.16, primer)
  block(...q(0.21, 8.52, 0.53), 0.18, 0.25, 0.18, beacon)
  const mast = at(0.68, deck, 0)
  rod(mast, add(mast, up, 3.67), 0.117, iron)
  rod(add(mast, up, 3.49), add(mast, up, 3.76), 0.156, lamp)
  for (const side of banks) {
    const cableStart = at(0.41, deck + 3.91, side * 1.67)
    tube(
      curve(cableStart, add(cableStart, up, -1.62), add(mast, up, 1.49), add(mast, up, 3.41)),
      0.033,
      hose,
      10,
      6,
    )
  }
  // The bulwark carries one working light and a bent deck crane.
  beam(at(0.59, deck, 1.47), at(0.64, deck + 2.93, 0.84), 0.31, 0.41, armor)
  beam(at(0.64, deck + 2.93, 0.84), at(0.81, deck + 1.36, 1.63), 0.264, 0.43, primer)
}

function dockCrane(kit: Shop, center: Point, side: number, h: number) {
  const { block, beam, rod, panel, railing, tube, disc } = kit
  const p = (x: number, y: number, z = 0): Point => add(center, [x * side, y, z])
  block(...p(0, -1.86), 7.31, 5.39, 5.47, concrete)
  for (const k of banks) {
    const a = p(k * 2.8, 0.73),
      b = p(k * 1.41, h * 0.59)
    beam(a, b, 1.48, 1.86, steel, 0.91)
    beam(add(a, front, 1.06), add(b, front, 1.06), 0.33, 0.31, primer)
    rod(p(k * 2.91, 0.73, -1.81), b, 0.31, steel, 7)
  }
  const deck = h * 0.59
  block(...p(0, deck), 5.73, 0.77, 4.21, steel)
  block(...p(0, deck - 0.28, 2.17), 5.61, 0.36, 0.19, caution)
  railing(p(-2.76, deck + 0.36, 2.01), p(2.76, deck + 0.36, 2.01), 0.93, steel)
  rod(p(0, deck + 0.24), p(0, deck + 1.43), 1.69, iron, 12)
  panel(p(-1.09, deck + 2.43), 4.51, 2.46, 3.62, armor)
  block(...p(-3.26, deck + 1.76), 2.22, 1.68, 3.95, concrete)
  block(...p(1.31, deck + 1.59, 1.63), 1.68, 2.23, 2.05, chalk)
  block(...p(1.31, deck + 1.79, 2.69), 1.44, 1.43, 0.12, glass)
  const pivot = p(0.63, deck + 2.83, 1.46)
  const end = p(8.81, h + 3.27, 1.46)
  const tip = p(-1.01, h + 0.43)
  for (const k of banks) beam(p(-0.93 + k * 1.81, deck + 2.81), tip, 0.32, 0.37, steel)
  for (const dx of [-0.65, 0.65]) rod(add(tip, [0, 0, dx]), add(end, [0, 0, dx]), 0.058, hose, 6)
  rod(tip, p(-3.36, deck + 1.46), 0.084, hose, 6)
  const girder = (t: number, k: number) => add(mix(pivot, end, t), [side * k * (0.86 - 0.34 * t), 0, 0])
  for (const k of banks) beam(girder(0, k), girder(1, k), 0.23, 0.49, primer, 0.17)
  for (let i = 0; i < 11; i++) {
    const j = i % 2 ? 1 : -1
    beam(girder(i / 11, j), girder((i + 1) / 11, -j), 0.107, 0.18, steel)
  }
  disc(pivot, 0.91, 1.11, steel, 12)
  disc(end, 0.48, 0.74, iron, 10)
  block(...add(tip, up, 0.19), 0.26, 0.47, 0.27, beacon)
  const hook = add(end, up, -h * 0.42)
  for (const k of banks) rod(add(end, [k * 0.22, 0, 0]), add(hook, [k * 0.22, 0, 0]), 0.043, hose, 6)
  panel(hook, 0.77, 0.86, 0.59, caution)
  tube(
    curve(
      add(hook, up, -0.35),
      add(hook, up, -1.62),
      add(hook, [0.82, -1.38, 0]),
      add(hook, [0.52, -0.79, 0]),
    ),
    0.091,
    iron,
    8,
    7,
  )
}

export function portalCranes(kit: Shop, s: Settings) {
  const count = Math.round(s.machineCranes)
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1
    const bay = Math.floor(i / 2)
    const x = axis + side * (s.machineWidth + 5.63 + bay * 7.71)
    const z = -14.42 - bay * 4.42 - (i % 2) * 6.37
    const h = 11.93 + 1.91 * Math.cos(7.21 * i)
    dockCrane(kit, [x, 0, z], -side, h)
    kit.block(x, -1.66, z - 1.21, 12.63, 4.75, 6.71, concrete)
  }
}
