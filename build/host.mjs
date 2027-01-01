// The development server and the standalone SDK consumer use the same host.
import { readFile } from 'node:fs/promises'
import { relative } from 'node:path'
import { transform } from 'esbuild'
import { existsSync } from 'node:fs'
import { productPlugin, musicPage, simulationPage } from '@waterfallsuite/core/build'
import { simulationEntry, music, simulation } from './suite.mjs'
import { brand } from './identity.mjs'

const alias = existsSync(new URL('./workspace.mjs', import.meta.url)) ? (await import('./workspace.mjs')).workspace : {}

export const entries = {
  app: 'packages/waterfall-core/src/main.ts',
  'terrain-dev': 'packages/waterfall-core/src/gpu/prepare-worker.ts',
  'designer-dev': 'packages/waterfall-core/src/ui/designer-worker.ts',
}

export const startup = { opening: 'packages/waterfall-core/src/opening.ts', 'first-pipelines': 'packages/waterfall-core/src/first-pipelines.ts' }

export function staticAsset(id) {
  return /\.(?:css|wgsl|webp|json|svg|bin)$/.test(id) && !/[\\%?#]/.test(id)
}

// Fail on the offending edit even during watch mode. The full syntax check
// also covers imports removed by TypeScript and code outside the live bundle.
export const publicImports = {
  name: 'public-sdk-imports',
  setup(builder) {
    const root = builder.initialOptions.absWorkingDir ?? process.cwd()
    builder.onResolve({ filter: /^\.{1,2}\// }, ({ importer, path }) => {
      if (!importer || staticAsset(path)) return
      const file = relative(root, importer).replaceAll('\\', '/')
      if (/^(?:packages\/waterfall-core\/(?:src|sdk|music|phosphor)|examples|node_modules\/(?:@waterfallsim\/(?:studio|sdk)|@(?:waterfallmusic|mapsimulator|4xsimulator|phosphor|calastudio)\/sdk))\//.test(file))
        return { errors: [{ text: file + ' must use a public SDK import for ' + path }] }
    })
  },
}

export function development(outdir, litStyles, entry = simulationEntry) {
  return {
    entryPoints: { ...entries, app: entry },
    alias,
    plugins: [publicImports, productPlugin(), litStyles],
    bundle: true,
    target: 'es2022',
    loader: { '.wgsl': 'text', '.webp': 'file', '.inline.webp': 'dataurl', '.bin': 'file' },
    assetNames: 'assets/[name]-[hash]',
    outdir,
  }
}

// Inline the opening artwork before Lit takes over the status.
export async function pageWithStyles(version, develop, app = simulation) {
  const cover = await transform(await readFile('packages/waterfall-core/src/ui/styles/cover.css', 'utf8'), { loader: 'css', minify: true })
  const html = await simulationPage(app, {
    brand, version, develop, styles: cover.code, waterfall: await readFile('packages/waterfall-core/src/ui/waterfall.svg', 'utf8'),
  })
  return { html, cover: cover.code }
}

export async function page(version, develop) {
  return (await pageWithStyles(version, develop)).html
}

// Duet and the small mixer remain example consumers. Older browser fixtures
// can still request the Music page through this helper.
export async function mixerPage(name, poster = 'preview.webp') {
  if (name === music.slug) return musicPage(music, { poster, alias })
  const root = 'examples/mixer/'
  const clips = await readFile(root + 'clips.css', 'utf8')
  const html = (await readFile(root + 'index.html', 'utf8')).replace('/* CLIP_STYLES */', () => clips)
  if (name === 'mixer') return html
  const style = (await readFile(root + 'desktop.css', 'utf8')).replace('./preview.webp', () => poster)
  return html.replace('</style>', () => style + '</style>')
    .replace('<main></main>', '<duet-desktop><main slot="mixer"></main><aside slot="eq"></aside><aside slot="history"></aside></duet-desktop>')
}
