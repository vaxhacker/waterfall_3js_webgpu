// Prepares DRUMWELT's recordings from Legowelt's free sample packs.
// node build/legowelt-pads.mjs <folder that holds one directory per pack>
// Only needed to make devices/pad-recordings.ts again. Needs FFmpeg with soxr.
// The packs are at https://www.legowelt.org/samples/ and are not in this repo.
import { execFileSync } from 'node:child_process'
import { readdirSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'

const [, , folder] = process.argv
if (!folder) throw Error('Provide the folder of Legowelt sample packs')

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

const indexes = new Map()
function find(pack, name) {
  if (!indexes.has(pack)) indexes.set(pack, readdirSync(join(folder, pack), { recursive: true }))
  const found = indexes.get(pack).filter(path => basename(path) === name + '.wav')
  if (found.length !== 1) throw Error(`${found.length} files called ${pack}/${name}`)
  return join(folder, pack, found[0])
}
function read(file) {
  const raw = execFileSync('ffmpeg', [
    '-nostdin', '-v', 'error', '-i', file,
    '-af', `aresample=${rate}:resampler=soxr:precision=28`, '-ac', '1', '-f', 'f32le', '-',
  ], { maxBuffer: 20_000_000 })
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
}

const lines = []
let bytes = 0
for (const [pack, list] of packs)
  for (const name of list.split(',').map(x => x.trim())) {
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
    const data = Buffer.alloc(size * 2)
    for (let n = 0; n < size; n++) {
      const shape = Math.min(1, n / 16, (size - 1 - n) / fade)
      data.writeInt16LE(Math.round(((audio[start + n] - mean) / top) * peak * shape * 32767), n * 2)
    }
    bytes += data.length
    lines.push(`  // ${lines.length / 2} · ${name}`, `  '${data.toString('base64')}',`)
  }
writeFileSync(
  'examples/mixer/waterfallmusic/devices/pad-recordings.ts',
  `// DRUMWELT's recordings, edited from Legowelt's free sample packs.
// https://www.legowelt.org/samples/
// Made by build/legowelt-pads.mjs. Mono 32 kHz signed 16-bit little-endian PCM.
export const padPcm = [
${lines.join('\n')}
]
`,
)
console.log(lines.length / 2, 'takes,', bytes, 'bytes of PCM')
