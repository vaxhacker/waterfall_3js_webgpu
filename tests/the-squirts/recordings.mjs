// The real sounds: every recording that WaterfallSim and WaterfallMusic ship.
// Drums, breaks, loops, held notes, rooms, water, weather, birds, readings and
// Apollo radio. They are read from this checkout, so there is nothing to
// download. Decoding needs ffmpeg, as the build scripts for these files do.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { block } from './probes.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))

// The six hits on the Rivet tape: name, start and length in seconds. The cuts
// match packages/waterfall-core/src/sim/rivet-kits.ts.
const hits = [
  ['kick-1', 0, 0.58],
  ['snare-1', 0.625, 0.48],
  ['hat-1', 1.125, 0.21],
  ['kick-2', 1.5, 0.58],
  ['snare-2', 2.125, 0.48],
  ['hat-2', 2.625, 0.21],
]

// WaterfallMusic keeps its recordings packed in two source files. Read them with
// the app's own code, so that the test hears what the devices play.
const devices = join(root, 'packages/waterfall-core/music/waterfallmusic/devices')
const { outputFiles } = await build({
  stdin: {
    resolveDir: devices,
    contents: `export { breakLoop, breakRate } from './breaks'
      export { breakTakes, heldTakes, loopTakes, padTakes } from './pad-recordings'
      export { rackTakes } from './recordings'
      export { recording, unpack } from './tape'`,
  },
  bundle: true,
  target: 'es2022',
  format: 'esm',
  platform: 'node',
  write: false,
})
const music = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

/** The mono WaterfallMusic recordings, as { name, family, take() }. A comment
 * above each one in the source file has its name. Unpacking waits until it is needed. */
function takes() {
  const list = []
  for (const [file, key, family, open] of [
    ['recordings', 'rackTakes', 'take', i => music.recording(i + 1)],
    ['pad-recordings', 'padTakes', 'pad', (i, id) => music.unpack(id, music.padTakes[i])],
    ['pad-recordings', 'heldTakes', 'note', (i, id) => music.unpack(id, music.heldTakes[i])],
    ['pad-recordings', 'breakTakes', 'break', i => ({ ...music.breakLoop(i), rate: music.breakRate })],
    // The app counts its loops on from the breaks.
    ['pad-recordings', 'loopTakes', 'loop', i => ({ ...music.breakLoop(music.breakTakes.length + i), rate: music.breakRate })],
  ]) {
    const source = readFileSync(join(devices, file + '.ts'), 'utf8')
    const from = source.indexOf(`export const ${key} = [`)
    const names = [...source.slice(from, source.indexOf('\n]', from)).matchAll(/\/\/ \d+ · (.+)/g)]
    if (from < 0 || names.length !== music[key].length) throw Error(`${key} has ${names.length} names for ${music[key].length} takes`)
    names.forEach(([, name], i) => {
      const id = `${family}/${name.toLowerCase().replaceAll(' ', '-')}`
      list.push({ name: id, family, take: () => open(i, id) })
    })
  }
  return list
}

/** Every recording as { name, family, file }, with a fixed cut for the drums.
 * New files in these folders join by themselves. */
export function recordings() {
  const list = hits.map(([hit, from, seconds]) => ({
    name: `drum/${hit}`,
    family: 'drum',
    file: 'packages/waterfall-core/public/audio/rivet-kits.wav',
    from,
    seconds,
  }))
  list.push(...takes())
  list.push({ name: 'water/mix', family: 'water', file: 'packages/waterfall-core/public/audio/water.wav' })
  // Room responses. On their own they sound like one clap in that room.
  for (const room of ['church', 'forest', 'hall', 'reactor']) {
    list.push({ name: `room/${room}`, family: 'room', file: `packages/waterfall-core/public/audio/${room}.wav` })
  }
  for (const [folder, family] of [
    ['field', 'field'],
    ['aviary', 'bird'],
    ['scripture', 'voice'],
    ['apollo', 'radio'],
  ]) {
    for (const file of readdirSync(join(root, 'packages/waterfall-core/public/audio', folder)).sort()) {
      if (!['.mp3', '.ogg', '.wav'].includes(extname(file))) continue
      list.push({ name: `${family}/${basename(file, extname(file))}`, family, file: `packages/waterfall-core/public/audio/${folder}/${file}` })
    }
  }
  for (const [name, file] of [
    ['afterglow', 'examples/phosphor/afterglow.mp3'],
    ['cathedral', 'docs/audio/sweet-wine-cathedral.mp3'],
  ]) {
    if (existsSync(join(root, file))) list.push({ name: `music/${name}`, family: 'music', file })
  }
  return list
}

