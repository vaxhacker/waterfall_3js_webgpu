import { audioNodes, atAudioTime, stereoAnalysers } from './audio-nodes'
import { traceSeconds, type PanFordReading } from './pan-ford'
import { tailProcessor, tailSource, type TailShape } from './pan-ford-kernel'
import { longestReturn, returnSeconds, type PanFordDesign } from './pan-ford-design'

// PAN•FORD's reverb is a private return that no scene owns. Each scene deck
// feeds it through its own side of the crossfader. When the deck retires, the
// ringing network stays in the graph on the same wire at the same level, then
// removes itself. Nothing is copied, retriggered or crossfaded at the join.

type TailDesign = Pick<PanFordDesign,
  'audioPanFordTail' | 'audioPanFordTailDecay' | 'audioPanFordDamp' | 'audioPanFordSync' | 'audioPanFordBeats' |
  'audioPanFordTime' | 'audioPanFordSpace'> & { audioTempo: number }
const shapeOf = (s: TailDesign): TailShape => ({
  spring: s.audioPanFordTail >= 0.5,
  decay: s.audioPanFordTailDecay,
  damp: 5200 * 0.08 ** (s.audioPanFordDamp / 100),
  time: returnSeconds(s, s.audioTempo),
})

// A held note gathers in the hall for as long as it decays. Turn a longer
// one down a little, so Tail decay changes the length more than the level.
const loudness = ({ spring, decay }: TailShape) => spring ? 0.95 : 0.62 * (6 / (6 + decay)) ** 0.35

