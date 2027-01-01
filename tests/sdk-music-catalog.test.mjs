import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { policy } from '../build/sdk-check.mjs'
import { MusicDocuments, MusicProject, MusicTransport, addDevice } from './midi/workstation.mjs'

// Keep this list independent of the bank. Replacing a missing device with a new
// one must fail even if the total count and the number of faces stay the same.
const catalog = {
  instrument: {
    beaconrock: 'Beacon Rock Radio',
    chopmarina: 'Chop Suey Marina',
    cinderpool: 'Cinder Pool Social Club',
    confluence: 'Confluence',
    facets: 'Faucet Facets',
    floodbell: 'Ding Dong Dam',
    fogparlor: 'Fog Parlor',
    foreverfalls: 'Falls Forever',
    glaciermill: 'Glacier Mill 77',
    glasslake: 'Lake-O-Phone',
    gritmill: 'Grit Mill Deluxe',
    looptavern: 'Loop Tavern',
    mouthriver: 'Gurgle Choir',
    murmur: 'Murmuration',
    notemotelbox: 'Note Water Motel Mini',
    ripplewell: 'Ripple Well',
    slatequarry: 'Bedrock Beat Co.',
    sluicebox: 'Sluicebox Arithmetic',
    stackshack: 'Stack Shack',
    tinharp: 'Tin Harp Springs',
    trailglass: 'Trail Glass',
    undertide: 'Undertide',
    watershed: 'Watershed',
    windover: 'Breezy Boardwalk',
  },
  effect: {
    bentreed: 'Bent Reed Saloon',
    bloomtap: 'Bloomtap',
    cavern: 'Cavern Clubhouse',
    chophouse: 'Chop House Special',
    ferry: 'Ferry-Go-Round',
    fourotters: 'Otter Space',
    frosthold: 'Frosthold',
    highmist: 'High Mist Inn',
    icesieve: 'Ice Sieve Fizz',
    mangrove: 'Mangrove Jamboree',
    millwheel: 'Millwheel Meltdown',
    opalfall: 'Opal Falls Arcade',
    prismist: 'Prismist',
    shoal: 'Shoal Patrol',
    rifflelive: 'Riffle',
    sluice: 'Sluice',
    spillway: 'Spillway Drive-In',
    sprayglass: 'Spray Glass Disco',
    threeweirs: 'Three Weirs Circus',
    wildrice: 'Wild Rice Cooker',
  },
  modulator: {
    bendbank: 'Bendbank',
    cairn: 'Cairn',
    cascade8: 'Cascade Eight',
    compassrose: 'Compass Rose Royale',
    eddyfield: 'Eddy Spaghetti',
    fourshores: 'Four Shores Resort',
    gyre: 'Gyre',
    headwater: 'Headwater Hi-Fi',
    knobcreek: 'Knob Creek Relay',
    loadeddice: 'Lucky Spill',
    longrapids: 'Rapids Stretch-O-Matic',
    manymouths: 'Many Mouths Diner',
    sounding: 'Sounding Line Bait Co.',
    spawning: 'Spawning Pool',
    spincycle: 'Spin Cycle Observatory',
    tracefossil: 'Fossil Record Co.',
    wavebuoys: 'Buoy Band',
    wetheaven: 'Stairway to Wet Heaven',
  },
}
const expected = Object.values(catalog).flatMap(group => Object.keys(group)).sort()
const pluggo = {
  806: 'glasslake', 807: 'floodbell', 814: 'windover', 815: 'mouthriver',
  818: 'threeweirs', 823: 'fourotters', 824: 'wildrice', 825: 'millwheel', 826: 'bentreed',
  831: 'eddyfield', 835: 'loadeddice', 836: 'sounding', 871: 'foreverfalls',
}

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/waterfall-core/sdk'), manifest('packages/waterfall-core/src'))
const alias = Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)]))
async function bundle(contents) {
  const { metafile, outputFiles } = await build({
    stdin: { contents, resolveDir: resolve('packages/waterfall-core/music') },
    alias, bundle: true, write: false, metafile: true, platform: 'node', format: 'esm',
    loader: { '.css': 'text', '.svg': 'text' },
  })
  const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
  return { api, inputs: Object.keys(metafile.inputs) }
}

