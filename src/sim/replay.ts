import { brand } from '@waterfallsim/studio/app/brand'
import type { ReplayOpus } from '@waterfallsim/studio/scene/replay-audio'

export const replaySeconds = 6
export const replayFps = 30
export const opusClockRate = 48_000
export const opusFrameUs = 20_000 // WebCodecs default packet duration
const byteLimit = 12 * 1024 * 1024

/**
 * Canvas capture only produces frames when the scene changes. Collapse
 * prolonged holds (suspended tabs, compilation, software rendering) before
 * encoding so a single missing frame cannot evict the entire rolling clip.
 * Keep ordinary jitter, skipped frames and fractional timestamps intact.
 */
export class ReplayClock {
  private sourceUs = -1
  private elapsedUs = 0
  private wallUs = 0
  private resumedUs = 0
  private held = { elapsedUs: 0, wallUs: 0, resumedUs: 0, untilUs: 0 }

  frame(mediaTime: number, presentationTime = mediaTime * 1000): number | undefined {
    // mediaTime arrives in seconds and presentationTime in milliseconds. Convert both
    // to microseconds. elapsedUs is clip time, while wallUs tracks the corresponding
    // point on the page clock for audio().
    const now = Math.round(mediaTime * 1e6)
    if (!Number.isSafeInteger(now) || now <= this.sourceUs) return
    const delta = this.sourceUs < 0 ? 0 : now - this.sourceUs
    const { elapsedUs, wallUs, resumedUs } = this
    // If the first two pictures arrive at page times 1 s and 4 s, three media
    // seconds apart, they land at clip times 0 and 1 s. Late sound at 1,999,999 µs
    // still maps to 999,999 µs. The cut drops [2 s, 4 s), so the resumed audio
    // starts at clip time 1 s.
    this.elapsedUs += Math.min(1_000_000, delta)
    // AudioData uses the page clock while canvas mediaTime starts at zero.
    // Advance the anchor with mediaTime so callback jitter cannot shift it.
    this.wallUs += delta
    const presentedUs = Math.round(presentationTime * 1000)
    if (this.sourceUs < 0 || delta > 1_000_000 || Math.abs(presentedUs - this.wallUs) > 250_000) {
      this.held = { elapsedUs, wallUs, resumedUs, untilUs: this.elapsedUs }
      this.wallUs = this.resumedUs = presentedUs
    }
    this.sourceUs = now
    return this.elapsedUs
  }
  audio(timestamp: number) {
    if (this.sourceUs < 0 || !Number.isFinite(timestamp) || timestamp >= this.wallUs + 1_000_000) return
    if (timestamp >= this.resumedUs) return this.elapsedUs + timestamp - this.wallUs
    // The sound of a picture that was held can arrive after the next picture.
    const { held } = this, at = held.elapsedUs + timestamp - held.wallUs
    if (timestamp >= held.resumedUs && at < held.untilUs) return at
  }
}

// Keep compressed frames in independently decodable groups. No pixel arrays
// or file writes in the render loop. WebCodecs timestamps are in microseconds.
export class ReplayBuffer {
  private groups: EncodedVideoChunk[][] = []
  private bytes = 0
  private latest = -1

  constructor(private readonly reservedBytes = 0) {}

  get startUs() {
    return this.groups[0]?.[0]?.timestamp ?? 0
  }
  get seconds() {
    const first = this.groups[0]?.[0]
    return first ? (this.latest - first.timestamp) / 1e6 : 0
  }
  get durationMs() {
    // Include the display interval of the last frame.
    return Math.round((this.seconds + 1 / replayFps) * 1000)
  }
  push(chunk: EncodedVideoChunk) {
    if (chunk.timestamp <= this.latest) return
    if (chunk.type === 'key') this.groups.push([])
    const group = this.groups.at(-1)
    if (!group) return
    group.push(chunk)
    this.latest = chunk.timestamp
    this.bytes += chunk.byteLength
    // With a key every 15 frames at 30 fps, frame 180 fills six seconds. Frame 181
    // evicts the first 15 together because the deltas need their key. That leaves
    // 5.533 s. The compressed frames also share the byte budget with the audio
    // ring.
    while (this.groups.length &&
      (this.durationMs > replaySeconds * 1000 || this.bytes + this.reservedBytes > byteLimit)) {
      for (const frame of this.groups.shift()!) this.bytes -= frame.byteLength
    }
  }
  clip(width: number, height: number, sound?: ReplayOpus) {
    if (!this.seconds) return
    return {
      file: webm(this.groups, this.durationMs, width, height, sound),
      seconds: this.durationMs / 1000,
    }
  }
}

