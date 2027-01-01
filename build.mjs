import { studioAudio } from './build/studio-audio.mjs'
import { isAsset, assetsIn, startupScripts } from './build/assets.mjs'
import { checkConfig } from './build/check-config.mjs'
import { communityPages } from './build/community.mjs'
import { designerWorker } from './build/designer-worker.mjs'
import { development, pageWithStyles, publicImports } from './build/host.mjs'
import { productPlugin } from '@waterfallsuite/core/build'
import { previewManifest, simulationEntry, simulation, music } from './build/suite.mjs'
import { workspace } from './build/workspace.mjs'
import { watchMusic, buildMusic } from './build/music.mjs'
import { litStyles, stylesForEditions } from './build/styles.mjs'
import { recordStyles } from './build/style-report.mjs'
import { beforeBuild, packageMode, recordPackage, verifyPackage } from './build/test-package.mjs'
import { checkTestSelection } from './build/test-selection.mjs'
import { build, context } from 'esbuild'
import { createHash } from 'node:crypto'
import { availableParallelism } from 'node:os'
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'

const test = process.argv.includes('--test')
if (test) checkTestSelection(process.argv.slice(2))
if (test) await import('./tests/background.mjs')
if (test && process.argv.includes('--browser-log')) process.env.DEBUG = 'pw:browser'
const develop = process.argv.includes('--serve') && !test
const manifestPath = process.argv.find(arg => arg.startsWith('--manifest='))?.slice(11)
const requested = process.argv.find(arg => arg.startsWith('--product='))?.slice(10)
if (manifestPath !== undefined && (!develop || requested || !manifestPath))
  throw Error('Use npm run play -- --manifest=path/to/product.json')
const preview = manifestPath ? await previewManifest(manifestPath) : undefined
const selected = preview?.product.engine ?? requested
if (selected && (!develop || ![simulation.engine, music.engine].includes(selected)))
  throw Error('Use --serve with --product=simulation or --product=music')