const { api: bank, inputs } = await bundle(`
  export { ids, devices, fresh, destinations } from '@waterfallmusic/sdk/constellation/bank'
  export { deviceProgram } from '@waterfallmusic/sdk/constellation/parameters'
`)

test('the 62 Music devices have matching package exports, independent faces and unique titles', async () => {
  const { api: { faces, deviceBank, generators } } = await bundle(`
    export { faces } from '@waterfallmusic/sdk/constellation/faces/bank'
    export { deviceBank } from '@waterfallmusic/sdk/devices/bank'
    export { generators } from '@waterfallmusic/sdk/generators/bank'
  `)
  assert.equal(new Set(expected).size, 62)
  assert.deepEqual([...bank.ids].sort(), expected)
  assert.deepEqual(Object.keys(bank.devices).sort(), expected)
  assert.deepEqual(Object.keys(faces).sort(), expected)
  assert.equal(new Set(Object.values(faces)).size, expected.length)
  const music = manifest('packages/waterfall-core/music')
  const titles = new Set([...deviceBank.values(), ...Object.values(generators)].map(d => d.title.toLowerCase()))
  assert.deepEqual(expected.filter(id => deviceBank.has(id)), ['millwheel'])
  assert.equal(deviceBank.get('millwheel').title, 'Millwheel')
  assert.equal(deviceBank.get('millwheel').kind, 'generator')
  assert.deepEqual(expected.filter(id => Object.hasOwn(generators, id)), [])
  for (const id of ['rainradar', 'junglegym']) {
    assert.equal(generators[id].sharedFace, id)
    assert.throws(() => bank.fresh(id + 'box'), /Unknown Constellation device/)
    assert.ok(![...bank.destinations.keys()].some(key => key.startsWith(id + 'box/')))
  }
  for (const id of ['darwin', 'eightings', 'foldwater']) {
    assert.throws(() => bank.fresh(id), /Unknown Constellation device/)
    assert.ok(![...bank.destinations.keys()].some(key => key.startsWith(id + '/')))
    for (const path of [id, 'faces/' + id]) assert.ok(!music.exports['./constellation/' + path])
  }
  for (const [kind, group] of Object.entries(catalog)) {
    for (const [id, title] of Object.entries(group)) {
      const spec = bank.devices[id]
      assert.deepEqual([spec.id, spec.title, spec.kind], [id, title, kind])
      assert.equal(titles.has(title.toLowerCase()), false, title)
      titles.add(title.toLowerCase())
      assert.equal(typeof spec[kind === 'modulator' ? 'modulate' : 'create'], 'function', id)
      assert.equal(typeof faces[id], 'function', id)
      const module = id === 'notemotelbox' ? 'notemotel' : id
      for (const path of [module, 'faces/' + module]) {
        const file = music.exports['./constellation/' + path]
        assert.equal(file, './waterfallmusic/constellation/' + path + '.ts', id)
        assert.ok(music.files.includes(file.slice(2)), file)
      }
    }
  }
})

