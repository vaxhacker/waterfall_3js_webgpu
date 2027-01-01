export function download(blob: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

export type WaveBits = 16 | 24 | 32
export interface WaveOptions {
  /** 16 and 24 are whole numbers. 32 is floating point, which cannot clip. */
  bits?: WaveBits
  /** The level that becomes full scale. Pass the peak to normalize. */
  full?: number
}

/** The highest sample on either side. */
export function peakLevel(buffer: AudioBuffer) {
  let peak = 0
  // One bad sample must not spoil the scale for the entire file.
  for (const side of [0, 1])
    for (const x of buffer.getChannelData(side)) if (Number.isFinite(x)) peak = Math.max(peak, Math.abs(x))
  return peak
}

// Stereo PCM, 16-bit by default. Keep the levels as mixed, clamping peaks to full scale.
export function wave(buffer: AudioBuffer, lead: number, { bits = 16, full = 1 }: WaveOptions = {}) {
  if (full === 0) full = 1
  let clipped = false
  let silent = true
  const float = bits === 32
  const frame = bits / 4
  const bytes = (buffer.length - lead) * frame
  // A floating point file also states its length in frames.
  const head = float ? 58 : 44
  const view = new DataView(new ArrayBuffer(head + bytes))
  function tag(at: number, name: string) {
    for (let i = 0; i < name.length; i++) view.setUint8(at + i, name.charCodeAt(i))
  }
  tag(0, 'RIFF')
  view.setUint32(4, head - 8 + bytes, true)
  tag(8, 'WAVEfmt ')
  view.setUint32(16, float ? 18 : 16, true)
  view.setUint16(20, float ? 3 : 1, true)
  view.setUint16(22, 2, true)
  view.setUint32(24, buffer.sampleRate, true)
  view.setUint32(28, buffer.sampleRate * frame, true)
  view.setUint16(32, frame, true)
  view.setUint16(34, bits, true)
  if (float) {
    tag(38, 'fact')
    view.setUint32(42, 4, true)
    view.setUint32(46, buffer.length - lead, true)
  }
  tag(head - 8, 'data')
  view.setUint32(head - 4, bytes, true)
  const top = 2 ** (bits - 1)
  for (const channel of [0, 1]) {
    const input = buffer.getChannelData(channel).subarray(lead)
    let offset = head + (frame / 2) * channel
    for (const sample of input) {
      const value = Number.isFinite(sample) ? sample / full : 0
      if (float) {
        view.setFloat32(offset, value, true)
        if (silent && Math.fround(value) !== 0) silent = false
      } else {
        if (value > 1 || value < -1) clipped = true
        const level = Math.max(-top, Math.min(top - 1, Math.round(value * top)))
        if (level !== 0) silent = false
        if (bits === 16) view.setInt16(offset, level, true)
        else {
          view.setUint16(offset, level & 0xffff, true)
          view.setInt8(offset + 2, level >> 16)
        }
      }
      offset += frame
    }
  }
  return { blob: new Blob([view], { type: 'audio/wav' }), clipped, silent }
}
