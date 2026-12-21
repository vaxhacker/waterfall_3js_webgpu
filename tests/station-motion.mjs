import assert from 'node:assert/strict'

const value = (image, p) =>
  image[4 * p] * 0.2126 + image[4 * p + 1] * 0.7152 + image[4 * p + 2] * 0.0722

function motion(frames, pixels) {
  let sum = 0, peak = 0, flashes = 0
  const luma = []
  for (const p of pixels) {
    const a = value(frames[0], p), b = value(frames[4], p)
    luma.push(a)
    for (let i = 1; i < 4; i++) {
      const error = Math.abs(value(frames[i], p) - (a + (b - a) * i / 4))
      sum += error
      peak = Math.max(peak, error)
      if (error > 20) flashes++
    }
  }
  luma.sort((a, b) => a - b)
  const quantile = p => luma[Math.floor(p * luma.length)]
  const contrast = quantile(0.9) - quantile(0.1)
  return { contrast, mean: sum / (3 * pixels.length), peak, flashing: flashes / (3 * pixels.length) }
}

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
      const rows = [], pixels = []
      for (let y = -h; y < h; y++) {
        let total = 0
        for (let x = -w; x < w; x++) {
          const p = center + y * width + x
          pixels.push(p)
          total += value(frames[0], p)
        }
        rows.push(total / (2 * w))
      }
      // Require a dark bar exactly at centre. The slow falloff of the
      // floodlighting alone can produce substantial peak-to-peak contrast.
      const gap = Math.min(h - 1, Math.round(5.87 / (19 * 2 * pixel)))
      const pair = (i) => (rows[h + i - 1] + rows[h + i]) / 2
      const contrast = (pair(-gap) + pair(gap)) / 2 - pair(0)
      const { mean, peak } = motion(frames, pixels)
      const result = { quality, view, contrast, mean, peak }
      console.log(result)
      results.push(result)
      assert.ok(contrast > (view === 'near' ? 45 : 8), 'missing ladder')
      assert.ok(mean < (view === 'near' ? 4 : 2.4), 'rung shimmer')
      assert.ok(peak < (view === 'near' ? 0.7 * contrast : 16), 'subpixel glint')
    }
  }
  // Pan and tilt across the interiors of the nine arched windows. The
  // outer iron frames and the foreground bridge are outside this sample.
  const pixel = 0.064
  const centerX = width * (1 - margin) / 2
  const glass = []
  for (let x = 0; x < width; x++) {
    const u = (x + 0.5 - centerX) * pixel
    const bay = Math.round(u / 1.38)
    if (Math.abs(bay) > 4 || Math.abs(u - 1.38 * bay) >= 0.412) continue
    for (let y = -9; y < 9; y++) glass.push((height / 2 + y) * width + x)
  }
  for (const axis of ['frameX', 'frameY']) {
    const view = axis === 'frameX' ? 'gallery-pan' : 'gallery-tilt'
    const settings = {
      ...base, quality: 'High', riverEnabled: false, frameRadius: pixel * focal,
      frameX: -0.72, frameY: 9.38, frameZ: -7.669,
    }
    const frames = []
    for (let i = 0; i <= 4; i++) {
      const next = { ...settings, [axis]: settings[axis] + i * pixel / 4 }
      frames.push(await render(next, `${view}-${i}`))
    }
    const result = { view, quality: settings.quality, ...motion(frames, glass) }
    console.log(result)
    results.push(result)
    assert.ok(result.contrast > 65, 'lost the lit and dark panes')
    assert.ok(result.mean < 4.2 && result.flashing < 0.012, 'mullion or lamp shimmer')
  }
  // Halfway from the brickwork to the first right-hand bushing a lead
  // is only two thirds of a pixel wide. Preserve its contrast against
  // the ridge while the camera pitches below the other two conductors.
  const wires = [], pixels = []
  for (let i = 0; i <= 4; i++) {
    const settings = {
      ...base, quality: 'High', frameX: 9.5175, frameZ: -9.23, framePitch: -9,
      frameY: 10.205 + 0.066 * i / 4, frameRadius: 0.066 * focal,
    }
    wires.push(await render(settings, `switchgear-${i}`))
  }
  for (let y = -4; y < 4; y++)
    for (let x = -8; x < 8; x++) pixels.push((height / 2 + y) * width + Math.round(centerX) + x)
  const result = { view: 'switchgear', quality: 'High', ...motion(wires, pixels) }
  console.log(result)
  results.push(result)
  assert.ok(result.contrast > 10, 'missing overhead conductors')
  assert.ok(result.mean < 6 && result.flashing < 0.06, 'conductor shimmer')
  return results
}
