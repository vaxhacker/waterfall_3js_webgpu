import { valveTable } from '@waterfallsim/studio/audio/quad-valve'
import { audioModule, sceneFailure } from '@waterfallsim/sdk/audio/module'
import { afterFade, atRenderStop, type audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { tankFields, vintageRoom, type TankFrame } from '@waterfallsim/studio/scene/vintage-room-design'
import { meterReader } from '@waterfallsim/studio/scene/strip-worklet'
import { tankName, tankSource } from '@waterfallsim/studio/scene/vintage-room-processor'

const install = audioModule(tankSource)
type Frame = TankFrame & {
  audioRoom: number; audioSize: number; loudness?: number
  extraOversampling?: boolean; releaseTankDrive?: boolean; audioClockRooms?: boolean
}
type Impulse = (target: GainNode, signal: AbortSignal) => (room: number, size: number) => Promise<void> | undefined

/**
 * One wet response before the existing early walls, diffusion and long tail.
 * Keep at most two active tank algorithms. A fast sweep through all models
 * plays the most recent request when the previous fade ends. Moving an
 * ordinary dial never rebuilds a tank or posts the whole scene to the worklet.
 */
export function roomResponses(nodes: ReturnType<typeof audioNodes>, source: AudioNode, sink: GainNode,
  signal: AbortSignal, openImpulse: Impulse, onProcessorFailure?: () => void) {
  const { ctx, gain } = nodes
  const failure = sceneFailure(ctx)
  const state = { ...vintageRoom.defaults, loudness: 1 }
  let extraOversampling = false, releaseTankDrive = false, audioClockRooms = false
  let room = 0, stretch = 100, enabled = false, revision = 0
  let paused = false
  let registered = false, pending: Promise<void> | undefined
  let filter: Float64Array | undefined

  function adjust(level: GainNode, value: number) {
    if (ctx.currentTime === 0) nodes.initialize(level.gain, value)
    else nodes.set(level.gain, value, .019)
  }
  function impulse() {
    const level = gain(playing || fading ? 0 : 1), stop = new AbortController()
    const select = openImpulse(level, stop.signal)
    level.connect(sink)
    return {
      level, select,
      close() {
        stop.abort()
        level.disconnect()
      },
    }
  }
  function failed() {
    failure.note()
    if (!signal.aborted) onProcessorFailure?.()
  }
  function circuit(model: number) {
    filter ??= valveTable(ctx.sampleRate)
    const level = gain(0)
    const processor = new AudioWorkletNode(ctx, tankName, {
      channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [2],
      processorOptions: { ...state, audioTankModel: model, filter, extraOversampling },
    })
    processor.onprocessorerror = () => {
      if (playing?.processor !== processor || signal.aborted) return
      failed()
      playing.close()
      playing = undefined
      sync()
    }
    source.connect(processor).connect(level).connect(sink)
    return {
      processor, level, model, revision, releaseTankDrive,
      readValves: meterReader(processor.port, { values: new Float32Array(2) }),
      close() {
        processor.port.onmessage = null
        processor.onprocessorerror = null
        processor.port.postMessage('close')
        processor.port.close()
        source.disconnect(processor)
        processor.disconnect()
        level.disconnect()
      },
    }
  }

  let ir: ReturnType<typeof impulse> | undefined, park: (() => void) | undefined
  let playing: ReturnType<typeof circuit> | undefined, fading: (() => void) | undefined
  function releaseIR() {
    ir?.close()
    ir = undefined
    park = undefined
  }
  function ordinary(amount: number) {
    if (!amount) {
      if (ir && !park) {
        adjust(ir.level, 0)
        if (!ctx.currentTime) releaseIR()
        else park = afterFade(ctx, .22, releaseIR)
      }
      return
    }
    park?.()
    park = undefined
    ir ??= impulse()
    adjust(ir.level, amount)
    return ir.select(room, stretch)
  }
  function retire() {
    const last = playing
    if (!last) return
    playing = undefined
    if (!ctx.currentTime) return last.close()
    adjust(last.level, 0)
    // Hosts without cancelAndHoldAtTime start the fade a little later.
    // Keep the old input intact until that point on the audio clock.
    const release = () => last.processor.port.postMessage('retire')
    const wait = last.releaseTankDrive && nodes.lead ? afterFade(ctx, 0, release) : undefined
    if (last.releaseTankDrive && !wait) release()
    const done = (stopped = false) => {
      wait?.()
      last.close()
      fading = undefined
      sync(stopped && audioClockRooms)
    }
    // A third tank may be waiting. In an export its worklet starts only where the
    // render stops, and until then the tank before it has to take the input.
    const cancel = atRenderStop(ctx, ctx.currentTime + .2, () => done(true)) ?? afterFade(ctx, .2, done)
    fading = () => {
      wait?.()
      cancel()
      last.close()
    }
  }
  function sync(tankOnly = false) {
    if (signal.aborted || paused) return
    const chosen = enabled && state.audioTankBlend > 0 && registered && !failure.lasts ? Math.round(state.audioTankModel) : 0
    const switching = (playing?.model ?? 0) !== chosen
    if (tankOnly && !switching) return
    // A move through Impulse or zero blend can leave just the outgoing
    // voice. Music can start a short cue in the free slot immediately.
    if (switching && (!fading || (audioClockRooms && !playing))) {
      retire()
      if (chosen) {
        try {
          playing = circuit(chosen)
        } catch {
          failed()
        }
      }
    }
    const part = playing && chosen ? state.audioTankBlend / 100 : 0
    if (playing) {
      adjust(playing.level, Math.sin(part * Math.PI / 2))
      if (playing.model === chosen && playing.revision !== revision) {
        playing.processor.port.postMessage(state)
        playing.revision = revision
      }
    }
    // Only song updates can return a pending resize to the export. They
    // already chose the impulse while the tank waited. If a new circuit
    // failed, bring the existing response up without reselecting it.
    // A new fallback can load at the next song update during the fade.
    if (tankOnly) {
      if (failure.lasts && ir && !park) adjust(ir.level, 1)
      return
    }
    // On initial offline setup wait for installation instead of allocating
    // a large, completely inaudible convolver. A failed module restores it.
    if (pending && !ir && !ctx.currentTime && state.audioTankBlend === 100 && state.audioTankModel >= .5) return
    return ordinary(enabled && part < 1 ? Math.cos(part * Math.PI / 2) : 0)
  }
  signal.addEventListener('abort', () => {
    park?.()
    releaseIR()
    fading?.()
    playing?.close()
    playing = undefined
  }, { once: true })

  function update(s: Frame, active: boolean) {
    if (signal.aborted) return
    extraOversampling = !!s.extraOversampling
    releaseTankDrive = !!s.releaseTankDrive
    audioClockRooms = !!s.audioClockRooms
    paused = false
    enabled = active
    room = Math.round(s.audioRoom)
    stretch = Math.round(s.audioSize)
    if (state.loudness !== (s.loudness ?? 1)) {
      state.loudness = s.loudness ?? 1
      revision++
    }
    for (const key of tankFields) {
      const value = s[key] ?? vintageRoom.defaults[key]
      if (state[key] === value) continue
      state[key] = value
      if (key !== 'audioTankBlend') revision++
    }
    const requested = enabled && state.audioTankModel >= .5 && state.audioTankBlend > 0
    if (requested && !ctx.audioWorklet) onProcessorFailure?.()
    if (requested && ctx.audioWorklet && !pending && !registered && !failure.lasts) {
      pending = install(ctx).then(() => { registered = true }, failed).then(() => {
        pending = undefined
        return sync()
      })
    }
    const ready = sync()
    return pending ?? ready
  }
  function readValves() {
    if (!enabled || !state.audioTankBlend || playing?.model !== Math.round(state.audioTankModel)) return
    return playing.readValves()
  }
  // An insert can remain alive briefly during bypass. Let the old fade
  // finish, but wait for fresh settings before opening another voice.
  function pause() { paused = true }
  /** True while a tank that is turned up has no processor. Asking changes nothing. */
  function lost() {
    return enabled && state.audioTankModel >= .5 && state.audioTankBlend > 0 && (!ctx.audioWorklet || failure.lasts)
  }
  return Object.assign(update, { readValves, pause, lost })
}
