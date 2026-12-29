import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const fireSound = defineDials({
  audioFlame: [
    0,
    'Flame rush',
    0,
    100,
    1,
    '%',
    'Raise the low flutter of burning gas on the FireSound strip. The visible fire is independent.',
  ],
  audioTimber: [0, 'Timber pops', 0, 100, 1, '%', 'Add occasional hollow snaps as the logs split.'],
  audioEmbers: [
    0,
    'Ember crackle',
    0,
    100,
    1,
    '%',
    'Add clusters of short, quiet crackles between the wood pops.',
  ],
  audioFireRate: [
    1,
    'Fire activity',
    0.2,
    3,
    0.05,
    '×',
    'Change the pace of the flame, snaps and sparks while keeping their pitches.',
  ],
  audioFireWidth: [
    42,
    'Crackle stereo width',
    0,
    100,
    1,
    '%',
    'Place timber pops and ember crackles across the stereo field. Zero centers them. Flame rush stays centered. Pan moves all three sounds.',
  ],
})
type FireSound = typeof fireSound.defaults
export const fireTakes = {
  'Banked coals': {
    audioFlame: 12,
    audioTimber: 21,
    audioEmbers: 48,
    audioFireRate: 0.65,
    audioFireWidth: 24,
  },
  'Pine logs': {
    audioFlame: 36,
    audioTimber: 56,
    audioEmbers: 67,
    audioFireRate: 1,
    audioFireWidth: 42,
  },
  'Open furnace': {
    audioFlame: 68,
    audioTimber: 17,
    audioEmbers: 50,
    audioFireRate: 1.7,
    audioFireWidth: 63,
  },
  'Cold hearth': fireSound.defaults,
} satisfies Record<string, FireSound>

// A low, moving band for the flame, with two separate clocks for the
// intermittent dry sounds. Keep these out of the water's tidal envelope.
export function createFire(
  nodes: ReturnType<typeof audioNodes>,
  noise: AudioBuffer,
  wind: AudioNode,
  sink: AudioNode,
) {
  const { ctx, filter, gain, oscillator, pan, set, slowly, layer } = nodes
  const flame = gain(0),
    wood = gain(0),
    embers = gain(0)
  for (const bus of [wood, embers]) bus.connect(sink)
  const burning = layer([flame, sink])
  const gust = oscillator(0.51)
  const flicker = slowly(oscillator(3.71), 'frequency')
  gust.connect(gain(2.3)).connect(flicker.frequency)
  const fire = slowly(filter('lowpass', 540), 'frequency')
  // The two gain modulations can add or subtract .19 + .23 from .68. Even with
  // both sines at their troughs the flame keeps a gain of .26.
  const breath = gain(0.68)
  gust.connect(gain(0.19)).connect(breath.gain)
  flicker.connect(gain(0.23)).connect(breath.gain)
  flicker.connect(gain(230)).connect(fire.frequency)
  wind.connect(filter('highpass', 100)).connect(fire).connect(breath).connect(flame)

  function update(s: FireSound) {
    burning(s.audioFlame > 0)
    set(flame.gain, 0.006 * s.audioFlame)
    set(wood.gain, 0.009 * s.audioTimber)
    set(embers.gain, 0.006 * s.audioEmbers)
    set(gust.frequency, 0.51 * s.audioFireRate)
    set(flicker.frequency, 3.71 * s.audioFireRate)
  }

  function snap(t: number, side: number, timber: boolean, level: number) {
    const src = ctx.createBufferSource()
    src.buffer = noise
    const length = timber ? 0.07 + Math.random() * 0.09 : 0.012 + Math.random() * 0.026
    const attack = timber ? 0.002 : 0.0008
    const envelope = gain(0)
    envelope.gain.setValueAtTime(0, t)
    envelope.gain.linearRampToValueAtTime(level, t + attack)
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + length)
    const hz = timber ? 420 + Math.random() * 430 : 1100 + Math.random() * 1700
    const band = filter('bandpass', hz)
    band.Q.value = timber ? 1.6 : 0.95
    band.frequency.setValueAtTime(hz, t)
    band.frequency.exponentialRampToValueAtTime(hz * 0.51, t + length)
    src
      .connect(band)
      .connect(envelope)
      .connect(pan(side))
      .connect(timber ? wood : embers)
    src.start(t, Math.random() * (noise.duration - length), length)
  }
  let log = 0,
    spark = 0
  function schedule(s: FireSound, now: number, horizon: number) {
    const position = () => ((2 * Math.random() - 1) * s.audioFireWidth) / 100
    log = Math.max(log, now)
    spark = Math.max(spark, now)
    while (s.audioTimber && log < horizon) {
      snap(log, position(), true, 0.47 + 0.53 * Math.random())
      log += (0.45 + 2.1 * Math.random()) / s.audioFireRate
    }
    while (s.audioEmbers && spark < horizon) {
      // One to three sparks share a pan position. Each later spark draws its own
      // spacing from the start. Even the earliest third spark at 38 ms follows the
      // latest possible second at 37 ms.
      const count = 1 + Math.floor(3 * Math.random())
      const side = position()
      for (let i = 0; i < count; i++)
        snap(spark + i * (0.019 + 0.018 * Math.random()), side, false, (0.42 + Math.random()) / (1 + i))
      // For uniform U from 0 to 1, E[U²] = ∫u² du = ⅓. At rate 1 the mean gap
      // between clusters is .09 + .41/3 ≈ .2267 s. Ten simulated hours gave .2264
      // s and 2.00 sparks per cluster.
      spark += (0.09 + 0.41 * Math.random() ** 2) / s.audioFireRate
    }
  }
  return { update, schedule }
}
