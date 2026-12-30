import { floatWaveBlock, floatWaveHeader } from '@waterfallsim/studio/audio/float-wave'
import { createPcmMaster, type PcmSettings } from '@waterfallsim/studio/audio/pcm-master'

export type TakeBlock = { left: Float32Array, right: Float32Array, at: number }
export type AudioFormat =
  | { format: 'float' }
  | { format: 'pcm', settings: PcmSettings }
  | { format: 'mp3', kbps: 128 | 192 | 256 | 320 }

const db = (x: number) => x > 0 ? (20 * Math.log10(x)).toFixed(2) : '−∞'

/** Each encoder starts from the unmodified take, even on repeat exports. */
export async function encodeTake(rate: number, blocks: readonly TakeBlock[], format: AudioFormat,
  signal: AbortSignal, progress: (fraction: number) => void) {
  signal.throwIfAborted()
  let frames = 0
  for (const { left, right, at } of blocks) {
    if (!Number.isInteger(at) || at < 0 || at > Math.min(left.length, right.length))
      throw RangeError('Invalid capture block')
    frames += at
  }
  if (!frames) throw Error('The take is empty.')
  if (format.format === 'mp3') {
    const { encodeMp3 } = await import('@waterfallsim/studio/scene/mp3-export').catch(cause => {
      signal.throwIfAborted()
      throw Error('Could not load the MP3 encoder. Your take is still available for WAV export.', { cause })
    })
    signal.throwIfAborted()
    return encodeMp3(rate, blocks, frames, format.kbps, signal, progress)
  }
  const pcm = format.format === 'pcm' ? createPcmMaster(rate, format.settings) : undefined
  const parts: BlobPart[] = []
  let peak = 0, deadline = performance.now() + 12
  for (const [i, block] of blocks.entries()) {
    signal.throwIfAborted()
    const l = block.left.subarray(0, block.at), r = block.right.subarray(0, block.at)
    if (pcm) parts.push(pcm.write(l, r))
    else {
      const value = floatWaveBlock(l, r)
      peak = Math.max(peak, value.peak)
      parts.push(value.bytes)
    }
    if (performance.now() >= deadline) {
      progress(i / blocks.length)
      await new Promise(resolve => setTimeout(resolve, 0))
      deadline = performance.now() + 12
    }
  }
  signal.throwIfAborted()
  const header = pcm ? pcm.finish() : floatWaveHeader(rate, frames)
  const file = new Blob([header, ...parts], { type: 'audio/wav' })
  const summary = pcm && format.format === 'pcm'
    ? `${format.settings.bits} bit · ${rate} Hz · ${db(pcm.meter.truePeak)} dBTP est. · ${pcm.meter.clipped} clipped · ${pcm.meter.invalid} invalid`
    : `32-bit float · ${rate} Hz · ${db(peak)} dBFS`
  progress(1)
  return { file, summary }
}
