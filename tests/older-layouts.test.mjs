import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './src/ui/older-layouts'
      export { SpectraDisplay } from './src/ui/spectra-display'
      export { views } from './src/ui/spectra-plot'
      export { destination, route } from './src/sim/waterway'
      export { defaults } from './src/sim/settings'
      export { validateSettings } from './src/sim/config'
    `,
  },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', loader: { '.css': 'text' },
})
const { waterwayLayouts, meterLayouts, olderPicker, SpectraDisplay, views, destination, route, defaults, validateSettings } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const store = files => () => ({
  getItem: key => files[key] ?? null,
  setItem() { assert.fail('older layouts stay as they are') },
})
const waterway = 'cascade.waterways.v1', styles = 'waterfallsim.app-presets.v1.waterway', meters = 'waterfallsim.meters.v1'

test('an old Waterway layout restores its channel, entrance and place', () => {
  const layouts = [
    { source: 'Aqueduct', entry: 'Roman arch', destination: 'Flooded ruins' },
    { source: 'Match', entry: 'Match', destination: 'Gorge' },
    { source: 'Hidden', entry: 'Steel floodgate', destination: 'Industrial basin' },
    { source: 'Tiled canal', entry: 'Infinity edge', destination: 'Riveria', fit: 'banks' },
    { source: 'Match', entry: 'Open air', destination: 'Liminal Spaces', fit: 'room' },
    { source: 'Match', entry: 'Match', destination: 'Lake' },
    { source: 'Underground river', entry: 'Round tunnel', destination: 'Cavern' },
  ]
  const found = waterwayLayouts(store({ [waterway]: JSON.stringify(layouts.map((route, i) => ({ name: 'Layout ' + i, route }))) }))
  assert.equal(found.length, layouts.length)
  assert.equal(found[0].name, 'Layout 0 · Flooded ruins')
  const land = validateSettings({ ...defaults, region: 'Open highlands' })
  for (const [i, wanted] of layouts.entries()) {
    const scene = validateSettings({ ...land, ...found[i].data(land) })
    assert.equal(destination(scene), wanted.destination)
    assert.equal(route(scene).source, wanted.source)
    assert.equal(route(scene).entry, wanted.entry)
  }
})

test('damaged Waterway data hides only itself, and a preset changes nothing but its styles', () => {
  const patch = { waterwaySource: 'Aqueduct', waterwayEntry: 'Roman arch' }
  const presets = JSON.stringify([
    null, { name: 'Invalid', data: { patch: { waterwaySource: 'Hidden' } } },
    { name: 'Too much', data: { patch: { ...patch, resortEnabled: false } } },
    { name: 'Aqueduct', data: { patch } }, { name: 'Entrance', data: { patch: { waterwayEntry: 'Open air' } } },
  ])
  const rows = [null, { name: 'Gate' }, { name: 'Odd', route: { source: 'Moat', entry: 'Match', destination: 'Gorge' } },
    { name: 'Gate', route: { source: 'Hidden', entry: 'Steel floodgate', destination: 'Gorge' } }]
  const both = waterwayLayouts(store({ [waterway]: JSON.stringify(rows), [styles]: presets }))
  assert.deepEqual(both.map(item => item.name), ['Gate · Gorge', 'Aqueduct · Preset', 'Entrance · Preset'])
  assert.deepEqual(both.slice(1).map(item => item.data(defaults)), [patch, { waterwayEntry: 'Open air' }])
  assert.equal(waterwayLayouts(store({ [waterway]: 'corrupt', [styles]: presets })).length, 2)
  assert.deepEqual(waterwayLayouts(() => { throw Error('storage is blocked') }), [])
})

test('each panel of an old Meters layout opens its view with dials in range', () => {
  const saved = {
    Desk: { visible: ['Levels', 'RMS values', 'Goniometer', 'LU values', 'Unknown'], span: 71, luSpan: 40, hold: 9, seconds: 45,
      zoom: 2.33, fade: 4, brightness: 86 },
    Tape: { visible: ['History'], span: 'wide', seconds: 100 },
    Bare: {},
  }
  const found = meterLayouts(store({ [meters]: JSON.stringify({ saved, favorites: ['Desk'], start: 'Desk' }) }))
  assert.deepEqual(found.map(item => item.name), [
    'Desk · Levels', 'Desk · Stereo field', 'Desk · Loudness', 'Tape · Level history',
    'Bare · Levels', 'Bare · Stereo field', 'Bare · Loudness',
  ])
  for (const { data } of found) assert.ok(Object.hasOwn(views, data.view))
  const dials = data => {
    const display = new SpectraDisplay()
    display.recall(data.display)
    return display.values
  }
  const desk = dials(found[0].data)
  assert.deepEqual([desk.levels, desk.peaks, desk.duration, desk.zoom, desk.trail, desk.light], [72, 5, 45, 2.3, 1.5, 100])
  assert.equal(dials(found[2].data).levels, 42)
  assert.equal(dials(found[3].data).history, 12)
  assert.deepEqual(dials(found[4].data), new SpectraDisplay().values)
  for (const raw of ['corrupt', '[]', '{"saved":[1]}', '{"saved":{"A":null}}'])
    assert.ok(meterLayouts(store({ [meters]: raw })).length <= 3)
})

test('the list is absent without old layouts and can recall one twice', () => {
  const picked = []
  assert.equal(typeof olderPicker('Meters', '', [], () => {}), 'symbol')
  const { values } = olderPicker('Meters', '', [{ name: 'A', data: 1 }, { name: 'B', data: 2 }], data => picked.push(data))
  const change = values.find(value => typeof value === 'function')
  for (let i = 0; i < 2; i++) {
    const currentTarget = { selectedIndex: 2 }
    change({ currentTarget })
    assert.equal(currentTarget.selectedIndex, 0)
  }
  change({ currentTarget: { selectedIndex: 0 } })
  assert.deepEqual(picked, [2, 2])
})
