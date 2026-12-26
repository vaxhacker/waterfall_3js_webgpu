import { irisMount, machineExcavated, machinePresent, wristOffset } from '../../../simulation/buildings/machines/machines'
import type { Settings } from '../../../simulation/settings/settings'
import type { Point, Triangle } from '../architecture'
import {
  add,
  axis,
  tau,
  banks,
  bone,
  tendon,
  onyx,
  ivory,
  vein,
  pupil,
  cartilage,
  iron,
  enamel,
  chrome,
  hose,
  caution,
  lamp,
  beacon,
  cream,
  louver,
  windowPane,
  sign,
  grate,
  suit,
  visor,
  front,
  up,
  mix,
  cross,
  unit,
  curve,
  shop,
  type Shop,
  nerve,
  steel,
  concrete,
  armor,
} from './machine-kit'
import { cableRuns, pumpLab, pylons, shutters } from './machine-station'
import { salvageRobot, welding } from './machine-crew'
import { portalCranes, wreck } from './machine-dock'
const { sin, cos, hypot } = Math

// Successive vertebrae follow a single tendon. The fins point back along
// the curve, while a second chain of fine polished rails ties each pair.
function vaults({ tube, foot, disc, preview }: Shop, s: Settings) {
  const w = s.machineWidth,
    h = s.machineHeight,
    rows = Math.round(s.machineRibs)
  const stride = s.machineRibStep,
    joints = Math.round(s.machineJoints)
  for (let row = 0; row < rows; row++) {
    const z = s.machineZ + row * stride
    for (const side of banks) {
      const arch = (t: number): Point => {
        const u = sin(t * Math.PI)
        const x = w * (1 - t * t * t - 0.165 * u + 0.18 * u * u * u)
        return [axis + side * x, h * t + 0.41 * u, z - 0.69 * u - 0.28 * sin(t * tau)]
      }
      const base = arch(0)
      foot(add(base, up, 0.29), 0.69, onyx)
      tube(arch, (t) => 0.26 + 0.29 * (1 - t) ** 6 + 0.13 * t ** 4, tendon, 30, 12, 1.12)
      for (let k = 0; k < joints; k++) {
        const t = (k + 0.5) / joints
        const p = arch(t),
          u = sin(Math.PI * t)
        const radius = 0.36 + 0.33 * (1 - t) ** 7 + 0.21 * t ** 6
        const step = (q: number) => arch(t + ((q - 0.5) * 0.87) / joints)
        tube(step, (q) => radius * (0.94 + 0.15 * sin(q * Math.PI) - 0.17 * q), bone, 4, 10, 1.08)
        const tip = add(p, front, radius * 0.97)
        if (s.machineNerves >= 0.5 && (k + row) % 3) {
          // Alternate the exposed pivots with slips of overlapping bone.
          // Each slips under the adjacent shell at its narrow end.
          for (const sign of banks) {
            const fin = curve(
              add(step(0.09), front, 0.69 * radius),
              add(tip, [0.79 * sign, 0.38, 0.29], radius),
              add(tip, [0.44 * sign, 0.67, 0.72], radius),
              add(step(1), [0.17 * sign, 0.04, 1.21], radius),
            )
            tube(
              fin,
              (q) => radius * (0.041 + 0.234 * sin(Math.PI * q)),
              sign < 0 ? cartilage : ivory,
              6,
              6,
              0.71,
            )
          }
        } else {
          disc(tip, radius * 0.39, radius * 0.42, onyx, 10)
          if (!preview || k % 2 === 0)
            disc(
              add(tip, front, radius * 0.231),
              radius * 0.19,
              radius * 0.075,
              k % 4 === 0 ? vein : ivory,
              8,
            )
        }
        if (s.machineSweep > 0) {
          const stagger = s.machineNerves >= 0.5 ? 1 + 0.21 * sin(t * tau + row * 1.19) : 1
          const length = (0.52 + 0.77 * u) * s.machineSweep * stagger
          const swept = curve(
            p,
            add(p, [side * 0.74, 0.17, 0.31], length),
            add(p, [side * 0.97, 0.71, 0.38], length),
            add(p, [side * 0.83, 1.17, 0.14], length),
          )
          tube(swept, (q) => 0.011 + radius * 0.57 * (1 - q) ** 1.35, ivory, 5, 6, 0.72)
        }
      }
      for (const sign of banks) {
        const rail = (t: number) =>
          add(arch(t), [sign * 0.26 * side, 0.04 * t, 0.37 + 0.24 * (1 - t) ** 4 + 0.15 * t ** 7])
        tube(rail, 0.066, sign > 0 ? cartilage : ivory, 25, 6)
      }
      // A branching fibre follows the inner edge, passes through the
      // knuckle and trails back to the corresponding joint on the next arch.
      for (let i = 0; i < Math.round(s.machineNerves); i++) {
        const t = 0.22 + 0.138 * i
        const filament = (q: number) =>
          add(arch(q), [
            -side * (0.439 + 0.043 * i - 0.17 * (1 - q) ** 14),
            -0.11 * q,
            0.22 + 0.073 * i + 0.063 * sin(14 * q + i),
          ])
        tube((q) => filament(t * q), 0.021 + i * 0.003, nerve, 16, 6)
        const junction = filament(t)
        disc(junction, 0.104, 0.11, onyx, 9)
        disc(add(junction, front, 0.061), 0.061, 0.043, vein, 8)
        if (row + 1 < rows) {
          const b = add(junction, front, stride)
          const bow = curve(
            junction,
            add(junction, [-side * 0.28, -0.41, 0.34 * stride]),
            add(b, [-side * 0.17, -0.84, -0.33 * stride]),
            b,
          )
          tube(bow, 0.038, i % 2 ? nerve : cartilage, 13, 6)
        }
      }
      if (s.machineNerves >= 0.5) {
        // Nested collarbones turn inward to the crown. Their arcs stop
        // short of the channel so the whole sheet of water remains visible.
        for (let j = 0; j < 4; j++) {
          const t = 0.625 + j * 0.072
          const socket = arch(t)
          const collar = curve(
            socket,
            add(socket, [-0.37 * side, 0.74, 0.49]),
            [axis + side * (0.41 + j * 0.16), h - 0.16, z - 0.61 + j * 0.17],
            [axis + side * (0.37 + 0.15 * j), h - 0.91 - 0.13 * j, z + 0.41],
          )
          tube(
            collar,
            (q) => 0.024 + 0.152 * (1 - q) + 0.049 * sin(q * Math.PI),
            j % 2 ? cartilage : ivory,
            12,
            8,
            0.87,
          )
          if (!preview && j === 1)
            tube((q) => add(collar(q), front, 0.12 * (1 - q) + 0.034), 0.024, nerve, 12, 6)
        }
        const base = arch(0.05)
        tube(
          curve(
            base,
            add(base, [side * 0.19, 0.47, 0.81]),
            add(base, [-side * 0.71, 0.97, 0.72]),
            add(base, [-side * 0.72, 1.41, 0.19]),
          ),
          (q) => 0.019 + 0.174 * (1 - q),
          ivory,
          9,
          8,
        )
      }
      const root = add(base, [-0.46 * side, 1.16, 0.42])
      disc(root, 0.144, 0.19, cartilage, 14)
      disc(add(root, front, 0.097), 0.102, 0.023, vein, 12)
      if (row + 1 < rows) {
        // Pairs of returning ribs bend into a shared longitudinal spine.
        for (let i = 0; i < 4; i++) {
          const t = 0.52 + 0.13 * i
          const a = arch(t),
            b = add(a, [0, 0, stride])
          const line = curve(a, add(a, [-0.52 * side, -0.53, 0.93]), add(b, [-0.45 * side, -0.96, -1.1]), b)
          tube(line, (q) => 0.074 + 0.13 * (1 - sin(Math.PI * q)), i % 2 ? bone : cartilage, 9)
        }
      }
    }
    const skull: Point = [axis, h - 0.23, z]
    if (s.machineNerves >= 0.5) {
      for (const side of banks) {
        const claw = curve(
          add(skull, [side * 0.23, 0.05, 0.22]),
          add(skull, [side * 1.46, 0.25, 0.34]),
          add(skull, [side * 1.13, -0.71, 1.21]),
          add(skull, [side * 0.22, -1.03, 0.87]),
        )
        tube(claw, (q) => 0.03 + 0.19 * (1 - q) + 0.071 * sin(q * Math.PI), ivory, 11, 8, 0.76)
        tube((q) => add(claw(q), front, 0.161 - 0.12 * q), 0.038, nerve, 11, 6)
      }
    }
    tube(
      (t) => add(skull, [0, -0.67 * cos(t * Math.PI), 0.74 * sin(t * Math.PI)]),
      (t) => 0.02 + 0.65 * sin(t * Math.PI),
      onyx,
      15,
      16,
      0.74,
      true,
      [1, 0, 0],
    )
    for (let i = 0; i < 6; i++) {
      const p = add(skull, [0, 0.09 - i * 0.119, 1.09 - 0.029 * i * i])
      disc(p, 0.31 - i * 0.033, 0.12, i === 5 ? vein : cartilage, 12)
    }
  }
  if (rows > 1)
    tube((t) => [axis, h + 0.07, s.machineZ + stride * (rows - 1) * t], 0.35, bone, 1, 14, 1, true, up)
}

