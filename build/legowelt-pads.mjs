// Prepares DRUMWELT's drum hits, the held notes the Constellation instruments
// play and Break Deck's drum breaks, from Legowelt's free sample packs.
// node build/legowelt-pads.mjs <folder that holds one directory per pack> [more such folders]
// Only needed to make devices/pad-recordings.ts again. Needs FFmpeg with soxr.
// The packs are at https://www.legowelt.org/samples/ and are not in this repo.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { build } from 'esbuild'

const folders = process.argv.slice(2)
if (!folders.length) throw Error('Provide the folder of Legowelt sample packs')

// One line per take: the original file name without .wav. The kits in
// legowelt-pads.ts find a take by its place in the whole list, so only add
// to the end.
const packs = [
  ['drumnibus', `BD_Rubydub, SD_Rubydubwav, CLAP_Rubydub, RIM_Rubydub, CH_Rubydub, OH_Rubydub,
    SHAKE_AnalogShaker1, TOM_Rubydub, BONGO_Ryhtmbox2, BD_EchoRam1`],
  ['electribe-er1', `BD-ER1-Hotmix95, SD-ER1-WhipMiami, CLPZ-ER1-ClapHiFive, FX-ER1-Woodzblox,
    HH-ER-ShortyHat, CYM-ER1-CrashCymbal1, TOM-ER-MicroTom1, TOM-ER-GoodTom, TOM-ER-FinlandTom,
    BD-ER1-LazerBD2, SD-ER1-Commodore64Snare`],
  ['yamaha-dx200', `BD-dx200-HumanBeatBoxBoom, SD-dx200-SP1200ishSnare, RS-dx200-ShortStick,
    HAT-dx200-RhythmBoxHatCLOSED, HAT-dx200-RhythmBoxHatOPEN, PERC-dx200-Shaker2,
    TOM-dx200-ElectroishTom, PERC-dx200-Indianstyle3, FX-dx200-badbleep2`],
  ['yamaha-pss795', 'PSS795-Ride, PSS795-ElectroTomLow'],
  // DX Basement
  ['yamaha-dx200', `BD-dx200-909ishThumppppoKick, SD-dx200-909Snare, CLAP-dx200-Clapzzz,
    RS-dx200-RimShotSideStick, HAT-dx200-909HatClosed, HAT-dx200-909HatOPEN, TAMB-dx200-Tamborin,
    CYMB-dx200-909ishCrash, TOM-dx200-909Tom, TOM-dx200-AnalogTom, TOM-dx200-LazerTom,
    PERC-dx200-Clave, BD-dx200-SubBooooom, SD-dx200-SP12ishRapSnare, BASS-dx200-RealBassG,
    STB-dx200-RaveStab`],
  // DX Bazaar
  ['yamaha-dx200', `BD-dx200-realbdzpunchy, SD-dx200-Realsnare1, SD-dx200-FXsnare,
    PERC-dx200-Indianstyle2, HAT-dx200-RealhatCLOSED, HAT-dx200-RealhatOPEN, PERC-dx200-Shaker,
    CYMB-dx200-JazzyRide, PERC-dx200-Indianstyle1, PERC-dx200-Indianstyle4,
    PERC-dx200-Indianstyle5, PERC-dx200-Indianstyle6, BD-dx200-HumanBeatBoxPuow,
    SCRT-dx200-Scratch1, SCRT-dx200-Scratch2, FX-dx200-AnalogFX1`],
  // FM Parlor
  ['yamaha-pss795', `PSS795-Bassdrum, PSS795-Snare, PSS795-Clap, PSS795-Clave, PSS795-ClosedHat,
    PSS795-OpenHaty, PSS795-Tambourin, PSS795-Crash, PSS795-Tom, PSS795-ElectroTomMid,
    PSS795-ElectroTomHigh, PSS795-Cowbell, PSS795-Bassdrum2, PSS795-Snare3, PSS795-OwlBark,
    PSS795-PizzaChord`],
  // FM Toybox
  ['yamaha-dx-files', `BASS-SolidBazzz, SYNTH-TechnoBlip1, SYNTH-TechnoBlip2, SYNTH-TechnoBlip3,
    FX-Bloxotronz, FX-Bleepwarpz, SYNTH-BlockyGrazzzOneNote, FX-TwiliteBell1, SYNTH-Bellsynth1,
    SYNTH-Bellsynth2, SYNTH-Bellsynth3, SYNTH-Bellsynth5, BASS-Africabass1, SYNTH-MercuryTone3,
    SYNTH-ClassicDXtone2, SYNTH-PureToneHi`],
  // Acid Shed
  ['electribe-er1', `BD-ER1-808ish1, SD-ER1-70sSnareNice, CLPZ-ER1-ClapDoffel, SD-ER1-Wasknijper,
    HH-ER1-Beatbox, HH-ER1-909open, HH-ER1-TunaMelt, CYM-ER1-CrashCymbal3shortz, TOM-ER-GoodTom3,
    TOM-ER-DiscoTom, TOM-ER-FinlandTom3, FX-ER1-LazerFishy, BD-ER1-GoaKick, SD-ER1-Fluppy1,
    FX-ER1-LazerLowThick, SD-ER1-SIDenv1`],
  // Night Shift
  ['quasimidi-sirius', `Basedrum-NineTwo, Snare-Rap, Snare-Verby, Perc-Koebal, Hat-Little,
    Hat-Korrelig, Perc-Shakerrrrrrrr, Perc-DoubleStuff, Perc-Trommeltje, Perc-Bongy, Perc-Bedouin,
    Perc-Duckbow, Basedrum-Wombat, Snare-Flangylectro, Perc-Electrotom, Snare-WhiteNoisey`],
  // Laser Mill
  ['kawai-k4', 'Drums-LazerBD2, Drums-LazerSnare, Drums-SynthClapSnare, Drums-LazerWhip'],
  ['korg-monopoly', `DRUMS-MiniTick, DRUMS-Hat, DRUMS-HatBigger, DRUMS-SadTom, DRUMS-ChangingTom,
    DRUMS-HiLazerTom, DRUMS-Wooopwoop`],
  ['emu-vintage-pro', 'DRUMS-ShakeShort, DRUMS-MicroLaser'],
  ['roland-juno106', '106 Drums Doppler Basedrum, 106 Drums Electro Snare, 106 Laser Noise'],
  // DX Furnace
  ['yamaha-dx200', `BD-dx200-overdrivenBD, SD-dx200-OverdrivenSnare, SD-dx200-ElectroSnare,
    FX-dx200-AnalogFX4, HAT-dx200-AnalogHatCLOSED, HAT-dx200-AnalogHatOPEN, FX-dx200-RhythmBoxUhm,
    CYMB-dx200-RealCymbal, TOM-dx200-DistortedTom, FX-dx200-AnalogFX3, FX-dx200-AnalogFX9,
    SCRT-dx200-Scratch3, BD-dx200-RotterdamGabberKick, SD-dx200-AnalogSnare,
    BASS-dx200-SoftbassC, FX-dx200-AnalogFX5`],
  // Wizard Loft
  ['drum-wizardry', `Legowelt Basedrum 083, Legowelt Snare 010, Legowelt Clap 031,
    Legowelt Percussion Synth 7, Legowelt Hat7closed, Legowelt Hat7open,
    Legowelt Percussion Synth 32, Legowelt Hat9open, Legowelt Percussion Synth 72,
    Legowelt Percussion Synth 67, Legowelt Percussion Synth 6, Legowelt Percussion Synth 40,
    Legowelt Basedrum 102, Legowelt Snare 034, Legowelt Percussion Synth 48, Legowelt Clap 008`],
  // Wolf Room
  ['drumnibus', `BD_808A1200, SD_Wolf2, CLAP_Punchtron, CLAVE_Syntheticblox,
    CH_Fantio Closed Hat, OH_Fantio Open Hat, SHAKE_AnalogShaker3, CYM_Juxtapos,
    TOM_DraconisDS92, TOM_digger, TOM_Magnotron, COW_Syntique, BD_Matrixtape1, SD_NomiSnareLazer,
    BELL_Filterbell, LAZ_Softrond`],
  // Noise Annex
  ['alpha-juno', `FX NoiseTommer2, FX Tweepy, FX NoiseTomintoWarp3, FX NoiseTomintoWarp7,
    FX NoiseTommerShort, FX Pwowoo1`],
  ['jupiter-8', 'FX NoisePercussion1, FX NoisePercussion3, FX Synthbell1'],
  ['prophet-600', `Synth Miniblip1, Synth Miniblip2, Synth Medirumblip, FX ZelfOscLazer1,
    FX ZelfOscLazer2`],
  ['roland-jd800', 'FX-Noiseburst, FX-FiltergameleanShort'],
]

