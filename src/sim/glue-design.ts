import { machine } from '@waterfallsim/studio/scene/hardware'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { glueModels } from '@waterfallsim/studio/scene/glue-models'
import { detectorLanes } from '@waterfallsim/studio/scene/scene-detectors'

export const lookaheads = [0,1,10] as const
export const aheadSeconds = (option = 0) => (lookaheads[Math.round(option)] ?? 0) / 1000
// Keep these in one group so studio-additions can append both the Master
// and every local address without moving any pre-existing control.
export const glueStation = {
  audioGlueModel: [0, 'Glue circuit', 0, glueModels.length - 1, 1, '',
    'Choose how Glue hears and reduces a hit. Clean keeps the original sound. Changing circuit keeps the settings and crossfades the sound.'],
  audioGlueColor: [55, 'Glue color', 0, 100, 1, '%',
    'Drive the circuit harder for more harmonics. Zero isolates the gain reduction. Clean always passes the tone unchanged.'],
} as const

export const glue = defineDials({
  audioGlueLookahead: [0, 'Glue lookahead', 0, 2, 1, '',
    'Off, 1 ms or 10 ms. Delay the sound so the detector can catch the attack. Parallel paths wait together. External envelopes include input latency.'],
  audioGlueMix: [0, 'Bus glue mix', 0, 100, 0.1, '%',
    'Mix the compressed stereo bus with the original. Zero bypasses all glue processing, including makeup.'],
  audioGlueSource: [0, 'Glue detector', 0, detectorLanes.length - 1, 1, '',
    'Self listens to the stereo bus. Input bands and scene sensors use their own envelopes before depth. A missing source bypasses glue.'],
  audioGlueThreshold: [-26, 'Glue threshold', -72, 0, 0.1, 'dBFS',
    'Turn down the threshold to compress quieter material. Watch gain reduction while adjusting.'],
  audioGlueRatio: [2, 'Glue ratio', 1, 20, 0.1, ':1',
    'Clean at 2 to 1 adds 1 dB for every 2 dB above the knee until the limit. Vari-Mu approaches the chosen ratio gradually.'],
  audioGlueKnee: [6, 'Glue knee', 0, 30, 0.1, 'dB',
    'Round the transition around threshold. Zero gives a sharp corner.'],
  audioGlueRange: [4, 'Reduction limit', 0, 36, 0.1, 'dB',
    'Cap gain reduction even during an unusually loud hit. Try 2 dB to keep the original dynamics.'],
  audioGlueAttack: [10, 'Glue attack', 0.1, 100, 0.1, 'ms',
    'Short attacks catch sharp hits. The circuit shows the resulting time. FET can respond in microseconds.'],
  audioGlueRelease: [300, 'Glue release', 40, 2400, 1, 'ms',
    'Set the recovery time. The circuit scales this starting point before Auto reacts to sustained sounds.'],
  audioGlueAuto: [100, 'Auto release', 0, 100, 1, '%',
    'Recover quickly after a short strike and slowly after a sustained passage. Zero uses a fixed release.'],
  audioGlueHPF: [75, 'Detector low cut', 0, 600, 1, 'Hz',
    'Reduce bass influence on Self without filtering the music. External signals use the filters in Sens0R Input response.'],
  audioGlueMakeup: [0, 'Glue makeup', -12, 12, 0.1, 'dB',
    'Trim the compressed path. Keep this at zero when comparing with Match level.'],
  audioGlueMatch: [0, 'Match level', 0, 100, 1, '%',
    'Estimate lost power over one second and compensate by up to 6 dB before makeup. Toggle bypass to compare.'],
  ...glueStation,
  audioGlueBypass: [0, 'Glue bypass', 0, 1, 1, '',
    'Pass through the original signal. Preserve the amount of compression, dry blend and detector.'],
  audioGlueMachine: machine('audioGlueMachine', 'Hardware', 'A hardware choice replaces the selected circuit and follows the same knobs. Choose Off to recall the base circuit.'),
})
export type GlueDesign = typeof glue.defaults
export const glueKeys = Object.keys(glue.defaults) as (keyof GlueDesign)[]