// Each horn runs from a rooted stalk to a bell facing the viewer. The
// mouth is open, with rings receding into it and a lamp set at the throat.
function organ({ tube, foot, disc, torus, rod, beam, preview }: Shop, s: Settings, i: number) {
  const side = i % 2 ? 1 : -1,
    k = Math.floor(i / 2),
    z = s.machineZ + 3.08 * k
  const scale = s.machineScale * (1 - 0.13 * k)
  const base: Point = [axis + s.machineWidth * side, 0, z]
  const point = (x: number, y: number, d: number) => add(base, [side * x, y, d], scale)
  foot(add(base, up, 0.37), 0.74 * scale, onyx)
  const pipe = curve(
    point(0, -0.15, 0),
    point(0.84, 2.01, -0.6),
    point(-0.61, 3.29, -1.23),
    point(-0.61, 3.29, 0.81),
  )
  tube(
    pipe,
    (t) => scale * (0.46 - 0.2 * sin(Math.PI * t) + 0.19 * t ** 4),
    onyx,
    22,
    18,
    1,
    false,
    [1, 0, 0],
  )
  for (let j = 0; j < 12; j++) {
    const t = (j + 0.5) / 12
    tube(
      (q) => pipe(t + (q - 0.5) * 0.047),
      (q) => scale * (0.52 - 0.19 * sin(Math.PI * t) + 0.19 * t ** 4 + 0.031 * sin(q * Math.PI)),
      j % 3 === 2 ? cartilage : bone,
      2,
      12,
      1,
      false,
      [1, 0, 0],
    )
  }
  const mouth = point(-0.61, 3.29, 0.64)
  disc(mouth, 0.49 * scale, 0.09 * scale, tendon)
  disc(add(mouth, front, 0.051 * scale), 0.23 * scale, 0.047 * scale, vein)
  disc(add(mouth, front, 0.085 * scale), 0.17 * scale, 0.048 * scale, onyx)
  torus(point(-0.61, 3.29, 0.81), 0.66 * scale, 0.069 * scale, ivory)
  if (s.machineLab >= 0.5) {
    const hub = point(-0.61, 3.29, 0.79)
    const rim = (angle: number, offset: number, d: number) =>
      add(hub, [cos(angle) * offset, sin(angle) * offset, d], scale)
    torus(hub, 0.731 * scale, 0.071 * scale, steel)
    for (let j = 0; j < 10; j++) {
      const a = (tau * j) / 10
      disc(rim(a, 0.731, 0.062), 0.045 * scale, 0.057 * scale, j % 5 ? chrome : caution, 6)
      if (!(j % 5))
        beam(rim(a, 0.7, 0.052), rim(a, 0.92, 0.045), 0.19 * scale, 0.14 * scale, armor, 0.137 * scale)
    }
    const a = point(0.71, 2.96, -0.24),
      b = point(0.89, 4.47, -0.32)
    rod(a, b, 0.127 * scale, steel)
    rod(b, add(b, up, 0.15), 0.143 * scale, beacon)
    tube(curve(point(-0.61, 3.35, -0.48), point(0.43, 3.61, -0.72), a, b), 0.071 * scale, hose, 11, 7)
    for (const j of banks) {
      const clamp = point(0.06, 1.4 + j * 0.31, 0.18)
      rod(add(clamp, up, -0.069), add(clamp, up, 0.069), 0.47 * scale, steel, 12)
      rod(clamp, add(clamp, [1.78 * side, 0, 0]), 0.084 * scale, chrome)
    }
  }
  for (let j = 0; j < 8; j++) {
    const a = j / 7
    const back = curve(
      point(0.05 + 0.51 * a, 0.09, 0.19),
      point(1.5 + a, 0.75, -0.47 * a),
      point(1.53 + a, 4.4 + a, -0.83),
      point(0.32 + 0.84 * a, 5.58 + 0.25 * sin(tau * a) - 2.11 * a, -0.86),
    )
    tube(back, (t) => scale * (0.035 + 0.139 * sin(t * Math.PI)), j % 2 ? bone : onyx, 12, 7)
    if (j % 2 || (preview && j % 4)) continue
    const coil = curve(
      point(-0.15, 0.09, 0.12),
      point(-1.5 - 0.6 * a, 0.81, -1.1 * a),
      point(0.15 - 0.55 * a, 1.39, 0.74),
      point(-0.52 + 0.23 * a, 3.07, 0.28),
    )
    tube(coil, (0.061 + 0.017 * a) * scale, j % 2 ? cartilage : ivory, 12, 7)
  }
  for (const sign of banks) {
    const tusk = curve(
      point(-0.61, 3.82, -0.68),
      point(-0.61 + sign * 1.54, 4.17, 0.77),
      point(-0.61 + sign * 0.85, 2.83, 1.16),
      point(-0.61 + sign * 0.32, 1.92, 1.31),
    )
    tube(tusk, (t) => scale * (0.008 + 0.211 * (1 - t)), bone, 13, 8)
  }
}

