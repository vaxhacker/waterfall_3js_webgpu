import { audioModule, sceneFailure } from '@waterfallsim/sdk/audio/module'
import { glideLead } from '@waterfallsim/sdk/audio/nodes'
import { delayBank } from '@waterfallsim/studio/scene/audio-timing'
import { watchMeter } from '@waterfallsim/studio/scene/worklet-meter'
import { aheadSeconds, glueKeys, type GlueDesign } from '@waterfallsim/studio/scene/glue-design'
import { processorName, processorSource, type GlueMeter } from '@waterfallsim/studio/scene/glue-processor'

export type KeyReader = (source: number) => number | undefined
export type GlueReading = GlueMeter & { state: 'loading' | 'active' | 'waiting' | 'unavailable' }

const install = audioModule(processorSource)

/** The dry signal already goes straight to the safety limiter. A single
 * optional insert adds a synchronized stereo correction on that same bus. */
export function busGlue(source: AudioNode, limiter: AudioNode, read?: KeyReader, detector?: AudioNode) {
  const ctx = source.context
  const lead = glideLead(ctx)
  let node: AudioWorkletNode | undefined
  let opening: Promise<void> | undefined
  let frame: GlueDesign | undefined
  let offSince = 0
  const failure = sceneFailure(ctx)
  let closed = false
  const reading: GlueReading = { state: 'loading', reduction: 0, match: 0, input: 0 }
  const last: Partial<GlueDesign> = {}

  function detach() {
    if (node) {
      source.disconnect(node)
      detector?.disconnect(node)
      node.disconnect()
      node.port.postMessage('close')
      node.port.close()
      node.onprocessorerror = null
      node = undefined
    }
    reading.reduction = reading.match = reading.input = 0
  }

  function unavailable() {
    failure.note()
    reading.state = 'unavailable'
    detach()
  }

  function blend(s:GlueDesign){
    return s.audioGlueBypass >= .5 ? 0 : s.audioGlueMix
  }
  function apply(s: GlueDesign, initial = false) {
    const now = ctx.currentTime
    const params = node!.parameters
    for (const key of glueKeys) {
      // Ramp the audible mix to zero on bypass. A hard k-rate switch
      // would click, and mutating the stored mix would lose the blend.
      if(key==='audioGlueBypass') continue
      const value = key==='audioGlueMix' ? blend(s) : s[key]
      if (!initial && value === last[key]) continue
      const param = params.get(key)!
      // A ramp from Clean to Diode bridge would audition five other circuits.
      // The kernel fades between the two complete paths at audio rate.
      if (initial || key === 'audioGlueSource' || key === 'audioGlueModel' || key === 'audioGlueMachine')
        param.setValueAtTime(value, now)
      else param.setTargetAtTime(value, now + lead, 0.008)
      last[key] = value
    }
    const external = s.audioGlueSource !== 0
    const level = external ? read?.(s.audioGlueSource) : undefined
    reading.state = external && level === undefined ? 'waiting' : 'active'
    if (external) {
      // Only a scalar crosses contexts. A hidden page or a disconnected
      // source must not pin the gain down indefinitely.
      const param = params.get('detector')!
      // Zero is a valid silent key. A missing key (−1) passes dry audio. A reading
      // at 0.4 s must cancel the expiry set at startup, or compression will drop
      // out at 0.5 s even though the new reading is good until 0.9 s.
      param.cancelScheduledValues(now)
      param.setValueAtTime(level ?? -1, now)
      if (level !== undefined) param.setValueAtTime(-1, now + 0.5)
    }
  }

  async function start() {
    try {
      await install(ctx)
      if (closed || !frame || !blend(frame) || ctx.state === 'closed') return
      node = new AudioWorkletNode(ctx, processorName, {
        numberOfInputs: detector ? 2 : 1, numberOfOutputs: 1, outputChannelCount: [2],
        channelCount: 2, channelCountMode: 'explicit',
        processorOptions: { live: !('startRendering' in ctx) },
      })
      node.onprocessorerror = unavailable
      node.port.onmessage = (e: MessageEvent<GlueMeter>) => {
        if (e.target === node?.port) Object.assign(reading, e.data)
      }
      source.connect(node).connect(limiter)
      detector?.connect(node,0,1)
      apply(frame, true)
    } catch {
      unavailable()
    } finally {
      opening = undefined
    }
  }

  function update(s: GlueDesign) {
    if (closed || failure.lasts) return
    const on = blend(s) > 0
    // A caller may reuse its live modulation frame. Compare the parameters
    // last sent to the processor, not the potentially mutated frame.
    if (!on && node && last.audioGlueMix) offSince = ctx.currentTime
    frame = s
    if (!on && (!node || ctx.currentTime - offSince > 0.14)) {
      if (node) detach()
      return
    }
    if (node) apply(s)
    else if (!opening) {
      reading.state = 'loading'
      opening = start()
    }
  }

  function retire() {
    frame = undefined
    detach()
  }

  return {
    update,
    retire,
    get ready() { return opening },
    get state() { return frame && blend(frame) ? reading.state : undefined },
    get meter() {
      if (!frame || !blend(frame)) return undefined
      watchMeter(node)
      return reading
    },
    close() {
      closed = true
      retire()
    },
  }
}

