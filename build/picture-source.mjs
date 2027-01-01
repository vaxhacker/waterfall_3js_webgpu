// What a scene picture depends on. Shared by `npm run pictures` and its test.
import { createHash } from 'node:crypto'
import { assetsIn } from './assets.mjs'
import { posix } from 'node:path'
import { readFile } from 'node:fs/promises'
import { build, transform } from 'esbuild'
import { compactShader } from './shader-text.mjs'

export const folder = 'packages/waterfall-core/public/gallery'
export const list = 'packages/waterfall-core/src/sim/shipped-pictures.json'

// Sound, and settings.ts with what only it needs. Their code draws nothing:
// what a scene gets from them is in its finished settings below.
const outside = ['settings', 'macros', 'scene-signals', 'effect-chains', 'insert-design', 'audio-design', 'scene-sounds', 'mixer', 'limiter-design', 'session-presets', 'event-log'].map((name) => `packages/waterfall-core/src/sim/${name}.ts`)

/** The scenes and tours of this checkout. A scene's key finds its picture. Its
 * look changes when the picture is out of date: with its settings as they are
 * drawn, moved by its signals, or with the code and textures that draw them. */
export async function readScenes() {
  const { files, code } = await drawingCode()
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import * as settings from './packages/waterfall-core/src/sim/settings'
        import { pictureKey, visible } from './packages/waterfall-core/src/sim/shipped-pictures'
        import { liveSettings } from './packages/waterfall-core/src/sim/modulation'
        import { stillTime } from './packages/waterfall-core/src/sim/still-time'
        import { Simulation } from './packages/waterfall-core/src/sim/dynamics'
        export { tours } from './packages/waterfall-core/src/sim/tours'
        const { presets, preset, defaults, authoredSettings } = settings
        const sim = new Simulation()
        // Most settings are sound. Drop those first, it is much faster.
        export const shown = Object.keys(defaults).filter((name) => visible(name, true))
        const pick = (s) => shown.map((name) => s[name])
        // The two moments a still reads its settings, as in scene-stills.ts,
        // each with the settings its author chose. After the first, only what differs.
        const finished = (index) => {
          const base = { ...preset(index), quality: 'Low', hdr: false }
          const [first, ...others] = [0, 1 / 60].flatMap((later) => {
            sim.time = sim.signalTime = stillTime(base) + later
            const live = liveSettings(base, sim)
            return [pick(live), pick(authoredSettings(live))]
          })
          return [first, ...others.map((values) => values.flatMap((value, i) => (value === first[i] ? [] : [i, value])))]
        }
        export const scenes = presets.map(({ name }, index) => ({ name, key: pictureKey(index), look: JSON.stringify(finished(index), visible) }))
        export const lists = (names) => JSON.stringify(names.map((name) => [name, settings[name]]).filter(([, value]) => typeof value !== 'function'))`,
    },
    bundle: true, write: false, format: 'esm', target: 'es2022', loader: { '.bin': 'empty' }, logLevel: 'error',
  })
  const { scenes, shown, tours, lists } = await import(
    'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
  // The renderer numbers some choices by their place in a list in settings.ts.
  const names = new Set()
  for (const file of files) {
    if (!file.endsWith('.ts')) continue
    for (const [, imports] of (await readFile(file, 'utf8')).matchAll(/import \{([^}]*)\} from '[^']*\/settings'/g))
      for (const name of imports.split(',')) if (!/^\s*(type\s|$)/.test(name)) names.add(name.trim().split(' ')[0])
  }
  for (const name of ['presets', 'controls', 'defaults']) names.delete(name)
  const shared = code + shown + lists([...names].sort())
  return { tours, files, scenes: scenes.map(({ look, ...scene }) => ({ ...scene, look: createHash('sha256').update(shared).update(look).digest('hex').slice(0, 8) })) }
}

// Fingerprint the module that actually draws the scene. Importing it through
// a public name should not invalidate a picture. Retargeting that name must.
// Keep the picture cache keyed by the same logical module names after
// moving the engine. Retargeting an import still changes its fingerprint.
function picturePath(file) {
  return file.replace(/^packages\/waterfall-core\/sdk\//, 'packages/sdk/').replace(/^packages\/waterfall-core\//, '')
}

export function drawingSource(file, text, imports) {
  const paths = new Map()
  for (const { original, path } of imports) {
    if (!original?.startsWith('@waterfallsim/')) continue
    const target = posix.relative(posix.dirname(picturePath(file)), picturePath(path)).replace(/\.ts$/, '')
    paths.set(original, target.startsWith('.') ? target : './' + target)
  }
  return text.replace(/(\bfrom\s+|\bimport\s*\(?\s*)(['"])(@waterfallsim\/[\w/-]+)\2/g,
    (match, prefix, quote, id) => paths.has(id) ? prefix + quote + paths.get(id) + quote : match)
}

/** The code and textures that draw every scene. Comments and layout don't count. */
async function drawingCode() {
  const start = ['packages/waterfall-core/src/gpu/scene-stills.ts', 'packages/waterfall-core/src/gpu/renderer.ts', 'packages/waterfall-core/src/gpu/prepare-worker.ts']
  const { metafile } = await build({
    entryPoints: start, bundle: true, write: false, outdir: '.cache/pictures', metafile: true, format: 'esm', target: 'es2022',
    loader: { '.wgsl': 'text', '.webp': 'file', '.bin': 'file' }, logLevel: 'error',
  })
  const found = new Set()
  const visit = (file) => {
    if (found.has(file) || outside.includes(file) || !/^packages\/waterfall-core\/(src|sdk)\//.test(file)) return
    found.add(file)
    for (const { path } of metafile.inputs[file].imports) if (metafile.inputs[path]) visit(path)
  }
  start.forEach(visit)
  const parts = await Promise.all([...found].sort().map(async (file) => {
    const bytes = await readFile(file)
    // Identifier minification depends on letter frequencies, even in erased
    // type annotations. Keep identifiers so those edits cannot change a look.
    const plain = file.endsWith('.ts') ? (await transform(drawingSource(file, bytes.toString(), metafile.inputs[file].imports),
      { loader: 'ts', minifySyntax: true, minifyWhitespace: true, target: 'es2022' })).code
      : file.endsWith('.wgsl') ? compactShader(bytes.toString()).replaceAll('\n', '')
      : bytes
    return picturePath(file) + createHash('sha256').update(plain).digest('hex')
  }))
  // The relief photos are files the app fetches, so no import names them.
  for (const name of await assetsIn('packages/waterfall-core/public/museum'))
    parts.push(name + createHash('sha256').update(await readFile(`packages/waterfall-core/public/museum/${name}`)).digest('hex'))
  const { dependencies } = JSON.parse(await readFile('package.json', 'utf8'))
  return {
    files: found,
    code: createHash('sha256').update(parts.join('\n')).update(dependencies.three).digest('hex'),
  }
}
