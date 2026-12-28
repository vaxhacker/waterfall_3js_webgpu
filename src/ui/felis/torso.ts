import { clamp, shade, tint } from '../../sim/felis/coat'
import { between, headPoint, point, shift, type Cat, type Point } from '../../sim/felis/pose'
import { pawPoint, toeAt } from './paws'
import { unit, type Skin, type SkinPoint } from './skin'

const { min, max, floor, ceil, sqrt, abs } = Math

// Blend signed distances locally, then extract one connected surface with
// surface nets. Limbs can move under the skin without exposing a second shell.
class Volume {
  readonly nx: number
  readonly ny: number
  readonly nz: number
  readonly plane: number
  readonly data: Float32Array
  constructor(readonly step: number) {
    this.nx = ceil(72 / step) + 1
    this.ny = ceil(41 / step) + 1
    this.nz = ceil(20 / step) + 1
    this.plane = this.nx * this.ny
    this.data = new Float32Array(this.plane * this.nz).fill(30)
  }
  // An anisotropic sweep between two muscular landmarks. Depth and
  // height scales let the thigh flatten across the track and the chest deepen.
  sweep(a: Point, b: Point, r: number, end: number, blend: number, height = 1, width = 1) {
    const { data, nx, ny, nz, plane, step } = this
    const margin = max(r, end) + blend + step
    const ax = a.x + 36, ay = a.y + 2, az = a.z + 10
    const dx = b.x - a.x, dy = (b.y - a.y) / height, dz = (b.z - a.z) / width
    const k = 1 / max(.00001, dx * dx + dy * dy + dz * dz)
    const x0 = max(0, floor((ax + min(0, dx) - margin) / step))
    const x1 = min(nx - 1, ceil((ax + max(0, dx) + margin) / step))
    const y0 = max(0, floor((ay + (min(0, dy) - margin) * height) / step))
    const y1 = min(ny - 1, ceil((ay + (max(0, dy) + margin) * height) / step))
    const z0 = max(0, floor((az + (min(0, dz) - margin) * width) / step))
    const z1 = min(nz - 1, ceil((az + (max(0, dz) + margin) * width) / step))
    for (let z = z0; z <= z1; ++z) for (let y = y0; y <= y1; ++y) {
      const v = (step * y - ay) / height, w = (step * z - az) / width
      let i = z * plane + y * nx + x0
      for (let x = x0; x <= x1; ++x, ++i) {
        const u = x * step - ax, t = clamp((u * dx + v * dy + w * dz) * k)
        const d = sqrt((u - dx * t) ** 2 + (v - dy * t) ** 2 + (w - dz * t) ** 2) - r - (end - r) * t
        const old = data[i]!, h = max(0, blend - abs(d - old))
        data[i] = min(old, d) - .25 * h * h / blend
      }
    }
  }

