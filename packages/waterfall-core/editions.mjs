// The public installer and the release site use the same optimized simulator.
import { createHash } from 'node:crypto'
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { assetsIn, isAsset, startupScripts } from './assets.mjs'
import { studioAudio } from './audio.mjs'
import { musicIcons, readProduct, simulationCover, productPlugin } from './build.mjs'
import { openingLand } from './opening-land.mjs'
import { bakeOpening } from './player.mjs'
import { quickPasses } from './quick-passes.mjs'
import { stylesForEditions } from './styles.mjs'

export { openingLand, quickPasses }
export { buildPlayer, openingAssets } from './player.mjs'

const source = name => fileURLToPath(new URL('./src/' + name, import.meta.url))
const media = name => fileURLToPath(new URL('./public/' + name, import.meta.url))
const license = new URL('./LICENSE', import.meta.url)
const projectPath = file => relative(process.cwd(), resolve(file)).replaceAll('\\', '/')

export async function copyPublicAssets(outdir) {
  await mkdir(outdir, { recursive: true })
  await cp(media(''), outdir, { recursive: true, filter: isAsset })
  await cp(license, join(outdir, 'LICENSE.txt'))
}

// Keep the drawing worker available in the single-file player as well.
// The development server watches its own entry point instead.
export async function designerWorker({ alias = {}, plugins = [] } = {}) {
  const { outputFiles } = await build({
    entryPoints: [source('ui/designer-worker.ts')],
    alias, plugins,
    bundle: true,
    target: 'es2022',
    minify: true,
    write: false,
  })
  return { DESIGNER_WORKER_SOURCE: JSON.stringify(outputFiles[0].text) }
}

/** Compile the optimized web and single-file editions from one product.
 * The site supplies optional hosting metadata and handles its own publication.
 */
