import { waterTone } from '@waterfallsim/studio/scene/water-response'
import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { busAudible } from '@waterfallsim/studio/scene/mixer'
import { sceneSensors } from '@waterfallsim/studio/scene/scene-detectors'
import type { EdgeReader } from '@waterfallsim/studio/scene/scene-sensors'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { SoundScene } from '@waterfallsim/studio/scene/soundscape'

// The random bubble scheduler looks ahead. A contact needs an attack now,
// even if the next bubble is already booked well beyond the splash.
type Bubble = (delay: number, start: number, end: number, duration: number, gain: number) => void
export function impactBubbles(edge: EdgeReader | undefined, play: Bubble) {
  const lane = sceneSensors[1].trigger
  let last: ReturnType<EdgeReader>
  let count = 0
  return (s: SoundScene & Partial<Pick<Settings, 'routeRanges'>>, restart: boolean) => {
    const amount = s.routeAmounts?.audioDrops?.[16] ?? 1
    const sensor = ((s.routes?.audioDrops ?? 0) & 16) && s.chainLanes?.audioDrops === lane &&
      amount > 0 && !s.routeRanges?.audioDrops?.[16] ? edge?.(lane) : undefined
    const fresh = sensor && sensor === last && sensor.count !== count && sensor.age <= 0.16
    // Each deck consumes its own edge, including hits while muted. Never
    // replay an old splash on resume, on mapping or on a scene change.
    last = sensor
    count = sensor?.count ?? 0
    if (!fresh || restart || !sensor.hit || !s.audioDrops || !s.audioLevel || !busAudible(s, 'Falls')) return
    const level = amount * (s.sceneDepth ?? 100) / 100 * Math.sqrt(sensor.hit)
    if (!level) return
    // A deeper pocket of air for the stronger entry, then a smaller bubble.
    const pitch = 540 - 320 * sensor.hit
    play(0, pitch, pitch * 1.62, 0.17, level * 0.32)
    play(0.026, pitch * 2.1, pitch * 3, 0.095, level * 0.14)
  }
}

// Leave space between short spray bursts. The three phases never reset at
// a scene boundary. A larger discharge brings more of the turbulent layer
// up to the surface without changing the mixer's channel or send trims.
export function whitewater(
  nodes: ReturnType<typeof audioNodes>,
  deep: AudioNode,
  wind: AudioNode,
  water: AudioNode,
) {
  const { gain, filter, oscillator, set, slowly, layer, shaper } = nodes
  function rounded(type: 'lowpass' | 'highpass', frequency: number) {
    const f = filter(type, frequency)
    f.Q.value = -3.02
    return f
  }

  // Three nested low-frequency oscillators vary the timing of the bursts. Connections
  // to frequency add hertz to the base rates. The separate connections to crest mix
  // their instantaneous positions into a spray envelope.
  const slow = oscillator(0.073)
  const swell = slowly(oscillator(0.239), 'frequency')
  const ripples = slowly(oscillator(0.817), 'frequency')
  slow.connect(gain(0.091)).connect(swell.frequency)
  swell.connect(gain(0.38)).connect(ripples.frequency)
  // At table points i = 64(x + 1), the extra spray is max(0, .8x + .2)². It first
  // rises above zero at x > −.25. Balanced oscillators give .04 at x = 0 and a
  // coincident peak can reach 1.
  const crest = shaper(Float32Array.from({ length: 129 }, (_, i) => Math.max(0, (i - 48) / 80) ** 2))
  slow.connect(gain(0.16)).connect(crest)
  swell.connect(gain(0.41)).connect(crest)
  ripples.connect(gain(0.57)).connect(crest)

  const roar = gain(0)
  const bottom = slowly(rounded('lowpass', 510), 'frequency')
  const weight = gain(0.91)
  deep.connect(rounded('highpass', 48)).connect(bottom).connect(weight).connect(roar)
  slow.connect(gain(0.09)).connect(weight.gain)
  swell.connect(gain(0.13)).connect(weight.gain)
  swell.connect(gain(112)).connect(bottom.frequency)

  const spray = gain(0)
  const hiss = slowly(rounded('lowpass', 3400), 'frequency')
  const flurry = gain(0.53)
  wind.connect(rounded('highpass', 920)).connect(hiss).connect(flurry).connect(spray)
  crest.connect(gain(0.94)).connect(flurry.gain)
  crest.connect(gain(2300)).connect(hiss.frequency)

  // Preserve some of the mid-range wash of the field recording while
  // decoding or offline. Raw noise ran about 10 dB hotter than the loop.
  const substitute = gain(0.3)
  deep.connect(rounded('highpass', 145)).connect(rounded('lowpass', 3400)).connect(substitute)

  const low = layer([roar, water]), high = layer([spray, water])
  /** `landing` is 1 where all of the water lands and 0 where none does. */
  function update(s: AudioDesign, intensity: number, landing = 1) {
    low(s.audioRoar > 0 && landing > 0)
    high(s.audioSpray > 0 && landing > 0)
    // Tone scales the distance from .65. At exactly that intensity every tone
    // setting gives the same base targets of 558.5 Hz for bottom, 3503 Hz for hiss
    // and 1.2355 Hz for the ripples.
    const energy = 0.65 + (intensity - 0.65) * waterTone(s)
    set(bottom.frequency, 370 + 290 * energy, 0.21)
    set(hiss.frequency, 2450 + 1620 * energy, 0.21)
    set(ripples.frequency, 0.67 + 0.87 * energy, 0.28)
    set(roar.gain, 0.0075 * landing * s.audioRoar * (0.53 + 0.47 * Math.sqrt(s.audioRoar / 100)))
    set(spray.gain, 0.0118 * landing * s.audioSpray * (0.64 + 0.36 * Math.sqrt(s.audioSpray / 100)))
  }
  return { update, substitute }
}

// Broad high-frequency bands collect more noise at the same Q. Reduce
// their make-up gain as the played harmonic rises to avoid piercing notes.
export function grainTrim(hz: number) {
  // White noise power is roughly proportional to bandwidth f/Q, so RMS grows as √f
  // at fixed Q. At 48 kHz and Q = 6, moving from 620 to 2480 Hz took a ten-second
  // noise render to 1.95 times the RMS. The half-gain trim brought it to .98.
  return 4.35 * Math.min(1, Math.sqrt(620 / hz))
}
