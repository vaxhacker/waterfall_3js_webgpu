// The development server and the standalone SDK consumer use the same host.
import { readFile } from 'node:fs/promises'
import { relative, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { build, transform } from 'esbuild'
import { brandPage } from './identity.mjs'

export const entries = {
  app: 'src/main.ts',
  'terrain-dev': 'src/gpu/prepare-worker.ts',
  'designer-dev': 'src/ui/designer-worker.ts',
}

export const startup = { opening: 'src/opening.ts', 'first-pipelines': 'src/first-pipelines.ts' }
// A page of its own, built only by build:player and --with-player. Studio's
// package has to hold the modules it imports, like those of the other entries.
export const player = { player: 'src/player.ts' }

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

export const musicIcons = { small: 'music-icon-32.png', vector: 'music-icon.svg', touch: 'music-icon-180.png' }

async function musicHead(inline, version) {
  const icon = async file => {
    if (!inline) return file
    const type = file.endsWith('.svg') ? 'svg+xml' : 'png'
    return `data:image/${type};base64,${await readFile(`public/${file}`, 'base64')}`
  }
  return `<title>WaterfallMusic · MIDI workstation</title>
  <meta name="application-name" content="WaterfallMusic">
  <meta name="apple-mobile-web-app-title" content="WaterfallMusic">
  <meta name="app-version" content="${version}">
  <meta name="theme-color" content="#041922">
  <meta name="description" content="Write patterns, play instruments and mix tracks in the WaterfallMusic MIDI workstation.">
  <link rel="icon" type="image/png" sizes="32x32" href="${await icon(musicIcons.small)}">
  <link rel="icon" type="image/svg+xml" sizes="any" href="${await icon(musicIcons.vector)}">
  <link rel="apple-touch-icon" sizes="180x180" href="${await icon(musicIcons.touch)}">`
}

// The Music SDK already includes the packed takes. Pass them to the
// worker once instead of including another 8 MB in every player.
const workerRecordings = {
  name: 'music-worker-recordings',
  setup(builder) {
    builder.onResolve({ filter: /^@waterfallmusic\/sdk\/devices\/(pad-)?recordings$/ }, ({ path }) =>
      ({ path, namespace: 'takes' }))
    builder.onLoad({ filter: /.*/, namespace: 'takes' }, ({ path }) => ({
      contents: path.endsWith('/pad-recordings')
        ? 'export const { padTakes, breakTakes, loopTakes, heldTakes } = samples'
        : 'export const { rackTakes } = samples',
    }))
  },
}

// Keep the instrument bank inside the single file without paying for a
// second uncompressed copy in the hosted page. Inflate on the worker thread.
// The first message supplies recordings, then the renderer takes over.
function channelProgram(source) {
  const program = 'self.onmessage=({data:samples})=>{self.onmessage=null;' + source + '}'
  const packed = gzipSync(program, { level: 9 }).toString('base64')
  return `(async () => {
    const pending = []
    self.onmessage = event => pending.push(event)
    const bytes = Uint8Array.from(atob('${packed}'), c => c.charCodeAt(0))
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    const script = await new Response(stream, { headers: { 'Content-Type': 'text/javascript' } }).blob()
    const url = URL.createObjectURL(script)
    try {
      importScripts(url)
    } finally {
      URL.revokeObjectURL(url)
    }
    for (const event of pending) self.onmessage(event)
  })().catch(() => {
    self.onmessage = null
    self.postMessage({ error: true })
  })`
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
    const { version } = JSON.parse(await readFile('package.json', 'utf8'))
    const head = await musicHead(poster.startsWith('data:'), version)
    const landscape = await readFile(root + 'waterfallmusic/cover.svg', 'base64')
    // Paint the opening before the inline pictures, recordings and workstation.
    const { outputFiles } = await build({
      entryPoints: [root + 'waterfallmusic/start.ts'],
      bundle: true, minify: true, write: false, target: 'es2022',
    })
    const opening = outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
    // Keep the processor in the single-file player. Resolve through the
    // installed Music SDK just like the desktop, including in the offline build.
    // Repository tests run without npm links. The packaged host instead
    // resolves these public names from the installed Studio package.
    const studio = await readFile('src/package.json', 'utf8').then(JSON.parse, error => {
      if (error.code !== 'ENOENT') throw error
    })
    const alias = studio && Object.fromEntries(Object.entries(studio.exports)
      .map(([key, file]) => [studio.name + key.slice(1), resolve('src', file)]))
    async function embeddedProgram(entry, recordings = false) {
      const { outputFiles } = await build({
        alias, plugins: recordings ? [publicImports, workerRecordings] : [publicImports],
        stdin: { contents: "import '@waterfallmusic/sdk/" + entry + "'", resolveDir: resolve(root) },
        bundle: true, format: 'iife', minify: true, write: false, target: 'es2022',
        loader: { '.css': 'text', '.svg': 'text', '.webp': 'dataurl', '.bin': 'dataurl', '.wgsl': 'text' },
      })
      const source = outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
      return recordings ? channelProgram(source) : source
    }
    const processor = await embeddedProgram('four-worklet')
    const editWorker = await embeddedProgram('edit-worker')
    const pads = await embeddedProgram('devices/pad-processor')
    const channels = await embeddedProgram('devices/channel-worker', true)
    const pictures = await desktopPictures(poster.startsWith('data:'))
    return html
      .replace('</style>', 'music-opening:not(:defined) { display: none }</style>')
      .replace('<title>Duet · Two-track mixer</title>', () => head)
      .replace('<main></main>', () =>
        '<noscript>Enable JavaScript to open WaterfallMusic.</noscript>' +
        `<music-opening cover><img slot="landscape" alt="" src="data:image/svg+xml;base64,${landscape}">` +
        `<span slot="caption">MIDI workstation · v${version}</span>` +
        '<span data-status>Loading instruments…</span></music-opening>' +
        '<script>' + opening + '</script><div id="waterfallmusic"></div>' +
        '<script id="desktop-pictures" type="application/json">' + pictures + '</script>' +
        '<script id="four-processor" type="text/plain">' + processor + '</script>' +
        '<script id="wf33-edit-worker" type="text/plain">' + editWorker + '</script>' +
        '<script id="music-pad-processor" type="text/plain">' + pads + '</script>' +
        '<script id="music-channel-worker" type="text/plain">' + channels + '</script>')
  }
  return html.replace('<main></main>', '<duet-desktop><main slot="mixer"></main><aside slot="eq"></aside><aside slot="history"></aside></duet-desktop>')
}
