// Preserve the stereo master exactly at its native rate. IEEE float WAV
// can retain headroom beyond full scale that an integer file would lose.
export function floatWaveHeader(rate: number, frames: number) {
  if (!Number.isInteger(rate) || rate < 8000 || rate > 384000 || !Number.isInteger(frames) ||
    frames < 1 || frames * 8 > 0xffffffff - 50) throw RangeError('Invalid float WAV dimensions')
  const h = new Uint8Array(58), v = new DataView(h.buffer)
  const tag = (i: number, name: string) => h.set(new TextEncoder().encode(name), i)
  tag(0, 'RIFF')
  v.setUint32(4, frames * 8 + 50, true)
  tag(8, 'WAVEfmt ')
  v.setUint32(16, 18, true)
  v.setUint16(20, 3, true)
  v.setUint16(22, 2, true)
  v.setUint32(24, rate, true)
  v.setUint32(28, rate * 8, true)
  v.setUint16(32, 8, true)
  v.setUint16(34, 32, true)
  tag(38, 'fact')
  v.setUint32(42, 4, true)
  v.setUint32(46, frames, true)
  tag(50, 'data')
  v.setUint32(54, frames * 8, true)
  return h
}

export function floatWaveBlock(left: Float32Array, right: Float32Array) {
  if (left.length !== right.length) throw RangeError('Unequal channel lengths')
  const bytes = new Uint8Array(left.length * 8), view = new DataView(bytes.buffer)
  let peak = 0
  for (let i = 0; i < left.length; i++) {
    const l = left[i]!, r = right[i]!
    view.setFloat32(i * 8, l, true)
    view.setFloat32(i * 8 + 4, r, true)
    peak = Math.max(peak, Math.abs(l), Math.abs(r))
  }
  if (!Number.isFinite(peak)) throw Error('The recorded signal contains invalid samples.')
  return { bytes, peak }
}
