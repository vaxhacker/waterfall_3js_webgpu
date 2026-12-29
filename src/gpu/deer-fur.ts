import { joints } from '@waterfallsim/studio/graphics/deer-rig'
import { deerStride, furStride } from '@waterfallsim/studio/graphics/deer-layouts'
import { skins, type Mesh } from '@waterfallsim/studio/graphics/deer-form'

/** Spreads `count` hairs evenly over the skin of a body, wherever it is furred.
 * They stand on the same points every time, so a coat never changes. */
export function furOn({ vertices, indices }: Mesh, count: number): ArrayBuffer {
  const view = new DataView(vertices),
    hairs = new DataView(new ArrayBuffer(count * furStride)),
    areas = new Float64Array(indices.length / 3)
  const place = (i: number, k: number) => view.getFloat32(i * deerStride + 4 * k, true),
    byte = (i: number, at: number) => view.getInt8(i * deerStride + at)
  let whole = 0
  for (let f = 0; f < areas.length; f++) {
    const [a, b, c] = [indices[3 * f]!, indices[3 * f + 1]!, indices[3 * f + 2]!]
    if (view.getUint8(a * deerStride + 32) === skins.fur) {
      const u = [0, 1, 2].map(k => place(b, k) - place(a, k)),
        v = [0, 1, 2].map(k => place(c, k) - place(a, k))
      whole += Math.hypot(
        u[1]! * v[2]! - u[2]! * v[1]!,
        u[2]! * v[0]! - u[0]! * v[2]!,
        u[0]! * v[1]! - u[1]! * v[0]!,
      )
    }
    areas[f] = whole
  }
  const influence = new Float32Array(joints.length),
    bones: number[] = []
  let state = 7
  const chance = () => {
    state = (Math.imul(state ^ (state >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0
    return ((state ^ (state >>> 13)) >>> 0) / 2 ** 32
  }
  for (let h = 0, f = 0; h < count; h++) {
    const goal = (whole * (h + chance())) / count
    while (f < areas.length - 1 && areas[f]! < goal) f++
    const corners = [indices[3 * f]!, indices[3 * f + 1]!, indices[3 * f + 2]!] as const,
      r = Math.sqrt(chance()),
      s = chance()
    const shares = [1 - r, r * (1 - s), r * s],
      near = corners[shares.indexOf(Math.max(...shares))]!,
      o = h * furStride,
      n = near * deerStride
    for (let k = 0; k < 3; k++) {
      hairs.setFloat32(
        o + 4 * k,
        corners.reduce((sum, i, j) => sum + shares[j]! * place(i, k), 0),
        true,
      )
      hairs.setInt8(o + 12 + k, Math.round(view.getInt16(n + 12 + 2 * k, true) / 258))
      hairs.setInt8(o + 16 + k, byte(near, 20 + k))
    }
    hairs.setInt8(o + 15, Math.round(254 * chance() - 127))
    // No two hairs are of one length, and a few stick out.
    hairs.setInt8(
      o + 19,
      Math.min(127, Math.round(byte(near, 23) * (0.7 + 0.5 * chance() + 0.35 * chance() ** 6))),
    )
    // A root between vertices needs the same blend as the triangle under
    // it. Taking the nearest vertex's joints lifts tufts off a bent neck.
    bones.length = 0
    for (const [j, vertex] of corners.entries()) {
      const at = vertex * deerStride
      for (let k = 0; k < 4; k++) {
        const weight = view.getUint8(at + 28 + k) * shares[j]!
        if (!weight) continue
        const bone = view.getUint8(at + 24 + k)
        if (!influence[bone]) bones.push(bone)
        influence[bone]! += weight
      }
    }
    if (bones.length > 4) bones.sort((a, b) => influence[b]! - influence[a]!)
    const kept = Math.min(4, bones.length)
    let total = 0,
      sent = 0,
      sum = 0
    for (let k = 0; k < kept; k++) total += influence[bones[k]!]!
    for (let k = 0; k < kept; k++) {
      const bone = bones[k]!
      sum += influence[bone]!
      const next = Math.round((255 * sum) / total)
      hairs.setUint8(o + 20 + k, bone)
      hairs.setUint8(o + 24 + k, next - sent)
      sent = next
    }
    for (const bone of bones) influence[bone] = 0
    for (let k = 0; k < 3; k++) hairs.setUint8(o + 28 + k, view.getUint8(n + 33 + k))
    hairs.setUint8(o + 31, Math.round(255 * Math.min(1, Math.max(0, view.getFloat32(n + 36, true) / 0.64))))
  }
  return hairs.buffer
}
