import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'
import { deferred } from './deferred.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { Devices } from './packages/waterfall-core/src/controls/devices'
      export { SceneScript } from './packages/waterfall-core/src/ui/scene-script'
      export { agentTools, runTool, simulatorCommands } from './packages/waterfall-core/src/webmcp/tools'
      export { connectWaterfallScript } from '@waterfallsim/sdk/script'
      export { createWaterfallScript } from './packages/waterfall-core/src/script'
      export { ScriptTerminals } from './packages/waterfall-core/src/ui/script-terminals'
      export { examples, documentation } from './packages/waterfall-core/src/ui/script-help'
      export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
      export { offerTools } from './packages/waterfall-core/src/webmcp/register'
      export { controls, defaults } from './packages/waterfall-core/src/sim/settings'
      export { availableTarget, targetValue } from './packages/waterfall-core/src/sim/macros'
      export { validateSettings } from './packages/waterfall-core/src/sim/config'
      export { tours } from './packages/waterfall-core/src/sim/tours'
      export { EditHistory } from './packages/waterfall-core/src/sim/edit-history'
      export { SettingGlides } from './packages/waterfall-core/src/ui/setting-glides'
      export { EventLog, logger } from './packages/waterfall-core/src/sim/event-log'
      export { assignable, modulate } from './packages/waterfall-core/src/sim/modulation'
      export { readTourPatch } from './packages/waterfall-core/src/sim/config'
      export { entries } from './packages/waterfall-core/src/encyclopedia/index'
      export { preset, presets } from './packages/waterfall-core/src/sim/settings'
      export { applyPatch } from './packages/waterfall-core/src/sim/recipe'
      export { macros } from './packages/waterfall-core/src/sim/macros'
      export { readRocks } from './packages/waterfall-core/src/sim/placed-rocks'
      export { effectOrder } from './packages/waterfall-core/src/sim/effect-chains'
      export { responses } from './packages/waterfall-core/src/ui/music-choices'
      export { randomScene } from './packages/waterfall-core/src/sim/config'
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
const { simulatorCommands, connectWaterfallScript, createWaterfallScript, ScriptTerminals, examples, documentation, Simulation, SceneScript, Devices, agentTools, runTool, offerTools, controls, availableTarget, targetValue, validateSettings, defaults, tours, EditHistory, SettingGlides, EventLog, logger, modulate, readTourPatch, entries, preset, presets, applyPatch, macros, readRocks, effectOrder, responses, randomScene } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

function shell(more = {}) {
  const calls = []
  const note = (name) => (...args) => { calls.push([name, ...args]) }
  const host = {
    blocked: undefined, scene: 'Golden Hour', loading: false, paused: false, sound: 'off', tour: undefined,
    settings: { ...defaults }, live: { ...defaults }, apps: new Set(['fire']),
    view: { azimuth: 10, elevation: 5, distance: 12, target: [0, 2, 0] },
    moveCamera(change) { Object.assign(this.view, change) },
    orbiting: false, gliding: new Map(), input: undefined, playing: undefined, mix: undefined, weaker: undefined, history: undefined, unrecorded: false, events: [],
    glide: note('glide'), moveMix: note('moveMix'), sweepMix: note('sweepMix'),
    startMix(index) { calls.push(['startMix', index]); this.mix = { a: this.scene, b: presets[index].name, position: 0, moving: false } },
    finishMix(action) { calls.push(['finishMix', action]); if (action !== 'keep') this.mix = undefined },
    goToStep(id) { calls.push(['goToStep', id]); this.history.line.at = id },
    change(patch) { calls.push(['change', patch]); this.settings = { ...this.settings, ...patch } },
    json: () => '{"version":1}',
    loadScene: note('loadScene'), openScene: note('openScene'), playTour: note('playTour'),
    ...Object.fromEntries(['morphTo', 'browse', 'shuffle', 'restart', 'surge', 'setScreen'].map((name) => [name, note(name)])),
    followTour(follow) { calls.push(['followTour', follow]); this.playing = { ...this.playing, after: undefined, ...follow } },
    tapPool(x, z) { calls.push(['tapPool', x, z]); return z > 0 },
    dye(action) { calls.push(['dye', action]); return this.settings.riverEnabled && this.settings.dyeEnabled },
    stick(action) { calls.push(['stick', action]); return 'Held' },
    tool: 'Orbit', loupe: undefined, morphingInto: undefined, screen: { controls: true, math: false, macros: false, loupe: false, tool: 'Orbit' },
    setLoupe(options, x, y) { calls.push(['setLoupe', options, x, y]); this.loupe = options && { zoom: 3, mode: 'Live', ...options } },
    look: async () => ({ hex: '#336699', label: 'Fern', detail: 'Wind', zone: 'Plants', position: '3 m', world: [1.2345, 0, 2] }),
    clock: { time: 3, signalTime: 3, particles: 0, skips: 0 },
    controlTour: note('controlTour'), setApp: note('setApp'), act: note('act'), ...more,
  }
  const use = (name, input) => runTool(agentTools.find((tool) => tool.name === name), host, input)
  return { calls, host, use }
}

test('every tool fits the limits of Chrome and says whether it only reads', () => {
  assert.equal(new Set(agentTools.map(({ name }) => name)).size, agentTools.length)
  for (const { name, title, description, inputSchema, annotations } of agentTools) {
    assert.match(name, /^[a-z_]{1,30}$/)
    assert.ok(title)
    assert.ok(description.length <= 500, `${name} has a short description`)
    assert.equal(inputSchema.type, 'object')
    assert.equal(inputSchema.additionalProperties, false)
    for (const [key, { description = '' }] of Object.entries(inputSchema.properties)) assert.ok(description.length <= 150, `${name} ${key}`)
    assert.equal(!!annotations.readOnlyHint, /^(get|find|read)_/.test(name), name)
  }
})

test('a whole settings response shares one playing frame, with a fresh sample on the next call', async () => {
  const { host, use } = shell()
  let samples = 0
  Object.defineProperty(host, 'live', { get: () => ({ ...host.settings, flow: ++samples + 10 }) })
  const answer = await use('get_settings', { keys: Array(50).fill('flow') })
  assert.equal(samples, 1)
  assert.ok(answer.every(({ live }) => live === 11))
  const { results } = await use('find_settings', { query: 'flow', limit: 50 })
  assert.ok(results.length > 1)
  assert.equal(results[0].live, 12)
  assert.equal(samples, 2)
  await use('get_settings', { keys: ['unknown'] })
  host.input = 'Mic'
  host.settings.routes = { flow: 16 }
  const [privateFlow] = await use('get_settings', { keys: ['flow'] })
  assert.ok(!('live' in privateFlow))
  assert.equal(samples, 2)
})