const musicOnly = selected === music.engine
const balanceTest = test && process.argv.includes('--balance')
const { proof, input, record } = packageMode(test, develop, process.argv)
const start = record && await beforeBuild()
const verified = proof && await verifyPackage(proof, input)
const { version } = JSON.parse(await readFile('package.json', 'utf8'))
// Set the Go runtime budget before the first esbuild service starts.
if (!test && !develop) process.env.GOMAXPROCS ??= String(Math.min(16, availableParallelism()))
// Loading the WGSL helper starts esbuild, so import it after setting the CPU budget.
const { shaderText } = await import('./build/shader-text.mjs')
const { html: pageHTML, cover } = musicOnly ? { html: '', cover: '' } : await pageWithStyles(version, develop, preview?.product)
const destination = develop ? '.cache/dev' + (selected ? '-' + selected : '') : balanceTest ? '.cache/balance' : 'dist'
// Validate hosted settings before copying shared assets.
const { hostedHTML, standaloneHTML } = musicOnly ? {} : communityPages(pageHTML, destination === 'dist' && !verified ? process.env : {})
if (!verified) {
  if (!musicOnly) await checkConfig([], (preview?.product ?? simulation).options.scene)
  await mkdir(destination, { recursive: true })
  await cp('packages/waterfall-core/public', destination, { recursive: true, filter: isAsset })
  await cp('LICENSE', destination + '/LICENSE.txt')
}
const options = {
  define: develop || verified ? {} : await designerWorker(),
  plugins: [publicImports, productPlugin(), stylesForEditions(), shaderText],
  alias: workspace,
  entryPoints: [simulationEntry],
  bundle: true,
  minify: !develop,
  target: 'es2022',
  // A small faceplate image shown on hover must be ready on the first paint.
  loader: { '.wgsl': 'text', '.webp': 'file', '.inline.webp': 'dataurl', '.bin': 'binary' },
  assetNames: 'assets/[name]-[hash]',
  outfile: destination + '/app.js',
  sourcemap: develop,
  logLevel: 'warning',
  logLimit: 4,
}
if (verified) {
  await runBrowserChecks(verified)
} else if (balanceTest) {
  await (await import('./tests/environmental-balance.mjs')).checkBalance()
} else if (develop) {
  const desk = selected === simulation.engine ? undefined : await watchMusic(destination, musicOnly, preview)
  let ctx = desk
  if (!musicOnly) {
    await writeFile(destination + '/index.html', pageHTML)
    ctx = await context({
      ...development(destination, litStyles, preview?.entry),
      sourcemap: true,
      logLevel: 'warning',
      logLimit: 4,
    })
    await ctx.watch()
  }
  const { port } = await ctx.serve({ servedir: destination, host: '127.0.0.1', port: 5173 })
  const root = 'http://127.0.0.1:' + port + '/'
  if (!musicOnly) console.log(preview?.product.title ?? simulation.title, root)
  if (desk) console.log(preview?.product.title ?? music.title, root + (musicOnly ? '' : 'products/' + music.slug + '/'))
} else {
  // Keep a single-file edition for file:// where reading local images into WebGPU is restricted.
  const [site, offline, bootstrap] = await Promise.all([
    build({
      ...options,
      entryPoints: { app: simulationEntry, 'first-pipelines': 'packages/waterfall-core/src/first-pipelines.ts' },
      loader: { ...options.loader, '.bin': 'file' },
      metafile: true,
      outfile: undefined,
      outdir: destination,
      entryNames: '[name]-[hash]',
      format: 'esm',
      splitting: true,
      chunkNames: '[name]-[hash]',
    }),
    build({
      ...options,
      loader: { ...options.loader, '.webp': 'dataurl' },
      write: false,
      logLevel: 'silent',
    }),
    build({ entryPoints: ['packages/waterfall-core/src/opening.ts'], plugins: [publicImports], bundle: true, minify: true, write: false, target: 'es2022' }),
  ])
  const opening = bootstrap.outputFiles[0].text
  const worker = await build({
    entryPoints: ['packages/waterfall-core/src/gpu/prepare-worker.ts'],
    plugins: [publicImports],
    bundle: true,
    write: false,
    minify: true,
    target: 'es2022',
    // The page sends decoded mesh data once when it starts the worker.
    loader: { '.bin': 'empty' },
  })
  const workerCode = worker.outputFiles[0].text
  const workerName = 'terrain-' + createHash('sha256').update(workerCode).digest('hex').slice(0, 12) + '.js'
  await writeFile(destination + '/' + workerName, workerCode)
  await recordStyles(site.metafile, cover, process.argv.includes('--css-report'))
  const outputs = Object.keys(site.metafile.outputs).map((file) => file.slice(destination.length + 1))
  const { script, pipelines } = startupScripts(site.metafile.outputs, destination)
  // Match the source, since field-stage.webp also produces an assets/field- URL.
  const asset = (source) => outputs.find((file) =>
    file.startsWith('assets/') && Object.hasOwn(site.metafile.outputs[`${destination}/${file}`].inputs, source))
  const starter = asset('packages/waterfall-core/src/materials/start.webp')
  const geometry = asset('packages/waterfall-core/src/materials/field.bin')
  if (!starter || !geometry) throw Error('Missing startup assets')
  // Give the shader modules first use of the connection. Keep app-only
  // dependencies in parallel and leave dynamic imports for their callers.
  const imports = (file) => site.metafile.outputs[`${destination}/${file}`].imports
    .filter(({ kind }) => kind === 'import-statement')
    .map(({ path }) => path.slice(destination.length + 1))
  const shaders = new Set(imports(pipelines))
  const preloads = [...new Set([...shaders, ...imports(script)])].map((file) =>
    `<link rel="modulepreload"${shaders.has(file) ? ' fetchpriority="high"' : ''} href="${file}">`).join('')
  // The app can prepare its own pipelines if the early script is late.
  const startup = [
    `<script>if(location.protocol==='file:')location.replace('offline.html')</script>`,
    `<script>${opening}</script>`,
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
    await Promise.all((await assetsIn('packages/waterfall-core/public/museum')).map(async (name) => {
      const file = `museum/${name}`
      const jpeg = await readFile(`packages/waterfall-core/public/${file}`)
      return [file, `data:image/jpeg;base64,${jpeg.toString('base64')}`]
    })),
  )
  // Keep the stone files separate so an offline load unwraps only the
  // selected layers. Hosted scenes fetch these paths on demand.
  const minerals = await Promise.all((await assetsIn('packages/waterfall-core/public/minerals')).map(async name => {
    const path = 'minerals/' + name
    const data = await readFile('packages/waterfall-core/public/' + path)
    return { path, tag: `<script type="text/plain" id="${path}">data:image/jpeg;base64,${data.toString('base64')}</script>` }
  }))
  const branding = ['icon.svg', 'icon-180.png', 'social.jpg']
  const identity = await Promise.all(branding.map((file) => readFile('packages/waterfall-core/public/' + file)))
  const intro = await readFile('packages/waterfall-core/public/intro.webm')
  const preview = await readFile('packages/waterfall-core/public/preview.webp')
  // Hash the same serialized recordings and images we embed in offline.html.
  const archiveHTML = [...archive, ...minerals].map(item => item.tag).join('')
  const museumJSON = JSON.stringify(museum)
  const musicHTML = await buildMusic()
  const release = createHash('sha256')
    .update(musicHTML)
    .update(Buffer.concat(identity))
    .update(hostedHTML)
    .update(workerName)
    .update(startup)
    .update(audioJSON)
    .update(archiveHTML)
    .update(museumJSON)
    .update(await readFile('LICENSE'))
    .update(await readFile('packages/waterfall-core/public/THIRD-PARTY-NOTICES.txt'))
    .update(intro)
    .update(preview)
    .digest('hex')
    .slice(0, 16)
  // Fingerprint every production build. A recorded release must also
  // pass the complete rack run before it can receive a package receipt.
  if (!test) {
    const { checkRelease } = await import('./tests/the-squirts/check.mjs')
    await checkRelease({ version, release, revision: start?.head, full: record })
  }
  await writeFile('dist/version.json', JSON.stringify(release))
  const siteHTML = hostedHTML.replace(
    '<head>',
    `<head><meta name="terrain-worker" content="${workerName}"><meta name="cascade-version" content="${release}">`,
  )
  await writeFile('dist/index.html', siteHTML.replace(marker, () => startup))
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
    'dist/offline.html',
    standalone.replace(
      marker,
      () =>
        `<script type="text/plain" id="terrain-code">${workerCode.replaceAll(/<\/script/gi, '<\\/script')}</script>${archiveHTML}${audioTag}<script type="application/json" id="cascade-museum">${museumJSON}</script><script>${app.replaceAll(/<\/script/gi, '<\\/script')}</script>`,
    ),
  )
  // Share the CI browser build with the Pages check. Local browser suites
  // skip packaging the SDKs unless they also need the hosted examples.
  const { writeProductPages } = await import('./build/product-pages.mjs')
  const products = await writeProductPages('.cache/products', destination)
  const includeExamples = !process.argv.includes('--products-only') && (!test || process.env.WATERFALL_BUILD_EXAMPLES === '1')
  const examples = includeExamples
    ? await (await import('./build/example-pages.mjs')).buildExamplePages(destination, workerName)
    : []
  await writeFile(
    'dist/site.json',
    JSON.stringify([
      'index.html',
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
      ...(await assetsIn('packages/waterfall-core/public/gallery')).map((file) => 'gallery/' + file),
      ...outputs,
      ...(await assetsIn('packages/waterfall-core/public/wallpapers')).map(file => 'wallpapers/' + file),
      ...products,
      ...examples,
    ]),
  )
  if (record) {
    console.log('WATERFALL_CHECK_INPUT=package-' + await recordPackage(start, version, Object.keys(audio)))
  }
  if (test) await runBrowserChecks(Object.keys(audio))
}

