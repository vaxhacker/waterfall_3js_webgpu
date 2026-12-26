// Optional regeneration from the original instrument library. Writes only
// the finished mixes, instrument tape and peak displays. FFmpeg with libmp3lame.
import { execFileSync } from 'node:child_process'
import { readdir } from 'node:fs/promises'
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
  {
    file: 'bog', bed: 'forest',
    layers: [
      ['DRONE-MarshBirds', -8, [0, 14.8]],
      ['FX-AlienInsectLife', -10, [4, 15.7]],
      ['FX Spacevogels2', -13, [1.8, 10.4, 18]],
    ],
  },
  {
    file: 'ghost-shore', bed: 'shore',
    layers: [
      ['FX-GhostShore', -7, [.3, 13.5]],
      ['atmos-HauntedSeaCucumber 2', -9, [3.8, 11, 17]],
      ['FX-IndustroDrip', -13, [0, 14.2]],
    ],
  },
  {
    file: 'relay', bed: 'canopy',
    layers: [
      ['FX-SatelliteDump', -8, [.5, 12.7]],
      ['WEIRD-RadioSalamander', -11, [4.4]],
      ['FX_Quarkulator2', -14, [2, 15.7, 19.8]],
    ],
  },
]

function ffmpeg(args, input) {
  return execFileSync('ffmpeg', ['-nostdin', '-y', '-v', 'error', '-threads', '1', ...args], {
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

// A short stereo tape for the instrument layers. Each region combines
// several sounds with the current, with short fades between gestures.
// Seconds on this tape are shared with the deck in night-glass.ts.
const colours = [
  [0, .20, 'Synth-DigiAnvil', 'DRUMS-NoiseSplash', .68],
  [.25, .18, 'SHAKE_AnalogShaker3', 'PSS795-Brushwhrilpool', 1.24],
  [.5, .12, 'RIM_Losimple', 'FX-ER1-WoodzbloxDropletz', .86],
  [.75, .23, 'PSS795-BongoHigh', 'Synth-DigiAnvil', 1.48],
  [1, .96, 'Synth Harpsoft1', 'Synth-Bellotopy2hi', .5],
  [2, 1.98, 'Synth-DigiMetalBell', 'Synth-Bellotopy2hi', 1],
  [4, 3.98, '106 Pad English Coast Fog', 'Pad Moodwaves3', 1],
  [8, 3.98, 'pad-PoseidonVoice 3', 'Synth-12BitsChoirHigher2', 261.7 / 252.84],
  [12, 6, 'Icepalace', 'FX-UnderwaterWharf', .68],
]
// Marsh radio keeps the instrument offsets and replaces the shaker with two Rivet kits.
// Keep the last six seconds of the instrument section clear for Grains.
const marsh = [
  [0, .20, 'TOM-ER-MetallioTom', 'SCRT-dx200-Scratch2', .65],
  [.5, .12, 'SD_808A1200', 'FX_Quarkulator', 1.6],
  [.75, .23, 'PSS795-ElectroTomHigh', 'WEIRD-BlubbyChomper', .73],
  [1, .96, 'SYNTH-Frogger', 'Synth Electric Eelio 1', 259.8 / 262],
  [2, 1.98, 'Synth-MysteryBell', 'Synth-SpookOrgelOneNote', 2],
  [4, 3.98, 'Synth Electric Eelio 2', 'atmos-HauntedSeaCucumber 2', 65.41 / 66.49],
  [8, 3.98, 'Synth-SpookOrgelOneNote', 'Pad-ThickDigitalCrystalClouds', 1],
  [12, 6, 'WEIRD-GrindWorm', 'FX Robotjunk', 1.35],
  [18, .58, 'BD_Punchtron', 'BD-dx200-SP1200esqueKick', 1.2],
  [18.625, .48, 'SD-dx200-SP1200ishSnare', 'Drums-ShortElectroSnare', .92],
  [19.125, .21, 'HAT-dx200-909HatClosed', 'HH-ER-ShortyHat', .92],
  [19.5, .58, 'BD-ER1-Hotmix95laser', 'WEIRD-BlubbyChomper', .54],
  [20.125, .48, 'SD-ER-MetallicSnarezzz', 'FXAlienSnare', 1.12],
  [20.625, .21, 'HH-ER1-TunaMelt2', 'SCRT-dx200-Scratch2', 1.47],
]
function printColours(files, regions, seconds, name) {
  const bed = decode('public/audio/field/shore.mp3')
  const side = decode('public/audio/field/canopy.mp3')
  const tape = new Float32Array(seconds * rate * 2)
  for (const [start, length, a, b, speed] of regions) {
    const first = decode(files.get(a)), second = decode(files.get(b))
    const count = Math.round(length * rate), at = Math.round(start * rate)
    const unit = (x) => .105 / levels(x.subarray(0, 2 * count)).rms
    const main = unit(first), other = unit(second)
    for (let i = 0; i < count; i++) {
      const rise = length >= 3 ? .25 : .001
      const weight = Math.min(1, i / (rate * rise), (count - i) / (rate * Math.min(length * .2, .4)))
      const shift = Math.sin(2 * Math.PI * i / count)
      for (let ear = 0; ear < 2; ear++) {
        const j = 2 * (at + i) + ear
        const dry = (first[2 * i + ear] ?? 0) * main
        const echo = (second[2 * Math.floor(i * speed) + ear] ?? 0) * other
        const tide = bed[j] * .38 + side[j] * .18
        const level = dry + echo * (.5 + (ear ? .23 : -.23) * shift) + tide
        tape[j] = .79 * Math.tanh(level * 1.55) * weight
      }
    }
  }
  ffmpeg([...pcm, '-i', '-', '-c:a', 'libmp3lame', '-b:a', '192k', `public/audio/${name}.mp3`], Buffer.from(tape.buffer))
}

async function localWater(folder) {
  if (!folder) throw Error('Usage: node build/local-water.mjs <local instrument folder>')
  const files = new Map()
  const extension = process.argv.includes('--marsh-only')
  const takes = extension ? mixes.slice(3) : mixes
  const wanted = new Set(takes.flatMap(mix => mix.layers.map(([stem]) => stem)))
  for (const [, , a, b] of extension ? marsh : [...colours, ...marsh]) { wanted.add(a); wanted.add(b) }
  for (const entry of await readdir(folder, { recursive: true, withFileTypes: true })) {
    const stem = entry.name.replace(/\.wav$/i, '')
    if (!entry.isFile() || stem === entry.name || !wanted.has(stem)) continue
    if (files.has(stem)) throw Error(`Duplicate instrument: ${entry.name}`)
    files.set(stem, join(entry.parentPath, entry.name))
  }
  const missing = [...wanted].filter(stem => !files.has(stem))
  if (missing.length) throw Error(`Missing local WAVs: ${missing.join(', ')}`)

  if (!extension) printColours(files, colours, 18, 'night-glass')
  printColours(files, marsh, 21, 'marsh-radio')
  for (const mix of takes) render(mix, files, `public/audio/field/${mix.file}.mp3`)
  execFileSync(process.execPath, ['build/field-recordings.mjs', '--previews'], { stdio: 'inherit' })
}

await localWater(process.argv[2])