test('settings change together or not at all', async () => {
  const { calls, use } = shell()
  const wrong = await use('change_settings', { settings: { flow: 12, rain: 1e9, nonsense: 1, __proto__x: 2 } })
  assert.match(wrong.error, /rain does not accept 1000000000\. It accepts \{"min":0/)
  assert.match(wrong.error, /no setting “nonsense”.*Nothing was changed/)
  for (const settings of [{}, [], null, 'flow', { routes: {} }]) assert.ok((await use('change_settings', { settings })).error)
  assert.equal(calls.length, 0)
  assert.deepEqual(await use('change_settings', { settings: { flow: 12 } }), { values: { flow: 12 } })
  assert.deepEqual(calls, [['change', { flow: 12 }]])
})

test('repeating current settings leaves the shot alone, even beside a real edit', async () => {
  const repeated = { flow: 15, riverEnabled: true, frameYaw: 24, path: 'Manual', region: defaults.region }
  const { host, calls, use } = shell({ background: true, settings: { ...defaults, ...repeated } })
  assert.deepEqual(await use('change_settings', { settings: repeated }), { values: repeated })
  assert.deepEqual(calls, [])
  const settings = { ...repeated, flow: 16 }
  assert.deepEqual(await use('change_settings', { settings }), { values: settings })
  assert.deepEqual(calls, [['change', { flow: 16 }]])
  host.gliding.set('frameYaw', { to: 60, seconds: 10 })
  const reply = simulatorCommands(host).call('change_settings', { settings: { frameYaw: 24 } })
  assert.deepEqual(reply, { values: { frameYaw: 24 } })
  assert.deepEqual(calls.at(-1), ['change', { frameYaw: 24 }], 'a direct assignment stops a glide at its current value')
  host.background = false
  simulatorCommands(host).call('change_settings', { settings: { path: 'Manual' } })
  assert.deepEqual(calls.at(-1), ['change', { path: 'Manual' }], 'a local script can deliberately restart the shot')
})

test('a repeated selector can reset its dependents and explicit overrides still win', async () => {
  const { calls, use } = shell({ background: true, settings: { ...defaults, liquid: 'Magma', viscosity: 500, frameRadius: 8 } })
  await use('change_settings', { settings: { liquid: 'Magma' } })
  assert.deepEqual(calls, [['change', { liquid: 'Magma' }]])
  const settings = { liquid: 'Water', viscosity: 500, path: 'Upstream', frameRadius: 8 }
  await use('change_settings', { settings })
  assert.deepEqual(calls.at(-1), ['change', settings])
})

test('a change that the page refuses is reported', async () => {
  const { use } = shell({ change() {} })
  assert.deepEqual((await use('change_settings', { settings: { hdr: !defaults.hdr } })).notApplied, ['hdr'])
})

test('searches lead to the tools that use what they find', async () => {
  const { calls, use } = shell()
  const settings = await use('find_settings', { query: 'flow rate', limit: 3 })
  assert.equal(settings.results[0].key, 'flow')
  assert.ok(settings.results[0].max > settings.results[0].min)
  assert.ok(settings.results.length <= 3 && settings.found >= settings.results.length)
  const [scene] = (await use('find_scenes', { query: 'emerald' })).results
  assert.deepEqual(await use('load_scene', { name: scene.name.toUpperCase() }), { loaded: scene.name })
  const [tour] = (await use('find_tours')).results
  await use('play_tour', { name: tour.name })
  const [app] = (await use('find_apps', { query: 'campfire' })).results
  await use('set_app', { id: app.id, open: true })
  assert.deepEqual(calls.map(([name]) => name), ['loadScene', 'playTour', 'setApp'])
  assert.equal(calls[1][1], tours[0])
  assert.match((await use('load_scene', { name: 'emerald' })).error, new RegExp(`Is it one of these: .*${scene.name}`))
  assert.match((await use('load_scene', { name: 'qqqq' })).error, /Search with find_scenes/)
})

test('actions check their input', async () => {
  const { calls, host, use } = shell()
  assert.match((await use('do_action', { action: 'explode' })).error, /one of: splash/)
  assert.match((await use('do_action', { action: 'splash', x: 99 })).error, /from -10 to 10/)
  assert.match((await use('control_tour', { action: 'next' })).error, /No tour/)
  assert.match((await use('move_camera', { target: [0, 0] })).error, /three numbers/)
  for (const target of [[11, 2, 0], [0, -1, 0], [0, 13, 0], [0, 2, -11]]) assert.ok((await use('move_camera', { target })).error, String(target))
  assert.match((await use('change_settings', { flow: 12 })).error, /has no flow\. It takes settings, seconds\./)
  assert.match((await use('get_status', { verbose: true })).error, /It takes nothing/)
  assert.match((await use('open_scene', { json: ' '.repeat(8 * 1024 * 1024 + 1) })).error, /larger than 8 MB/)
  assert.match((await use('set_app', { id: 'constructor', open: true })).error, /no app/)
  assert.equal(calls.length, 0)
  assert.equal((await use('do_action', { action: 'splash', x: 2, z: 3 })).done, 'splash')
  assert.deepEqual(calls, [['act', 'splash', 2, 3]])
  // Chrome lets sound start only after a click.
  assert.match((await use('do_action', { action: 'sound_on' })).error, /click the page/)
  assert.deepEqual(await use('move_camera', { distance: 20 }), { azimuth: 10, elevation: 5, distance: 20, target: [0, 2, 0] })
  assert.equal(host.view.distance, 20)
})

test('while the picture is taken an agent can read but not change', async () => {
  const { calls, use } = shell({ blocked: 'Not now.' })
  assert.equal((await use('get_status')).scene, 'Golden Hour')
  for (const { name, annotations } of agentTools) if (!annotations.readOnlyHint) assert.deepEqual(await use(name, {}), { error: 'Not now.' })
  assert.equal(calls.length, 0)
})

test('the page offers all tools or none, and takes them back', async (t) => {
  t.after(() => { delete globalThis.document })
  const { host } = shell()
  globalThis.document = {}
  await offerTools(host, new AbortController().signal)

  const offered = new Map()
  let refuse
  globalThis.document = { modelContext: { async registerTool(tool, { signal }) {
    if (tool.name === refuse) throw new DOMException('No', 'NotAllowedError')
    offered.set(tool.name, tool)
    signal.addEventListener('abort', () => offered.delete(tool.name))
  } } }
  const page = new AbortController()
  await offerTools(host, page.signal)
  assert.equal(offered.size, agentTools.length)
  assert.equal((await offered.get('get_status').execute({})).scene, 'Golden Hour')
  assert.ok(!('run' in offered.get('get_status')))
  page.abort()
  assert.equal(offered.size, 0)

  refuse = 'play_tour'
  const warned = t.mock.method(console, 'warn', () => {})
  await offerTools(host, new AbortController().signal)
  assert.equal(offered.size, 0)
  assert.equal(warned.mock.callCount(), 1)
})

test('the Field Recorder turn edits one stand and preserves the original scene values', async () => {
  const { calls, host, use } = shell({ background: true })
  host.settings.audioFieldMic1Aim = 22.5
  host.settings.audioFieldMic2Model = 1
  const { results } = await use('find_settings', { query: 'Studio response', limit: 50 })
  assert.ok(results.some(row => row.key === 'audioFieldRigResponse'))
  const settings = {
    audioFieldRigEnable: 1, audioFieldRigResponse: 1, audioFieldRigListen: 1, audioFieldRigMix: 100,
    audioFieldRigWet: 0, audioFieldMic1Model: 5, audioFieldMic1Rail: 1, audioFieldMic1Across: 50,
    audioFieldMic1Depth: -36, audioFieldMic1Height: 185, audioFieldMic1Aim: -45, audioFieldMic1Tilt: 0,
    audioFieldMic1Mute: 0, audioFieldMic1Level: 0, audioFieldMic1Pan: 0, audioFieldMic1Width: 100,
  }
  const keys = Object.keys(settings)
  const snapshot = async () => {
    const rows = await use('get_settings', { keys })
    assert.ok(rows.every(row => !row.error))
    return Object.fromEntries(rows.map(({ key, value }) => [key, value]))
  }
  const original = await snapshot()
  const invalid = await use('change_settings', { settings: { ...settings, audioCabResponse: 1 } })
  assert.ok(invalid.error)
  assert.deepEqual(await snapshot(), original)
  assert.equal(calls.length, 0)
  assert.deepEqual(await use('change_settings', { settings }), { values: settings })
  assert.deepEqual(await snapshot(), settings)
  // The shell records the glide command. Only a mounted host advances the clock.
  const aim = { audioFieldMic1Aim: 45 }
  const turn = await use('change_settings', { settings: aim, seconds: 4 })
  assert.deepEqual(turn, { values: { audioFieldMic1Aim: -45 }, moving: aim, seconds: 4 })
  assert.deepEqual(calls.at(-1), ['glide', new Map([['audioFieldMic1Aim', { to: 45, seconds: 4 }]]), undefined])
  assert.deepEqual(await use('change_settings', { settings: original }), { values: original })
  assert.deepEqual(await snapshot(), original)
  assert.equal(host.settings.audioFieldMic2Model, 1)
})

test('numbers move over time, and everything else changes at once', async () => {
  const { calls, host, use } = shell()
  host.glide = (glides, now) => { calls.push(['glide', glides]); host.settings = { ...host.settings, ...now } }
  const answer = await use('change_settings', { settings: { flow: 18, fire: true }, seconds: 30 })
  assert.deepEqual(calls, [['glide', new Map([['flow', { to: 18, seconds: 30 }]])]], 'both are one step')
  assert.deepEqual(answer, { values: { flow: defaults.flow, fire: true }, moving: { flow: 18 }, seconds: 30 })
  host.gliding = new Map([['flow', { to: 18, seconds: 30 }]])
  assert.deepEqual((await use('get_status')).moving, { flow: 18 })
  assert.ok((await use('change_settings', { settings: { flow: 1e9 }, seconds: 3 })).error)
  for (const seconds of [-1, 601, '3', Number.NaN]) assert.match((await use('change_settings', { settings: { flow: 12 }, seconds })).error, /seconds must be a number/)
  assert.equal(calls.length, 1)
})

/** The lowest and highest value over a while, as the scene would show it. */
function reach(settings, key, input) {
  const values = Array.from({ length: 400 }, (_, i) => modulate(settings, i / 10, input ? input(i) : 0)[key])
  return [Math.min(...values), Math.max(...values)].map((value) => Number(value.toFixed(1)))
}
test('an LFO takes a setting all the way from one value to the other', async () => {
  const { host, use } = shell()
  const { automation } = await use('automate_setting', { key: 'flow', from: 5, to: 15, seconds: 20 })
  assert.deepEqual(automation, [{ source: 'A', shape: 'Sine', seconds: 20, low: 5, high: 15 }])
  assert.deepEqual(reach(host.settings, 'flow'), [5, 15])
  assert.deepEqual((await use('get_settings', { keys: ['flow'] }))[0].automation, automation)
  // The next one gets an LFO of its own, and the same setting keeps its LFO.
  assert.equal((await use('automate_setting', { key: 'rain', from: 0, to: 40 })).automation[0].source, 'B')
  assert.deepEqual((await use('automate_setting', { key: 'flow', from: 9, to: 3, shape: 'Triangle' })).automation, [{ source: 'A', shape: 'Triangle', seconds: 10, low: 3, high: 9, reversed: true }])
  // A change under automation says why it does not show.
  assert.deepEqual((await use('change_settings', { settings: { flow: 7 } })).automated, ['flow'])
  assert.deepEqual(await use('stop_automation', { keys: ['flow'] }), { values: { flow: 7 } })
  assert.deepEqual(reach(host.settings, 'flow'), [7, 7])
  assert.equal(host.settings.routes.rain, 2, 'the other one goes on')
  // What was made here can be saved and opened again.
  const { routes, routeAmounts, routeRanges, chainLanes } = host.settings
  assert.deepEqual(readTourPatch({ $mix: 1, routes, routeAmounts, routeRanges, chainLanes }).routes, routes)
})

test('a shared LFO keeps its strength and names what else it moves', async () => {
  const { host, use } = shell()
  host.settings = { ...host.settings, depthC: 25, rateC: 0.5, shapeC: 'Sine', phaseC: 0, routes: { rain: 4 } }
  const quiet = await use('automate_setting', { key: 'flow', from: 5, to: 15, source: 'C' })
  assert.equal(quiet.notes, undefined)
  assert.equal(host.settings.depthC, 25)
  assert.equal(host.settings.rateC, 0.5)
  assert.deepEqual(reach(host.settings, 'flow'), [5, 15])
  assert.match((await use('automate_setting', { key: 'flow', from: 5, to: 15, source: 'C', seconds: 5 })).notes[0], /also moves rain/)
  host.settings = { ...host.settings, routes: { rain: 1, wind: 2, mist: 4, foam: 8 } }
  assert.match((await use('automate_setting', { key: 'flow', from: 5, to: 15 })).error, /All four LFOs are in use: A moves rain/)
  assert.ok(!(await use('automate_setting', { key: 'foam', from: 5, to: 15 })).error, 'its own LFO is free for it')
})

test('color automation round-trips as levels and pulses and refuses notes without changing the scene', async () => {
  const { host, use } = shell()
  const ranges = { from: 10, to: 60 }
  for (const [source, level, trigger] of [
    ['light', 33, 38], ['chroma', 34, 39], ['warmth', 35, 40], ['change', 41, 37], ['hue', 42, 43],
  ]) {
    for (const hits of [false, true]) {
      const result = await use('automate_setting', { key: 'bloom', ...ranges, source, hits })
      assert.deepEqual(result.automation, [{ source, ...(hits ? { hits } : {}), low: 10, high: 60 }])
      assert.equal(host.settings.chainLanes.bloom, hits ? trigger : level)
      assert.deepEqual((await use('get_settings', { keys: ['bloom'] }))[0].automation, result.automation)
      const snapshot = structuredClone(host.settings)
      const refused = await use('automate_setting', { key: 'audioSynth', ...ranges, source, hits })
      assert.match(refused.error, /visual control, water sound or effect/)
      assert.deepEqual(host.settings, snapshot)
    }
  }
})

test('settings follow the water and the music', async () => {
  const { host, use } = shell()
  assert.deepEqual((await use('automate_setting', { key: 'bloom', from: 10, to: 60, source: 'impact' })).automation, [{ source: 'impact', low: 10, high: 60 }])
  assert.equal(host.settings.chainLanes.bloom, 5)
  assert.deepEqual((await use('automate_setting', { key: 'bloom', from: 10, to: 60, source: 'impact', hits: true })).automation, [{ source: 'impact', hits: true, low: 10, high: 60 }])
  assert.equal(host.settings.chainLanes.bloom, 12)
  const hears = `${defaults.chainLow} to ${defaults.chainHigh} Hz`
  const deaf = await use('automate_setting', { key: 'bloom', from: 10, to: 60, source: 'music' })
  assert.match(deaf.notes[0], /No music is connected/)
  assert.equal(host.settings.chainLanes.bloom, undefined)
  host.input = 'Tab'
  assert.equal((await use('automate_setting', { key: 'bloom', from: 10, to: 60, source: 'bass' })).notes, undefined)
  // Silence and full strength, whichever way the detector is turned.
  for (const chainDepth of [22, -40]) for (const [from, to] of [[10, 60], [60, 10]]) {
    host.settings = { ...host.settings, chainDepth }
    await use('automate_setting', { key: 'bloom', from, to, source: 'music' })
    const at = (signal) => Number(modulate(host.settings, 0, signal).bloom.toFixed(1))
    assert.deepEqual([at(0), at(chainDepth / 100)], [from, to], `depth ${chainDepth}`)
  }
  // Turned round twice is not turned round.
  assert.deepEqual((await use('get_settings', { keys: ['bloom'] }))[0].automation, [{ source: 'music', hears, low: 10, high: 60, reversed: true }])
  await use('automate_setting', { key: 'bloom', from: 10, to: 60, source: 'music' })
  assert.deepEqual((await use('get_settings', { keys: ['bloom'] }))[0].automation, [{ source: 'music', hears, low: 10, high: 60 }])
  host.settings = { ...host.settings, sceneDepth: 0 }
  assert.match((await use('automate_setting', { key: 'bloom', from: 10, to: 60, source: 'rain' })).notes[0], /sceneDepth is 0/)
})

test('automation publishes units without display spacing and accepts preexisting clients', async () => {
  const { calls, host, use } = shell()
  const key = 'tideDrive'
  const [description] = await use('get_settings', { keys: [key] })
  assert.equal(description.unit, 'rpm')
  const args = { key, source: 'A', from: 1, to: 3 }
  const before = host.settings
  for (const unit of ['Hz', 'RPM', 'rpm ']) {
    const invalid = await use('automate_setting', { ...args, unit })
    assert.match(invalid.error, /Incompatible route units.*rpm endpoints/)
  }
  assert.equal(calls.length, 0)
  assert.equal(host.settings, before)
  for (const [unit, to] of [[description.unit, 3], [' rpm', 4]]) {
    const result = await use('automate_setting', { ...args, unit, to })
    assert.ok(!result.error, result.error)
    assert.deepEqual(host.settings.routeRanges[key][1], { min: 1, max: to, curve: 1, scale: 1 })
  }
})

test('automation can require the advertised endpoint unit without changing an incompatible mix', async () => {
  const { calls, host, use } = shell()
  const args = { key: 'audioEqAGain', source: 'A', from: -12, to: -3 }
  const before = host.settings
  for (const unit of ['dBFS', 'LUFS', 'dBTP', 'Hz', ' dB', 'dB ']) {
    const mismatch = await use('automate_setting', { ...args, unit })
    assert.match(mismatch.error, /Incompatible route units.*dB endpoints/)
  }
  assert.equal(calls.length, 0)
  assert.equal(host.settings, before)
  const ok = await use('automate_setting', { ...args, unit: 'dB' })
  assert.ok(!ok.error, ok.error)
  assert.deepEqual(host.settings.routeRanges.audioEqAGain[1], { min: -12, max: -3, curve: 1, scale: 1 })
  const saved = host.settings
  const next = await use('automate_setting', { ...args, unit: 'dBFS' })
  assert.match(next.error, /Incompatible route units/)
  assert.equal(host.settings, saved)
})

test('automation refuses what it cannot do and changes nothing', async () => {
  const { calls, use } = shell()
  const flow = { key: 'flow', from: 5, to: 15 }
  for (const [args, reason] of [
    [{ ...flow, key: 'sky' }, /not a setting with a number/], [{ ...flow, key: 'constructor' }, /not a setting/], [{ ...flow, key: 'rockHeight' }, /can’t be automated/],
    [{ ...flow, to: 5 }, /two different numbers/], [{ key: 'flow', from: 5 }, /two different/], [{ ...flow, to: 1e9 }, /to must be a number/],
    [{ ...flow, source: 'moon' }, /source must be one of/], [{ ...flow, source: 'rain', seconds: 3 }, /for an LFO/], [{ ...flow, source: 'music', shape: 'Sine' }, /for an LFO/],
    [{ ...flow, hits: true }, /hits is for/], [{ ...flow, source: 'bass', hits: true }, /hits is for/], [{ ...flow, hits: 'yes', source: 'rain' }, /true or false/],
    [{ key: 'glitter', from: 0.2, to: 0.4 }, /whole numbers/], [{ key: 'macro12', from: 0, to: 50 }, /has no macro12/],
    [{ ...flow, seconds: 0 }, /seconds must be/], [{ ...flow, shape: 'Star' }, /shape must be one of/],
  ]) assert.match((await use('automate_setting', args)).error ?? 'no error', reason, JSON.stringify(args))
  assert.match((await use('stop_automation', { keys: ['flow'] })).error, /flow is not automated/)
  assert.ok((await use('stop_automation', { keys: [] })).error)
  assert.equal(calls.length, 0)
})

test('an agent can read a tour, jump in it and make its own', async () => {
  const { calls, host, use } = shell()
  assert.match((await use('read_tour')).error, /No tour is playing/)
  for (const tour of tours) {
    const read = await use('read_tour', { name: tour.name })
    assert.deepEqual(read.scenes.map(({ scene }) => scene), tour.cues.map(({ scene }) => scene), tour.name)
  }
  assert.match((await use('control_tour', { action: 'go_to', scene: 2 })).error, /No tour/)
  const [first, second] = presets.map(({ name }) => name)
  const made = await use('make_tour', {
    name: 'Rain to come', title: 'Rain', loop: false,
    scenes: [{ scene: first.toUpperCase(), seconds: 20, transition: 'Fade', transitionSeconds: 4, settings: { rain: 30 } }, { scene: second }, { scene: first, transition: 'Cut' }],
  })
  assert.deepEqual(made, { playing: 'Rain to come', scenes: 3, length: '47 s' })
  const [[, tour]] = calls
  assert.equal(tour.cues[0].settings.rain, 30)
  assert.deepEqual([tour.cues[0].scene, tour.cues[0].out, tour.cues[0].in, tour.loop, tour.intro.text], [first, 2, 2, false, 'Rain'])
  assert.ok(tour.cues.every(({ keepVolume }) => keepVolume), 'a new tour is never louder')
  host.playing = tour
  host.tour = { name: tour.name, scene: 1, scenes: 3, held: false }
  assert.deepEqual((await use('read_tour')).scenes[0], { number: 1, scene: first, seconds: 20, transition: 'Fade', transitionSeconds: 4 })
  await use('control_tour', { action: 'go_to', scene: 3 })
  assert.deepEqual(calls.at(-1), ['controlTour', 'go_to', 2])
  const before = calls.length
  for (const args of [{ action: 'go_to' }, { action: 'go_to', scene: 4 }, { action: 'go_to', scene: 0 }, { action: 'go_to', scene: 1.5 }, { action: 'next', scene: 2 }])
    assert.ok((await use('control_tour', args)).error, JSON.stringify(args))
  const scenes = [{ scene: first }]
  for (const [args, reason] of [
    [{ name: ' ', scenes }, /must have words/], [{ name: tours[0].name.toLowerCase(), scenes }, /built-in tour/], [{ name: 'x', scenes: [] }, /1 to 50/],
    [{ name: 'x', scenes: Array(51).fill(scenes[0]) }, /1 to 50/], [{ name: 'x', scenes: [...scenes, { scene: 'qqqq' }] }, /Scene 2: There is no scene/],
    [{ name: 'x', scenes: [{ scene: first, settings: { flow: 1e9 } }] }, /Scene 1: flow does not accept/], [{ name: 'x', scenes: [{ scene: first, hold: 3 }] }, /has no hold/],
    [{ name: 'x', scenes: [{ scene: first, seconds: 0 }] }, /seconds must be/], [{ name: 'x', scenes: [{ scene: first, transition: 'Explode' }] }, /transition must be/],
    [{ name: 'x', scenes, loop: 1 }, /loop must be/], [{ name: 'x', scenes: [null] }, /Scene 1: It must be an object/],
  ]) assert.match((await use('make_tour', args)).error ?? 'no error', reason, JSON.stringify(args).slice(0, 80))
  assert.equal(calls.length, before)
})

test('a stop of a new tour keeps everything else of its scene', async () => {
  const { calls, use } = shell()
  const { contrast } = defaults
  await use('make_tour', { name: 'All of it', scenes: presets.slice(0, 50).map(({ name }) => ({ scene: name, settings: { contrast: contrast + 0.01 } })) })
  // These hold settings that came later, which a saved tour without them turns off.
  const later = ['Flowers for the Blue One', 'Skógafoss', 'Ribbon Candy, Still Warm', 'Jade Monsoon']
  await use('make_tour', { name: 'Later', scenes: later.map((scene) => ({ scene, settings: { contrast: contrast + 0.01 } })) })
  for (const [, tour] of calls) for (const cue of tour.cues) {
    const scene = preset(presets.findIndex(({ name }) => name === cue.scene))
    const changed = Object.keys(scene).filter((key) => JSON.stringify(scene[key]) !== JSON.stringify(cue.settings[key]))
    assert.deepEqual(changed, ['contrast'], cue.scene)
  }
  // A choice brings its followers along, as it does on screen.
  await use('make_tour', { name: 'Quicksilver', scenes: [{ scene: presets[0].name, settings: { liquid: 'Honey' } }] })
  assert.equal(calls.at(-1)[1].cues[0].settings.viscosity, applyPatch(preset(0), { liquid: 'Honey' }).viscosity)
})

test('an LFO that other LFOs worked starts afresh for the next setting', async () => {
  const { host, use } = shell()
  await use('automate_setting', { key: 'flow', from: 5, to: 15, source: 'A', seconds: 10 })
  await use('automate_setting', { key: 'rateA', from: 1, to: 4, source: 'B' })
  await use('automate_setting', { key: 'depthA', from: 0, to: 20, source: 'C' })
  await use('stop_automation', { keys: ['flow'] })
  assert.equal((await use('automate_setting', { key: 'rain', from: 0, to: 40, seconds: 20 })).automation[0].source, 'A')
  assert.deepEqual(Object.keys(host.settings.routes), ['rain'])
  assert.deepEqual(reach(host.settings, 'rain'), [0, 40])
  assert.notEqual((await use('automate_setting', { key: 'rateB', from: 1, to: 2 })).automation[0].source, 'B', 'none moves its own speed unasked')
})

test('an agent cannot listen through a setting that follows a microphone', async () => {
  const { host, use } = shell({ input: 'Mic' })
  const read = async (key) => (await use('get_settings', { keys: [key] }))[0]
  host.live = { ...host.live, bloom: 44, flow: 3 }
  assert.equal((await read('bloom')).live, 44, 'nothing follows it yet')
  await use('automate_setting', { key: 'bloom', from: 10, to: 60, source: 'bass' })
  for (const key of ['bloom', 'flow']) assert.ok(!('live' in await read(key)), key)
  for (const input of [undefined, 'Water', 'Mix']) {
    host.input = input
    assert.equal((await read('bloom')).live, 44, String(input))
  }
  host.input = 'Mic'
  await use('automate_setting', { key: 'bloom', from: 10, to: 60, source: 'impact' })
  assert.equal((await read('bloom')).live, 44, 'the sensors only follow the scene')
})

test('two scenes mix only when there are two', async () => {
  const { calls, host, use } = shell()
  assert.match((await use('mix_scenes', { position: 50 })).error, /No mix is open/)
  assert.match((await use('finish_mix', { action: 'apply' })).error, /No mix/)
  assert.equal(calls.length, 0)
  const { name } = presets[4]
  assert.equal((await use('mix_scenes', { scene: name, position: 25, sweep_seconds: 8 })).mix.b, name)
  assert.deepEqual(calls, [['startMix', 4], ['moveMix', 0.25], ['sweepMix', 8]])
  assert.match((await use('mix_scenes')).error, /Give scene, position/)
  assert.ok((await use('mix_scenes', { position: 101 })).error)
  assert.equal((await use('get_status')).mix.b, name)
  host.mix.style = 'through'
  assert.match((await use('finish_mix', { action: 'apply' })).error, /Use keep or cancel/)
  assert.ok((await use('finish_mix', { action: 'keep' })).mix)
  assert.equal((await use('finish_mix', { action: 'cancel' })).mix, null)
})

test('every article of Encascada can be found and read', async () => {
  const { use } = shell()
  const { found, results } = await use('find_articles', { limit: 50 })
  assert.deepEqual([found, results.length], [entries.length, 50])
  assert.equal((await use('find_articles', { query: 'Mosi-oa-Tunya' })).results[0].title, 'Victoria Falls')
  for (const { id, title, sources } of entries) {
    const read = await use('read_article', { id, technical: true })
    assert.equal(read.title, title)
    assert.equal(read.sources, sources)
    assert.ok(read.sections.length && read.sections.every(({ text }) => text), id)
    assert.doesNotMatch(JSON.stringify([read.summary, read.sections, read.technical]), /\]\(/, `${id} has no link marks`)
  }
  assert.equal((await use('read_article', { id: entries.find(({ technical }) => technical).id })).hasTechnicalNotes, true)
  assert.match((await use('read_article', { id: 'victoria-fall' })).error, /Is it one of these: .*victoria/)
  assert.match((await use('read_article', { id: 'qqqq' })).error, /find_articles/)
})

test('an agent finds its way through the history', async () => {
  const { calls, host, use } = shell()
  assert.deepEqual(await use('read_history'), { found: 0, results: [] })
  assert.match((await use('go_to_step', { step: 0 })).error, /no such step/)
  host.history = new EditHistory(0, defaults)
  const record = (settings) => host.history.edit(host.history.line, settings)
  record({ ...defaults, flow: 12 })
  const { results } = await use('read_history')
  assert.equal(results.at(-1).step, 0)
  assert.equal(results[0].here, true)
  assert.match(results[0].effect, /12/)
  assert.deepEqual(await use('go_to_step', { step: 0 }), { step: 0, scene: 'Golden Hour' })
  assert.equal((await use('read_history')).results.at(-1).here, true)
  host.unrecorded = true
  assert.ok(!(await use('read_history')).results.some(({ here }) => here), 'a tour is no step')
  assert.match((await use('read_history')).note, /tour or morph/)
  for (const step of [99, -1, 0.5, undefined]) assert.ok((await use('go_to_step', { step })).error, String(step))
  assert.equal(calls.length, 1)
})

test('events come newest first and never run on', async () => {
  const log = new EventLog()
  logger('Sound', log).info('Sound on')
  logger('Graphics', log).error('The picture stopped', 'x'.repeat(4000))
  const { use } = shell({ events: log.events })
  const { found, results } = await use('read_events')
  assert.deepEqual([found, results[0].message, results[1].message], [2, 'The picture stopped', 'Sound on'])
  assert.ok(results[0].detail.length <= 1001)
  assert.equal((await use('read_events', { source: 'Sound' })).found, 1)
  assert.equal((await use('read_events', { query: 'error' })).found, 1)
  assert.match((await use('read_events', { source: 'Kitchen' })).error, /source must be one of/)
})

/** A page that applies changes as the real one does. */
const real = (more) => {
  const page = shell(more)
  page.host.change = function (patch) { page.calls.push(['change', patch]); this.settings = this.live = applyPatch(this.settings, patch) }
  return page
}

test('a macro moves the settings it was given, from one end to the other', async () => {
  const { calls, host, use } = real({ settings: preset(0) })
  const before = macros(host.settings).length
  const made = await use('edit_macro', { number: 1, label: 'Storm', position: 50, targets: [{ key: 'flow', from: 4, to: 24 }, { key: 'rain', from: 60, to: 0, scale: 'Linear' }] })
  assert.equal(made.label, 'Storm')
  assert.deepEqual([host.settings.macro1, host.settings.rain], [50, 30])
  for (const [position, flow, rain] of [[0, 4, 60], [100, 24, 0], [50, undefined, 30]]) {
    await use('change_settings', { settings: { macro1: position } })
    if (flow !== undefined) assert.equal(host.settings.flow, flow, `flow at ${position}`)
    assert.equal(host.settings.rain, rain, `rain at ${position}`)
  }
  // It belongs to one macro at a time.
  await use('edit_macro', { number: 2, targets: [{ key: 'flow', from: 1, to: 9 }] })
  const { macros: list } = await use('read_macros')
  assert.deepEqual(list[0].targets.map(({ key }) => key), ['rain'])
  assert.deepEqual(list[1].targets.map(({ key }) => key), ['flow'])
  assert.equal(list.length, before)
  if (before < 12) assert.equal((await use('edit_macro', { number: before + 1, label: 'New', targets: [{ key: 'bloom', from: 0, to: 9 }] })).key, `macro${before + 1}`)
  const count = calls.length
  for (const [input, problem] of [
    [{ number: 13 }, /number must be/], [{ number: 1, targets: [{ key: 'macro2', from: 0, to: 1 }] }, /can’t move “macro2”/],
    [{ number: 1, targets: [{ key: 'flow', from: 3, to: 3 }] }, /two different numbers/], [{ number: 1, label: 'x'.repeat(29) }, /label/],
    [{ number: 1, targets: [{ key: 'flow', from: 3, to: 4 }, { key: 'flow', from: 3, to: 5 }] }, /twice/],
    [{ number: 1, targets: [{ key: 'flow', low: 3, high: 4 }] }, /There is no low, high/],
  ]) assert.match((await use('edit_macro', input)).error, problem)
  assert.equal(calls.length, count)
})

test('macro presets are used, saved and deleted, and the panel is dressed', async () => {
  const { calls, host, use } = real({ settings: preset(0) })
  const { presets: [first] } = await use('read_macros')
  const { positions } = await use('use_macro_preset', { action: 'use', name: first.name.toUpperCase() })
  for (const [key, value] of Object.entries(positions)) assert.equal(host.settings[key], value)
  assert.deepEqual((await use('use_macro_preset', { action: 'save', name: 'Mine' })).savedPresets, ['Mine'])
  await use('use_macro_preset', { action: 'use', name: 'mine', seconds: 5 })
  assert.equal(calls.at(-1)[0], 'glide')
  assert.deepEqual((await use('use_macro_preset', { action: 'delete', name: 'Mine' })).savedPresets, [])
  assert.match((await use('use_macro_preset', { action: 'use', name: 'Mine' })).error, /no preset/)
  assert.deepEqual((await use('style_macros', { wallpaper: 'Lava' })).look, { wallpaper: 'Lava', control: 'Slider', label: 'Plain' })
  assert.equal((await use('style_macros', { label: 'Engraved' })).look.wallpaper, 'Lava')
  await use('style_macros', { automatic: true })
  assert.equal(host.settings.macroLook, undefined)
  assert.ok((await use('style_macros', {})).error)
})

test('an answer says what it did not do', async () => {
  const { host, use } = real({ settings: preset(0) })
  // The numbers of the scenes blend, and the choices of the weaker one are left out.
  const icy = { ...preset(0), weather: 'Snow' }
  host.mix = { a: 'One', b: 'Two', position: 33, moving: false }
  host.weaker = icy
  const { leftOut, note } = await use('finish_mix', { action: 'apply' })
  assert.deepEqual(leftOut, { weather: 'Snow' })
  assert.match(note, /use keep/)
  const taken = macros(host.settings)[0].targets[0].key
  const [, from, to] = { flow: [0, 1, 2] }[taken] ?? [0, ...(await use('get_settings', { keys: [taken] })).flatMap(({ min, max }) => [min, max])]
  assert.deepEqual((await use('edit_macro', { number: 2, targets: [{ key: taken, from, to }] })).takenFrom.map(({ key }) => key), [taken])
  await use('edit_macro', { number: 3, label: 'Storm' })
  assert.equal((await use('get_settings', { keys: ['macro3'] }))[0].label, 'Storm')
  await use('respond_to_music', { response: 'Bass hits' })
  assert.match((await use('get_settings', { keys: ['foam'] }))[0].automation[0].hears, /Hz$/)
  const again = await use('respond_to_music', { response: 'Bass hits' })
  assert.ok(again.nowFollowing.includes('foam'))
})

test('a search for everyday words finds something or says how to go on', async () => {
  const { use } = shell()
  const { results: [rain] } = await use('find_settings', { query: 'rain' })
  assert.equal(rain.key, 'rain')
  assert.match(rain.where, / › /)
  const some = await use('find_settings', { query: 'moonlight qqqq' })
  assert.ok(some.found > 0)
  assert.match(some.note, /Nothing has all of these words/)
  assert.match((await use('find_settings', { query: 'qqqq' })).note, /one plain word/)
})

test('answers help an agent that is almost right', async () => {
  const { use } = shell()
  assert.match((await use('load_scene', { name: 'Angel Fals' })).error, /Is it one of these/)
  const [good, bad] = await use('get_settings', { keys: ['lightning', 'nonsense'] })
  assert.match(good.about, /Strike interval/)
  assert.match(bad.error, /no setting “nonsense”/)
  const { results: [sea, ...land] } = await use('find_articles', { order: 'highest' })
  assert.equal(sea.title, 'Denmark Strait Cataract')
  assert.deepEqual(land.slice(0, 2).map(({ title }) => title).sort(), ['Angel Falls', 'Tugela Falls'])
  assert.ok(sea.kind && sea.height && land[0].kind !== sea.kind)
  assert.ok((await use('find_articles', { order: 'highest', query: 'Iceland' })).results.filter(({ place }) => /Iceland/.test(place)).length > 4)
  assert.match((await use('find_articles', { order: 'tallest' })).error, /must be one of/)
})

test('a step tells everything it changed', async () => {
  const history = new EditHistory(0, preset(0))
  history.edit(history.line, { ...preset(0), flow: 3, rain: 1, mist: 0.1 })
  const { use } = shell({ history })
  const { changes, found } = await use('read_history', { step: history.line.at })
  assert.deepEqual([found, changes.map(({ key }) => key).sort()], [3, ['flow', 'mist', 'rain']])
  assert.match((await use('read_history', { step: 99 })).error, /no step 99/)
})

test('slow changes of several settings are one step', () => {
  const history = new EditHistory(0, preset(0))
  const now = { ...preset(0) }
  history.edit(history.line, { ...now, flow: 3 }, { at: 1 })
  history.edit(history.line, { ...now, flow: 3, rain: 1 }, { at: 9000, join: 'all' })
  assert.equal(history.size, 1)
  history.edit(history.line, { ...now, flow: 3, rain: 1, mist: 0.1 }, { at: 9001, join: true })
  assert.equal(history.size, 2, 'by hand, another setting is another step')
})

test('a slow change waits while Photo holds the picture', (t) => {
  let now = 0, next, held = false
  t.mock.method(performance, 'now', () => now)
  globalThis.requestAnimationFrame = (step) => { next = step; return 1 }
  globalThis.cancelAnimationFrame = () => { next = undefined }
  t.after(() => { delete globalThis.requestAnimationFrame; delete globalThis.cancelAnimationFrame })
  let settings = { ...defaults, flow: 5 }
  const glides = new SettingGlides({ addController() {} }, {
    settings: () => settings, tune: (patch) => { settings = { ...settings, ...patch } }, owners: () => [], hold() {}, goOn() {}, held: () => held,
  })
  const to = (time) => { for (; now < time; now += 100) next?.(now) }
  glides.start(new Map([['flow', { to: 15, seconds: 10 }]]))
  to(5000)
  const half = settings.flow
  assert.ok(half > 9 && half < 11)
  held = true
  to(60_000)
  assert.equal(settings.flow, half)
  held = false
  to(63_000)
  assert.ok(settings.flow > half && settings.flow < 15, 'it goes on from there')
  to(66_000)
  assert.equal(settings.flow, 15)
})

test('boulders stand where they are put', async () => {
  const { host, use } = real({ settings: { ...defaults, rocks: '', rockSpray: 0 } })
  const placed = await use('place_boulders', { boulders: [{ place: 5, shape: 'Dome', material: 'Jade', turn: 90 }, { place: 1, shape: 'Tooth', material: 'Slate' }] })
  assert.deepEqual(placed, { boulders: [{ place: 1, shape: 'Tooth', material: 'Slate', turn: 0 }, { place: 5, shape: 'Dome', material: 'Jade', turn: 90 }], alsoSet: { rockSpray: 1 } })
  assert.deepEqual(readRocks(host.settings.rocks)[4], { shape: 'Dome', material: 'Jade', turn: 1 })
  assert.equal(host.settings.rockSpray, 1)
  for (const [boulders, problem] of [
    [[{ place: 9, shape: 'Dome', material: 'Jade' }], /boulders 1: place/], [[{ place: 1, shape: 'Cube', material: 'Jade' }], /shape must be one of/],
    [[{ place: 2, shape: 'Dome', material: 'Jade' }, { place: 2, shape: 'Dome', material: 'Jade' }], /boulders 2: Place 2 is taken/], ['all', /list/],
  ]) assert.match((await use('place_boulders', { boulders })).error, problem)
  host.settings = { ...host.settings, riverEnabled: true }
  assert.match((await use('place_boulders', { boulders: [{ place: 1, shape: 'Dome', material: 'Jade' }] })).error, /Upstream river/)
  assert.deepEqual((await use('place_boulders', { boulders: [] })).boulders, [])
  assert.deepEqual((await use('get_settings', { keys: ['rocks'] }))[0].changeWith, 'place_boulders')
})

test('surges, dye, the pool and the stick say when nothing can happen', async () => {
  const { calls, host, use } = real()
  host.settings = { ...host.settings, realSurges: 0, riverEnabled: false, dyeEnabled: false, fire: false }
  assert.match((await use('send_surge', { across: -50 })).note, /realSurges is 0/)
  assert.deepEqual(calls.at(-1), ['surge', -0.5, 1])
  host.settings = { ...host.settings, realSurges: 1, realHeight: 60, realLight: 0 }
  assert.match((await use('send_surge')).note, /realLight is 0/)
  host.settings = { ...host.settings, realLight: 1 }
  assert.equal((await use('send_surge')).note, undefined)
  const { pushes } = await use('repeat_surges', { pushes: [{ across: 20, moment: 50 }, { across: -40, moment: 0 }], round_seconds: 8 })
  assert.deepEqual(pushes, [{ across: -40, moment: 0 }, { across: 20, moment: 50 }])
  assert.equal(host.settings.surgeRound, 8)
  assert.ok((await use('repeat_surges', { pushes: [{ across: 0.5, moment: 0 }] })).error)
  assert.match((await use('use_dye', { action: 'release' })).error, /riverEnabled must be true, dyeEnabled must be true/)
  host.settings = { ...host.settings, riverEnabled: true, dyeEnabled: true }
  assert.deepEqual(await use('use_dye', { action: 'restore' }), { done: 'restore' })
  assert.deepEqual(calls.at(-1), ['dye', 'undo'])
  assert.match((await use('tap_pool', { x: 0, z: -2 })).error, /no open water/)
  assert.deepEqual(await use('tap_pool', { x: 0, z: 2 }), { tapped: { x: 0, z: 2 } })
  assert.match((await use('use_stick', { action: 'into_fire' })).error, /no campfire/)
  assert.deepEqual(await use('use_stick', { action: 'pick_up' }), { done: 'pick_up', stick: 'Held' })
})

test('every music response can be applied, and the next one replaces the last', async () => {
  const { host, use } = real()
  for (const { name } of responses) {
    const answer = await use('respond_to_music', { response: name })
    assert.ok(!answer.error, `${name}: ${answer.error}`)
    assert.match(answer.note, /No audio is connected/)
  }
  host.settings = { ...defaults }
  host.input = 'Tab'
  const { results: [bass] } = await use('find_music_responses', { query: 'bass hits' })
  assert.deepEqual((await use('respond_to_music', { response: bass.name })).nowFollowing.sort(), [...bass.moves].sort())
  await use('respond_to_music', { response: 'Cymbals' })
  assert.ok(!host.settings.routes.foam, 'the bass look is gone')
  assert.ok(host.settings.routes.rippleGlint)
  assert.match((await use('respond_to_music', { response: 'Bass hits', parts: 'Include picture' })).error, /no picture of its own/)
})

test('sound effects change their order, and a verse its words', async () => {
  const { host, use } = real()
  const tracks = await use('read_effects')
  assert.equal(tracks[0].track, 'Master')
  const [, { track, canTake }] = tracks
  assert.deepEqual((await use('order_effects', { track, effects: [canTake[2], canTake[0]] })).effects, [canTake[2], canTake[0]])
  assert.deepEqual((await use('order_effects', { track, effects: [] })).effects, [])
  assert.deepEqual(effectOrder(host.settings, 'Master'), tracks[0].effects)
  const effects = ['EQ+', 'Tape', 'EQ']
  assert.deepEqual((await use('order_effects', { track: 'Master', effects })).effects, effects)
  const board = host.settings.vintageFX.Master['EQ+']
  assert.ok(board.on && board.values)
  host.settings = { ...host.settings, vintageEQ: { Master: board }, vintageFX: null, effectChains: { Master: ['Tape'] } }
  assert.deepEqual((await use('read_effects'))[0].effects, ['EQ+', 'Tape'])
  assert.deepEqual((await use('order_effects', { track: 'Master', effects: ['Tape', 'EQ+'] })).effects, ['Tape', 'EQ+'])
  assert.equal(host.settings.vintageEQ, null)
  assert.deepEqual(host.settings.vintageFX.Master['EQ+'], board)
  assert.match((await use('order_effects', { track, effects: ['EQ', 'EQ'] })).error, /at most once/)
  const { verse, words } = await use('read_verse')
  const edited = await use('edit_verse', { verse, repeat: [1], rest: [2], landing_word: words.length })
  assert.deepEqual(edited.words.slice(0, 2).map(({ plays }) => plays), ['Repeat', 'Rest'])
  assert.equal(edited.landingWord, words.length)
  host.settings = { ...host.settings, audioScriptureLand: 0 }
  assert.equal((await use('read_verse', { verse })).landingWord, 1)
  assert.deepEqual((await use('edit_verse', { verse, repeat: [2] })).words.slice(0, 2).map(({ plays }) => plays), ['Play', 'Repeat'])
  for (const input of [{ verse }, { verse, rest: [words.length + 1] }, { verse, rest: [1], repeat: [1] }, { verse: 'Nothing', rest: [1] }]) assert.ok((await use('edit_verse', input)).error)
})

test('the verse selector rounds like the player for both reading and editing', async () => {
  const { use } = shell()
  const { verses } = await use('read_verse')
  for (const value of [0.49, 0.5, verses.length - 1.25]) {
    const change = await use('change_settings', { settings: { audioScriptureCut: value } })
    assert.equal(change.error, undefined)
    const selected = verses[Math.round(value)]
    assert.equal((await use('read_verse')).verse, selected)
    assert.equal((await use('edit_verse', { repeat: [1] })).verse, selected)
    assert.equal((await use('read_verse', { verse: selected })).words[0].plays, 'Repeat')
  }
})

test('a picked landing uses the last title word until a word is chosen', async () => {
  const { host, use } = shell()
  host.settings = { ...host.settings, audioScriptureCut: 0, audioScriptureLand: 2 }
  // The first reading has a title that ends on word seven.
  assert.equal((await use('read_verse')).landingWord, 7)
  assert.equal((await use('edit_verse', { repeat: [1] })).landingWord, 7)
  assert.equal((await use('edit_verse', { landing_word: 2 })).landingWord, 2)
  assert.equal((await use('read_verse')).landingWord, 2)
})

test('first and last landing choices round before they override a picked word', async () => {
  const { host, use } = shell()
  const { words } = await use('edit_verse', { landing_word: 2 })
  for (const [setting, expected] of [[0.25, 1], [0.5, words.length], [1.25, words.length], [1.5, 2]]) {
    host.settings = { ...host.settings, audioScriptureLand: setting }
    assert.equal((await use('read_verse')).landingWord, expected)
  }
})

test('scenes morph, step and are made up', async () => {
  const { calls, use } = shell()
  await use('morph_scene', { scene: presets[3].name, seconds: 6 })
  assert.deepEqual(calls.at(-1), ['morphTo', 3, { mode: 'Soft morph', hold: 0, out: 3, in: 3 }])
  assert.ok((await use('morph_scene', { scene: presets[3].name, transition: 'Cut' })).error)
  await use('step_scene', { to: 'previous' })
  assert.deepEqual(calls.at(-1), ['browse', 'previous'])
  const { inputSchema: { properties } } = agentTools.find(({ name }) => name === 'randomize_scene')
  for (const style of properties.style.enum) for (const amount of properties.amount.enum) {
    await use('randomize_scene', { style, amount, seed: 'same', keep: ['Camera'] })
    const [name, options] = calls.at(-1)
    assert.deepEqual([name, options.recipe, options.wild, options.remix], ['shuffle', style, amount === 'wild', amount === 'remix'])
    if (style !== properties.style.enum[1]) continue
    const make = () => JSON.stringify(randomScene(preset(0), { ...options, currentIndex: 0 }).settings)
    assert.equal(make(), make(), 'the same words make the same scene')
  }
  assert.ok((await use('randomize_scene', { keep: ['Everything'] })).error)
  await use('restart_motion', { what: 'automation' })
  assert.deepEqual(calls.at(-1), ['restart', 'automation'])
})

test('an agent chooses what follows the tour', async () => {
  const { host, use } = shell({ playing: tours[0] })
  for (const at_the_end of ['Stop', 'Loop', 'Random']) assert.equal((await use('follow_tour', { at_the_end })).atTheEnd, at_the_end)
  assert.ok((await use('follow_tour', { at_the_end: 'Another tour' })).error)
  host.playing = undefined
  assert.match((await use('follow_tour', { at_the_end: 'Loop' })).error, /No tour is playing/)
})

test('an agent can look closely, but not listen through the numbers', async () => {
  const { calls, host, use } = shell({ settings: { ...defaults, gravity: 9.81 }, live: { ...defaults, gravity: 3 } })
  assert.deepEqual(await use('read_picture_at', { x: 50, y: 50 }), { colour: '#336699', is: 'Fern', detail: 'Wind', zone: 'Plants', position: '3 m', metres: [1.23, 0, 2] })
  host.look = async () => undefined
  assert.match((await use('read_picture_at', { x: 50, y: 50 })).error, /Try again/)
  const { inputSchema: { properties } } = agentTools.find(({ name }) => name === 'read_math')
  for (const topic of properties.topic.enum) assert.ok(Array.isArray(await use('read_math', { topic })), topic)
  host.input = 'Mic'
  await use('automate_setting', { key: 'bloom', from: 10, to: 60, source: 'bass' })
  host.settings = { ...host.settings, riverEnabled: true, dyeEnabled: true, path: 'Orbit' }
  for (const [name, input] of [['read_math', { topic: 'Waves' }], ['read_picture_at', { x: 1, y: 1 }]]) assert.match((await use(name, input)).error, /how loud/)
  assert.equal((await use('get_status')).camera, null)
  // The same answer whether it worked or not.
  const release = await use('use_dye', { action: 'release' }), tap = await use('tap_pool', { x: 0, z: 2 })
  host.dye = host.tapPool = () => false
  assert.deepEqual([await use('use_dye', { action: 'release' }), await use('tap_pool', { x: 0, z: 2 })], [release, tap])
  await use('use_loupe', { x: 25, y: 50, zoom: 6 })
  assert.deepEqual(calls.at(-1), ['setLoupe', { zoom: 6, pinned: true }, 0.25, 0.5])
  assert.deepEqual(await use('use_loupe', { open: false }), { open: false })
  assert.ok((await use('use_loupe', { x: 5 })).error)
  assert.deepEqual(await use('pick_tool', { tool: 'Pour' }), { tool: 'Pour' })
  host.settings = { ...host.settings, riverEnabled: false }
  assert.match((await use('set_screen', { action: 'river_view' })).error, /upstream river/)
})

test('selected Water lanes and music bands keep different names', async () => {
  const { host, use } = shell({ input: 'Water' })
  const set = source => use('automate_setting', { key: 'flow', from: 1, to: 10, source })
  const read = async () => (await use('get_settings', { keys: ['flow'] }))[0].automation[0]
  for (const [index, source] of ['water_input', 'water_crest', 'water_impact', 'water_spray'].entries()) {
    host.input = 'Water'
    assert.equal((await set(source)).automation?.[0].source, source)
    assert.equal(host.settings.chainLanes.flow ?? 0, index)
    assert.equal((await read()).source, source)
    assert.equal((await read()).hears, undefined)
    const music = ['music', 'bass', 'midrange', 'treble'][index]
    const before = host.settings
    assert.match((await set(music)).error, /Water/)
    host.input = 'Mix'
    assert.equal((await read()).source, music)
    assert.match((await set(source)).error, /Water/)
    assert.equal(host.settings, before)
  }
  host.input = 'Water'
  assert.equal((await set('impact')).automation[0].source, 'impact')
  assert.equal(host.settings.chainLanes.flow, 5)
})
test('an empty camera request leaves the active path alone', async () => {
  const { host, use } = shell()
  const before = host.view
  assert.match((await use('move_camera', {})).error, /target/)
  assert.equal(host.view, before)
})
test('randomizing reports the scene from before a synchronous change', async () => {
  const { use } = shell({ scene: 'Before', shuffle() { this.scene = 'After' } })
  assert.equal((await use('randomize_scene', {})).startedFrom, 'Before')
})
test('read_boulders reports placed stones and clearing', async () => {
  const { use } = shell()
  const pile = [{ place: 1, shape: 'Tooth', material: 'Slate', turn: 90 }]
  await use('place_boulders', { boulders: pile })
  assert.deepEqual((await use('read_boulders')).boulders, pile)
  await use('place_boulders', { boulders: [] })
  assert.deepEqual((await use('read_boulders')).boulders, [])
})

test('search covers every matching result with a stable offset and validates whole page sizes', async () => {
  const { use } = shell()
  for (const [name, query] of [
    ['find_apps', {}], ['find_scenes', {}], ['find_tours', {}], ['find_articles', {}],
    ['find_articles', {order:'highest'}], ['find_music_responses', {}], ['find_settings',{query:'gain'}],
  ]) {
    const read = async limit => {
      let offset = 0, result = [], count
      do {
        const page = await use(name, { ...query, offset, limit })
        assert.equal(page.error, undefined, name)
        if (count === undefined) count = page.found
        assert.equal(page.found, count)
        assert.ok(page.results.length <= limit)
        result.push(...page.results)
        offset = page.nextOffset
        assert.equal(offset, result.length < count ? result.length : undefined)
      } while (offset !== undefined)
      assert.equal(result.length, count)
      assert.ok(count > 10, name)
      return result
    }
    const result = await read(50)
    assert.deepEqual(await read(17),result)
    assert.equal(new Set(result.map(r => JSON.stringify(r))).size, result.length)
    assert.deepEqual((await use(name,{ ...query,offset:result.length })).results, [])
    for (const where of [{ offset: -1 }, { offset: .5 }, { limit: 2.5 }])
      assert.ok((await use(name,{...query,...where})).error, name)
  }
})

test('withdrawn tools and cancelled calls leave the scene alone, including a pending picture read', async t => {
  t.after(() => { delete globalThis.document })
  const offered = new Map()
  globalThis.document = { modelContext: { registerTool(tool) { offered.set(tool.name,tool) } } }
  let waiting
  const { host, calls } = shell({ look(x,y,signal) {
    waiting = signal
    if (!signal) return undefined
    return new Promise(resolve => signal.addEventListener('abort', () => resolve(undefined),{once:true}))
  } })
  const page = new AbortController(), request = new AbortController()
  await offerTools(host,page.signal)
  const tool = offered.get('randomize_scene')
  const pending = offered.get('read_picture_at').execute({x:5,y:4},{signal:request.signal})
  request.abort()
  assert.match((await pending).error,/cancelled/)
  assert.equal(waiting.aborted, true)
  assert.match((await tool.execute({}, {signal:request.signal})).error,/cancelled/)
  for (const input of [null, [], 4, 'wrong']) assert.match((await tool.execute(input)).error,/object/)
  const reading = offered.get('read_picture_at').execute({ x: 3, y: 6 })
  page.abort()
  assert.match((await reading).error, /cancelled/)
  assert.match((await tool.execute({})).error,/no longer/)
  offered.clear()
  await offerTools(host,page.signal)
  assert.equal(offered.size,0)
  assert.deepEqual(calls,[])
})

test('Glue macro endpoints must be valid detector or circuit IDs even when the macro starts in the middle', async () => {
  const keys = Object.keys(controls).filter(key => /Glue(Source|Model)$/.test(key) && availableTarget(key))
  assert.ok(keys.includes('audioGlueSource'))
  assert.ok(keys.includes('audioGlueModel'))
  for (const key of keys) {
    const { use, host, calls } = shell()
    const edit = (from, to, position) => use('edit_macro', { number: 1, targets: [{ key, from, to }], position })
    for (const [from, to, at] of [[0.5, 5, 0], [0.5, 5, 50], [1, 4.5, 50]]) {
      assert.match((await edit(from, to, at)).error ?? '', /whole number/, key)
    }
    assert.equal(calls.length, 0, key)
    assert.equal((await edit(0, 5, 50)).key, 'macro1', key)
    const reopened = validateSettings(JSON.parse(JSON.stringify(host.settings)))
    const [target] = reopened.macroMap[0].targets
    assert.deepEqual([0, 50, 100].map(at => targetValue(target, at)), [0, 3, 5], key)
  }
})

test('a partial camera edit passes only supplied fields to the camera and validates before moving', async () => {
  const moved = []
  const { use } = shell({ moveCamera(change) { moved.push(change) } })
  assert.ok((await use('move_camera', { azimuth: 17, distance: 39 })).error)
  await use('move_camera', { azimuth: 17 })
  await use('move_camera', { elevation: 0 })
  await use('move_camera', { target: [0, 0, 0] })
  assert.deepEqual(moved, [{ azimuth: 17 }, { elevation: 0 }, { target: [0, 0, 0] }])
})

test('longest drop ranks a measured plunge ahead of a taller unmeasured staircase', async () => {
  const { use } = shell()
  const find = order => use('find_articles', { query: 'South America', order, limit: 50 })
  const drops = await find('longest_drop')
  assert.equal(drops.results[0].title, 'Angel Falls')
  assert.ok(!drops.results.some(row => row.title.includes('Yumbilla')))
  assert.ok((await find('highest')).results.some(row => row.title.includes('Yumbilla')))
})

test('a mix waiting for B reports loading and cannot silently edit or apply A', async () => {
  const { use, calls, host } = shell({
    waitingForMix: true,
    mix: { a: 'A', b: 'B', position: 90, moving: true },
  })
  assert.equal((await use('get_status')).loading, true)
  assert.match((await use('change_settings', { settings: { rain: 88 } })).error, /loading/)
  assert.match((await use('finish_mix', { action: 'apply' })).error, /loading/)
  assert.equal(calls.length, 0)
  assert.equal((await use('finish_mix', { action: 'cancel' })).mix, null)
  host.waitingForMix = false
  assert.equal((await use('get_status')).loading, false)
  assert.equal((await use('change_settings', { settings: { rain: 88 } })).values.rain, 88)
})

function controller() {
  const d = new Devices(() => assert.fail('A script must never fire a physical command'))
  const shown = []
  const bindings = { read: () => d.state(), save: profile => d.install(profile), async show(view) { shown.push(view) } }
  const repl = new SceneScript()
  const app = { bindings: bindings.read }
  const run = code => repl.run(code, defaults, app)
  const complete = code => repl.complete(code, code.length, defaults, app).options
  const session = shell({ bindings })
  const edit = (...edits) => session.use('edit_bindings', { edits })
  return { d, run, edit, shown, complete, ...session }
}

test('search and inspect gamepad and keyboard controls without exposing pad IDs or live key presses', async () => {
  const { d, use } = controller()
  d.poll([{ index: 0, connected: true, id: 'private device model', mapping: '', axes: [0,0], buttons: [] }])
  d.sample('key:!', 1)
  const state = await use('get_bindings', { source: 'pad:b11' })
  assert.equal(state.connected, 1)
  assert.equal(state.deadZone, 16)
  assert.equal(state.results[0].outputs.length, 3)
  assert.ok(!JSON.stringify(state).includes('private device model'))
  assert.deepEqual((await use('find_binding_controls', { kind:'inputs', query:'key:!' })).results, [])
  const find = async (kind, query) => (await use('find_binding_controls', { kind, query })).results.map(row => row.id)
  assert.deepEqual(await find('inputs','R3'), ['pad:b11'])
  assert.ok((await find('inputs', 'raw:a1-')).includes('raw:a1-'))
  assert.deepEqual(await find('inputs', 'Space'), ['key: '])
  assert.ok((await find('outputs', 'spray')).includes('-spray'))
  assert.ok((await find('outputs', 'Zoom')).includes('closer'))
  assert.ok((await find('outputs', 'Pause')).includes('pause'))
})

test('the pilot supplies connected channels without routing to the scene or revealing held inputs', async () => {
  const { d, run, use } = controller()
  const pilot = new Devices(() => assert.fail('Pilot inputs cannot trigger scene commands'))
  pilot.routes = {}
  const pad = { index:0, connected:true, id:'private flight device', mapping:'', axes:[0,0], buttons:[] }
  pilot.poll([pad])
  pilot.poll([{ ...pad, axes:[0,-.9] }])
  pilot.sample('key:!', 1)
  const assignments = new Map([['pad:b7','Climb'], ['raw:a1-','Forward']])
  d.delegate = { app:'PATHFINDER', device:pilot, assignments }
  const state = await use('get_bindings', { source:'pad:b11' })
  assert.equal(state.connected, 1)
  assert.equal(state.routingApp, 'PATHFINDER')
  assert.equal(state.results[0].routingAction, null)
  const trigger = await use('get_bindings', { source:'pad:b7' })
  assert.equal(trigger.results[0].routingAction, 'Climb')
  assert.equal(trigger.results[0].outputs[0].target, 'closer')
  const rows = run('bindings("pad:b7")').lines
  assert.ok(rows.some(row => row.text === 'PATHFINDER · Climb' && row.note === 'Scene outputs paused'))
  assert.ok(rows.some(row => row.text.startsWith('pad:b7 → closer')))
  assert.ok(run('bindings("raw:a1-")').lines.some(row => row.text === 'PATHFINDER · Forward' && row.note === 'No scene outputs'))
  d.state().routing.assignments.clear()
  assert.equal(assignments.size, 2)
  assert.equal(state.results[0].outputs.length, 3)
  assert.ok(!JSON.stringify(state).includes(pad.id))
  assert.ok(run('gamepads()').lines.some(row => row.note === '1 connected · PATHFINDER'))
  const find = async query => (await use('find_binding_controls', { kind:'inputs', query })).results.map(row => row.id)
  assert.deepEqual(await find('key:!'), [])
  assert.ok((await find('raw:a1-')).includes('raw:a1-'))
  assert.ok(d.monitor.device.level('raw:a1-') > .8)
  assert.equal(d.level('raw:a1-'), 0)
  assert.equal(d.busy, false)

  d.test(true)
  assert.equal(d.monitor, undefined)
  assert.equal(d.state().connected, 0)
  d.poll([pad])
  assert.equal(d.state().routing, undefined)
  assert.equal((await use('get_bindings', { source:'pad:b7' })).results[0].routingAction, undefined)
  assert.ok(run('gamepads()').lines.some(row => row.note === '1 connected · Test'))
  d.test(false)
  d.learn = () => {}
  assert.equal(d.state().routing, undefined)
  d.learn = undefined
  assert.equal(d.state().routing.app, 'PATHFINDER')
  d.enabled = false
  assert.equal(d.state().connected, 0)
  d.enabled = true
  pilot.poll([])
  assert.equal(d.state().connected, 0)
  assert.deepEqual(await find('raw:a1-'), [])
  delete d.delegate
  assert.equal(d.state().routing, undefined)
})

test('one profile edit commits a fan-out, an update and options without overwriting adjacent outputs', async () => {
  const { d, edit, use } = controller()
  const source = 'pad:b7', add = { action:'set', source, target:'+spray' }
  const original = d.routes['pad:b11']
  const result = await edit({ ...add, amount:55, shape:'Early', attack:140, release:720 },
    { ...add, target:'-mist', shape:'S-curve', amount:40, mode:'Adjust' },
    { action:'gamepads', deadZone:22, enabled:false })
  assert.equal(result.applied, 3)
  assert.equal(result.revision, 1)
  assert.equal(result.deadZone, 22)
  assert.equal(result.enabled, false)
  assert.deepEqual(d.routes[source].map(row => row.target), ['closer', '+spray', '-mist'])
  await edit({ ...add, amount:24 })
  assert.equal(d.routes['pad:b11'], original)
  assert.deepEqual(d.routes[source][1], { target:'+spray', amount:24, shape:'Early', attack:140, release:720, mode:'Hold' })
  assert.match((await use('edit_bindings', { revision:1, edits:[{action:'reset'}] })).error, /changed/)
  assert.match((await edit({ action:'move', source, to:'key:j' })).error, /already/)
  assert.equal(d.revision, 2)
  await edit({ ...add, action:'remove' }, { action:'move', source, to:'key:-' })
  assert.equal(d.routes[source], undefined)
  assert.deepEqual(d.routes['key:-'].map(row => row.target), ['closer', '-mist'])
  await edit({ action:'clear', source:'key:-' })
  assert.equal(d.routes['key:-'], undefined)
  await edit({ action:'reset' })
  assert.equal(d.enabled, true)
  assert.equal(d.deadZone, .16)
  assert.equal(d.routes[source][0].target, 'closer')
})

test('invalid, blocked and stale writes leave routes, live holds and keyboard shortcuts untouched', async () => {
  const { d, edit, host, use } = controller()
  const change = { action:'set', source:'pad:b7', target:'+spray' }
  const before = structuredClone(d.routes)
  d.sample('pad:b7', .55)
  for (const bad of [
    null, [], {}, {action:'reset', force:true}, {action:'gamepads', enabled:0}, {action:'gamepads', deadZone:4},
    {action:'move', source:'pad:b7', to:'__proto__'}, {action:'gamepads'}, {action:'clear', source:'key:-'},
    ...[{ source:'pad:b07' }, { source:'key:?' }, { source:'key:A' }, { source:'__proto__' }, { target:'toString' },
      { target:'spray' }, { target:'pause', amount:0 }, { target:'pause', attack:10 }, { target:'closer', mode:'Adjust' },
      { shape:'Steeper' }, { amount:101 }, { attack:.4 }, { release:4001 }, { mode:'Toggle' }, { value:10 }]
      .map(fields => ({...change,...fields})),
  ]) assert.match((await edit(change,bad)).error, /Edit 2:/, JSON.stringify(bad))
  assert.ok((await edit(...Array(65).fill(change))).error)
  d.learn = () => {}
  assert.match((await edit(change)).error, /Learn/)
  d.learn = undefined
  host.blocked = 'Blocked'
  assert.equal((await edit(change)).error, host.blocked)
  assert.equal((await use('show_binding',{source:change.source})).error, host.blocked)
  assert.equal((await use('get_bindings')).revision, 0)
  assert.deepEqual(d.routes, before)
  assert.equal(d.level('pad:b7'), .55)
  assert.equal(d.shortcut('json'), 'J')
})

test('preview uses the real threshold, curve, attack and release without touching the active Test session', async () => {
  const { d, edit, use, shown } = controller()
  const source = 'key:-'
  await edit({ action:'set', source, target:'pause', amount:72, shape:'Late' },
    { action:'set', source, target:'+spray', amount:40, attack:200, release:400, shape:'Early' })
  d.test(true)
  d.tryInput('pad:b7', .36)
  const preview = level => use('get_binding_preview', { source, level, holdMs:100, releaseMs:100 })
  assert.deepEqual((await preview(88)).outputs, [
    { target:'pause', held:100, released:0 }, { target:'+spray', held:30, released:17.5 },
  ])
  assert.equal((await preview(80)).outputs[0].held, 0)
  assert.ok((await preview(-1)).error)
  assert.equal(d.level('pad:b7'), .36)
  assert.equal(d.level(source), 0)
  assert.equal(d.testing, true)
  assert.equal(shown.length, 0)
  await use('show_binding',{ source, level:68 })
  await use('show_binding',{ source, endTest:true })
  assert.ok((await use('show_binding',{source, level:68, endTest:true})).error)
  assert.deepEqual(shown, [{ source, test:68 },{ source, test:null }])
})

test('WaterfallScript and WebMCP see each other’s outputs, with one commit per successful WaterfallScript submission', async () => {
  const { d, run, edit, use, complete } = controller()
  const source = 'pad:b7'
  await edit({ action:'set', source, target:'+spray', amount:55, shape:'Early', attack:140 })
  const answer = run(`bindInput("pad:b7", "+spray", { release: 720 })
    bindInput("pad:b7", "-mist", { amount: 40, shape: "S-curve", mode: "Adjust" })
    gamepads({ enabled: false, deadZone: 24 })
    bindingPreview("pad:b7", 68, { holdMs: 500, releaseMs: 120 })
    showBinding("pad:b7", 68)`)
  assert.equal(d.revision, 1)
  assert.equal(d.routes[source].length, 2)
  assert.ok(answer.lines.some(row => row.text.includes('49.368%')), JSON.stringify(answer.lines))
  assert.deepEqual(answer.showBinding, {source, test:68})
  d.install(answer.bindings)
  const read = await use('get_bindings', {source})
  assert.equal(read.deadZone, 24)
  assert.equal(read.enabled, false)
  assert.equal(read.revision, 2)
  assert.equal(read.results[0].outputs[1].attack, 140)
  assert.equal(read.results[0].outputs[2].mode, 'Adjust')
  assert.match(run('bindings("pad:b7")').lines[2].text, /-mist/)
  assert.ok(run('bindingTargets("zoom")').lines.some(row => row.text.includes('closer')))
  assert.ok(run('bindingInputs("R3")').lines.some(row => row.text.includes('pad:b11')))
  assert.ok(complete('bindInput("pad:b1').some(row => row.text === 'pad:b11'))
  assert.ok(complete('bindInput("pad:b7", "').length <= 64)
  assert.deepEqual(complete('unbindInput("pad:b7", "').map(row => row.text), ['closer', '+spray', '-mist'])
  assert.ok(complete('bindInput("pad:b7", "+spr').some(row => row.text === '+spray'))
  assert.ok(complete('bindInput("pad:b7", "+spray", { shape: "Ea').some(row => row.text === 'Early'))
  assert.equal(run('showBinding("pad:b7", null)').showBinding.test, null)
  const move = run('unbindInput("pad:b7", "+spray"); moveBindings("pad:b7", "key:-")')
  assert.deepEqual(move.bindings.routes['key:-'].map(row => row.target), ['closer','-mist'])
  assert.equal(run('resetBindings("defaults")').bindings.routes[source].length, 1)
})

test('a later error rolls back staged mappings, settings, window requests and previews together', () => {
  const { run, d } = controller()
  const good = 'flow(10); bindInput("key:-", "pause"); showBinding("key:-", 100); '
  for (const bad of ['gamepads({ deadZone: 80 })', 'gamepads({ enabled: 1 })', 'resetBindings()', 'missing()',
    'bindInput("key:", "pause")', 'bindInput("key:j", "pause", { amount: 10, amount: 40 })',
    'bindInput("key:j", "pause", { attack: 100 })', 'moveBindings("key:-", "pad:b0")', 'bindingPreview("key:j", -1)']) {
    const answer = run(good + bad)
    assert.equal(answer.lines[0].wrong, true, bad)
    assert.deepEqual(answer.patch, {})
    assert.equal(answer.bindings, undefined)
    assert.equal(answer.showBinding, undefined)
  }
  assert.equal(run('bindings("key:-")').bindings, undefined)
  assert.equal(d.revision, 0)
})

test('a batch saves once, survives reload and reports when a new edit is session-only', async t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let stored, writes = 0, denied = false
  Object.defineProperty(globalThis, 'localStorage', { configurable:true, value: {
    getItem: () => stored,
    setItem: (_, value) => {
      writes++
      if (denied) throw Error('No storage')
      stored = value
    },
  } })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  })
  const { d, edit, use } = controller()
  const source = 'key: '
  const change = { action:'set', source, target:'+spray', amount:32, shape:'Early' }
  const options = { action:'gamepads', enabled:false, deadZone:26 }
  const initial = await edit(options, change)
  assert.equal(initial.saved,true)
  assert.equal(writes,1)
  assert.ok((await edit(options, { ...change, amount:101 })).error)
  assert.equal(writes,1)
  const restored = new Devices(() => assert.fail())
  restored.restore()
  assert.deepEqual(restored.routes, d.routes)
  assert.equal(restored.routes[source].length,2)
  assert.equal(restored.deadZone,.26)
  assert.equal(restored.enabled,false)
  denied = true
  assert.equal((await edit({ ...change, amount:64 })).saved,false)
  assert.equal((await use('get_bindings',{source})).results[0].outputs[1].amount,64)
  assert.equal(writes,2)
  restored.restore()
  assert.equal(restored.routes[source][1].amount,32)
})