// A spiral diaphragm. Foils emerge from behind the bowl and curl up
// around the inner lens, casting real shadows and reflected silhouettes.
function iris(kit: Shop, s: Settings) {
  const { disc, torus, tube, foot, preview } = kit
  const r = s.machineIris,
    { y, z } = irisMount(s)
  const p: Point = [axis, y, z]
  const at = (radius: number, a: number, depth: number): Point =>
    add(p, [radius * cos(a), radius * sin(a), depth], r)
  disc(p, 0.93 * r, 0.17 * r, onyx, 56)
  for (const [radius, d, bore, f] of [
    [0.98, 0, 0.073, bone],
    [0.84, 0.09, 0.034, ivory],
    [0.47, 0.153, 0.025, vein],
    [0.37, 0.22, 0.074, bone],
    [0.262, 0.244, 0.025, cartilage],
  ] as const) {
    torus(add(p, front, d * r), radius * r, bore * r, f)
  }
  const bladeCount = 36
  for (let i = 0; i < bladeCount; i++) {
    const a = (i * tau) / bladeCount
    const vane = (t: number) =>
      at(0.39 + 0.58 * t, a - 0.29 + 0.52 * t ** 0.78, 0.119 + 0.084 * sin(t * Math.PI))
    tube(vane, (t) => r * (0.022 + 0.055 * sin(t * Math.PI)), i % 4 ? bone : ivory, 7, 8, 0.75)
    const spur = curve(
      at(0.83, a, 0.08),
      at(1.09, a + 0.08, 0.13),
      at(1.25, a + 0.22, -0.02),
      at(1.29 + 0.17 * cos(4 * a), a + 0.37, -0.03),
    )
    if (s.machineArmor < 0.5)
      tube(spur, (t) => r * (0.004 + 0.073 * (1 - t)), i % 2 ? cartilage : bone, 6, 7, 0.74)
    if (!preview || i % 2 === 0) disc(at(0.72, a + 0.06, 0.241), 0.022 * r, 0.043 * r, i % 3 ? onyx : vein, 7)
  }
  if (s.machineArmor >= 0.5) shutters(kit, s, p)
  disc(add(p, front, 0.189 * r), 0.28 * r, 0.12 * r, vein, 40)
  tube(
    (t) => add(p, front, r * (0.246 + 0.138 * t)),
    (t) => r * (0.005 + 0.197 * Math.sqrt(1 - t * t)),
    pupil,
    10,
    28,
    1,
    true,
    up,
  )
  for (const side of banks) {
    const base: Point = [axis + side * (0.72 + r), 0.32, z + 0.61]
    foot(base, 0.52, bone)
    for (let j = 0; j < 6; j++) {
      const root = add(base, [side * (j - 2.5) * 0.16, 0, 0.11 * sin(j)])
      const arc = curve(
        root,
        add(root, [side * 2, 0.34 * y, -0.13 * j]),
        add(root, [-side * 1.26, 0.51 * y, 0.27 * j]),
        add(p, [side * (0.83 + 0.017 * j) * r, -0.14 * r, -0.11 * j]),
      )
      tube(arc, 0.086 + j * 0.013, j % 2 ? cartilage : bone, 17, 7)
    }
    if (s.machineArmor >= 0.5) {
      const pin = add(p, [side * 0.84, -0.37, 0.098], r)
      const elbow = add(base, [side * 0.4, 2.62, 0.96])
      kit.beam(base, elbow, 0.93, 0.81, steel, 0.69)
      kit.beam(elbow, pin, 0.74, 0.76, armor, 0.57)
      kit.rod(add(pin, front, 0.47), add(elbow, front, 0.47), 0.123, chrome)
      bearing(kit, pin, 0.51, 0.97)
      bearing(kit, elbow, 0.61, 1.07)
    }
  }
}

