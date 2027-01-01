// Mr. BOILS: its settings, its looks, and the vents of its example basin.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { bringToBoil, boilHeat, muddGroups, muddIdle, muddKeys, muddLooks, onScale } from './packages/waterfall-core/src/ui/mudd-settings'
      export { muddApp } from './packages/waterfall-core/src/ui/mudd-app'
      export * from './packages/waterfall-core/src/sim/mud-basin'
      export { vents } from './packages/waterfall-core/src/sim/thermal'
      export { applyPatch } from './packages/waterfall-core/src/sim/recipe'
      export { controls, defaults, presets } from './packages/waterfall-core/src/sim/settings'
      export { otherLocations, settingLocations } from './packages/waterfall-core/src/ui/setting-locations'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)
const { applyPatch, controls, defaults, muddKeys, muddLooks } = m
const near = (a, b, room, words) => assert.ok(Math.abs(a - b) <= room, `${words}: ${a} and ${b}`)

test('Mr. BOILS keeps the existing app identity and both search terms', () => {
  assert.equal(m.muddApp.title, 'Mr. BOILS')
  assert.equal(m.muddApp.id, 'mudd')
  assert.match(m.muddApp.words, /\bmudd\b/)
  assert.match(m.muddApp.words, /\bboils\b/)
})

test('Mr. BOILS holds every setting of boiling and mud once', () => {
  const fluid = m.settingLocations['Fluid › Boiling & mud'].split(' ').sort()
  assert.deepEqual([...muddKeys].sort(), fluid)
  assert.deepEqual(['temperature', 'boilingPoint', ...Object.values(m.muddGroups).flatMap(group => Object.keys(group))].sort(), fluid)
  assert.deepEqual(Object.keys(m.otherLocations).filter(key => m.otherLocations[key].includes('Apps › Mr. BOILS')).sort(), fluid)
})

test('a look sets the vents, the bubbles and the mud, each within its range, and leaves the heat, the ice and the liquid', () => {
  const own = muddKeys.filter(key => !['temperature', 'boilingPoint', 'ventZ'].includes(key)).sort()
  for (const [name, patch] of Object.entries(muddLooks)) {
    assert.deepEqual(Object.keys(patch).sort(), own, name)
    for (const [key, value] of Object.entries(patch)) {
      const [, low, high, step] = controls[key], steps = (value - low) / step
      assert.ok(value >= low && value <= high && Math.abs(steps - Math.round(steps)) < 1e-6, `${name} ${key} ${value}`)
    }
  }
})

test('BOIL sets the bath 15 degrees over its boiling point and clears the ice, and nothing else', () => {
  for (const scene of ['Boiling Mud Flats', 'Yellowstone · Sky Vent']) {
    const found = m.presets.find(({ name }) => name === scene)
    assert.ok(found, scene)
    const cold = applyPatch(applyPatch(defaults, found.options), { temperature: 20, freeze: 40 })
    assert.equal(m.boilHeat(cold), 0, scene)
    const patch = m.bringToBoil(cold), hot = applyPatch(cold, patch)
    assert.deepEqual(patch, { temperature: cold.boilingPoint + 15, freeze: 0 })
    assert.ok(m.boilHeat(hot) > .5, scene)
    assert.deepEqual(Object.keys(hot).filter(key => JSON.stringify(hot[key]) !== JSON.stringify(cold[key])).sort(), ['freeze', 'temperature'], scene)
  }
  // Ice alone holds the boil back too.
  assert.equal(m.boilHeat({ ...defaults, temperature: 200, freeze: 100 }), 0)
  assert.ok(m.muddApp.active({ ...defaults, temperature: 110 }) && !m.muddApp.active(defaults))
})

test('clay and minerals rest in any liquid but mud', () => {
  assert.deepEqual(muddKeys.filter(key => m.muddIdle(key, defaults)), ['clay', 'mineral'])
  assert.deepEqual(muddKeys.filter(key => m.muddIdle(key, { ...defaults, liquid: 'Mud' })), [])
})

test('the boiling point stands on the scale of the bath', () => {
  const [, low, high] = controls.boilingPoint
  // The same inset as in mudd.css.
  near(m.onScale(low), 100 * 10 / 420, 1e-9, 'its lowest')
  near(m.onScale(high), 100 * 400 / 420, 1e-9, 'its highest')
})

test('the example has the vents of the scene, in the same places as seen from its bank', () => {
  const s = { ...defaults, temperature: 130, ventCount: 24, ventSpread: 1.3, ventZ: 6 }, own = new Float32Array(4 * 24)
  m.vents(own, s, 0)
  for (const vent of [0, 5, 17, 23]) {
    const [x, z] = m.ventAt(vent, s)
    near(x, (own[4 * vent] + .38) * .5, 1e-5, `across of ${vent}`)
    near(z, (own[4 * vent + 1] - s.ventZ) * .37 + (s.ventZ - 4) * .2, 1e-5, `depth of ${vent}`)
  }
})

