import type { Settings } from '../../../simulation/settings/settings'
import type { Point } from '../architecture'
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
  cream,
  curve,
  front,
  glass,
  grate,
  hose,
  iron,
  lamp,
  louver,
  primer,
  sign,
  steel,
  tau,
  tubeLight,
  up,
  type Shop,
} from './machine-kit'

const { sin, cos } = Math

// Locking shoes clasp both faces of the outer race. The first few plates
// can be fitted separately. At eight the shoes close into a complete ring.
export function shutters({ disc, torus, panel, beam, preview }: Shop, s: Settings, p: Point) {
  const r = s.machineIris
  const count = Math.round(s.machineArmor)
  const step = tau / Math.max(count, 8)
  disc(add(p, front, -0.13 * r), 1.11 * r, 0.19 * r, steel, 56)
  for (const k of [1.13, 0.82, 0.57])
    torus(add(p, front, 0.12 * r), k * r, 0.046 * r, k > 0.9 ? chrome : iron)
  torus(add(p, front, 0.24 * r), 0.486 * r, 0.019 * r, lamp)
  for (let i = 0; i < count; i++) {
    const a = Math.PI / 2 + (i - (count - 1) * 0.5) * step
    const depth = i % 3 === 0 ? 0.039 : 0
    const at = (x: number, y: number, d: number) =>
      add(p, [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), d + depth], r)
    const h = step * 0.84 * r
    const finish = i % 4 === 1 ? armor : i % 2 ? chalk : steel
    panel(at(0.995, 0, 0.106), 0.47 * r, h, 0.36 * r, finish, a - 0.105)
    panel(at(1.069, -0.012, 0.293), 0.263 * r, 0.79 * h, 0.058 * r, iron, a)
    panel(at(1.09, -0.01, 0.339), 0.184 * r, 0.68 * h, 0.061 * r, finish, a)
    panel(at(0.765, 0, 0.173), 0.3 * r, 0.6 * h, 0.244 * r, steel, a - 0.27)
    beam(at(0.94, 0.015, 0.342), at(0.655, 0.083, 0.344), 0.064 * r, 0.046 * r, chrome, 0.047 * r)
    disc(at(0.864, 0, 0.367), 0.067 * r, 0.047 * r, iron, 10)
    disc(at(0.864, 0, 0.395), 0.039 * r, 0.023 * r, i % 3 ? chrome : lamp, 8)
    if (i % 2 === 0) {
      panel(at(1.26, -0.004, 0.068), 0.21 * r, 0.45 * h, 0.31 * r, steel, a)
      panel(at(1.29, -0.004, 0.237), 0.067 * r, 0.32 * h, 0.037 * r, i % 4 ? steel : beacon, a)
      panel(at(1.07, 0.009, 0.375), 0.084 * r, 0.61 * h, 0.017 * r, caution, a)
    } else {
      for (const k of [-1, 0, 1])
        panel(at(1.093, k * step * 0.118, 0.375), 0.119 * r, 0.019 * r, 0.022 * r, k ? hose : lamp, a)
    }
    if (!preview)
      for (const k of banks) disc(at(0.984, k * step * 0.31, 0.302), 0.018 * r, 0.048 * r, chrome, 6)
  }
}

function aerial({ rod, block }: Shop, p: Point, h: number) {
  rod(p, add(p, up, h), 0.052, iron, 6)
  rod(p, add(p, up, h * 0.57), 0.096, steel, 7)
  block(p[0], p[1] + h, p[2], 0.12, 0.22, 0.12, beacon)
}

function landing({ block, beam, railing }: Shop, x: number, y: number, z: number, w: number) {
  block(x, y, z, w, 0.18, 1.32, grate)
  block(x, y - 0.13, z + 0.63, w, 0.16, 0.13, steel)
  for (const side of banks) {
    const q = x + side * (w / 2 - 0.53)
    beam([q, y - 0.83, z - 0.55], [q - 0.37 * side, y - 0.1, z + 0.37], 0.16, 0.27, iron)
    block(q, y - 0.18, z + 0.68, 1.05, 0.13, 0.14, caution)
  }
  railing([x - w / 2, y + 0.08, z + 0.61], [x + w / 2, y + 0.08, z + 0.61], 0.89, cream)
}