function weir({ block, tube, rod, panel }: Shop, s: Settings) {
  if (!machineExcavated(s) || s.riverEnabled) return
  const industrial =
      s.machineBays +
        s.machineArms +
        s.machineHoist +
        s.machineCrew +
        s.machineLab +
        s.machinePylons +
        s.machineHull +
        s.machineRobot +
        s.machineWeld +
        s.machineCranes >
      0,
    w = Math.max(5.23, s.machineWidth + 1.2)
  block(axis, 1.17, -4.71, 2 * w, 10.31, 2.66, industrial ? iron : tendon, true)
  block(axis, 6.34, -3.42, 2 * w, 0.135, 0.32, industrial ? chrome : ivory)
  for (const side of banks) {
    if (industrial) {
      block(axis + side * (w + 0.17), 2.83, -4.25, 0.87, 7.15, 2.86, concrete, true)
      for (let j = 0; j < 3; j++) {
        const x = axis + side * (1.43 + ((w - 1.44) * (j + 0.5)) / 3)
        panel([x, 5.66, -3.02], (w - 1.51) * 0.311, 0.94, 0.28, j === 1 ? armor : steel)
        panel([x, 1.07, -3.02], (w - 1.51) * 0.311, 1.82, 0.25, steel)
      }
    }
    for (let i = 0; i < 11; i++) {
      const x = axis + side * (((i + 1) * w) / 11 - 0.21)
      if (industrial) {
        block(x, 2.69, -3.26, w * 0.079, 7.14, 0.25, i % 4 ? louver : enamel)
        if (i >= 2) rod([x, 4.42 + (i % 3) * 0.22, -3.14], [x, 6.22, -3.14], 0.057, chrome, 6)
      } else {
        const stem = curve(
          [x, -0.67, -3.3],
          [x - side * 1.26, 1.95, -2.93],
          [x + side * 0.91, 4.12, -3.51],
          [x, 6.24, -3.29],
        )
        const f = s.machineNerves >= 0.5 && i < 3 ? onyx : i % 3 ? bone : cartilage
        tube(stem, (t) => w * (0.035 + 0.014 * cos(tau * 3 * t)), f, 18)
      }
    }
  }
}

// Bearing races, seals and a bolt circle around the pin. Reuse the same
// assembly at the shoulder, elbow, wrist and the trolley's pulley.
function bearing({ disc, preview }: Shop, p: Point, r: number, d: number) {
  disc(p, r, d, iron)
  for (const face of banks) {
    const at = (z: number) => add(p, front, face * (d * 0.5 + z * r))
    disc(at(0.063), r * 0.916, r * 0.14, enamel)
    disc(at(0.15), r * 0.56, 0.096 * r, hose)
    disc(at(0.21), r * 0.394, 0.097 * r, chrome, 12)
    disc(at(0.27), r * 0.262, 0.081 * r, iron, 6)
    if (preview || face < 0) continue
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8
      disc(add(at(0.146), [cos(a), sin(a), 0], r * 0.726), r * 0.063, 0.079 * r, chrome, 6)
    }
  }
}

