// Optional private listening build. Run from the repository root with a
// directory of local instruments. Never write samples to public/ or dist/.
import { execFileSync } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const rate = 32000
const seconds = 24
// Each layer has a file stem, RMS level relative to the recording in dB,
// and entrances in seconds. Irregular spacing keeps the drops off a clock.
const mixes = [
  {
    file: 'spillway', name: 'Midnight spillway', bed: 'waterfall',
    note: 'River falls with a distant JD-800 roar, K4 spray and a digital E-mu undertone.',
    layers: [
      ['FX-NoizeDistantWaterfallLike', -6, [0, 15]],
      ['FX-BreenMovieAtmosphere', -12, [1, 11, 20]],
      ['PAD-EMUdigiwaterfall', -16, [4]],
    ],
  },
  {
    file: 'cistern', name: 'Glass cistern', bed: 'canopy',
    note: 'Canopy rain with Jupiter-8 storm drops, ER-1 ticks and a Sirius droplet.',
    layers: [
      ['FX Noise Light Rain Traffic', -9, [0, 8, 16]],
      ['FX StormDrop1', -15, [2.3, 13.7]],
      ['FX-ER1-WoodzbloxDropletz', -18, [1, 4.8, 5.1, 9.6, 16.2, 21.8]],
      ['Synth-DigiDroplet2', -19, [6.4, 17.8]],
    ],
  },
  {
    file: 'breakwater', name: 'Below the pier', bed: 'shore',
    note: 'Shore wash with the JD-800 wharf, Matrix surf, a Yamaha brush and Korg spray.',
    layers: [
      ['FX-UnderwaterWharf', -9, [0, 12]],
      ['OBM1000Surf', -13, [2.5, 13.1]],
      ['PSS795-Brushwhrilpool', -15, [5.1, 15.5]],
      ['DRUMS-NoiseSplash', -17, [3, 11.7, 19.4]],
    ],
  },
]

function ffmpeg(args, input) {
  return execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-threads', '1', ...args], {
    input, maxBuffer: 16 * 1024 * 1024,
  })
}
const pcm = ['-f', 'f32le', '-ar', String(rate), '-ac', '2']
function decode(path) {
  const data = ffmpeg(['-i', path, '-t', String(seconds), ...pcm, '-'])
  return new Float32Array(data.buffer, data.byteOffset, data.length / 4)
}

function levels(samples) {
  let peak = 0, sum = 0
  for (const v of samples) {
    peak = Math.max(peak, Math.abs(v))
    sum += v * v
  }
  if (!Number.isFinite(sum) || !sum) throw Error('Empty or invalid recording')
  return { peak, rms: Math.sqrt(sum / samples.length) }
}

function render({ bed, layers }, files, path) {
  const mix = decode(`public/audio/field/${bed}.mp3`)
  const reference = levels(mix).rms
  for (const [stem, db, times] of layers) {
    const layer = decode(files.get(stem))
    const { rms, peak } = levels(layer)
    const gain = Math.min(.28 / peak, reference * 10 ** (db / 20) / rms)
    const frames = layer.length / 2
    // Preserve the short attacks, ease the longer beds in and out. The
    // recorder applies its usual overlap to the seam of the combined take.
    const fade = frames > rate * 7 ? rate * 1.2 : rate * .002
    for (const time of times) {
      const start = Math.round(time * rate)
      for (let j = 0; j < frames && start + j < mix.length / 2; j++) {
        const volume = gain * Math.min(1, j / fade, (frames - j) / fade)
        for (let c = 0; c < 2; c++) mix[2 * (start + j) + c] += layer[2 * j + c] * volume
      }
    }
  }
  const { peak, rms } = levels(mix)
  const trim = Math.min(.82 / peak, reference / rms)
  for (let i = 0; i < mix.length; i++) mix[i] *= trim
  ffmpeg([...pcm, '-i', '-', '-c:a', 'libmp3lame', '-b:a', '224k', path], Buffer.from(mix.buffer))
  const encoded = decode(path)
  const check = levels(encoded)
  if (encoded.length !== seconds * rate * 2 || check.peak >= 1) throw Error(`Check length and peaks of ${path}`)
  console.log(bed, '→', path.split('/').at(-1), 'peak', check.peak.toFixed(3), 'RMS', check.rms.toFixed(3))
  return encoded
}

function preview(samples) {
  const peaks = Buffer.alloc(128)
  const head = Math.round(.35 * rate) * 2
  for (let i = head; i < samples.length; i++) {
    const bin = Math.floor(peaks.length * (i - head) / (samples.length - head))
    peaks[bin] = Math.max(peaks[bin], Math.round(Math.abs(samples[i]) * 255))
  }
  return peaks.toString('base64')
}

export async function localWater(folder) {
  const localTakes = []
  if (!folder) throw Error('Usage: node build/field-study.mjs --local <local instrument folder>')
  const files = new Map()
  const wanted = new Set(mixes.flatMap(mix => mix.layers.map(([stem]) => stem)))
  for (const entry of await readdir(folder, { recursive: true, withFileTypes: true })) {
    const stem = entry.name.replace(/\.wav$/i, '')
    if (!entry.isFile() || stem === entry.name || !wanted.has(stem)) continue
    if (files.has(stem)) throw Error(`Duplicate instrument: ${entry.name}`)
    files.set(stem, join(entry.parentPath, entry.name))
  }
  const missing = [...wanted].filter(stem => !files.has(stem))
  if (missing.length) throw Error(`Missing local WAVs: ${missing.join(', ')}`)

  await mkdir('.cache', { recursive: true })
  const scratch = await mkdtemp('.cache/water-study-')
  try {
    // Isolate all generated metadata and both outputs of the standard build.
    for (const item of ['src', 'public', 'build', 'build.mjs', 'package.json', 'LICENSE'])
      await cp(item, join(scratch, item), { recursive: true })
    const catalog = 'src/sim/field-recordings.json', traces = 'src/ui/field-previews.json'
    const takes = JSON.parse(await readFile(catalog, 'utf8'))
    const previews = JSON.parse(await readFile(traces, 'utf8'))
    for (const mix of mixes) {
      const { file, name, note, bed } = mix
      const original = takes.find(take => take.file === bed)
      localTakes.push({ name: original.name, audio: (await readFile(`public/audio/field/${bed}.mp3`)).toString('base64') })
      const audio = join(scratch, 'public/audio/field', `${file}.mp3`)
      previews[file] = preview(render(mix, files, audio))
      localTakes.push({ name, audio: (await readFile(audio)).toString('base64') })
      takes.push({ file, name, note, credit: `${original.credit} + Legowelt`, source: 'https://www.legowelt.org/samples/' })
    }
    await writeFile(join(scratch, catalog), JSON.stringify(takes))
    await writeFile(join(scratch, traces), JSON.stringify(previews))
    execFileSync(process.execPath, ['build.mjs'], { cwd: scratch, stdio: 'inherit' })
    await cp(join(scratch, 'dist/offline.html'), '.cache/local-water.html')
    console.log('Open .cache/local-water.html → Field Recorder → Microphones → Nature recording')
  } finally {
    await rm(scratch, { recursive: true, force: true })
  }
  return localTakes
}
