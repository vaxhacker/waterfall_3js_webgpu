import type { HoleFrame } from '@waterfallsim/studio/scene/blkhole-design'

/** Two decorrelated all-pass cascades feed a stereo reflection pattern.
 * Negative Gravity distributes most energy near the far end of the
 * pattern, creating a rising envelope without reversing the recording.
 * This whole factory also runs unchanged in the AudioWorklet. */
export function createAttack(rate: number, initial: HoleFrame) {
  // Pack twenty odd delay lengths into a single circular buffer.
  // In each stage, the cell we just read can be overwritten by the
  // following stage. Run the stages in order, once per frame.
  const delays = [
    19, 43, 67, 103, 151, 23, 37, 71, 107, 149,
    229, 359, 503, 769, 1039, 239, 337, 521, 743, 1061,
  ]
  const gain = [
    .65, -.63, .61, .57, -.58, -.64, .66, -.62, .58, -.57,
    -.59, .60, -.56, .51, -.54, .60, -.58, .57, .55, -.52,
  ]
  const edge = new Int32Array(delays.length + 1)
  for (let i = 0; i < delays.length; i++) {
    // The edges accumulate delays. Each pair of adjacent edges bounds the history
    // of one stage. OR with 1 leaves odd frame counts alone and extends an even
    // delay by a single frame.
    edge[i + 1] = edge[i]! + (Math.round(delays[i]! * rate / 48000) | 1)
  }
  const tape = new Float32Array(2 ** Math.ceil(Math.log2(edge[delays.length]! + 1)))
  const wrap = tape.length - 1

  function diffuse(start: number, x: number) {
    let write = (cursor - edge[start]!) & wrap
    for (let i = start; i < start + 5; i++) {
      const read = (cursor - edge[i + 1]!) & wrap
      const value = tape[read]! - x * gain[i]!
      const v = x + value * gain[i]!
      tape[write] = Math.abs(v) < 1e-22 ? 0 : v
      write = read
      x = value
    }
    return x
  }
  // Four unequal delay splits produce sixteen arrival times. Their
  // signed stereo sums are complementary, so spreading the onset does
  // not impose a comb response on sustained notes.
  // Each bit selects one fraction. Complementary bit patterns add to the full span
  // before rounding. Since .512 exceeds the other three together, bit 3 selects
  // the later half.
  const splits = [.059, .147, .282, .512]
  const length = 2 ** Math.ceil(Math.log2(rate * 2 + 1)), mask = length - 1
  const left = new Float32Array(length), right = new Float32Array(length)
  const signs = [1, 1, 1, -1, 1, 1, -1, 1, 1, 1, 1, -1, -1, -1, 1, -1]
  const bank = () => ({ offset: new Int32Array(16), gain: new Float64Array(16) })
  const pending = bank()
  let now = bank(), old = bank()
  let cursor = 0, blend = 1, lastSize = -1, lastGravity = -2, dirty = false
  const fade = 1 / (.085 * rate)
  const pair = new Float64Array(2)

  function update(s: HoleFrame) {
    const g = s.audioHoleGravity / 100
    const locked = s.audioHoleInfinite >= .5 || s.audioHoleHold >= .5
    const size = locked && lastSize >= 0 ? lastSize : s.audioHoleSize
    if (size === lastSize && g === lastGravity) return
    lastGravity = g
    lastSize = size
    const seconds = (.7 + .005 * size) *
      (.012 + (g < 0 ? -.17 * g + 1.41 * g * g : .085 * g + .125 * g * g))
    const bias = Math.min(1, Math.max(0, -g * 3))
    let energy = 0
    for (let i = 0; i < 16; ++i) {
      let offset = 0
      for (let k = 0; k < 4; k++) {
        if (i & (1 << k)) offset += Math.round(rate * seconds * splits[k]!)
      }
      const t = Math.min(1, offset / (rate * seconds))
      // At Size 60 and Gravity −100 the last tap is 1.592 s out. It has 50 times
      // the amplitude of the first. At 48 kHz the back eight then hold 96.3% of
      // the squared tap gains, before mixing delayed samples.
      const level = 1 + (.98 * t ** (1.5 - .55 * g) - .98) * bias
      energy += level * level
      pending.gain[i] = level * signs[i]!
      pending.offset[i] = offset
    }
    const norm = 1 / Math.sqrt(energy)
    for (let i = 0; i < 16; ++i) pending.gain[i] = pending.gain[i]! * norm
    dirty = true
  }

  // Retune by fading two fixed patterns. Fast parameter motion only
  // replaces the pending pattern, never an in-progress crossfade.
  function begin() {
    if (!dirty || blend < 1) return
    const a = old
    old = now
    now = a
    now.offset.set(pending.offset)
    now.gain.set(pending.gain)
    dirty = false
    blend = 0
  }
  update(initial)
  begin()
  blend = 1

  function accumulate(bank: typeof pending, start: number) {
    let sum = 0
    for (let i = start; i < start + 8; i += 2) {
      sum += left[(cursor - bank.offset[i]!) & mask]! * bank.gain[i]!
      sum += right[(cursor - bank.offset[i + 1]!) & mask]! * bank.gain[i + 1]!
    }
    return sum
  }

  function sample(l: number, r: number) {
    const a = diffuse(0, l), b = diffuse(5, r)
    // cos 30° = √3/2 and sin 30° = ½. Rotate the two signals before assigning
    // alternate taps. The cross terms cancel in left² + right².
    left[cursor] = .8660254037844386 * a + .5 * b
    right[cursor] = .8660254037844386 * b - .5 * a
    let front = accumulate(now, 0), back = accumulate(now, 8)
    if (blend < 1) {
      const oldFront = accumulate(old, 0), oldBack = accumulate(old, 8)
      front = oldFront + blend * (front - oldFront)
      back = oldBack + blend * (back - oldBack)
      blend += fade
    }
    // The same front group reaches both ears and the back group changes sign.
    // Adding the channels at this point would remove the entire back group. Each
    // final diffuser moves that energy to different times.
    const x = front + back, y = front - back
    pair[0] = diffuse(10, x)
    pair[1] = diffuse(15, y)
    cursor = (cursor + 1) & mask
    return pair
  }
  return { update, begin, sample }
}
