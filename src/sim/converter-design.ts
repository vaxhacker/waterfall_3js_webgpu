import { machine } from '@waterfallsim/studio/scene/hardware'
import { valveBias, valveModel, valveSag, gridDrive } from '@waterfallsim/studio/scene/valve-design'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const converterBanks = ['Original', 'Wide']
export const noiseTypes = ['Triangular', 'Rectangular']
export const valvePositions = ['Before', 'After', 'Both']
export const converterFilters = ['Off', 'On']
const label = (spec: typeof valveBias | typeof valveModel | typeof valveSag | typeof gridDrive) => {
  const [v, name, min, max, step, unit, help] = spec
  return [v, 'Master · Bitcrusher ' + name.toLowerCase(), min, max, step, unit, help] as const
}
export const converterStation = {
  audioConverterBank: [0, 'Master · Bitcrusher range', 0, 1, 1, '',
    'Original uses the Rate dial and two sinc filters. Wide uses Wide Hz with separate capture and playback filters. Both share the Clock switch.'],
  audioConverterWideHz: [12000, 'Master · Bitcrusher wide rate', 44, 44100, 1, 'Hz',
    'Set the Wide clock from 44 to 44,100 Hz. Slow it to a flutter for rhythmic textures. The playback rate caps the clock.'],
  audioConverterCapture: [1, 'Master · Bitcrusher capture filter', 0, 1, 1, '',
    'In Wide, filter the input before taking samples. Off admits the whole signal, including frequencies that will fold down.'],
  audioConverterDeviation: [0, 'Master · Bitcrusher deviation', -90, 100, 1, '%',
    'Move the Wide capture filter relative to half the sample rate. Negative values darken the input. Positive values invite aliasing.'],
  audioConverterRestore: [1, 'Master · Bitcrusher playback filter', 0, 1, 1, '',
    'In Wide, smooth the held voltage with a separate low pass. Raise Images to let upper copies through or switch this off to hear every edge.'],
  audioConverterNoise: [0, 'Master · Bitcrusher dither shape', 0, 1, 1, '',
    'Choose triangular dither spanning two steps or quieter rectangular dither spanning one. Both channels share a source to keep mono centered.'],
  audioConverterBoost: [0, 'Master · Bitcrusher input boost', 0, 24, .1, 'dB',
    'Add up to 24 dB ahead of the sampler and valves. Lower Trim before pushing very quiet tails into the upper codes.'],
  audioConverterProtect: [0, 'Master · Bitcrusher protect bass', 0, 500, 1, 'Hz',
    'Send the low end around the entire wet chain at unity. Turn to zero for full-band conversion.'],
  audioConverterValve: label(valveModel),
  audioConverterSockets: [0, 'Master · Bitcrusher valve position', 0, 2, 1, '',
    'Overdrive before capture, soften the playback steps after conversion or connect both independent circuits.'],
  audioConverterGrid: label(gridDrive),
  audioConverterCathode: label(valveBias),
  audioConverterSag: label(valveSag),
} as const
// Preserve the four historical slots on Master and every strip for files,
// links and automation. The worklet, editor and programs use active keys only.
const legacyFilter = {
  audioConverterFilter: [0, 'Master · Bitcrusher filter', 0, 4, 1, '',
    'Select a resonant low pass, high pass, band pass or notch. Off leaves the sampler filters independent.'],
  audioConverterPosition: [0, 'Master · Bitcrusher filter position', 0, 1, 1, '',
    'Before shapes the notes that reach the sampler. After shapes its harmonics and noise.'],
  audioConverterCutoff: [5600, 'Master · Bitcrusher cutoff', 40, 18000, 1, 'Hz',
    'Move the edge or center of the resonant filter. The upper limit follows the playback rate.'],
  audioConverterResonance: [0.7, 'Master · Bitcrusher resonance', 0.5, 6, 0.1, 'Q',
    'Emphasize the cutoff or narrow the band. High resonance can ring on drum hits.'],
} as const
export const legacyConverterKey = (key: string) =>
  key.startsWith('audio') && /Converter(?:Filter|Position|Cutoff|Resonance)$/.test(key)