const modules = new WeakMap<BaseAudioContext, Promise<void>>()
async function install(ctx: BaseAudioContext) {
  const url = URL.createObjectURL(new Blob([tailSource()], { type: 'text/javascript' }))
  try {
    await ctx.audioWorklet.addModule(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** One processor holds the whole network, so a ringing tail is one node. A
 * browser without audio worklets plays the instrument dry. */
function network(input: AudioNode, output: AudioNode, initial: TailShape) {
  const ctx = input.context
  let node: AudioWorkletNode | undefined
  let shape = initial, closed = false
  function detach() {
    if (!node) return
    input.disconnect(node)
    node.disconnect()
    node.port.postMessage('close')
    node.port.close()
    node.onprocessorerror = null
    node = undefined
  }
  async function start() {
    try {
      let module = modules.get(ctx)
      if (!module) {
        module = install(ctx)
        modules.set(ctx, module)
      }
      await module
      if (closed || ctx.state === 'closed') return
      node = new AudioWorkletNode(ctx, tailProcessor, {
        channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [2],
        processorOptions: { shape, longest: longestReturn },
      })
      node.onprocessorerror = detach
      input.connect(node).connect(output)
    } catch {
      detach()
    }
  }
  return {
    ready: start(),
    tune(next: TailShape) {
      const same = (Object.keys(next) as (keyof TailShape)[]).every(key => next[key] === shape[key])
      shape = next
      if (!same) node?.port.postMessage(next)
    },
    close() {
      closed = true
      detach()
    },
  }
}

/** Networks that outlive their deck. Older ones make room for newer ones. */
export const maxRinging = 3
/** Nothing rings on for longer than this after its deck has gone. */
export const longestTail = 42
const passing = 0.6

type Room = ReturnType<typeof createRoom>
function createRoom(ctx: BaseAudioContext, bus: AudioNode, shape: TailShape, onClose: (room: Room) => void) {
  const nodes = audioNodes(ctx)
  const { gain, set, initialize } = nodes
  const input = gain(1), wet = gain(0), strip = gain(0), master = gain(0)
  wet.connect(strip).connect(master).connect(bus)
  const engine = network(input, wet, shape)
  let current = shape
  let volume = 0, trim = 0, stripLevel = 0
  let first = true, fading = false, closed = false
  let tap: AudioNode | undefined
  let meter: ReturnType<typeof stereoAnalysers> | undefined
  let cancel: (() => void) | undefined
  function close() {
    if (closed) return
    closed = true
    cancel?.()
    meter?.disconnect()
    engine.close()
    for (const node of [input, wet, strip, master]) node.disconnect()
    onClose(room)
  }
  const room = {
    input,
    ready: engine.ready,
    get fading() { return fading },
    get spring() { return current.spring },
    /** A wild jump in time or decay would tear the sound already inside. */
    fits(next: TailShape) {
      return next.spring === current.spring && Math.abs(Math.log2(next.decay / current.decay)) < 0.6 &&
        (!next.spring || Math.abs(Math.log2(next.time / current.time)) < 0.25)
    },
    tune(next: TailShape, mix: number) {
      if (closed || fading) return
      current = next
      engine.tune(next)
      ;(first ? initialize : set)(wet.gain, mix / 100 * loudness(next))
    },
    /** `strips` follows the channel. The deck's output is its Master fader
     * times a trim for the distance and flow of its scene. */
    level(strips: number, fader: number, scale: number) {
      if (closed || fading) return
      stripLevel = strips
      volume = fader
      trim = scale
      if (first) {
        initialize(strip.gain, strips)
        initialize(master.gain, fader * scale)
      } else {
        set(strip.gain, strips, 0.009)
        set(master.gain, fader * scale)
      }
      first = false
    },
    /** After the handoff only the Master fader still applies, and it can
     * lower the tail but never swell it. Mute and a solo in the new scene
     * belong to that scene's own channels. */
    follow(fader: number, silent: boolean) {
      if (closed || fading) return
      set(master.gain, trim * Math.min(volume, fader))
      set(strip.gain, silent ? 0 : stripLevel, 0.009)
    },
    meterInto(node: AudioNode | undefined) {
      if (tap === node || closed) return
      if (tap) strip.disconnect(tap)
      if (node) strip.connect(node)
      tap = node
    },
    /** The deck has gone. Keep the network until it has fallen past 90 dB. */
    ring() {
      if (closed || fading || cancel) return
      const life = Math.min(longestTail, 1.5 * current.decay + (current.spring ? current.time : 0.3))
      cancel = atAudioTime(ctx, ctx.currentTime + life, () => {
        cancel = undefined
        room.fade(0.2)
      })
    },
    /** Every deliberate end goes through here: clear, pause, off, or no room. */
    fade(constant = 0.05) {
      if (closed || fading) return
      fading = true
      cancel?.()
      set(master.gain, 0, constant)
      cancel = atAudioTime(ctx, ctx.currentTime + Math.max(0.05, constant * 8), () => {
        cancel = undefined
        close()
      })
    },
    read() {
      meter ??= stereoAnalysers(ctx, wet, traceSeconds)
      return meter
    },
    close,
  }
  return room
}

export type TailSeat = ReturnType<ReturnType<typeof tailPool>['seat']>

export function tailPool(ctx: BaseAudioContext, bus: AudioNode) {
  const live = new Set<Room>()
  /** Oldest first. */
  const ringing: Room[] = []
  let fader = Infinity
  let auditioning = false
  function gone(room: Room) {
    live.delete(room)
    const i = ringing.indexOf(room)
    if (i >= 0) ringing.splice(i, 1)
  }
  function release(room: Room) {
    live.delete(room)
    ringing.push(room)
    room.ring()
    const heard = ringing.filter(r => !r.fading)
    for (const old of heard.slice(0, Math.max(0, heard.length - maxRinging))) old.fade(passing / 8)
  }
  function refresh() {
    for (const room of ringing) room.follow(fader, auditioning)
  }

  /** One deck's place at the pool. `side` is the deck's side of the
   * crossfader, so a tail is excited exactly as much as its scene is heard. */
  function seat(side: () => AudioNode) {
    let room: Room | undefined
    let input: AudioNode | undefined
    let source: AudioNode | undefined
    // Shut until the player lets a note through. Most notes stay dry.
    const gate = ctx.createGain()
    gate.gain.value = 0
    let opener: AudioNode | undefined
    function openWith(next: AudioNode | undefined) {
      if (opener === next) return
      opener?.disconnect(gate.gain)
      opener = next
      opener?.connect(gate.gain)
    }
    let leaving = false, idleSince = Infinity
    function drop() {
      if (!room) return
      const old = room
      room = undefined
      old.meterInto(undefined)
      release(old)
    }
    return {
      get active() { return !!room },
      /** `strip` is the audible channel gain. `scale` times Master is the
       * output of the deck. `volume` is that Master, held to the listener's own
       * limit. `echo` opens the way in, note by note. */
      update(
        s: TailDesign & { audioPanFord: number }, volume: number,
        from: AudioNode, echo: AudioNode | undefined, strip: number, scale: number, meter?: () => AudioNode,
      ) {
        if (leaving) {
          room?.follow(fader, auditioning)
          return
        }
        const wanted = s.audioPanFord > 0 && s.audioPanFordSpace > 0
        if (!wanted) {
          if (!room) return
          // A scene loaded over this one, or a fader at zero. Ring on.
          room.follow(fader, auditioning)
          idleSince = Math.min(idleSince, ctx.currentTime)
          if (ctx.currentTime - idleSince >= 0.5) drop()
          return
        }
        idleSince = Infinity
        if (!input) {
          input = side()
          gate.connect(input)
        }
        openWith(echo)
        if (source !== from) {
          source?.disconnect(gate)
          source = from
          source.connect(gate)
        }
        const shape = shapeOf(s)
        if (room?.fading) room = undefined
        else if (room && !room.fits(shape)) drop()
        if (!room) {
          // Whatever the previous network still holds rings on by itself.
          input.disconnect()
          room = createRoom(ctx, bus, shape, gone)
          live.add(room)
          input.connect(room.input)
        }
        room.tune(shape, s.audioPanFordSpace)
        room.level(strip, volume, scale)
        room.meterInto(meter?.())
      },
      /** The scene is on its way out. Hold the tail exactly as it is. */
      leave(on: boolean) {
        leaving = on
      },
      get ready() { return room?.ready },
      read: () => room?.read(),
      close() {
        drop()
        openWith(undefined)
        source?.disconnect(gate)
        source = undefined
        gate.disconnect()
        input?.disconnect()
      },
    }
  }
  return {
    seat,
    get sounding() { return live.size > 0 || ringing.some(room => !room.fading) },
    get count() { return live.size + ringing.length },
    /** The Master fader of the scene now playing. */
    follow(level: number, audition = false) {
      if (level === fader && audition === auditioning) return
      fader = level
      auditioning = audition
      refresh()
    },
    /** End what earlier scenes left behind. A tail being played goes on. */
    hush() {
      for (const room of ringing) room.fade()
    },
    /** The newest tail without a deck, for the display. */
    read: () => ringing.findLast(room => !room.fading)?.read(),
    clear(constant = 0.05) {
      for (const room of [...live, ...ringing]) room.fade(constant)
    },
    close() {
      for (const room of [...live, ...ringing]) room.close()
    },
  }
}

/** Add the tail to what the instrument's window reads. It can be all there
 * is, once the scene that played it has gone. */
export function withTail(
  voice: PanFordReading | undefined, tap: ReturnType<typeof stereoAnalysers> | undefined,
): PanFordReading | undefined {
  if (!tap) return voice
  let energy = 0
  for (const ear of [1, 0]) {
    tap.meters[ear]!.getFloatTimeDomainData(tap.samples)
    for (let i = tap.start; i < tap.samples.length; i++) energy += tap.samples[i]! ** 2
  }
  const { context } = tap.meters[0]!
  return {
    time: context.currentTime, rate: context.sampleRate, ...voice,
    traces: { ...voice?.traces, tail: tap.samples },
    bloom: Math.sqrt(energy / (2 * (tap.samples.length - tap.start))),
  }
}
