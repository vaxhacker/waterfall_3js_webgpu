import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

// Gallery positions change. For retired titles, study the saved scene
// at the original camera, even though its bookmark now opens a successor.
export function fallScene(m, title) {
  const index = m.presetIndex(title)
  assert.ok(index >= 0, 'Unknown fall scene ' + title)
  const settings = m.formerScene(title)
    ? m.restorePatch(index, {}, () => Error('Invalid fall scene ' + title), title)
    : m.preset(index)
  return { index, title, settings }
}

// Compute this on the image averaged over time. A passing clump leaves a
// much smaller mark than a stripe that stays put through the whole drop.
// Local contrast removes slow changes in light from one bank to the other.
function contrast(profile, samples) {
  const radius = Math.max(1, Math.round(profile.length / 10))
  let squares = 0, dip = 0
  for (let i = radius; i < profile.length - radius; i++) {
    let sum = 0
    for (let j = i - radius; j <= i + radius; j++) sum += profile[j]
    // A single dark slit loses influence on RMS as the box gets wider.
    // Both shoulders must be lighter, so a bank-to-bank gradient scores zero.
    const shoulder = Math.min(profile[i - radius], profile[i + radius])
    dip = Math.max(dip, (shoulder - profile[i]) / samples)
    squares += ((profile[i] - sum / (2 * radius + 1)) / samples) ** 2
  }
  return { rms: Math.sqrt(squares / (profile.length - 2 * radius)), dip }
}

export function fallBox(width, height, area, lean = 0, tilt = 0) {
  assert.equal(area.length, 4, 'Use --box=left,top,right,bottom in fractions of the image')
  assert.ok(area.every((v) => v >= 0 && v <= 1), 'Each box edge must be in [0,1]')
  const box = area.map((v, i) => Math.round(v * (i % 2 ? height : width)))
  const [left, top, right, bottom] = box
  const w = right - left, h = bottom - top
  assert.ok(w >= 3 && h >= 3, 'The measured box must contain at least 3 × 3 pixels')
  const shift = Math.round(lean * width)
  assert.ok(Number.isFinite(lean) && left + shift >= 0 && right + shift <= width, 'Keep the bottom of the box in the image')
  const shiftY = Math.round(tilt * height)
  assert.ok(Number.isFinite(tilt) && top + shiftY >= 0 && bottom + shiftY <= height, 'Keep the right of the box in the image')
  assert.ok(!lean || !tilt, 'Follow a drop with --lean or a waterline with --tilt, one at a time')
  return { box, shift, shiftY }
}

// Keep one frame of brightness in the measured area. Never hold a reference
// into a mapped GPU buffer. The digest covers the entire rendered sequence.
export function fallProfile(width, height, area, lean = 0, tilt = 0) {
  const { box, shift, shiftY } = fallBox(width, height, area, lean, tilt)
  const [left, top, right, bottom] = box
  const w = right - left, h = bottom - top
  // A waterline can slope across the frame. Precompute its row offsets
  // once, using the full-image stride to keep the sampling loop simple.
  const tiltOffset = Int32Array.from({ length: w }, (_, x) => Math.round(shiftY * x / (w - 1)) * width)
  const columns = new Float64Array(w)
  const rows = new Float64Array(h)
  const previous = new Float32Array(w * h)
  const digest = createHash('sha256')
  let frames = 0, motion = 0, minDetail = Infinity
  return {
    sample(rgba) {
      assert.equal(rgba.length, width * height * 4)
      digest.update(rgba)
      let at = 0, detail = 0
      for (let y = top; y < bottom; y++) {
        // Follow the same slant in every frame. Keep both end rows exact.
        const offset = Math.round(shift * (y - top) / (h - 1))
        for (let x = left; x < right; x++) {
          const i = (y * width + x + offset + tiltOffset[x - left]) * 4
          const luma = (54 * rgba[i] + 183 * rgba[i + 1] + 19 * rgba[i + 2]) / 256
          rows[y - top] += luma
          columns[x - left] += luma
          if (frames) motion += Math.abs(luma - previous[at])
          // Compare adjacent pixels in this row, never across the line break.
          if (x > left) detail += Math.abs(luma - previous[at - 1])
          previous[at++] = luma
        }
      }
      minDetail = Math.min(minDetail, detail / ((w - 1) * h))
      frames++
    },
    report() {
      assert.ok(frames >= 2, 'Motion needs at least two frames')
      const across = contrast(columns, h * frames)
      const down = contrast(rows, w * frames)
      return {
        frames,
        shiftX: shift,
        shiftY,
        box,
        mean: rows.reduce((sum, v) => sum + v, 0) / (w * h * frames),
        motion: motion / (w * h * (frames - 1)),
        minDetail,
        columnRms: across.rms,
        columnDip: across.dip,
        rowRms: down.rms,
        rowDip: down.dip,
        sequence: digest.copy().digest('hex'),
      }
    },
  }
}
