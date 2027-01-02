import { audioProcessorFailure } from '@waterfallsim/sdk/audio/kernel'
import { failRender } from '@waterfallsim/sdk/audio/render'
import { audioModule, sceneFailure } from '@waterfallsim/sdk/audio/module'
import { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { afterFade } from '@waterfallsim/studio/scene/audio-timing'
import { holeFields, type HoleFrame } from '@waterfallsim/studio/scene/blkhole-design'
import { type HoleRecall, holeProcessor, holeSource } from '@waterfallsim/studio/scene/blkhole-processor'
import { atRate, hasSong, soundShelf, type HeldSound } from '@waterfallsim/studio/scene/held-sound'

const install = audioModule(holeSource)

/** The name of a strip's tank among the held sounds of a song. A further copy of the
 * effect gives its own name in place of the strip. */
export const holeName = (strip: string) => 'BLKH0LE ' + strip

// Retiring a dry tank must not lose a Freeze captured during this render.
// Each file starts with its own view of the song and never writes back.
function freezeShelf(ctx: BaseAudioContext, name: string, strip?: string) {
  const shared = soundShelf(ctx, holeName(name), strip)
  if (!('startRendering' in ctx)) return shared
  let held = shared.read()
  return {
    capture: shared.capture,
    pending: shared.pending,
    read: () => held,
    restored: () => false,
    keep(sound: Omit<HeldSound, 'rate'>) {
      held = { ...sound, rate: ctx.sampleRate }
    },
    drop() {
      held = undefined
    },
  }
}

/** A selected wet insert owns its entire blend. Only Mix at zero or
 * explicit bypass can open the dry wire while the tank is unavailable.
 * A moving rack crossfades sends into one shared, persistent tank.
 * With a strip, a frozen tail is kept in the song and outlives this output. */
export function blkholeInsert(destination: AudioNode, strip?: string, name = strip) {
  const ctx = destination.context
  const nodes = audioNodes(ctx)
  const inlet = nodes.gain(1), outlet = nodes.gain(0)
  const current = {} as HoleFrame
  const meters = { state: 'idle' as 'idle' | 'loading' | 'active' | 'unavailable', values: new Float32Array(4) }
  const paths = new Set<() => void>()
  const failure = sceneFailure(ctx)
  let node: AudioWorkletNode | undefined
  let connected = false
  let ready: Promise<void> | undefined
  let mix = 0, pending = false, generation = 0
  let retire: (() => void) | undefined
  // The live pedal never changes the stored Freeze bit or the undo history.
  let pedal = false, latched = false
  // Once the direct sound has played without the tank, it goes on until the tank is there.
  let played = false
  // The tank closes with its output, and when Mix or Bypass rests it.
  let shelf: ReturnType<typeof freezeShelf> | undefined
  // What the tank held when its input closed. The pedal closes it too.
  type Recording = { take: number; parts: Float32Array[] }
  let nextTake = 0, take = 0
  let capture: ReturnType<ReturnType<typeof freezeShelf>['capture']>
  let tail: Float32Array[] | undefined
  function store() {
    if (!tail || !latched || !shelf || shelf.restored() || shelf.read()?.parts === tail) return
    if (capture) {
      const request = capture
      capture = undefined
      request.finish({ parts: tail })
    } else shelf.keep({ parts: tail })
  }
  function publish() {
    // Thawing invalidates both queued replies. Zero denotes an already
    // frozen tank, including one restored by Undo, with no capture due.
    if (!pedal && current.audioHoleHold < .5) {
      take = ++nextTake
      tail = undefined
    } else if (take && latched && !tail && !capture) {
      const requested = take
      capture = shelf?.capture(() => {
        // Another output filled the shelf while our reply was in flight.
        if (take === requested) take = 0
      })
    }
    node?.port.postMessage({ ...current, audioHoleHold: pedal ? 1 : current.audioHoleHold, take })
  }
  function hold(down: boolean) {
    if (!node || !mix || pedal === down) return false
    pedal = down
    publish()
    return true
  }
  function adjust(parameter: AudioParam, value: number) {
    if (ctx.currentTime === 0) nodes.initialize(parameter, value)
    else nodes.set(parameter, value, .009)
  }
  function sync() {
    adjust(outlet.gain, node ? mix : 0)
    for (const route of paths) route()
  }
  function release(broken = false) {
    pedal = false
    generation++
    retire?.()
    retire = undefined
    if (node) {
      if (connected) inlet.disconnect(node)
      connected = false
      node.disconnect()
      node.onprocessorerror = null
      const port = node.port
      port.onmessageerror = null
      function requestClose() {
        try {
          port.postMessage('close')
          return true
        } catch (cause) {
          audioProcessorFailure(strip ? holeName(strip) : 'BLKH0LE', 'close failed', cause)
          return false
        }
      }
      // A Freeze message can already be on its way from this output. Drain
      // the port through the close acknowledgement, even after disconnect.
      if (broken) {
        // A dead processor cannot return a final Freeze. Settle any export
        // waiting on this take and never post another request on its port.
        capture?.finish()
        port.onmessage = null
        port.close()
      } else if (latched && shelf && !tail && !shelf.restored() && !shelf.read()) {
        const target = shelf, token = generation, request = capture, closing = take
        request?.retire()
        let last: Float32Array[] | undefined
        const done = () => {
          request?.finish()
          clearTimeout(timeout)
          port.onmessage = null
          port.close()
        }
        // A context that has already stopped may never acknowledge.
        const timeout = setTimeout(done, 1000)
        port.onmessage = ({ data }) => {
          if (data === 'closed') return done()
          // A replacement tank may already be waiting for this request.
          // Never let an old port replace a restored or more recent tail.
          if (!closing || data?.take !== closing || closing !== take || !latched || target.restored()) return
          if (token !== generation && !request?.current()) return
          if (target.read()?.parts !== last) return
          if (!last && request) request.finish({ parts: data.parts })
          else target.keep({ parts: data.parts })
          last = data.parts
        }
        if (!requestClose()) done()
      } else {
        capture?.finish()
        port.onmessage = null
        requestClose()
        port.close()
      }
      node = undefined
    }
    capture = undefined
    tail = undefined
    pending = false
    ready = undefined
    meters.values.fill(0)
    meters.state = 'idle'
  }
  function failed(cause: unknown) {
    const stage = meters.state === 'active' ? 'processing failed' : 'startup failed'
    const label = strip ? holeName(strip) : 'BLKH0LE'
    failRender(ctx, label)
    release(true)
    failure.note()
    meters.state = 'unavailable'
    sync()
    audioProcessorFailure(label, stage, cause)
  }
  async function load(token: number) {
    const expired = () => token !== generation || ctx.state === 'closed'
    meters.state = 'loading'
    try {
      await install(ctx)
      if (expired()) return
      if (name && hasSong(ctx)) shelf ??= freezeShelf(ctx, name, strip)
      const held = current.audioHoleHold >= .5
      // Freeze can have been released while nothing played.
      if (!held) shelf?.drop()
      const closing = held && shelf?.pending()
      if (closing) {
        await closing
        if (expired()) return
      }
      const sound = current.audioHoleHold >= .5 ? shelf?.read() : undefined
      take = current.audioHoleHold >= .5 ? 0 : ++nextTake
      node = new AudioWorkletNode(ctx, holeProcessor, {
        channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [2],
        processorOptions: { settings: current, held: sound && atRate(sound, ctx.sampleRate) },
      })
      // Ignore events from a tank retired by a scene change or Undo.
      node.onprocessorerror = node.port.onmessageerror = (event: Event) => {
        if (!expired()) failed(event)
      }
      node.port.onmessage = ({ data }: MessageEvent<Float32Array | Recording>) => {
        if ('parts' in data) {
          if (!take || data.take !== take || (!pedal && !latched) || shelf?.restored()) return
          tail = data.parts
          store()
          return
        }
        meters.values.set(data)
        pending = false
      }
      inlet.connect(node)
      connected = true
      node.connect(outlet)
      meters.state = 'active'
      sync()
    } catch (cause) {
      if (!expired()) failed(cause)
    }
  }
  function silence() {
    if (pedal) hold(false)
    played = true
    mix = 0
    sync()
    if (!ready || retire) return
    // A pending module has no tail to fade. Invalidate this activation
    // before its shared install can attach a tank to a bypassed strip.
    if (!node || ctx.currentTime === 0) release()
    else retire = afterFade(ctx, 0.22, release)
  }
  function update(frame: HoleFrame, enabled: boolean) {
    latched = frame.audioHoleHold >= .5
    if (!latched) {
      shelf?.drop()
      capture = undefined
    }
    if (!enabled || frame.audioHoleBypass >= .5 || !frame.audioHoleMix) return silence()
    retire?.()
    retire = undefined
    let changed = false
    for (const key of holeFields) {
      if (current[key] === frame[key]) continue
      current[key] = frame[key]
      changed = true
    }
    mix = frame.audioHoleMix / 100
    // Undo puts an earlier tail on the shelf. Take that one instead of a new copy.
    const sound = node && latched && shelf?.restored() ? shelf.read() : undefined
    if (meters.state === 'idle' || (meters.state === 'unavailable' && !failure.lasts)) ready = load(++generation)
    else if (node && sound) {
      // Reject any settled copy still coming from the pre-Undo tank.
      take = 0
      capture = undefined
      tail = undefined
      const recall: HoleRecall = { settings: current, held: atRate(sound, ctx.sampleRate) }
      node.port.postMessage(recall)
    } else if (node && changed) {
      publish()
      store()
    }
    sync()
  }
  function read() {
    if (node && mix && !pending) {
      pending = true
      node.port.postMessage('read')
    }
    return meters
  }
  function attach(target: AudioNode) {
    const input = nodes.gain(1), dry = nodes.gain(1), send = nodes.gain(paths.size ? 0 : 1)
    input.connect(dry).connect(target)
    input.connect(send).connect(inlet)
    outlet.connect(target)
    let audible = true
    const route = () => {
      const starting = played && meters.state === 'loading' && !('startRendering' in ctx)
      adjust(dry.gain, !audible ? 0 : !mix || node ? 1 - mix : +starting)
    }
    route()
    paths.add(route)
    return {
      input, feed: send.gain, attach, update, silence, read, hold,
      get ready() { return ready },
      /** Only while a tank is on its way. It is silent until then. */
      get starting() { return meters.state === 'loading' ? ready : undefined },
      get processing() { return !!node && mix > 0 },
      get unavailable() { return meters.state === 'unavailable' },
      get lost() { return mix > 0 && meters.state === 'unavailable' },
      route(open: boolean) {
        audible = open
        route()
      },
      close() {
        input.disconnect()
        dry.disconnect()
        send.disconnect()
        outlet.disconnect(target)
        paths.delete(route)
        if (!paths.size) release()
      },
    }
  }
  return attach(destination)
}