// Mono 32 kHz 16-bit, the format of the rack's own takes, so one reader
// serves both.
const rate = 32000
const peak = 0.89 // -1 dBFS leaves room for the resampler's overshoot.
const quiet = 0.007 // -43 dB below the peak. Under this a tail is only hiss.
const longest = 0.9 * rate // Only bells, crashes and long tails reach this.

// Held notes, in the order of heldNames in constellation/legowelt.ts.
const held = [
  ['yamaha-dx-files', 'SYNTH-CoolFMsingleNote'],
  ['kawai-k4', 'Synth-SailorsString2withFilterTail'],
  ['yamaha-dx-files', 'SYNTH-Bellishform2'],
  ['kawai-k4', 'Synth-SpookOrgelOneNote'],
  ['kawai-k4', 'Synth-PaperfoilBell1'],
  ['yamaha-sy35', 'Synth-ArtVoice2'],
  ['yamaha-dx-files', 'EPIANO-LomarzOneNote'],
  ['matrix-1000', 'Synth-Koto2'],
  ['yamaha-dx200', 'BASS-dx200-FilteredWaveC'],
  ['yamaha-dx-files', 'SYNTH-FoggyHorn90s2'],
  ['yamaha-dx-files', 'PAD-Europapad2'],
  ['jupiter-8', 'Synth Quatro Harp 1'],
]
const longestHeld = 2.4 * rate