export const converter = defineDials({
  audioConverterBypass: [1, 'Master · Bitcrusher bypass', 0, 1, 1, '',
    'Turn the stereo sampler and bitcrusher off to hear the original mix. Keeps every converter setting.'],
  audioConverterClock: [0, 'Master · Bitcrusher clock', 0, 1, 1, '',
    'Sample at Rate or use Native to skip resampling. Native keeps the filters, valves and quantizer available at the host rate.'],
  audioConverterRate: [12000, 'Master · Bitcrusher sample rate', 1000, 32000, 1, 'Hz',
    'In Original, lower the virtual sample rate for a narrower, grainier sound. The playback and recording rates stay fixed.'],
  audioConverterQuantizer: [1, 'Master · Bitcrusher quantizer', 0, 2, 1, '',
    'Off leaves amplitude continuous. Mid-tread rounds to a step including zero. Mid-rise puts the boundary between two steps at zero.'],
  audioConverterBits: [10, 'Master · Bitcrusher bit depth', 2, 16, 1, 'bit',
    'Lower the bit depth to hear larger steps in fading notes. Select a quantizer first.'],
  audioConverterFold: [35, 'Master · Bitcrusher fold', 0, 100, 1, '%',
    'Fold high notes down. Raise Fold to let frequencies above half the sampler rate alias into the bass.'],
  audioConverterImages: [42, 'Master · Bitcrusher images', 0, 100, 1, '%',
    'Keep upper copies. Original blends a held sample into the reconstruction. Wide opens the playback filter toward the host rate.'],
  audioConverterJitter: [4, 'Master · Bitcrusher jitter', 0, 100, 1, '%',
    'Move the capture time randomly by up to 35% of a sample interval. Both ears share the same clock.'],
  audioConverterDither: [12, 'Master · Bitcrusher dither', 0, 100, 1, '%',
    'Add noise before quantization to soften digital steps. Choose the noise distribution with Dither shape.'],
  audioConverterDrive: [3, 'Master · Bitcrusher drive', -18, 24, 0.1, 'dB',
    'Boost the wet input to use more codes or push the quantizer into clipping. Trim sets the output separately.'],
  audioConverterTrim: [-3, 'Master · Bitcrusher trim', -24, 12, 0.1, 'dB',
    'Set the level of the converted sound. Listen at the same volume as bypass before judging its texture.'],
  audioConverterMix: [60, 'Master · Bitcrusher mix', 0, 100, 1, '%',
    'Blend the converted sound with its time-aligned original. At zero the mix passes straight through.'],
  ...legacyFilter,
  ...converterStation,
  audioConverterMachine: machine('audioConverterMachine', 'Sampler', 'Choose the input headroom, bandwidth and reconstruction circuit. Use a matching preset to load its clock and bit depth.'),
  audioConverterPitch: [0, 'Playback pitch', -12, 12, .1, 'st', 'Transpose the coded stream with two overlapping read heads. Zero uses the aligned path.'],
  audioConverterReplay: [0, 'Interpolation', 0, 3, 1, '', 'Auto follows the sampler. Choose how to read between samples when transposing.'],
})
export type ConverterDesign = typeof converter.defaults
export const savedConverterKeys = Object.keys(converter.defaults) as (keyof ConverterDesign)[]
export const converterKeys = savedConverterKeys.filter(key => !Object.hasOwn(legacyFilter, key))
export const clocks = ['Sampler', 'Native']
export const quantizers = ['Off', 'Mid-tread', 'Mid-rise']

const sound = Object.fromEntries(converterKeys.filter(key => key !== 'audioConverterBypass')
  .map(key => [key, converter.defaults[key]])) as Omit<ConverterDesign, 'audioConverterBypass' | keyof typeof legacyFilter>
function program(name: string, description: string, values: Partial<typeof sound>) {
  return { name, description, patch: { ...sound, ...values } }
}

