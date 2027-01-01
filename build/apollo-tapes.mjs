// Optional mastering pass. Read the unedited NASA MP3s from the
// specified folder. The web build needs only the finished excerpts.
import { execFile } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [originals, only] = process.argv.slice(2)
if (!originals) throw Error('Usage: node build/apollo-tapes.mjs <originals folder> [reel]')
const tapes = JSON.parse(readFileSync('packages/waterfall-core/src/sim/apollo-tapes.json', 'utf8'))
if (only && !tapes.some(t => t.file === only)) throw Error(`Unknown APOLLO reel ${only}`)
const rate = 16000
const frame = rate / 25
const power = db => 10 ** (db / 20)
const db = n => 20 * Math.log10(Math.max(n, 1e-6))
const percentile = (xs, fraction) => xs.slice().sort((a,b) => a-b)[Math.floor(xs.length * fraction)]
async function ffmpeg(args, input) {
  const bytes = await new Promise((resolve, reject) => {
    const child = execFile('ffmpeg', ['-nostdin', '-v', 'error', ...args], {encoding:'buffer', maxBuffer: 48000000},
      (error, stdout) => error ? reject(error) : resolve(stdout))
    child.stdin.end(input)
  })
  return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4)
}
const format = ['-ac', '1', '-ar', String(rate), '-f', 'f32le']
function rms(block) {
  let sq = 0
  for (const x of block) sq += x * x
  return Math.sqrt(sq / block.length)
}
// Goertzel bins straddle the two keying tones. Flag a frame only if
// a single narrow line accounts for much of its energy.
const bins = Array.from({length: 9}, (_, i) => 2 * Math.cos(2 * Math.PI * (2400 + i * 25) / rate))
function tone(block, level) {
  if (level < 0.008) return false
  for (const k of bins) {
    let a = 0, b = 0
    for (let i = 0; i < block.length; ++i) {
      const p = block[i] + k * a - b
      b = a
      a = p
    }
    if (2 * (a * a + b * b - k * a * b) > 0.36 * (level * frame) ** 2) return true
  }
  return false
}
function windows(pcm, fn) {
  return Array.from({length: Math.floor(pcm.length / frame)}, (_, i) => fn(pcm.subarray(i * frame, (i+1) * frame)))
}
function master(pcm) {
  const raw = windows(pcm, rms)
  const gates = windows(pcm, (block) => tone(block, rms(block)))
  const voiced = raw.map((x,i) => gates[i] ? 0 : x)
  // A slow gain ride referenced to speech. During dead air, return
  // to the reel gain instead of pulling the hiss up to dialogue level.
  const nominal = -19 - db(percentile(voiced, .95))
  const hop = 250
  const gain = Array.from({length: 1 + Math.ceil(raw.length / hop)}, (_, i) => {
    const local = voiced.slice(Math.max(0, hop * i - 375), hop * i + 375)
    const delta = -19 - db(percentile(local, .95)) - nominal
    return power(nominal + (delta > 7 ? 0 : Math.max(-4, Math.min(3, delta * .78))))
  })
  const envelope = gates.map((key,i) => key ? .46 : gates[i-1] || gates[i+1] ? .66 : 1)
  let tones = 0
  for (let i = 2; i < gates.length; i++) {
    if (gates[i] && gates[i-1] && !gates[i-2]) tones++
  }
  function at(array,x) {
    const i = Math.floor(x)
    return array[i] + (x-i) * ((array[i+1] ?? array[i]) - array[i])
  }
  for (let i = 0; i < pcm.length; ++i) {
    const u = i / frame
    const x = pcm[i] * at(gain, u/hop) * at(envelope, Math.max(0, u-.5))
    const fade = Math.min(1, i/(rate * .08), (pcm.length - 1 - i)/(rate * .13))
    pcm[i] = .615 * Math.tanh(x / .615) * fade
  }
  return tones
}
const shapes = only ? JSON.parse(readFileSync('packages/waterfall-core/src/sim/apollo-envelopes.json', 'utf8')) : {}
mkdirSync('packages/waterfall-core/public/audio/apollo', {recursive:true})
let size = 0
console.log('Reel · seconds · bytes · tone runs · 10/50/95% RMS (dBFS) · peak (dBFS) · ≥1 s quiet gaps · longest gap (s)')
for (const {file, day, from, to, source} of tapes) {
  if (only && file !== only) continue
  const original = join(originals, source ?? `Apollo-11_Day-0${day}-Highlights.mp3`)
  // Post-input seeks use the decoded sample clock. The originals' duration
  // estimates can be off by several seconds near the end of a reel.
  const pcm = await ffmpeg(['-i', original, '-ss', String(from), '-t', String(to-from), '-af',
    'highpass=f=122,highpass=f=122,lowpass=f=4400,equalizer=f=1600:t=q:w=1.2:g=1.2', ...format, '-'])
  if (pcm.length !== rate*(to-from)) throw Error('Truncated source '+original)
  const tones = master(pcm)
  const destination = 'packages/waterfall-core/public/audio/apollo/' + file + '.mp3'
  await ffmpeg([...format, '-i', '-', '-map_metadata','-1','-c:a','libmp3lame','-b:a','40k','-y',destination], pcm)
  const decoded = await ffmpeg(['-i', destination, ...format, '-'])
  if (decoded.length !== pcm.length) throw Error('Duration mismatch '+file)
  const levels = windows(decoded, rms)
  let peak = 0, quiet = 0, longest = 0, gaps = 0
  for (const x of decoded) peak = Math.max(peak, Math.abs(x))
  for (const level of levels) {
    quiet = level < power(-36) ? quiet+1 : 0
    if (quiet === 25) gaps++
    longest = Math.max(longest, quiet)
  }
  const bytes = readFileSync(destination).length
  size += bytes
  console.log(file, to-from, bytes, tones, ...[.1,.5,.95].map(p => db(percentile(levels,p)).toFixed(1)),
    db(peak).toFixed(1), gaps, longest/25)
  // A small, honest overview stays available when the receiver is off.
  shapes[file] = Array.from({length: 384}, (_,i) => {
    const group = levels.slice(Math.floor(levels.length*i/384), Math.floor(levels.length*(i+1)/384))
    return Math.max(0, Math.min(35, Math.round(48 + db(percentile(group,.9))))).toString(36)
  }).join('')
}
console.log('Total bytes', size)
writeFileSync('packages/waterfall-core/src/sim/apollo-envelopes.json', JSON.stringify(shapes,null,2)+'\n')
