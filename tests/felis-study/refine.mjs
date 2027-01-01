// Fit physical controls of a single articulated animal. All views project the
// same world-space geometry. Image points never displace a rendered vertex.
import { limbLimits, limits } from '../../packages/waterfall-core/src/sim/felis/conformation'
import { anchors, landmarks, pose, project, rad, registered, registration } from './projection.mjs'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const norm = v => v.reduce((s, x) => s + x * x, 0)
const legIndex = k => Number(/fore/i.test(k)) + (k.startsWith('far') ? 2 : 0)

// Solve the damped normal equations. Each variable is measured in fractions
// of its useful range. A nonzero diagonal also handles hidden joints.
function step(columns, residual, damping) {
  const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0)
  const matrix = columns.map((a, i) => [
    ...columns.map((b, j) => dot(a, b) + (i === j ? damping : 0)),
    -dot(a, residual),
  ])
  const n = matrix.length
  for (let j = 0; j < n; j++) {
    const row = matrix[j],
      pivot = row[j]
    for (let k = j; k <= n; k++) row[k] /= pivot
    for (let i = 0; i < n; i++)
      if (i !== j) {
        const b = matrix[i],
          multiple = b[j]
        for (let k = j; k <= n; k++) b[k] -= multiple * row[k]
      }
  }
  return matrix.map(a => a[n])
}

function tune(rows, seed, rounds) {
  const isTrack = rows.length > 1
  const still = !['Walk', 'Stalk'].includes(seed.action)
  const row = rows[0]
  const [yaw, gaze, tilt] = row.viewHint
  const [lo, hi, elevation] = row.direction ?? [-3, 12, 7]
  const samples = rows.map(r =>
    anchors(r)
      .filter(([key]) => !/^tail(Mid|Tip|Bend)/.test(key))
      .map(([key, x, y, w]) => [
        key,
        x,
        y,
        w *
          (key === 'nose'
            ? 3.2
            : /hock|wrist|elbow|Hock|Wrist|Elbow/.test(key)
              ? 3.6
              : /Toe|eye|ear|chin|tailRoot|withers|rump/.test(key)
                ? 1.85
                : 1),
      ]),
  )
  const params = [
    ['yaw', 20, isTrack ? -9 : -42, isTrack ? 9 : 88],
    ['turn', 28, -110, 110],
    ['tilt', 10, -Math.min(12, elevation), elevation],
    ['nod', 18, -32, 48],
    ['lower', 0.4, -0.75, 1],
  ]
  if (!still) params.push(isTrack ? ['start', 0.08, -0.05, 0.14] : ['phase', 0.08, -1, 2])
  if (isTrack) params.push(['advance', 0.02, 0.03, 0.09])
  for (const [key, range] of Object.entries(limits)) {
    if (still && ['lag', 'stride', 'lift', 'blade'].includes(key)) continue
    params.push([key, range, -range, range])
  }
  for (let i = 0; i < 4; i++)
    for (const [key, range] of Object.entries(limbLimits)) {
      if (key === 'timing' && (isTrack || still)) continue
      params.push([key, range, -range, range, i])
    }
  const initialScale =
    Math.hypot(row.marks.tailRoot[0] - row.marks.nose[0], row.marks.tailRoot[1] - row.marks.nose[1]) /
    Math.max(12, 44 * Math.cos(yaw * rad))
  let count = 0
  const constrain = vector =>
    vector.map((v, i) => {
      const [, unit, a, b] = params[i]
      return clamp(v, a / unit, b / unit)
    })
  function evaluate(v) {
    const build = { legs: [{}, {}, {}, {}] }
    if (Number.isFinite(row.faceDepth)) build.faceDepth = clamp(row.faceDepth, 0.8, 1.15)
    const o = { ...seed, build, carry: 0 }
    const residual = []
    for (const [i, [key, unit, , , leg]] of params.entries()) {
      const value = unit * v[i]
      if (leg !== undefined) build.legs[leg][key] = value
      else if (key in limits) build[key] = value
      else o[key] = value
      if (leg !== undefined || key in limits) residual.push(v[i] * (leg !== undefined ? 2.25 : 1.35))
    }
    if (o.action === 'Fold') {
      residual.push((o.yaw - yaw) * 0.31, (build.head ?? 0) * 38, (o.tilt - tilt) * 0.52)
    }
    if (row.headHint !== undefined) residual.push((build.head - row.headHint) * 36)
    if (row.pitchHint !== undefined) residual.push((o.nod - row.pitchHint) * .51)
    if (o.action === 'Stand') residual.push(Math.max(0, -build.head - .1) * 27)
    const a = o.yaw + o.turn
    residual.push(
      (a - clamp(a, lo, hi)) * 0.76,
      (a - gaze) * 0.25,
      (o.yaw - yaw) * 0.106,
      (o.tilt - tilt) * 0.32,
    )
    const frames = rows.map((r, i) => {
      const phase = isTrack ? o.start + o.advance * i : o.phase
      const spec = { ...o, phase: (phase + 2) % 1 }
      const cat = pose(spec)
      const joints = landmarks(cat, spec.mount)
      const result = registration(samples[i], joints, spec)
      count++
      return { r, cat, result, points: project(joints, spec) }
    })
    const k = frames.reduce((s, f) => s + (f.result?.k ?? 0), 0) / frames.length
    const fits = []
    for (const [i, { r, cat, result, points }] of frames.entries()) {
      if (!result || !(k > 0)) return { loss: Infinity }
      let x = 0,
        y = 0,
        sum = 0
      for (const [name, u, v, w] of samples[i]) {
        x += w * (u - k * points[name][0])
        y += w * (v - k * points[name][1])
        sum += w
      }
      x /= sum
      y /= sum
      // Include a fixed photo span in the denominator to avoid rewarding
      // fits that simply shrink the entire subject.
      const unit = Math.sqrt(rows.length) * initialScale
      for (const [name, u, v, w] of samples[i]) {
        const weight = Math.sqrt(w) / unit
        residual.push((u - x - k * points[name][0]) * weight, (v - y - k * points[name][1]) * weight)
      }
      for (const name of r.contacts ?? r.support ?? []) {
        const l = cat.legs[legIndex(name)]
        const contact = (l.front ? 0.64 : 0.6) + (cat.action === 'Stalk' ? 0.09 : 0)
        residual.push(l.planted ? 0 : Math.min(l.phase - contact, 1 - l.phase) * 125)
      }
      for (const name of r.air ?? []) residual.push(Math.max(0, 3.1 - cat.legs[legIndex(name)].foot.y) * 4)
      for (const l of cat.legs) {
        if (cat.action === 'Stand' && l.front) {
          residual.push((l.socket.x - l.ankle.x - 3.25) * .82, (l.socket.y - cat.rib.y) * .94,
            (l.ankle.z - l.socket.z) * .86)
        }
        const base = l.front ? cat.rib : cat.hip
        residual.push(
          Math.max(0, Math.abs(l.socket.y - base.y) - 3) * 1.8,
          Math.max(0, Math.abs(l.socket.x - base.x - (l.front ? 4.58 : -1)) - (l.front ? 5 : 2.9)) * 1.6,
        )
      }
      fits.push({ ...result, x, y, k })
    }
    return { fits, residual, loss: norm(residual) }
  }
  let vector = constrain(
    params.map(([key, unit]) => (seed[key] ?? (row.contacts && key === 'lag' ? 0.14 : 0)) / unit),
  )
  let best = evaluate(vector),
    damping = 18
  for (let j = 0; j < rounds && best.residual; j++) {
    const columns = vector.map((_, i) => {
      const v = vector.slice()
      v[i] += 0.001
      const probe = evaluate(v).residual ?? best.residual
      return probe.map((r, n) => (r - best.residual[n]) * 1000)
    })
    let improved = false
    for (let retry = 0; retry < 5; retry++) {
      const change = step(columns, best.residual, damping)
      const next = constrain(vector.map((v, i) => v + change[i]))
      const test = evaluate(next)
      if (test.loss < best.loss) {
        best = test
        vector = next
        damping = Math.max(0.75, damping * 0.45)
        improved = true
        break
      }
      damping *= 4
    }
    if (!improved) break
  }
  return { ...best, count }
}