function arm(kit: Shop, s: Settings, side: number) {
  const { rod, block, beam, foot, tube, disc } = kit
  const z = s.machineZ,
    x = axis + side * s.machineWidth
  const a: Point = [x, 1.92, z],
    c: Point = [axis + side * wristOffset(s), s.machineLift, z]
  // Equal-length links meet on the upper half of the perpendicular
  // bisector of the segment between the shoulder and wrist.
  const line = add(c, a, -1),
    half = hypot(...line) * 0.5
  const rise = Math.sqrt(3.75 ** 2 - half * half)
  const b = add(mix(a, c, 0.5), unit(cross(line, front)), side * rise)
  foot([x, 0.49, z], 1.3, iron)
  for (const [y, h, r, f] of [
    [0.55, 0.17, 1.34, caution],
    [0.71, 0.23, 1.21, hose],
    [0.93, 0.24, 1.14, enamel],
    [1.13, 0.17, 0.98, chrome],
  ] as const) {
    rod([x, y - h / 2, z], [x, y + h / 2, z], r, f, 22)
  }
  block(x, 1.43, z, 1.52, 0.61, 1.28, enamel)
  for (const sign of banks) block(x + sign * 0.64, 1.6, z, 0.21, 0.72, 1.35, iron)
  block(x, 1.44, z + 0.651, 0.84, 0.16, 0.063, louver)

  function segment(start: Point, end: Point, w: number) {
    const delta = add(end, start, -1)
    const normal = unit(cross(delta, front))
    const pt = (t: number, n: number, d: number) => add(add(mix(start, end, t), normal, w * n), front, d)
    beam(start, end, w, 0.79, iron, w * 0.7)
    for (const sign of banks) {
      const face = (t: number, n: number, d: number) => pt(t, n, sign * d)
      beam(face(0.03, 0, 0.46), face(0.74, 0.03, 0.46), w * 0.93, 0.187, enamel, w * 0.71)
      beam(face(0.19, 0.16, 0.56), face(0.51, 0.15, 0.56), w * 0.31, 0.041, louver)
      beam(face(0.22, -0.17, 0.56), face(0.62, -0.11, 0.56), w * 0.12, 0.022, cream)
      beam(face(0.64, 0, 0.56), face(0.83, 0, 0.54), w * 0.68, 0.079, caution, w * 0.53)
      // The outer ram ends in a chromed piston. Its short mounts share
      // their pins with the box girder, keeping the linkage closed.
      const p = pt(0.062, sign * 0.6, 0),
        q = pt(0.87, sign * 0.53, 0)
      beam(pt(0.064, sign * 0.31, 0), p, 0.33, 0.54, enamel)
      beam(pt(0.87, sign * 0.24, 0), q, 0.26, 0.46, enamel)
      rod(p, mix(p, q, 0.56), 0.146, iron)
      rod(mix(p, q, 0.49), mix(p, q, 0.58), 0.163, cream)
      rod(mix(p, q, 0.58), q, 0.087, chrome)
      for (let j = 0; j < 3; j++) {
        const d = sign * (0.29 - 0.11 * j)
        const line = curve(
          pt(0.026, 0.16, d),
          pt(0.06, 1.81 + j * 0.19, d),
          pt(0.74, 0.85 + 0.21 * j, d),
          pt(0.92, 0.25, d),
        )
        tube(line, j === 0 ? 0.064 : 0.042, j === 2 ? chrome : hose, 14, 6)
      }
    }
  }
  segment(a, b, 1.21)
  segment(b, c, 0.91)
  bearing(kit, a, 0.82, 1.55)
  bearing(kit, b, 0.72, 1.29)
  bearing(kit, c, 0.49, 1.09)
  const head = add(c, up, -0.58)
  block(head[0], head[1], z, 0.81, 0.39, 0.79, iron)
  block(head[0], head[1], z + 0.41, 0.73, 0.23, 0.053, enamel)
  block(head[0], head[1], z + 0.46, 0.43, 0.092, 0.043, lamp)
  rod(add(c, up, -0.74), add(c, up, -0.81), 0.25, lamp)
  for (const sign of banks) {
    const knuckle = add(c, [sign * 0.327, -0.68, 0])
    const pivot = add(c, [sign * (0.43 + 0.41 * s.machineGrip), -1.16 + 0.12 * s.machineGrip, 0])
    const tip = add(c, [sign * (0.048 + 0.81 * s.machineGrip), -1.53 + 0.098 * s.machineGrip, 0])
    beam(knuckle, pivot, 0.23, 0.48, enamel, 0.19)
    beam(pivot, tip, 0.193, 0.44, chrome, 0.047)
    disc(knuckle, 0.143, 0.58, iron, 12)
    disc(pivot, 0.12, 0.55, iron, 12)
    disc(add(pivot, front, 0.28), 0.068, 0.034, cream, 6)
  }
}

