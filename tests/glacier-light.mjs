import assert from 'node:assert/strict'

// Exercise the actual bank, scan, reflection, compositing and color paths.
// Freeze zero removes the hanging columns. Their radius and drip rate must
// then have zero effect on the appearance of Glacial ice.
export async function compareIce(model, render) {
  const index = model.presets.findIndex((scene) => scene.name === 'Sundog Passage')
  assert.notEqual(index, -1)
  const base = {
    ...model.preset(index),
    bed: 'Glacial ice',
    weather: 'Clear',
    rain: 0,
    freeze: 0,
    iceHours: 0,
    iceGrowth: 0,
    iceGrain: 1,
    iceFissure: 0.75,
    iceScatter: 1,
    frost: 36,
    iceVeins: 0.65,
    iceGlaze: 0,
    iceDrip: 0,
    iceRidge: 0.25,
    textureScale: 0.85,
    relief: 1,
    microDetail: 1,
    routes: {},
  }
  const suite = []
  for (const look of ['Photorealistic', 'Ultra photorealistic']) {
    const shot = (name, patch) => render({ ...base, look, ...patch }, look.split(' ')[0] + '-' + name)
    const original = await shot('reference', {})
    const tests = {
      columns: { iceDrip: 2, iceRidge: 2.5 },
      grain: { iceGrain: 2.6 },
      fractures: { iceFissure: 0 },
      depth: { iceScatter: 0.05 },
      frost: { frost: 100 },
      air: { iceVeins: 0 },
      scale: { textureScale: 1.65 },
      relief: { relief: 0 },
    }
    for (const [control, patch] of Object.entries(tests)) {
      const alt = await shot(control, patch)
      let changed = 0,
        totalError = 0,
        red = 0,
        blue = 0
      const count = original.length / 4
      for (let i = 0; i < original.length; i += 4) {
        const r = alt[i] - original[i]
        const g = alt[i + 1] - original[i + 1]
        const b = alt[i + 2] - original[i + 2]
        const error = Math.abs(r) + Math.abs(g) + Math.abs(b)
        if (error > 3) changed++
        totalError += error
        red += r
        blue += b
      }
      const reading = {
        look,
        control,
        changed,
        fraction: changed / count,
        rgbError: totalError / (3 * count),
        warmShift: (red - blue) / count,
      }
      console.log(
        look,
        control,
        (100 * reading.fraction).toFixed(3) + '%',
        reading.rgbError.toFixed(3),
        reading.warmShift.toFixed(3),
      )
      suite.push(reading)
      if (control === 'columns') assert.equal(totalError, 0, 'Dripping ice settings affected the dry bank')
      else assert.ok(changed > count * 0.002, look + ' has no visible response to ' + control)
      if (control === 'depth')
        assert.ok(red > blue, 'Reducing blue ice depth should restore warm light first')
    }
  }
  return suite
}
