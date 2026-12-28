import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { curtainMask, curtainPaths } from './curtain-region.mjs'

const { abs, max, min, round, floor, ceil } = Math
const rounded = v => round(v * 100) / 100

// Bright or dark vertical folds can survive even when the foam texture is
// changing quickly. Measure the weakest of three independent time windows.
// Local flicker is measured relative to the two neighbours; uniform exposure
// changes on a completely still image must not count as moving water.
export function curtainStudy(width, height, frames) {
  assert.ok([width, height].every(n => Number.isSafeInteger(n) && n > 0 && n <= 4096))
  assert.ok(Number.isSafeInteger(frames) && frames >= 9 && frames <= 1800)
  const size = width * height
  const means = Array.from({ length: 3 }, () => new Uint32Array(size))
  const counts = [0, 0, 0]
  const energy = new Uint32Array(size)
  const last = new Uint8Array(size)
  const gray = new Uint8Array(size)
  const hash = createHash('sha256')
  // When every pixel of a given luminance maps to the same new value,
  // a single change of tone curve explains the whole frame. This includes
  // gain and clipping. Real motion generally disagrees within a few pixels.
  const tones = new Int16Array(256)
  function changedShape(pixels) {
    tones.fill(-1)
    for (let i = 0; i < size; i++) {
      const before = last[i]
      if (tones[before] < 0) tones[before] = pixels[i]
      else if (tones[before] !== pixels[i]) return true
    }
    return false
  }
  let count = 0
  function sampleLuma(pixels) {
    assert.ok(count < frames && pixels instanceof Uint8Array && pixels.length === size)
    const block = floor(count * 3 / frames)
    const sum = means[block]
    counts[block]++
    hash.update(pixels)
    for (let i = 0; i < size; i++) sum[i] += pixels[i]
    if (count && changedShape(pixels)) {
      for (let i = width + 1; i < size - width - 1; i++) {
        const delta = pixels[i] - last[i]
        const left = pixels[i - 1] - last[i - 1]
        const up = pixels[i - width] - last[i - width]
        energy[i] += abs(delta - left) + abs(delta - up)
      }
    }
    last.set(pixels)
    count++
  }
  return {
    sampleLuma,
    sample(rgba) {
      assert.ok(rgba instanceof Uint8Array && rgba.length === size * 4)
      for (let i = 0, j = 0; i < size; i++, j += 4)
        gray[i] = (54 * rgba[j] + 183 * rgba[j + 1] + 19 * rgba[j + 2] + 128) >> 8
      sampleLuma(gray)
    },
    report({ regions, reason }) {
      assert.equal(count, frames, 'Incomplete curtain scan')
      const windows = means.map((sum, block) => {
        const window = new Float32Array(size)
        for (let i = 0; i < size; i++) window[i] = sum[i] / counts[block]
        return window
      })
      const motion = new Float32Array(size)
      for (let i = 0; i < size; i++) motion[i] = energy[i] / (2 * (frames - 1))
      const streams = regions.map(region => {
        const stream = measure(region, width, height, windows, motion, false)
        // A persistent dark seam can also be sky seen through the gap
        // between two jets. Show evidence for those openings separately.
        if (region.divided) {
          stream.openings = measure(region, width, height, windows, motion, true).lines
        }
        return stream
      })
      const score = max(0, ...streams.map(s => s.score))
      const status = reason ?? (score >= 18 ? 'review' : score >= 9 ? 'possible'
        : streams.some(s => s.measured) ? 'quiet' : 'unresolved')
      return { status, score, frames, luma: hash.copy().digest('hex'), streams }
    },
  }
}

function strongest(a, b) {
  return b.score - a.score || b.length - a.length
}

// A fold needs two shoulders inside the SAME sheet. A one-sided bank,
// a clipped void, or a left-to-right gradient cannot satisfy this test.
function response(mean, i, step) {
  const centre = mean[i]
  const a = centre - mean[i - step]
  const b = centre - mean[i + step]
  return a > 0 && b > 0 ? min(a, b) : a < 0 && b < 0 ? max(a, b) : 0
}