function connectedScene(more = {}) {
  const devices = new Devices(() => {})
  const { calls, host, use } = shell({
    bindings: { read: () => devices.state(), save: p => devices.install(p), async show() {} },
    ...more,
  })
  const controller = new AbortController()
  const waterfallScript = createWaterfallScript(host, {
    signal: controller.signal, view: () => ({ tours: () => tours }),
    playback: play => calls.push(['playback', play]),
  })
  const api = connectWaterfallScript({ waterfallScript })
  const language = new SceneScript()
  const enter = text => language.run(text, host.settings, { automation: simulatorCommands(host, controller.signal) })
  return { host, api, use, enter, calls, controller }
}

test('the Core connection, script prompt and Studio use the same command catalog and validations', async () => {
  const { api, use, enter, host } = connectedScene()
  assert.throws(() => connectWaterfallScript(null), /running/)
  assert.deepEqual(api.commands.map(c => c.name), agentTools.map(c => c.name))
  const choices = documentation('simulator').flatMap(item => item.picks ?? []).map(pick => pick.text)
  for (const { name, inputSchema, readOnly } of api.commands) {
    assert.ok(choices.includes(name), name)
    assert.equal(readOnly, !!agentTools.find(tool => tool.name === name).annotations.readOnlyHint)
    assert.ok(examples[name], name)
    assert.ok(documentation(name)[0].fill, name)
    assert.equal(enter(name).errorOffset, undefined, name)
    assert.deepEqual(Object.keys(inputSchema.properties), Object.keys(agentTools.find(tool => tool.name === name).inputSchema.properties))
  }
  const copy = api.commands.find(c => c.name === 'do_action')
  copy.inputSchema.properties.action.enum.push('secret')
  assert.ok(!api.commands.find(c => c.name === 'do_action').inputSchema.properties.action.enum.includes('secret'))
  await assert.rejects(api.call('constructor'), /Unknown simulator/)
  const view = await api.call('get_status')
  view.camera.target[0] = 33
  assert.equal(host.view.target[0], 0)
  assert.deepEqual(await use('get_status'), await api.call('get_status'))
  assert.equal(enter('get_status().camera.target[1]').lines[0].text, '2')
  assert.equal(enter('get_status().scene').lines[0].text, '"Golden Hour"')
  assert.equal(enter('get_status({ extra: 3 })').lines[0].wrong, true)
  assert.equal(enter('get_status({ extra: 3 })').lines[0].text.endsWith((await use('get_status', { extra: 3 })).error), true)
  assert.match(new SceneScript().run('get_status()', defaults).lines[0].text, /running WaterfallSim/)
})

