import { brand } from '../brand'
export const replaySeconds = 6
export const replayFps = 30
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

  frame(mediaTime: number): number | undefined {
    const now = Math.round(mediaTime * 1e6)
    if (!Number.isSafeInteger(now) || now <= this.sourceUs) return
    if (this.sourceUs >= 0) this.elapsedUs += Math.min(1_000_000, now - this.sourceUs)
    this.sourceUs = now
    return this.elapsedUs
  }
}

// Keep compressed frames in independently decodable groups. No pixel arrays
// or file writes in the render loop. WebCodecs timestamps are in microseconds.
export class ReplayBuffer {
  private groups: EncodedVideoChunk[][] = []
  private bytes = 0
  private latest = -1

  get seconds() {
    const first = this.groups[0]?.[0]
    return first ? (this.latest - first.timestamp) / 1e6 : 0
  }
  private get durationMs() {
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
    while (this.durationMs > replaySeconds * 1000 || this.bytes > byteLimit) {
      for (const frame of this.groups.shift()!) this.bytes -= frame.byteLength
    }
  }
  clip(width: number, height: number) {
    if (!this.seconds) return
    return {
      file: webm(this.groups, this.durationMs, width, height),
      seconds: this.durationMs / 1000,
    }
  }
}

// A single silent VP8 track. Give each keyframe its own cluster and cue
// so that a retained window can be scrubbed and downloaded without re-encoding.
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
function webm(groups: EncodedVideoChunk[][], duration: number, width: number, height: number) {
  const header = element(
    0x1a45dfa3,
    element(0x4282, 'webm'),
    element(0x4287, uint(2)),
    element(0x4285, uint(2)),
  )
  const time = new DataView(new ArrayBuffer(8))
  time.setFloat64(0, duration)
  const info = element(
    0x1549a966,
    element(0x2ad7b1, uint(1_000_000)), // 1 ms per tick
    element(0x4d80, brand.name),
    element(0x5741, brand.name),
    element(0x4489, time),
  )
  const video = element(0xe0, element(0xb0, uint(width)), element(0xba, uint(height)))
  const tracks = element(
    0x1654ae6b,
    element(
      0xae,
      element(0xd7, uint(1)), // track number
      element(0x73c5, uint(1)), // track UID
      element(0x83, uint(1)), // video
      element(0x86, 'V_VP8'),
      element(0x23e383, uint(Math.round(1e9 / replayFps))),
      video,
    ),
  )
  const start = groups[0]![0]!.timestamp
  const tick = (frame: EncodedVideoChunk) => Math.round((frame.timestamp - start) / 1000)
  const cues: Blob[] = []
  let offset = info.size + tracks.size
  const clusters = groups.map((group) => {
    const base = tick(group[0]!)
    const blocks = group.map((frame) => {
      const data = new Uint8Array(4 + frame.byteLength)
      data[0] = 0x81 // track 1
      new DataView(data.buffer).setInt16(1, tick(frame) - base)
      data[3] = frame.type === 'key' ? 0x80 : 0
      frame.copyTo(data.subarray(4))
      return element(0xa3, data)
    })
    const cluster = element(0x1f43b675, element(0xe7, uint(base)), ...blocks)
    const position = element(0xb7, element(0xf7, uint(1)), element(0xf1, uint(offset)))
    cues.push(element(0xbb, element(0xb3, uint(base)), position))
    offset += cluster.size
    return cluster
  })
  const segment = element(0x18538067, info, tracks, ...clusters, element(0x1c53bb6b, ...cues))
  return new Blob([header, segment], { type: 'video/webm' })
}
