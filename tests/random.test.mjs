import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/sim/settings'
      export * from './packages/waterfall-core/src/sim/random'
      export { freezeTekher } from './packages/waterfall-core/src/sim/tekher-pattern'
      export * from './packages/waterfall-core/src/sim/config'
      export * from './packages/waterfall-core/src/sim/modulation'
      export * from './packages/waterfall-core/src/sim/audio-design'
      export * from './packages/waterfall-core/src/sim/insert-design'
      export { starting, vintageUnits } from './packages/waterfall-core/src/sim/vintage-design'
      export { scriptureWordsDefaults } from './packages/waterfall-core/src/sim/scripture-words'
      export * from './packages/waterfall-core/src/sim/sidechain'
    `,
    resolveDir: '.',
  },
  platform: 'node',
  format: 'esm',
  write: false,
  bundle: true,
})
const {
  defaults,
  starting,
  vintageUnits,
  preset,
  presets,
  randomScene,
  freezeTekher,
  validateSettings,
  lockGroups,
  recipes,
  shuffleDefaults,
  seeded,
  audioDefaults,
  insertDefaults,
  scriptureWordsDefaults,
  chainDefaults,
  modulate,
  assignable,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('every scene setting belongs to one shuffle lock or one protected group', () => {
  const names = [
    ...Object.values(lockGroups).flat(),
    ...Object.keys(audioDefaults),
    ...Object.keys(insertDefaults),
    ...Object.keys(scriptureWordsDefaults),
    'audioTekherLoop',
    'fallsOff',
    'stoppedVoices',
    'avenue',
    'effectChains',
    'vintageEQ',
    'vintageFX',
    ...Object.keys(chainDefaults),
    'size',
    'quality',
    'model',
    'hdr',
    'aa',
    'ao',
    'trace',
    'shadows',
  ]
  assert.deepEqual(names.sort(), Object.keys(defaults).sort())
})

test('a visual shuffle keeps a muted Falls source and the frozen pattern', () => {
  const source = { ...defaults, audioRoar: 0, audioSpray: 0, audioDrops: 0, fallsOff: true, audioTekherLoop: freezeTekher(defaults) }
  const { settings } = randomScene(source, { ...shuffleDefaults, seed: 3, includeAudio: false })
  assert.equal(settings.fallsOff, true)
  assert.equal(settings.audioTekherLoop, source.audioTekherLoop)
})

test('numbers, plain text and old version prefixes all draw from the current catalog', () => {
  for (const seed of [0, 'river', 'Seattle', '1.14-000008z', '1.14-000006c', '1.15-000006x']) {
    const { index, settings } = randomScene(defaults, { ...shuffleDefaults, seed, strength: 0 })
    assert.equal(index, Math.floor(seeded(seed)() * presets.length), seed)
    assert.equal(settings.flow, preset(index).flow, seed)
  }
})

test('every scene is reachable and Remix keeps even the last scene', () => {
  for (const [i] of presets.entries()) {
    const { index } = randomScene(defaults, { ...shuffleDefaults, strength: 0 }, () => (i + .5) / presets.length)
    assert.equal(index, i)
  }
  const last = presets.length - 1
  const remix = randomScene(preset(last), { ...shuffleDefaults, remix: true, currentIndex: last, seed: 'river' })
  assert.equal(remix.index, last)
})

test('bank lighting stays as authored or follows the Light & fire lock', () => {
  const { index, settings } = randomScene(defaults, { ...shuffleDefaults, seed: 0 })
  assert.equal(settings.bankLightmap, preset(index).bankLightmap)
  const kept = randomScene({ ...defaults, bankLightmap: 70 }, { ...shuffleDefaults, seed: 0, locks: ['Light & fire'] })
  assert.equal(kept.settings.bankLightmap, 70)
})

test('the scene randomizer leaves new mushroom varieties and sculpting controls to SHROOMZ', () => {
  for (const [seed, options, kind] of [
    ['river', { recipe: 'Moonlit grove' }, 'Inkcap'],
    ['sunset', { recipe: 'Moonlit grove' }, 'Chanterelle'],
    [0, { wild: true, remix: true, currentIndex: 0 }, 'Fly agaric'],
    [3, { wild: true, remix: true, currentIndex: 0 }, 'Mixed grove'],
  ]) {
    const { settings } = randomScene(defaults, { ...shuffleDefaults, ...options, seed })
    assert.equal(settings.mushroom, kind, String(seed))
    for (const key of ['capHeight', 'stemBend', 'capRepeats', 'shroomTempo', 'glowTravel'])
      assert.equal(settings[key], defaults[key], key)
  }
})

test('remixing retains the authored shape and loop of suspended spheres', () => {
  const shape = { orbMorph: 68, orbSpikes: 86, orbSpikeCount: 7, orbMorphHz: .25 }
  for (const wild of [false, true]) {
    const { settings } = randomScene({ ...defaults, ...shape }, { ...shuffleDefaults, seed: 3, remix: true, currentIndex: 0, wild })
    for (const [key, value] of Object.entries(shape)) assert.equal(settings[key], value, key)
  }
})

test('Wild remixes keep their draw order across the settings migration', () => {
  const fields = [
    'mushroom', 'waterfallShape', 'shapeA', 'theme', 'skipPattern', 'filter',
    'liquid', 'shelter', 'bed', 'sky', 'region', 'weather',
  ]
  for (const [seed, expected] of [
    [0, [
      'Fly agaric', 'Multnomah', 'Sine', 'Atari ST', 'Pinwheel', 'DOS',
      'Sand', 'Rock shelter', 'Copper', 'Sunlight', 'Ancient ruins', 'Clear',
    ]],
    [3, [
      'Mixed grove', 'Serpentine', 'Square', 'Atari ST', 'Fan', 'VHS',
      'Liquid metal', 'Open bank', 'Rose granite', 'Sunset', 'Basalt needles', 'Clear',
    ]],
  ]) {
    const { settings } = randomScene(defaults, { ...shuffleDefaults, wild: true, remix: true, currentIndex: 0, seed })
    assert.deepEqual(fields.map(key => settings[key]), expected, String(seed))
  }
})

test('text and numeric seeds replay without reading ambient randomness or mutating the source', () => {
  const source = structuredClone(preset(0))
  source.effectChains = {Master: ['Glue','EQ'], Falls: []}
  source.routes = { audioPitch: 1, mist: 16 }
  source.routeAmounts = { audioPitch: { 1: -0.4 }, mist: { 16: 0.25 } }
  const before = structuredClone(source)
  for (const seed of [0, 21, 'river · 日の出']) {
    const args = { ...shuffleDefaults, seed, motion: 'Drift' }
    const a = randomScene(source, args, assert.fail)
    const b = randomScene(source, args, assert.fail)
    assert.deepEqual(a, b)
    assert.deepEqual(a.settings.effectChains,source.effectChains)
    assert.notEqual(a.settings.effectChains,source.effectChains)
    assert.notDeepEqual(a, randomScene(source, { ...args, seed: seed + 'x' }))
    a.settings.lfoClock.cycles[0]++
    a.settings.routes.flow = 15
    assert.deepEqual(source, before)
  }
  const current = randomScene(source, {
    ...shuffleDefaults,
    seed: 'stay',
    remix: true,
    currentIndex: 5,
    strength: 0,
  })
  assert.equal(current.index, 5)
  assert.deepEqual(current.settings, source)
})

test('shuffle protects the fitted boards without changing the seed sequence', () => {
  const [low, high] = [vintageUnits[0], vintageUnits.at(-1)]
  const board = (unit, on) => ({ id: unit.id, on, values: { ...starting(unit), ...unit.example } })
  const source = { ...preset(0), vintageEQ: { Field: board(low, true) },
    vintageFX: { Master: { Glue: board(high, false) } } }
  for (const flags of [{}, { wild: true }, { remix: true, currentIndex: 0 }]) {
    const options = { ...shuffleDefaults, seed: 0, includeAudio: true, ...flags }
    const { settings, index } = randomScene(source, options)
    const plain = randomScene(preset(0), options)
    assert.equal(index, plain.index)
    assert.deepEqual(settings, { ...plain.settings, vintageEQ: source.vintageEQ, vintageFX: source.vintageFX })
    assert.notEqual(settings.vintageEQ.Field.values, source.vintageEQ.Field.values)
    assert.notEqual(settings.vintageFX.Master.Glue.values, source.vintageFX.Master.Glue.values)
  }
})

test('recipes draw valid scenes across extreme distribution settings and keep their subject', () => {
  for (const recipe of Object.keys(recipes)) {
    const variants = new Set()
    for (let i = 0; i < 32; ++i) {
      const options = {
        ...shuffleDefaults,
        recipe,
        seed: i,
        strength: 1.5,
        tilt: (i % 3) - 1,
        shape: i % 2 ? 0.1 : 4,
        includeAudio: true,
      }
      const { index, settings: s } = randomScene(defaults, options)
      assert.ok(presets[index])
      assert.deepEqual(validateSettings(s), s)
      if (recipe === 'Living reef') assert.ok(s.fish > 0 && s.clearWater >= 3 && s.swimDepth <= 0.7)
      if (recipe === 'Moonlit grove') assert.ok(s.fungi > 0)
      if (recipe === 'Headwaters') assert.ok(s.riverEnabled && s.riverLinked)
      if (recipe === 'Molten rock') assert.equal(s.liquid, 'Magma')
      if (recipe === 'Neon rhythm') assert.equal(s.audioTempo, s.tempo)
      variants.add(JSON.stringify(s))
    }
    assert.equal(variants.size, 32)
  }
})

test('The Camera lock includes the waterline and Wild never activates a new dive', () => {
  const source = { ...preset(0), diveHeight: -2.35, diveEnabled: true, diveLoop: true, diveMuffle: 93 }
  for (const wild of [false, true]) for (const seed of ['crest', 'dry', 'foam', 'ebb']) {
    const settings = { ...shuffleDefaults, wild, seed }
    const locked = randomScene(source, { ...settings, locks: ['Camera'] }).settings
    for (const key of Object.keys(defaults).filter(key => key.startsWith('dive')))
      assert.equal(locked[key], source[key], key)
    const fresh = randomScene(preset(0), settings).settings
    assert.equal(fresh.diveEnabled, false)
    assert.equal(fresh.diveLoop, false)
  }
})

test('Modulation lock keeps Octopus wiring and its dial on a new scene', () => {
  const octopus = { source: 'octopusInput', targets: [{ key: 'mist', home: 12, low: 0, high: 80 }] }
  const source = { ...preset(7), octopus, octopusInput: 62 }
  const { settings } = randomScene(source, { ...shuffleDefaults, seed: 'arm', locks: ['Modulation'] })
  assert.deepEqual(settings.octopus, octopus)
  assert.equal(settings.octopusInput, 62)
})

test('locks preserve values and keep the same roll for every unlocked setting', () => {
  const source = { ...preset(7), flow: 2, roll: 62, tintWaterAmount: 95 }
  const options = { ...shuffleDefaults, wild: true, seed: 'keep', motion: 'Pulse' }
  const baseline = randomScene(source, options).settings
  for (const group of Object.keys(lockGroups)) {
    const { settings: s } = randomScene(source, { ...options, locks: [group] })
    const kept = new Set(lockGroups[group])
    for (const key of Object.keys(defaults)) {
      if (key === 'routes' || key === 'routeAmounts') continue
      assert.deepEqual(s[key], kept.has(key) ? source[key] : baseline[key], group + ' / ' + key)
    }
    if (group !== 'Modulation') for (const key of Object.keys(s.routes)) assert.ok(!kept.has(key))
  }
  const locked = randomScene(source, { ...options, locks: Object.keys(lockGroups) })
  assert.deepEqual(locked.settings, source)
})

test('generated motion uses signed assignable routes, preserves sidechain routing and leaves playback controls alone', () => {
  const source = {
    ...defaults,
    chainGain: -7,
    audioLevel: 9,
    audioRoot: 214,
    audioBeat: 53,
    size: '4K',
    model: 'Normals',
    quality: 'Ultra',
    hdr: true,
    routes: { foam: 16 },
    routeAmounts: { foam: { 16: -0.5 } },
  }
  for (const motion of ['Pulse', 'Drift']) {
    const options = { ...shuffleDefaults, seed: 'waves', wild: true, motion }
    const { settings: s } = randomScene(source, options)
    assert.deepEqual(validateSettings(s), s)
    assert.equal(s.routes.foam, 16)
    assert.equal(s.routeAmounts.foam[16], -0.5)
    for (const key of Object.keys(s.routes)) {
      assert.ok(assignable(key))
      if (key !== 'foam') assert.ok(s.routes[key] < 16)
    }
    assert.ok(s.routeAmounts.fallBend[8] < 0 && s.routeAmounts.fallBend[4] > 0)
    assert.ok([0.2, 1, 2, 4].some((t) => modulate(s, t).fallBend !== s.fallBend))
    for (const key of [
      ...Object.keys(chainDefaults),
      ...Object.keys(audioDefaults),
      ...Object.keys(insertDefaults),
      'size',
      'quality',
      'model',
      'hdr',
      'aa',
      'ao',
      'trace',
      'shadows',
    ])
      assert.equal(s[key], source[key])
    const mix = randomScene(source, { ...options, includeAudio: true })
    assert.ok(mix.sound)
    assert.equal(mix.settings.audioLevel, source.audioLevel)
    assert.equal(mix.settings.audioRoot !== s.audioRoot || mix.settings.audioBeat !== s.audioBeat, true)
  }
})

test('Remix sound leaves the same water, motion and picture for a given seed', () => {
  const sound = new Set([...Object.keys(audioDefaults), ...Object.keys(insertDefaults), ...Object.keys(scriptureWordsDefaults)])
  const visual = routes => Object.fromEntries(Object.entries(routes).filter(([key]) => !sound.has(key)))
  const routing = ['routes', 'routeAmounts', 'routeRanges']
  const index = presets.findIndex(({ options }) => options.realSurges > 0 && options.realHeight > 6.4)
  assert.ok(index >= 0)
  const source = preset(index)
  for (const mode of [{}, { remix: true }, { wild: true }]) {
    for (const motion of ['Scene', 'Pulse']) {
      const options = { ...shuffleDefaults, currentIndex: index, seed: 'river', motion, ...mode }
      const a = randomScene(source, options)
      const b = randomScene(source, { ...options, includeAudio: true })
      assert.ok(b.sound)
      assert.equal(a.index, b.index)
      for (const key of Object.keys(defaults)) {
        if (sound.has(key)) continue
        const left = a.settings[key], right = b.settings[key]
        if (routing.includes(key)) assert.deepEqual(visual(left), visual(right), key)
        else assert.deepEqual(left, right, key)
      }
    }
  }
})

test('both viscosity dials use the same scale with independent draws', () => {
  const source = { ...preset(0), viscosity: 100, magmaViscosity: 100 }
  const wild = { ...shuffleDefaults, wild: true }
  const remix = { ...shuffleDefaults, remix: true, currentIndex: 0 }
  for (const draw of [.25, .5, .75]) {
    const full = randomScene(source, wild, () => draw).settings
    if (draw === .5) assert.equal(full.viscosity, 44.7)
    assert.equal(full.magmaViscosity, full.viscosity)
    const varied = randomScene(source, remix, () => draw).settings
    assert.equal(varied.magmaViscosity, varied.viscosity)
  }
  const mixed = randomScene(source, { ...wild, seed: 'separate liquids' }).settings
  assert.notEqual(mixed.magmaViscosity, mixed.viscosity)
})

test('All random varies installed machinery without adding structures to a scene', () => {
  const switches = Object.keys(defaults).filter(key => key.startsWith('machine') && defaults[key] === 0)
  const equipped = presets.findIndex(({ options }) => options.machineRibs > 0)
  assert.ok(equipped >= 0)
  for (const index of [0, equipped]) {
    const original = preset(index)
    const first = [(index + .5) / presets.length]
    const { settings } = randomScene(defaults, { ...shuffleDefaults, wild: true }, () => first.pop() ?? .66)
    for (const key of switches) if (original[key] === 0) assert.equal(settings[key], 0, key)
    if (index === equipped) assert.ok(settings.machineRibs > 0 && settings.machineRibs !== original.machineRibs)
  }
})

test('All random leaves absent buildings and models out of the water', t => {
  const scene = presets[0]
  const options = { ...scene.options }
  t.mock.getter(scene, 'options', () => options)
  const parts = [
    'rainTemple', 'palaceHeight', 'maskScale', 'chacMool', 'cityTowers', 'outfallCount',
    'hallBays', 'signalTower', 'skiff', 'vrTemple', 'vrMill', 'vrShapes', 'vrTowers', 'vrShips',
  ]
  const roll = amount => {
    for (const key of parts) options[key] = amount
    let draws = 0
    return randomScene(defaults, { ...shuffleDefaults, wild: true }, () => draws++ === 0 ? 0 : .75).settings
  }
  const plain = roll(0), built = roll(1)
  for (const key of parts) {
    assert.equal(plain[key], 0, key)
    assert.ok(built[key] > 1, key)
  }
  for (const key of ['vrMachYaw', 'jettyYaw', 'flow']) assert.equal(plain[key], built[key], key)
})

test('an absent part keeps its draw, while zero paint hue and motion still vary', t => {
  const scene = presets[0]
  const options = { ...scene.options, machinePaintHue: 0, machineCycle: 0 }
  t.mock.getter(scene, 'options', () => options)
  const roll = () => {
    const next = seeded('workshop')
    let draws = 0
    const { settings } = randomScene(defaults, { ...shuffleDefaults, wild: true }, () => draws++ === 0 ? 0 : next())
    return { settings, draws }
  }
  const empty = roll()
  options.machineRibs = 4
  const equipped = roll()
  assert.equal(empty.settings.machineRibs, 0)
  assert.equal(empty.draws, equipped.draws)
  for (const key of ['machinePaintHue', 'machineCycle', 'flow']) {
    assert.notEqual(empty.settings[key], 0, key)
    assert.equal(empty.settings[key], equipped.settings[key], key)
  }
})

test('All random only varies print layers that the scene uses', t => {
  const scene = presets[0]
  const layers = ['glowInk', 'diagram', 'monoMix', 'etchMix', 'colorBands']
  const options = { ...scene.options, diagramX: 0 }
  t.mock.getter(scene, 'options', () => options)
  const roll = amount => {
    for (const key of layers) options[key] = amount
    let draws = 0
    return randomScene(defaults, { ...shuffleDefaults, wild: true }, () => draws++ === 0 ? 0 : .75).settings
  }
  const plain = roll(0), printed = roll(.2)
  for (const key of layers) {
    assert.equal(plain[key], 0, key)
    assert.ok(printed[key] > .2, key)
  }
  assert.equal(printed.diagramX, .75)
})

test('All random leaves the ND filter and shutter link off unless the scene uses them', t => {
  const scene = presets[0]
  const options = { ...scene.options, neutralDensity: 0, exposureLink: 0 }
  t.mock.getter(scene, 'options', () => options)
  const roll = () => {
    let draws = 0
    return randomScene(defaults, { ...shuffleDefaults, wild: true }, () => draws++ === 0 ? 0 : .75).settings
  }
  const plain = roll()
  assert.equal(plain.neutralDensity, 0)
  assert.equal(plain.exposureLink, 0)
  options.neutralDensity = 1
  options.exposureLink = 10
  const filtered = roll()
  assert.ok(filtered.neutralDensity > 1 && filtered.exposureLink > 10)
  for (const key of ['iso', 'exposure', 'exposureTime', 'fStop', 'flow']) assert.equal(plain[key], filtered[key], key)
})

test('a roll owns its nested settings even when it keeps the source or a preset intact', () => {
  const source = preset(0)
  for (const remix of [true, false]) {
    const result = randomScene(source, { ...shuffleDefaults, remix, currentIndex: 0, strength: 0 }, () => 0)
    const original = remix ? source : preset(result.index)
    for (const [key, value] of Object.entries(original)) {
      if (value && typeof value === 'object') assert.notEqual(result.settings[key], value, key)
    }
  }
})

test('wild rolls every kind of surge, and a scene without surges rolls none', () => {
  const kinds = new Set(), shape = ['surgeKind', 'surgeWidth', 'surgeEdge', 'surgeTail', 'surgeBetween', 'surgeBreak', 'surgeSway']
  for (let i = 0; i < 160; i++) {
    const { settings: s } = randomScene(preset(0), { ...shuffleDefaults, wild: true, seed: `surge ${i}` })
    validateSettings(s)
    if (s.realSurges > 0 && s.realHeight > 6.4) kinds.add(s.surgeKind)
    else for (const key of shape) assert.equal(s[key], defaults[key], key)
  }
  assert.equal(kinds.size, 7)
  // A seed can pick a different scene after a gallery edit. Remix a known quiet waterfall.
  const quiet = { ...defaults, realHeight: 30, realSurges: 0, surgeWidth: 1.7 }
  const { settings: calm } = randomScene(quiet, { ...shuffleDefaults, remix: true, currentIndex: 0, seed: 'calm' })
  assert.equal(calm.realSurges, 0)
  for (const key of shape) assert.equal(calm[key], quiet[key], key)
})
