import type { Settings } from '@waterfallsim/studio/scene/settings'

// The case recalls a complete patch without writing any of the studio's CV routes.
export const rackModules = [
  ['Receiver', 'rackBend', 'rackRoll', 'rackSyncOff'],
  ['Aerial', 'rackSnow', 'rackGhost', 'rackAirOff'],
  ['Spectra', 'rackBleed', 'rackPhase', 'rackColorOff'],
  ['Thorns', 'rackFold', 'rackEdge', 'rackFoldOff'],
  ['Lattice', 'rackCarrier', 'rackPitch', 'rackPatternOff'],
  ['Reprise', 'rackReturn', 'rackSpin', 'rackLoopOff'],
] as const
// videoUniforms sends the index to videoRackFS as g.rack.y. Changing the order also
// changes the meaning of saved rackWire values. Wire 6 additionally needs the renderer
// to produce the water coverage textures.
export const rackWires = [
  ['Through', 'The signal passes through each active circuit in turn.'],
  ['Cross colour', 'Fine detail leaks into the colour decoder.'],
  ['Self bias', 'Picture brightness steers the wavefolder.'],
  ['Regeneration', 'Feed the return through the edge and fold circuits again.'],
  ['Key cut', 'Bright areas key the oscillator over the image.'],
  ['Loose lock', 'Interference pulls the horizontal timebase.'],
  ['Water key', 'The pool, spray and falling sheet open the wet signal.'],
  ['Ring mod', 'Multiply the colour channels by the lattice.'],
] as const

// Bend, roll, snow, reflection, chroma delay, phase, fold, contour,
// oscillator injection, line pairs, loop gain, rotation, preferred wiring.
export const rackVoices = [
  ['Broken Broadcast', [63, 8, 12, 35, 58, 24, 8, 35, 8, 18, 18, 3, 5]],
  ['Circuit Cemetery', [19, -7, 8, -46, 35, -58, 68, 66, 21, 14, 21, -12, 2]],
  ['Chromatic Aberration', [3, 0, 0, 13, 95, 89, 4, 18, 0, 6, 15, 4, 1]],
  ['Infinite Return', [2, 0, 0, 0, 8, 5, 0, 12, 0, 8, 91, 24, 3]],
  ['Liquid Television', [32, 0, 0, 21, 33, -32, 6, 20, 14, 4, 48, -8, 6]],
  ['Test Pattern', [0, 0, 0, 0, 5, 0, 0, 0, 100, 9, 0, 0, 0]],
  ['Pirate Station', [25, 3, 26, -75, 53, -21, 0, 26, 38, 33, 8, 3, 5]],
  ['Video Alchemy', [0, 0, 0, 0, 11, 42, 49, 36, 21, 7, 6, 0, 2]],
  ['Dead Channel', [12, -4, 83, 42, 23, 3, 0, 12, 8, 57, 7, -2, 0]],
  ['Cathedral of Light', [0, 0, 0, 7, 18, 6, 0, 28, 5, 3, 79, -12, 3]],
  ['Oscilloscope', [0, 0, 0, 0, 0, 0, 0, 25, 89, 5, 62, 7, 0]],
  ['Video Organ', [4, 0, 0, 0, 24, 36, 13, 18, 87, 12, 29, 3, 4]],
  ['Rift Valley', [0, 0, 0, 0, 4, 12, 0, 0, 0, 7, 15, 4, 0]],
] as const
export const rackSwitches = {
  rackBypass: true,
  rackSyncOff: false,
  rackAirOff: false,
  rackColorOff: false,
  rackFoldOff: false,
  rackPatternOff: false,
  rackLoopOff: false,
  rackFreeze: false,
  rackRiftOff: true,
}
export const rackDefaults = {
  rackVoice: 0,
  rackWire: 5,
  rackMix: 80,
  rackSeed: 67,
  rackBend: 63,
  rackRoll: 8,
  rackSnow: 12,
  rackGhost: 35,
  rackBleed: 58,
  rackPhase: 24,
  rackFold: 8,
  rackEdge: 35,
  rackCarrier: 8,
  rackPitch: 18,
  rackReturn: 18,
  rackSpin: 3,
  rackLift: 74,
  rackLines: 68,
}
export const videoDefaults = {
  ...rackDefaults,
  ...rackSwitches,
  bashSort: 0, bashBus: 0, bashPlane: 0, bashDither: 0, bashHold: 0, bashMosh: 0,
}
export const rackControls = {
  rackVoice: ['Rack performance', 0, rackVoices.length - 1, 1, ''],
  rackWire: ['Rack wiring', 0, rackWires.length - 1, 1, ''],
  rackMix: ['Rack wet/dry', 0, 100, 1, '%'],
  rackSeed: ['Rack seed', 0, 999, 1, ''],
  rackBend: ['Sync pull', 0, 100, 1, '%'],
  rackRoll: ['Vertical hold', -100, 100, 1, '%'],
  rackSnow: ['RF snow', 0, 100, 1, '%'],
  rackGhost: ['Multipath', -100, 100, 1, '%'],
  rackBleed: ['Chroma delay', 0, 100, 1, '%'],
  rackPhase: ['Burst phase', -180, 180, 1, '°'],
  rackFold: ['Wavefold', 0, 100, 1, '%'],
  rackEdge: ['Edge gain', 0, 100, 1, '%'],
  rackCarrier: ['Raster injection', 0, 100, 1, '%'],
  rackPitch: ['Line pairs', 1, 96, 1, ''],
  rackReturn: ['Loop gain', 0, 100, 1, '%'],
  rackSpin: ['Return twist', -100, 100, 1, '%'],
  rackLift: ['Beam lift', 0, 100, 1, '%'],
  rackLines: ['Scan density', 12, 156, 1, ''],
} as const
export const rackKeys = [...Object.keys(rackControls), ...Object.keys(rackSwitches)] as (
  | keyof typeof rackControls
  | keyof typeof rackSwitches
)[]
export function rackPerformance(index: number, settings: Settings) {
  return { ...rackProgram(index), rackMix: settings.rackMix || 80 }
}