/** A dry feed and its correction always use the identical program sample.
 * When another strip requests more time, only the excess is added to the
 * local detector. The program delay also aligns native EQ-only racks. */
export function glueInsert(source: AudioNode, destination: AudioNode, read?: KeyReader){
  const ctx = source.context
  const program = delayBank(source)
  program.output.connect(destination)
  // Every strip must honor its siblings' lookahead. Only a strip that
  // actually engages Glue needs a separate detector tap.
  let key: ReturnType<typeof delayBank> | undefined
  let inlet: GainNode | undefined
  let listening: AudioNode | undefined
  let upstream = 0
  function listen(next?: AudioNode) {
    if (listening === next) return
    listening?.disconnect(inlet!)
    next?.connect(inlet!)
    listening = next
  }
  let compressor: ReturnType<typeof busGlue> | undefined
  let closed = false
  let lookahead: number | undefined
  function align(total: number, stageSeconds = total, prime = false) {
    program.move(total, stageSeconds, prime)
    // A retiring cue can still need to wait for its neighbour. Preserve
    // the local detector lead without asking that cue to play new notes.
    // Round each dial independently for exact sample counts at 44.1 kHz.
    if (lookahead !== undefined) {
      // At 22,050 Hz the 10 ms path peaks 221 frames late. To hear the attack 1 ms
      // (22 frames) early, the key must wait 221 − 22 = 199 frames. Rounding 9 ms
      // just once gives 198 and buys a spurious frame of lookahead.
      const excess = Math.round(total * ctx.sampleRate) - Math.round(lookahead * ctx.sampleRate)
      key?.move(upstream + Math.max(0, excess) / ctx.sampleRate, stageSeconds, prime)
    }
  }
  return {
    align,
    update(s: GlueDesign, wait?: number, stageSeconds?: number, sidechain?: { node: AudioNode; seconds: number }) {
      if (closed) return
      const on = s.audioGlueMix > 0 && s.audioGlueBypass < 0.5
      if (on && !compressor) {
        inlet = ctx.createGain()
        key = delayBank(inlet)
        compressor = busGlue(program.output, destination, read, key.output)
      }
      if (on) {
        listen(sidechain?.node ?? source)
        upstream = sidechain?.seconds ?? 0
      }
      lookahead = ctx.audioWorklet && on ? aheadSeconds(s.audioGlueLookahead) : undefined
      align(wait ?? lookahead ?? 0, stageSeconds)
      compressor?.update(s)
    },
    get seconds(){return program.seconds},
    get previousSeconds(){return program.previousSeconds},
    get meter(){return compressor?.meter},
    get state(){return compressor?.state},
    get ready(){return compressor?.ready},
    retire() {
      lookahead = undefined
      listen()
      compressor?.retire()
    },
    close(){
      closed = true
      listen()
      compressor?.close()
      program.close()
      key?.close()
    }
  }
}
