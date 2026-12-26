import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/sim/settings'
      export * from './src/sim/random'
      export * from './src/sim/config'
      export * from './src/sim/modulation'
      export * from './src/sim/audio-design'
      export * from './src/sim/insert-design'
      export { scriptureWordsDefaults } from './src/sim/scripture-words'
      export * from './src/sim/sidechain'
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
  preset,
  presets,
  randomScene,
  previousTitles,
  validateSettings,
  lockGroups,
  recipes,
  shuffleDefaults,
  seedPrefix,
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
    'effectChains',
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

// If this fails, a new dial or choice draws a number and shifts all that follow. Put it in `fixed`
// in random.ts, or roll it last. The numbers are those of version 1.6.1.
test('a seed makes the scene it made in the version before', () => {
  const made = {
    calm: { sunBAzimuth: -11.3, interferePitch: 14.4, dyeStation: 20.5, shardX: -1.44, planetLight: 1.2, fov: 42 },
    wild: { region: 'Frozen moon', sky: 'Moonlight', glitter: 2020, bloomHue: 177, dyeStation: 33.3, laminarReach: 25, surgeBreak: .48, fallTwist: -94 },
  }
  for (const [how, wanted] of Object.entries(made)) {
    const { settings } = randomScene(defaults, { ...shuffleDefaults, seed: 'river', remix: true, currentIndex: 0, wild: how === 'wild' })
    assert.deepEqual(Object.fromEntries(Object.keys(wanted).map((key) => [key, settings[key]])), wanted, how)
  }
})

test('earlier seeds still start from their original scene when the six Waterway scenes join the catalog', () => {
  for (const [seed, name, flow] of [
    [0, 'Saturn · Between the Rings', 7.3],
    ['river', 'Nine Tons on the One', 16.7],
    ['Seattle', 'Black on Chrome', 10.8],
  ]) {
    const { index, settings } = randomScene(defaults, { ...shuffleDefaults, seed })
    assert.equal(presets[index].name, name)
    assert.equal(settings.flow, flow)
  }
})

test('1.14 seeds still reach all six Waterway scenes after earlier scenes leave the catalog', () => {
  const picks = ['000008z', '00001fh', '000002n', '000004o', '0000178', '000006c']
  const names = [
    'Check In at the Weir', 'Room With an Aqueduct', 'The Canal Goes Indoors',
    'Fluorescent Headwaters', 'Night Gate Seven', 'First Shift at the Baths',
  ]
  for (const [i, part] of picks.entries()) {
    const { index } = randomScene(defaults, { ...shuffleDefaults, seed: '1.14-' + part })
    assert.equal(presets[index].name, names[i])
  }
})

test('old seeds retain their positions within each recipe, including cross-category replacements', () => {
  // Each seed used to point to the named scene in the 1.14 catalog.
  const draws = [
    ['Any scene', '1.14-000000r', 'Lotus Engine'],
    ['Any scene', '1.14-000000v', 'White Ribbon'],
    ['Any scene', '1.14-0000010', 'Jade Cathedral'],
    ['Any scene', '1.14-0000011', 'Four Shades of Moss'],
    ['Any scene', '1.14-000001h', 'Alien Spring'],
    ['Any scene', '1.14-0000029', 'Three Against Two'],
    ['Any scene', '1.14-0000037', 'Last Flight Out'],
    ['Any scene', '1.14-000004d', 'Silver Nitrate'],
    ['Any scene', '1.14-000004l', 'Palette Thief'],
    ['Any scene', '1.14-0000056', 'Thundersnow'],
    ['Any scene', '1.14-000005w', 'Harvest of Cinders'],
    ['Any scene', '1.14-000006m', 'Fault Line'],
    ['Any scene', '1.14-000006r', 'Lissajous Falls'],
    ['Any scene', '1.14-000006t', 'Ruby Narrows'],
    ['Any scene', '1.14-000007b', 'Neon Negative'],
    ['Any scene', '1.14-000008t', 'Furnace of Stars'],
    ['Any scene', '1.14-00000ae', 'Bad Registration'],
    ['Any scene', '1.14-00000c0', 'The Gorge Breathes'],
    ['Any scene', '1.14-00000cp', 'Chain Reaction'],
    ['Any scene', '1.14-00000d0', 'Scarlet Flyway'],
    ['Any scene', '1.14-00000gy', 'Nix • Methane Sea'],
    ['Any scene', '1.14-00000ij', 'The Pale Choir'],
    ['Any scene', '1.14-00000nh', 'Sunken Keep'],
    ['Any scene', '1.14-00000tj', 'Night Watch'],
    ['Any scene', '1.14-000018i', 'Saddle of Stars'],
    ['Headwaters', '1.14-0000011', 'Scarlet Flyway'],
    ['Ice shelf', '1.14-000000z', 'Thundersnow'],
    ['Monsoon', '1.14-000000t', 'Thundersnow'],
    ['Lost temples', '1.14-0000004', 'Sunken Keep'],
    ['Orbital tide', '1.14-0000000', 'Saddle of Stars'],
    ['Print studio', '1.14-0000003', 'Jade Cathedral'],
    ['Neon rhythm', '1.14-0000000', 'Lissajous Falls'],
  ]
  for (const [recipe, seed, original] of draws) {
    const { index } = randomScene(defaults, { ...shuffleDefaults, recipe, seed })
    assert.equal(presets[index].name, previousTitles.get(original), original)
  }
})

test('fresh seeds and an unseeded shuffle draw directly from the remaining scenes', () => {
  const last = presets.length - 1
  for (const word of ['river', 'rain', 'stone', 'sky']) {
    const seed = seedPrefix + word
    const { index } = randomScene(defaults, { ...shuffleDefaults, seed })
    assert.equal(index, Math.floor(seeded(seed)() * presets.length))
  }
  const { index } = randomScene(defaults, shuffleDefaults, () => 0.99999)
  assert.equal(index, last)
  const remix = randomScene(preset(last), { ...shuffleDefaults, remix: true, currentIndex: last, seed: 'river' })
  assert.equal(remix.index, last)
})

test('bank lighting leaves the 1.11.1 sky and landscape draws in place', () => {
  const { settings } = randomScene(defaults, { ...shuffleDefaults, seed: 0 })
  assert.equal(settings.bankLightmap, 0)
  const kept = randomScene({ ...defaults, bankLightmap: 70 }, { ...shuffleDefaults, seed: 0, locks: ['Light & fire'] })
  assert.equal(kept.settings.bankLightmap, 70)
  assert.equal(settings.skyContrast, 1.17)
  assert.equal(settings.courseHeight, 1.08)
  assert.equal(settings.juliaX, -0.679)
})

test('older grove seeds keep their species after the Morel and sculpting controls are added', () => {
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

test('wild rolls every kind of surge, and a scene without surges rolls none', () => {
  const kinds = new Set(), shape = ['surgeKind', 'surgeWidth', 'surgeEdge', 'surgeTail', 'surgeBetween', 'surgeBreak', 'surgeSway']
  for (let i = 0; i < 160; i++) {
    const { settings: s } = randomScene(preset(0), { ...shuffleDefaults, wild: true, seed: `surge ${i}` })
    validateSettings(s)
    if (s.realSurges > 0 && s.realHeight > 6.4) kinds.add(s.surgeKind)
    else for (const key of shape) assert.equal(s[key], defaults[key], key)
  }
  assert.equal(kinds.size, 7)
  const { settings: calm } = randomScene(preset(0), { ...shuffleDefaults, wild: false, seed: 'calm' })
  for (const key of shape) assert.equal(calm[key], defaults[key], key)
})
