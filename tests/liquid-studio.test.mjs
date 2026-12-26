import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { liquidKeys, walkerKeys, blends, syrups, filmKeys } from './src/interface/water/liquids/liquid-programs'
      export { pourModel, pourProfile, shareSetting, mapleGrade } from './src/interface/water/pour/pour-model'
      export { fallProfile, probeAt, resistanceCurve } from './src/interface/water/pour/pour-analysis'
      export { DropOptics } from './src/interface/water/droplets/drop-optics'
      export { instrumentFor, instrumentEntry } from './src/interface/apps/instrument-catalog'
      export { oilRecipes } from './src/simulation/water/liquids/oil'
      export { spectrum, opticalIndex, opticalPath } from './src/interface/water/liquids/oil-film'
      export { findApps } from './src/interface/apps/app-directory'
      export { searchSettings } from './src/interface/settings/catalog'
      export { pathFor } from './src/interface/settings/paths'
      export { defaults, preset, draftFrame } from './src/simulation/settings/settings'
      export { liquids, withLiquid } from './src/simulation/water/liquids/liquids'
      export { fraction, contactFactor, blendFractions, mixtureDefaults, liquidState } from './src/simulation/water/liquids/liquid-mix'
      export { syrupDrag, syrupDraw, syrupShare } from './src/simulation/water/liquids/syrup'
      export { fallTime, jetSection, LIP } from './src/simulation/water/falls/nappe'
      export { applyPatch, sceneRecipe } from './src/simulation/settings/recipe'
      export { validateSettings, presetPatch, restorePatch } from './src/simulation/scenes/sharing/config'
      export { modulate, liveSettings, assignable } from './src/simulation/modulation/modulation'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  write: false,
})
const {
  liquidKeys, walkerKeys, blends, syrups, pourModel, shareSetting, mapleGrade,
  instrumentFor, instrumentEntry, findApps, searchSettings, pathFor,
  filmKeys, oilRecipes, pourProfile, spectrum, opticalIndex, opticalPath,
  defaults, preset, draftFrame, liquids, withLiquid, fraction, contactFactor, blendFractions, mixtureDefaults, liquidState, syrupDrag, syrupDraw,
  syrupShare, fallTime, jetSection, LIP, fallProfile, probeAt, resistanceCurve, applyPatch, sceneRecipe, validateSettings, presetPatch, restorePatch,
  modulate, liveSettings, assignable, DropOptics,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const properties = ['viscosity', 'density', 'tension', 'ior', 'absorption']
const sample = (patch) => Object.assign(draftFrame(defaults), patch)
const close = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} ≠ ${b}`)

test('the droplet lens follows the composition regardless of which inlets supplied it', () => {
  const optics = new DropOptics()
  const paint = patch => {
    const s = sample({ ...withLiquid('Water'), ...mixtureDefaults, ...patch })
    const image = { width: 64, height: 64, data: new Uint8ClampedArray(64 * 64 * 4) }
    const pixels = new Uint32Array(image.data.buffer)
    optics.prepare(s)
    optics.paint({ image, pixels, ratio: 1 }, s, 32, 32, 28, 28)
    return pixels
  }
  const water = paint({})
  const lava = paint({ liquidC: 'Magma', mixDoseC: 100 })
  assert.notDeepEqual(lava, water)
  assert.deepEqual(lava, paint({ liquidB: 'Magma', liquidMix: 50 }))
  assert.deepEqual(lava, paint({ liquidD: 'Magma', mixDoseD: 100 }))
  assert.notDeepEqual(lava, paint({ liquidD: 'Liquid metal', mixDoseD: 100 }))
  const equal = { liquidMix: 50, mixDoseC: 50, mixDoseD: 50 }
  const four = paint({ ...equal, liquidB: 'Oil', liquidC: 'Magma', liquidD: 'Liquid metal' })
  assert.deepEqual(four, paint({ ...equal, liquidB: 'Liquid metal', liquidC: 'Oil', liquidD: 'Magma' }))
  assert.notDeepEqual(four, paint({ ...equal, liquidB: 'Liquid metal', liquidC: 'Oil', liquidD: 'Honey' }))
  assert.deepEqual(water, paint({ ...withLiquid('Magma'), liquidMix: 100, liquidB: 'Water' }))
})

test('Liquid Love and Walker House have separate owners, quick routes and searchable historic names', () => {
  assert.equal(new Set([...liquidKeys, ...walkerKeys]).size, liquidKeys.length + walkerKeys.length)
  for (const [id, name, keys] of [['liquid', 'Liquid Love', liquidKeys], ['walker', 'Walker House', walkerKeys]]) {
    assert.deepEqual(findApps(name).ids, [id])
    for (const key of keys) {
      assert.equal(instrumentFor(key), id, key)
      assert.equal(pathFor(key), 'Apps › ' + name)
      assert.ok(searchSettings(name).includes(key), key)
      if (typeof defaults[key] === 'number') assert.ok(assignable(key), key)
    }
  }
  for (const [term, key] of [
    ['liquid mixer', 'liquid'], ['blend ratio', 'liquidMix'], ['fluid viscosity', 'viscosity'],
    ['honey maple molasses', 'syrupResistance'], ['maple grade', 'syrupTransmission'],
  ]) assert.equal(searchSettings(term)[0], key)
  assert.ok(findApps('viscosity').ids.includes('liquid'))
  assert.ok(findApps('molasses').ids.includes('walker'))
  assert.notEqual(instrumentFor('temperature'), 'walker')
})

test('all A/B materials use the original end members and the renderer mixture exactly once', () => {
  for (const a of Object.keys(liquids)) for (const b of Object.keys(liquids)) {
    for (const liquidMix of [0, 36.5, 100]) {
      const source = sample({ ...withLiquid(a), liquidB: b, liquidMix, mixPattern: .9, mixBias: 1.5, mixDrag: .63 })
      const model = pourModel(source, false, 1)
      const expected = liquidMix === 0 ? liquids[a] : liquidMix === 100 ? liquids[b] : liquidState(source)
      for (const key of properties) close(model.s[key], expected[key])
      assert.equal(model.separated, a !== b && liquidMix === 36.5)
      close(model.w, fraction(source))
      close(model.drag, syrupDrag(model.s))
      close(model.flight, fallTime(model.s))
      close(model.radius, syrupDraw(model.s, model.section.distance))
      assert.equal(source.liquid, a)
      assert.equal(source.viscosity, liquids[a].viscosity)
    }
  }
})

test('the sight glass inverts ratio bias down to the authored 0.1% step', () => {
  for (const mixBias of [-4, -2, -.5, 0, 1.75, 4]) {
    const s = sample({ mixBias })
    for (let i = 0; i <= 1000; i++) {
      s.liquidMix = i / 10
      assert.equal(shareSetting(fraction(s), mixBias), s.liquidMix)
    }
  }
  assert.equal(shareSetting(-1, 4), 0)
  assert.equal(shareSetting(1.3, -4), 100)
})

test('oil film search reveals the required inlet or share and never writes a replacement material', () => {
  const base = Object.freeze({ ...defaults, liquid: 'Water', liquidB: 'Honey', liquidMix: 0 })
  const idle = Object.freeze({ ...base, liquidB: 'Oil' })
  const active = Object.freeze({ ...idle, liquidMix: 15 })
  assert.equal(filmKeys.length, 10)
  assert.ok(findApps('rainbow film').ids.includes('liquid'))
  for (const key of filmKeys) {
    assert.ok(searchSettings('rainbow film').includes(key))
    assert.equal(instrumentEntry(key, base).focus, 'liquid')
    assert.match(instrumentEntry(key, base).hint, /Oil/)
    assert.equal(instrumentEntry(key, idle).focus, 'liquidMix')
    assert.equal(instrumentEntry(key, { ...idle, liquid: 'Oil' }).focus, key)
    assert.equal(instrumentEntry(key, { ...idle, routes: { liquidMix: 2 } }).focus, key)
    assert.deepEqual(instrumentEntry(key, active), { focus: key })
  }
  for (const key of ['mixDrag', 'mixSurface', 'mixBias', 'mixPattern'])
    assert.equal(instrumentEntry(key, base).focus, 'liquidMix')
  assert.equal(instrumentEntry('mixStretch', active).focus, 'mixPattern')
  assert.equal(instrumentEntry('mixStretch', { ...active, routes: { mixPattern: 1 } }).focus, 'mixStretch')
  assert.equal(instrumentEntry('viscosity', { ...active, liquidMix: 100 }).focus, 'liquidMix')
  for (const finish of Object.values(oilRecipes)) {
    assert.deepEqual(Object.keys(finish).sort(), [...filmKeys].sort())
    const next = applyPatch(active, finish)
    for (const k of [...properties, 'liquid', 'liquidB', 'liquidMix', 'mixBias']) assert.equal(next[k], active[k])
  }
})

test('the film lookup tracks the RGB interference bands through the declared oil thickness range', () => {
  const spectrumRGB = spectrum()
  assert.equal(spectrum(), spectrumRGB)
  for (const n of [1, 1.47, 2.5]) for (const thickness of [60, 285, 693, 1600]) {
    for (const cosine of [.36, .64, .92]) {
      const path = opticalPath(n, thickness, cosine)
      const start = opticalIndex(path)
      for (const [k, [nm, spread]] of [[640, .055], [545, .048], [453, .043]].entries()) {
        const angle = 4 * Math.PI * path / nm
        close(spectrumRGB[start+k], .5 - .5 * Math.cos(angle) * Math.exp(-.5 * (angle * spread) ** 2), .007)
      }
    }
  }
  for (const name of Object.keys(liquids)) {
    const profile = pourProfile(pourModel(sample(withLiquid(name)), false, 0))
    assert.ok(Object.values(profile).every(Number.isFinite), name)
    assert.ok(profile.round > 0 && profile.round < 1)
    assert.ok(profile.transmission > 0 && profile.transmission <= 1)
  }
})

test('modulation, detector and growing ice use the same pre-blend frame as the waterfall', () => {
  const clock = { signalTime: .91, time: 1.6 }
  const scene = {
    ...defaults, ...blends['Amber current'], freeze: 15, airTemp: -5, iceGrowth: .1,
    routes: { liquidMix: 1, syrupResistance: 16, viscosity: 2 }, depthA: 58, depthB: 37,
  }
  const live = liveSettings(scene, clock, .68)
  const raw = modulate(scene, clock.signalTime, .68)
  assert.notEqual(raw.liquidMix, scene.liquidMix)
  assert.notEqual(raw.syrupResistance, scene.syrupResistance)
  for (const walker of [false, true]) {
    const model = pourModel(raw, walker, clock.time)
    assert.equal(model.reference, false)
    for (const key of [...properties, 'freeze', 'syrupResistance']) close(model.s[key], live[key])
    close(model.sticky, syrupShare(live))
    close(model.flight, fallTime(live))
    assert.notEqual(model.s.viscosity, liquidState(live).viscosity)
  }
})

test('syrup reference and grade changes never replace an inactive scene', () => {
  const source = Object.freeze({ ...defaults, ...withLiquid('Oil'), liquidB: 'Water', liquidMix: 0, temperature: 12 })
  const before = JSON.stringify(source)
  const model = pourModel(source, true, 6)
  assert.equal(model.reference, true)
  assert.equal(model.s.liquid, 'Maple syrup')
  assert.equal(model.sticky, 1)
  assert.equal(model.s.temperature, source.temperature)
  assert.equal(JSON.stringify(source), before)
  for (const [t, expected] of [[24.9, 'Very dark'], [25, 'Dark'], [50, 'Amber'], [75, 'Golden']])
    assert.equal(mapleGrade(t), expected)
  const cold = pourModel(sample(syrups['Cold honey']), true, 0)
  const warm = pourModel(sample({ ...syrups['Cold honey'], temperature: 53 }), true, 0)
  assert.ok(warm.flight < cold.flight && warm.turns > cold.turns)
})

test('all recipes survive share and A/B patches with routing, source properties and unrelated edits intact', () => {
  const scene = { ...preset(0), audioPad: 31, framePitch: 7, routes: { wind: 2, liquidMix: 1, syrupCoils: 16 } }
  const start = { ...scene, ...mixtureDefaults, liquidMix: 100, liquidB: 'Molasses', viscosity: 13 }
  for (const [name, patch] of Object.entries({ ...blends, ...syrups })) {
    const s = applyPatch(start, patch)
    if (Object.hasOwn(syrups, name)) assert.equal(s.liquidMix, 0)
    const url = JSON.parse(JSON.stringify(presetPatch(0, s)))
    const restored = validateSettings(restorePatch(0, url, () => new Error(name)))
    assert.equal(restored.audioPad, scene.audioPad)
    assert.equal(restored.framePitch, scene.framePitch)
    assert.deepEqual(restored.routes, scene.routes)
    const keys = sceneRecipe(s)
    const recipe = applyPatch(defaults, Object.fromEntries(keys.map(key => [key, s[key]])))
    for (const key of [...liquidKeys, ...walkerKeys, 'temperature', 'boilingPoint']) {
      assert.equal(restored[key], s[key], `${name} · ${key}`)
      assert.equal(recipe[key], s[key], `${name} · ${key}`)
    }
  }
})

test('the beaker displays the complete biased base, independent doses and exact syrup share', () => {
  const raw = sample({ ...withLiquid('Water'), liquidB: 'Honey', liquidMix: 20, mixBias: 2,
    liquidC: 'Oil', liquidD: 'Maple syrup', mixDoseC: 40, mixDoseD: 60, mixPattern: 1 })
  const model = pourModel(raw, false, 0)
  assert.deepEqual(model.shares, [.25, .25, .2, .3])
  assert.deepEqual(model.materials, ['Water', 'Honey', 'Oil', 'Maple syrup'])
  assert.equal(model.volume, 200)
  assert.equal(model.w, .5)
  close(model.oil, .2)
  close(model.sticky, .55)
  const pigments = [model.a, model.b, model.c, model.d]
  for (let channel = 0; channel < 3; channel++)
    close(model.ink[channel], pigments.reduce((sum, color, i) => sum + color[channel] * model.shares[i], 0))
  const distinct = Object.assign(draftFrame(raw), { liquidMix: 0, mixDoseD: 0 })
  assert.equal(pourModel(distinct, false, 0).separated, true)
  assert.equal(pourModel(distinct, true, 0).reference, true)
  assert.equal(pourModel(distinct, true, 0).sticky, 1)
  distinct.liquidC = 'Water'
  assert.equal(pourModel(distinct, false, 0).separated, false)
  assert.equal(pourModel(raw, true, 0).reference, false)
})

test('Splitting one ingredient between wells preserves the contact factor, optics and rheology', () => {
  for (const name of Object.keys(liquids)) {
    const base = sample({ routes: {}, ...withLiquid('Water'), liquidB: name, liquidMix: 50, liquidC: name,
      liquidD: name, mixDoseC: 0, mixDoseD: 0, mixDrag: 2, mixSurface: -.4 })
    const target = liquidState(base)
    for (const share of [0, .13, .5, 1]) {
      const split = { ...base, liquidMix: 0, mixDoseC: 100 * share, mixDoseD: 100 * (1 - share) }
      const result = liquidState(split)
      close(contactFactor(split), name === 'Water' ? 0 : 1)
      for (const field of properties) close(result[field], target[field])
      if (name === 'Water') {
        for (const field of properties) close(result[field], liquids.Water[field])
        for (const field of ['mixDrag','mixSurface']) assert.equal(instrumentEntry(field, split).focus, 'liquidB')
      }
    }
  }
})

test('Contact saturates for four distinct liquids and follows unique volume shares under modulation', () => {
  const s = sample({ ...withLiquid('Oil'), liquidB: 'Honey', liquidMix: 50, liquidC: 'Maple syrup',
    liquidD: 'Liquid metal', mixDoseC: 50, mixDoseD: 50 })
  assert.deepEqual(blendFractions(s), [.25, .25, .25, .25])
  close(contactFactor(s), 1)
  s.liquidB = s.liquidC = 'Oil'
  for (let i = 0; i <= 200; i++) {
    s.mixDoseD = i
    const f = i / (150 + i)
    close(contactFactor(s), 4 * f * (1 - f))
  }
})

test('viscosity response follows simulator properties across the entire B control with C and D held fixed', () => {
  for (const patch of [blends['Prism tide'], blends['Ember glass'], blends['Maple cream'], blends['Amber current']]) {
    const scene = Object.freeze({ ...defaults, ...patch, viscosity: 28, mixBias: -2, mixDrag: 1.8 })
    const curve = resistanceCurve(scene)
    let affected = false
    const trial = draftFrame(scene)
    for (const { share, viscosity, reference } of curve) {
      trial.liquidMix = share
      trial.mixBias = scene.mixBias
      trial.mixDrag = scene.mixDrag
      close(viscosity, liquidState(trial).viscosity)
      trial.mixBias = trial.mixDrag = 0
      close(reference, liquidState(trial).viscosity)
      affected ||= Math.abs(viscosity - reference) > 1e-5
    }
    assert.ok(affected)
    assert.equal(curve[0].share, 0)
    assert.equal(curve.at(-1).share, 100)
    assert.equal(scene.liquidMix, patch.liquidMix)
  }
})

test('the drop probe samples the simulated falling sheet and uses the core depth for both dimensionless numbers', () => {
  for (const patch of [blends['Prism tide'], blends['Ember glass'], { flow: 0 }, { freeze: 100 },
    { ...blends['Maple cream'], jetLaunch: 100, riverEnabled: true, riverLinked: true, gravity: 1.8 }]) {
    const model = pourModel(sample(patch), false, 0)
    const { s } = model
    for (const u of [0, .15, .5, Math.SQRT1_2, .75, 1]) {
      const { speed, depth, drop, time, reach, unitFlow, reynolds, weber } = probeAt(model, u * u * LIP)
      const expected = jetSection(s, u)
      close(time, u * model.flight)
      close(drop, u * u * LIP)
      close(reach, u * expected.distance)
      close(speed, expected.speed)
      close(speed * depth, unitFlow)
      close(reynolds, s.density * speed * depth / (s.viscosity * .001), 1e-5)
      close(weber, s.density * speed * speed * depth / (s.tension * .001), 1e-5)
    }
    const chart = fallProfile(model)
    assert.doesNotMatch(JSON.stringify(chart), /NaN|Infinity/)
    close(chart.end * chart.span, model.section.distance)
    close(probeAt(model, -1).time, 0)
    close(probeAt(model, 10).time, model.flight)
  }
})