function persistent(windows, i, step) {
  const a = response(windows[0], i, step)
  if (abs(a) < 2) return 0
  const b = response(windows[1], i, step)
  const c = response(windows[2], i, step)
  return a > 0 ? max(0, min(a, b, c)) : min(0, max(a, b, c))
}

// Work in across/down coordinates, including rolled and inverted cameras.
// Test vertical lines and small variations in the projected direction.
// A complete lip, part of a drop and the body can fail independently.
function measure(region, width, height, windows, motion, openings) {
  const { slot, x0, y0, x1, y1, down, lipVisible, impactVisible } = region
  const turned = abs(down.x) > abs(down.y)
  const direction = turned ? down.x : down.y
  const lean = (turned ? down.y : down.x) / abs(direction)
  const across = turned ? y1 - y0 : x1 - x0
  const drop = turned ? x1 - x0 : y1 - y0
  const du = turned ? width : 1
  const dv = (turned ? 1 : width) * Math.sign(direction)
  const origin = y0 * width + x0 + (direction < 0 ? (1 - drop) * dv : 0)
  const point = (u, v) => {
    const i = origin + u * du + v * dv
    return [i % width, floor(i / width)]
  }

  const mask = curtainMask(region, width, height)
  const summary = { slot, bounds: [x0, y0, x1, y1], lipVisible, impactVisible, measured: false, score: 0, lines: [] }
  if (drop < 18 || across < 9) return summary
  const scales = [2, 4, 7, 11, 17, 25, 36].filter(r => 2 * r + 4 < across && r <= max(5, drop * .12))
  const slopes = new Set([0, -.06, .06, -.13, .13, -.22, .22, lean, lean - .08, lean + .08]
    .map(s => round(s * 30) / 30))
  const ranges = []
  for (const [start, end] of [[0, .23], [.06, .34], [.19, .53], [.36, .72], [.56, .92],
    [.02, .53], [.21, .88], [.03, .93]]) {
    const a = floor(start * drop)
    const b = ceil(end * drop)
    if (b - a >= 16) ranges.push([a, b])
  }
  // A prefix count prevents two samples on opposite sides of a real
  // opening being mistaken for shoulders on a single continuous sheet.
  const prefix = new Uint16Array((across + 1) * drop)
  for (let v = 0; v < drop; v++) {
    const offset = v * (across + 1)
    for (let u = 0; u < across; u++)
      prefix[offset + u + 1] = prefix[offset + u] + mask[origin + u * du + v * dv]
  }
  const candidates = []
  const signal = new Float32Array(across * drop)
  const activity = new Float32Array(across * drop)
  const valid = new Uint8Array(across * drop)
  const tracks = Array.from(slopes, slope => ({
    offsets: Int32Array.from({ length: drop }, (_, v) => round(slope * v)),
    curved: false,
  }))
  for (const offsets of curtainPaths(region)) tracks.push({ offsets, curved: true })
  for (const radius of scales) {
    const step = du * radius
    const margin = radius + 1
    valid.fill(0)
    for (let v = 0; v < drop; v++) {
      const row = v * (across + 1)
      for (let u = margin; u < across - margin; u++) {
        const continuous = prefix[row + u + margin + 1] - prefix[row + u - margin] === 2 * margin + 1
        const i = origin + u * du + v * dv
        if (!continuous) {
          if (!openings || !mask[i - step] || !mask[i + step]) continue
          // A missing outer safety pixel is a bank, not an internal gap.
          if (prefix[row + u + radius + 1] - prefix[row + u - radius] === 2 * radius + 1) continue
        }
        const j = v * across + u
        valid[j] = continuous ? 1 : 2
        signal[j] = persistent(windows, i, step)
        activity[j] = (motion[i - step] + motion[i] + motion[i + step]) / 3
      }
    }
    for (const { offsets, curved } of tracks) {
      for (const [a, b] of ranges) {
        const length = b - a
        const mid = offsets[floor((a + b) / 2)]
        if (curved && (offsets[a] < 0 || offsets[b - 1] < 0)) continue
        const left = curved ? -1 : margin - mid
        const right = curved ? 2 : across - margin - mid
        for (let base = left; base < right; base++) {
          let seen = 0, positive = 0, negative = 0, sum = 0, movement = 0, active = 0, acrossGap = 0
          let brightLip = 0, darkLip = 0
          for (let v = a; v < b; v++) {
            if (curved && offsets[v] < 0) continue
            const u = base + offsets[v]
            if (u < margin || u >= across - margin) continue
            const j = v * across + u
            if (!valid[j]) continue
            seen++
            const strength = signal[j]
            sum += max(-75, min(75, strength))
            if (strength >= 5) {
              positive++
              if (v < drop / 4) brightLip++
            }
            if (strength <= -5) {
              negative++
              if (valid[j] === 2) acrossGap++
              if (v < drop / 4) darkLip++
            }
            movement += activity[j]
            if (activity[j] >= 1.5) active++
          }
          if (seen < length * .85 || active < length * .5) continue
          if (openings && (acrossGap < length * .2 || sum >= 0)) continue
          summary.measured = true
          const coverage = (sum > 0 ? positive : negative) / length
          if (coverage < .5) continue
          const contrast = abs(sum) / length
          const localMotion = movement / seen
          // A glowing mass in the middle of the sheet is often specular
          // light. Prefer long, narrow marks and actual dark seams.
          const shape = min(1, length / (radius * 5)) * (sum > 0 ? .72 : 1)
          const score = contrast * coverage * (.75 + length / drop) * min(1, localMotion / 4) * shape
          if (score < 3) continue
          const u0 = base + offsets[a], u1 = base + offsets[b - 1]
          if (min(u0, u1) < 0 || max(u0, u1) >= across) continue
          const lipRows = sum > 0 ? brightLip : darkLip
          const atLip = lipVisible && a < .16 * drop && lipRows >= min(length, drop / 4) * .35
          candidates.push({
            from: point(u0, a), to: point(u1, b - 1), radius, length, base, a, b,
            ...(openings && { gapShare: rounded(acrossGap / length) }),
            offsets, curved, slope: (u1 - u0) / (length - 1),
            zone: atLip ? 'crest' : 'body',
            kind: sum < 0 ? 'groove' : 'ridge', score: rounded(score),
            contrast: rounded(contrast), coverage: rounded(coverage), motion: rounded(localMotion),
          })
        }
      }
    }
  }
  // Count distinct folds, not the same line at several widths and angles.
  const kept = []
  for (const line of candidates.sort(strongest)) {
    if (kept.some(other => {
      const start = max(line.a, other.a), end = min(line.b, other.b)
      if (end <= start) return false
      const middle = floor((start + end) / 2)
      const distance = abs(line.base + line.offsets[middle] - other.base - other.offsets[middle])
      return distance < max(3, .75 * max(other.radius, line.radius))
    })) continue
    kept.push(line)
    if (kept.length === 8) break
  }
  // An isolated mark can be a shadow or a deliberate fork. Give more
  // weight to two tracks that run alongside each other for at least half
  // the shorter segment. Keep isolated high-contrast marks in the report.
  for (const line of kept) {
    const paired = kept.find(other =>
      line !== other && abs(line.slope - other.slope) < .24 &&
      min(line.b, other.b) - max(line.a, other.a) >= min(line.length, other.length) / 2)
    const confidence = .6 + .4 * min(1, (paired?.score ?? 0) / 12)
    summary.score = max(summary.score, rounded(line.score * confidence))
  }
  summary.lines = kept.map(({ a, b, slope, base, offsets, curved, ...line }) => {
    if (!curved) return line
    const via = []
    for (let v = a + ceil(line.length / 8); v < b - 1; v += ceil(line.length / 8)) {
      if (offsets[v] >= 0) via.push(point(base + offsets[v], v))
    }
    return { ...line, via }
  })
  return summary
}
