// Developer-only host. Keep the browser entry and the Node HTTP server separate.
import { createServer } from 'node:http'
import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { once } from 'node:events'
import { build } from 'esbuild'
import { designerWorker } from './designer-worker.mjs'
import { litStyles } from './styles.mjs'

export async function playground(port = 0) {
  const { outputFiles } = await build({
    entryPoints: ['build/playground/client.mjs'], bundle: true, write: false,
    plugins: [litStyles], define: await designerWorker(), target: 'es2022',
    loader: { '.webp': 'dataurl', '.wgsl': 'text', '.bin': 'empty' },
  })
  const html = await readFile('build/playground/index.html')
  const formats = { wav: 'audio/wav', mp3: 'audio/mpeg', ogg: 'audio/ogg' }
  const files = new Map()
  for (const name of await readdir('public/audio', { recursive: true })) {
    const type = formats[name.split('.').pop()]
    if (type && typeof type === 'string') files.set('/audio/' + name.replaceAll('\\', '/'), type)
  }
  const server = createServer(async (req, res) => {
    const send = (type, contents) => {
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' })
      res.end(contents)
    }
    if (req.url === '/') return send('text/html; charset=utf-8', html)
    if (req.url === '/client.js') return send('text/javascript; charset=utf-8', outputFiles[0].contents)
    const type = files.get(req.url)
    if (type) {
      try { return send(type, await readFile('public' + req.url)) }
      catch { /* Missing local recording. Let the player handle fallback. */ }
    }
    res.writeHead(404).end()
  })
  server.listen(port, '127.0.0.1')
  await once(server, 'listening')
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { url } = await playground()
  console.log('Audio playground', url, '· Ctrl+C to close')
}
