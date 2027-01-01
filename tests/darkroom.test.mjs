import assert from 'node:assert/strict'
import { verifyRolls, compareRolls } from './film-palette.mjs'
import { test } from 'node:test'
import { build } from 'esbuild'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  entryPoints: ['packages/waterfall-core/src/sim/darkroom-programs.ts'], platform: 'node', format: 'esm', bundle: true, write: false,
})
const { darkroomKeys, darkroomPrograms, loadStock } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

test('all stock proofs have distinct colours, monotone ramps and the right spectral bias', () => {
  verifyRolls(m.stocks)
})

if (process.env.CASCADE_DAWN) {
  test('the twelve contact sheets agree with actual stock shader output', async () => {
    await compareRolls(m.stocks, process.env.CASCADE_DAWN)
  })
}

test('Darkroom programs reproduce the print from exposed settings and keep routing, lens and scene intact', () => {
  const dials = ['filmMix', 'iso', 'exposure', 'contrast', 'localContrast', 'halation', 'grain', 'grainSize', 'grainColor', 'filmRate']
  const print = [...dials, 'filmWet', 'stock', 'filmBypass'].sort()
  const sends = m.zones.map(zone => m.sendKey('halation', zone))
  assert.deepEqual([...darkroomKeys].sort(), [...print, ...sends, 'maskHalation'].sort())
  const base = {
    ...m.defaults, filmBypass: true, sendHalationSky: 18.5, maskHalation: 69,
    fStop: 4, neutralDensity: 1, routes: { iso: 16, halation: 4 }, gravity: 5.17,
  }
  const variants = new Set()
  for (const [name, patch] of Object.entries(darkroomPrograms)) {
    assert.deepEqual(Object.keys(patch).sort(), print)
    assert.equal(patch.filmBypass, false)
    assert.ok(m.stocks.includes(patch.stock))
    let manual = m.applyPatch(base, loadStock(base, patch.stock))
    for (const dial of dials) {
      assert.equal(m.exactValue(dial, String(patch[dial])), patch[dial], `${name} ${dial}`)
      manual = m.applyPatch(manual, { [dial]: patch[dial] })
    }
    const applied = m.applyPatch(base, patch)
    assert.deepEqual(m.validateSettings(applied), applied, name)
    assert.deepEqual(manual, applied)
    assert.deepEqual(applied, { ...base, ...patch })
    variants.add(print.map(key => patch[key]).join())
  }
  assert.equal(variants.size, Object.keys(darkroomPrograms).length)
  assert.deepEqual(m.applyPatch(m.defaults, darkroomPrograms['Clear base']), m.defaults)
  assert.deepEqual(loadStock({ ...base, filmMix: 0 }, 'Kodak Gold 200'),
    { stock: 'Kodak Gold 200', filmBypass: false, filmMix: 1 })
  assert.deepEqual(loadStock({ ...m.defaults, filmMix: 0.34 }, 'Ilford HP5 Plus'), { stock: 'Ilford HP5 Plus' })
})

test('a new stock restores a dry print and the old stock indices never move', () => {
  assert.deepEqual(m.stocks.slice(0,6), ['Neutral','Kodak Portra 400','Kodak Gold 200','Fujifilm Velvia 50','CineStill 800T','Ilford HP5 Plus'])
  assert.equal(m.stocks.length, 12)
  const recipes = new Set(Object.values(darkroomPrograms).map(x=>x.stock))
  for (const stock of m.stocks.slice(6)) {
    assert.ok(recipes.has(stock))
    assert.deepEqual(loadStock({ ...m.defaults, filmWet: 0 }, stock), { stock, filmWet: 100 })
    assert.deepEqual(loadStock({ ...m.defaults, filmWet: 37 }, stock), { stock })
    const checked = m.validateSettings({ ...m.defaults, stock, filmWet: 37 })
    assert.equal(checked.stock, stock)
    assert.equal(checked.filmWet, 37)
  }
})

