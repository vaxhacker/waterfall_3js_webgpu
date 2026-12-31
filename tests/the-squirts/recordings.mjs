// The real sounds: every recording that WaterfallSim ships, 120 in all. Drums,
// the sixteen WaterfallMusic takes, rooms, water, weather, birds, readings and
// Apollo radio. They
// are read from this checkout, so there is nothing to download.
// Decoding needs ffmpeg, as the build scripts for these files do.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { block } from './probes.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))

// The six hits on the Rivet tape: name, start and length in seconds. The cuts
// match src/sim/rivet-kits.ts.
const hits = [
  ['kick-1', 0, 0.58],
  ['snare-1', 0.625, 0.48],
  ['hat-1', 1.125, 0.21],
  ['kick-2', 1.5, 0.58],
  ['snare-2', 2.125, 0.48],
  ['hat-2', 2.625, 0.21],
]

// The WaterfallMusic takes sit in a source file as base64, one per line under
// a comment with number and name. They are mono, 16 bit, at 32 kHz.
function takes() {
  const source = readFileSync(join(root, 'examples/mixer/waterfallmusic/devices/recordings.ts'), 'utf8')
  return [...source.matchAll(/\/\/ \d+ · (.+)\n\s*'([^']+)'/g)].map(([, name, pcm]) => ({
    name: `take/${name.toLowerCase().replaceAll(' ', '-')}`,
    family: 'take',
    pcm: Buffer.from(pcm, 'base64'),
  }))
}

/** Every recording as { name, family, file }, with a fixed cut for the drums.
 * New files in these folders join by themselves. */
export function recordings() {
  const list = hits.map(([hit, from, seconds]) => ({
    name: `drum/${hit}`,
    family: 'drum',
    file: 'public/audio/rivet-kits.wav',
    from,
    seconds,
  }))
  list.push(...takes())
  list.push({ name: 'water/mix', family: 'water', file: 'public/audio/water.wav' })
  // Room responses. On their own they sound like one clap in that room.
  for (const room of ['church', 'forest', 'hall', 'reactor']) {
    list.push({ name: `room/${room}`, family: 'room', file: `public/audio/${room}.wav` })
  }
  for (const [folder, family] of [
    ['field', 'field'],
    ['aviary', 'bird'],
    ['scripture', 'voice'],
    ['apollo', 'radio'],
  ]) {
    for (const file of readdirSync(join(root, 'public/audio', folder)).sort()) {
      if (!['.mp3', '.ogg', '.wav'].includes(extname(file))) continue
      list.push({ name: `${family}/${basename(file, extname(file))}`, family, file: `public/audio/${folder}/${file}` })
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
function decode({ file, pcm, from = 0, seconds = 40 }, rate) {
  const args = [
    '-nostdin',
    '-v',
    'error',
    '-ss',
    String(from),
    '-t',
    String(seconds),
    ...(pcm ? ['-f', 's16le', '-ar', '32000', '-ac', '1', '-i', '-'] : ['-i', join(root, file)]),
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
    bytes = execFileSync('ffmpeg', args, { input: pcm, maxBuffer: 2 ** 28 })
  } catch (error) {
    if (error.code === 'ENOENT') throw Error('The recordings need ffmpeg. Install it and try again.')
    throw error
  }
  return new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + (bytes.length & ~7)))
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
  // Hits and takes keep their attack. Everything else was cut from the middle of
  // something, so fade it in. Fade before measuring the peak: a loud first
  // moment that fades away must not hold the rest down.
  const attack = at === 0 && ['drum', 'room', 'take'].includes(entry.family) ? 1 : fade
  let peak = 1e-9
  for (let i = 0; i < n; i++) {
    const g = Math.min(1, (i + 1) / attack, (n - i) / fade)
    l[i] = pcm[2 * (at + i)] * g
    r[i] = pcm[2 * (at + i) + 1] * g
    peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
  }
  for (let i = 0; i < n; i++) {
    l[i] *= 0.8 / peak
    r[i] *= 0.8 / peak
  }
  return { l, r, stop: n }
}
