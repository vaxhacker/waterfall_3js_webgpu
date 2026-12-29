import { readBank } from '@waterfallsim/studio/scene/router-bank'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const dub = defineDials({
  dubMix: [0, 'Delay mix', 0, 100, 1, '%', 'Blend delayed pictures into this scene. Zero releases the tape.'],
  dubSync: [1, 'Beat sync', 0, 1, 1, '', 'Use the studio tempo for all three taps. At zero use milliseconds.'],
  dubBeats: [0.5, 'Tap spacing', 0.0625, 4, 0.0625, ' beats', 'Distance between repeats in quarter-note beats. The last available picture is four seconds old.'],
  dubMs: [250, 'Free spacing', 42, 1300, 1, ' ms', 'Time between repeats when Beat sync is off.'],
  dubA: [80, 'Tap 1', 0, 100, 1, '%', 'Level of the first picture.'],
  dubB: [45, 'Tap 2', 0, 100, 1, '%', 'Level at twice the spacing.'],
  dubC: [25, 'Tap 3', 0, 100, 1, '%', 'Level at three times the spacing. Lower all taps to delay the color channels alone.'],
  dubRed: [0, 'Red delay', 0, 1000, 1, ' ms', 'Extra time on red, in addition to each tap.'],
  dubGreen: [0, 'Green delay', 0, 1000, 1, ' ms', 'Extra time on green. With the taps down, zero keeps green live.'],
  dubBlue: [0, 'Blue delay', 0, 1000, 1, ' ms', 'Extra time on blue. A moving white edge leaves a blue tail.'],
  dubFeedback: [30, 'Regeneration', 0, 97, 1, '%', 'Write a portion of the delayed picture back into the next recording.'],
  dubFolds: [0, 'Mirror pairs', 0, 12, 1, '', 'Fold the return around the center. Zero leaves the picture whole.'],
  dubSpin: [0, 'Turn per pass', -90, 90, 0.5, '°', 'Rotate each return before recording it again.'],
  dubFreeze: [0, 'Freeze tape', 0, 1, 1, '', 'Protect the recorded frames and hold the read heads. Release to resume recording.'],
  dubReverse: [0, 'Reverse', 0, 1, 1, '', 'Read short sections backward. On frozen tape, loop backward through the whole recording.'],
})
export const writer = defineDials({
  penLight: [0, 'Pen light', 0, 5, 0.01, '×', 'Illuminate a ribbon along the six points. Zero turns off the ribbon and its sparks.'],
  penHue: [172, 'Ribbon hue', 0, 360, 1, '°', 'Color at the moving head of the ribbon.'],
  penWidth: [0.055, 'Stroke width', 0.005, 0.5, 0.005, ' m', 'Widen the luminous core into a ribbon.'],
  penTail: [65, 'Trace length', 1, 100, 1, '%', 'Visible part of the loop behind the moving pen.'],
  penRate: [0.18, 'Pen speed', -2, 2, 0.01, ' Hz', 'Circuits per second. A negative rate travels backward.'],
  penPhase: [0, 'Pen position', 0, 1, 0.001, '', 'Scrub the head around the curve. Set Pen speed to zero for manual control.'],
  penLift: [0.35, 'Wave height', 0, 4, 0.01, ' m', 'Bend the ribbon up and down. Try mapping a drum lane to this control.'],
  penSparks: [12, 'Path sparks', 0, 100, 1, '%', 'Release sparks from the moving head.'],
  penX1: [-4, 'Point 1 X', -12, 12, 0.05, ' m', 'Move the first point across the banks.'],
  penY1: [3, 'Point 1 Y', 0, 12, 0.05, ' m', 'Height of the first point above the pool.'],
  penZ1: [3, 'Point 1 Z', -8, 16, 0.05, ' m', 'Depth of the first point along the pool.'],
  penX2: [-2, 'Point 2 X', -12, 12, 0.05, ' m', 'Move the second point across the banks.'],
  penY2: [5, 'Point 2 Y', 0, 12, 0.05, ' m', 'Height of the second point above the pool.'],
  penZ2: [1, 'Point 2 Z', -8, 16, 0.05, ' m', 'Depth of the second point along the pool.'],
  penX3: [2, 'Point 3 X', -12, 12, 0.05, ' m', 'Move the third point across the banks.'],
  penY3: [1, 'Point 3 Y', 0, 12, 0.05, ' m', 'Height of the third point above the pool.'],
  penZ3: [4, 'Point 3 Z', -8, 16, 0.05, ' m', 'Depth of the third point along the pool.'],
  penX4: [4, 'Point 4 X', -12, 12, 0.05, ' m', 'Move the fourth point across the banks.'],
  penY4: [3, 'Point 4 Y', 0, 12, 0.05, ' m', 'Height of the fourth point above the pool.'],
  penZ4: [2, 'Point 4 Z', -8, 16, 0.05, ' m', 'Depth of the fourth point along the pool.'],
  penX5: [2, 'Point 5 X', -12, 12, 0.05, ' m', 'Move the fifth point across the banks.'],
  penY5: [5, 'Point 5 Y', 0, 12, 0.05, ' m', 'Height of the fifth point above the pool.'],
  penZ5: [1, 'Point 5 Z', -8, 16, 0.05, ' m', 'Depth of the fifth point along the pool.'],
  penX6: [-2, 'Point 6 X', -12, 12, 0.05, ' m', 'Move the sixth point across the banks.'],
  penY6: [1, 'Point 6 Y', 0, 12, 0.05, ' m', 'Height of the sixth point above the pool.'],
  penZ6: [4, 'Point 6 Z', -8, 16, 0.05, ' m', 'Depth of the sixth point along the pool.'],
})
export const emitter = defineDials({
  emitCount: [0, 'Emitter count', 0, 1800, 1, '', 'Number of particles in flight. Set to zero to switch off this source.'],
  emitX: [0, 'Source X', -12, 12, 0.05, ' m', 'Move the nozzle across the banks.'],
  emitY: [2, 'Source Y', 0, 12, 0.05, ' m', 'Raise the nozzle above the water.'],
  emitZ: [3, 'Source Z', -8, 16, 0.05, ' m', 'Move the nozzle along the pool.'],
  emitShape: [0, 'Points', 0, 12, 1, '', 'Zero draws a disc. Increase for petals or a star, then adjust the inner radius.'],
  emitInner: [42, 'Inner radius', 5, 100, 1, '%', 'Set the valleys of the shape. At 100% the edge is circular.'],
  emitSize: [0.07, 'Particle radius', 0.01, 0.4, 0.005, ' m', 'Size of each luminous particle.'],
  emitHue: [28, 'Particle hue', 0, 360, 1, '°', 'Set the color of the emitted light.'],
  emitLife: [2, 'Flight time', 0.1, 6, 0.05, ' s', 'How long a particle lives before returning to the nozzle.'],
  emitSpeed: [4, 'Launch speed', 0, 12, 0.1, ' m/s', 'Set upward launch velocity.'],
  emitCone: [1.2, 'Jet spread', 0, 6, 0.05, ' m/s', 'Give particles random sideways velocity.'],
  emitGravity: [4.5, 'Gravity', -5, 15, 0.1, ' m/s²', 'Accelerate downward. Negative values lift the stream.'],
  emitCurl: [0.35, 'Jet turbulence', 0, 4, 0.01, ' m', 'Scatter each flight along a curling path.'],
  emitPull: [0, 'Attraction', 0, 3, 0.01, ' Hz', 'Pull particles back toward their source like a spring.'],
})
export const motion = defineDials({
  lensMotion: [0, 'Motion blur', 0, 2, 0.01, '×', 'Estimate motion between live frames and blur along each local vector.'],
  lensDrag: [0, 'Directional blur', 0, 80, 1, ' px', 'Spread light along the selected direction.'],
  lensBearing: [0, 'Blur bearing', -180, 180, 1, '°', 'Angle of the directional blur. Zero is horizontal.'],
  lensRush: [0, 'Zoom blur', -25, 25, 0.1, '%', 'Pull streaks toward or away from the center of the frame.'],
  lensTwirl: [0, 'Spin blur', -30, 30, 0.1, '°', 'Sweep light around the middle of the picture.'],
})
export const shake = defineDials({
  rigShake: [0, 'Handheld', 0, 3, 0.01, '°', 'Add irregular low frequency movement to the camera.'],
  rigBuzz: [0, 'Vibration', 0, 2, 0.01, '°', 'Add fast vibration to the shot.'],
  rigHz: [9, 'Motor rate', 1, 25, 0.1, ' Hz', 'Frequency of the camera vibration.'],
  rigKick: [0, 'Impact', 0, 6, 0.01, '°', 'A damped jolt when the entrance starts. Use Replay entrance to retrigger.'],
  rigYaw: [100, 'Horizontal shake', 0, 200, 1, '%', 'Scale shake from side to side.'],
  rigPitch: [75, 'Vertical shake', 0, 200, 1, '%', 'Scale shake up and down.'],
  rigRoll: [25, 'Roll shake', 0, 200, 1, '%', 'Scale shake around the lens axis.'],
})
export const router = defineDials({
  routerSource: [0, 'Tape source', 0, 5, 1, '', 'Choose Analog, Glitch, Camera, Delay, Filter or Final FX. Returns read earlier frames.'],
  routerBypass: [0, 'Bus bypass', 0, 1, 1, '', 'Bypass Glitch, Analog, Delay, Filter and Final FX together.'],
  routerMute: [0, 'Dub bypass', 0, 1, 1, '', 'Disconnect the tape return without changing the delay mix.'],
  routerFxMute: [0, 'Effects bypass', 0, 1, 1, '', 'Disconnect the final mixer effects, keeping their settings.'],
})
export const switcher = defineDials({
  routerProgram: [5, 'Program source', 0, 5, 1, '', 'Put Camera, Glitch, Analog, Delay, Filter or Final FX on air.'],
  routerPreview: [0, 'Preview source', 0, 5, 1, '', 'Choose the left picture. During a fade, changing Preview changes the live mix.'],
  routerLever: [0, 'Dissolve', 0, 100, 1, '%', 'Mix the queued picture into the current program.'],
  routerEffects: [4, 'FX source', 0, 5, 1, '', 'Feed any stage to the final effects. FX itself returns the last frame.'],
  routerRecord: [6, 'Recorder source', 0, 6, 1, '', 'Tap one of the six stages for video recording and replay. Six follows On air.'],
  routerRecall: [0, 'Video memory', 0, 8, 1, '', 'Call up a stored setup with PX24, LFO or Sens0R. Zero and empty positions use the panel.'],
})
export const pictureGroups = [
  settingGroup({ lock: 'Effects', dials: dub, words: 'videodub video delay RGB echo reverse kaleidoscope' }),
  settingGroup({ lock: 'Light & fire', dials: writer, words: 'lightwriter neon laser spline ribbon' }),
  settingGroup({ lock: 'Sky & weather', dials: emitter, words: 'dryft particle emitter shapes gravity' }),
  settingGroup({ lock: 'Camera', dials: motion, words: 'lens vector motion blur zoom rotation' }),
  settingGroup({ lock: 'Effects', dials: router, words: 'video router switcher bus tape' }),
  settingGroup({ lock: 'Camera', dials: shake, words: 'grip camera shake handheld vibration' }),
  settingGroup({ lock: 'Effects', dials: switcher, words: 'router video memory dissolve preview program switcher',
    texts: { routerBank: ['', 'Eight saved switcher setups, including routing, channel settings and tape controls.', readBank] } }),
] as const