/** Generated sounds that only imitate something we have a recording of. The
 * tests leave them out and play the real thing. */
export const imitations = new Set([
  'kick',
  'snare',
  'hats',
  'clap',
  'toms',
  'choir',
  'rain',
  'waterfall',
  'thunder',
  'birds',
  'crickets',
  'speech',
  'vowels',
])

// Decode to interleaved stereo at the wanted rate. The first 40 s are enough
// for the long Apollo tapes, and keep memory small.
function decode({ name, file, take, from = 0, seconds = 40 }, rate) {
  const mono = take?.()
  if (mono && !mono.left.every(Number.isFinite)) throw Error(`${name} has a nonfinite sample`)
  const args = [
    '-nostdin',
    '-v',
    'error',
    // On a pipe, ffmpeg skips the first 1.6 s even when told to start at 0.
    ...(from ? ['-ss', String(from)] : []),
    '-t',
    String(seconds),
    ...(mono ? ['-f', 'f32le', '-ar', String(mono.rate), '-ac', '1', '-i', '-'] : ['-i', join(root, file)]),
    '-ac',
    '2',
    '-ar',
    String(rate),
    '-f',
    'f32le',
    '-',
  ]
  let bytes
  try {
    bytes = execFileSync('ffmpeg', args, { input: mono?.left, maxBuffer: 2 ** 28 })
  } catch (error) {
    if (error.code === 'ENOENT') throw Error('The recordings need ffmpeg. Install it and try again.')
    throw error
  }
  const pcm = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + (bytes.length & ~7)))
  // Every run that plays recordings checks this, since the unit tests have no ffmpeg.
  const kept = pcm.length / 2 / rate,
    whole = mono && Math.min(seconds, mono.left.length / mono.rate)
  if (mono && Math.abs(kept - whole) > 0.001) throw Error(`${name}: ffmpeg kept ${kept} of ${whole} s`)
  return pcm
}

/** The loudest `seconds` of a recording, in the same shape as the generated
 * sounds: 0.8 peak, short fades, then `tail` seconds of silence. */
export function excerpt(entry, { rate, seconds = 1.6, tail = 0.8 }) {
  const pcm = decode(entry, rate),
    frames = pcm.length / 2,
    n = Math.min(frames, Math.round(seconds * rate))
  // Slide a window along in steps of 50 ms and keep the one with most energy.
  const hop = Math.round(0.05 * rate),
    energy = []
  for (let i = 0; i < frames; i += hop) {
    let sum = 0
    for (let j = 2 * i; j < 2 * Math.min(frames, i + hop); j++) sum += pcm[j] ** 2
    if (!Number.isFinite(sum)) throw Error(`${entry.name} decoded to a nonfinite sample`)
    energy.push(sum)
  }
  const span = Math.max(1, Math.floor(n / hop))
  let best = 0,
    most = -1
  for (let i = 0; i + span <= energy.length; i++) {
    let sum = 0
    for (let j = i; j < i + span; j++) sum += energy[j]
    if (sum > most) {
      most = sum
      best = i
    }
  }
  const at = Math.min(best * hop, frames - n),
    whole = Math.ceil((n + tail * rate) / block) * block
  const l = new Float32Array(whole),
    r = new Float32Array(whole),
    fade = Math.round(0.004 * rate)
  // Hits, takes and loops keep their attack. Everything else was cut from the middle of
  // something, so fade it in. Fade before measuring the peak: a loud first
  // moment that fades away must not hold the rest down.
  const attack = at === 0 && (entry.take || ['drum', 'room'].includes(entry.family)) ? 1 : fade
  let peak = 0
  for (let i = 0; i < n; i++) {
    const g = Math.min(1, (i + 1) / attack, (n - i) / fade)
    l[i] = pcm[2 * (at + i)] * g
    r[i] = pcm[2 * (at + i) + 1] * g
    peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
  }
  if (!peak) throw Error(`${entry.name} is silent after decoding`)
  for (let i = 0; i < n; i++) {
    l[i] *= 0.8 / peak
    r[i] *= 0.8 / peak
  }
  return { l, r, stop: n }
}