test('every simulator help example runs through a public SDK session in a compatible scene', async () => {
  for (const { name } of agentTools) {
    const { api } = connectedScene({
      tour: { name: tours[0].name, scene: 1, scenes: tours[0].cues.length, held: false },
      playing: tours[0], history: new EditHistory(0, { ...defaults }),
      mix: { a: 'A', b: 'B', position: 0, moving: false },
      ...(name === 'use_dye' && { settings: { ...defaults, riverEnabled: true, dyeEnabled: true } }),
    })
    const session = api.session()
    if (name === 'stop_automation') await session.run(examples.automate_setting)
    await assert.doesNotReject(session.run(examples[name]), name)
  }
})

test('real pool impacts and surge uniforms come from the same WaterfallSim actions at the prompt and in the SDK', async () => {
  const sim = new Simulation()
  const settings = { ...defaults, hardFloor: false, surgePattern: '' }
  const { api, enter } = connectedScene({
    settings, tapPool: (x,z) => sim.touchPool(x,z,settings),
    surge: (across, size) => sim.sendSurge(across, size, settings),
  })
  assert.equal(sim.impacts.length, 0)
  assert.equal(enter('tap_pool({ x: 0, z: 3 })').errorOffset, undefined)
  assert.equal(sim.impacts.length, 1)
  const script = api.session()
  assert.deepEqual((await script.run('send_surge({ across: -30, size: 1.5 })')).value.sent, { across: -30, size: 1.5 })
  // Far enough apart for both to start in the same frame.
  await api.call('send_surge', { across: 90, size: .5 })
  // A newly sent push appears only after the water has advanced.
  sim.advance(1 / 60, settings)
  const pulses = sim.surges.uniforms(settings, sim.transit.cycles, sim.transit.seconds)
  assert.deepEqual([pulses[8], pulses[10], pulses[12], pulses[14]], [-.3, 1.5, .9, .5])
  assert.ok(pulses[9] > 0 && pulses[13] > 0)
  assert.equal(settings.flow, defaults.flow)
})