// Concrete plinths, flared load paths and stacked maintainable casing.
// The broken skyline is behind the lens. The foreground stays open.
export function pylons(kit: Shop, s: Settings) {
  const { block, panel, beam, rod, disc, tube, preview } = kit
  const height = s.machinePylons
  for (const side of banks) {
    const h = height * (side === 1 ? 0.87 : 1)
    const x = axis + side * (s.machineWidth + 2.48)
    const point = (dx: number, y: number, z: number): Point => [x + side * dx, y, z]
    block(x, h * 0.5 - 1.8, -4.51, 4.25, h + 3.6, 5.42, concrete, true)
    block(x + side * 2.1, h * 0.45 - 1.6, -6.9, 2.74, h * 0.9 + 3.2, 4.82, steel, true)
    panel(point(0.3, h * 0.51, -1.87), 3.58, h * 0.95, 0.53, iron)
    const tiers = Math.max(1, Math.round(h / 3.3))
    const stride = h / tiers
    for (let j = 0; j < tiers; j++) {
      const y = (j + 0.5) * stride
      panel(point(0.14, y, -1.34), 3.48, stride * 0.86, 0.62, j % 2 ? steel : chalk)
      panel(point(0.64, y, -0.99), 1.94, stride * 0.59, 0.22, louver)
      for (let i = 0; i < 4; i++)
        block(x + side * (0.03 + i * 0.36), y, -0.863, 0.16, stride * 0.48, 0.12, iron)
      panel(point(-1.16, y, -1.02), 0.72, stride * 0.74, 0.31, j % 2 ? armor : steel)
      panel(point(-1.16, y + 0.21 * stride, -0.84), 0.34, 0.13 * stride, 0.09, j % 2 ? beacon : lamp)
      if (!preview)
        for (const k of banks) disc(point(1.49, y + k * stride * 0.33, -0.995), 0.076, 0.09, iron, 6)
    }
    for (const k of banks) {
      const root = point(k * 2.39, -0.56, -0.89)
      const shoulder = point(k * 1.41, h * 0.49, -1.11)
      beam(root, shoulder, 0.98, 1.22, steel, 0.66)
      beam(add(root, front, 0.68), add(shoulder, front, 0.68), 0.58, 0.27, armor, 0.41)
      beam(add(root, front, 0.86), add(shoulder, front, 0.86), 0.29, 0.17, iron, 0.17)
      const xPipe = x + side * (2.32 + 0.32 * k)
      rod([xPipe, -1, -0.78], [xPipe, h * 0.81, -0.78], 0.121, copper, 8)
      for (let i = 0; i < tiers; i++) {
        const y = (i + 0.21) * stride * 0.83
        rod([xPipe, y, -0.78], [xPipe, y + 0.123, -0.78], 0.169, steel, 8)
      }
    }
    panel(point(0, h - 0.3, -3.49), 4.81, 1.17, 4.43, steel)
    panel(point(0, h - 0.13, -1.09), 3.76, 0.61, 0.44, glass)
    block(x, h + 0.23, -0.86, 4.88, 0.11, 0.49, chrome)
    if (h > 5) landing(kit, x, h * 0.43, -0.23, 4.74)
    if (h > 10) landing(kit, x, h - 0.73, -0.46, 4.94)
    // Keep the service runs slightly separated instead of a single thick line.
    for (let k = 0; k < 3; k++) {
      aerial(kit, point(1.51 - k * 1.15, h, -2.93), 1.41 + (k === 0 ? 2.19 : 0.41 * k))
      const q = point(1.01 + k * 0.29, h * 0.83, -0.72)
      tube(
        curve(q, add(q, [0, -2.3, 0.17]), point(5.23, h * 0.37, 0.11 * k), point(7.9, h * 0.76, -6)),
        0.045 + 0.016 * k,
        hose,
        13,
        6,
      )
    }
    block(x + side * 6.54, h * 0.54 - 1.8, -9.62, 4.23, h * 1.08 + 3.6, 5.61, steel)
    for (let i = 0; i < 4; i++) {
      const z = -10.2 - i * 0.46
      const dx = 4.8 + 1.05 * i
      const top = h * (1.02 + 0.26 * sin(0.73 + 3 * i + side))
      block(x + side * dx, top * 0.5 - 1.6, z, 1.76, top + 3.2, 4.7, concrete)
      block(x + side * dx, top - 0.51, z + 2.37, 1.42, 0.29, 0.14, glass)
      if (i % 2) aerial(kit, point(dx, top, z), 1.93)
    }
    // Tension rods tie the nearest tower shoulders to the iris bearing.
    if (s.machineIris > 0) {
      const r = s.machineIris
      for (const k of banks) {
        const pin: Point = [axis + side * 0.86 * r, 6.5 + (0.63 + 0.28 * k) * r, -3.4 + 0.2 * r]
        const support = point(-1.87, h * (0.56 + k * 0.21), -2.28)
        rod(pin, support, 0.218, iron)
        rod(add(pin, front, 0.36), add(support, front, 0.36), 0.081, chrome)
      }
    }
  }
}

