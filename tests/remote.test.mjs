// The MCP helper and the tools behind it, without a browser. The helper is
// the only part that listens on a port, so its refusals are tested as closely
// as its answers.
import { strict as assert } from 'node:assert'
import { request } from 'node:http'
import { build } from 'esbuild'
import { createHelper, pageOrigins } from '../mcp/server.mjs'
import { units } from '../mcp/service.mjs'
import tools from '../src/remote/tools.json' with { type: 'json' }

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export { runTool, toolNames } from './src/remote/run-tool'
      export { defaults, presets } from './src/sim/settings'
      export { tours } from './src/sim/tours'
      export { appDirectory } from './src/ui/app-directory'`,
  },
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error',
  loader: { '.wgsl': 'text', '.webp': 'dataurl', '.bin': 'binary', '.css': 'text' },
})
const { runTool, toolNames, defaults, presets, tours, appDirectory } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

// The helper offers exactly what the page can do.
assert.deepEqual(tools.map(({ name }) => name).sort(), [...toolNames].sort())

// ---- Tools, against a stand-in for the simulator ----
const did = []
const host = {
  ready: true, scene: presets[0].name, paused: false, sound: 'off', tour: undefined,
  settings: { ...defaults }, live: { ...defaults, flow: 3 }, apps: new Set(['mixer']),
  view: { azimuth: 0, elevation: 4, distance: 14, target: [0, 2, 0] },
  change(patch) {
    did.push(['change', patch])
    const { hdr, ...rest } = patch
    this.settings = { ...this.settings, ...rest }
  },
  loadScene: (index) => did.push(['load', index]),
  json: () => '{"version":1}', openScene: (json) => did.push(['open', json]),
  playTour: (tour) => did.push(['tour', tour.name]), controlTour: (action) => did.push(['cue', action]),
  setApp: (id, open) => did.push(['app', id, open]), act: (...all) => did.push(['act', ...all]),
  picture: async (size) => `picture-${size}`,
}
const use = async (name, args = {}) => {
  const { content: [first] } = await runTool(host, name, args)
  return first.type === 'text' && /^[[{]/.test(first.text) ? JSON.parse(first.text) : first.text ?? first
}
const last = () => did.at(-1)

assert.equal((await use('status')).scene, presets[0].name)
const flow = (await use('find_settings', { query: 'flow rate' })).results.find(({ key }) => key === 'flow')
assert.deepEqual([flow.min, flow.max, flow.unit, flow.value, flow.live], [0, 24, 'm³/s', defaults.flow, 3])
assert.deepEqual((await use('change_settings', { settings: { flow: 18, hardFloor: true } })).values, { flow: 18, hardFloor: true })
assert.deepEqual(last(), ['change', { flow: 18, hardFloor: true }], 'only the requested keys are sent')
// The simulator can decline a valid value. The answer has to say so.
assert.deepEqual((await use('change_settings', { settings: { hdr: !defaults.hdr } })).notApplied, ['hdr'])
const before = did.length
for (const settings of [{ flow: 18, rain: 1e9 }, { flow: '18' }, { flow: null }, { nope: 1 }, { constructor: 1 }, { __proto__x: 1 },
  { routes: {} }, { sky: 'Green' }, { hardFloor: 1 }, {}, [], 'flow'])
  await assert.rejects(use('change_settings', { settings }), Error, JSON.stringify(settings))
await assert.rejects(use('change_settings', { settings: { flow: 99 } }), /"min":0,"max":24.*Nothing was changed/)
assert.equal(did.length, before, 'a bad key or value leaves the whole scene alone')

await use('load_scene', { name: presets[5].name.toUpperCase() })
assert.deepEqual(last(), ['load', 5])
await assert.rejects(use('load_scene', { name: 'No such falls' }), /find_scenes/)
const scenes = await use('find_scenes', { limit: 3 })
assert.deepEqual([scenes.found, scenes.results.length], [presets.length, 3])
await use('play_tour', { name: tours[1].name })
assert.deepEqual(last(), ['tour', tours[1].name])
await assert.rejects(use('control_tour', { action: 'next' }), /No tour/)
assert.equal((await use('find_tours')).found, tours.length)
assert.equal((await use('list_apps')).length, Object.keys(appDirectory).length)
await use('set_app', { id: 'orrery', open: true })
assert.deepEqual(last(), ['app', 'orrery', true])
await assert.rejects(use('set_app', { id: 'mcp', open: false }), /person at the computer/)
await assert.rejects(use('set_app', { id: 'toString', open: true }))
await use('act', { action: 'splash', x: 1, z: 4 })
assert.deepEqual(last(), ['act', 'splash', 1, 4])
await assert.rejects(use('act', { action: 'splash', x: NaN }))
await assert.rejects(use('act', { action: 'explode' }))
assert.deepEqual(await use('move_camera', { azimuth: 30 }), { azimuth: 30, elevation: 4, distance: 14, target: [0, 2, 0] })
await assert.rejects(use('move_camera', { target: [0, 1] }))
assert.deepEqual(await use('take_picture'), { type: 'image', data: 'picture-1024', mimeType: 'image/jpeg' })
await assert.rejects(runTool(host, 'constructor', {}), /does not know/)
await assert.rejects(runTool({ ...host, ready: false }, 'status', {}), /still starting/)

// ---- The helper ----
const { server, idle } = createHelper({ version: '9', limit: 300 })
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const { port } = server.address()
const call = (path, { method = 'POST', headers = {}, body } = {}) => new Promise((resolve, reject) => {
  const sent = request({ port, host: '127.0.0.1', path, method, headers: { 'content-type': 'application/json', ...headers } }, (response) => {
    let text = ''
    response.setEncoding('utf8').on('data', (part) => (text += part))
      .on('end', () => resolve({ status: response.statusCode, headers: response.headers, body: text ? JSON.parse(text) : undefined }))
  })
  sent.on('error', reject)
  sent.end(typeof body === 'string' ? body : JSON.stringify(body))
})
let ids = 0
const rpc = async (method, params, headers) => (await call('/mcp', { headers, body: { jsonrpc: '2.0', id: ++ids, method, params } })).body
const [origin] = pageOrigins
/** A stand-in for the page: follows the stream and answers with `reply`. */
async function openPage(reply) {
  const stop = new AbortController()
  const response = await fetch(`http://127.0.0.1:${port}/page`, {
    method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: '{}', signal: stop.signal,
  })
  assert.equal(response.headers.get('access-control-allow-origin'), origin)
  const seen = []
  let greeted
  const ready = new Promise((resolve) => (greeted = resolve))
  const ended = (async () => {
    let text = ''
    for await (const part of response.body.pipeThrough(new TextDecoderStream())) {
      text += part
      const lines = text.split('\n')
      text = lines.pop()
      for (const line of lines) {
        const message = JSON.parse(line)
        seen.push(message)
        if (message.session) greeted(message.session)
        else if (message.id && reply)
          await call('/page/reply', { headers: { origin }, body: { session: seen[0].session, id: message.id, ...reply(message) } })
      }
    }
  })().catch(() => {})
  return { session: await ready, seen, ended, close: () => stop.abort() }
}