test('Film bypass suppresses emulsion, grain and halation at constant physical camera gain', () => {
  const { renderer, rig, sim, s, device, maps, output } = setup({
    ...m.defaults, ...darkroomPrograms['Last light'], sendHalationSheet: 33, gradeCeiling: 7,
    maskHalation: 50, bloom: 0, shafts: 0, lampMist: 0, exposureLink: 55, neutralDensity: 1,
    exposureTime: 200, fStop: 4, glitch: 0.4, filter: 'None',
  })
  function frame(settings) {
    device.log.draws.length = device.log.uniforms.length = 0
    renderer.render(output, rig, sim, settings, 0)
    const uniforms = device.log.uniforms.find(u => u.length === globalsLength)
    const read = key => readGlobal(uniforms, key)
    const amplitude = m.equations(settings, 2)['Lens & film'].find(row => row.label === 'Grain amplitude').value
    assert.equal(read('sun')[3], Math.fround(m.lensExposure(s)))
    assert.equal(read('film')[1], s.iso)
    assert.equal(read('damage')[0], Math.fround(s.glitch))
    const coefficient = read('style')[0] === 2 ? 0.42 : 0.36
    assert.ok(Math.abs(amplitude - coefficient * read('style')[1] * Math.sqrt(read('film')[1] / 100)) < 1e-6)
    return {
      stock: read('film')[0], grain: read('style')[1], emulsion: read('emulsion').slice(1),
      mask: read('coverage').slice(0, 2), glow: device.log.draws.some(([, fs]) => fs === 'bloomFS'),
    }
  }
  try {
    const wet = frame(s)
    assert.deepEqual(wet, {
      stock: m.stocks.indexOf(s.stock), grain: Math.fround(s.grain / 100),
      emulsion: [s.contrast, s.halation, s.filmMix].map(Math.fround), mask: [2, 1], glow: true,
    })
    // The combined coefficients must be equivalent to adding dry light
    // to the printed signal. Meter settings stay outside this blend.
    for (const wet of [0.01, 0.5, 0.99]) {
      const value = frame({ ...s, filmWet: 100 * wet })
      const [contrast, halation, stock] = value.emulsion
      assert.ok(Math.abs(halation - s.halation * wet) < 1e-6)
      assert.ok(Math.abs(value.grain - s.grain / 100 * wet) < 1e-6)
      for (const source of [0, .19, .46, 1]) for (const color of [0, .3, .9, 1]) {
        const print = (pivot, strength) => (source + (color-source)*strength - .44)*pivot + .44
        const expected = source*(1-wet) + wet*print(s.contrast,s.filmMix)
        assert.ok(Math.abs(print(contrast, stock)-expected)<1e-6)
      }
    }
    const bypass = { ...s, filmBypass: true }
    const dry = { stock: 0, grain: 0, emulsion: [1, 0, 0], mask: [0, 0], glow: false }
    assert.deepEqual(frame(bypass), dry)
    assert.deepEqual(frame({ ...s, filmWet: 0 }), dry)
    assert.deepEqual(frame({ ...bypass, bloom: 23, sendBloomPool: 5 }), { ...dry, glow: true, mask: [1, 0] })
    assert.deepEqual(frame({ ...bypass, shafts: 15 }), { ...dry, glow: true })
    assert.deepEqual(frame({ ...bypass, lampMist: 0.3 }), { ...dry, glow: true })
    assert.deepEqual(frame({ ...s, look: 'Film' }), wet)
    assert.deepEqual(frame(s), wet)
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('instrument search reaches an inactive video control without enabling a signal', () => {
  for (const [key, owner, power, effect] of [
    ['sendHalationPlants', 'darkroom', 'filmBypass', 'halation'],
    ['maskHalation', 'darkroom', 'filmBypass', 'halation'],
    ['sendGlitchSheet', 'bash', 'bashBypass', 'glitch'],
    ['maskGlitch', 'bash', 'bashBypass', 'glitch'],
  ]) {
    const bypass = Object.freeze({ ...m.defaults, [power]: true, [effect]: 0.8 })
    assert.equal(m.instrumentFor(key), owner)
    assert.equal(m.instrumentEntry(key, bypass).focus, power)
    assert.ok(m.instrumentEntry(key, bypass).hint)
    assert.equal(m.instrumentEntry(key, { ...bypass, [power]: false, [effect]: 0 }).focus, effect)
    assert.deepEqual(m.instrumentEntry(key, { ...bypass, [power]: false }), { focus: key })
  }
  for (const key of ['filterMix', 'pixel']) {
    assert.equal(m.instrumentEntry(key, { ...m.defaults, filter: 'None' }).focus, 'filter')
    assert.deepEqual(m.instrumentEntry(key, { ...m.defaults, filter: 'CRT' }), { focus: key })
  }
  assert.deepEqual(m.instrumentEntry('grain', m.defaults), { focus: 'grain' })
})