test('interactive and SDK sessions share live state, never bindings or raw host objects', async () => {
  const { api, enter, calls, host } = connectedScene()
  const a = api.session(), b = api.session()
  const init = a.run('const desired = 15')
  const change = a.run('flow(desired)')
  await init
  assert.equal((await change).value, 15)
  assert.equal(enter('flow()').lines[0].text, 'flow 15 m³/s')
  await assert.rejects(b.run('desired'), /Unknown name/)
  assert.equal(enter('desired').lines[0].wrong, true)
  assert.equal((await b.run('get_settings({keys:["flow"]})[0].value')).value, 15)
  await api.call('change_settings', { settings: { flow: 10 } })
  assert.equal((await a.run('flow()')).value, 10)
  await a.run('if (!get_status().paused) move_camera({ azimuth: 35, target: [1,2,3] })')
  assert.equal(host.view.azimuth, 35)
  assert.deepEqual((await b.run('get_status().camera.target')).value, [1,2,3])
  await b.run('const storm = (n) => repeat_surges({ pushes: [{ across: n, moment: 50 }], round_seconds: 8 })')
  await b.run('storm(12)')
  assert.equal(host.settings.surgeRound, 8)
  assert.ok(host.settings.surgePattern)
  await b.run('flow(20, 3)')
  assert.equal(calls.at(-1)[0], 'glide')
  assert.deepEqual(calls.at(-1)[1].get('flow'), { to: 20, seconds: 3 })
  await a.run('mix_scenes({scene:"Hidden Sanctuary",position:25})')
  assert.deepEqual(calls.at(-1), ['moveMix', .25])
  await a.run('finish_mix({action:"cancel"})')
  assert.equal(host.mix, undefined)
  await a.run('play("The Grand Tour")')
  assert.equal(calls.at(-1)[1].tour.name, 'The Grand Tour')
  assert.equal((await a.run('() => flow()')).value, undefined)
  await assert.rejects(a.run('slider("flow")'), /window/)
})