// A pressure header with a handwheel, packing gland and a return to the sump.
function stopValve({ disc, torus, rod, tube, block }: Shop, center: Point, side: number, scale: number) {
  const at = (x: number, y: number, z: number) => add(center, [side * x, y, z], scale)
  tube(
    curve(at(0.91, 4, -0.54), at(0.91, 0.29, -0.54), at(0, 1.7, 0.24), at(0, -0.09, 0.24)),
    0.218 * scale,
    copper,
    13,
    10,
  )
  rod(at(0, -0.16, 0.24), at(0, -4.81, 0.24), 0.214 * scale, copper, 9)
  for (const y of [-1.2, -0.31, 0.3])
    rod(at(0, y - 0.065, 0.24), at(0, y + 0.065, 0.24), 0.292 * scale, steel, 10)
  block(...at(0, 0, 0.19), 0.55 * scale, 0.43 * scale, 0.51 * scale, iron)
  disc(at(0, 0, 0.47), 0.25 * scale, 0.24 * scale, chrome, 12)
  disc(at(0, 0, 0.64), 0.083 * scale, 0.37 * scale, steel, 8)
  torus(at(0, 0, 0.83), 0.41 * scale, 0.053 * scale, sign)
  for (let j = 0; j < 5; j++) {
    const a = (tau * j) / 5
    rod(at(0, 0, 0.83), at(0.4 * sin(a), 0.4 * cos(a), 0.83), 0.032 * scale, sign, 6)
  }
}