export const converterPresets = [
  program('Glass cartridge', 'A bright ten-bit sampler with a trace of clock drift.', {}),
  program('Studio 24', 'Keep drum attacks with a little twelve-bit color.', {
    audioConverterRate: 24000, audioConverterBits: 12, audioConverterFold: 18, audioConverterImages: 26,
    audioConverterJitter: 0, audioConverterMix: 40,
  }),
  program('Velvet 11', 'Filter both sides of an 11,025 Hz clock for soft edges.', {
    audioConverterRate: 11025, audioConverterBits: 12, audioConverterFold: 0, audioConverterImages: 0,
    audioConverterJitter: 0, audioConverterDither: 85, audioConverterMix: 100,
  }),
  program('Porcelain', 'Hear the rate change with smooth reconstruction and no bit reduction.', {
    audioConverterQuantizer: 0, audioConverterFold: 0, audioConverterImages: 0, audioConverterJitter: 0,
    audioConverterDrive: 0, audioConverterTrim: 0, audioConverterMix: 100,
  }),
  program('Eight-bit tails', 'Keep the native clock and hear eight-bit steps in quiet notes.', {
    audioConverterClock: 1, audioConverterBits: 8, audioConverterDither: 0,
    audioConverterDrive: 0, audioConverterTrim: 0, audioConverterMix: 50,
  }),
  program('Broken pocket', 'Fold high notes into a wavering handheld radio sound.', {
    audioConverterRate: 6400, audioConverterBits: 6, audioConverterQuantizer: 2, audioConverterJitter: 48,
    audioConverterFold: 78, audioConverterImages: 87, audioConverterTrim: -5,
  }),
  program('Copper bells', 'Drive a nine-bit sampler and hold each step for a bright edge.', {
    audioConverterRate: 15625, audioConverterBits: 9, audioConverterFold: 76, audioConverterImages: 100,
    audioConverterDrive: 8, audioConverterTrim: -10, audioConverterJitter: 15,
  }),
  program('Square dust', 'Mix a driven four-bit edge under the original attack.', {
    audioConverterRate: 8200, audioConverterBits: 4, audioConverterDither: 6, audioConverterDrive: 15,
    audioConverterTrim: -14, audioConverterMix: 36, audioConverterFold: 65, audioConverterImages: 100,
  }),
  program('Whitewater', 'Brass and glass. Push a 12AX7 into a wide nine-bit clock with a soft upper edge.', {
    audioConverterBank: 1, audioConverterBits: 9, audioConverterFold: 0, audioConverterDeviation: 18,
    audioConverterImages: 22, audioConverterValve: 1, audioConverterGrid: 23, audioConverterSag: 55,
    audioConverterDrive: 0, audioConverterTrim: 0, audioConverterDither: 14, audioConverterMix: 76,
  }),
  program('Canopy', 'Eight-bit rain, a wavering clock and a 12AU7 on playback.', {
    audioConverterBank: 1, audioConverterWideHz: 9800, audioConverterBits: 8, audioConverterFold: 0,
    audioConverterDeviation: 18, audioConverterImages: 9, audioConverterJitter: 12, audioConverterValve: 2,
    audioConverterSockets: 1, audioConverterGrid: 28, audioConverterSag: 55,
    audioConverterMix: 76, audioConverterDrive: 0, audioConverterTrim: 0,
  }),
  program('Thunder steps', 'Keep the rumble. Catch brief pieces of the crack at 150 Hz with both sockets glowing.', {
    audioConverterBank: 1, audioConverterWideHz: 150, audioConverterCapture: 0, audioConverterRestore: 0,
    audioConverterProtect: 170, audioConverterJitter: 16, audioConverterValve: 2, audioConverterSockets: 2,
    audioConverterGrid: 21, audioConverterMix: 42, audioConverterSag: 84, audioConverterBits: 7, audioConverterNoise: 1,
  }),
  program('Valve alone', 'Hear the grid recover without sampling, filtering or quantization.', {
    audioConverterClock: 1, audioConverterQuantizer: 0, audioConverterDrive: 0, audioConverterTrim: 0,
    audioConverterValve: 1, audioConverterGrid: 30, audioConverterMix: 100,
  }),
  ...([
    [1, 'S950 · Chopped air', 12, 19200, 26, 34, 2],
    [2, 'S1000 · Glass keys', 16, 44100, 2, 4, 1],
    [3, 'S3000XL · Polished', 16, 44100, 0, 0, 0],
    [4, 'SP-1200 · Dust', 12, 26040, 63, 85, 4],
    [5, 'E6400 · Velvet', 16, 32000, 8, 9, 2],
    [6, 'S-760 · Mist', 16, 22050, 15, 24, 2],
  ] as const).map(([id, name, bits, hz, fold, images, gain]) => program(name, 'Load the sampler circuit and its capture and playback settings.', {
    audioConverterMachine: id, audioConverterBits: bits, audioConverterDrive: gain,
    audioConverterTrim: -gain, audioConverterBank: +(hz > 32000),
    audioConverterWideHz: hz, audioConverterRate: Math.min(32000, hz),
    audioConverterFold: fold, audioConverterImages: images,
    audioConverterDither: 0, audioConverterJitter: 0, audioConverterMix: 100,
  })),
  program('Packed gravel', 'Roughen drum hits at nine bits while the low end passes around the sampler.', {
    audioConverterRate: 12800, audioConverterBits: 9, audioConverterFold: 31, audioConverterImages: 12,
    audioConverterDither: 35, audioConverterJitter: 0, audioConverterProtect: 105,
    audioConverterDrive: 1, audioConverterMix: 56, audioConverterTrim: -2,
  }),
  program('Porous glass', 'Give hi-hats a pitched edge with a filtered 7,350 Hz clock.', {
    audioConverterBank: 1, audioConverterWideHz: 7350, audioConverterBits: 11, audioConverterFold: 0,
    audioConverterDeviation: 16, audioConverterImages: 19, audioConverterDither: 17, audioConverterJitter: 0,
    audioConverterDrive: 0, audioConverterMix: 74, audioConverterTrim: -1.5,
  }),
]