test('a failed script cannot dispatch an action, smuggle a callback or bypass a blocked scene', async () => {
  const { api, calls, host, controller, enter } = connectedScene()
  const session = api.session()
  for (const source of [
    'send_surge(); missing()', 'rain(20); send_surge()', 'send_surge(); send_surge()',
    'do_action({ action: "splash" }); flow(-100)', 'move_camera({target:[1,2]})',
    'send_surge({ across: 101 })', 'send_surge({ size: undefined })',
    'send_surge({ size: () => 1 })', 'tap_pool({x:0,z:slider("flow")})',
    'send_surge({ __proto__: 1 })', 'send_surge({ surprise: 1 })',
    'let big = "x"; for (let i = 0; i < 17; i++) big = [big,big]; place_boulders({boulders:big})',
  ]) await assert.rejects(session.run(source), undefined, source)
  host.blocked = 'Busy picture'
  await assert.rejects(session.run('let hidden=1; flow(16)'), /Busy picture/)
  await assert.rejects(session.run('hidden'), /Unknown name/)
  await assert.rejects(api.call('tap_pool', { x: 0, z: 3 }), /Busy picture/)
  assert.match(enter('send_surge()').lines[0].text, /Busy picture/)
  assert.equal((await session.run('get_status().scene')).value, host.scene)
  host.blocked = undefined
  host.waitingForMix = true
  await assert.rejects(session.run('send_surge()'), /other side/)
  controller.abort()
  await assert.rejects(session.run('flow(15)'), /ended/)
  await assert.rejects(api.call('get_status'), /ended/)
  assert.deepEqual(calls, [])
})

