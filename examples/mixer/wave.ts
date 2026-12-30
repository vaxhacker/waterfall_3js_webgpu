export function download(blob: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

// Stereo 16-bit PCM. Keep the levels as mixed, clamping peaks to full scale.
export function wave(buffer: AudioBuffer, lead: number) {
  let clipped = false
  const bytes = (buffer.length - lead) * 4
  const view = new DataView(new ArrayBuffer(44 + bytes))
  function tag(at: number, name: string) {
    for (let i = 0; i < name.length; i++) view.setUint8(at + i, name.charCodeAt(i))
  }
  tag(0, 'RIFF')
  view.setUint32(4, 36 + bytes, true)
  tag(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 2, true)
  view.setUint32(24, buffer.sampleRate, true)
  view.setUint32(28, buffer.sampleRate * 4, true)
  view.setUint16(32, 4, true)
  view.setUint16(34, 16, true)
  tag(36, 'data')
  view.setUint32(40, bytes, true)
  for (const channel of [0, 1]) {
    const input = buffer.getChannelData(channel).subarray(lead)
    let offset = 44 + 2 * channel
    for (const value of input) {
      if (value > 1 || value < -1) clipped = true
      view.setInt16(offset, Math.max(-32768, Math.min(32767, Math.round(value * 32768))), true)
      offset += 4
    }
  }
  return { blob: new Blob([view], { type: 'audio/wav' }), clipped }
}
