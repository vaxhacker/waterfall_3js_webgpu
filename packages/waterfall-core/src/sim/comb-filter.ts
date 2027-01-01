import type { comb, combChords } from '@waterfallsim/studio/scene/space-design'

type Frame = typeof comb.defaults
/** Fractional-delay resonators. Neither the direct signal nor one voice's
 * output feeds another voice. Normalise the sum when changing chords. */
export function combKernel(rate: number, initial: Frame, chords: typeof combChords) {
  const length = Math.ceil(rate / 27) + 2
  const lines = Array.from({ length: 12 }, () => new Float32Array(length))
  const goals = new Float64Array(12), periods = new Float64Array(12), lows = new Float64Array(12)
  const meter = new Float32Array(1)
  const ease = 1 - Math.exp(-1 / (.012 * rate))
  let cursor = 0, bank = 0, damp = 1, s = initial
  function update(frame: Frame) {
    s = frame
    const chord = chords[Math.round(s.audioCombVoice)] ?? chords[0]
    bank = +(chord.length > 1)
    damp = 1 - (s.audioCombDamp / 100) ** .6 * .95
    for (let j = 0; j < lines.length; j++) {
      // Each chord tone owns two lines. Spread is the total separation in cents, so
      // shift each side by half that amount and divide by 100 for semitones. Convert
      // the resulting MIDI pitch to Hz, then to a period in samples.
      const pitch = s.audioCombPitch + (chord[j >> 1] ?? 0) + (j & 1 ? 1 : -1) * s.audioCombSpread / 200
      goals[j] = Math.max(2, rate / (440 * 2 ** ((pitch - 69) / 12)))
    }
  }
  update(initial)
  periods.set(goals)
  let harmony = bank, ring = s.audioCombRing / 100, mix = s.audioCombMix / 100, pole = damp
  function process(_t: number, left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array) {
    let peak = 0
    for (let i = 0; i < outL.length; i++) {
      harmony += ease * (bank - harmony)
      ring += ease * (s.audioCombRing / 100 - ring)
      mix += ease * (s.audioCombMix / 100 - mix)
      pole += ease * (damp - pole)
      const x = left?.[i] ?? 0, y = right?.[i] ?? x
      let l = 0, r = 0
      for (let j = 0; j < lines.length; j++) {
        const line = lines[j]!
        periods[j] = periods[j]! + ease * (goals[j]! - periods[j]!)
        let at = cursor - periods[j]!
        if (at < 0) at += length
        // At 8 kHz a high chord slews toward the two-sample minimum.
        // At cursor 2 the read can land a few ulps below zero. Adding
        // the whole ring rounds that tiny negative to exactly length.
        // That's sample zero. Reading past the end poisons the pole
        // and every following repeat, even with resonance turned down.
        if (at >= length) at = 0
        const k = Math.floor(at)
        // At A4 and 48 kHz the period is 48000/440 = 109 + 1/11 samples. A small
        // impulse splits 10 to 1 over samples 109 and 110. With damping off the
        // second trip gives 100 to 20 to 1 at 218–220. Both routes through 219
        // contribute.
        const tap = line[k]! + (at - k) * (line[k + 1 === length ? 0 : k + 1]! - line[k]!)
        lows[j] = lows[j]! + pole * (tap - lows[j]!)
        const v = (j & 1 ? y : x) + ring * lows[j]!
        line[cursor] = Math.abs(v) <= .7 ? v : Math.sign(v) * (.7 + .3 * Math.tanh((Math.abs(v) - .7) / .3))
        if (j & 1) r += j < 2 ? tap : harmony * tap
        else l += j < 2 ? tap : harmony * tap
      }
      // Per ear the first line stays at unity and the other five fade in together.
      // Divide by the sum of those gains even partway through the fade.
      const scale = 1 / (1 + 5 * harmony)
      outL[i] = x + mix * (scale * l - x)
      outR[i] = y + mix * (scale * r - y)
      peak = Math.max(peak, Math.abs(l) * scale, Math.abs(r) * scale)
      if (++cursor === length) cursor = 0
    }
    meter[0] = Math.max(peak, meter[0]! * .97)
  }
  return { process, update, meter }
}
