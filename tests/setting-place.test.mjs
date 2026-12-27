import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { appFor, settingPlace } from './src/ui/setting-place'
      export { settingEntry } from './src/ui/setting-entry'
      export { JumpLine } from './src/ui/jump-line'
      export { pathFor } from './src/ui/paths'
      export { otherLocations, settingLocations } from './src/ui/setting-locations'
      export { instruments } from './src/ui/instrument-catalog'
      export { mixerAddress } from './src/ui/mixer-address'
      export { legacyColorKey } from './src/sim/material-edits'
      export { isField } from './src/ui/catalog'
      export { defaults } from './src/sim/settings'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.webp': 'dataurl' },
  platform: 'node',
  bundle: true,
  format: 'esm',
  write: false,
  target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const keys = Object.keys(m.defaults).filter((key) => m.isField(key) && !m.legacyColorKey(key))

// The locations are generated from the controls each window draws. A setting
// that is missing there has nothing for a jump to show.
const drawn = new Map(keys.map((key) => [key, [...(m.otherLocations[key] ?? [])]]))
for (const [path, list] of Object.entries(m.settingLocations)) for (const key of list.split(' ')) drawn.get(key)?.push(path)

test('every setting has a control in the window a jump opens', () => {
  const windows = {
    apps: ({ name }) => [`Apps › ${name}`],
    color: () => ['Color'],
    input: () => ['Input'],
    macros: () => ['Macros'],
    mix: () => ['A/B'],
    explorer: () => ['Fluid', 'World', 'Motion', 'Render'],
  }
  const lost = keys.filter((key) => {
    const place = m.settingPlace(key)
    // The mixer builds its strips and effects from the same address.
    if (place.window === 'mixer') return !m.mixerAddress(key)
    // K0LORS mirrors the flame tints, which Campfire owns.
    if (/^tintFire/.test(key)) return place.app !== 'campfire'
    const roots = windows[place.window](place)
    return !drawn.get(key).some((path) => roots.some((root) => path === root || path.startsWith(`${root} › `)))
  })
  assert.deepEqual(lost, [], 'give these a control, or correct their owner. Then run npm run play -- --test --interface --write-paths')
  assert.ok(keys.length > 8000, `${keys.length} settings`)
})

test('the optics dials open UNDERWATER and shared camera controls still have their original window', () => {
  for (const key of m.instruments.underwater.keys) {
    assert.equal(m.appFor(key), 'underwater', key)
    assert.ok(drawn.get(key).includes('Apps › UNDERWATER'), key)
  }
  for (const key of ['diveHeight', 'diveBubbles']) {
    assert.equal(m.appFor(key), 'grip', key)
    assert.ok(drawn.get(key).includes('Apps › UNDERWATER'), key)
    assert.ok(drawn.get(key).includes('Apps › GR1PH4ND'), key)
  }
})

test('the material, timing and outlet controls all reach DEBRIS', () => {
  for (const key of [...m.instruments.debris.keys, 'debrisRate']) {
    assert.equal(m.appFor(key), 'debris', key)
    assert.ok(drawn.get(key).includes('Apps › DEBRIS'), key)
  }
})

test('an app that only borrows a control still opens for it, after the owner', () => {
  assert.deepEqual(m.settingPlace('pourX'), { window: 'apps', name: 'Pour', app: 'pour' })
  assert.equal(m.appFor('flow'), 'designer')
  assert.equal(m.settingPlace('bankStart').window, 'explorer')
  assert.equal(m.settingPlace('whirlSpeed').app, 'hydro')
  assert.equal(m.settingPlace('rasterLines', { ...m.defaults, filter: 'CRT' }).app, 'philter')
})