test('normal prompt edits respect the same host, mix and lifetime checks as commands and SDK edits', async () => {
  const { api, calls, host, controller, enter } = connectedScene()
  const session = api.session()
  host.blocked = 'Picture in use'
  for (const source of ['flow(12)', 'rain(70, 3)', 'scene("Victoria Falls")', 'open("events")']) {
    const answer = enter(source)
    assert.match(answer.lines[0].text, /Picture in use/, source)
    assert.deepEqual(answer.patch, {})
    await assert.rejects(session.run(source), /Picture in use/)
  }
  host.blocked = undefined
  host.waitingForMix = true
  assert.match(enter('const pendingChange = 1; flow(15)').lines[0].text, /other side/)
  assert.match(enter('pendingChange').lines[0].text, /Unknown name/)
  assert.equal(enter('get_status().loading').lines[0].text, 'true')
  await assert.rejects(session.run('flow(15)'), /other side/)
  host.waitingForMix = false
  assert.equal(enter('flow(15)').patch.flow, 15)
  controller.abort()
  assert.match(enter('flow(16)').lines[0].text, /cancelled|ended/)
  assert.deepEqual(calls, [])
})

test('non-record SDK inputs cannot silently dispatch actions with default arguments', async () => {
  const { api, calls } = connectedScene()
  for (const input of [null, [], new Map([['size', 9]]), new Date(), new Set(['size'])]) {
    await assert.rejects(api.call('send_surge', input), /object/)
  }
  assert.deepEqual(calls, [])
})

