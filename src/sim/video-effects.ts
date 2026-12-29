/**
 * The picture effects of the TOASTER: what a video mixer of the early nineties
 * did to the finished picture. They belong to the scene and start neutral.
 */
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'

export const videoEffectDials = defineDials({
  // What the mixer does to the picture
  vtStrobe: [0, 'Strobe', 0, 2, .05, ' s',
    'Hold each picture this long before showing the next. Zero shows every picture. The water keeps running behind it.'],
  vtMosaic: [0, 'Mosaic', 0, 100, 1, '%',
    'Break the picture into square tiles of one color each. Zero leaves it sharp.'],
  vtPaint: [0, 'Paint', 0, 100, 1, '%',
    'Flatten the picture into a few steps of light, like poster paint.'],

  // A camera pointed at its own monitor
  vtFeedback: [0, 'Feedback', 0, 98, 1, '%',
    'Point a camera at its own monitor. Bright water leaves copies that shrink, turn and change color.'],
  vtZoom: [2, 'Feedback zoom', -10, 10, .1, '%',
    'Let each copy grow or shrink a little. Needs Feedback.'],
  vtTurn: [0, 'Feedback turn', -10, 10, .1, '°',
    'Turn each copy a little. Needs Feedback.'],
  vtTint: [0, 'Feedback color', -30, 30, 1, '°',
    'Shift the color of each copy a little. Needs Feedback.'],

  // The four knobs of a time base corrector
  vtSetup: [0, 'Setup', -25, 25, 1, '%',
    'Lift or lower the black of the signal.'],
  vtVideo: [100, 'Video level', 0, 200, 1, '%',
    'Set the strength of the picture signal. 100% leaves it alone.'],
  vtChroma: [100, 'Chroma', 0, 200, 1, '%',
    'Set the strength of the color signal. Zero is black and white.'],
  vtHue: [0, 'Video hue', -180, 180, 1, '°',
    'Turn every color around the wheel, like the hue knob of an old television.'],
})

export const videoEffectSettings = settingGroup({
  lock: 'Effects',
  dials: videoEffectDials,
  words: 'toaster video mixer switcher analog tape broadcast vintage',
})

export type VideoEffectKey = keyof typeof videoEffectDials.defaults
export type VideoEffectValues = Readonly<Record<VideoEffectKey, number>>
export const videoEffectKeys = Object.keys(videoEffectDials.defaults) as VideoEffectKey[]

/** The three that only shape the copies. Without Feedback they do nothing. */
const shapes: readonly VideoEffectKey[] = ['vtZoom', 'vtTurn', 'vtTint']
const working = videoEffectKeys.filter((key) => !shapes.includes(key))

export const videoEffectsActive = (s: VideoEffectValues) =>
  working.some((key) => s[key] !== videoEffectDials.defaults[key])

/** Both pictures of a blend go through one mixer, so its knobs move with the blend. */
export function videoEffectsBetween(a: VideoEffectValues, b: VideoEffectValues, at: number) {
  const between = {} as Record<VideoEffectKey, number>
  for (const key of videoEffectKeys) {
    // Hue wraps. Adding one turn plus 180° keeps the remainder nonnegative, then
    // shifting back picks a difference in [-180°, 180°). A move from 179° to -179°
    // therefore travels two degrees.
    const way = b[key] - a[key]
    between[key] = a[key] + (key === 'vtHue' ? ((way + 540) % 360) - 180 : way) * at
  }
  return between
}

/** The numbers of the shader, in its order. `step` is the time since the
 * last picture, counted in sixtieths of a second. */
export function videoEffectUniforms(s: VideoEffectValues, aspect: number, step: number) {
  const radians = Math.PI / 180
  return [
    // Tiles per picture height, from 240 down to 6
    s.vtMosaic ? 240 * (6 / 240) ** (s.vtMosaic / 100) : 0,
    // Steps of light, from 24 down to 2
    s.vtPaint ? 24 - 22 * Math.sqrt(s.vtPaint / 100) : 0,
    // Feedback and zoom multiply once per nominal frame, whereas angles add. At 30 fps
    // a step of two retains 0.8² = 64% with feedback set to 80%, and applies twice the
    // turn.
    (s.vtFeedback / 100) ** Math.max(step, 0),
    aspect,

    (1 + s.vtZoom / 100) ** step,
    s.vtTurn * radians * step,
    s.vtTint * radians * step,
    0,

    s.vtSetup / 100,
    s.vtVideo / 100,
    s.vtChroma / 100,
    s.vtHue * radians,
  ]
}
