// Compatibility helpers for the installed example host and browser fixtures.
import { readFile } from 'node:fs/promises'
import { relative } from 'node:path'
import { existsSync } from 'node:fs'
import { productPlugin, musicPage, simulationCover } from '@waterfallsuite/core/build'
import { simulationEntry, music, simulation } from './suite.mjs'

const alias = existsSync(new URL('./workspace.mjs', import.meta.url)) ? (await import('./workspace.mjs')).workspace : {}

export const entries = {
  app: simulationEntry,
  'terrain-dev': 'packages/waterfall-core/src/gpu/prepare-worker.ts',
  'designer-dev': 'packages/waterfall-core/src/ui/designer-worker.ts',
}

export const startup = { opening: 'packages/waterfall-core/src/opening.ts', 'first-pipelines': 'packages/waterfall-core/src/first-pipelines.ts' }

// The player can ship independently. Audit its Studio imports together with
// the shell and workers even when a site omits the optional player page.
export const player = { player: 'packages/waterfall-core/src/player.ts' }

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
      if (/^(?:packages\/waterfall-core\/(?:src|sdk|music|phosphor|extensions)|examples|node_modules\/(?:@waterfallsim\/(?:studio|sdk|donut)|@(?:waterfallmusic|mapsimulator|4xsimulator|phosphor|calastudio|calculatorsimulator)\/sdk))\//.test(file))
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

export function pageWithStyles(version, develop, product = simulation) {
  return simulationCover(product, version, develop)
}

export async function page(version, develop) {
  return (await pageWithStyles(version, develop)).html
}

export { musicIcons } from '@waterfallsuite/core/build'
export const musicPictures = music.options.wallpapers

// Duet and the small mixer remain example consumers. Older browser fixtures
// can still request the Music page through this helper.
export async function mixerPage(name, poster = 'preview.webp') {
  if (name === music.slug) {
    const { version } = JSON.parse(await readFile('package.json', 'utf8'))
    return musicPage(music, { poster, alias, version })
  }
  const root = 'examples/mixer/'
  const clips = await readFile(root + 'clips.css', 'utf8')
  const html = (await readFile(root + 'index.html', 'utf8')).replace('/* CLIP_STYLES */', () => clips)
  if (name === 'mixer') return html
  const style = (await readFile(root + 'desktop.css', 'utf8')).replace('./preview.webp', () => poster)
  return html.replace('</style>', () => style + '</style>')
    .replace('<main></main>', '<duet-desktop><main slot="mixer"></main><aside slot="eq"></aside><aside slot="history"></aside></duet-desktop>')
}
