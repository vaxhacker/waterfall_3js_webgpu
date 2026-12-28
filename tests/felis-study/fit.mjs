import { refine } from './refine.mjs'
import { anchors, landmarks, pose, project, rad, registration } from './projection.mjs'
export * from './projection.mjs'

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
          ...(row.tailless && { build: { tailless: true } }),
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
  const result = { ...best, count }
  return locked ? result : refine([row], [result])[0]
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
  return refine(rows, best.results)
}
