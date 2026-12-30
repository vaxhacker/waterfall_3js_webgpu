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

// Keep the original six SDK names stable for wallpaper.show(). Each
// thumbnail is a separate export so opening the picker never decodes a
// wall of 4K images. Only the standalone host needs to inline them.
export const musicPictures = {
  Waterfall: 'hidden-sanctuary', Dusk: 'golden-hour', Campfire: 'ember-grotto', Ice: 'first-snow',
  Lightning: 'jade-monsoon', 'Amber gorge': 'red-maple-pass', 'Ice Cathedral': 'ice-cathedral',
  'Seljalandsfoss': 'seljalandsfoss', 'Velvet Meridian': 'velvet-meridian',
  'The River Stops': 'the-river-stops', 'Havasu Falls': 'havasu-falls',
  'Glass Observatory': 'glass-observatory', 'Jog Falls': 'jog-falls',
  'Victoria Falls': 'victoria-falls', 'Temple of Tides': 'temple-of-tides',
}

async function desktopPictures(inline) {
  const url = async name => {
    const path = 'wallpapers/' + name + '.webp'
    return inline ? 'data:image/webp;base64,' + await readFile('public/' + path, 'base64') : path
  }
  const pictures = {}
  for (const [name, file] of Object.entries(musicPictures))
    pictures[name] = { src: await url(file), preview: await url(file + '-small') }
  return JSON.stringify(pictures).replaceAll('<', '\\u003c')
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
  if (name === 'waterfallmusic') {
    const pictures = await desktopPictures(poster.startsWith('data:'))
    return html
      .replace('<title>Duet · Two-track mixer</title>', '<title>WaterfallMusic · MIDI workstation</title>')
      .replace('<main></main>', () => `<div id="music-splash" role="status" style="position:fixed;inset:0;z-index:10000;display:grid;place-content:center;justify-items:center;gap:16px;color:#e6fff9;background:radial-gradient(ellipse at top,#25525c,#0b1d26 65%);font:600 24px system-ui">
        <svg aria-hidden="true" viewBox="0 0 136 72" width="136" fill="none" stroke="#88f6d7" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 38h20l8-19 13 42L60 7l15 51 11-37 10 27 8-10h28"/><circle cx="114" cy="13" r="5" fill="#ffcb86" stroke="none"/></svg>
        WaterfallMusic <small style="font:500 13px system-ui;color:#a9c7ce">Loading studio…</small>
      </div><div id="waterfallmusic"></div>` +
        '<script id="desktop-pictures" type="application/json">' + pictures + '</script>')
  }
  return html.replace('<main></main>', '<duet-desktop><main slot="mixer"></main><aside slot="eq"></aside><aside slot="history"></aside></duet-desktop>')
}
