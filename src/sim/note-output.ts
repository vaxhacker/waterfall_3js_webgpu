import type { audioNodes } from './audio-nodes'

interface Lane {
  gate: GainNode
  position: StereoPannerNode
  trim: GainNode | undefined
  resonator: BiquadFilterNode | undefined
  until: number
}

// The source and any resonator are always fresh. Reuse just the envelope,
// static trim and panner, only after the previous note has stopped on the
// device clock. A burst beyond the reserve still plays every scheduled note.
export function noteOutputs(nodes: ReturnType<typeof audioNodes>) {
  const { ctx, gain, pan } = nodes
  const pools = new WeakMap<AudioNode, Lane[]>()
  return (
    source: AudioScheduledSourceNode,
    output: AudioNode,
    until: number,
    side: number,
    level?: number,
    resonator?: BiquadFilterNode,
  ) => {
    let lanes = pools.get(output)
    if (!lanes) {
      lanes = []
      pools.set(output, lanes)
    }
    const now = ctx.currentTime
    let lane = lanes.find(voice => voice.until < now && !!voice.trim === (level !== undefined))
    if (!lane) {
      const gate = gain(0)
      const trim = level === undefined ? undefined : gain(level)
      const position = pan(side)
      const end = trim ? gate.connect(trim) : gate
      end.connect(position).connect(output)
      lane = { gate, position, trim, until, resonator }
      if (lanes.length < 16) lanes.push(lane)
    } else {
      // A band-pass filter has its own ring-out beyond the stopped source.
      lane.resonator?.disconnect(lane.gate)
      lane.resonator = resonator
      lane.position.pan.value = side
      if (lane.trim && level !== undefined) lane.trim.gain.value = level
      lane.until = until
    }
    const input = resonator ? source.connect(resonator) : source
    input.connect(lane.gate)
    return lane.gate.gain
  }
}