// Each VP8 keyframe starts a cluster and cue. Optional Opus packets are
// interleaved after it so the video remains independently seekable.
function uint(value: number) {
  const bytes = new Uint8Array(4)
  new DataView(bytes.buffer).setUint32(0, value)
  return bytes.subarray(value < 256 ? 3 : value < 65536 ? 2 : value < 16777216 ? 1 : 0)
}
function element(id: number, ...parts: BlobPart[]) {
  const payload = new Blob(parts)
  // Four-byte EBML size field. The replay byte limit keeps this under 2^28 - 1.
  return new Blob([uint(id), uint(0x10000000 + payload.size), payload])
}
function float(value: number) {
  const result = new DataView(new ArrayBuffer(8))
  result.setFloat64(0, value)
  return result
}
function block(frame: EncodedVideoChunk | EncodedAudioChunk, track: 1 | 2, time: number, padding = 0) {
  const data = new Uint8Array(4 + frame.byteLength)
  // The first four bytes are the one-byte track number with its length marker, a signed
  // two-byte time relative to this cluster in milliseconds, and the flags. The high bit
  // in the flags marks a seekable SimpleBlock.
  data[0] = 0x80 | track
  new DataView(data.buffer).setInt16(1, time)
  data[3] = !padding && (track === 2 || frame.type === 'key') ? 0x80 : 0
  frame.copyTo(data.subarray(4))
  if (!padding) return element(0xa3, data)
  // DiscardPadding needs a BlockGroup instead of a SimpleBlock.
  const trim = new DataView(new ArrayBuffer(4))
  trim.setInt32(0, padding)
  return element(0xa0, element(0xa1, data), element(0x75a2, trim))
}
export function webm(groups: EncodedVideoChunk[][], duration: number, width: number, height: number, sound?: ReplayOpus, fps = replayFps) {
  const header = element(
    0x1a45dfa3,
    element(0x4282, 'webm'),
    element(0x4287, uint(sound ? 4 : 2)),
    element(0x4285, uint(2)),
  )
  const info = element(
    0x1549a966,
    element(0x2ad7b1, uint(1_000_000)), // 1 ms per tick
    element(0x4d80, brand.name),
    element(0x5741, brand.name),
    element(0x4489, float(duration)),
  )
  const video = element(0xe0, element(0xb0, uint(width)), element(0xba, uint(height)))
  // OpusHead pre-skip is always measured at 48 kHz. Matroska stores
  // CodecDelay, SeekPreRoll and final DiscardPadding in nanoseconds.
  const skip = sound ? new DataView(sound.head.buffer, sound.head.byteOffset).getUint16(10, true) : 0
  const delay = Math.round(skip * 1e9 / opusClockRate)
  const audio = sound ? element(
    0xae,
    element(0xd7, uint(2)),
    element(0x73c5, uint(2)),
    element(0x83, uint(2)), // audio
    element(0x86, 'A_OPUS'),
    element(0x63a2, sound.head),
    element(0x56aa, uint(delay)),
    element(0x56bb, uint(80_000_000)),
    element(0xe1, element(0xb5, float(opusClockRate)), element(0x9f, uint(2))),
  ) : new Blob()
  const tracks = element(
    0x1654ae6b,
    element(
      0xae,
      element(0xd7, uint(1)), // track number
      element(0x73c5, uint(1)), // track UID
      element(0x83, uint(1)), // video
      element(0x86, 'V_VP8'),
      element(0x23e383, uint(Math.round(1e9 / fps))),
      video,
    ),
    audio,
  )
  const start = groups[0]![0]!.timestamp
  const tick = (frame: EncodedVideoChunk) => Math.round((frame.timestamp - start) / 1000)
  const cues: Blob[] = []
  // A cue points to the first byte of a Cluster relative to the Segment payload.
  // At offset zero a reader sees Info, then Tracks, so both sizes count before the
  // first keyframe.
  let offset = info.size + tracks.size
  const encoded = sound?.packets ?? []
  const origin = encoded[0]?.timestamp ?? 0
  // DiscardPadding can shorten the last packet. Drop whole packets of
  // encoder padding first, counting the decoder pre-skip in the track length.
  const endNs = duration * 1e6 + delay
  const packets = encoded.filter(chunk => (chunk.timestamp - origin) * 1000 < endNs)
  let packet = 0
  let pending = packets[0]
  const clusters = groups.map((group, index) => {
    const base = tick(group[0]!)
    const nextKey = groups[index + 1]?.[0]
    const blocks: Blob[] = []
    for (const [i, frame] of group.entries()) {
      blocks.push(block(frame, 1, tick(frame) - base))
      if (!pending) continue
      const next = group[i + 1] ?? nextKey
      const until = next ? tick(next) : Infinity
      while (pending) {
        const elapsed = pending.timestamp - origin
        const time = Math.round(elapsed / 1000)
        if (time >= until) break
        // A 1 s clip can end in a packet reaching 1020 ms. With pre-skip 312/48000
        // s, the decoded audio lasts 1013.5 ms. DiscardPadding then removes
        // 13,500,000 ns. Packet times enter in µs and duration in ms.
        const padding = packet === packets.length - 1
          ? Math.max(0, (elapsed + (pending.duration ?? opusFrameUs)) * 1000 - endNs)
          : 0
        blocks.push(block(pending, 2, time - base, padding))
        pending = packets[++packet]
      }
    }
    const cluster = element(0x1f43b675, element(0xe7, uint(base)), ...blocks)
    const position = element(0xb7, element(0xf7, uint(1)), element(0xf1, uint(offset)))
    cues.push(element(0xbb, element(0xb3, uint(base)), position))
    offset += cluster.size
    return cluster
  })
  const segment = element(0x18538067, info, tracks, ...clusters, element(0x1c53bb6b, ...cues))
  return new Blob([header, segment], { type: 'video/webm' })
}