try {
  // Any website can send requests to this computer. None of them may reach the tools.
  const list = { jsonrpc: '2.0', id: 1, method: 'tools/list' }
  for (const from of ['https://evil.example', origin, 'null'])
    assert.equal((await call('/mcp', { headers: { origin: from }, body: list })).status, 403)
  for (const path of ['/mcp', '/page', '/page/reply'])
    assert.equal((await call(path, { headers: { host: 'evil.example', origin }, body: list })).status, 403, 'rebound name')
  for (const from of ['https://evil.example', 'null', origin + '.evil.example'])
    assert.equal((await call('/page', { headers: { origin: from }, body: {} })).status, 403)
  assert.equal((await call('/page', { body: {} })).status, 403, 'a page always has an origin')
  assert.equal((await call('/page', { method: 'OPTIONS', headers: { origin: 'https://evil.example' } })).headers['access-control-allow-origin'], undefined)
  assert.equal((await call('/page', { method: 'OPTIONS', headers: { origin } })).headers['access-control-allow-origin'], origin)

  // Clients from before July 2026 begin with initialize.
  const hello = (await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } })).result
  assert.deepEqual([hello.protocolVersion, hello.serverInfo.version], ['2025-06-18', '9'])
  assert.equal((await rpc('initialize', { protocolVersion: '1999-01-01' })).result.protocolVersion, '2025-11-25')
  assert.equal((await call('/mcp', { body: { jsonrpc: '2.0', method: 'notifications/initialized' } })).status, 202)
  assert.deepEqual((await rpc('tools/list')).result.tools, tools)
  assert.equal((await call('/mcp', { method: 'GET' })).status, 405)
  assert.equal((await call('/mcp', { body: '{' })).body.error.code, -32700)
  assert.equal((await rpc('nope')).error.code, -32601)
  assert.equal((await rpc('tools/call', { name: 'nope' })).error.code, -32602)

  // Newer ones name their version in every request and repeat it in headers.
  const now = '2026-07-28'
  const meta = { _meta: { 'io.modelcontextprotocol/protocolVersion': now } }
  const mirror = (method, name) => ({ 'mcp-protocol-version': now, 'mcp-method': method, ...(name ? { 'mcp-name': name } : {}) })
  const found = (await rpc('server/discover', meta, mirror('server/discover'))).result
  assert.ok(found.supportedVersions.includes(now) && found.resultType === 'complete' && found.cacheScope && found.ttlMs)
  assert.equal((await rpc('tools/list', meta, mirror('tools/call'))).error.code, -32020)
  assert.equal((await rpc('tools/list', { _meta: { 'io.modelcontextprotocol/protocolVersion': '2099-01-01' } })).error.code, -32022)

  const status = () => rpc('tools/call', { name: 'status' })
  const off = (await status()).result
  assert.ok(off.isError && off.content[0].text.includes('turn the key'))

  const first = await openPage(({ tool }) => ({ content: [{ type: 'text', text: 'ran ' + tool }] }))
  assert.deepEqual((await status()).result, { content: [{ type: 'text', text: 'ran status' }], isError: false })
  assert.equal((await rpc('tools/call', { ...meta, name: 'status' }, mirror('tools/call', 'status'))).result.resultType, 'complete')
  assert.equal(idle(), 0)
  assert.equal((await call('/page/reply', { headers: { origin }, body: { session: 'guess', id: 1, content: [] } })).status, 410)
  // Several clients share the page. Each gets its own answer.
  const many = await Promise.all(['status', 'list_apps', 'read_scene'].map((name) => rpc('tools/call', { name })))
  assert.deepEqual(many.map(({ result }) => result.content[0].text), ['ran status', 'ran list_apps', 'ran read_scene'])

  // The key turned in a second tab takes over, and says so in the first.
  const second = await openPage()
  await first.ended
  assert.deepEqual(first.seen.at(-1), { moved: true })
  assert.match((await status()).result.content[0].text, /did not answer in time/)
  const waiting = status()
  while (second.seen.length < 3) await new Promise((resolve) => setTimeout(resolve, 5))
  second.close()
  assert.match((await waiting).result.content[0].text, /turned off/, 'turning the key back answers at once')
  assert.ok((await status()).result.isError)
} finally {
  server.closeAllConnections()
  server.close()
}

// systemd splits and expands ExecStart by its own rules.
const files = units({ node: '/usr/bin/node', script: '/media/my files/100%/$x/"q".mjs', port: 3255, args: ['--origin', 'null'] })
assert.ok(files['waterfall-mcp.service'].includes('ExecStart="/usr/bin/node" "/media/my files/100%%/$$x/\\"q\\".mjs" "--origin" "null"\n'))
assert.ok(files['waterfall-mcp.socket'].includes('ListenStream=127.0.0.1:3255\n'))
console.log('Remote control: tools, helper protocol and refusals')
