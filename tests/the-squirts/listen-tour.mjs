// The tour as a page to listen to: every sound raw, then bent eleven ways.
//   node tests/the-squirts/listen-tour.mjs .cache/tour.html [--through warm/1] [--only bird]
// The page holds its own audio, so it opens from disk without a server. It
// contains the recordings, so keep it out of the repository.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { bendNames } from './bends.mjs'
import { delay, gear, play } from './gear.mjs'
import { everySound, layout } from './tour.mjs'

const {
  values,
  positionals: [out],
} = parseArgs({
  allowPositionals: true,
  options: { through: { type: 'string' }, only: { type: 'string', default: '' } },
})
if (!out || existsSync(out)) throw Error('Give a page name that does not exist yet')

const rate = 48000
// Family or name, so that both "bird" and "bird/owl" work.
const sounds = everySound(rate).filter(s => s.name.startsWith(values.only) || s.family === values.only)
if (!sounds.length) throw Error(`No sound starts with ${values.only}`)
const track = layout(sounds, rate)
let heard = track,
  title = 'Dry'
if (values.through) {
  const device = (await gear()).find(d => d.id === values.through)
  if (!device) throw Error(`No device called ${values.through}`)
  heard = play(device.make(rate), track, delay(device.make, rate))
  title = device.name
}
// One gain for the whole tour, -6 dB at the loudest moment. Matching every
// stop would hide exactly the level jumps that a device makes.
let peak = 1e-9
for (const c of [heard.l, heard.r]) for (const v of c) peak = Math.max(peak, Math.abs(v))
const pcm = new Float32Array(2 * heard.l.length)
for (let i = 0; i < heard.l.length; i++) {
  pcm[2 * i] = (heard.l[i] * 0.5) / peak
  pcm[2 * i + 1] = (heard.r[i] * 0.5) / peak
}
const mp3 = execFileSync(
  'ffmpeg',
  [
    '-nostdin',
    '-v',
    'error',
    '-f',
    'f32le',
    '-ar',
    String(rate),
    '-ac',
    '2',
    '-i',
    '-',
    '-b:a',
    '160k',
    '-f',
    'mp3',
    '-',
  ],
  { input: Buffer.from(pcm.buffer), maxBuffer: 2 ** 28 },
)
const data = {
  title,
  bends: bendNames,
  sounds: sounds.map(s => s.name),
  at: track.stops.map(s => Number((s.at / rate).toFixed(3))),
}
const page = readFileSync(new URL('./tour.html', import.meta.url), 'utf8')
writeFileSync(
  out,
  page
    .replace('"__TOUR__"', () => JSON.stringify(data).replaceAll('<', '\\u003c'))
    .replace('__AUDIO__', () => `data:audio/mpeg;base64,${mp3.toString('base64')}`),
)
console.log(`${out}: ${sounds.length} sounds, ${Math.round(heard.l.length / rate)} seconds, ${title}`)
