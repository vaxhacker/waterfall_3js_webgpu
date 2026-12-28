/** A fixed reference reel makes negative relative time causal. The
 * moving reel travels from zero to twice the reference delay. Both read
 * the same recorded tape, so at the center inverse polarity nulls exactly.
 * One motor feeds both ears, preserving the stereo image on a throw. */
export function tapeFlange(rate: number) {
  const glide = -Math.expm1(-1 / (.009 * rate))
  let mode = 0, side = 0, position = 0, target = 0, step = 0
  let range = 0, wanted = 0, running = false, direction = 1, polarity = 1
  let fade = 0, first = true
  function set(kind: number, pressure: number, ms: number, duration: number, invert: number, trigger: number) {
    const next = Math.round(kind || 0), edge = +(trigger >= .5)
    wanted = rate * (ms || 5) / 1000
    target = (pressure || 0) / 100
    step = 2 / (rate * (duration || 2))
    if (first || mode !== next) {
      range = wanted
      position = next === 2 ? -1 : target
      direction = 1
      running = false
      if (first) fade = +(next > 0)
    } else if (next === 2 && edge !== side) {
      if (running) direction = -direction
      else direction = position > 0 ? -1 : 1
      running = true
    }
    mode = next
    side = edge
    polarity = invert >= .5 ? -1 : 1
    first = false
  }
  function advance(data: Float64Array, at: number) {
    range += glide * (wanted - range)
    fade = Math.min(1, Math.max(0, fade + (mode ? 1 : -1) / (.008 * rate)))
    if (mode === 1) position += glide * (target - position)
    if (running) {
      position += direction * step
      if (Math.abs(position) >= 1) { position = direction; running = false }
    }
    // No second signal between triggered sweeps. Fade the copy as it
    // approaches either end to keep retriggering free from gain jumps.
    const blend = mode === 1 ? 1 : Math.min(1, (1 - Math.abs(position)) * 4)
    data[at] = range * fade
    data[at + 1] = range * fade * (1 + position)
    data[at + 2] = fade * blend * polarity
  }
  return { set, advance, get active() { return !!(mode || fade) } }
}
