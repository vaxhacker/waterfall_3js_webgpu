import { opusClockRate, opusFrameUs, type ReplayBuffer, type ReplayClock, replaySeconds } from '@waterfallsim/studio/scene/replay'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'

// Chrome exposes this on Window for generated audio tracks. Other browsers
// expose it only in workers or only for video. Keep VP8 available in both cases.
type AudioProcessor = new (options: { track: MediaStreamTrack; maxBufferSize: number }) => {
  readonly readable: ReadableStream<AudioData>
}

export interface ReplayOpus {
  head: Uint8Array<ArrayBuffer>
  packets: EncodedAudioChunk[]
}

/** One fixed stereo ring. Leave room beyond the six-second video window for
 * the next held frame (one second), an input block and device-clock jitter.
 * Missing input is silence. Never stretch the surrounding samples to fit. */
export class ReplaySamples {
  private readonly frames: number
  private readonly samples: Int16Array<ArrayBuffer>
  // AudioData.copyTo reads its options synchronously. Reuse them on every
  // 10 ms packet, updating the frame range when the ring wraps.
  private readonly copyOptions = { format: 's16' as const, planeIndex: 0, frameOffset: 0, frameCount: 0 }
  private end = 0

  constructor(readonly rate: number) {
    // At 48 kHz the 7.25 s ring holds 348,000 stereo frames. Two signed 16-bit
    // samples per frame reserve 1,392,000 bytes of ReplayBuffer's 12 MiB.
    this.frames = Math.ceil(rate * (replaySeconds + 1.25))
    this.samples = new Int16Array(this.frames * 2)
  }
  get bytes() {
    return this.samples.byteLength
  }
  // Copy an incoming packet into the ring, read a clip into its output,
  // or clear a dropped interval when neither was supplied.
  private transfer(start: number, end: number, data?: AudioData | Int16Array, origin = start) {
    for (let at = start; at < end;) {
      // start, end and origin count stereo frames on the clip timeline. Only the
      // storage index wraps. Multiply by two at the array boundary for interleaved left
      // and right samples.
      const index = at % this.frames
      const count = Math.min(end - at, this.frames - index)
      const part = this.samples.subarray(index * 2, (index + count) * 2)
      if (data instanceof Int16Array) data.set(part, (at - origin) * 2)
      else if (data) {
        this.copyOptions.frameOffset = at - origin
        this.copyOptions.frameCount = count
        data.copyTo(part, this.copyOptions)
      } else part.fill(0)
      at += count
    }
  }
  push(timestamp: number, data: AudioData) {
    if (data.numberOfChannels !== 2 || data.sampleRate !== this.rate || data.numberOfFrames > this.rate / 8)
      throw Error('Unexpected replay audio format')
    let start = Math.round((timestamp * this.rate) / 1e6)
    // A device callback may deliver several 10 ms blocks with the same
    // timestamp. Follow the sample count until a real discontinuity.
    // After 480 frames at 48 kHz, a stamp of 70,010 µs rounds to frame 3360,
    // exactly 2880 frames late. It joins frame 480. At 70,011 µs rounding gives
    // 3361 instead, so the gap stays and the ring gets 2881 silent frames.
    if (this.end && Math.abs(start - this.end) <= this.rate * 0.06) start = this.end
    if (start < this.end) return
    if (start > this.end) this.transfer(Math.max(this.end, start - this.frames), start)
    this.transfer(start, start + data.numberOfFrames, data)
    this.end = start + data.numberOfFrames
  }
  read(start: number, count: number, silenceFrames = 0) {
    const samples = new Int16Array((count + silenceFrames) * 2)
    const first = Math.max(start, this.end - this.frames)
    this.transfer(first, Math.min(this.end, start + count), samples, start)
    return samples
  }
  hasAudio(start: number) {
    return this.end > start
  }
}

/** Borrow the same post-master tap as ordinary video export. This branch has
 * no input device, playback control, mixer mutation or connection to speakers. */
