import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dirname, resolve } from 'node:path'
import { build } from 'esbuild'
import { litStyles, stylesForEditions } from '../build/styles.mjs'
import { page, pageWithStyles } from '../build/host.mjs'
import { styleReport } from '../build/style-report.mjs'

test('the bundle reports the same minified opening styles it embeds while SDK consumers get the page', async () => {
  for (const develop of [false, true]) {
    const { html, cover } = await pageWithStyles('0.0.1', develop)
    assert.ok(cover.length > 0)
    assert.equal(html.split(cover).length, 2)
    assert.equal(html, await page('0.0.1', develop))
    assert.equal(html.includes('terrain-dev.js'), develop)
    assert.ok(!html.includes('{{cover.'))
  }
})

const root = process.cwd()
const rules = '@media (forced-colors:none){:focus-visible{outline:none!important}}'

test('normal focus and system pointers travel once with a multi-sheet component in both editions', async () => {
  const pair = stylesForEditions()
  for (const [plugins, minify, format] of [[[litStyles], false, 'esm'], [[pair], true, 'esm'], [[pair], true, 'iife']]) {
    const result = await build({
      stdin: { resolveDir: root, contents: `
        import a from './packages/waterfall-core/src/ui/styles/base.css'
        import b from './packages/waterfall-core/src/ui/styles/focus.css'
        import c from './packages/waterfall-core/src/ui/styles/ab-slider.css'
        globalThis.sheets = [a, b, c]
      ` },
      bundle: true, minify, format, plugins, write: false,
    })
    const source = result.outputFiles[0].text
    assert.equal(source.split(rules).length - 1, 1, format)
    assert.equal(source.split('--cursor-grabbing:initial!important').length - 1, 1)
    assert.match(source, /forced-colors:\s*active/)
    assert.match(source, /--cursor-ew-resize/)
  }
})

test('simple controls import no glass, window or desktop rules', async () => {
  const { metafile } = await build({
    stdin: { resolveDir: root, contents: `
      import './packages/waterfall-core/src/ui/star-rating'
      import './packages/waterfall-core/src/ui/gate-steps'
      import './packages/waterfall-core/src/ui/choice-keys'
      import './packages/waterfall-core/src/ui/ab-slider'
      import './packages/waterfall-core/src/ui/view-switch'
    ` },
    bundle: true, write: false, plugins: [litStyles], metafile: true,
  })
  const names = Object.keys(metafile.inputs).filter(name => name.endsWith('.css'))
  for (const file of ['focus', 'base', 'key-focus', 'choice-group', 'span-slider'])
    assert.ok(names.includes(`packages/waterfall-core/src/ui/styles/${file}.css`), file)
  for (const file of ['glass', 'desktop', 'text-desktop', 'workstations', 'studio-window', 'instrument-windows'])
    assert.ok(!names.includes(`packages/waterfall-core/src/ui/styles/${file}.css`), file)
})

test('registering a window layout keeps the illustrated editors behind the studio loader', async () => {
  const { metafile } = await build({
    entryPoints: ['packages/waterfall-core/src/ui/studio-window.ts'], bundle: true, write: false, plugins: [litStyles],
    metafile: true, loader: { '.webp': 'dataurl', '.wgsl': 'text', '.bin': 'empty' },
  })
  const names = Object.keys(metafile.inputs)
  assert.ok(names.includes('packages/waterfall-core/src/ui/styles/instrument-windows.css'))
  for (const id of ['shroomz', 'fathomz', 'mudd', 'toxic']) {
    assert.ok(names.includes(`packages/waterfall-core/src/ui/${id}-app.ts`), id)
    assert.ok(!names.some(path => path.startsWith(`packages/waterfall-core/src/ui/instruments/${id}/`)), id)
  }
})

test('startup takes shared CSS once, the instrument import and other lazy sheets stay separate', async () => {
  // The entry paths match the real build. Only the imports are reduced.
  const files = {
    'products/waterfallsim/product.json': "import '../../packages/waterfall-core/src/launch.ts'",
    'packages/waterfall-core/src/launch.ts': "import base from './ui/styles/base.css'; console.log(base); import('./ui/instrument-studios.ts'); import('./other.ts')",
    'packages/waterfall-core/src/first-pipelines.ts': "import base from './ui/styles/base.css'; console.log(base)",
    'packages/waterfall-core/src/ui/instrument-studios.ts': "import studio from './styles/studio-window.css'; console.log(studio)",
    'packages/waterfall-core/src/other.ts': "import other from './ui/styles/ab-slider.css'; console.log(other)",
  }
  const fixture = {
    name: 'style-entries',
    setup(b) {
      b.onResolve({ filter: /\.ts$/ }, args => ({ path: resolve(args.resolveDir, args.path) }))
      b.onLoad({ filter: /(?:\.ts|product\.json)$/ }, ({ path }) => ({
        loader: 'js',
        contents: files[path.slice(root.length + 1)], resolveDir: dirname(path),
      }))
    },
  }
  const { metafile } = await build({
    entryPoints: ['products/waterfallsim/product.json', 'packages/waterfall-core/src/first-pipelines.ts'], write: false, bundle: true, metafile: true,
    format: 'esm', splitting: true, outdir: 'out', plugins: [fixture, litStyles], external: ['lit'],
  })
  const { groups, totals, coverBytes } = styleReport(metafile, 321)
  assert.equal(coverBytes, 321)
  assert.equal(Object.values(groups).flat().length, Object.keys(metafile.outputs).length)
  for (const [key, name] of Object.entries({ startup: 'base', instruments: 'studio-window', other: 'ab-slider' })) {
    const sheets = groups[key].flatMap(file => file.sheets)
    assert.deepEqual(sheets.filter(sheet => sheet.name.endsWith('.css')).map(sheet => sheet.name), [`packages/waterfall-core/src/ui/styles/${name}.css`])
    assert.equal(sheets.filter(sheet => sheet.name.startsWith('lit-styles:')).length, key === 'startup' ? 1 : 0)
    assert.equal(totals[key], sheets.reduce((sum, sheet) => sum + sheet.bytes, 0))
    assert.ok(totals[key] > 0)
  }
})