export const keysOf = <T extends { defaults: object }>(dials: T) =>
  Object.keys(dials.defaults) as (keyof T['defaults'])[]
export const dubLooks = {
  Dry: dub.defaults,
  'Skip a beat': { ...dub.defaults, dubMix: 60, dubBeats: 0.75, dubFeedback: 52 },
  'Three negatives': { ...dub.defaults, dubMix: 100, dubA: 0, dubB: 0, dubC: 0, dubGreen: 125, dubBlue: 250, dubFeedback: 0 },
  'Mirror pool': { ...dub.defaults, dubMix: 72, dubFolds: 5, dubSpin: 12, dubFeedback: 66 },
  'Backwash': { ...dub.defaults, dubMix: 88, dubReverse: 1, dubBeats: 0.25, dubB: 0, dubC: 0 },
}
export const penLooks = {
  Off: writer.defaults,
  'Infinity pool': { ...writer.defaults, penLight: 2 },
  'Laser harp': { ...writer.defaults, penLight: 3, penTail: 95, penHue: 315, penLift: 1.6, penWidth: 0.02, penSparks: 0 },
  'Molten comet': { ...writer.defaults, penLight: 2.4, penRate: -0.32, penWidth: 0.14, penSparks: 72, penHue: 24, penTail: 22 },
}

export function shakeAngles(s: Settings, t: number) {
  const axis = (phase: number) => (
    s.rigShake * (0.65 * Math.sin(t * 3.7 + phase) + 0.35 * Math.sin(t * 6.15 - phase)) +
    s.rigBuzz * Math.sin(t * s.rigHz * 2 * Math.PI + phase) +
    s.rigKick * Math.exp(-6 * t) * Math.sin(32 * t + phase)
  ) * Math.PI / 18000
  return [s.rigPitch * axis(1.1), s.rigYaw * axis(2.7), s.rigRoll * axis(4.2)] as const
}
