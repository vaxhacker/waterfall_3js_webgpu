import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    contents: `
      export { agentTools, runTool } from './src/webmcp/tools'
      export { offerTools } from './src/webmcp/register'
      export { defaults } from './src/sim/settings'
      export { tours } from './src/sim/tours'
      export { EditHistory } from './src/sim/edit-history'
      export { EventLog, logger } from './src/sim/event-log'
      export { assignable, modulate } from './src/sim/modulation'
      export { readTourPatch } from './src/sim/config'
      export { entries } from './src/encyclopedia/index'
      export { preset, presets } from './src/sim/settings'
      export { applyPatch } from './src/sim/recipe'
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
const { agentTools, runTool, offerTools, defaults, tours, EditHistory, EventLog, logger, modulate, readTourPatch, entries, preset, presets, applyPatch } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

function shell(more = {}) {
  const calls = []
  const note = (name) => (...args) => { calls.push([name, ...args]) }
  const host = {
    blocked: undefined, scene: 'Golden Hour', loading: false, paused: false, sound: 'off', tour: undefined,
    settings: { ...defaults }, live: { ...defaults }, apps: new Set(['fire']),
    view: { azimuth: 10, elevation: 5, distance: 12, target: [0, 2, 0] },
    orbiting: false, gliding: new Map(), input: undefined, playing: undefined, mix: undefined, history: undefined, unrecorded: false, events: [],
    glide: note('glide'), moveMix: note('moveMix'), sweepMix: note('sweepMix'),
    startMix(index) { calls.push(['startMix', index]); this.mix = { a: this.scene, b: presets[index].name, position: 0, moving: false } },
    finishMix(action) { calls.push(['finishMix', action]); if (action !== 'keep') this.mix = undefined },
    goToStep(id) { calls.push(['goToStep', id]); this.history.line.at = id },
    change(patch) { calls.push(['change', patch]); this.settings = { ...this.settings, ...patch } },
    json: () => '{"version":1}',
    loadScene: note('loadScene'), openScene: note('openScene'), playTour: note('playTour'),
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

test('numbers move over time, and everything else changes at once', async () => {
  const { calls, host, use } = shell()
  const answer = await use('change_settings', { settings: { flow: 18, fire: true }, seconds: 30 })
  assert.deepEqual(calls, [['change', { fire: true }], ['glide', new Map([['flow', { to: 18, seconds: 30 }]])]])
  assert.deepEqual(answer, { values: { flow: defaults.flow, fire: true }, moving: { flow: 18 }, seconds: 30 })
  host.gliding = new Map([['flow', { to: 18, seconds: 30 }]])
  assert.deepEqual((await use('get_status')).moving, { flow: 18 })
  assert.ok((await use('change_settings', { settings: { flow: 1e9 }, seconds: 3 })).error)
  for (const seconds of [-1, 601, '3', Number.NaN]) assert.match((await use('change_settings', { settings: { flow: 12 }, seconds })).error, /seconds must be a number/)
  assert.equal(calls.length, 2)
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

test('settings follow the water and the music', async () => {
  const { host, use } = shell()
  assert.deepEqual((await use('automate_setting', { key: 'bloom', from: 10, to: 60, source: 'impact' })).automation, [{ source: 'impact', low: 10, high: 60 }])
  assert.equal(host.settings.chainLanes.bloom, 5)
  assert.deepEqual((await use('automate_setting', { key: 'bloom', from: 10, to: 60, source: 'impact', hits: true })).automation, [{ source: 'impact', hits: true, low: 10, high: 60 }])
  assert.equal(host.settings.chainLanes.bloom, 12)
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
  assert.deepEqual((await use('get_settings', { keys: ['bloom'] }))[0].automation, [{ source: 'music', low: 10, high: 60, reversed: true }])
  await use('automate_setting', { key: 'bloom', from: 10, to: 60, source: 'music' })
  assert.deepEqual((await use('get_settings', { keys: ['bloom'] }))[0].automation, [{ source: 'music', low: 10, high: 60 }])
  host.settings = { ...host.settings, sceneDepth: 0 }
  assert.match((await use('automate_setting', { key: 'bloom', from: 10, to: 60, source: 'rain' })).notes[0], /sceneDepth is 0/)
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