const gentle = { ...glue.defaults, audioGlueMix: 100, audioGlueRange: 2, audioGlueMatch: 100 }
const duck = {
  ...glue.defaults, audioGlueMix: 100, audioGlueRatio: 10, audioGlueRange: 30, audioGlueKnee: 0,
  audioGlueThreshold: -42, audioGlueAttack: 0.3, audioGlueRelease: 260, audioGlueAuto: 0, audioGlueSource: 1,
}
export const gluePresets = [
  {
    name: 'Light touch',
    description: 'Transparent bus glue. Aim for 1–2 dB and compare at matched power.',
    patch: gentle,
  },
  {
    name: 'Keep the snap',
    description: 'Let the initial hit pass, then hold the drum tails together.',
    patch: {
      ...gentle, audioGlueRatio: 4, audioGlueAttack: 30, audioGlueRelease: 100, audioGlueAuto: 0,
      audioGlueRange: 5, audioGlueHPF: 115, audioGlueThreshold: -30, audioGlueKnee: 3,
    },
  },
  {
    name: 'Parallel lift',
    description: 'Blend a dense, lifted body under the untouched attack of the dry signal.',
    patch: {
      ...gentle, audioGlueMix: 34, audioGlueThreshold: -37, audioGlueRatio: 10, audioGlueAttack: 3,
      audioGlueRelease: 240, audioGlueRange: 12, audioGlueKnee: 11, audioGlueMatch: 0, audioGlueMakeup: 5,
    },
  },
  // A recipe recalls the entire strip compressor. The circuit selector
  // alone leaves the sidechain, mix, timing and makeup untouched for A/B.
  {
    name: 'Opto · Float',
    description: 'Ease a voice into the mix. A held note keeps the light cell warm.',
    patch: { ...gentle, audioGlueModel: 1, audioGlueRatio: 3, audioGlueRange: 7, audioGlueKnee: 12 },
  },
  {
    name: 'FET · Crack',
    description: 'A fast, colored parallel path under the dry drum hit.',
    patch: { ...gentle, audioGlueModel: 2, audioGlueRatio: 8, audioGlueKnee: 2, audioGlueAttack: 4,
      audioGlueRange: 14, audioGlueRelease: 160, audioGlueMix: 48, audioGlueColor: 76 },
  },
  {
    name: 'VCA · Lock',
    description: 'Pass the leading edge and keep bass out of the stereo detector.',
    patch: { ...gentle, audioGlueModel: 3, audioGlueRatio: 4, audioGlueAttack: 30,
      audioGlueRange: 4, audioGlueRelease: 100, audioGlueHPF: 110, audioGlueColor: 32 },
  },
  {
    name: 'Vari-Mu · Bloom',
    description: 'Let the valves lean into a rising pad or string section.',
    patch: { ...gentle, audioGlueModel: 4, audioGlueRatio: 5, audioGlueKnee: 14,
      audioGlueRange: 6, audioGlueRelease: 420, audioGlueColor: 68 },
  },
  {
    name: 'Vintage tube · Ember',
    description: 'Round out the body of a quiet voice or a field recording.',
    patch: { ...gentle, audioGlueModel: 5, audioGlueThreshold: -32, audioGlueRange: 8,
      audioGlueKnee: 16, audioGlueAttack: 15, audioGlueColor: 72 },
  },
  {
    name: 'Diode bridge · Weight',
    description: 'Give a bass line a dense center. Let the detector hear its low notes.',
    patch: { ...gentle, audioGlueModel: 6, audioGlueRatio: 3, audioGlueKnee: 4, audioGlueRange: 8,
      audioGlueHPF: 35, audioGlueRelease: 220, audioGlueColor: 65 },
  },
  {
    name: 'Bass duck',
    description: 'Let the bass band or Water crest dip the entire bus by up to 8 dB.',
    patch: {
      ...duck, audioGlueSource: 2, audioGlueThreshold: -20, audioGlueRatio: 4, audioGlueRange: 8,
      audioGlueAttack: 3, audioGlueRelease: 210, audioGlueKnee: 6,
    },
  },
  {
    name: 'Duck test',
    description: 'Audible 30 dB dips from the full external detector. Connect Water impacts and try Splash.',
    patch: duck,
  },
  ...([
    ['160A · Breaks', 4, 10, 105, 6, 18, 20],
    ['3630 · Pump', 8, 3, 190, 12, 42, 0],
    ['DL241 · Even', 2.5, 16, 330, 5, 9, 85],
    ['1176 · Smack', 8, .5, 85, 8, 40, 25],
    ['G Bus · Bind', 2, 30, 300, 3, 12, 100],
    ['Distressor · Crush', 10, 2, 125, 14, 68, 45],
  ] as const).map(([name, ratio, attack, release, range, color, auto], i) => ({
    name, description: 'Stereo linked, with the detector and amplifier of the selected circuit.',
    patch: { ...gentle, audioGlueMachine: i + 1, audioGlueColor: color, audioGlueThreshold: -19,
      audioGlueRatio: ratio, audioGlueAttack: attack, audioGlueRelease: release, audioGlueAuto: auto,
      audioGlueRange: range, audioGlueMix: i === 5 ? 62 : 100, audioGlueMatch: 65 },
  })),
] satisfies { name: string; description: string; patch: GlueDesign }[]
