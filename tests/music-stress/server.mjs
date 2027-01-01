import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { SourceMap } from 'node:module'
import { basename } from 'node:path'
import { build, stop } from 'esbuild'
import { mixerPage, musicIcons, musicPictures } from '../../build/host.mjs'
import { litStyles, musicOptions, productPlugin } from '@waterfallsuite/core/build'
import { musicEntry } from '../../build/suite.mjs'
import { deskAlias } from '../midi/desk-alias.mjs'

// Build once per worker. Serve only the fixture and its known public assets.
export async function fixture({ debug, profile }) {
  const { outputFiles } = await build({
    entryPoints: [musicEntry],
    ...musicOptions(deskAlias), plugins: [productPlugin(), litStyles], bundle: true, format: 'esm', target: 'es2022',
    write: false, outfile: 'main.js', minify: !debug, sourcemap: debug || profile ? 'linked' : false,
    sourcesContent: false,
  })
  const map = outputFiles.find(file => file.path.endsWith('.map'))
  const source = map && new SourceMap(JSON.parse(map.text))
  const html = await mixerPage('waterfallmusic', 'wallpapers/hidden-sanctuary-small.webp')
  stop() // This isolated worker never rebuilds. Release esbuild before starting a browser.
  const assets = new Map([['/', ['text/html; charset=utf-8', html]]])
  const digest = createHash('sha256').update(html)
  for (const file of outputFiles) {
    const name = basename(file.path)
    assets.set('/' + name, [name.endsWith('.js') ? 'text/javascript' : 'application/json', file.contents])
    digest.update(file.contents)
  }
  const images = new Set([
    ...Object.values(musicIcons),
    ...Object.values(musicPictures).flatMap(name => ['', '-small'].map(size => 'wallpapers/' + name + size + '.webp')),
  ])
  const server = createServer(async (req, res) => {
    const path = req.url.split('?')[0]
    const asset = assets.get(path)
    if (asset) return res.writeHead(200, { 'Content-Type': asset[0] }).end(asset[1])
    if (images.has(path.slice(1))) {
      try {
        const type = path.endsWith('.svg') ? 'svg+xml' : path.split('.').pop()
        const data = await readFile('packages/waterfall-core/public' + path)
        return res.writeHead(200, { 'Content-Type': 'image/' + type }).end(data)
      } catch {
        // Missing assets are visible as a failed resource in the browser.
      }
    }
    res.writeHead(404).end()
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    url: 'http://127.0.0.1:' + server.address().port + '/',
    build: digest.digest('hex'),
    locate(hotspots) {
      if (!source) return
      for (const row of hotspots) {
        if (!row.url.endsWith('/main.js') || row.line < 1 || row.column < 1) continue
        const entry = source.findEntry(row.line - 1, row.column - 1)
        if (!entry.originalSource) continue
        row.source = entry.originalSource
        row.sourceLine = entry.originalLine + 1
        if (entry.name) row.name = entry.name
      }
    },
    sources: debug ? outputFiles.map(file => [basename(file.path), file.contents]) : [],
    close() {
      server.close()
      server.closeAllConnections()
    },
  }
}