// Cubic interpolation of projected guides, followed by inverse camera
// rotation. Depth is a prior, never an observation from the single image.
function tailShape(rows, fits) {
  const r = rows[0],
    f = fits[0]
  if (!r.marks.tailTip && !r.hiddenTail && !r.tailExit) return
  const guides = [[0, 0, 0]]
  if (r.hiddenTail) {
    guides.push([0.5, 2, -2], [1, 5, -4])
  } else {
    for (const [name, t] of [
      ['tailMid', 0.5],
      ['tailBend', 18 / 22],
      ['tailTip', 1],
    ]) {
      if (!r.marks[name]) continue
      let x = 0,
        y = 0
      for (const [i, fit] of fits.entries()) {
        const root = registered(fit).tailRoot
        const p = rows[i].marks[name]
        x += (fit.flip * (p[0] - root[0])) / fit.k
        y -= (p[1] - root[1]) / fit.k
      }
      guides.push([t, x / rows.length, y / rows.length])
    }
    for (const [t, x, y] of r.tailGuides ?? []) {
      const root = registered(f).tailRoot
      guides.push([t, (f.flip * (x - root[0])) / f.k, (root[1] - y) / f.k])
    }
    guides.sort((a, b) => a[0] - b[0])
  }
  const sample = u => {
    const i = guides.findIndex(([t], i) => i > 0 && t >= u)
    const b = guides[i - 1],
      c = guides[i],
      a = guides[i - 2] ?? b,
      d = guides[i + 1] ?? c
    const span = c[0] - b[0],
      t = (u - b[0]) / span
    return [1, 2].map(
      j =>
        b[j] +
        t * t * (3 - 2 * t) * (c[j] - b[j]) +
        span *
          t *
          (1 - t) *
          (((1 - t) * (c[j] - a[j])) / (c[0] - a[0]) - (t * (d[j] - b[j])) / (d[0] - b[0])),
    )
  }
  const path = Array.from({ length: 221 }, (_, i) => sample(i / 220))
  let arc = 0
  for (const [i, p] of path.entries()) {
    if (i) arc += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1])
    p.push(arc)
  }
  const cy = Math.cos(f.yaw * rad),
    sy = Math.sin(f.yaw * rad)
  const cp = Math.cos(f.tilt * rad),
    sp = Math.sin(f.tilt * rad)
  // A curled tail crossing the near hock needs a forward depth prior.
  // Its projected arc is foreshortened by the turn across the body.
  const span = clamp(arc, r.foregroundTail ? 33 : 18, 35.4) / 22
  const tail = []
  let last = path[0]
  for (let i = 1; i <= 22; i++) {
    const t = (arc * i) / 22
    const j = Math.max(1, path.findLastIndex(p => p[2] < t) + 1)
    const a = path[j - 1],
      b = path[j] ?? a
    const p = [0, 1].map(k => a[k] + ((b[k] - a[k]) * (t - a[2])) / Math.max(1e-8, b[2] - a[2]))
    const x = (p[0] - last[0]) * Math.min(1, 35.4 / arc)
    const y = (p[1] - last[1]) * Math.min(1, 35.4 / arc)
    const depth = (r.foregroundTail ? 1 : -1) * Math.sqrt(Math.max(0, span ** 2 - x * x - y * y))
    tail.push(
      x * cy - y * sp * sy + depth * sy * cp,
      y * cp + depth * sp,
      -x * sy - y * sp * cy + depth * cy * cp,
    )
    last = p
  }
  return tail.map(v => +v.toFixed(6))
}

