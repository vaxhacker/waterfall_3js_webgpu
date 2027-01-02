import { once } from 'node:events'
import { createReadStream } from 'node:fs'
import { readFile, realpath, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { gzipSync } from 'node:zlib'

const types = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webm': 'video/webm',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.txt': 'text/plain',
}

// Reserve short slices on one shared clock. Six parallel Firefox connections
// share the configured downstream bandwidth, including the compressed scripts.
function downstream(mbps) {
  const bytesPerMs = mbps * 125
  const slice = Math.max(1, Math.floor(bytesPerMs * 10))
  let next = 0
  return async function* pace(source, { signal }) {
    for await (const chunk of source) {
      for (let offset = 0; offset < chunk.length; offset += slice) {
        const part = chunk.subarray(offset, offset + slice)
        const now = performance.now()
        next = Math.max(now - 1, next) + part.length / bytesPerMs
        if (next > now) await delay(next - now, undefined, { signal })
        yield part
      }
    }
  }
}

// WF_TERRAIN_TIMING=1 adds a diagnostic to the hosted test response only.
// The settings request can reuse a bank built earlier, so request-to-post
// time excludes speculative work and time waiting for streamed scans.
function observeTerrain() {
  const receive = self.onmessage
  const post = self.postMessage
  const marks = { origin: performance.timeOrigin, loaded: performance.now() }
  self.onmessage = function (event) {
    const data = event.data
    if (data.beginOpening) marks.begin = performance.now()
    if (data.landscape) marks.stream = performance.now()
    if (data.scans) marks.scans = performance.now()
    if (data.settings && !data.miniature) marks.request = performance.now()
    receive.call(this, event)
    if (data.beginOpening) marks.beginDone = performance.now()
  }
  self.postMessage = function (data, ...options) {
    if (marks.request != null && data?.reusedOpening != null) {
      self.onmessage = receive
      self.postMessage = post
      marks.post = performance.now()
      data.terrainTiming = marks
    }
    return post.call(this, data, ...options)
  }
}

export async function serveFirefox(root = 'dist', {
  mbps = 0,
  terrainTiming = process.env.WF_TERRAIN_TIMING === '1',
} = {}) {
  if (!Number.isFinite(mbps) || mbps < 0) throw new RangeError('Invalid download speed')
  const limit = mbps ? [downstream(mbps)] : []
  const base = await realpath(root)
  const manifest = join(base, 'site.json')
  if ((await realpath(manifest)) !== manifest) throw new Error('Expected a regular site.json')
  const files = new Set(JSON.parse(await readFile(manifest, 'utf8')))
  // Keep compression out of the timed navigation. Binary assets stream from disk.
  const compressed = new Map()
  for (const name of files) {
    if (name.includes('\\') || name.split('/').some(s => !s || s === '.' || s === '..')) {
      throw new Error('Invalid path in site.json')
    }
    if (!/\.(html|css|js|svg|json)$/.test(name)) continue
    const file = join(base, name)
    // A startup-only copy can omit unrelated hosted examples.
    const path = await realpath(file).catch(error => {
      if (error.code !== 'ENOENT') throw error
    })
    if (!path) continue
    if (path !== file) throw new Error('Unexpected symlink in site.json')
    const data = await readFile(file)
    const timing = terrainTiming && /^terrain-[a-f0-9]{12}\.js$/.test(name)
    compressed.set(name, gzipSync(timing ? `${data}\n;(${observeTerrain})()` : data))
  }

  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(req.url.split('?')[0])
      const name = path === '/' ? 'index.html' : path.slice(1)
      if (!path.startsWith('/') || !files.has(name)) return res.writeHead(404).end()
      if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end()
      const file = join(base, name)
      if ((await realpath(file)) !== file) return res.writeHead(404).end()
      const info = await stat(file)
      if (!info.isFile()) return res.writeHead(404).end()
      const ext = extname(name)
      const data = compressed.get(name)
      const versioned = /^quick-[a-f0-9]{16}\.json$/.test(name)
      const fresh = ext === '.html' || (ext === '.json' && !versioned)
      res.writeHead(200, {
        'content-type': types[ext] ?? 'application/octet-stream',
        'content-length': data?.length ?? info.size,
        'cache-control': fresh ? 'no-store' : 'public, max-age=600',
        ...(data && { 'content-encoding': 'gzip' }),
      })
      if (req.method === 'HEAD') return res.end()
      await pipeline(data ? [data] : createReadStream(file), ...limit, res)
    } catch (error) {
      if (!res.headersSent) res.writeHead(error instanceof URIError ? 400 : 404).end()
      else res.destroy()
    }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    url: `http://127.0.0.1:${server.address().port}/`,
    async close() {
      const closed = once(server, 'close')
      server.close()
      server.closeAllConnections()
      await closed
    },
  }
}
