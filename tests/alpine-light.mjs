import assert from 'node:assert/strict'

// node tests/gallery-native.mjs --compare-alpine --width=768 --quality=High
// Repeat at 512 Low. Boxes are measured in the full 768 × 432 camera frame.
export async function compareAlpine(model, width, height, render) {
  const scene = (name) => {
    const index = model.presets.findIndex((s) => s.name === name)
    assert.notEqual(index, -1, name)
    return { ...model.preset(index), rain: 0, mist: 0, spray: 0, grain: 0 }
  }
  const pixels = ([x, y, u, v]) => {
    const indices = []
    for (let j = Math.round((y * height) / 432); j < Math.round((v * height) / 432); j++)
      for (let i = Math.round((x * width) / 768); i < Math.round((u * width) / 768); i++)
        indices.push(4 * (i + width * j))
    return indices
  }
  // Isolate the ice against the same water. No assumptions about the absolute
  // colour of the spray, the ice, or the liquid stream behind each shoulder.
  const snow = scene('First Snow')
  const ice = await render(snow, 'snow-ice', 6 - 1 / 30)
  const bare = await render({ ...snow, icicles: 0 }, 'snow-stream', 6 - 1 / 30)
  const coverage = (indices) =>
    indices.filter((i) => [i, i + 1, i + 2].some((c) => Math.abs(ice[c] - bare[c]) > 6)).length /
    indices.length
  const left = coverage(pixels([261, 71, 334, 219]))
  const right = coverage(pixels([443, 71, 506, 219]))
  const middle = coverage(pixels([352, 125, 415, 271]))
  const collar = pixels([266, 47, 324, 124])
  const clipped = collar.filter((i) => Math.min(ice[i], ice[i + 1], ice[i + 2]) > 247).length / collar.length
  assert.ok(left > 0.4 && right > 0.4, 'both frozen shoulders are visible')
  assert.ok(middle < 0.12, 'liquid stream remains open between the shoulders')
  assert.ok(clipped < 0.03, 'left shoulder retains highlight detail')

  // Keep water and snow at one phase. Only move the authored crane by 1/30 s.
  const choir = scene('The Pale Choir')
  const shots = []
  for (let frame = 0; frame < 8; frame++)
    shots.push(await render(choir, `choir-${frame}`, 5 + (frame - 1) / 30))
  const changes = (indices) => {
    const deltas = []
    let sum = 0,
      squares = 0,
      energy = 0
    for (const i of indices) {
      let previous
      for (const p of shots) {
        const y = p[i] * 0.2126 + p[i + 1] * 0.7152 + p[i + 2] * 0.0722
        sum += y
        squares += y * y
        if (previous !== undefined) {
          deltas.push(Math.abs(y - previous))
          energy += (y - previous) ** 2
        }
        previous = y
      }
    }
    deltas.sort((a, b) => a - b)
    const count = shots.length * indices.length
    const mean = sum / count
    const contrast = Math.sqrt(squares / count - mean ** 2)
    const rms = Math.sqrt(energy / deltas.length)
    const p99 = deltas[Math.floor(deltas.length * 0.99)]
    return { mean, contrast, rms, p99 }
  }
  const ridge = changes(
    [
      [154, 96, 228, 103],
      [259, 92, 296, 104],
      [454, 99, 505, 108],
    ].flatMap(pixels),
  )
  const spire = changes(pixels([570, 46, 594, 125]))
  assert.ok(spire.rms > 1, 'camera moves past the nearer spire')
  assert.ok(ridge.mean > 80 && ridge.mean < 150 && ridge.contrast > 20, 'ridge retains shape and light')
  assert.ok(ridge.rms < 8 && ridge.p99 < 40, 'distant ridge avoids isolated white flashes')
  return { left, right, middle, clipped, ridge, spire }
}