test('Constellation and the simulator keep separate registries, settings and insert choices', async () => {
  for (const path of inputs) {
    assert.doesNotMatch(path, /(?:\/faces\/|src\/ui\/|src\/sim\/(?:settings|device-routes)\.ts|node_modules\/lit)/)
  }
  const { api: sim, inputs: simInputs } = await bundle(`
    export { launcherApps } from '@waterfallsim/studio/ui/apps'
    export { defaults, controls } from '@waterfallsim/studio/scene/settings'
    export { channelIds } from '@waterfallsim/studio/scene/insert-design'
    export { availableEffects, readEffectChains } from '@waterfallsim/studio/scene/effect-chains'
  `)
  for (const path of simInputs) assert.doesNotMatch(path, /packages\/waterfall-core\/music\/|@waterfallmusic\/|\/constellation\//)
  for (const registry of [sim.defaults, sim.controls]) assert.ok(!Object.hasOwn(registry, 'constellation'))
  const apps = new Set(sim.launcherApps.map(app => app.id))
  const inserts = new Set(['Master', ...sim.channelIds].flatMap(sim.availableEffects).map(s => s.toLowerCase()))
  for (const id of expected) {
    assert.ok(!apps.has(id) && !apps.has('constellation-' + id), id)
    assert.ok(!inserts.has(id) && !inserts.has(bank.devices[id].title.toLowerCase()), id)
    assert.throws(() => sim.readEffectChains({ Master: [id] }), /Invalid effect order/, id)
  }
})

test('factory programs start from the dial defaults and expose only eligible modulation targets', () => {
  const targets = []
  for (const id of expected) {
    const spec = bank.devices[id]
    const slot = bank.fresh(id)
    assert.equal(slot.on, false, id)
    assert.ok(spec.dials.length && spec.presets.length, id)
    assert.deepEqual(Object.keys(slot.patch).sort(), spec.dials.map(d => d.key).sort(), id)
    if (spec.kind === 'effect') assert.equal(slot.destinations, undefined, id)
    else assert.equal(slot.destinations.length, spec.outputs ?? 4, id)
    for (const dial of spec.dials) {
      assert.equal(slot.patch[dial.key], dial.value, id + '/' + dial.key)
      const key = id + '/' + dial.key
      assert.ok([dial.min, dial.max, dial.step, dial.value].every(Number.isFinite), key)
      assert.ok(dial.step > 0 && dial.value >= dial.min && dial.value <= dial.max, key)
      if (dial.choices || dial.actionOnly || dial.min === dial.max) continue
      if ((spec.kind === 'modulator' || dial.hidden) && !spec.routable?.includes(dial.key)) continue
      targets.push(key)
      const target = bank.destinations.get(key)
      assert.equal(target?.id, id, key)
      assert.equal(target.dial, dial, key)
    }
    for (const [index, preset] of spec.presets.entries()) {
      assert.ok(preset.name.trim(), id)
      const patch = bank.deviceProgram(spec, index)
      assert.deepEqual(patch, { ...slot.patch, ...preset.patch }, id + ' ' + preset.name)
      assert.notEqual(patch, preset.patch)
    }
    assert.deepEqual(bank.fresh(id), slot, id)
  }
  assert.deepEqual([...bank.destinations.keys()].sort(), targets.sort())
})

function desk(t) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => {
    transport.close()
    project.close()
  })
  return new MusicDocuments(project, transport)
}

test('all 13 Pluggo ports survive song exchange alongside the original Millwheel generator', t => {
  const source = desk(t)
  const target = desk(t)
  const sequence = source.project.sequence
  for (let i = 0; i < 4; i++) source.project.addMidiTrack()
  sequence.editChain(4, { add: 'millwheel' })
  sequence.editChain(4, { configure: 'millwheel', patch: { steps: 7, division: 1 } })
  const original = sequence.chain(4)
  assert.equal(original.patches.millwheel.steps, 7)
  const before = source.save()
  const rack = {}
  for (const [pr, id] of Object.entries(pluggo)) {
    assert.ok(bank.ids.includes(id), '#' + pr + ' ' + id)
    addDevice(source.project, 1, 'constellation:' + id)
    const slot = structuredClone(source.project.constellation[id])
    rack[id] = { ...slot, on: true, level: Number(pr) % 100 }
  }
  assert.equal(Object.keys(rack).length, 13)
  Object.assign(rack.millwheel.patch, { length: 11, division: 12, cut0: 357 })
  source.project.setConstellation(rack)
  const saved = source.save()
  const song = JSON.parse(saved)
  assert.deepEqual(song.constellation, JSON.parse(JSON.stringify(rack)))
  assert.deepEqual(song.chains[3], original)
  assert.ok(!Object.hasOwn(song.settings, 'constellation'))
  target.load(saved)
  assert.deepEqual(target.project.constellation, rack)
  assert.deepEqual(target.project.sequence.chain(4), original)
  target.project.sequence.editChain(4, { configure: 'millwheel', patch: { steps: 21 } })
  assert.equal(target.project.constellation.millwheel.patch.length, 11)
  assert.deepEqual(source.project.sequence.chain(4), original)
  target.load(before)
  assert.deepEqual(target.project.constellation, {})
  target.revert()
  assert.equal(target.project.sequence.chain(4).patches.millwheel.steps, 21)
  assert.deepEqual(target.project.constellation, rack)
  const intact = target.save()
  for (const swap of [
    data => { data.chains[3].patches.millwheel = data.constellation.millwheel.patch },
    data => { data.constellation.millwheel.patch = data.chains[3].patches.millwheel },
  ]) {
    const bad = JSON.parse(saved)
    swap(bad)
    assert.throws(() => target.load(JSON.stringify(bad)))
    assert.equal(target.save(), intact)
  }
})
