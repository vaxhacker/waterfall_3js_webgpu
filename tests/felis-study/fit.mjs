// Orthographic fitting for the local reference viewer. All points are in
// decoded image pixels. No per-joint stretching or nonuniform scale.
import { between, catPose, cycle, headPoint, shift } from '../../src/sim/felis/pose'
import { toeAt } from '../../src/ui/felis/specimen'
import { eyeCenter } from '../../src/ui/felis/portrait'

export function pose(o) {
  return catPose(o.phase * (o.action === 'Stalk' ? 1.22 : cycle), o.action, o.turn, o.lower, o.carry, o.nod)
}
export const rad = Math.PI / 180
export function landmarks(cat, mount = false) {
  const { head, rib, hip, tail } = cat
  const h = (x, y, z) => headPoint(cat, shift(head, x, y, z))
  const points = {
    nose: h(5.28, -1.37),
    eye: headPoint(cat, eyeCenter(head, 1)),
    farEye: headPoint(cat, eyeCenter(head, -1)),
    ear: h(-1.01 + 0.24 * Math.sin(2.36 * cat.time + 1), 6.44, 4.53),
    poll: h(-2.55, 3.25),
    chin: h(3.16, -3.54),
    nape: between(h(-3.42, 2.45), shift(rib, 4.12, 5.71), 0.51),
    neck: shift(rib, 4.8, 1.25),
    withers: shift(rib, 1.64, 6.27),
    back: shift(between(rib, hip, 0.4), 0, 5.5),
    loin: shift(hip, 5, 5.08),
    rump: shift(hip, -0.39, 5.12),
    tailRoot: tail[0],
    tailMid: tail[11],
    tailBend: tail[18],
    tailTip: tail[22],
    throat: h(-1.68, -3.44),
    chest: shift(rib, 7.33, -3.55),
    belly: shift(between(rib, hip, 0.4), 0, -9.11),
    tuck: shift(hip, 5.76, -8.76),
    atlas: h(-3.54, -0.39),
    scapula: cat.legs[1].blade,
  }
  for (const l of cat.legs) {
    const names = l.front
      ? ['shoulder', 'elbow', 'wrist', 'foreToe', 'forePad']
      : ['hip', 'knee', 'hock', 'hindToe', 'hindPad']
    const toe = shift(toeAt(l, 1), 0.73, -0.71)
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
export function search(row, locked = false) {
  const sample = anchors(row)
  if (sample.length < 5) return
  const flip = row.flip
  let best,
    count = 0,
    score = Infinity
  const mount = row.group === 'Mount'
  // Broad visual bounds supplied by the annotator. The visible near eye
  // rules out a head looking away. A near-horizontal studio ground line
  // should not be explained away by a steeply elevated camera.
  const [low, high, tiltLimit] =
    row.direction ?? (row.track || row.group === 'Sequence' ? [-3, 12, 7] : [-38, 90, 48])
  const error = (v, lo, hi) => Math.max(lo - v, 0, v - hi)
  const directionCost = (spec, points) => {
    const a = spec.yaw + spec.turn
    const view = error(a, low, high) * 0.14
    const elevation = error(spec.tilt, -tiltLimit, tiltLimit) * 0.32
    const face = project({ nose: points.nose, poll: points.poll }, spec)
    const slope = (p, q) => Math.atan2(p[1] - q[1], spec.flip * (p[0] - q[0]))
    const axis = row.marks.poll ? slope(row.marks.nose, row.marks.poll) - slope(face.nose, face.poll) : 0
    // Flat toes in these specific stills constrain contact. A poor
    // fit cannot be rescued by curling the supporting paw in the air.
    const support = (row.support ?? []).reduce(
      (acc, name) => acc + Math.max(0, points[name].y - 0.21) ** 2,
      0,
    )
    const lateral = mount || row.group === 'Sequence' ? error(spec.yaw, -12, 12) * 0.23 : 0
    return (
      5 * support + view * view + elevation * elevation + lateral * lateral + (mount ? 58 : 4) * axis * axis
    )
  }
  const check = (o, points = landmarks(pose(o), mount)) => {
    if (row.support?.length) {
      const cat = pose(o)
      for (const k of row.support) {
        const leg = cat.legs[(/Fore|fore/.test(k) ? 1 : 0) + (k.startsWith('far') ? 2 : 0)]
        if (!leg.planted) return
      }
    }
    const result = registration(sample, points, o)
    count++
    if (!result) return
    const loss = (result.rms / result.k) ** 2 + directionCost(o, points)
    if (loss < score) {
      score = loss
      best = result
    }
  }
  // Broad pass, then local steps in phase, camera, neck, gaze and tail.
  for (const action of row.group === 'Sequence' || (row.group === 'Profiles' && row.id !== 'step7')
    ? ['Walk']
    : ['Walk', 'Stalk', 'Stand']) {
    for (let f = 0; f < (action === 'Stand' ? 1 : 32); f++)
      for (const lower of locked ? [0] : [-0.67, 0, 0.38, 0.76, 1]) {
        const o = {
          action,
          phase: f / 32,
          lower,
          turn: 0,
          nod: mount && !locked ? 34 : 0,
          carry: 0,
          flip,
          mount,
        }
        const points = landmarks(pose(o), mount)
        for (const yaw of [-24, 0, 24, 48])
          for (const tilt of [-4, 4, 12, 22]) check({ ...o, yaw, tilt }, points)
      }
  }
  if (!best) return
  for (const step of [1, 1, 0.5, 0.25, 0.125]) {
    for (const [key, size, lo, hi] of [
      ['phase', 0.021, 0, 1],
      ['turn', 15, -45, 45],
      ['yaw', 11, -54, 65],
      ['tilt', 6, -20, 42],
      ['lower', 0.18, -0.75, 1],
      ['nod', 12, -20, 45],
      ['carry', 0.37, -1, 1],
    ]) {
      if (locked && ['lower', 'nod', 'carry'].includes(key)) continue
      const base = best
      for (const i of [-2, -1, 1, 2]) {
        const v = base[key] + step * size * i
        if (key === 'phase') check({ ...base, phase: (v + 1) % 1 })
        else if (v >= lo && v <= hi) check({ ...base, [key]: v })
      }
    }
  }
  return { ...best, count }
}

export function angle(a, b, c) {
  const x = a[0] - b[0],
    y = a[1] - b[1],
    u = c[0] - b[0],
    v = c[1] - b[1]
  if (!Math.hypot(x, y) || !Math.hypot(u, v)) return null
  return Math.atan2(Math.abs(x * v - y * u), x * u + y * v) / rad
}

// A single clock, fixed camera, posture and magnification across the six
// exposures. Each photograph has its own crop. Allow translation only.
// A discontinuous jump to the best independent pose is never used here.
export function sequence(rows) {
  const samples = rows.map(anchors)
  let best
  const evaluate = o => {
    if (Math.abs(o.tilt) > 7 || o.yaw + o.turn < -2 || o.yaw + o.turn > 12) return
    const frames = rows.map((_, i) => {
      const spec = { ...o, phase: (1 + o.start + i * o.advance) % 1 }
      const points = landmarks(pose(spec))
      return { spec, points: project(points, spec), free: registration(samples[i], points, spec) }
    })
    if (frames.some(f => !f.free)) return
    const k = frames.reduce((s, f) => s + f.free.k, 0) / frames.length
    let error = 0
    const results = frames.map(({ spec, points }, i) => {
      let dx = 0,
        dy = 0,
        weight = 0,
        sq = 0
      for (const [key, x, y, w] of samples[i]) {
        const [u, v] = points[key],
          a = x - k * u,
          b = y - k * v
        dx += a * w
        dy += b * w
        weight += w
        sq += (a * a + b * b) * w
      }
      const x = dx / weight,
        y = dy / weight
      const mse = Math.max(0, sq / weight - x * x - y * y)
      error += mse
      return { ...spec, k, x, y, rms: Math.sqrt(mse) }
    })
    if (!best || error < best.error) best = { o, error, results }
  }
  for (let start = -0.02; start < 0.1; start += 0.01)
    for (let advance = 0.03; advance <= 0.085; advance += 0.005)
      evaluate({
        action: 'Walk',
        start,
        advance,
        lower: 0.27,
        turn: 0,
        nod: 7,
        carry: 0.8,
        flip: 1,
        yaw: 0,
        tilt: 5,
      })
  for (const scale of [1, 0.5, 0.25, 0.125])
    for (const [key, size, lo, hi] of [
      ['start', 0.01, -0.05, 0.14],
      ['advance', 0.005, 0.03, 0.09],
      ['yaw', 5, -30, 30],
      ['tilt', 4, -10, 20],
      ['turn', 6, -45, 45],
      ['lower', 0.08, 0, 1],
      ['nod', 4, -20, 45],
      ['carry', 0.09, -1, 1],
    ]) {
      const { o } = best
      for (const i of [-2, -1, 1, 2]) {
        const v = o[key] + size * scale * i
        if (v >= lo && v <= hi) evaluate({ ...o, [key]: v })
      }
    }
  return best.results
}
