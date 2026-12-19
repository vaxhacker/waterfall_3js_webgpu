import { build, context } from 'esbuild'
import { createHash } from 'node:crypto'
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'

const test = process.argv.includes('--test')
const develop = process.argv.includes('--serve') && !test
const destination = develop ? '.cache/dev' : 'dist'
await mkdir(destination, { recursive: true })
await cp('public', destination, { recursive: true })
const options = {
  entryPoints: ['src/main.ts'],
  bundle: true,
  minify: !develop,
  target: 'es2022',
  loader: { '.wgsl': 'text', '.webp': 'file', '.bin': 'binary' },
  assetNames: 'assets/[name]-[hash]',
  outfile: destination + '/app.js',
  sourcemap: develop,
  logLevel: 'warning',
  logLimit: 4,
}
if (develop) {
  const ctx = await context(options)
  await ctx.watch()
  const { port } = await ctx.serve({ servedir: destination, host: '127.0.0.1', port: 5173 })
  console.log(`Cascade → http://127.0.0.1:${port}`)
} else {
  // Keep a single-file edition for file:// where reading local images into WebGPU is restricted.
  const html = await readFile('public/index.html', 'utf8')
  const [site, offline] = await Promise.all([
    build({
      ...options,
      metafile: true,
      outfile: undefined,
      outdir: destination,
      entryNames: 'app-[hash]',
    }),
    build({
      ...options,
      loader: { ...options.loader, '.webp': 'dataurl' },
      write: false,
      logLevel: 'silent',
    }),
  ])
  const outputs = Object.keys(site.metafile.outputs).map((file) => file.slice(destination.length + 1))
  const script = outputs.find((file) => file.endsWith('.js'))
  const starter = outputs.find((file) => file.startsWith('assets/start-'))
  if (!script || !starter) throw Error('Missing startup assets')
  const marker = '<script defer src="app.js"></script>'
  const release = createHash('sha256')
    .update(html)
    .update(script)
    .update(await readFile('public/intro.webm'))
    .update(await readFile('public/preview.webp'))
    .digest('hex')
    .slice(0, 16)
  await writeFile('dist/version.json', JSON.stringify(release))
  const siteHTML = html.replace('<head>', `<head><meta name="cascade-version" content="${release}">`)
  await writeFile(
    'dist/index.html',
    siteHTML.replace(
      marker,
      `<script>if(location.protocol==='file:')location.replace('offline.html')</script><link rel="preload" as="image" href="${starter}"><script defer src="${script}"></script>`,
    ),
  )
  await writeFile(
    'dist/offline.html',
    html.replace(
      marker,
      () => `<script>${offline.outputFiles[0].text.replaceAll(/<\/script/gi, '<\\/script')}</script>`,
    ),
  )
  await writeFile(
    'dist/site.json',
    JSON.stringify([
      'index.html',
      'preview.webp',
      'intro.webm',
      'version.json',
      'THIRD-PARTY-NOTICES.txt',
      ...outputs,
    ]),
  )
  if (test && process.argv.includes('--startup')) await (await import('./tests/startup.mjs')).startupTest()
  else if (test) {
    await import('./tests/interface.mjs')
    if (!process.argv.includes('--interface')) {
      const { smokeTest } = await import('./tests/browser.mjs')
      await smokeTest(new URL('./dist/offline.html', import.meta.url).href)
    }
  }
}
