// Orthographic fitting for the local reference viewer. All points are in
// decoded image pixels. No per-joint stretching or nonuniform scale.
import { between, catPose, cycle, earTip, headPoint, shift } from '../../packages/waterfall-core/src/sim/felis/pose'
import { toeAt } from '../../packages/waterfall-core/src/ui/felis/specimen'
import { eyeCenter } from '../../packages/waterfall-core/src/ui/felis/portrait'

export function pose(o) {
  return catPose(
    o.phase * (o.action === 'Stalk' ? 1.22 : cycle),
    o.action,
    o.turn,
    o.lower,
    o.carry,
    o.nod,
    o.build,
  )
}
export const rad = Math.PI / 180
export function landmarks(cat, mount = false) {
  const { head, rib, hip, tail } = cat
  const h = (x, y, z) => headPoint(cat, shift(head, x, y, z))
  const pinna = side => {
    const p = earTip(cat, side)
    return h(p.x, p.y, p.z)
  }
  const points = {
    nose: h(5.28, -1.37),
    eye: headPoint(cat, eyeCenter(head, 1)),
    farEye: headPoint(cat, eyeCenter(head, -1)),
    ear: pinna(1),
    farEar: pinna(-1),
    poll: h(-2.55, 3.25),
    chin: h(3.16, -3.54),
    nape: between(h(-3.42, 2.45), shift(rib, 4.12, 5.71), 0.51),
    neck: shift(rib, 4.8, 1.25),
    withers: shift(rib, 1.64, 6.27),
    back: shift(between(rib, hip, 0.4), 0, cat.action === 'Fold' ? 8.1 : 5.5),
    loin: shift(hip, 5, 5.08),
    rump: shift(hip, -0.39, 5.12),
    tailRoot: tail[0],
    ...(tail.length > 1 && { tailMid: tail[11], tailBend: tail[18], tailTip: tail[22] }),
    throat: h(-1.68, -3.44),
    chest: cat.brisket,
    belly: shift(between(rib, hip, 0.4), 0, -9.11 - cat.belly),
    tuck: shift(hip, 5.76, -8.76 - cat.belly),
    atlas: h(-3.54, -0.39),
    scapula: cat.legs[1].blade,
  }
  for (const l of cat.legs) {
    const names = l.front
      ? ['shoulder', 'elbow', 'wrist', 'foreToe', 'forePad']
      : ['hip', 'knee', 'hock', 'hindToe', 'hindPad']
    const toe = shift(toeAt(l, 1), 0.73 * Math.cos(l.roll), -0.71)
    const ps = [l.socket, l.joint, l.ankle, toe, l.foot]
    for (let i = 0; i < names.length; i++) {
      const k = names[i]
      points[l.side === 1 ? k : 'far' + k[0].toUpperCase() + k.slice(1)] = ps[i]
    }
  }
  if (mount) {
    // Surface landmarks become their actual bony endpoints on the mount.
    Object.assign(points, {
      nose: h(4.54, -0.46),
      eye: h(1.67, 0.55, 2.34),
      chin: h(4.64, -2.41),
      poll: h(-2, 2.89),
      neck: shift(rib, 3.4, 0.47),
      withers: shift(rib, -0.7, 3.65),
      back: shift(rib, -10.28, 3.35),
      loin: shift(hip, 4.5, 2.77),
      rump: shift(hip, -0.56, 1.83),
    })
  }
  return points
}

export function project(points, o) {
  const sy = Math.sin(o.yaw * rad),
    cy = Math.cos(o.yaw * rad)
  const sp = Math.sin(o.tilt * rad),
    cp = Math.cos(o.tilt * rad)
  const out = {}
  for (const k in points) {
    const { x, y, z } = points[k]
    out[k] = [(x * cy - z * sy) * o.flip, (x * sy + z * cy) * sp - y * cp]
  }
  return out
}
export const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
export function registration(sample, points, o) {
  const projected = project(points, o)
  let sx = 0,
    sy = 0,
    tx = 0,
    ty = 0,
    st = 0,
    ss = 0,
    tt = 0,
    sum = 0
  for (const [name, x, y, w] of sample) {
    const [a, b] = projected[name]
    sx += w * a
    sy += w * b
    tx += w * x
    ty += w * y
    st += w * (a * x + b * y)
    ss += w * (a * a + b * b)
    tt += w * (x * x + y * y)
    sum += w
  }
  const cov = st - (sx * tx + sy * ty) / sum
  const variance = ss - (sx * sx + sy * sy) / sum
  if (variance <= 0 || cov <= 0 || sum === 0) return null
  const k = cov / variance
  return {
    ...o,
    k,
    x: (tx - k * sx) / sum,
    y: (ty - k * sy) / sum,
    rms: Math.sqrt(Math.max(0, (tt - (tx * tx + ty * ty) / sum - k * cov) / sum)),
  }
}
export function registered(fit) {
  const xy = project(landmarks(pose(fit), fit.mount), fit)
  for (const k in xy) xy[k] = [fit.x + fit.k * xy[k][0], fit.y + fit.k * xy[k][1]]
  return xy
}

export function anchors(row) {
  const sample = []
  for (const [name, [x, y]] of Object.entries(row.marks)) {
    if (name.startsWith('edge') || name.startsWith('pin')) continue
    let w = row.inferred.includes(name) ? 0.34 : 1
    if (name === 'nose' || /Toe|Pad/.test(name)) w *= 1.65
    if (name === 'tailTip' || name === 'tailMid') w *= 0.16
    sample.push([name, x, y, w])
  }
  return sample
}
