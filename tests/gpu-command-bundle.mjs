import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

// Only the compiled source is shared. Each process evaluates it in its own
// module graph, with its own landscape cache, device globals and test state.
const options = {
  stdin: {
    contents: [
      'gpu/stage',
      'controls/devices',
      'gpu/tour-scrub',
      'gpu/photo',
      'sim/video-rack',
      'sim/video-router',
      'sim/video-tape',
      'sim/picture-devices',
      'sim/replay-flow',
      'gpu/video-memory',
      'sim/slide-levels',
      'lab',
      'sim/placed-rocks',
      'sim/rock-shapes',
      'sim/rock-slide',
      'sim/slide-drag',
      'sim/photo',
      'sim/photo-png',
      'sim/photo-proof',
      'sim/png',
      'gpu/reconstruction',
      'sim/device-budget',
      'sim/geometry-detail',
      'sim/cinematic-shots',
      'gpu/scan-detail',
      'gpu/placed-rocks',
      'sim/scene-size',
      'sim/auto-fit',
      'sim/texture-budget',
      'sim/frame-pacing',
      'gpu/first-device',
      'gpu/mobile-start',
      'gpu/first-device',
      'gpu/preparation',
      'sim/land-parts',
      'gpu/materials',
      'gpu/reliefs',
      'sim/reliefs',
      'sim/relics',
      'sim/meridian',
      'sim/terrain',
      'gpu/relics',
      'ui/relics',
      'gpu/solid-instances',
      'gpu/cache',
      'gpu/loading-view',
      'gpu/loading-pipeline',
      'gpu/bank-visibility',
      'gpu/bank-lightmap',
      'gpu/field',
      'gpu/altar',
      'sim/altar',
      'sim/monolith',
      'sim/altar-glyphs',
      'sim/terrain',
      'gpu/solver',
      'gpu/wet-patterns',
      'sim/wet-patterns',
      'sim/wet-studies',
      'sim/grain-studies',
      'sim/branches',
      'sim/branch-music',
      'sim/scene-signals',
      'sim/sequencer',
      'sim/sidechain',
      'gpu/props',
      'gpu/palace',
      'sim/palace',
      'ui/palace',
      'gpu/landscape',
      'sim/terrain',
      'sim/tours',
      'sim/shot',
      'sim/next-tour',
      'sim/tour-intro',
      'sim/music-tour',
      'sim/random-scene',
      'sim/flashes',
      'sim/macro-sessions',
      'sim/macro-dials',
      'sim/effect-chains',
      'sim/nozzle',
      'sim/regional-weather',
      'sim/forecast-cycle',
      'sim/air-motion',
      'sim/weather-input',
      'sim/macros',
      'sim/macro-presets',
      'gpu/renderer',
      'gpu/coverage',
      'gpu/render-quality',
      'gpu/opening',
      'gpu/post-processing',
      'gpu/render-targets',
      'gpu/scene-attachments',
      'gpu/bank-draw',
      'gpu/part-passes',
      'gpu/light-grid',
      'gpu/mist',
      'gpu/moss-coat',
      'gpu/moss-strands',
      'gpu/moss-plan',
      'gpu/lava-fire',
      'gpu/tree-root-draw',
      'gpu/timer',
      'gpu/vertex-layouts',
      'gpu/frame/globals',
      'gpu/frame/writer',
      'gpu/pipelines',
      'gpu/shader-source',
      'gpu/probe',
      'gpu/pixel-probe',
      'sim/settings',
      'sim/collections',
      'sim/dynamics',
      'sim/stone',
      'sim/debris-design',
      'sim/debris',
      'sim/debris-presets',
      'sim/drop-profile',
      'sim/decompression',
      'sim/nappe',
      'sim/hard-floor',
      'sim/underwater',
      'sim/underwater-looks',
      'sim/layer-clocks',
      'sim/camera',
      'sim/dive-audio',
      'controls/navigation',
      'sim/crossfader',
      'sim/slides',
      'sim/transition',
      'sim/config',
      'sim/environment',
      'sim/performance',
      'sim/neon',
      'sim/bash-programs',
      'sim/post-programs',
      'ui/post-study',
      'ui/orbit-raster',
      'sim/water-light',
      'sim/suns',
      'sim/veil',
      'ui/suns',
      'sim/orrery',
      'sim/sky-edit',
      'sim/orrery-programs',
      'sim/ripples',
      'sim/flood-memory',
      'sim/headworks',
      'sim/headworks-design',
      'sim/inflow',
      'sim/transit-tube',
      'sim/liquid-mix',
      'sim/material-studio',
      'sim/cascade',
      'gpu/static-sky',
      'ui/instrument-catalog',
      'ui/instrument-entry',
      'sim/ballast',
      'sim/beam-meter',
      'sim/moonlight',
      'sim/scene-crop',
      'ui/moon-optics',
      'ui/moon-guides',
      'ui/press-drag',
      'ui/lunar-disc',
      'sim/color-temperature',
      'sim/lighting',
      'sim/optics',
      'sim/paint-cycle',
      'sim/break-score',
      'sim/scene-signals',
      'sim/paint-strip',
      'sim/print-curve',
      'sim/designer',
      'sim/lip-plan',
      'gpu/lip-rapids',
      'sim/paint-studies',
      'sim/liminal',
      'ui/lighting',
      'sim/stability',
      'sim/zones',
      'sim/zone-effects',
      'sim/color-recipes',
      'gpu/color-scope',
      'ui/stability',
      'sim/liquid-forms',
      'sim/drips',
      'gpu/local-reflection',
      'gpu/relief',
      'sim/suspended',
      'sim/sphere-contacts',
      'sim/channel',
      'sim/dye',
      'sim/waterway',
      'sim/scene-frame',
      'sim/dye-current',
      'sim/dye-flow',
      'sim/dye-eddies',
      'sim/sidechain',
      'gpu/dye-atlas',
      'ui/suspended',
      'sim/whitewater',
      'sim/thermal',
      'sim/tension',
      'ui/tension-model',
      'sim/lens',
      'sim/close-focus',
      'sim/share',
      'sim/equations',
      'sim/recipe',
      'sim/modulation',
      'ui/water-light',
    ]
      .map((k) => 'export * from "./src/' + k + '"')
      .concat("export {initialPattern as videoPattern, target as sequencerTarget} from './src/sim/px24'")
      .concat("import { DataUtils } from 'three'; export const halfToFloat = DataUtils.fromHalfFloat")
      .join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.bin': 'binary', '.wgsl': 'text', '.webp': 'empty' },
  write: false,
}

async function compile() {
  const { build } = await import('esbuild')
  const { outputFiles } = await build(options)
  return outputFiles[0].contents
}

// The Studio and World suites each start many workers using the same fixture.
// Publish the finished module before spawning any, and discard it after the run.
export async function withWorkerFixtures(entries, run) {
  if (entries[0] === '--sdk') return withCommandSource(undefined, run)
  if (!entries.some(entry => entry === 'tests/world-suites.mjs' || entry === 'tests/studio-suites.mjs'))
    return run(process.env)
  return withCommandSource(await compile(), run)
}

export async function withCommandSource(contents, run) {
  await mkdir('.cache', { recursive: true })
  const folder = await mkdtemp(`.cache/commands-${process.pid}-`)
  try {
    if (contents !== undefined) await writeFile(join(folder, 'gpu.mjs'), contents)
    return await run({ ...process.env, CASCADE_COMMAND_FIXTURE: basename(folder) })
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}

// Only direct children of this runner may reuse its compiled fixtures.
// A new checkout, a nested runner and each standalone test build their own.
function workerFolder() {
  const folder = process.env.CASCADE_COMMAND_FIXTURE
  if (folder?.startsWith(`commands-${process.ppid}-`) && basename(folder) === folder)
    return join('.cache', folder)
}

export async function loadCommands() {
  const folder = workerFolder()
  if (folder && existsSync(join(folder, 'gpu.mjs'))) return import(pathToFileURL(join(folder, 'gpu.mjs')))
  const contents = await compile()
  return import('data:text/javascript;base64,' + Buffer.from(contents.buffer, contents.byteOffset, contents.byteLength).toString('base64'))
}

// Compile on first use. Several workers can start on the same Music fixture
// at once. Elect one builder and publish only the finished file. If the
// builder dies without releasing its lock, fall back to a private build.
export async function workerBundle(name, build) {
  const folder = workerFolder()
  if (!folder) return
  const path = join(folder, name)
  const lock = path + '.building'
  for (let attempt = 0; attempt < 200; attempt++) {
    if (existsSync(path)) return path
    try {
      await mkdir(lock)
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
      await delay(25)
      continue
    }
    try {
      if (!existsSync(path)) {
        const temporary = path + '.' + process.pid
        await writeFile(temporary, await build())
        await rename(temporary, path)
      }
      return path
    } finally {
      await rm(lock, { recursive: true, force: true })
    }
  }
}

export async function workerModule(name, build) {
  const file = await workerBundle(name, build)
  return import(file ? pathToFileURL(file) : 'data:text/javascript;base64,' + Buffer.from(await build()).toString('base64'))
}

export async function workerSource(name, build) {
  const file = await workerBundle(name, build)
  return file ? readFile(file, 'utf8') : build()
}