test('a jump that waits for its window gives way to a later one', async () => {
  const line = new m.JumpLine()
  const done = []
  const gates = {}
  const jump = (place, name) => line.run(place, async (current) => {
    await new Promise((open) => (gates[name] = open))
    done.push(`${name} ${current() ? 'lands' : 'gives way'}`)
  })
  const slow = jump('designer', 'slow')
  const quick = jump('explorer', 'quick')
  gates.quick()
  await quick
  // Back to the first window while it still loads. It waits its turn.
  const again = jump('designer', 'again')
  assert.equal(gates.again, undefined)
  gates.slow()
  await slow
  await new Promise(setImmediate)
  gates.again()
  await again
  assert.deepEqual(done, ['quick lands', 'slow gives way', 'again lands'])
})

test('a window that is closed while it loads opens again at once', async () => {
  const line = new m.JumpLine()
  const done = []
  let open
  const slow = line.run('orrery', async (current) => {
    await new Promise((ready) => { open = ready })
    done.push(current())
  })
  line.leave('orrery')
  const again = line.run('orrery', async () => { done.push('opens') })
  const other = line.run('mixer', async () => { done.push('mixer') })
  assert.deepEqual(done, ['opens', 'mixer'])
  open()
  await Promise.all([slow, again, other])
  assert.deepEqual(done, ['opens', 'mixer', false], 'the first one gives way')
})

test('the button names the app that opens in this scene', () => {
  const crt = { ...m.defaults, filter: 'CRT', look: 'Ultra photorealistic' }
  assert.equal(m.pathFor('rasterLines'), 'Apps › Textures')
  assert.equal(m.pathFor('rasterLines', crt), 'Apps › PHiLTER')
  assert.equal(m.settingPlace('rasterLines', crt).name, 'PHiLTER')
})

test('a setting that an app takes over leads to the switch in that app', () => {
  const works = { ...m.defaults, worksEnabled: true, fallDirection: 1, hardFloor: false }
  const roof = { ...m.defaults, region: 'Power station', citySluice: 0, cityBasin: 0, machineCut: 0, hallBypass: false, hallBays: 3 }
  const waterline = ['floodEnabled', 'floodBase', 'floodPulse', 'floodPeriod', 'floodHold']
  const crew = ['roofWorkers', 'roofInterval']
  for (const [keys, scene, focus, app] of [
    [waterline, works, 'worksEnabled', 'headworks'],
    [crew, { ...roof, resortEnabled: true }, 'resortEnabled', 'resort'],
    [crew, { ...roof, resortEnabled: false, hallCut: 50 }, 'hallCut', 'hall'],
  ]) for (const key of keys) {
    assert.equal(m.settingEntry(key, scene).focus, focus, key)
    assert.equal(m.settingPlace(key, scene).app, app, key)
  }
  // Flood Memory has these itself, or the gate is off. Only Explorer has
  // the hard floor.
  assert.equal(m.settingPlace('floodSoak', works).app, 'flood')
  assert.equal(m.settingPlace('floodBase', { ...works, hardFloor: true }).window, 'explorer')
  assert.equal(m.settingPlace('floodBase', { ...works, worksEnabled: false }).app, 'flood')
  assert.equal(m.settingPlace('sugar', { ...m.defaults, liquid: 'Water' }).window, 'explorer')
})

test('insert search paths use the names printed on Add effect across channels, returns and Master', () => {
  const cases = {
    audioFxWf33WarmModel: 'AUDIOWARMER', audioFxTapeBWarmModel: 'AUDIOWARMER',
    audioFxMasterWarmModel: 'AUDIOWARMER', audioFxWf33ConverterBits: 'Bitcrusher',
    audioFxFallsPrismMix: 'Spectral delay', audioFxTapeATrailWidth: 'Stereo trails',
    audioFxTapeBDottedMix: 'Dotted echo', audioFxMasterPeakCeiling: 'Peak limiter',
    audioFxFallsBurnMix: 'Overdrive', audioFxMasterFlightPattern: 'TURBULENCE',
    audioFxFallsConverterBits: 'Bitcrusher', audioConverterBits: 'Bitcrusher',
  }
  for (const [key, label] of Object.entries(cases)) {
    const path = m.pathFor(key)
    assert.equal(path.split(' › ').at(-1), label, key)
    assert.ok(drawn.get(key).includes(path), path)
  }
})
