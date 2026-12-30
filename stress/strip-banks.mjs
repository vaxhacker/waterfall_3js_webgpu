import { build } from 'esbuild'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
const studio = createRequire(resolve('src/package.json'))
const resolveStudio = {
  name: 'studio-exports',
  setup(builder) {
    builder.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({ path: studio.resolve(path) }))
  },
}
const emit = async (dir, contents, out) =>
  build({
    plugins: [resolveStudio],
    stdin: { contents, resolveDir: resolve(dir) },
    loader: { '.wgsl': 'text', '.webp': 'dataurl', '.bin': 'dataurl', '.css': 'text' },
    bundle: true,
    format: 'esm',
    platform: 'browser',
    outfile: '.cache/' + out + '.mjs',
  })
await emit(
  'src',
  "export * from '@waterfallsim/studio/scene/constellation/bank'; export * from '../tests/the-squirts/probes.mjs'; export * from '../tests/the-squirts/response.mjs'",
  'strip-dsp',
)
await emit(
  'examples/mixer',
  "export * from '@waterfallmusic/sdk/generators/bank'; export * from '@waterfallmusic/sdk/devices/bank';export * from '@waterfallmusic/sdk/sequence'; export {MidiQueue} from '@waterfallmusic/sdk/midi-output'",
  'strip-midi',
)
const { devices } = await import('./strip-dsp.mjs')
const { generators, deviceBank } = await import('./strip-midi.mjs')
for (const [kind, bank] of Object.entries({
  dsp: Object.values(devices),
  gen: Object.values(generators),
  rack: [...deviceBank.values()],
})) {
  let total = 0,
    shown = 0,
    patches = 0
  for (const d of bank) {
    let n = d.dials.length,
      k = d.dials.filter(x => !x.hidden && !x.advanced).length
    console.log(
      [
        kind,
        d.id,
        d.kind ?? '-',
        d.create ? 'audio' : d.modulate ? 'mod' : d.render ? 'render' : 'notes',
        n,
        k,
        d.presets.length,
      ].join(' '),
    )
    total += n
    shown += k
    patches += d.presets.length
  }
  console.log(kind, { total, shown, patches })
}