// Drum breaks, in the order of breakNames in devices/breaks.ts: the beats the
// PSS-795 plays by itself. Seconds are the length of one bar, found by lining
// each recording up with itself one bar later.
const breaks = [
  ['PSS795-BEAT80s', 1.6947],
  ['PSS795-BEATCoolJackSwing', 2.6187],
  ['PSS795-BEATElectro', 2.1014],
  ['PSS795-BEATElectroFunk', 1.9598],
  ['PSS795-BEATHammerPants', 2.1183],
  ['PSS795-BEATHouse', 1.9934],
  ['PSS795-BEATIsland', 2.288],
  ['PSS795-BEATPowerNRG', 1.9833],
  ['PSS795-BEATbreakhop', 3.4243],
  ['PSS795-BEATfunky', 1.9975],
  ['PSS795-BEATfunkyRabbit', 2.4266],
  ['PSS795-BEATmore80s', 2.0934],
  ['PSS795-BEATnasty', 2.0196],
  ['PSS795-BEATrain', 1.8295],
  ['PSS795-BEATrapHop', 1.9836],
  ['PSS795-BEATsoca', 1.9919],
]
// Sequences and arpeggios that repeat exactly, in the order of loopNames in
// devices/breaks.ts. Seconds are one repeat.
const loops = [
  ['roland-jd800', 'SEQUENCE-MagicJD', 1.99979],
  ['korg-monopoly', 'ARP-70sEastBloc', 2.83596],
  ['jv2080', 'Sequence-Digibazzzzzz', 2.22221],
  ['roland-jd800', 'SEQUENCE-Murdercapital', 1.99979],
  ['roland-jd800', 'SEQUENCE-DogonAcid', 1.93529],
  ['jv2080', 'Sequence-AcidMeth', 1.87504],
  ['kawai-k4', 'ARP-NewsFlash!', 2.24996],
  ['korg-monopoly', 'ARP-RowingBeat', 3.99408],
  ['roland-jd800', 'SEQUENCE-Karate64', 3.13017],
  ['kawai-k4', 'ARP-Marimbian', 2.00025],
  ['kawai-k4', 'ARP-DigitalSquelch', 2.00025],
  ['jupiter-8', 'Arp SunBlocks', 1.37629],
]
// The rate Break Deck builds its own drum reels at.
const breakRate = 24000

