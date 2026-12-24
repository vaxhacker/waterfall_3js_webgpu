// What a scene picture depends on. Shared by `npm run pictures` and its test.
import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import { build, transform } from 'esbuild'

export const folder = 'public/gallery'
export const list = 'src/sim/shipped-pictures.json'

/** The scenes and tours of this checkout, with the key of each picture. */
export async function readScenes() {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        export { pictureKey } from './src/sim/shipped-pictures'
        export { controls, defaults, presets } from './src/sim/settings'
        export { tours } from './src/sim/tours'`,
    },
    bundle: true, write: false, format: 'esm', target: 'es2022', loader: { '.bin': 'empty' }, logLevel: 'error',
  })
  const { pictureKey, presets, defaults, controls, tours } = await import(
    'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
  // A signal that moves a control goes by the control's range.
  const ranges = Object.entries(controls).map(([name, range]) => [name, ...range.filter((part) => typeof part === 'number')])
  return { shared: JSON.stringify([defaults, ranges]), tours, scenes: presets.map(({ name }, index) => ({ name, key: pictureKey(index) })) }
}

// Sound and the desks that play it. They change nothing in a still.
const silent = ['settings', 'mixer', 'macros', 'audio-design', 'scene-sounds', 'session-presets', 'event-log'].map((name) => `src/sim/${name}.ts`)

/** Names the code, textures, defaults and control ranges that draw every scene. A scene's own
 * settings are in its key. So settings.ts and what only it needs, such as
 * tours and sounds, stay out. Comments and layout don't count. */
export async function drawingDigest(shared) {
  const start = ['src/gpu/scene-stills.ts', 'src/gpu/renderer.ts', 'src/gpu/prepare-worker.ts']
  const { metafile } = await build({
    entryPoints: start, bundle: true, write: false, outdir: '.cache/pictures', metafile: true, format: 'esm', target: 'es2022',
    loader: { '.wgsl': 'text', '.webp': 'file', '.bin': 'file' }, logLevel: 'error',
  })
  const found = new Set()
  const visit = (file) => {
    if (found.has(file) || silent.includes(file) || !file.startsWith('src/')) return
    found.add(file)
    for (const { path } of metafile.inputs[file].imports) if (metafile.inputs[path]) visit(path)
  }
  start.forEach(visit)
  const parts = await Promise.all([...found].sort().map(async (file) => {
    const bytes = await readFile(file)
    const plain = file.endsWith('.ts') ? (await transform(bytes.toString(), { loader: 'ts', minify: true, target: 'es2022' })).code
      : file.endsWith('.wgsl') ? bytes.toString().replace(/\/\/.*$/gm, '').replace(/\s+/g, ' ')
      : bytes
    return file + createHash('sha256').update(plain).digest('hex')
  }))
  // The relief photos are files the app fetches, so no import names them.
  for (const name of (await readdir('public/museum')).sort())
    parts.push(name + createHash('sha256').update(await readFile(`public/museum/${name}`)).digest('hex'))
  const { dependencies } = JSON.parse(await readFile('package.json', 'utf8'))
  return {
    files: found,
    digest: createHash('sha256').update(parts.join('\n')).update(shared).update(dependencies.three).digest('hex').slice(0, 12),
  }
}
