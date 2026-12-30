// The development server and the standalone SDK consumer use the same host.
import { readFile } from 'node:fs/promises'
import { relative } from 'node:path'
import { transform } from 'esbuild'
import { brandPage } from './identity.mjs'

export const entries = {
  app: 'src/main.ts',
  'terrain-dev': 'src/gpu/prepare-worker.ts',
  'designer-dev': 'src/ui/designer-worker.ts',
}

export const startup = { opening: 'src/opening.ts', 'first-pipelines': 'src/first-pipelines.ts' }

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
      if (/^(?:src|packages\/sdk|examples|node_modules\/(?:@waterfallsim\/(?:studio|sdk)|@(?:waterfallmusic|mapsimulator|4xsimulator|phosphor|calastudio)\/sdk))\//.test(file))
        return { errors: [{ text: file + ' must use a public SDK import for ' + path }] }
    })
  },
}

export function development(outdir, litStyles) {
  return {
    entryPoints: entries,
    plugins: [publicImports, litStyles],
    bundle: true,
    target: 'es2022',
    loader: { '.wgsl': 'text', '.webp': 'file', '.inline.webp': 'dataurl', '.bin': 'file' },
    assetNames: 'assets/[name]-[hash]',
    outdir,
  }
}

// Inline the opening artwork before Lit takes over the status.
export async function pageWithStyles(version, develop) {
  const cover = await transform(await readFile('src/ui/styles/cover.css', 'utf8'), { loader: 'css', minify: true })
  const html = brandPage(await readFile('public/index.html', 'utf8'))
    .replace('{{cover.styles}}', cover.code)
    .replace('{{cover.version}}', version)
    .replace('{{cover.waterfall}}', await readFile('src/ui/waterfall.svg', 'utf8'))
    .replace('<head>', `<head><meta name="app-version" content="${version}">`)
  const content = develop ? html.replace('<head>',
    '<head><meta name="terrain-worker" content="terrain-dev.js"><meta name="designer-worker" content="designer-dev.js">') : html
  return { html: content, cover: cover.code }
}

export async function page(version, develop) {
  return (await pageWithStyles(version, develop)).html
}

export const musicPictures = {
  Dusk: '3f49de19668d', Campfire: '41d42bc79d33', Ice: 'bff951185a20',
  Lightning: '62f6646ef8dd', 'Amber gorge': '3eeccdcb4961',
}

// A standalone file and the hosted route mount the very same desktop.
// Standalone hosts supply a data URL where Pages uses the shared poster.
export async function mixerPage(name, poster = 'preview.webp') {
  const root = 'examples/mixer/'
  const clips = await readFile(root + 'clips.css', 'utf8')
  let html = (await readFile(root + 'index.html', 'utf8')).replace('/* CLIP_STYLES */', () => name === 'waterfallmusic' ? '' : clips)
  if (name === 'mixer') return html
  const style = (await readFile(root + 'desktop.css', 'utf8')).replace('./preview.webp', () => poster)
  html = html.replace('</style>', () => style + '</style>')
  if (name === 'waterfallmusic') return html
    .replace('<title>Duet · Two-track mixer</title>', '<title>WaterfallMusic · MIDI workstation</title>')
    .replace('<main></main>', '<div id="waterfallmusic"></div>')
  return html.replace('<main></main>', '<duet-desktop><main slot="mixer"></main><aside slot="eq"></aside><aside slot="history"></aside></duet-desktop>')
}
