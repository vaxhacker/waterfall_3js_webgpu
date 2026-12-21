import assert from 'node:assert/strict'

// Optional real WebGPU test, e.g. gallery-native.mjs --width=768 --compare-station.
// Pan the camera up one output pixel in four steps. The sun and clock are
// identical at every exposure. Only sample the interior between stringers.
export async function compareStation(m, render, width, height, margin) {
  const index = m.presets.findIndex(({ name }) => name === 'Four Stacks')
  assert.notEqual(index, -1)
  const base = {
    ...m.preset(index),
    frameX: 6.82,
    frameZ: -10.24,
    framePitch: 0,
    frameYaw: 0,
    stackHeight: 0.95,
    path: 'Manual',
    fov: 57,
    zoomRise: 0,
    intro: 0,
    breath: 0,
    aperture: 0,
    grain: 0,
    routes: {},
  }
  const focal = height / (2 * Math.tan(base.fov * Math.PI / 360))
  const results = []
  for (const quality of ['High', 'Low']) {
    for (const [view, pixel, radius] of [['near', 0.0037, 0.8155], ['far', 0.066, 0.6925]]) {
      // Focus on the middle rung of the front right chimney. Close up
      // it stands proud of the masonry. Far away we sample the shaft.
      const frames = []
      for (let i = 0; i <= 4; i++) {
        const settings = {
          ...base, quality, frameY: 15.085 + pixel * i / 4, frameRadius: radius + pixel * focal,
        }
        frames.push(await render(settings, `${quality}-${view}-${i}`))
      }
      const w = Math.max(1, Math.floor(0.119 / pixel))
      const h = Math.min(Math.floor(height * 0.39), Math.floor(2.4 / pixel))
      const center = width * Math.floor(height / 2) + Math.round(width * (1 - margin) / 2)
      const value = (image, p) =>
        image[4 * p] * 0.2126 + image[4 * p + 1] * 0.7152 + image[4 * p + 2] * 0.0722
      const rows = []
      let peak = 0, sum = 0, count = 0
      for (let y = -h; y < h; y++) {
        let total = 0
        for (let x = -w; x < w; x++) {
          const p = center + y * width + x
          const a = value(frames[0], p)
          const b = value(frames[4], p)
          total += a
          for (let i = 1; i < 4; i++) {
            const error = Math.abs(value(frames[i], p) - (a + (b - a) * i / 4))
            peak = Math.max(peak, error)
            sum += error
            count++
          }
        }
        rows.push(total / (2 * w))
      }
      // Require a dark bar exactly at centre. The slow falloff of the
      // floodlighting alone can produce substantial peak-to-peak contrast.
      const gap = Math.min(h - 1, Math.round(5.87 / (19 * 2 * pixel)))
      const pair = (i) => (rows[h + i - 1] + rows[h + i]) / 2
      const contrast = (pair(-gap) + pair(gap)) / 2 - pair(0)
      const mean = sum / count
      const result = { quality, view, contrast, mean, peak }
      console.log(result)
      results.push(result)
      assert.ok(contrast > (view === 'near' ? 45 : 8), 'missing ladder')
      assert.ok(mean < (view === 'near' ? 4 : 2.4), 'rung shimmer')
      assert.ok(peak < (view === 'near' ? 0.7 * contrast : 16), 'subpixel glint')
    }
  }
  return results
}
