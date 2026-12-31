import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { ownElements } from './midi/shared-process.mjs'

const studio = createRequire(resolve('src/package.json'))
const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: "export * from '@waterfallmusic/sdk/constellation/bank'",
  },
  plugins: [{
    name: 'studio-exports',
    setup(builder) {
      builder.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({ path: studio.resolve(path) }))
    },
  }],
  bundle: true, write: false, platform: 'node', format: 'esm', banner: ownElements,
  footer: { js: '//# sourceURL=music-rack-codec.js' },
})
const { devices, fresh, ids, latestAttack, readRack, routed, ownerRole, outputChannel } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('every Constellation program restores all its dials in a separate silent slot', () => {
  assert.equal(ids.length, 66)
  for (const id of ids) {
    const spec = devices[id]
    const initial = fresh(id)
    assert.equal(initial.on, false, id)
    assert.equal(initial.source, 'Wf33', id)
    assert.equal(Object.keys(initial.patch).length, spec.dials.length, id)
    assert.ok(spec.presets.length, id)
    for (const { name, patch } of [{ name: 'Initial', patch: {} }, ...spec.presets]) {
      const rack = { [id]: { ...initial, patch: { ...initial.patch, ...patch } } }
      const wire = JSON.parse(JSON.stringify(rack))
      const copy = readRack(wire)
      assert.deepEqual(copy, wire, id + ' / ' + name)
      assert.notEqual(copy[id].patch, wire[id].patch)
      assert.notEqual(copy[id].destinations, wire[id].destinations)
      assert.deepEqual(routed(copy, 0), {})
    }
  }
})

test('ownership is supplied by the host and never accepted in a slot', () => {
  const counts = { autonomous: 0, modulator: 0 }
  for (const id of ids) {
    const spec = devices[id]
    const slot = fresh(id)
    const role = spec.midi ? undefined : spec.kind === 'modulator' ? 'modulator'
      : spec.kind === 'instrument' ? 'autonomous' : undefined
    if (role) counts[role]++
    assert.equal(ownerRole(id), role)
    for (const owner of [0, 1, 16, -1, 1.5, 17, '1', NaN, null, undefined])
      assert.throws(() => readRack({ [id]: { ...slot, owner } }), TypeError)
    // An older song can own a note instrument that has no channel yet.
    assert.equal(outputChannel(id, slot, 4), spec.kind === 'instrument' ? 4 : 0)
    if (!spec.midi) assert.throws(() => readRack({ [id]: { ...slot, channel: 5 } }))
  }
  assert.deepEqual(counts, { autonomous: 12, modulator: 17 })
  assert.equal(outputChannel('darwin', { ...fresh('darwin'), channel: 6 }, 4), 6)
})

test('old control fields and four-output saves upgrade without resetting edits or adding connections', () => {
  const cascade = fresh('cascade8')
  cascade.patch.cycle = 13
  delete cascade.patch.noteSource
  delete cascade.patch.noteFilter
  delete cascade.patch.velocityDepth
  const wet = fresh('wetheaven')
  wet.destinations = ['', 'foreverfalls/gain', '', '']
  const copy = readRack({ cascade8: cascade, wetheaven: wet })
  assert.deepEqual(copy.cascade8.patch, { ...fresh('cascade8').patch, cycle: 13 })
  assert.deepEqual(copy.wetheaven.destinations, [...wet.destinations, '', '', '', ''])
  assert.equal(wet.destinations.length, 4)
  delete cascade.patch.cycle
  assert.throws(() => readRack({ cascade8: cascade }))
})

test('rack input rejects unknown data, hidden getters, invalid channels and unsafe returns', () => {
  assert.equal(readRack(null), null)
  assert.deepEqual(readRack({}), {})
  assert.throws(() => fresh('constructor'))
  const slot = { ...fresh('darwin'), level: 0, rhythm: 0 }
  for (const channel of [0, 1, 16]) {
    const rack = { darwin: { ...slot, channel } }
    assert.deepEqual(readRack(rack), rack)
  }
  for (const edit of [
    { channel: -1 }, { channel: 17 }, { channel: 1.5 }, { channel: undefined }, { rhythm: 6 },
    { source: 'Grains' }, { source: 'Master' }, { level: NaN }, { on: 1 }, { device: 'darwin' },
    { patch: { ...slot.patch, extra: 2 } }, { destinations: Array(4) },
  ]) assert.throws(() => readRack({ darwin: { ...slot, ...edit } }))
  for (const bad of [
    [], new Map(), { constructor: slot }, { ['__proto__']: slot },
    { millwheel: { ...fresh('millwheel'), channel: 1 } },
  ]) assert.throws(() => readRack(bad))
  const fine = fresh('foreverfalls')
  for (const changes of [{ gain: 5.01 }, { rate: -21 }, { pitch: 60.5 }, { rate: NaN }]) {
    const patch = { ...fine.patch, ...changes }
    assert.throws(() => readRack({ foreverfalls: { ...fine, patch } }))
  }
  let touched = false
  for (const field of ['slot', 'level', 'output', 'patch']) {
    const rack = { darwin: fresh('darwin') }
    const [object, key] = {
      slot: [rack, 'darwin'], level: [rack.darwin, 'level'], output: [rack.darwin.destinations, 0],
      patch: [rack.darwin.patch, Object.keys(rack.darwin.patch)[0]],
    }[field]
    Object.defineProperty(object, key, { enumerable: true, get() { touched = true; return 0 } })
    assert.throws(() => readRack(rack))
  }
  assert.equal(touched, false)
})

test('only a modulation output can own a destination and an absent trigger preserves fine edits', () => {
  const receiver = fresh('foreverfalls')
  receiver.on = true
  receiver.patch.gain = 0.815
  const sender = fresh('cascade8')
  sender.on = true
  sender.channel = 16
  sender.patch.noteSource = 1
  sender.destinations[0] = 'foreverfalls/gain'
  const rack = readRack({ foreverfalls: receiver, cascade8: sender })
  const grid = { length: 16, channels: new Map([[1, [{ note: 60, velocity: 90, at: 1.5 }]]]) }
  assert.equal(routed(rack, 2, undefined, grid).foreverfalls.gain, 0.815)
  assert.equal(latestAttack(grid, 1, 1), undefined)
  assert.equal(latestAttack(grid, 1, 17).at, 1.5)
  assert.equal(latestAttack(grid, 1, 18).at, 17.5)
  assert.equal(latestAttack(grid, 1, 18, 61), undefined)
  // The lap before had other notes: none at all, or one of its own.
  assert.equal(latestAttack({ ...grid, before: new Map() }, 1, 17), undefined)
  const older = new Map([[1, [{ at: 9, note: 60, velocity: 90, struck: 90 }]]])
  assert.equal(latestAttack({ ...grid, before: older }, 1, 17).at, 9)
  assert.equal(latestAttack({ ...grid, channels: new Map(), before: older }, 1, 17).at, 9)
  assert.equal(latestAttack({ ...grid, before: older }, 1, 18).at, 17.5)
  const other = fresh('wetheaven')
  other.destinations[0] = 'foreverfalls/gain'
  assert.throws(() => readRack({ ...rack, wetheaven: other }))
  sender.destinations[1] = 'foreverfalls/gain'
  assert.throws(() => readRack({ cascade8: sender }))
  receiver.destinations[0] = 'foreverfalls/gain'
  assert.throws(() => readRack({ foreverfalls: receiver }))
  other.destinations[0] = 'unknown/device'
  assert.throws(() => readRack({ wetheaven: other }))
  assert.equal(rack.cascade8.destinations[1], '')
})
