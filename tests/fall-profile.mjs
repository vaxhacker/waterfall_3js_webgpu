import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

// Compute this on the image averaged over time. A passing clump leaves a
// much smaller mark than a stripe that stays put through the whole drop.
// Local contrast removes slow changes in light from one bank to the other.
function contrast(profile, samples) {
  const radius = Math.max(1, Math.round(profile.length / 10))
  let squares = 0
  for (let i = radius; i < profile.length - radius; i++) {
    let sum = 0
    for (let j = i - radius; j <= i + radius; j++) sum += profile[j]
    squares += ((profile[i] - sum / (2 * radius + 1)) / samples) ** 2
  }
  return Math.sqrt(squares / (profile.length - 2 * radius))
}

export function fallBox(width, height, area) {
  assert.equal(area.length, 4, 'Use --box=left,top,right,bottom in fractions of the image')
  assert.ok(area.every((v) => v >= 0 && v <= 1), 'Each box edge must be in [0,1]')
  const box = area.map((v, i) => Math.round(v * (i % 2 ? height : width)))
  const [left, top, right, bottom] = box
  const w = right - left, h = bottom - top
  assert.ok(w >= 3 && h >= 3, 'The measured box must contain at least 3 × 3 pixels')
  return box
}

// Keep one frame of brightness in the measured area. Never hold a reference
// into a mapped GPU buffer. The digest covers the entire rendered sequence.
export function fallProfile(width, height, area) {
  const box = fallBox(width, height, area)
  const [left, top, right, bottom] = box
  const w = right - left, h = bottom - top
  const columns = new Float64Array(w)
  const rows = new Float64Array(h)
  const previous = new Float32Array(w * h)
  const digest = createHash('sha256')
  let frames = 0, motion = 0
  return {
    sample(rgba) {
      assert.equal(rgba.length, width * height * 4)
      digest.update(rgba)
      let at = 0
      for (let y = top; y < bottom; y++) {
        for (let x = left; x < right; x++) {
          const i = (y * width + x) * 4
          const luma = (54 * rgba[i] + 183 * rgba[i + 1] + 19 * rgba[i + 2]) / 256
          rows[y - top] += luma
          columns[x - left] += luma
          if (frames) motion += Math.abs(luma - previous[at])
          previous[at++] = luma
        }
      }
      frames++
    },
    report() {
      assert.ok(frames >= 2, 'Motion needs at least two frames')
      return {
        frames,
        box,
        mean: rows.reduce((sum, v) => sum + v, 0) / (w * h * frames),
        motion: motion / (w * h * (frames - 1)),
        columnRms: contrast(columns, h * frames),
        rowRms: contrast(rows, w * frames),
        sequence: digest.copy().digest('hex'),
      }
    },
  }
}