export function pumpLab(kit: Shop, s: Settings) {
  const { block, rod, beam, tube, panel, disc, railing } = kit
  const floors = Math.round(s.machineLab)
  const w = Math.max(5.6, s.machineWidth + 1.39)
  const top = 6.43 + floors * 3.36
  // The rear wall stays upstream of the water lip.
  block(axis, top / 2 - 1.72, -6.86, 2 * w + 3.8, top + 3.44, 1.55, concrete, true)
  for (let j = 0; j < floors; j++) {
    const y = 6.41 + 3.36 * j
    const x = axis + (j % 2 ? 1.89 : -1.89)
    block(axis, y + 2.86, -5.17, 2 * w + 1, 0.48, 1.88, steel)
    block(x, y + 1.69, -5.69, 6.8, 1.99, 0.81, iron)
    for (let k = 0; k < 9; k++) {
      const q = x + (k - 4) * 0.73
      block(q, y + 1.89, -5.21, 0.64, 1.17, 0.15, k === 2 + j ? hose : glass)
      block(q, y + 1.12, -5.24, 0.64, 0.33, 0.14, louver)
    }
    landing(kit, axis, y + 0.12, -4.42, w * 2 + 0.4)
    for (const side of banks) {
      const wall = axis + side * (w - 0.17)
      block(wall, y + 2.47, 1.44, 0.56, 1.51, 14.76, steel)
      for (const z of [-3, 1.21, 5.42]) {
        beam([wall, y + 0.89, z], [wall - 1.47 * side, y + 2.66, z], 0.23, 0.23, steel)
        block(wall - side * 1.27, y + 2.16, z, 1.59, 0.21, 0.38, hose)
        block(wall - side * 1.27, y + 2.01, z, 1.43, 0.087, 0.19, tubeLight)
      }
    }
  }
  for (const side of banks) {
    const x = axis + side * w
    const at = (dx: number, y: number, z: number): Point => [x + dx * side, y, z]
    block(x + side * 1.08, top * 0.5 - 1.75, 1.24, 1.81, top + 3.5, 15.29, concrete, true)
    for (let j = 0; j < 4; j++) {
      const z = -3.86 + j * 3.88
      block(x, top * 0.5, z, 0.68, top, 1.1, steel)
      block(x - side * 0.2, 1.12, z, 0.44, 2.26, 1.29, primer)
      if (side === 1) block(axis, top - 0.08, z, w * 2, 0.52, 0.46, iron)
      stopValve(kit, at(-0.59, 3.29 - j * 0.17, z + 0.9), side, 1.24 - j * 0.063)
      for (let k = 0; k < 3; k++) {
        const y = 5.54 + 0.42 * k
        const a = at(-0.42, y, z),
          b = at(-0.42, y, z + 3.88)
        rod(a, b, k === 2 ? 0.132 : 0.183, k === 1 ? primer : steel, 9)
        rod(a, add(a, front, 0.15), 0.221, chrome)
      }
    }
    block(x - 0.49 * side, 1.74, 1.27, 1.39, 0.18, 14.45, grate)
    railing(at(-1.16, 1.82, -4.15), at(-1.16, 1.82, 8.49), 0.97, copper)
    // A flanged return behind the resonators, with a horizontal shutoff.
    const r = axis + side * 2.42
    const outlet: Point = [r, 5.27, -2.72]
    tube(
      curve([r, -0.74, -2.72], [r, 5.03, -2.72], [r, 5.27, -2.72], at(0.16, 5.27, -2.72)),
      0.228,
      steel,
      16,
      12,
    )
    for (let i = 0; i < 3; i++) {
      const q = r + side * (1.21 + i * 0.56)
      const y = 6.63 + i * 0.21
      tube(
        curve([q, 3.47, -3.01], [q, 7.62, -3.01], [q, y, -3.14], [q, y, -6.54]),
        0.13,
        i === 1 ? copper : iron,
        11,
        8,
      )
    }
    panel(add(outlet, up, 0.18), 1.02, 0.71, 0.2, iron)
    block(axis + side * 2.64, 5.59, -2.62, 0.43, 0.098, 0.11, beacon)
    disc(add(outlet, front, 0.13), 0.107, 0.08, chrome, 8)
    block(axis + side * 1.66, 3.16, -2.982, 0.14, 6.17, 0.15, caution)
    block(x - side * 0.33, 6.78, 1.72, 0.56, 0.49, 13.04, iron)
  }
}

// Isolated anchors let a cable run be added without a lab or a tower.
export function cableRuns({ rod, tube, block, preview }: Shop, s: Settings) {
  const count = Math.round(s.machineCables)
  const span = Math.max(4.75, s.machineWidth + 0.93)
  const ceiling = Math.max(7.92, s.machinePylons * 0.91, 6.23 + Math.round(s.machineLab) * 2.84)
  for (let i = 0; i < count; i++) {
    const z = -2.85 + i * 1.48
    const y = ceiling + 0.61 * sin(i * 4.77)
    const sag = 0.83 + 1.69 * (0.5 + 0.5 * cos(i * 13.79))
    for (const side of banks) {
      const x = axis + side * span
      rod([x, -2, z], [x, y + 0.29, z], 0.157, steel, 8)
      block(x, y, z, 0.73, 0.51, 0.46, iron)
      block(x, y + 0.28, z, 0.43, 0.11, 0.28, beacon)
      if (i) rod([x, y - 0.23, z], [x, y - 1.1, z - 1.48], 0.093, steel, 7)
    }
    for (let j = 0; j < (preview ? 2 : 4); j++) {
      const start: Point = [axis - span, y, z + 0.087 * j]
      const end: Point = [axis + span, y - 0.13, z + 0.087 * j]
      const drop = sag * (1 + j * 0.16)
      const line = curve(
        start,
        add(start, [0.29 * span, -drop, 0.57]),
        add(end, [-0.44 * span, -drop + 0.22 * j, 0.57]),
        end,
      )
      tube(line, j === 0 ? 0.094 : 0.049, j === 3 ? copper : hose, 20, 6)
      if (j === 0) for (const t of [0.14, 0.89]) rod(line(t - 0.008), line(t + 0.008), 0.138, chrome, 7)
    }
  }
}