export function refine(rows, initial) {
  if (!rows[0].viewHint) return initial
  const r = rows[0],
    first = initial[0],
    [yaw, gaze, tilt] = r.viewHint
  const candidates = r.stance || r.posture ? [] : [first]
  if (rows.length === 1) {
    const actions = r.posture
      ? [r.posture]
      : r.stance
        ? ['Stand']
        : r.group === 'Profiles' || r.group === 'Sequence'
          ? [first.action]
          : r.group === 'Crouch'
            ? ['Stalk']
            : ['Walk', 'Stand']
    for (const action of actions) {
      for (const phase of action === 'Stand' || r.posture
        ? [0]
        : [
            first.phase,
            (first.phase + 0.21) % 1,
            (first.phase + 0.79) % 1,
            ...(r.contacts ? [0.52, 0.59] : []),
          ]) {
        const spec = {
          ...first,
          action,
          phase,
          turn: gaze - yaw,
          yaw,
          tilt,
          ...(r.posture ? { lower: 0, nod: 6 } : {}),
        }
        const seed = registration(
          anchors(r).filter(([key]) => !/^tail(Mid|Tip|Bend)/.test(key)),
          landmarks(pose(spec), spec.mount),
          spec,
        )
        if (seed) candidates.push(seed)
      }
    }
  }
  let winner,
    count = 0
  for (const seed of candidates) {
    const attempt = tune(rows, seed, 15)
    count += attempt.count
    if (!attempt.fits) continue
    const error = attempt.loss
    if (!winner || error < winner.error) winner = { ...attempt, error }
  }
  if (!winner) return initial
  const fits = winner.fits,
    build = fits[0].build
  // Put grazing contact exactly on the stance interval after the soft
  // optimization. This changes touchdown time, never a pad's world path.
  if (rows.length === 1 && fits[0].action !== 'Stand') {
    const fit = fits[0]
    for (const name of r.contacts ?? r.support ?? []) {
      const i = legIndex(name),
        leg = pose(fit).legs[i]
      if (leg.planted) continue
      const end = (leg.front ? 0.64 : 0.6) + (fit.action === 'Stalk' ? 0.09 : 0)
      const d = leg.phase - end < 1 - leg.phase ? end - 0.0001 - leg.phase : 1.0001 - leg.phase
      build.legs[i].timing = clamp(build.legs[i].timing + d, -limbLimits.timing, limbLimits.timing)
    }
  }
  if (r.tailless) build.tailless = true
  const tail = r.tailless ? undefined : tailShape(rows, fits)
  if (tail) {
    build.tail = tail
    build.reference = pose(fits[0]).time
  }
  for (const [i, fit] of fits.entries()) {
    const p = registered(fit)
    let ss = 0,
      sum = 0
    for (const [k, x, y, w] of anchors(rows[i])) {
      ss += w * ((p[k][0] - x) ** 2 + (p[k][1] - y) ** 2)
      sum += w
    }
    fit.rms = Math.sqrt(ss / sum)
    fit.count = (initial[i].count ?? 0) + count
  }
  return fits
}