async function runBrowserChecks(audioFiles) {
  if (process.argv.includes('--audio-soak')) {
    const seconds = process.argv.find(flag => flag.startsWith('--seconds='))?.split('=')[1]
    const reported = process.argv.find(flag => flag.startsWith('--reported-cpus='))?.split('=')[1]
    const { testPlaybackLife } = await import('./tests/audio-lifecycle.mjs')
    const steady = process.argv.find(flag => flag.startsWith('--steady='))?.slice('--steady='.length).trim()
    testPlaybackLife(audioFiles, Number(seconds ?? 900), Number(reported ?? 0), steady)
  } else if (test && (process.argv.includes('--audio') || process.argv.includes('--environmental'))) {
    process.env.CASCADE_AUDIO_BROWSER = '1'
    if (process.argv.includes('--audio')) await import('./tests/audio.test.mjs')
    await import('./tests/environmental.test.mjs')
  } else if (test && process.argv.includes('--artwork')) await import('./build/artwork.mjs')
  else if (test && process.argv.includes('--window-performance')) await import('./tests/studio-window-performance.mjs')
  else if (test && process.argv.includes('--px24')) await import('./tests/px24-browser.mjs')
  else if (test && process.argv.includes('--pathfinder')) await import('./tests/pathfinder-browser.mjs')
  else if (test && process.argv.includes('--loupe')) await import('./tests/loupe-browser.mjs')
  else if (test && process.argv.includes('--analytics')) await import('./tests/analytics-browser.mjs')
  else if (test && process.argv.includes('--on-air')) await import('./tests/on-air-browser.mjs')
  else if (test && process.argv.includes('--webmcp')) await import('./tests/webmcp-browser.mjs')
  else if (test && (process.argv.includes('--toolbar') || process.argv.includes('--tools')))
    await import('./tests/toolbar.mjs')
  else if (test && process.argv.includes('--switch'))
    await import('./tests/scene-switch-browser.mjs')
  else if (test && process.argv.includes('--loop-transfer'))
    await (await import('./tests/loop-transfer.mjs')).loopTransfer()
  else if (test && process.argv.includes('--theme-switch'))
    await (await import('./tests/theme-switch.mjs')).themeTest()
  else if (test && process.argv.includes('--startup') && process.argv.includes('--network'))
    await (await import('./tests/startup-transfer.mjs')).transferTest()
  else if (test && process.argv.includes('--startup'))
    await (await import('./tests/startup.mjs')).startupTest()
  else if (test && process.argv.includes('--tab-audio'))
    await (await import('./tests/environmental-input.mjs')).checkTabInput()
  else if (test && process.argv.includes('--quality'))
    await (await import('./tests/quality.mjs')).qualityTest()
  else if (test && process.argv.includes('--tour-performance'))
    await (await import('./tests/tour-performance.mjs')).tourPerformanceTest()
  else if (test) {
    // The default browser suite always checks the complete interface.
    if (!process.argv.includes('--smoke-only')) await import('./tests/interface.mjs')
    if (!process.argv.includes('--interface')) {
      const { smokeTest } = await import('./tests/browser.mjs')
      await smokeTest(new URL('./dist/offline.html', import.meta.url).href)
    }
  }
}
