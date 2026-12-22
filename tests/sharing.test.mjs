import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { deflateSync } from 'node:zlib'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { pasteSize } from './src/ui/snapshot'
      export { beginCopy } from './src/ui/clipboard'
      export { looks, preset } from './src/sim/settings'
      export { validateSettings, restoreScene } from './src/sim/config'
      export { readShare, readTour, shareURL } from './src/sim/share'
      export { Crossfader } from './src/sim/crossfader'
      export { CameraRig } from './src/sim/camera'
      export { Simulation } from './src/sim/dynamics'
      export { modulate } from './src/sim/modulation'
      export { deviceKeys, eqFields, channelIds } from './src/sim/insert-design'
      export { eqPlan } from './src/sim/equalizer'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary' },
  bundle: true,
  target: 'es2022',
  write: false,
  platform: 'node',
  format: 'esm',
})
const {
  pasteSize, beginCopy, looks, preset, validateSettings, readShare, readTour, Crossfader,
  restoreScene, shareURL, CameraRig, Simulation, modulate, deviceKeys, eqFields, channelIds, eqPlan,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

// Reconstruct the historical wire formats from a fixed, sparse v1 file.
// No current serializer or generated settings table supplies the input.
const wire = (kind, data) => '#' + kind + '=1.' + deflateSync(JSON.stringify(data)).toString('base64url')

test('pre-insert file, link, A/B and tour keep the old mix and automate the same EQ bands', async () => {
  const file = await readFile('tests/fixtures/mix-v1.json', 'utf8')
  const { preset: name, settings, camera } = JSON.parse(file)
  const patch = Object.fromEntries(Object.entries(settings).filter(([key]) =>
    key.startsWith('audio') || ['routes', 'routeAmounts', 'chainLanes'].includes(key)))
  const tuple = [name, patch, camera, 7, 6, 12, true]
  const mix = {
    a: { preset: name, patch }, b: { preset: name, patch: { audioMixFallsBass: -11.5 } },
    position: 0.25, swapped: false, mode: 'Soft morph', shape: {}, seconds: 4, loop: false,
  }
  const linked = await readShare(wire('scene', tuple))
  const paired = await readShare(wire('scene', [...tuple, mix]))
  const tour = await readTour(wire('tour', {
    name: 'Older mix', loop: true, cues: [{ scene: name, hold: 8, mode: 'Cut', in: 1, out: 1, patch }],
  }))
  function check(s) {
    for (const [key, value] of Object.entries(patch)) assert.deepEqual(s[key], value, key)
    for (const voice of ['Steel', 'Didgeridoo', 'Spirit', 'Tekher', 'Rainmaker', 'Sankyoku', 'PanFord'])
      assert.equal(s['audio' + voice], 0, voice)
    for (const id of channelIds) {
      assert.equal(s['audioFx' + id + 'GlueMix'], 0, id)
      if (id !== 'TapeA' && id !== 'TapeB') assert.equal(s['audioFx' + id + 'TapeBypass'], 1, id)
    }
    const plan = (id) => eqPlan('audio', Object.fromEntries(eqFields.map(k => [k, s[deviceKeys(id)[k]]])))
    const falls = plan('Falls')
    assert.equal(falls.wet, 1)
    assert.equal(falls.mode, 0)
    assert.deepEqual(falls.lanes[0].filters.map(({ type, hz, gain }) => [type, hz, gain]), [
      ['lowshelf', 170, 4.5], ['peaking', 1147, -7.5], ['highshelf', 6200, 2.25],
    ])
    assert.equal(falls.lanes[0].filters[1].q, 1.25)
    assert.equal(plan('Field').wet, 0)
    assert.equal(plan('TapeB').lanes[0].filters[0].gain, 8)
    // A half-strength key on lane 2 moves bass by -40% × 0.5 × 36 dB.
    const frame = modulate(s, 0, { value: 0, lane: (id) => id === 2 ? 0.5 : 0 })
    assert.ok(Math.abs(frame.audioMixFallsBass + 2.7) < 1e-6)
  }
  const saved = new URL(await shareURL(file, 'https://example.org/')).hash
  for (const json of [file, linked, paired, await readShare(saved)]) {
    const rig = new CameraRig(), sim = new Simulation()
    check(restoreScene(json, rig, sim).settings)
    assert.deepEqual(rig.target.toArray(), [1, 2, -1])
    assert.deepEqual([sim.time, sim.signalTime, sim.riverTravel, sim.paused], [7, 6, 12, true])
  }
  check(tour.cues[0].settings)
  const restored = Crossfader.restore(JSON.parse(paired).crossfader)
  check(restored.slot('A').settings)
  assert.equal(restored.slot('B').settings.audioMixFallsBass, -11.5)
})

test('invalid insert settings fail in every compressed patch, including an inactive B slot', async () => {
  const name = 'Hidden Sanctuary'
  const { camera } = JSON.parse(await readFile('tests/fixtures/mix-v1.json', 'utf8'))
  const tuple = [name, {}, camera, 0, 0, 0, false]
  for (const patch of [
    { audioFxFallsGlueSource: 1.25 }, { audioFxTapeAGlueMix: 100.5 },
    { audioFxUnknownEqCGain: 4 }, { routes: { audioFxBirdsGlueMix: 32 } },
  ]) {
    await assert.rejects(readShare(wire('scene', [name, patch, ...tuple.slice(2)])))
    const mix = {
      a: { preset: name, patch: {} }, b: { preset: name, patch },
      position: 0, swapped: false, mode: 'Soft morph', shape: {}, seconds: 4, loop: false,
    }
    await assert.rejects(readShare(wire('scene', [...tuple, mix])))
    await assert.rejects(readTour(wire('tour', {
      name: 'Broken mix', loop: true, cues: [{ scene: name, hold: 8, mode: 'Cut', in: 1, out: 1, patch }],
    })))
  }
})

test('chat copies keep small images pixel exact and bound widescreen, square and portrait images', () => {
  for (const [w, h] of [
    [1, 1],
    [640, 480],
    [1920, 1080],
    [1080, 1920],
    [924, 453],
  ])
    assert.deepEqual(pasteSize(w, h), { width: w, height: h })
  for (const [w, h] of [
    [3840, 2160],
    [2160, 3840],
    [16384, 16384],
    [15360, 8640],
    [15360, 10],
    [150, 14300],
    [3440, 1440],
  ]) {
    const { width, height } = pasteSize(w, h)
    assert.ok(width > 0 && height > 0 && width <= 4096 && height <= 4096)
    assert.ok(width * height <= 1920 * 1080)
    assert.ok(Math.abs(width * h - height * w) <= Math.max(w, h))
  }
})
test('the most recent copy gesture cancels a link still being compressed', () => {
  const link = beginCopy()
  assert.equal(link(), true)
  const png = beginCopy()
  assert.equal(link(), false)
  assert.equal(png(), true)
})
test('retired paint modes migrate in files, routed controls, compact links and A/B snapshots', async () => {
  assert.equal(looks.filter((look) => look === 'Anime').length, 1)
  assert.ok(looks.includes('80s cartoon'))
  const previous = ['Anime cel', 'Modern anime']
  for (const look of previous) {
    assert.ok(!looks.includes(look))
    const next = validateSettings({
      ...preset(0),
      look,
      celHue: 87,
      routes: { celHue: 1, flow: 2 },
      routeAmounts: { celHue: { 1: 0.4 } },
      routeRanges: { celHue: { 1: { min: 0, max: 80, scale: 80, curve: 1 } } },
    })
    assert.ok(looks.includes(next.look))
    assert.equal(next.look, 'Anime')
    assert.equal(next.celEra, look === previous[0] ? 0 : 100)
    assert.equal(next.celHue, 87)
    assert.deepEqual(next.routes, { celHue: 1, flow: 2 })
    assert.equal(next.routeAmounts.celHue[1], 0.4)
    assert.equal(next.routeRanges.celHue[1].max, 80)
  }
  assert.throws(() => validateSettings({ ...preset(0), look: 'Missing' }))
  assert.throws(() => validateSettings({ ...preset(0), routes: { celBogus: 1 } }))
  const sample = JSON.parse(await readShare('#p=lgc8c5'))
  const patch = { look: previous[0], celHue: 142, grain: 4 }
  const make = (p) => wire('scene', [sample.preset, p, sample.camera, 0, 0, 0, false])
  const migrated = JSON.parse(await readShare(make(patch)))
  assert.equal(migrated.settings.look, 'Anime')
  assert.equal(migrated.settings.grain, 4)
  await assert.rejects(readShare(make({ celBogus: 1 })))
  assert.equal((await readTour('#t=3yus5b')).name, 'Light in Transit')
  const slot = { preset: sample.preset, patch }
  const mix = Crossfader.restore({
    a: slot,
    b: slot,
    position: 0.5,
    swapped: false,
    mode: 'Soft morph',
    shape: {},
    seconds: 4,
    loop: false,
  })
  assert.equal(mix.slot('B').settings.look, 'Anime')
})

test('300% Electronica keeps old scene and tour bookmarks and named custom cues', async () => {
  const current = '300% Electronica'
  const old = '100% Electronica'
  const scene = JSON.parse(await readShare('#p=77307a'))
  assert.equal(scene.preset, current)
  assert.deepEqual(scene, JSON.parse(await readShare('#p=z3asz8')))
  const tour = await readTour('#t=77307a')
  assert.equal(tour.name, current)
  assert.equal(tour.cues[0].scene, current)
  assert.deepEqual(tour, await readTour('#t=z3asz8'))
  const saved = await readTour(wire('tour', {
    name: 'Local test', loop: false, cues: [{ scene: old, hold: 6, mode: 'Cut', in: 0, out: 0 }],
  }))
  assert.equal(saved.cues[0].scene, current)
  assert.equal(saved.name, 'Local test')
})