  draw(s: Skin, cat: Cat) {
    const { data, nx, ny, nz, plane, step } = this
    const offsets = [0, 1, nx, nx + 1, plane, plane + 1, plane + nx, plane + nx + 1]
    const cells: (SkinPoint | undefined)[] = new Array(plane * 2)
    const corners = new Float32Array(8)
    const strides = [1, nx, plane]
    // Two slices suffice. Every sign change emits one quad shared by
    // the four cells surrounding that edge, irrespective of camera direction.
    for (let z = 0; z < nz - 1; ++z) for (let y = 0; y < ny - 1; ++y) {
      let i = z * plane + y * nx
      for (let x = 0; x < nx - 1; ++x, ++i) {
        if (abs(data[i]!) > step * 2.9) continue
        let mask = 0
        for (let j = 0; j < 8; ++j) {
          const d = data[i + offsets[j]!]!
          corners[j] = d
          if (d < 0) mask |= 1 << j
        }
        if (mask === 0 || mask === 255) continue
        let sx = 0, sy = 0, sz = 0, n = 0, gx = 0, gy = 0, gz = 0
        for (let j = 0; j < 8; ++j) {
          const d = corners[j]!
          gx += j & 1 ? d : -d
          gy += j & 2 ? d : -d
          gz += j & 4 ? d : -d
          for (let bit = 1; bit <= 4; bit *= 2) {
            if (bit & j) continue
            const e = corners[j + bit]!
            if ((d < 0) === (e < 0)) continue
            const t = d / (d - e)
            sx += bit === 1 ? t : j & 1
            sy += bit === 2 ? t : (j >> 1) & 1
            sz += bit === 4 ? t : j >> 2
            ++n
          }
        }
        const p = point((x + sx / n) * step - 36, (y + sy / n) * step - 2, (z + sz / n) * step - 10)
        const normal = unit(gx, gy, gz)
        const v = s.plate.project(p)
        const dip = 20.7 - (cat.hip.y - 1.95 + (cat.rib.y - cat.hip.y + 1.95) * clamp((p.x - cat.hip.x) / (cat.rib.x - cat.hip.x)))
        const h = p.y + dip
        const lower = clamp((17 - h) / 6)
        const front = p.x > (cat.action === 'Fold' ? 7 : 0)
        const leg = cat.legs[(p.z > 0 ? 0 : 2) + (front ? 1 : 0)]!
        const t = clamp((p.y - leg.ankle.y) / max(1, leg.joint.y - leg.ankle.y))
        const local = between(leg.ankle, leg.joint, t)
        // Project stripes onto the length of each limb. A texture sampled
        // at world height would draw one band all the way across the belly.
        const dx = leg.joint.x - leg.ankle.x, dy = leg.joint.y - leg.ankle.y
        const axis = Math.max(.1, Math.hypot(dx, dy))
        const forward = p.x - leg.ankle.x, up = p.y - leg.ankle.y
        const lateral = (forward * dy - up * dx) / axis
        const path = (forward * dx + up * dy) / axis
        const localFoot = Math.hypot(p.x - leg.foot.x, p.y - leg.foot.y, p.z - leg.foot.z)
        const paw = clamp((3.8 - localFoot) * .69)
        const along = cat.action === 'Fold' ? clamp((3.6 - p.y) * .63) * clamp((3.8 - abs(p.z - local.z)) * .6)
          : clamp((16.5 - h) * .24) * clamp((abs(p.x) - 3) * .18) * clamp((5 - abs(lateral)) * .43)
        const rump = p.x > -12 ? p.x : -12 - 5.94 * Math.tanh((-12 - p.x) / 6)
        let torso = s.color(point(rump, h, p.z - cat.rib.z))
        if (cat.action === 'Fold') {
          // The inner crease turns away from the key where the folded
          // thigh presses against the rib cage. Fur falls down each side.
          const u = p.x - cat.hip.x - 6.99
          const curve = u + .088 * (p.y - 6.6) ** 2
          const crease = Math.exp(-curve * curve * .66) * clamp((abs(p.z) - 4) * .66) * clamp((14.1 - p.y) * .31)
          torso = shade(torso, 1 - .44 * crease)
        }
        let limb = s.color(point((front ? 11 : -14) + lateral * .71,
          leg.ankle.y - leg.foot.y + 1.15 + path, p.z - local.z + leg.side * 2))
        if (s.study.coat.marking === 'Bib' && !front && p.y < 11.5)
          limb = tint(limb, 0xfff5ea, clamp((11.5 - p.y) * .66))
        if (paw > 0) {
          const cuff = s.study.coat.marking === 'Bib' || s.study.coat.marking === 'Socks'
          const level = front && cuff ? Math.max(1, p.y - leg.foot.y + 1.15) : 1
          limb = tint(limb, s.color(point(front ? 11 : -14.5, level, leg.side * 2)), paw)
        }
        if (s.study.coat.tone === 'Silver' && s.study.length > 1.35) {
          const bib = clamp((p.x - 10) * .19) * clamp((p.y - 4) * .19) * clamp((7.55 - p.z) * .27)
          torso = tint(torso, 0xf9e6c8, bib)
          if (front) {
            const silverCuff = clamp((p.y - 2.45) * .46) * clamp((5.56 - p.z) * .31)
            limb = tint(limb, 0xfeeace, silverCuff)
          }
        }
        if (cat.action === 'Cradle') {
          if (front) torso = tint(torso, s.color(point(11, 1, leg.side * 2)), clamp((7.4 - localFoot) * .28))
          // The elbow lies across the torso and shades the shorter fur below.
          const seam = p.x - cat.rib.x - 5.11 + .16 * (p.y - 13.2)
          torso = shade(torso, 1 - .31 * Math.exp(-.5 * seam * seam) * clamp((18 - p.y) * .42))
        }
        const far = clamp(-s.plate.facing(point(0, 0, leg.side)))
        const ruff = s.study.coat.tone === 'Silver' && s.study.length > 1.35
        const shadeSide = ruff ? 1 - .48 * clamp((p.z + 1.4) * .24) * clamp((23 - h) * .18) : 1
        const occlusion = shadeSide * (.8 + .2 * clamp(abs(p.z) * .44 + (h - 11) * .12)) * (1 - .21 * far * along)
        v.c = s.light(shade(tint(torso, limb, max(paw, along)), occlusion), normal, v)
        const a = { v, color: v.c, p, n: normal }
        const address = i % (2 * plane)
        cells[address] = a
        const groom = point(-1 + lower * (1 + .49 * (leg.ankle.x - leg.joint.x) / 9),
          -.31 - .68 * lower - .4 * clamp((p.x - 8) * .25), 0)
        if (cat.action === 'Fold') {
          const breeches = clamp((cat.hip.x + 9 - p.x) * .36) * clamp((abs(p.z) - 2.7) * .38)
          groom.x += .78 * breeches
          groom.y -= 1.16 * breeches
        }
        for (let j = 0; j < 3; ++j) {
          if ((corners[0]! < 0) === (corners[1 << j]! < 0)) continue
          const u = strides[(j + 1) % 3]!, w = strides[(j + 2) % 3]!
          const j0 = address + 2 * plane
          const b = cells[(j0 - u) % (2 * plane)], c = cells[(j0 - u - w) % (2 * plane)]
          const d = cells[(j0 - w) % (2 * plane)]
          // New crossings elsewhere during a stride must not reseed this patch.
          if (b && c && d) s.patch(a, b, c, d, groom, .82 - .53 * lower, Math.imul(i * 3 + j, 0x9e3779b1))
        }
      }
    }
  }
}

