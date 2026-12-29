import type { Sankyoku } from '@waterfallsim/studio/scene/sankyoku-design'

// Breath, upper partials and pitch respond to the same head motion.
// Keep this at control rate, prepared only when a flute note is struck.
export function flutePhrase(
  life: number, hz: number, string: number, velocity: number, touch: number,
  settings: Pick<Sankyoku, 'audioSankyokuYuri' | 'audioSankyokuAir'>,
) {
  const tau = 2 * Math.PI
  // count is the number of intervals. Including both endpoints gives 73 knots over
  // a second, or 11 over an 80 ms breath where the minimum takes over.
  const count = Math.max(10, Math.ceil(life * 72))
  const pitch = new Float32Array(count + 1)
  const tone = new Float32Array(count + 1)
  const colour = new Float32Array(count + 1)
  const air = new Float32Array(count + 1)
  const finger = Math.sin(1.52 * string + 0.48)
  const rate = 5.05 + 0.54 * finger + 0.44 * touch
  // Doubling from 640 to 1280 Hz changes the denominator from 2 to 9. For the same
  // fingering and gesture the upper layer then has 2/9 of its previous gain.
  const shade = (0.88 - 0.49 * finger) / (1 + (hz / 640) ** 3)
  const vibrato = settings.audioSankyokuYuri / 100
  const breath = settings.audioSankyokuAir / 100
  // Half the dial gives .5 × (.55 + .45 × .5) = .3875 of full motion. Subtracting
  // the zero-vibrato curve isolates this ratio from the pitch dip.
  const depth = vibrato * (0.55 + 0.45 * vibrato)
  const onset = Math.min(life * 0.27, 0.154 - 0.068 * velocity + 0.02 * touch)
  const release = Math.min(0.39, life * 0.25)
  for (let i = 0; i <= count; i++) {
    const t = i / count, age = t * life
    const start = Math.min(1, age / onset)
    const end = Math.min(1, (life - age) / release)
    const pressure = 0.71 + 0.27 * Math.sin(Math.PI * t) + 0.082 * Math.sin(tau * (t + 0.27 * finger))
    const phase = tau * rate * age + 0.54 * Math.sin(tau * 0.63 * age) + finger
    // The motion fades in from 75 to 405 ms. A short note can finish before it
    // ever reaches the dialled depth.
    const head = Math.sin(phase) * depth * Math.min(1, Math.max(0, (age - 0.075) / 0.33))
    // The pitch settles out of a shaded attack. Leave a slight drift in the
    // sustained note and let it shade down as the pitched core disappears.
    pitch[i] = -(48 + 39 * velocity + 15 * touch) * Math.exp(-2.3 * age / onset)
      + 51 * head + 4 * Math.sin(tau * 1.62 * age + finger) - 59 * (1 - end) ** 2
    const body = start ** 1.7 * end ** 1.36 * pressure
    tone[i] = body * (1 + 0.28 * head)
    colour[i] = body * shade * Math.max(0, 0.22 + 0.48 * Math.sin(Math.PI * t)
      + 0.31 * Math.sin(tau * 1.36 * age + finger) + 0.82 * head)
    // The jet arrives first and trails the disappearing tone.
    air[i] = breath * Math.min(1, start * 6) * Math.min(1, end * 3.5)
      * (0.63 + 0.55 * (1 - start) + 0.35 * (1 - end) - 0.18 * head)
  }
  return { pitch, tone, colour, air }
}