export function rackProgram(index: number) {
  const voice = rackVoices[index]
  if (!voice) throw new RangeError('Unknown VideoRack performance')
  const [, v] = voice
  const [
    rackBend,
    rackRoll,
    rackSnow,
    rackGhost,
    rackBleed,
    rackPhase,
    rackFold,
    rackEdge,
    rackCarrier,
    rackPitch,
    rackReturn,
    rackSpin,
    rackWire,
  ] = v
  return {
    ...rackSwitches,
    rackBypass: false,
    rackRiftOff: index !== 12,
    rackLift: rackDefaults.rackLift,
    rackLines: rackDefaults.rackLines,
    rackVoice: index,
    rackWire,
    rackBend,
    rackRoll,
    rackSnow,
    rackGhost,
    rackBleed,
    rackPhase,
    rackFold,
    rackEdge,
    rackCarrier,
    rackPitch,
    rackReturn,
    rackSpin,
  }
}
export const riftActive = (s: Settings) => !s.rackBypass && s.rackMix > 0 && !s.rackRiftOff && s.rackLift > 0

// Zeroed controls in videoUniforms usually allow the rack pass to be skipped. RIFT
// still needs its output even when every other module is off.
export const rackActive = (s: Settings) =>
  !s.rackBypass &&
  s.rackMix > 0 &&
  ((!s.rackSyncOff && !!(s.rackBend || s.rackRoll)) ||
    (!s.rackAirOff && !!(s.rackSnow || s.rackGhost)) ||
    (!s.rackColorOff && !!(s.rackBleed || s.rackPhase)) ||
    (!s.rackFoldOff && !!(s.rackFold || s.rackEdge)) ||
    (!s.rackPatternOff && !!s.rackCarrier) ||
    (!s.rackLoopOff && !!s.rackReturn) || riftActive(s))
export const bashActive = (s: Settings) =>
  !s.bashBypass &&
  s.glitch > 0 &&
  !!(s.bashSort || s.bashBus || s.bashPlane || s.bashDither || s.bashHold || s.bashMosh)