export function torso(s: Skin, cat: Cat, detailed: boolean) {
  const { hip, rib, breath, head, legs } = cat
  const folded = cat.action === 'Fold', reach = cat.action === 'Reach'
  const gathered = folded || reach || cat.action === 'Cradle' || cat.action === 'Sniff'
  const field = new Volume(s.plate.width < 540 ? .82 : .5)
  const loin = shift(hip, gathered ? 2.23 : -.28, reach ? -.94 : -2.3 - cat.belly * .46)
  const chest = shift(rib, .86, folded ? -.89 : -1.57 - cat.belly * .46)
  if (folded) {
    // The lumbar arch stays above the folded stifle. Fill out the flank
    // down to the heel while the narrower waist rests between the elbows.
    field.sweep(shift(hip, 2, -3.74), shift(rib, 1, -4.08), 5.47, 5.29, 2.1, 1, .92)
    field.sweep(shift(hip, 1.4, -5.55), shift(rib, .74, -5.6), 4.59, 4.51, 1.78, 1, 1.07)
    // Cover the sacrum all the way to the first caudal joint.
    field.sweep(shift(hip, .14, -1.21), cat.tail[0]!, 4.19, 1.82, 1.76, 1, .88)
    // Preserve the lifted shoulder on the far side while rounding
    // the spine towards the haunch, clear of the near cheek.
    const blade = legs[3]!.blade
    field.sweep(shift(blade, -.58, -1.8), shift(blade, .68, 1.52), 2.72, 2.04, 1.51, 1.28, .92)
    const arch = shift(between(hip, rib, .48), .13, .62)
    field.sweep(shift(hip, 1.37, -.51), arch, 5.55, 6.47, 3.23, 1.07, .93)
    field.sweep(arch, shift(rib, 0, -1.06), 6.44, 5.16, 2.03, 1.05, .81)
  }
  if (cat.action === 'Sniff') {
    // The flanks cover the bent stifles in the deep, splayed crouch.
    field.sweep(shift(hip, 1, -4.6), shift(rib, -1, -1.6), 6.05, 6.04, 2.95, 1.14, 1.22)
    field.sweep(shift(hip, 2.6, -.6), rib, 6.45, 6.65, 2.04, 1.1, 1.07)
  }
  if (cat.action === 'Cradle') {
    field.sweep(shift(hip, 3, 1), shift(rib, 1.45, -4.61), 6.27, 6.35, 2.57, 1.17, .89)
    field.sweep(shift(hip, 6.05, -.18), shift(rib, 5.1, -6.61), 4.9, 4.46, 2.51, 1.16, 1.02)
    const arch = shift(between(hip, rib, .5), -2.1, 1.2)
    field.sweep(hip, arch, 5.81, 6.68, 2.4)
    field.sweep(arch, chest, 6.5, 6.04, 2.42)
  }
  const depth = folded ? 1.01 : 1.17
  field.sweep(loin, chest, gathered ? 5.08 : 6.18 + cat.belly * .46, 6.46 + breath + cat.belly * .46, 1, depth, .857)
  field.sweep(shift(hip, gathered ? .71 : -.53, gathered ? -1.12 : -.76),
    shift(hip, 3.15, -1.12), gathered ? 4.35 : 5.78, 5.18, 2.57, 1.04, .9)
  field.sweep(shift(rib, 1.67, -.14), shift(rib, 4.12, -.21), 5.82, 5.11, 2.26, 1.16, .82)
  field.sweep(shift(rib, 4, -.48), headPoint(cat, shift(head, -1.54, -.38)), 5.19, 3.82, 2.3, 1.14, 1)
  if (s.study.length > 1.35 && s.study.view === 'Coat') {
    const ruff = (s.study.length - 1.35) / .45
    field.sweep(shift(rib, 5, -.3), headPoint(cat, shift(head, -1.42, -1.88)),
      4.56 + 1.12 * ruff, 3.65 + ruff, 2.22, 1.39, 1.04)
  }
  // Rounded pectoral sling bridging the front of the rib cage and
  // the two shoulder masses. Keep its lower edge above the elbow.
  if (reach) field.sweep(shift(hip, 1, -1.3), cat.tail[0]!, 4.45, 2.08, 1.73)
  field.sweep(shift(rib, 4.14, -1.61), shift(cat.brisket, -2.52, 1.5),
    4.56, 2.96, 2.22, 1.04, 1.13)
  for (const leg of legs) {
    const { socket, ankle, foot, joint, front, side, blade } = leg
    const high = shift(between(socket, joint, .21), front ? -.68 : -.93, .53, side * .26)
    const low = shift(joint, front ? .84 : -.99, .82, side * .13)
    if (front) {
      const bladeTop = shift(blade, -.31, -2.19)
      if (folded) bladeTop.y = min(bladeTop.y, rib.y + 2.48)
      field.sweep(bladeTop, high, 2.39, 3.51, 2.63, 1.12, .73)
      field.sweep(high, low, 3.57, folded ? 2.12 : 2.52, 2.52, 1, .71)
    } else {
      if (folded) {
        const haunch = shift(hip, 1.41, -3.62, side * 2.73)
        const heel = shift(hip, side > 0 ? .41 : 1.48, -5.89, side * 3.53)
        field.sweep(haunch, heel, 4.51, 4.36, 2.54, 1.08, .86)
        const flank = shift(between(socket, joint, .33), .17, -1.98, side * .45)
        field.sweep(shift(flank, .17, -.47), shift(heel, 1.42, .42, side * .64), 4.96, 4.44, 1.65, 1.14, .77)
        field.sweep(shift(flank, 1.56, -.36, side * .73), shift(heel, 2.09, 1.07, side * 1.41), 4.93, 3.82, 1.13, 1.08, .71)
      }
      if (cat.action === 'Cradle') {
        field.sweep(shift(high, .89, -1.14), shift(low, .41, -2.27), 3.41, 3.19, 2.18, .89, .73)
      } else field.sweep(shift(high, folded ? 1.52 : gathered ? .14 : -1.35, folded ? -2.16 : gathered ? -.83 : .08), low,
        gathered ? 4.01 : 5.22, 3.6, 2.42, gathered ? 1.01 : 1.16, .63)
      if (cat.action !== 'Cradle') field.sweep(shift(low, -.42, 0), between(joint, ankle, .67), 3.32, 1.96, 1.51, .95, .7)
    }
    const wrist = front ? (cat.action === 'Cradle' ? 1.56 : 1.24) : 1.28
    const start = !front && cat.action === 'Cradle' ? between(joint, ankle, .12) : joint
    field.sweep(start, ankle, front ? (folded ? 1.77 : 1.98) : 2.31, wrist, 1.24, 1, .91)
    field.sweep(ankle, pawPoint(leg, -.09, .11), wrist, cat.action === 'Cradle' ? 1.34 : 1.05, .81, 1, .95)
    if (!detailed) {
      const ball = pawPoint(leg, .91, -.14)
      const spread = (front ? 1.4 : 1.27) + .09 * leg.load
      // In recovery the toe bed turns with the phalanges. Only the
      // outer ends of the two middle toes lead the soft common contour.
      field.sweep(between(ankle, foot, .74), ball, 1.01, .96, .67, 1, spread)
      for (let i = 0; i < 4; ++i) {
        const toe = toeAt(leg, i)
        field.sweep(between(ball, toe, .41), toe, .76, .72 + .095 * leg.load, .36, 1, .72)
      }
    }
    if (!front && !folded) field.sweep(shift(ankle, -.53, .59), ankle, .95, 1.05, .78, 1, .87)
  }
  if (folded || !detailed) {
    // Support the resting flank on the ground. Constrain the field
    // before surface extraction so there is no open underside.
    for (let y = 0; y * field.step < 2.7; y++)
      for (let z = 0; z < field.nz; z++)
        for (let i = z * field.plane + y * field.nx, end = i + field.nx; i < end; i++)
          field.data[i] = max(field.data[i]!, 2.08 - y * field.step)
  }
  field.draw(s, cat)
}
