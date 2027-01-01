import type { TapeFrame } from '@waterfallsim/studio/audio/tape-frame'
import type { tapeCompander } from '@waterfallsim/studio/audio/tape-compander'

/** The switches of the service page that change the circuit at once. */
export type TapeChoice = Pick<TapeFrame, 'Encode' | 'Decode' | 'RecEQ' | 'ReproEQ'>

/** One track of the service electronics, always at the nonlinear sample
 * rate. No simulation imports, timers or message passing in this factory.
 * Filters are tuned at block boundaries. The only per-sample history is
 * owned by this channel, including both compander detectors. */
export function tapeElectronics(rate: number, codec: typeof tapeCompander) {
  const encoder = codec(rate), decoder = codec(rate)
  const db = (d: number) => 10 ** (d / 20)
  const pole = (hz: number) => -Math.expm1(-2 * Math.PI * hz / rate)
  const follow = pole(22)
  // A first-order shelf with DC gain one and treble gain H. Bilinear
  // substitution gives a one-state filter with an exact digital inverse.
  // Swapping numerator and denominator realizes the replay side, even
  // when the user chooses to match a standard at a low sample rate.
  function shelf() {
    let a = 1, b = 0, c = 0, x1 = 0, y1 = 0
    function tune(hz: number, h: number, inverse: boolean, low = false) {
      const k = Math.tan(Math.PI * Math.min(.45, hz / rate))
      const u = low ? k * h : k, v = low ? 1 : h
      const divisor = inverse ? u + v : 1 + k
      a = (inverse ? 1 + k : u + v) / divisor
      b = (inverse ? k - 1 : u - v) / divisor
      c = (inverse ? u - v : k - 1) / divisor
    }
    function tick(x: number) {
      y1 = a * x + b * x1 - c * y1
      x1 = x
      return y1
    }
    return { tune, tick, clear() { x1 = y1 = 0 } }
  }
  function equalizer(inverse: boolean) {
    const bass = shelf(), treble = shelf(), boost = shelf()
    function tune(model: number, emphasis: number) {
      // 70, 35, 50 and 17.5 µs. The 3180 µs NAB bass rise is
      // deliberately bounded below 10 Hz to keep feedback loops stable.
      // A common ultrasonic pole limits the differentiating shelf.
      const us = model === 2 ? 70 : model === 3 ? 35 : model === 4 ? 50 : model === 5 ? 17.5 : 0
      bass.tune(10, model === 4 ? 5.005 : 1, inverse, true)
      treble.tune(19000, us ? 2 * Math.PI * 19000 * us * 1e-6 : 1, inverse)
      boost.tune(3300, db(emphasis), inverse)
    }
    function tick(x: number) { return boost.tick(treble.tick(bass.tick(x))) }
    function clear() { bass.clear(); treble.clear(); boost.clear() }
    return { tune, tick, clear }
  }
  const write = equalizer(false), read = equalizer(true), biasShelf = shelf()
  let enc = 0, dec = 0, ref = .126, level = 1, gain = 1, ceiling = 0
  let aperture = 1, gap = 0, depth = 0, attenuation = 1, first = true
  let prevRec = -1, prevPlay = -1, prevBoost = -1, boost = 0
  // Use just the electronics slice. A smaller host can use this stage
  // without constructing a complete transport, frame or stereo deck.
  type Controls = Pick<TapeFrame, 'Encode' | 'Decode' | 'Record' | 'Reference' | 'Headroom' |
    'RecEQ' | 'ReproEQ' | 'Emphasis' | 'WriteGap' | 'Flux' | 'Saturation'>
  /** `choice` has the switches in use. A deck that is fading to another one keeps the last. */
  function tune(s: Controls, ips: number, bias: number, choice: TapeChoice = s) {
    enc = Math.round(choice.Encode || 0)
    dec = Math.round(choice.Decode || 0)
    if (dec === 6) dec = enc
    level = db(s.Record || 0)
    // The equalizer takes a new emphasis over in steps of a tenth for each block of 128 frames,
    // 27 ms at 48 kHz, down to the last hundredth of a dB.
    const wanted = (s.Emphasis || 0) - boost
    boost += first || Math.abs(wanted) < .01 ? wanted : .1 * wanted
    if (first) { first = false; gain = level }
    ref = db(s.Reference ?? -18)
    ceiling = s.Headroom > 0 ? Math.SQRT2 * ref * db(s.Headroom) : 0
    const rec = Math.round(choice.RecEQ || 0), play = Math.round(choice.ReproEQ || 0) || rec
    if (rec !== prevRec || play !== prevPlay || boost !== prevBoost) {
      write.tune(rec, boost)
      read.tune(play, boost)
      prevRec = rec
      prevPlay = play
      prevBoost = boost
    }
    // Approximate the effective writing zone at the trailing edge by
    // a quarter of the physical gap. Shorter wavelengths lose more.
    aperture = pole(.443 * ips * 25400 / (.25 * (s.WriteGap || 7)))
    // Fit in units of a 320 nWb/m reference sine, independent of the
    // digital reference. Bias zero is the recommended setting. Its
    // low-level 10 kHz maximum is half a dial turn below that point.
    const u = Math.max(-1, Math.min(1, Math.log2(ips / 15)))
    const drop = 3 - u * (u < 0 ? 3.5 : 1.5)
    const delta = drop * (1 - (1 + 2 * bias) ** 2)
    biasShelf.tune(3800, db(Math.max(-40, delta * 1.13)), false)
    attenuation = db(-.35 * bias * bias)
    depth = (s.Flux || 320) / (320 * ref * Math.SQRT2) * s.Saturation / 50 * db(-u * (u < 0 ? 2.5 : .5))
  }
  function limit(x: number) {
    if (!ceiling) return x
    return ceiling * Math.tanh(x / ceiling)
  }
  function input(x: number) {
    gain += follow * (level - gain)
    return encoder.tick(x * gain, enc, ref, false)
  }
  function record(x: number, physical: boolean) {
    const field = write.tick(limit(x))
    if (!physical) return field
    gap += aperture * (field - gap)
    return gap
  }
  // The reference is an empirical odd transfer fitted to recording
  // levels. The cubic term sets low-level H3. The higher order knee
  // controls overload independently. No ultrasonic oscillator is needed.
  function reference(x: number) {
    const z = x * depth, q = z * z
    return biasShelf.tick(attenuation * x / Math.sqrt(Math.sqrt(1 + q * (.0183 + q * (.000307 + .00039 / (1 + .02 * q))))))
  }
  function playback(x: number) { return read.tick(x) }
  function output(x: number) { return decoder.tick(limit(x), dec, ref, true) }
  function clear() {
    encoder.clear(); decoder.clear(); write.clear(); read.clear(); biasShelf.clear()
    gap = 0
    first = true
  }
  /** Joins a signal that went past this stage so far, at the gain of a wire. */
  function enter() {
    clear()
    first = false
    gain = 1
    boost = 0
  }
  return {
    tune, input, record, reference, playback, output, clear, enter,
    /** The record gain or the emphasis is still on its way back to that of a wire, by more than −120 dB. */
    get moving() { return Math.abs(gain - 1) > 1e-6 || boost > 0 },
  }
}
