// esbuild ships the original module as text in both the site and the
// single-file edition. Instantiate it only on an explicit MP3 request.
import lameSource from '@breezystack/lamejs' with { type: 'text' }
import type { TakeBlock } from '@waterfallsim/studio/scene/audio-export'

type Encoder = typeof import('@breezystack/lamejs').Mp3Encoder

// This function is serialized into its own module worker. Keep the
// encoder and conversion buffers off the playback and UI threads.
function mp3Worker(Mp3Encoder: Encoder) {
  let encoder: InstanceType<Encoder>, clipped = 0
  const parts: BlobPart[] = []
  const sample = (x: number) => {
    if (!Number.isFinite(x)) throw Error('Invalid audio sample')
    if (x > 1 || x < -1) clipped++
    return Math.max(-32768, Math.min(32767, Math.round(x * 32768)))
  }
  self.onmessage = ({ data }) => {
    if (data.rate) encoder = new Mp3Encoder(2, data.rate, data.kbps)
    for (const { at, left, right } of data.blocks as TakeBlock[]) {
      const l = new Int16Array(at), r = new Int16Array(at)
      for (let i = 0; i < at; i++) {
        l[i] = sample(left[i]!)
        r[i] = sample(right[i]!)
      }
      parts.push(new Uint8Array(encoder.encodeBuffer(l, r)))
    }
    if (!data.last) return self.postMessage({ more: true })
    parts.push(new Uint8Array(encoder.flush()))
    self.postMessage({ file: new Blob(parts, { type: 'audio/mpeg' }), clipped })
  }
}

// MPEG-1 stereo at the requested bit rate. Only the MP3 branch converts
// unsupported rates. Never overwrite or transfer away the original take.
async function mp3Rate(rate: number, blocks: readonly TakeBlock[], frames: number) {
  if ([32000, 44100, 48000].includes(rate)) return { rate, blocks }
  const target = rate % 44100 === 0 ? 44100 : 48000
  const ctx = new OfflineAudioContext(2, Math.ceil(frames * target / rate), target)
  const input = ctx.createBuffer(2, frames, rate)
  const l = input.getChannelData(0), r = input.getChannelData(1)
  let offset = 0
  for (const { left, right, at } of blocks) {
    l.set(left.subarray(0, at), offset)
    r.set(right.subarray(0, at), offset)
    offset += at
  }
  const src = ctx.createBufferSource()
  src.buffer = input
  src.connect(ctx.destination)
  src.start()
  const pcm = await ctx.startRendering()
  const output: TakeBlock[] = []
  for (let i = 0; i < pcm.length; i += 4096) {
    // Slice to keep every worker message bounded even at high sample rates.
    const left = pcm.getChannelData(0).slice(i, i + 4096)
    output.push({ left, right: pcm.getChannelData(1).slice(i, i + 4096), at: left.length })
  }
  return { rate: target, blocks: output }
}

export async function encodeMp3(sourceRate: number, take: readonly TakeBlock[], frames: number, kbps: number,
  signal: AbortSignal, progress: (fraction: number) => void) {
  const { rate, blocks } = await mp3Rate(sourceRate, take, frames)
  signal.throwIfAborted()
  // A file: preview has an opaque origin. A module worker there cannot
  // import a second blob: URL. Keep the library inside the worker script.
  const module = 'data:text/javascript;charset=utf-8,' + encodeURIComponent(String(lameSource))
  const source = `import(${JSON.stringify(module)}).then(({ Mp3Encoder }) => {
    (${mp3Worker.toString()})(Mp3Encoder)
    self.postMessage({ ready: true })
  }).catch(() => self.postMessage({ failed: true }))`
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
  let worker: Worker | undefined
  const stop = () => worker?.terminate()
  try {
    const task = new Worker(url)
    worker = task
    const completion = new Promise<{ file: Blob, clipped: number }>((resolve, reject) => {
      let sent = 0
      function next() {
        const end = Math.min(blocks.length, sent + 8)
        task.postMessage({ rate: sent ? 0 : rate, kbps, blocks: blocks.slice(sent, end), last: end === blocks.length })
        sent = end
      }
      const fail = () => reject(Error('MP3 encoding failed. Your take is still available for WAV export.'))
      task.onerror = fail
      task.onmessageerror = fail
      task.onmessage = ({ data }) => {
        if (data.ready) next()
        else if (data.more) {
          progress(sent / blocks.length)
          next()
        } else if (data.file?.size) resolve(data)
        else fail()
      }
      signal.addEventListener('abort', () => reject(signal.reason), { once: true })
    })
    const { file, clipped } = await completion
    progress(1)
    return { file, summary: `MP3 · ${kbps} kbps · ${rate} Hz · ${clipped} input samples clipped` }
  } finally {
    stop()
    URL.revokeObjectURL(url)
  }
}