test('SDK scene JSON can round-trip realistic files without expanding the language budget', async () => {
  const json = JSON.stringify({ version: 1, settings: { data: 'x'.repeat(200_000) } })
  const { api, enter, calls } = connectedScene({ json: () => json })
  const session = api.session()
  const doc = await session.run('read_scene()')
  assert.equal(doc.value.json, json)
  assert.equal(doc.lines.length, 1)
  assert.ok(doc.lines[0].length < 512)
  assert.equal((await session.run('read_scene().json.length')).value, json.length)
  await assert.rejects(session.run('const saved = read_scene()'), /Session too large/)
  await assert.rejects(session.run('print(read_scene().json)'), /Work limit|too large/i)
  await assert.rejects(session.run('read_scene({ extra: 2 })'), /extra/)
  await assert.rejects(session.run('open_scene({ json: read_scene().json, extra: 1 })'))
  await assert.rejects(session.run('open_scene(read_scene()); missing()'))
  assert.deepEqual(calls, [])
  assert.equal(enter(examples.open_scene).errorOffset, undefined)
  await session.run('open_scene(read_scene())')
  assert.deepEqual(calls, [['openScene', json], ['openScene', json]])
})

test('SDK scene reads capture the view when called, even if another client moves it immediately', async () => {
  const { api } = connectedScene()
  const earlier = api.call('get_status')
  const move = api.call('move_camera', { azimuth: 45 })
  assert.equal((await earlier).camera.azimuth, 10)
  assert.equal((await move).azimuth, 45)
})

test('disconnect during a slow command releases the session queue without running its next edit', { timeout: 5000 }, async () => {
  const started = deferred()
  const pending = deferred()
  const { api, controller, calls, host } = connectedScene({
    async act() {
      started.resolve()
      await pending.promise
      throw Error('The old host returned late.')
    },
  })
  const session = api.session()
  const first = session.run('do_action({ action: "splash" })')
  const second = session.run('flow(17)')
  await started.promise
  const direct = api.call('do_action', { action: 'skip' })
  controller.abort()
  const results = await Promise.allSettled([first, second, direct])
  for (const result of results) {
    assert.equal(result.status, 'rejected')
    assert.match(result.reason.message, /cancelled|ended/)
  }
  pending.resolve()
  assert.equal(host.settings.flow, defaults.flow)
  assert.deepEqual(calls, [])
})

test('SDK controller selection also cancels on disconnect and preserves test levels', { timeout: 5000 }, async () => {
  const { api, host, controller } = connectedScene()
  const started = deferred(), pending = deferred()
  const views = []
  host.bindings.show = async view => {
    views.push(view)
    if (view.test === null) {
      started.resolve()
      await pending.promise
    }
  }
  const session = api.session()
  await session.run('showBinding("pad:b7", 0)')
  const closing = session.run('showBinding("pad:b7", null)')
  await started.promise
  controller.abort()
  await assert.rejects(closing, /cancelled|ended/)
  pending.resolve()
  assert.deepEqual(views, [{ source: 'pad:b7', test: 0 }, { source: 'pad:b7', test: null }])
})

test('async replies stay with the entry that requested them, even after a switch or clear', async () => {
  let resolve
  const { api, host } = connectedScene({ act: () => new Promise(done => { resolve = done }) })
  const tabs = new ScriptTerminals()
  const app = { automation: simulatorCommands(host) }
  const first = tabs.selected
  const submit = source => tabs.enter(source, host.settings, app)
  const action = submit('do_action({action:"splash"})')
  submit('flow()')
  tabs.apply({ action: 'add' })
  resolve()
  await action.pending
  assert.match(first.entries[0].lines[0].text, /"done":"splash"/)
  assert.match(first.entries[1].lines[0].text, /flow/)
  assert.equal(tabs.selected.entries.length, 0)
  const cleared = submit('do_action({action:"skip"})')
  submit('clear()')
  resolve()
  await cleared.pending
  assert.equal(tabs.selected.entries.length, 0)
  await assert.rejects(api.session().run('do_action({action:"wrong"})'), /one of/)
  const reading = await api.session().run('read_picture_at({ x: 50, y: 50 })')
  assert.equal(reading.value.colour, '#336699')
})

test('a cold WebMCP search yields and can be cancelled while the page stays in use', async t => {
  // Earlier tools and scripts have already searched the main copy.
  const cold = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}#cold-search`)
  const { host, calls } = shell()
  const offered = new Map(), page = new AbortController()
  t.after(() => {
    page.abort()
    delete globalThis.document
  })
  globalThis.document = { modelContext: { registerTool(tool) { offered.set(tool.name, tool) } } }
  await cold.offerTools(host, page.signal)

  // Spend the time budget on one item. A request cancelled between tasks
  // must never finish the index or run the search in the same turn.
  let now = 0
  const clock = t.mock.method(performance, 'now', () => ++now * 10)
  const interrupt = (name, args) => {
    const request = new AbortController()
    const answer = offered.get(name).execute(args, { signal: request.signal })
    request.abort()
    return answer
  }
  assert.equal((await interrupt('find_tours', {})).found, tours.length)
  assert.equal((await interrupt('find_settings', { query: ' ' })).found, 0)
  assert.match((await interrupt('find_settings', { query: 42 })).error, /query must be text/)
  assert.match((await interrupt('find_settings', { query: 'flow' })).error, /cancelled/)
  assert.match((await interrupt('find_scenes', {})).error, /cancelled/)
  assert.match((await interrupt('find_tours', { query: '#rain' })).error, /cancelled/)
  clock.mock.restore()

  const input = { query: 'flow rate', limit: 1 }
  const answer = await offered.get('find_settings').execute(input)
  assert.equal(answer.results[0].key, 'flow')
  assert.deepEqual(cold.simulatorCommands(host).call('find_settings', input), answer)
  assert.deepEqual(calls, [])
})
