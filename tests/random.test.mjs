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
  // A seed can pick a different scene after a gallery edit. Remix a known quiet waterfall.
  const quiet = { ...defaults, realHeight: 30, realSurges: 0, surgeWidth: 1.7 }
  const { settings: calm } = randomScene(quiet, { ...shuffleDefaults, remix: true, currentIndex: 0, seed: 'calm' })
  assert.equal(calm.realSurges, 0)
  for (const key of shape) assert.equal(calm[key], quiet[key], key)
})
