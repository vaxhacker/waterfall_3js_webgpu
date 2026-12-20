import type { audioNodes } from './audio-nodes'
import { channelTone } from './strip-eq'
import { busGain } from './mixer'
import { auxKey, headKeys, tapeKey, type TapeDesign, type TapeId, type TapeReturn } from './tape-design'
import type { TapeFrame, TapeMeter } from './tape-kernel'
import { tapeProcessor, tapeSource } from './tape-processor'

export type TapeReading = TapeMeter & { state: 'loading' | 'active' | 'unavailable' }
const modules = new WeakMap<BaseAudioContext, Promise<void>>()

async function install(ctx: BaseAudioContext) {
  const url = URL.createObjectURL(new Blob([tapeSource()], { type: 'text/javascript' }))
  try {
    await ctx.audioWorklet.addModule(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}

// The master sends a correction to an already connected bus. A return
// contributes only the processed signal. Failure leaves the original path.
export function tapeStage(source: AudioNode, target: AudioNode, id: TapeId) {
  const ctx = source.context
  let opening: Promise<void> | undefined
  let node: AudioWorkletNode | undefined
  let frame: TapeDesign | undefined
  let mix = 0
  let release = 0
  let closed = false
  const params = headKeys.map((name) => ({ name, key: tapeKey(id, name) }))
  const previous: Partial<TapeFrame> = {}
  const meter: TapeReading = {
    state: 'loading',
    inputL: 0,
    inputR: 0,
    outputL: 0,
    outputR: 0,
    peakL: 0,
    peakR: 0,
    cents: 0,
  }

  function retire() {
    if (!node) return
    source.disconnect(node)
    node.disconnect()
    node.port.postMessage('close')
    node.port.close()
    node.onprocessorerror = null
    node = undefined
    meter.inputL = meter.inputR = meter.outputL = meter.outputR = meter.cents = meter.peakL = meter.peakR = 0
  }

  function unavailable() {
    meter.state = 'unavailable'
    retire()
  }

  // Let the audio kernel smooth continuously between these k-rate targets.
  function apply(initial = false) {
    if (!node || !frame) return
    const now = ctx.currentTime
    for (const { name, key } of params) {
      const value = frame[key]
      if (!initial && value === previous[name]) continue
      node.parameters.get(name)!.setValueAtTime(value, now)
      previous[name] = value
    }
    if (initial || mix !== previous.Mix) node.parameters.get('Mix')!.setValueAtTime(mix, now)
    previous.Mix = mix
  }

  async function start() {
    try {
      if (!modules.has(ctx)) modules.set(ctx, install(ctx))
      await modules.get(ctx)
      if (closed || !mix || ctx.state === 'closed') return
      node = new AudioWorkletNode(ctx, tapeProcessor, {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2],
        channelCount: 2,
        channelCountMode: 'explicit',
        processorOptions: {
          insert: id === 'Tape',
          seed: id === 'Tape' ? 10493 : id === 'TapeA' ? 52637 : 83063,
        },
      })
      node.onprocessorerror = unavailable
      node.port.onmessage = (e: MessageEvent<TapeMeter>) => {
        if (e.target === node?.port) Object.assign(meter, e.data)
      }
      source.connect(node).connect(target)
      apply(true)
      meter.state = 'active'
    } catch {
      unavailable()
    } finally {
      opening = undefined
    }
  }

  function update(s: TapeDesign, amount: number) {
    if (closed) return
    frame = s
    if (!amount && mix) release = ctx.currentTime + 0.18
    mix = amount
    if (meter.state === 'unavailable') return
    if (!mix && (!node || ctx.currentTime >= release)) return retire()
    if (node) apply()
    else if (!opening) {
      meter.state = 'loading'
      opening = start()
    }
  }

  function stop() {
    mix = 0
    frame = undefined
    retire()
  }
  return {
    update,
    stop,
    get ready() {
      return opening
    },
    get meter() {
      return mix ? meter : undefined
    },
    get unavailable() {
      return meter.state === 'unavailable'
    },
    close() {
      closed = true
      stop()
    },
  }
}

export function tapeRack(
  nodes: ReturnType<typeof audioNodes>,
  sum: AudioNode,
  eq: AudioNode,
  room: AudioNode,
) {
  const { gain, pan, set } = nodes
  const master = tapeStage(sum, eq, 'Tape')
  let first = true

  function adjust(param: AudioParam, value: number) {
    if (first) param.value = value
    else set(param, value, 0.009)
  }

  function createReturn(id: TapeReturn) {
    const input = gain(1)
    const balance = pan(0)
    const output = gain(0)
    const send = gain(0)
    balance.connect(output).connect(sum)
    output.connect(send).connect(room)
    const playback = gain(1)
    const stage = tapeStage(input, playback, id)
    const updateTone = channelTone(nodes, playback, balance, (k) => auxKey(id, k))
    const level = auxKey(id, 'Level'),
      mute = auxKey(id, 'Mute'),
      solo = auxKey(id, 'Solo')
    const reverb = auxKey(id, 'Room'),
      position = auxKey(id, 'Pan')
    function update(s: TapeDesign, routed: boolean, exclusive: boolean) {
      const open = routed && s[mute] < 0.5 && (!exclusive || s[solo] >= 0.5) && s[level] > -60
      stage.update(s, open ? 100 : 0)
      updateTone(s, first)
      adjust(output.gain, open ? busGain(s[level]) : 0)
      adjust(send.gain, busGain(s[reverb]))
      adjust(balance.pan, s[position] / 100)
    }
    return { input, output, stage, update }
  }

  const a = createReturn('TapeA'),
    b = createReturn('TapeB')
  const stages = { Tape: master, TapeA: a.stage, TapeB: b.stage }
  let idle: number | undefined
  return {
    a,
    b,
    solo: (s: TapeDesign) =>
      !!nodes.ctx.audioWorklet &&
      ((s.audioTapeASolo >= 0.5 && !a.stage.unavailable) ||
        (s.audioTapeBSolo >= 0.5 && !b.stage.unavailable)),
    update(s: TapeDesign, sentA: boolean, sentB: boolean, exclusive: boolean) {
      if (idle !== undefined) {
        clearTimeout(idle)
        idle = undefined
      }
      master.update(s, s.audioTapeBypass >= 0.5 ? 0 : s.audioTapeMix)
      a.update(s, sentA, exclusive)
      b.update(s, sentB, exclusive)
      first = false
    },
    read: (id: TapeId) => stages[id].meter,
    get ready() {
      return Promise.all([master.ready, a.stage.ready, b.stage.ready])
    },
    silence() {
      if ('startRendering' in nodes.ctx || idle !== undefined) return
      // Let the studio's output ramp finish before releasing busy worklets.
      idle = window.setTimeout(() => {
        for (const stage of Object.values(stages)) stage.stop()
        idle = undefined
      }, 180)
    },
    close() {
      clearTimeout(idle)
      master.close()
      for (const auxiliary of [a, b]) {
        auxiliary.stage.close()
        auxiliary.output.disconnect()
      }
    },
  }
}
