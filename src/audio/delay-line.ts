/** One ring, two ways to read it. A flanger needs fractional delay motion.
 * Echo edits need stationary heads to preserve pitch. Crossfade those heads,
 * accepting the latest requested time each time a transition completes. */
export function delayLine(frames: number, fade: number) {
  const size = Math.ceil(frames) + 2
  const line = new Float32Array(size)
  let head = 0, from = 0, to = 0, left = 0
  function read(delay: number) {
    const p = head - Math.min(frames, Math.max(1, delay)), i = Math.floor(p)
    const a = i < 0 ? i + size : i, b = a + 1 === size ? 0 : a + 1
    return line[a]! + (line[b]! - line[a]!) * (p - i)
  }
  function tap(delay: number) {
    if (!from) from = to = delay
    if (!left && to !== delay) {
      to = delay
      left = fade
    }
    const b = read(to)
    if (!left) return b
    const v = b + (read(from) - b) * left / fade
    if (!--left) from = to
    return v
  }
  function push(x: number) {
    line[head] = x
    if (++head === size) head = 0
  }
  function clear() {
    line.fill(0)
    head = from = to = left = 0
  }
  return { read, tap, push, clear }
}