function pumpHouse(kit: Shop, s: Settings) {
  const { block, disc, rod, torus, beam, tube, preview } = kit
  const count = Math.round(s.machineBays),
    stride = 4.3
  for (const side of banks) {
    const wall = axis + side * (s.machineWidth + 1.78)
    const bank = axis + side * (s.machineWidth + 2.67)
    for (let j = 0; j < count; j++) {
      const z = s.machineZ + j * stride,
        top = 8.7 + (side === 1 ? 1.71 : 0) + (j % 2) * 1.34
      const ctr = z - stride * 0.5
      const x = wall + side * 2.09
      block(bank, -1.65, ctr, 4.18, 4.23, stride, iron, true)
      block(bank, 0.51, ctr, 4.31, 0.21, stride, grate)
      block(x, (top + 0.36) / 2, ctr, 4.15, top - 0.36, stride, iron)
      block(x, 3.1, z, 4.07, 4.71, 0.073, enamel)
      block(x, top - 0.61, z, 3.97, 1.16, 0.12, louver)
      block(wall, top * 0.51, ctr, 0.34, top, stride * 0.89, louver)
      block(wall, 0.51 * top, z, 0.43, top, 0.41, enamel)
      block(x, top + 0.1, ctr, 4.42, 0.21, stride, chrome)
      block(x, top + 0.73, ctr, 2.73, 1.13, 2.61, louver)
      for (const h of [1.81, 5.31, 7.74]) {
        const b = wall - 0.47 * side
        block(b, h, ctr, 1.28, 0.17, stride, iron)
        block(b - 0.71 * side, h - 0.12, ctr, 0.071, 0.19, stride, caution)
        block(b - 0.65 * side, h + 0.91, ctr, 0.07, 0.064, stride, cream)
        block(b - 0.65 * side, h + 0.51, ctr, 0.046, 0.042, stride, chrome)
        for (let i = 0; i < 4; i++) {
          const end = z - (i * stride) / 4
          block(b - 0.65 * side, h + 0.47, end, 0.067, 0.9, 0.067, cream)
          block(wall - 0.21 * side, h + 0.94, end - 0.57, 0.04, 1.1, 0.91, windowPane)
        }
        block(b - 0.76 * side, h - 0.19, ctr, 0.051, 0.033, 1.57, lamp)
      }
      block(wall - side * 1.3, 2.72, z + 0.57, 0.18, 0.23, 0.41, lamp)
      block(wall - side * 0.61, 2.89, z + 0.38, 1.74, 0.11, 0.176, iron)
      for (let k = 0; k < 4; k++) {
        const xx = x + (k - 1.5) * 0.95
        const height = top + 1.6 + 1.41 * sin(k + j + side)
        rod([xx, top, ctr + 0.91], [xx, height, ctr + 0.91], 0.189, chrome)
        rod([xx, height - 0.14, ctr + 0.91], [xx, height, ctr + 0.91], 0.233, enamel)
        block(xx, 2.97, z + 0.12, 0.74, 4.07, 0.14, louver)
      }
      // A shrouded fan sits above a riveted duct. The blades have actual
      // pitch and the wire guard is raised clear of the swept volume.
      const fan: Point = [x, 6.31, z + 0.27]
      disc(fan, 1.92, 0.62, cream, 32)
      disc(add(fan, front, 0.35), 1.63, 0.14, hose, 32)
      torus(add(fan, front, 0.47), 1.75, 0.14, iron)
      const rim = (a: number, r: number, d: number) => add(fan, [cos(a) * r, sin(a) * r, d])
      for (let i = 0; i < 12; i++) {
        const a = (i * tau) / 12
        beam(rim(a, 0.29, 0.55), rim(a + 0.42, 1.55, 0.51), 0.25, 0.11, i % 3 ? iron : chrome, 0.51)
        disc(rim(a + 0.14, 1.89, 0.32), 0.052, 0.091, chrome, 6)
        if (i % 2 === 0) rod(rim(a, 0.27, 0.69), rim(a, 1.76, 0.69), 0.038, iron, 5)
      }
      disc(add(fan, front, 0.63), 0.41, 0.37, enamel)
      disc(add(fan, front, 0.83), 0.23, 0.074, chrome)
      if (!preview) torus(add(fan, front, 0.69), 1.17, 0.024, chrome)
      // The pipe bends around the corner and runs down behind the deck.
      for (let k = 0; k < 3; k++) {
        const q = x + (k - 1) * 0.56
        tube(
          curve([q, 4.51, z + 0.31], [q, 0.97, z + 0.31], [q, 1.76, z + 1.17], [q, -0.04, z + 1.17]),
          0.207,
          k === 0 ? enamel : chrome,
          9,
        )
        rod([q, 3.14, z + 0.371], [q, 3.44, z + 0.371], 0.247, iron)
      }
    }
  }
}

