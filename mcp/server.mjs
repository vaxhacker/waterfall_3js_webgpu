// The WaterfallSim MCP helper. A web page cannot listen for connections, so
// this small program stands between MCP clients and the open page:
//
//   MCP client  → POST /mcp         JSON-RPC, one reply per request
//   the page    → POST /page        stays open and carries calls to the page
//               → POST /page/reply  returns the result of one call
//
// It listens on this computer only and can do nothing by itself. Until
// someone turns the key in the page, every call answers that the key is off.
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import brand from '../src/brand.json' with { type: 'json' }
import tools from '../src/remote/tools.json' with { type: 'json' }

export const port = 3255
export const pageOrigins = [new URL(brand.homepage).origin, 'http://127.0.0.1:5173', 'http://localhost:5173']
const modern = '2026-07-28'
const legacy = ['2025-11-25', '2025-06-18', '2025-03-26']
const callLimit = 30_000
const bodyLimit = 32 * 1024 * 1024
const keyOff = `The key is off. Ask the person at the computer to open ${brand.name}, choose Apps → MCP and turn the key.`
const instructions = `Controls the ${brand.name} waterfall simulator open in the user's browser. Call status first. `
  + 'Look settings up with find_settings before changing them, and use take_picture to see the result.'

const failure = (text) => ({ content: [{ type: 'text', text }], isError: true })

async function readBody(request) {
  const parts = []
  let size = 0
  for await (const part of request) {
    size += part.length
    if (size > bodyLimit) throw Error('Too large')
    parts.push(part)
  }
  return JSON.parse(Buffer.concat(parts).toString('utf8'))
}

export function createHelper({ version = '0', origins = pageOrigins, limit = callLimit } = {}) {
  const serverInfo = { name: 'waterfallsim', title: brand.name, version }
  let page
  let calls = 0
  let lastUse = Date.now()

  function drop(which, text) {
    if (page === which) page = undefined
    for (const { finish } of which.waiting.values()) finish(failure(text))
  }

  function callPage(name, args, gone) {
    const target = page
    if (!target) return failure(keyOff)
    return new Promise((resolve) => {
      const id = ++calls
      const finish = (result) => {
        clearTimeout(timer)
        target.waiting.delete(id)
        resolve(result)
      }
      const timer = setTimeout(() => finish(failure(`${brand.name} did not answer in time. Its tab may be in the background.`)), limit)
      target.waiting.set(id, { finish })
      gone.once('close', () => finish(failure('Cancelled')))
      target.stream.write(JSON.stringify({ id, tool: name, args }) + '\n')
    })
  }

  async function answer({ method, params }, isModern, gone) {
    const info = isModern ? { _meta: { 'io.modelcontextprotocol/serverInfo': serverInfo } } : {}
    const cached = isModern ? { ttlMs: 3_600_000, cacheScope: 'public' } : {}
    const done = isModern ? { resultType: 'complete' } : {}
    if (method === 'initialize')
      return {
        protocolVersion: legacy.includes(params?.protocolVersion) ? params.protocolVersion : legacy[0],
        capabilities: { tools: {} }, serverInfo, instructions,
      }
    if (method === 'server/discover')
      return { ...done, supportedVersions: [modern, ...legacy], capabilities: { tools: {} }, instructions, ...cached, ...info }
    if (method === 'ping') return {}
    if (method === 'tools/list') return { ...done, tools, ...cached }
    if (method === 'tools/call') {
      if (!tools.some(({ name }) => name === params?.name)) throw Object.assign(Error('Unknown tool'), { code: -32602 })
      return { ...done, ...await callPage(params.name, params.arguments ?? {}, gone) }
    }
    throw Object.assign(Error('Method not found'), { code: -32601 })
  }

  async function serveMCP(request, response) {
    // MCP clients are programs. A browser always names its origin here, and
    // no website may use the tools, whichever page it is.
    if (request.headers.origin !== undefined) return response.writeHead(403).end()
    if (request.method !== 'POST') return response.writeHead(405, { allow: 'POST' }).end()
    const send = (status, body) =>
      response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify({ jsonrpc: '2.0', ...body }))
    let message
    try {
      message = await readBody(request)
    } catch {
      return send(400, { id: null, error: { code: -32700, message: 'Parse error' } })
    }
    if (!message || typeof message.method !== 'string')
      return send(400, { id: null, error: { code: -32600, message: 'Invalid request' } })
    if (message.id === undefined) return response.writeHead(202).end()
    const { id, method, params } = message
    const asked = params?._meta?.['io.modelcontextprotocol/protocolVersion']
    if (asked !== undefined) {
      if (asked !== modern)
        return send(400, { id, error: { code: -32022, message: 'Unsupported protocol version', data: { supported: [modern, ...legacy], requested: asked } } })
      const expected = { 'mcp-protocol-version': asked, 'mcp-method': method, ...(method === 'tools/call' ? { 'mcp-name': params.name } : {}) }
      const wrong = Object.keys(expected).find((name) => request.headers[name] !== expected[name])
      if (wrong) return send(400, { id, error: { code: -32020, message: `Header mismatch: ${wrong}` } })
    }
    try {
      send(200, { id, result: await answer(message, asked !== undefined, response) })
    } catch (error) {
      send(asked !== undefined && error.code === -32601 ? 404 : 200, { id, error: { code: error.code ?? -32603, message: error.message } })
    }
  }

  async function servePage(request, response, path) {
    const { origin } = request.headers
    if (!origins.includes(origin)) return response.writeHead(403).end()
    response.setHeader('access-control-allow-origin', origin)
    response.setHeader('vary', 'origin')
    if (request.method === 'OPTIONS')
      return response.writeHead(204, {
        'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type',
        'access-control-allow-private-network': 'true', 'access-control-max-age': '600',
      }).end()
    if (request.method !== 'POST') return response.writeHead(405, { allow: 'POST' }).end()
    let body
    try {
      body = await readBody(request)
    } catch {
      return response.writeHead(400).end()
    }
    if (path === '/page/reply') {
      const call = page?.session === body.session ? page.waiting.get(body.id) : undefined
      call?.finish(Array.isArray(body.content) ? { content: body.content, isError: !!body.isError } : failure('Invalid reply'))
      return response.writeHead(call ? 204 : 410).end()
    }
    // One page holds the key. Turning it in another tab moves control there.
    const next = { session: randomUUID(), stream: response, waiting: new Map() }
    const previous = page
    page = next
    if (previous) {
      previous.stream.end(JSON.stringify({ moved: true }) + '\n')
      drop(previous, 'The key was turned in another tab. Try again.')
    }
    response.writeHead(200, { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store' })
    response.write(JSON.stringify({ session: next.session, version }) + '\n')
    response.once('close', () => {
      lastUse = Date.now()
      drop(next, 'The key was turned off.')
    })
  }

  const server = createServer((request, response) => {
    lastUse = Date.now()
    // A website can point its own name at 127.0.0.1. Its name still shows here.
    const host = request.headers.host?.replace(/:\d+$/, '')
    if (host !== '127.0.0.1' && host !== 'localhost') return response.writeHead(403).end()
    const path = request.url?.split('?')[0]
    const work = path === '/mcp' ? serveMCP(request, response)
      : path === '/page' || path === '/page/reply' ? servePage(request, response, path)
      : response.writeHead(404).end()
    Promise.resolve(work).catch(() => response.destroy())
  })
  return { server, idle: () => page ? 0 : Date.now() - lastUse }
}
