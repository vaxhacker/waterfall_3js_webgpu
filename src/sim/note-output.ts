import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'

// A note that starts late also ends late. Two envelopes that overlap by even
// a sample throw an error, which stops the picture along with the sound. The
// clock can move on by a whole buffer, up to 80 ms, while a note is set up.
const rest = 0.1

/** When a note really plays. A slow pass can fall behind its own notes, and
 * the browser moves an envelope from the past to the present. Book that time. */
export function playableAt(ctx: BaseAudioContext, time: number) {
  return Math.max(time, ctx.currentTime + 0.003)
}

// Each player owns its own small reserve. Match the wiring as well as
// the end time. Overflow plays normally without enlarging the reserve.
export function noteReserve<K, T>(ctx: BaseAudioContext, build: (kind: K) => T) {
  const lanes: { kind: K; until: number; path: T }[] = []
  return (kind: K, until: number) => {
    const now = ctx.currentTime
    for (const lane of lanes) {
      // A note ending at 1 s still owns its lane at 1.100 s. One sample later the
      // same wiring can serve another note.
      if (lane.kind !== kind || lane.until + rest >= now) continue
      lane.until = until
      return lane
    }
    const lane = { kind, until, path: build(kind) }
    // Sixteen bounds the number kept for reuse. A seventeenth simultaneous note
    // gets a working path too, but this player will never lend it out again.
    if (lanes.length < 16) lanes.push(lane)
    return lane
  }
}

interface Lane {
  gate: GainNode
  position: StereoPannerNode
  trim: GainNode | undefined
  resonator: BiquadFilterNode | undefined
}

// The source and any resonator are always fresh. Reuse just the envelope,
// static trim and panner, only after the previous note has stopped on the
// device clock. A burst beyond the reserve still plays every scheduled note.
export function noteOutputs(nodes: ReturnType<typeof audioNodes>) {
  const { ctx, gain, pan } = nodes
  const poolFor = (output: AudioNode) => noteReserve(ctx, (trimmed: boolean): Lane => {
    const gate = gain(0)
    const trim = trimmed ? gain(1) : undefined
    const position = pan(0)
    const end = trim ? gate.connect(trim) : gate
    end.connect(position).connect(output)
    return { gate, position, trim, resonator: undefined }
  })
  const pools = new WeakMap<AudioNode, ReturnType<typeof poolFor>>()
  return (
    source: AudioScheduledSourceNode,
    output: AudioNode,
    until: number,
    side: number,
    level?: number,
    resonator?: BiquadFilterNode,
  ) => {
    let reserve = pools.get(output)
    if (!reserve) {
      reserve = poolFor(output)
      pools.set(output, reserve)
    }
    const lane = reserve(level !== undefined, until).path
    // The previous resonator has finished. Its filter state stays behind.
    lane.resonator?.disconnect(lane.gate)
    lane.resonator = resonator
    lane.position.pan.value = side
    if (lane.trim && level !== undefined) lane.trim.gain.value = level
    const input = resonator ? source.connect(resonator) : source
    input.connect(lane.gate)
    return lane.gate.gain
  }
}
