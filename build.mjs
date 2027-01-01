import { checkConfig } from './build/check-config.mjs'
import { communityPages } from './build/community.mjs'
import { publicImports } from './build/host.mjs'
import { watchProduct } from '@waterfallsuite/core/build'
import { previewManifest, simulationEntry, simulation, music, musicEntry } from './build/suite.mjs'
import { workspace } from './build/workspace.mjs'
import { buildMusic } from './build/music.mjs'
import { buildSimulationEditions, copyPublicAssets } from '@waterfallsuite/core/editions'
import { recordStyles } from './build/style-report.mjs'
import { beforeBuild, packageMode, recordPackage, verifyPackage } from './build/test-package.mjs'
import { checkTestSelection } from './build/test-selection.mjs'
import { availableParallelism } from 'node:os'
import { readFile, writeFile } from 'node:fs/promises'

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
const destination = develop ? '.cache/dev' + (selected ? '-' + selected : '') : balanceTest ? '.cache/balance' : 'dist'
if (!verified && !musicOnly) await checkConfig([], (preview?.product ?? simulation).options.scene)
if (!verified && (develop || balanceTest)) await copyPublicAssets(destination)
if (verified) {
  await runBrowserChecks(verified)
} else if (balanceTest) {
  await (await import('./tests/environmental-balance.mjs')).checkBalance()
} else if (develop) {
  const profile = { outdir: destination, alias: workspace, plugins: [publicImports], version, shared: true }
  const desk = selected === simulation.engine ? undefined :
    await watchProduct(preview?.entry ?? musicEntry, { ...profile, nested: !musicOnly })
  const ctx = musicOnly ? desk : await watchProduct(preview?.entry ?? simulationEntry, profile)
  const { port } = await ctx.serve({ servedir: destination, host: '127.0.0.1', port: 5173 })
  const root = 'http://127.0.0.1:' + port + '/'
  if (!musicOnly) console.log(preview?.product.title ?? simulation.title, root)
  if (desk) console.log(preview?.product.title ?? music.title, root + (musicOnly ? '' : 'products/' + music.slug + '/'))
} else {
  const { workerName, files, audioFiles, metafile, cover } = await buildSimulationEditions(simulationEntry, {
    outdir: destination, alias: workspace, version, plugins: [publicImports],
    withPlayer: process.argv.includes('--with-player'),
    pages: html => communityPages(html, process.env),
    extraContent: await buildMusic(),
    async beforeWrite(release) {
      // Reject an unverified package before updating either entry page.
      if (test) return
      const { checkRelease } = await import('./tests/the-squirts/check.mjs')
      await checkRelease({ version, release, revision: start?.head, full: record })
    },
  })
  await recordStyles(metafile, cover, process.argv.includes('--css-report'))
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
      ...files,
      ...products,
      ...examples,
    ]),
  )
  if (record) {
    console.log('WATERFALL_CHECK_INPUT=package-' + await recordPackage(start, version, audioFiles))
  }
  if (test) await runBrowserChecks(audioFiles)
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
