// Offline model for an integer grid. No host, clock or device state.
function requireIndex(n, limit, name) {
  if (!Number.isSafeInteger(n) || n < 1 || n > limit) throw new RangeError(name)
}

function sample(value) {
  if (!Number.isFinite(value)) throw new RangeError('nonfinite sample')
  return value
}

// Each entry is a one-based source slot. Negate to read backwards, use zero for mute.
export function reorder(input, order) {
  const size = input.length / order.length
  requireIndex(size, input.length, 'frames per slot')
  const output = new Float64Array(input.length)
  for (const [to, id] of order.entries()) {
    if (id === 0) continue
    if (!Number.isSafeInteger(id)) throw new RangeError('source slot')
    requireIndex(Math.abs(id), order.length, 'source slot')
    const start = (Math.abs(id) - 1) * size
    for (let i = 0; i < size; i++) output[to * size + i] = sample(input[start + (id > 0 ? i : size - i - 1)])
  }
  return output
}

// Stationary state only. Keep numeric row direction separate from visible orientation.
export function balance(row, rows, low = -50, high = 50) {
  requireIndex(rows, 21, 'pan rows')
  if (rows < 2) throw new RangeError('pan rows')
  requireIndex(row, rows, 'pan row')
  if (![low, high].every(n => Number.isFinite(n) && Math.abs(n) <= 50)) throw new RangeError('pan range')
  const position = high + (low - high) * (row - 1) / (rows - 1)
  const angle = Math.PI * (50 + position) / 200
  return [Math.SQRT2 * Math.cos(angle), Math.SQRT2 * Math.sin(angle)]
}

// Sources are two already shuffled channels. The capture precedes a boundary by
// one cycle minus one step. A direct step skips both that delay and the window.
export function playStep(channels, { at, steps, frames, repeats, smooth = 10, pan = [1, 1] }) {
  requireIndex(steps, 32, 'steps')
  requireIndex(repeats, 32, 'repeats')
  if (!Number.isSafeInteger(at) || at < 0 || !Number.isSafeInteger(frames) || frames < 1)
    throw new RangeError('step frames')
  if (pan?.length !== 2 || !Number.isFinite(pan[0]) || !Number.isFinite(pan[1]))
    throw new RangeError('stereo gains')
  const length = frames / repeats
  requireIndex(length, frames, 'integer fragment length')
  if (!Number.isFinite(smooth) || smooth < 0 || smooth > 100) throw new RangeError('repeat smoothing')
  const start = repeats === 1 ? at : at - (steps - 1) * frames - length
  const hasHistory = x => Number.isSafeInteger(x?.length) && start + length <= x.length
  if (!Array.isArray(channels) || channels.length !== 2 || start < 0 ||
    !hasHistory(channels[0]) || !hasHistory(channels[1])) throw new RangeError('stereo history')
  const edge = length * Math.max(2, smooth) / 200
  return channels.map((x, side) => Float64Array.from({ length: frames }, (_, i) => {
    const offset = i % length
    const weight = repeats === 1 ? 1 : Math.min(1, offset / edge, (length - offset) / edge)
    return sample(sample(x[start + offset]) * weight * pan[side])
  }))
}