// An inspection plate on the crane carries two cut-metal characters
// (水厂, waterworks). Keeping strokes in the mesh also mirrors the sign.
function plate({ block, beam }: Shop, x: number, y: number, z: number) {
  block(x, y, z, 2.34, 1.02, 0.081, sign)
  const stroke = (a: number, b: number, c: number, d: number) => {
    beam([x + a, y + b, z + 0.048], [x + c, y + d, z + 0.048], 0.067, 0.023, cream)
  }
  stroke(-0.47, 0.39, -0.47, -0.36)
  stroke(-0.47, -0.35, -0.61, -0.3)
  stroke(-0.83, 0.12, -0.59, 0.12)
  stroke(-0.59, 0.12, -0.68, -0.091)
  stroke(-0.68, -0.091, -0.88, -0.26)
  stroke(-0.19, 0.237, -0.394, 0.034)
  stroke(-0.45, 0.11, -0.33, -0.135)
  stroke(-0.33, -0.135, -0.11, -0.28)
  stroke(0.2, 0.31, 0.89, 0.31)
  stroke(0.23, 0.31, 0.21, -0.12)
  stroke(0.21, -0.12, 0.091, -0.36)
}

function overhead(kit: Shop, s: Settings) {
  const { block, beam, tube, rod, foot } = kit
  const h = s.machineHoist,
    w = s.machineWidth + 1.5,
    z = s.machineZ
  const trolley = axis + w * 0.31
  for (const side of banks) {
    const x = axis + side * w
    foot([x, 0.41, z], 0.67, iron)
    block(x, h / 2, z, 0.62, h, 0.77, enamel)
    block(x, h / 2, z + 0.41, 0.33, h, 0.074, louver)
    block(x, h + 0.49, z, 0.87, 0.84, 0.92, iron)
    const trail = 2.25
    for (let k = 0; k < 2; k++) {
      const f = side < 0 ? 1 : -1
      const q = z + 0.28 * k
      tube(
        curve(
          [x, h, q],
          [x, h - trail - 0.25 * k, q + 0.47],
          [x + f * w * 0.62, h - trail, q + 0.51],
          [axis, h, q],
        ),
        0.039,
        hose,
        17,
        5,
      )
    }
    beam([x, h * 0.69, z], [x - side * 1.73, h, z], 0.24, 0.39, iron)
    block(x, h + 1.37, z, 0.13, 0.93, 0.13, iron)
    block(x, h + 1.91, z, 0.21, 0.27, 0.21, beacon)
  }
  for (const dy of [0, 1.04]) {
    block(axis, h + dy, z, w * 2 + 0.83, 0.23, 0.81, enamel)
    block(axis, h + dy, z + 0.41, w * 2 + 0.83, 0.093, 0.051, caution)
  }
  for (let i = 0; i < 16; i++) {
    const x = axis - w + (i * w) / 8
    const a = h + (i % 2) * 1.04,
      b = h + ((i + 1) % 2) * 1.04
    beam([x, a, z], [x + w / 8, b, z], 0.117, 0.24, iron)
  }
  if (s.machineHull || s.machineWeld >= 0.5) {
    kit.railing([axis - w, h + 1.15, z + 0.39], [axis + w, h + 1.15, z + 0.39], 0.91, steel)
    for (const side of banks) {
      const x = axis + side * (w - 0.39)
      for (let j = 0; j < Math.floor(h / 0.37); j++)
        block(x, 0.32 + 0.37 * j, z + 0.58, 0.52, 0.047, 0.08, chrome)
      block(x - 0.27, h * 0.5, z + 0.58, 0.055, h, 0.08, steel)
      block(x + 0.27, h * 0.5, z + 0.58, 0.055, h, 0.08, steel)
      block(x - 0.68 * side, h - 0.15, z + 0.33, 0.85, 0.12, 0.52, iron)
      block(x - 0.68 * side, h - 0.24, z + 0.38, 0.71, 0.087, 0.18, lamp)
    }
  }
  plate(kit, axis, h + 0.51, z + 0.46)
  block(axis, h - 0.32, z, 1.47, 0.36, 0.69, iron)
  block(axis, h - 0.55, z, 1.15, 0.14, 0.49, lamp)
  block(trolley, h + 0.23, z, 1.53, 1.22, 1.31, enamel)
  block(trolley, h + 0.27, z + 0.69, 1.29, 0.63, 0.11, windowPane)
  const pulley: Point = [trolley, Math.max(0.14, h - 2.71), z + 0.78]
  for (const side of banks) {
    const x = trolley + side * 0.22
    rod([x, h + 0.11, z + 0.78], [x, pulley[1], z + 0.78], 0.043, hose, 6)
  }
  bearing(kit, pulley, 0.35, 0.53)
  tube(
    (t) => add(pulley, [0.21 * sin(4.6 * t), -0.24 - 0.5 * t + 0.088 * sin(6.9 * t), 0]),
    0.067,
    chrome,
    11,
    7,
  )
}

