import { build, context } from 'esbuild'
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'

const test = process.argv.includes('--test')
const serve = process.argv.includes('--serve')
const destination = serve && !test ? '.cache/dev' : 'dist'
await mkdir(destination, { recursive: true })
await cp('public', destination, { recursive: true })
const options = {
  entryPoints: ['src/main.ts'],
  bundle: true,
  minify: !serve || test,
  target: 'es2022',
  loader: { '.wgsl': 'text', '.webp': 'dataurl', '.bin': 'binary' },
  outfile: destination + '/app.js',
  sourcemap: serve && !test,
  logLevel: 'info',
}

if (serve && !test) {
  const ctx = await context(options)
  await ctx.watch()
  const { port } = await ctx.serve({ servedir: destination, host: '127.0.0.1', port: 5173 })
  console.log(`Cascade → http://127.0.0.1:${port}`)
} else {
  await build(options)
  const html = await readFile('dist/index.html', 'utf8')
  const js = await readFile('dist/app.js', 'utf8')
  await writeFile(
    'dist/index.html',
    html.replace(
      '<script src="app.js"></script>',
      () => `<script>${js.replaceAll(/<\/script/gi, '<\\/script')}</script>`,
    ),
  )
  if (test) await import('./tests/interface.mjs')
  if (test && !process.argv.includes('--interface')) {
    const { smokeTest } = await import('./tests/browser.mjs')
    await smokeTest(new URL('./dist/index.html', import.meta.url).href)
  }
}
