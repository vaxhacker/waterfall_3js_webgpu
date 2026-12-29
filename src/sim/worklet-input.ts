/** Each worklet owns one of these per ear. Even one bad upstream sample
 * can circulate in a delay, or stick in a meter, after its source is gone.
 * Keep all good samples, including the other ear and peaks beyond unity.
 * Return the engine's buffer on the usual path. Never edit a shared input.
 * This function travels to the audio thread as text, so keep it self-contained. */
export function workletInput() {
  // Allow 240 dB above full scale. A finite sample near the very end
  // of Float32's range can turn into Infinity as soon as a filter adds
  // gain. Leave room for those intermediates and for their squares.
  const limit = 1e12
  let repair = new Float32Array(128)
  return (input: Float32Array) => {
    for (let i = 0; i < input.length; i++) {
      if (Math.abs(input[i]!) <= limit) continue
      if (repair.length !== input.length) repair = new Float32Array(input.length)
      repair.set(input)
      for (; i < repair.length; i++) {
        const x = repair[i]!
        repair[i] = Number.isFinite(x) ? Math.max(-limit, Math.min(limit, x)) : 0
      }
      return repair
    }
    return input
  }
}
