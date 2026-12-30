// A local-only prototype. The SQLite file always stays outside the served paths.
import { createServer } from 'node:http'
import { mkdir, readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { build } from 'esbuild'
import { development, page } from '../build/host.mjs'
import { litStyles } from '../build/styles.mjs'
import { openDatabase } from './local-db.mjs'
import { handle } from './worker.mjs'
import pkg from '../package.json' with { type: 'json' }

const target = '.cache/community-site'
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.wav': 'audio/wav', '.woff2': 'font/woff2' }
export const d1Origin = 'http://127.0.0.1:8787'

export async function start({ port = 5197, fixture = false, database = '.cache/community.sqlite', d1 = false, sitekey } = {}) {
  if (sitekey !== undefined && (!d1 || !/^[\w-]{1,32}$/.test(sitekey))) throw Error('Invalid private widget configuration')
  const meta = '<meta name="waterfall-community" content="' + (d1 ? d1Origin : '') + '/v1">' +
    (sitekey ? '<meta name="waterfall-turnstile" content="' + sitekey + '">' : '')
  await mkdir(target, { recursive: true })
  const options = development(target, litStyles)
  if (fixture) options.entryPoints = { fixture: 'community/fixture.ts' }
  await build({ ...options, logLevel: 'warning' })
  const html = fixture
    ? '<!doctype html><html><head>' + meta + '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<meta name="app-version" content="' + pkg.version + '"><script src="/fixture.js" defer></script></head><body></body></html>'
    : (await page(pkg.version, true)).replace('<head>', '<head>' + meta)
  const DB = d1 ? undefined : openDatabase(database)
  let origin
  const server = createServer(async (req, res) => {
    const reply = (status, body = '', headers = {}) => {
      res.writeHead(status, { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers })
      res.end(body)
    }
    try {
      if ('http://' + req.headers.host !== origin || !req.url.startsWith('/') || req.url.startsWith('//')) return reply(403)
      const url = new URL(req.url, origin)
      if (url.origin !== origin) return reply(403)
      if (url.pathname.startsWith('/v1/')) {
        if (!DB) return reply(404)
        let size = 0
        const chunks = []
        for await (const chunk of req) {
          size += chunk.length
          if (size > 35000) return reply(413)
          chunks.push(chunk)
        }
        const options = { method: req.method, headers: req.headers }
        if (size) options.body = Buffer.concat(chunks)
        const response = await handle(new Request(url, options), { DB, ORIGIN: origin, LOCAL_PREVIEW: true })
        return reply(response.status, Buffer.from(await response.arrayBuffer()), Object.fromEntries(response.headers))
      }
      if (req.method !== 'GET') return reply(405)
      if (url.pathname === '/' || url.pathname === '/index.html') return reply(200, html, { 'Content-Type': 'text/html;charset=utf-8' })
      const path = decodeURIComponent(url.pathname)
      if (path.includes('\\') || path.split('/').some(segment => segment.startsWith('.'))) return reply(404)
      const body = await readFile(target + path).catch(() => readFile('public' + path))
      reply(200, body, { 'Content-Type': mime[extname(path)] ?? 'application/octet-stream' })
    } catch (e) {
      reply(e.code === 'ENOENT' || e.code === 'EISDIR' ? 404 : 400)
    }
  })
  server.on('close', () => DB?.close())
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', resolve)
  })
  origin = 'http://127.0.0.1:' + server.address().port
  return { origin, server, api: d1 ? d1Origin : origin }
}

if (import.meta.main) {
  const { origin } = await start()
  console.log('Waterfall community prototype at ' + origin)
}