const indexes = new Map()
function find(pack, name) {
  if (!indexes.has(pack))
    indexes.set(pack, folders.map(folder => join(folder, pack)).filter(existsSync)
      .flatMap(path => readdirSync(path, { recursive: true }).map(file => join(path, file))))
  const found = indexes.get(pack).filter(path => basename(path) === name + '.wav')
  if (found.length !== 1) throw Error(`${found.length} files called ${pack}/${name}`)
  return found[0]
}
function read(file, rate = 32000) {
  const raw = execFileSync('ffmpeg', [
    '-nostdin', '-v', 'error', '-i', file,
    '-af', `aresample=${rate}:resampler=soxr:precision=28`, '-ac', '1', '-f', 'f32le', '-',
  ], { maxBuffer: 20_000_000 })
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
}

// Lossless packing. devices/tape.ts describes the format and reads it.
function squeeze(samples) {
  const bytes = []
  let last = 0, used = 0
  const bits = (value, count) => {
    for (let i = count - 1; i >= 0; i--) {
      last = last * 2 + (Math.floor(value / 2 ** i) & 1)
      if (++used === 8) { bytes.push(last); last = used = 0 }
    }
  }
  bits(samples.length, 32)
  const x = i => samples[i] ?? 0 // Before the start is silence.
  const guesses = [() => 0, i => x(i - 1), i => 2 * x(i - 1) - x(i - 2), i => 3 * x(i - 1) - 3 * x(i - 2) + x(i - 3)]
  for (let i = 0; i < samples.length; i += 256) {
    const block = Array.from({ length: Math.min(256, samples.length - i) }, (_, n) => i + n)
    let best
    for (const [order, guess] of guesses.entries()) {
      const codes = block.map(n => { const step = samples[n] - guess(n); return step < 0 ? -2 * step - 1 : 2 * step })
      for (let low = 0; low < 16; low++) {
        const size = codes.reduce((sum, code) => sum + (code >> low < 24 ? (code >> low) + 1 + low : 44), 0)
        if (!best || size < best.size) best = { size, order, low, codes }
      }
    }
    bits(best.order, 2)
    bits(best.low, 4)
    for (const code of best.codes) {
      const high = code >> best.low
      if (high < 24) { bits(2 ** (high + 1) - 2, high + 1); bits(code & (2 ** best.low - 1), best.low) }
      else { bits(2 ** 24 - 1, 24); bits(code, 20) }
    }
  }
  while (used) bits(0, 1)
  return Buffer.from(bytes).toString('base64')
}

// The device's own reader, so the check below tests what people will hear.
const reader = await build({
  stdin: { contents: "export { unpack } from './packages/waterfall-core/music/waterfallmusic/devices/tape.ts'", resolveDir: '.' },
  alias: { '@waterfallmusic/sdk': './packages/waterfall-core/music/waterfallmusic' },
  bundle: true, write: false, format: 'esm',
})
const { unpack } = await import('data:text/javascript;base64,' + Buffer.from(reader.outputFiles[0].contents).toString('base64'))