// Two optional repair stations. Each technician faces the inspection
// panel, with an air hose running from the backpack to a helmet coupling.
function station({ block, foot, rod, tube, disc, railing }: Shop, s: Settings, side: number) {
  const x = axis + side * (s.machineWidth * 0.61 + 0.27),
    z = s.machineZ + 2.08
  const p = (dx: number, y: number, dz: number): Point => [x - side * dx, y + 0.33, z + dz]
  for (const k of banks) {
    foot(p(0.63 * k, -0.094, 0.01), 0.28, iron)
    block(x, 0.216, z + 0.49 * k, 2.1, 0.19, 0.096, caution)
  }
  block(x, 0.22, z, 2.13, 0.22, 0.96, grate)
  if (s.machineHull && s.machineHoist) {
    const end = axis + side * (s.machineWidth + 1.5)
    const start = x + side * 1.04
    block((start + end) / 2, 0.24, z, Math.abs(end - start), 0.18, 0.92, grate)
    block(end, 0.24, z - 1.02, 0.96, 0.18, 2.98, steel)
    railing([start, 0.33, z - 0.41], [end, 0.33, z - 0.41], 0.84, armor)
    railing([end + 0.41 * side, 0.33, z + 0.41], [end + 0.41 * side, 0.33, s.machineZ], 0.84, armor)
    rod([end, 0.19, z], [end, -3.3, z], 0.23, iron)
  }
  block(x - side * 0.56, 0.78, z, 0.22, 0.93, 0.42, iron)
  block(x - side * 0.55, 1.26, z, 0.39, 0.25, 0.56, enamel)
  block(x - side * 0.56, 1.39, z, 0.32, 0.022, 0.42, hose)
  for (const k of banks) {
    block(x - side * (0.56 + 0.093 * k), 1.407, z, 0.066, 0.019, 0.26, k === 1 ? beacon : lamp)
    const ankle = p(k * 0.18, 0.117, k * 0.083),
      knee = p(0.076 + k * 0.105, 0.491, k * 0.114)
    block(ankle[0] - 0.041 * side, 0.412, ankle[2], 0.31, 0.15, 0.168, hose)
    rod(ankle, knee, 0.105, suit)
    rod(knee, p(k * 0.067, 0.86, k * 0.102), 0.119, suit)
    rod(mix(ankle, knee, 0.49), mix(ankle, knee, 0.65), 0.11, cream)
    disc(knee, 0.079, 0.18, iron, 9)
    const shoulder = p(0.13, 1.258, k * 0.206),
      elbow = p(0.212, 1.037, k * 0.292),
      hand = p(0.445, 1.132, k * 0.134)
    rod(shoulder, elbow, 0.091, suit)
    rod(elbow, hand, 0.081, suit)
    rod(mix(elbow, hand, 0.59), mix(elbow, hand, 0.8), 0.086, cream)
    rod(mix(elbow, hand, 0.83), hand, 0.086, hose)
    rod(p(-0.189, 0.866, 0.09 * k), p(-0.112, 1.382, 0.09 * k), 0.087, iron)
  }
  const torso = (t: number) => p(t * 0.132, 0.79 + t * 0.591, 0)
  tube(torso, (t) => 0.147 + 0.053 * sin(Math.PI * t), suit, 5, 10, 1.25)
  rod(torso(0.19), torso(0.32), 0.218, iron)
  rod(torso(0.94), torso(1.1), 0.142, hose)
  tube(
    (t) => p(0.189, 1.365 + 0.375 * t, 0),
    (t) => 0.046 + 0.151 * sin(Math.PI * t) ** 0.66,
    cream,
    8,
    12,
  )
  tube(
    (t) => p(0.287, 1.488 + 0.156 * t, 0),
    (t) => 0.091 + 0.055 * sin(Math.PI * t),
    visor,
    5,
    10,
  )
  disc(p(0.141, 1.557, 0), 0.073, 0.419, iron, 9)
  tube(
    curve(p(-0.107, 1.24, 0.13), p(-0.224, 1.28, 0.32), p(0.117, 1.01, 0.34), p(0.195, 1.53, 0.193)),
    0.027,
    hose,
    11,
    6,
  )
  block(x + 0.63 * side, 0.606, z, 0.46, 0.56, 0.74, iron)
  block(x + 0.63 * side, 0.617, z + 0.38, 0.36, 0.32, 0.03, louver)
  block(x + 0.63 * side, 0.93, z, 0.34, 0.091, 0.53, caution)
  rod(p(-0.81, 0.64, -0.18), p(-0.81, 1.42, -0.18), 0.028, chrome, 6)
  rod(p(-0.81, 1.43, -0.18), p(-0.81, 1.54, -0.18), 0.045, beacon, 7)
}

export function machineSculpture(s: Settings, tri: Triangle, preview = false) {
  if (!machinePresent(s)) return
  const kit = shop(tri, preview)
  weir(kit, s)
  if (s.machineRibs >= 0.5) vaults(kit, s)
  for (let i = 0; i < Math.round(s.machinePods); i++) organ(kit, s, i)
  if (s.machineIris) iris(kit, s)
  if (s.machinePylons) pylons(kit, s)
  if (s.machineLab >= 0.5) pumpLab(kit, s)
  if (s.machineCables >= 0.5) cableRuns(kit, s)
  if (s.machineBays >= 0.5) pumpHouse(kit, s)
  for (let i = 0; i < Math.round(s.machineArms); i++) arm(kit, s, i ? 1 : -1)
  if (s.machineRobot) salvageRobot(kit, s)
  if (s.machineWeld >= 0.5) {
    welding(kit, s, -1)
    if (s.machineArms >= 1.5) welding(kit, s, 1)
  }
  if (s.machineHoist) overhead(kit, s)
  if (s.machineHull) wreck(kit, s)
  if (s.machineCranes >= 0.5) portalCranes(kit, s)
  for (let i = 0; i < Math.round(s.machineCrew); i++) station(kit, s, i ? 1 : -1)
}