export function startReplayAudio(audio: FallsAudio, clock: ReplayClock) {
  if (!audio.enabled) return
  const Processor = (globalThis as typeof globalThis & { MediaStreamTrackProcessor?: AudioProcessor })
    .MediaStreamTrackProcessor
  if (!Processor || typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined' ||
      !document.createElement('video').canPlayType('video/webm; codecs="vp8,opus"')) return

  let tap: ReturnType<FallsAudio['capture']>
  let reader: ReadableStreamDefaultReader<AudioData> | undefined
  let encoder: AudioEncoder | undefined
  const stop = () => {
    if (!tap) return
    void reader?.cancel().catch(() => {})
    tap.track.stop()
    tap.detach()
    tap = undefined
  }
  try {
    tap = audio.capture()
    if (!tap) return
    const rate = tap.track.getSettings().sampleRate ?? audio.sampleRate
    if (!Number.isInteger(rate) || rate < 8000 || rate > 192000) throw Error('Unsupported sample rate')
    // Blocks of 10 ms wait here while the page is busy, and the oldest are lost
    // when it is full. The first look at a heavy scene can take over a second.
    reader = new Processor({ track: tap.track, maxBufferSize: 200 }).readable.getReader()
    const samples = new ReplaySamples(rate)
    let failed = false
    const collect = async (input: ReadableStreamDefaultReader<AudioData>) => {
      try {
        while (tap) {
          const { value, done } = await input.read()
          if (done) break
          try {
            const timestamp = clock.audio(value.timestamp)
            if (tap && timestamp !== undefined) samples.push(timestamp, value)
          } finally {
            value.close()
          }
        }
      } catch {
        failed = true
      } finally {
        stop()
      }
    }
    void collect(reader)
    return {
      bytes: samples.bytes,
      stop,
      cancel() {
        stop()
        if (encoder && encoder.state !== 'closed') encoder.close()
      },
      // Defer Opus work until the retained video endpoints are known. This
      // also gives every rolling clip its own complete decoder pre-roll.
      async encode(buffer: ReplayBuffer): Promise<ReplayOpus | undefined> {
        const start = Math.round((buffer.startUs * rate) / 1e6)
        if (failed || !samples.hasAudio(start) || !buffer.seconds) return
        const packets: EncodedAudioChunk[] = []
        let head: Uint8Array<ArrayBuffer> | undefined
        try {
          encoder = new AudioEncoder({
            error: () => {}, // A failed flush falls back to the original silent clip.
            output: (packet, metadata) => {
              const bytes = metadata?.decoderConfig?.description
              if (bytes) head = ArrayBuffer.isView(bytes)
                ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength).slice()
                : new Uint8Array(bytes).slice()
              packets.push(packet)
            },
          })
          encoder.configure({ codec: 'opus', sampleRate: rate, numberOfChannels: 2, bitrate: 128000 })
          // The ring uses absolute frame numbers. The exported track starts at zero, so
          // read at start + i but timestamp from i. Convert each position independently
          // to avoid accumulating rounding error between blocks.
          const total = Math.round((buffer.durationMs * rate) / 1000)
          // Chrome can flush short when resampling. Add a packet of silence
          // to the final block, sized for the higher clock. At 11.025 kHz
          // just 20 ms of input can still leave the last packet missing.
          const paddingFrames = Math.ceil(Math.max(rate, opusClockRate) * opusFrameUs / 1e6)
          for (let i = 0; i < total;) {
            const count = Math.min(Math.round(rate / 5), total - i)
            const data = samples.read(start + i, count, i + count === total ? paddingFrames : 0)
            const block = new AudioData({
              format: 's16', sampleRate: rate, numberOfChannels: 2, numberOfFrames: data.length / 2,
              timestamp: Math.round((i * 1e6) / rate), data, transfer: [data.buffer],
            })
            try {
              encoder.encode(block)
            } finally {
              block.close()
            }
            i += count
          }
          await encoder.flush()
          if (head && head.length >= 19 && packets.length && head[9] === 2 &&
            new TextDecoder().decode(head.subarray(0, 8)) === 'OpusHead') return { head, packets }
        } catch {
          // Codec support can differ from playback support. Preserve the video.
        } finally {
          if (encoder && encoder.state !== 'closed') encoder.close()
        }
      },
    }
  } catch {
    stop()
  }
}