let bytes = 0
const hits = packs.flatMap(([pack, list]) => list.split(',').map(x => [pack, x.trim()]))
const prepare = (takes, longest) => takes.map(([pack, name], place) => {
    const audio = read(find(pack, name))
    const mean = audio.reduce((sum, x) => sum + x, 0) / audio.length
    let top = 0
    for (const x of audio) top = Math.max(top, Math.abs(x - mean))
    // Start 1 ms before the hit so a pad answers at once, and end where the
    // tail falls under the noise floor.
    const loud = x => Math.abs(x - mean) > quiet * top
    const start = Math.max(0, audio.findIndex(loud) - rate / 1000)
    const last = audio.findLastIndex(loud) + 1
    const end = Math.min(last, start + longest)
    const size = end - start
    // A finished tail needs 20 ms to close silently. One cut at the limit is
    // still ringing, so it fades over 400 ms instead.
    const fade = Math.min(rate * (end < last ? 0.4 : 0.02), size / 4)
    const data = new Int16Array(size)
    for (let n = 0; n < size; n++) {
      const shape = Math.min(1, n / 16, (size - 1 - n) / fade)
      data[n] = Math.round(((audio[start + n] - mean) / top) * peak * shape * 32767)
    }
    const packed = squeeze(data)
    const back = unpack(name, packed).left
    if (back.length !== size || data.some((x, n) => x / 32768 !== back[n])) throw Error('Packing changed ' + name)
    bytes += packed.length
    return `  // ${place} · ${name}\n  '${packed}',`
  }).join('\n')
// Cuts one bar, from the first stroke. Kept to 13 bits: the noise that adds is
// 78 dB down, under a loop from a lo-fi keyboard, and it saves a third.
const cut = (takes, sustained) => takes.map(([pack, name, seconds], place) => {
  const audio = read(find(pack, name), breakRate)
  const first = Math.max(0, audio.findIndex(x => Math.abs(x) > 0.02) - breakRate / 1000)
  const size = Math.round(seconds * breakRate)
  // Notes ring into the next repeat. The second one has that ring at its start.
  const start = sustained && audio.length >= first + 2 * size ? first + size : first
  const bar = audio.slice(start, start + size)
  // The last 8 ms turn into what comes before the first note, so the end of a
  // sequence runs on into its beginning.
  const join = 0.008 * breakRate
  if (sustained)
    for (let n = 0; n < join; n++) {
      const w = (n + 1) / join, before = audio[start - join + n] ?? 0
      bar[size - join + n] = bar[size - join + n] * (1 - w) + before * w
    }
  if (bar.length !== size) throw Error(name + ' is shorter than a bar')
  const top = bar.reduce((most, x) => Math.max(most, Math.abs(x)), 0)
  // 3 ms at the end, so the bar meets its own first stroke without a click.
  const fade = 0.003 * breakRate
  const edge = n => (sustained ? 1 : Math.min(1, n / 16, (size - 1 - n) / fade))
  const data = Int16Array.from(bar, (x, n) => Math.round((x / top) * peak * edge(n) * 4095))
  const packed = squeeze(data)
  const back = unpack(name, packed).left
  if (back.length !== size || data.some((x, n) => x / 32768 !== back[n])) throw Error('Packing changed ' + name)
  bytes += packed.length
  return `  // ${place} · ${name}\n  '${packed}',`
}).join('\n')

writeFileSync(
  'packages/waterfall-core/music/waterfallmusic/devices/pad-recordings.ts',
  `// DRUMWELT's recordings, edited from Legowelt's free sample packs.
// https://www.legowelt.org/samples/
// Made by build/legowelt-pads.mjs. Mono 32 kHz 16-bit, packed without loss.
// unpack in tape.ts reads them.
export const padTakes = [
${prepare(hits, longest)}
]

// Held notes for the Constellation instruments. constellation/legowelt.ts has
// their names and pitches.
export const heldTakes = [
${prepare(held, longestHeld)}
]

// One-bar drum breaks, mono 24 kHz 13-bit. devices/breaks.ts names and reads them.
export const breakTakes = [
${cut(breaks.map(([name, seconds]) => ['yamaha-pss795', name, seconds]), false)}
]

// Repeating sequences and arpeggios, stored like the breaks.
export const loopTakes = [
${cut(loops, true)}
]
`,
)
console.log(hits.length + held.length + breaks.length + loops.length, 'takes,', bytes, 'bytes')