test('a point of the picture and a point of the mud are the same both ways', () => {
  for (const shape of [2.1, 1.4, .9]) {
    const view = m.mudView(shape)
    for (const [across, up] of [[0, 0], [-.8, .7], [.9, -.9]]) {
      const [x, z] = m.mudAt(view, across, up), [again, high] = m.mudPoint(view, x, z)
      near(again, across, 1e-9, 'across')
      near(high, up, 1e-9, 'up')
    }
  }
})

test('a vent stays under the hand that drags it', () => {
  const start = { ventCount: 28, ventSpread: 1, ventZ: 4 }
  for (let vent = 0; vent < 28; vent++) {
    const [x, z] = m.ventAt(vent, start)
    assert.deepEqual(m.pullVent(vent, start, x, z), { ventSpread: 1, ventZ: 4 }, `vent ${vent} does not jump`)
    const to = [x * 1.4, z + .5], next = { ...start, ...m.pullVent(vent, start, ...to) }, [across, deep] = m.ventAt(vent, next)
    near(deep, to[1], .011, `depth of ${vent}`)
    if (Math.abs(x) >= .3) near(across, to[0], .011, `across of ${vent}`)
    else assert.equal(next.ventSpread, 1, 'a vent in the middle keeps the spread')
  }
  // Far outside, both stop at the ends of their ranges.
  const { ventSpread, ventZ } = m.pullVent(9, start, 99, 99)
  assert.ok(ventSpread >= controls.ventSpread[1] && ventSpread <= controls.ventSpread[2])
  assert.equal(ventZ, controls.ventZ[2])
})

test('a hand finds the nearest vent and nothing on bare mud', () => {
  const s = { ventCount: 6, ventSpread: 1, ventZ: 4 }, view = m.mudView(2)
  for (let vent = 0; vent < 6; vent++) {
    const at = m.mudPoint(view, ...m.ventAt(vent, s), .03)
    assert.equal(m.ventNear(view, 2, s, .1, at[0] + .01, at[1], .03), vent)
  }
  assert.equal(m.ventNear(view, 2, s, .1, .97, .97, .03), -1)
})

test('the bubbles go on from where they are when their pace changes', () => {
  const boil = new m.MudBoil(), hot = { ...defaults, temperature: 130 }
  boil.advance(hot, 0)
  assert.equal(boil.heat, 1, 'the first picture does not wait')
  boil.advance(hot, .04)
  const before = [...boil.vents]
  const fast = { ...hot, boilRate: 4 }
  boil.advance(fast, 0)
  assert.deepEqual([...boil.vents], before, 'another frequency alone moves nothing')
  boil.advance(fast, .04)
  for (let vent = 0; vent < boil.count; vent++) {
    const by = boil.vents[4 * vent + 3] - before[4 * vent + 3]
    assert.ok(by > 0 && by < .4, `vent ${vent} moved by ${by}`)
  }
  // Large and fast bubbles keep a calm pace, and thrown mud flies in the time that the picture shows.
  const wild = new m.MudBoil(), turns = () => [...wild.vents].filter((_, i) => i % 4 === 3 && i < 4 * wild.count)
  const spans = [1, 2, 4].map(boilRate => {
    const large = { ...hot, bubble: .45, boilRate }
    wild.advance(large, 0)
    const start = turns()
    for (let i = 0; i < 20; i++) wild.advance(large, .05)
    for (const [vent, age] of turns().entries()) {
      const bubbles = age - start[vent]
      assert.ok(bubbles < 2.5, `${bubbles} bubbles a second`)
      assert.ok(Math.abs(bubbles * wild.spans[vent] - 1) < .01, `vent ${vent}: ${bubbles} bubbles of ${wild.spans[vent]} s in a second`)
    }
    return wild.spans[0]
  })
  assert.ok(spans[0] > 1.2 * spans[1] && spans[1] > 1.1 * spans[2], `the slider counts all the way up: ${spans}`)
  // A window can stay open for days.
  for (let i = 0; i < 4000; i++) boil.advance(fast, 10)
  assert.ok(boil.vents.filter((_, i) => i % 4 === 3 && i < 4 * boil.count).every(age => age >= 8 && age < 1033))
  // Heat and ice follow a moment later, and all the way.
  const cold = { ...hot, temperature: 20, freeze: 50 }
  boil.advance(cold, .1)
  assert.ok(boil.heat < 1 && boil.heat > .5 && boil.ice > 0 && boil.ice < .5)
  for (let i = 0; i < 60; i++) boil.advance(cold, .1)
  assert.deepEqual([boil.heat, boil.ice], [0, .5])
})