export async function buildSimulationEditions(file, {
  outdir, version = 'dev', alias = {}, plugins = [], extraContent = '', beforeWrite, withPlayer = false,
  pages = html => ({ hostedHTML: html, standaloneHTML: html }),
} = {}) {
  if (!outdir) throw new TypeError('Choose an output directory')
  const destination = projectPath(outdir)
  if (!destination) throw Error('Build in a separate directory')
  const product = await readProduct(file)
  const { html, cover } = await simulationCover(product, version)
  const { hostedHTML, standaloneHTML } = pages(html)
  await copyPublicAssets(destination)
  const { shaderText } = await import('./shader-text.mjs')
  const firstPipelines = source('first-pipelines.ts')
  const options = {
    define: await designerWorker({ alias, plugins }),
    plugins: [...plugins, productPlugin(file, product), stylesForEditions(), shaderText],
    alias,
    entryPoints: [file],
    bundle: true,
    minify: true,
    target: 'es2022',
    // A small faceplate image shown on hover must be ready on the first paint.
    loader: { '.wgsl': 'text', '.webp': 'file', '.inline.webp': 'dataurl', '.bin': 'binary' },
    assetNames: 'assets/[name]-[hash]',
    outfile: destination + '/app.js',
    logLevel: 'warning',
    logLimit: 4,
  }
  // The optional light player, early animated cover and terrain worker all
  // start from the same product scene. A later scene request still takes priority.
  const { scene, settings } = product.options
  const seed = await openingLand({ alias, plugins, scene, settings })
  const player = await bakeOpening(destination, withPlayer, { alias, plugins, title: product.title }, seed)
  const openingModule = {
    name: 'opening-module',
    setup(builder) {
      // Only eligible desktop starts will request this separately hashed file.
      builder.onResolve({ filter: /^@waterfallsim\/studio\/graphics\/opening-player$/ }, () => ({
        path: './' + player.script, external: true,
      }))
    },
  }
  const [site, offline, bootstrap] = await Promise.all([
    build({
      ...options,
      entryPoints: { app: file, 'first-pipelines': firstPipelines },
      loader: { ...options.loader, '.bin': 'file' },
      metafile: true,
      outfile: undefined,
      outdir: destination,
      entryNames: '[name]-[hash]',
      format: 'esm',
      splitting: true,
      chunkNames: '[name]-[hash]',
    }),
    // Reading local images into WebGPU is restricted on file:// URLs.
    build({
      ...options,
      loader: { ...options.loader, '.webp': 'dataurl' },
      write: false,
      logLevel: 'silent',
    }),
    build({
      entryPoints: [source('opening.ts')], alias, plugins: [openingModule, ...plugins],
      bundle: true, minify: true, write: false, target: 'es2022',
    }),
  ])
  const opening = bootstrap.outputFiles[0].text
  const worker = await build({
    define: { __openingLand: JSON.stringify(seed) },
    entryPoints: [source('gpu/prepare-worker.ts')],
    alias, plugins,
    bundle: true,
    write: false,
    minify: true,
    target: 'es2022',
    // Mesh data comes from the page, including during a streamed start.
    loader: { '.bin': 'empty' },
  })
  const workerCode = worker.outputFiles[0].text
  const workerName = 'terrain-' + createHash('sha256').update(workerCode).digest('hex').slice(0, 12) + '.js'
  await writeFile(destination + '/' + workerName, workerCode)
  const outputs = Object.keys(site.metafile.outputs).map((file) => file.slice(destination.length + 1))
  const { script, pipelines } = startupScripts(site.metafile.outputs, destination, projectPath(file), projectPath(firstPipelines))
  // Match the source, since field-stage.webp also produces an assets/field- URL.
  const asset = name => outputs.find(path =>
    path.startsWith('assets/') && Object.keys(site.metafile.outputs[`${destination}/${path}`].inputs)
      .some(id => id === name || id.endsWith('/' + name)))
  const starter = asset('src/materials/start.webp')
  const geometry = asset('src/materials/field.bin')
  if (!starter || !geometry) throw Error('Missing startup assets')
  // Give the shader modules first use of the connection. Keep app-only
  // dependencies in parallel and leave dynamic imports for their callers.
  const imports = (file) => site.metafile.outputs[`${destination}/${file}`].imports
    .filter(({ kind }) => kind === 'import-statement')
    .map(({ path }) => path.slice(destination.length + 1))
  const shaders = new Set(imports(pipelines))
  const preloads = [...new Set([...shaders, ...imports(script)])].map((file) =>
    `<link rel="modulepreload"${shaders.has(file) ? ' fetchpriority="high"' : ''} href="${file}">`).join('')
  // Ordinary launches and the offline edition do not fetch the Quick pack.
  const quick = await quickPasses({ alias, plugins })
  await writeFile(join(destination, quick.name), quick.text)
  const startup = [
    `<script>if(location.protocol==='file:')location.replace('offline.html')</script>`,
    `<script data-quick="${quick.name}" data-field="${geometry}" data-ravine="${player.file}">${opening}</script>`,
    preloads,
    `<script type="module" async fetchpriority="high" src="${pipelines}"></script>`,
    // Let the material loader fetch the atlas itself. Chrome can lose the
    // body of a preloaded atlas on an immediate retry after a network error.
    `<link rel="preload" as="fetch" crossorigin fetchpriority="low" href="${geometry}">`,
    `<script type="module" src="${script}"></script>`,
  ].join('')
  const marker = '<script defer src="app.js"></script>'
  const { audio, archive, tag: audioTag, audioJSON } = await studioAudio()
  const museum = Object.fromEntries(
    await Promise.all((await assetsIn(media('museum'))).map(async (name) => {
      const file = `museum/${name}`
      const jpeg = await readFile(media(file))
      return [file, `data:image/jpeg;base64,${jpeg.toString('base64')}`]
    })),
  )
  // Keep the stone files separate so an offline load unwraps only the
  // selected layers. Hosted scenes fetch these paths on demand.
  const minerals = await Promise.all((await assetsIn(media('minerals'))).map(async name => {
    const path = 'minerals/' + name
    const data = await readFile(media(path))
    return { path, tag: `<script type="text/plain" id="${path}">data:image/jpeg;base64,${data.toString('base64')}</script>` }
  }))
  const branding = ['icon.svg', 'icon-180.png', 'social.jpg', ...Object.values(musicIcons)]
  const identity = await Promise.all(branding.map((file) => readFile(media(file))))
  const intro = await readFile(media('intro.webm'))
  const preview = await readFile(media('preview.webp'))
  // Hash the same serialized recordings and images we embed in offline.html.
  const archiveHTML = [...archive, ...minerals].map(item => item.tag).join('')
  const museumJSON = JSON.stringify(museum)
  const release = createHash('sha256')
    .update(extraContent)
    .update(Buffer.concat(identity))
    .update(hostedHTML)
    .update(workerName)
    .update(player.fingerprint ?? '')
    .update(startup)
    .update(audioJSON)
    .update(archiveHTML)
    .update(museumJSON)
    .update(await readFile(license))
    .update(await readFile(media('THIRD-PARTY-NOTICES.txt')))
    .update(intro)
    .update(preview)
    .digest('hex')
    .slice(0, 16)
  await beforeWrite?.(release)
  await writeFile(join(destination, 'version.json'), JSON.stringify(release))
  const siteHTML = hostedHTML.replace(
    '<head>',
    `<head><meta name="terrain-worker" content="${workerName}"><meta name="cascade-version" content="${release}">`,
  )
  await writeFile(join(destination, 'index.html'), siteHTML.replace(marker, () => startup))
  // The cover and two Lit stylesheets use the same poster. Give the
  // standalone page one copy that also reaches the shadow roots.
  const poster = (text) => text.replaceAll('url(preview.webp)', 'var(--offline-preview)')
  const standalone = poster(standaloneHTML)
    .replace('<style>', `<style>:root{--offline-preview:url(data:image/webp;base64,${preview.toString('base64')})}`)
    .replace('href="icon.svg"', `href="data:image/svg+xml;base64,${identity[0].toString('base64')}"`)
    .replace('href="icon-180.png"', `href="data:image/png;base64,${identity[1].toString('base64')}"`)
  const app = poster(offline.outputFiles[0].text)
    .replace('src="intro.webm"', `src="data:video/webm;base64,${intro.toString('base64')}"`)
  await writeFile(
    join(destination, 'offline.html'),
    standalone.replace(
      marker,
      () =>
        `<script type="text/plain" id="terrain-code">${workerCode.replaceAll(/<\/script/gi, '<\\/script')}</script>${archiveHTML}${audioTag}<script type="application/json" id="cascade-museum">${museumJSON}</script><script>${app.replaceAll(/<\/script/gi, '<\\/script')}</script>`,
    ),
  )
  const files = [
    'index.html',
    quick.name,
    ...player.files,
    ...branding,
    'preview.webp',
    'intro.webm',
    'version.json',
    'LICENSE.txt',
    'THIRD-PARTY-NOTICES.txt',
    workerName,
    ...Object.keys(audio),
    ...archive.map(item => item.path),
    ...Object.keys(museum),
    ...minerals.map(item => item.path),
    ...(await assetsIn(media('gallery'))).map((file) => 'gallery/' + file),
    ...outputs,
    ...(await assetsIn(media('wallpapers'))).map(file => 'wallpapers/' + file),
  ]
  return { product, release, files, workerName, audioFiles: Object.keys(audio), metafile: site.metafile, cover }
}
