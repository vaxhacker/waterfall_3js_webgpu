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
const { agentTools, runTool, offerTools, defaults, tours } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

function shell(more = {}) {
  const calls = []
  const note = (name) => (...args) => { calls.push([name, ...args]) }
  const host = {
    blocked: undefined, scene: 'Golden Hour', loading: false, paused: false, sound: 'off', tour: undefined,
    settings: { ...defaults }, live: { ...defaults }, apps: new Set(['fire']),
    view: { azimuth: 10, elevation: 5, distance: 12, target: [0, 2, 0] },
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
  assert.match((await use('change_settings', { flow: 12 })).error, /has no flow\. It takes settings\./)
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
