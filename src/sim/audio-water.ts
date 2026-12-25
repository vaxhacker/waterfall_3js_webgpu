import type { WaterListener } from './water-listener'
import type { AudioDesign } from './audio-design'
import type { audioNodes } from './audio-nodes'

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

  const slow = oscillator(0.073)
  const swell = slowly(oscillator(0.239), 'frequency')
  const ripples = slowly(oscillator(0.817), 'frequency')
  slow.connect(gain(0.091)).connect(swell.frequency)
  swell.connect(gain(0.38)).connect(ripples.frequency)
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

  const pool = nodes.pan(0), air = nodes.pan(0)
  pool.connect(water)
  air.connect(water)
  const low = layer([roar, pool]), high = layer([spray, air])
  /** `landing` is 1 where all of the water lands and 0 where none does. */
  function update(s: AudioDesign, intensity: number, landing = 1, frame?: WaterListener) {
    low(s.audioRoar > 0 && landing > 0)
    high(s.audioSpray > 0 && landing > 0)
    const energy = 0.65 + (intensity - 0.65) * (s.audioResponse / 100)
    // Keep the studio response with Follow scene off. Smoothing here also
    // covers a camera cut within a single uninterrupted musical cue.
    const follow = s.audioResponse / 100
    const side = frame ? frame.pan * follow : 0
    set(pool.pan, side * .36, .09)
    set(air.pan, side * .57, .08)
    const deep = frame ? follow * (frame.depth - .34) : 0
    const highFall = frame ? follow * frame.height : 0
    const rock = frame ? follow * frame.stone : 0
    const pressure = frame ? follow * (frame.flow - .66) : 0
    set(bottom.frequency, (370 + 290 * energy) * (1 - .45 * deep + .26 * rock), 0.21)
    set(hiss.frequency, (2450 + 1620 * energy) * (1 + .21 * highFall + .37 * rock), 0.21)
    set(ripples.frequency, 0.67 + 0.87 * energy, 0.28)
    set(roar.gain, 0.0075 * (1 + .28 * pressure + .1 * highFall - .22 * rock) * landing * s.audioRoar * (0.53 + 0.47 * Math.sqrt(s.audioRoar / 100)))
    set(spray.gain, 0.0118 * (1 + .23 * pressure + .18 * highFall + .26 * rock) * landing * s.audioSpray * (0.64 + 0.36 * Math.sqrt(s.audioSpray / 100)))
  }
  return { update, substitute }
}

// Broad high-frequency bands collect more noise at the same Q. Reduce
// their make-up gain as the played harmonic rises to avoid piercing notes.
export function grainTrim(hz: number) {
  return 4.35 * Math.min(1, Math.sqrt(620 / hz))
}
