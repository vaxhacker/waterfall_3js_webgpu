import { neutralTape } from '@waterfallsim/studio/audio/tape-frame'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'

// A single list drives the rack, Explorer, typed edits and automation. Zero
// selects the old DSP on every optional path. Doubles such as 2.575 are in
// engineering units so editors and external scene tools need no conversion.
const eqNames = ['Flat', 'IEC 7½', 'IEC 15', 'NAB', 'AES 30']
const codecs = ['Off', 'Four bands', 'High bands', 'Sliding treble', 'Wide I', 'Wide II']
export const serviceChoices = {
  Quality: ['Economy · 2×', 'Studio · 4×', 'Mastering · 8×'],
  Profile: ['Original head', 'Physical head', '911 reference'],
  RecEQ: ['Original', ...eqNames],
  ReproEQ: ['Match record', ...eqNames],
  Encode: codecs,
  Decode: [...codecs, 'Match encoder'],
  Group: ['Independent', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
  Noise: ['Legacy', 'Per strip', 'Continuous'],
  Flange: ['Off', 'Manual', 'Triggered'],
} as const

export const serviceDials = {
  Quality: [neutralTape.Quality, 'Quality', 0, 2, 1, '', 'Higher rates suppress foldback and use more CPU. Changing rate briefly fades through dry.'],
  Profile: [neutralTape.Profile, 'Head model', 0, 2, 1, '', 'Physical adds wavelength losses. 911 uses a data-sheet transfer in place of the stock. Recall 911 · 15 for its reference settings.'],
  Group: [0, 'Link edits', 0, 8, 1, '', 'Share deck edits with strips in the same group. Mix, Trim, power and modulation stay local.'],
  Record: [neutralTape.Record, 'Record level', -24, 24, .1, 'dB', 'Adjust the input before the valve without changing the coating.'],
  Makeup: [neutralTape.Makeup, 'Link trim', 0, 1, 1, '', 'Apply the opposite of Record level on playback. Trim remains available for fine adjustment.'],
  Headroom: [neutralTape.Headroom, 'Circuit room', 0, 30, .5, 'dB', 'Extra room above 0 VU in the record and playback amplifiers. Zero leaves their limiters off.'],
  Reference: [neutralTape.Reference, '0 VU', -30, -6, .5, 'dBFS', 'RMS reference for meters, companding and the 911 alignment.'],
  Flux: [neutralTape.Flux, 'Flux at 0 VU', 100, 650, 1, 'nWb/m', 'Magnetic level at the meter reference in 911 mode. A higher value drives the coating harder.'],
  Clip: [neutralTape.Clip, 'Soft clip', 0, 1, 1, '', 'Round the last few decibels before full scale at the wet output.'],
  MediumOff: [neutralTape.MediumOff, 'Lift tape', 0, 1, 1, '', 'Hear electronics, EQ and noise reduction alone. Removes the medium, head response, noise, wear and motion.'],
  RecEQ: [neutralTape.RecEQ, 'Record EQ', 0, 5, 1, '', 'Record emphasis before magnetic compression. NAB also boosts bass.'],
  ReproEQ: [neutralTape.ReproEQ, 'Playback EQ', 0, 5, 1, '', 'Match record or independently select the replay characteristic.'],
  Emphasis: [neutralTape.Emphasis, 'Pre-emphasis', 0, 12, .1, 'dB', 'Boost high frequencies before the tape and undo the boost on playback.'],
  WriteGap: [neutralTape.WriteGap, 'Record gap', 1, 30, .1, 'µm', 'Width of the writing field in physical and 911 modes.'],
  ReadGap: [neutralTape.ReadGap, 'Replay gap', .5, 12, .1, 'µm', 'A larger gap averages short wavelengths over a greater distance.'],
  Thickness: [neutralTape.Thickness, 'Coating', 1, 24, .1, 'µm', 'Active coating depth. Deeper layers contribute less short-wavelength signal.'],
  Spacing: [neutralTape.Spacing, 'Head lift', 0, 8, .01, 'µm', 'Separation of head and oxide reduces high frequency pickup.'],
  Width: [neutralTape.Width, 'Track width', .4, 6.3, .005, 'mm', 'Width across which head skew averages the magnetic pattern.'],
  Azimuth: [neutralTape.Azimuth, 'Azimuth', -30, 30, .1, '′', 'Tilt in arc minutes. Delays one track and softens treble on both. Check the result in mono.'],
  Noise: [neutralTape.Noise, 'Hiss source', 0, 2, 1, '', 'Legacy repeats the historical seeds. Per strip gives each deck its own hiss. Continuous also disables idle muting.'],
  Asperity: [neutralTape.Asperity, 'Asperity', 0, 100, .1, '%', 'Modulate the recorded signal with independent surface grain. Try a quiet held note.'],
  Leak: [neutralTape.Leak, 'Crosstalk', 0, 100, .1, '%', 'Bleed filtered signal between adjacent tracks. Fully isolated at zero.'],
  Encode: [neutralTape.Encode, 'Encoder', 0, 5, 1, '', 'Compress before recording. Use High bands alone for a bright edge.'],
  Decode: [neutralTape.Decode, 'Decoder', 0, 6, 1, '', 'Expand after playback. Match the encoder or decode an already encoded signal.'],
  Flange: [neutralTape.Flange, 'Two reels', 0, 2, 1, '', 'Move a second playback path from ahead to behind the fixed path. Triggered runs one sweep on each throw.'],
  Pressure: [neutralTape.Pressure, 'Reel pressure', -100, 100, .1, '%', 'Manual relative delay. At zero the recordings meet.'],
  Sweep: [neutralTape.Sweep, 'Sweep time', .1, 12, .01, 's', 'Duration of a complete throw across zero.'],
  Range: [neutralTape.Range, 'Reel offset', .25, 10, .05, 'ms', 'Delay of the fixed path and maximum lead or lag of the moving path.'],
  Invert: [neutralTape.Invert, 'Reverse phase', 0, 1, 1, '', 'Invert the moving reel for cancellation at the crossing.'],
  Throw: [neutralTape.Throw, 'Throw', 0, 1, 1, '', 'Each change of state starts a sweep in the other direction.'],
} as const
export type ServiceField = keyof typeof serviceDials
export const serviceKeys = Object.keys(serviceDials) as ServiceField[]

// These addresses must come after the complete previous Echo bank. A new
// entry inside that bank would shift every following strip in saved links.
export const physicalHeads = defineDials({
  audioEchoDistance: [0, 'Head spacing', 0, 2, 1, '', 'Clock keeps the regular spacing. Inches follows tape speed. Milliseconds uses Free time for head one and independent times for the others.'],
  audioEchoInch1: [1.5, 'Head 1', .1, 8, .01, 'in', 'Travel from the record gap to playback head one. Minimum delay 25 ms.'],
  audioEchoInch2: [3, 'Head 2', .1, 8, .01, 'in', 'Travel to the second head. Independent of head one.'],
  audioEchoInch3: [4.5, 'Head 3', .1, 8, .01, 'in', 'Travel to the third head. A longer path produces a later repeat.'],
  audioEchoTime2: [370, 'Time 2', 25, 4400, 1, 'ms', 'Independent delay of the second playback head in Milliseconds mode.'],
  audioEchoTime3: [555, 'Time 3', 25, 4400, 1, 'ms', 'Independent delay of the third playback head in Milliseconds mode.'],
})
