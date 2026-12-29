import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import type { AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'

export type EchoTest = { track?: TrackId | undefined } & (
  | { mode: 'mix'; area?: AreaResponse | undefined; previewTaps?: boolean }
  | { mode: 'early' | number; area: AreaResponse }
)
export type EchoView = 'Plan' | 'Height'

/** Orthographic views of the same reflection points used by the six delay
 * heads. Fit an outside listener too, keeping both axes in metres. */
export function echoProjection(area: AreaResponse, view: EchoView, width = 308, height = 152) {
  const horizontal = view === 'Plan' ? 0 : 2
  const vertical = view === 'Plan' ? 2 : 1
  const sign = view === 'Plan' ? 1 : -1
  const [min, max] = area.bounds
  const lo = (j: number) => Math.min(min[j]!, area.listener[j]!, area.source[j]!)
  const hi = (j: number) => Math.max(max[j]!, area.listener[j]!, area.source[j]!)
  const w = hi(horizontal) - lo(horizontal),
    h = hi(vertical) - lo(vertical)
  // Fit both the room and its two endpoints with 14 pixels on each side. A single
  // pixels-per-metre scale for both axes preserves angles even when the listener
  // stands outside the room.
  const factor = Math.min((width - 28) / Math.max(0.1, w), (height - 28) / Math.max(0.1, h))
  const point = (v: AreaResponse['source']) =>
    [
      width / 2 + (v[horizontal] - lo(horizontal) - w / 2) * factor,
      height / 2 + sign * (v[vertical] - lo(vertical) - h / 2) * factor,
    ] as const
  const [left, y] = point(min),
    [right, bottom] = point(max)
  return {
    frame: { x: left, y: Math.min(y, bottom), width: right - left, height: Math.abs(bottom - y) },
    source: point(area.source),
    listener: point(area.listener),
    hits: area.taps.map((tap) => point(tap.point)),
    factor,
  }
}

// A short, repeatable wooden click at conservative level. A two-pole
// spectrum here is a listening aid. The 'mix' button runs the actual graph.
export function echoClick(test: EchoTest, rate: number) {
  // Mix injects a single direct strike. The live graph supplies all
  // reflections and repeats, even with no terrain measurement.
  const direct = { taps: [], predelay: 0, cutoff: 12000 }
  const { mode } = test
  const area = test.mode === 'mix' ? direct : test.area
  const taps = area.taps.filter((tap, index) => tap.gain > 0 && (mode === 'early' || mode === index))
  // At 48 kHz, .042 × 48000 evaluates to 2016.0000000000002 in JS, so this
  // allocates 2017 frames. A tap's arrival is rounded separately and its first
  // sample is zero because the attack starts at zero.
  const duration = Math.ceil(rate * 0.042)
  const latest = Math.max(0, ...taps.map((t) => t.delay + area.predelay))
  const length = duration + Math.ceil(rate * latest)
  const output = [new Float32Array(length), new Float32Array(length)] as const
  const amplitude = 0.16 / Math.max(1, 0.48 + taps.reduce((sum, t) => sum + t.gain, 0))
  function write(time: number, level: number, pan: number, cutoff: number) {
    const offset = Math.round(time * rate)
    // With θ = (pan + 1)π/4 the gains run from (1,0) to (0,1). Their squares sum
    // to 1, so moving an isolated tap changes the balance while keeping its
    // combined energy.
    const left = Math.cos(((pan + 1) * Math.PI) / 4),
      right = Math.sin(((pan + 1) * Math.PI) / 4)
    const k = 1 - Math.exp((-Math.PI * 2 * cutoff) / rate)
    let a = 0,
      b = 0
    for (let i = 0; i < duration; i++) {
      const t = i / rate
      const env = (1 - Math.exp(-t * 4900)) * Math.exp(-t * 235)
      const x =
        (Math.sin(2 * Math.PI * 1160 * t) +
          0.45 * Math.sin(2 * Math.PI * 2483 * t) +
          0.21 * Math.sin(2 * Math.PI * 3840 * t)) *
        0.57
      a += k * (x * env - a)
      b += k * (a - b)
      const index = i + offset
      output[0][index]! += level * b * left
      output[1][index]! += level * b * right
    }
  }
  write(0, mode === 'mix' ? 0.12 : amplitude * 0.48, 0, direct.cutoff)
  for (const tap of taps) write(area.predelay + tap.delay, amplitude * tap.gain, tap.pan, area.cutoff)
  return output
}

export function echoPlayer(
  nodes: ReturnType<typeof audioNodes>,
  master: AudioNode,
  dry: AudioNode,
  reverb: AudioNode,
  input?: (id: TrackId) => AudioNode,
  prepareTaps?: (strike: (target: AudioNode) => boolean) => boolean,
) {
  const { ctx } = nodes
  let active: AudioBufferSourceNode | undefined
  let next = 0, generation = 0
  const stop = () => {
    generation++
    active?.stop()
    active = undefined
  }
  const strike = (test: EchoTest, wet?: AudioNode) => {
    stop()
    const click = echoClick(test, ctx.sampleRate)
    const source = nodes.track(ctx.createBufferSource())
    const buffer = ctx.createBuffer(2, click[0].length, ctx.sampleRate)
    for (const [index, channel] of click.entries()) buffer.getChannelData(index).set(channel)
    source.buffer = buffer
    if (wet) source.connect(wet)
    else if (test.mode === 'mix' && test.track && input) source.connect(input(test.track))
    else if (test.mode === 'mix') {
      source.connect(dry)
      source.connect(reverb)
    } else source.connect(master)
    source.onended = () => {
      if (active === source) active = undefined
      source.disconnect()
    }
    next = ctx.currentTime + 0.135
    active = source
    source.start(ctx.currentTime)
    return true
  }
  function play(test: EchoTest) {
    if (ctx.currentTime < next) return false
    if (test.mode === 'mix' && test.previewTaps) {
      if (test.track !== 'TapeA' || !prepareTaps) return false
      const token = generation
      return prepareTaps(target => token === generation && strike(test, target))
    }
    return strike(test)
  }
  return { play, stop }
}
