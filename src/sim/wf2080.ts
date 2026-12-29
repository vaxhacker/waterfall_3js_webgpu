import { moodOf, writtenRoot } from '@waterfallsim/studio/scene/mood-design'
import { audioModule } from '@waterfallsim/studio/scene/audio-module'
import type { PulseClock } from '@waterfallsim/studio/scene/pulse-clock'
import type { InstrumentVoice, VoiceNodes, VoiceReading } from '@waterfallsim/studio/scene/voice'
import { barsOf, soundOf, wf2080, wfSounds, type Wf2080Key, type Wf2080Settings, type WfSound } from '@waterfallsim/studio/scene/wf2080-design'
import { waveOf, wfFrame, wfProcessor, wfSource, type WfMessage } from '@waterfallsim/studio/scene/wf2080-processor'
import { wfSteps } from '@waterfallsim/studio/scene/wf2080-score'
import { computeWave, loopRate, type LoopZone } from '@waterfallsim/studio/scene/wf2080-waves'

export interface WfReading extends VoiceReading {
  state: 'loading' | 'active' | 'unavailable'
  /** The sound being heard. A new choice waits for its loops. */
  sound: number
  bar: number
}

const keys = [...Object.keys(wf2080.defaults) as Wf2080Key[], 'audioRoot'] as const
const script = (source: string) => URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))

const install = audioModule(wfSource)

interface Deck {
  send(message: WfMessage, transfer?: Transferable[]): void
  loaded(): void
  fail(): void
}

/** Compute loops away from the page and the audio thread. The result moves
 * straight on to the audio thread, where every deck of the context finds it,
 * so only one copy of a wave ever exists. */
function createLoops() {
  const asked = new Set<number>(), arrived = new Set<number>(), decks = new Set<Deck>()
  let worker: Worker | undefined, url = ''
  function stop() {
    worker?.terminate()
    URL.revokeObjectURL(url)
    worker = undefined
    for (const wave of asked) if (!arrived.has(wave)) asked.delete(wave)
  }
  function open() {
    url = script(`const wave=${computeWave.toString()};onmessage=({data})=>{` +
      `const zones=wave(data,${loopRate});postMessage({wave:data,zones},zones.map(z=>z.data.buffer))}`)
    const opened = new Worker(url)
    opened.onmessage = ({ data }: MessageEvent<{ wave: number; zones: LoopZone[] }>) => {
      [...decks].at(-1)?.send(data, data.zones.map(z => z.data.buffer))
      arrived.add(data.wave)
      if (arrived.size === asked.size) stop()
      for (const deck of decks) deck.loaded()
    }
    opened.onerror = () => {
      stop()
      for (const deck of decks) deck.fail()
    }
    return opened
  }
  return {
    arrived, join: (deck: Deck) => { decks.add(deck) },
    ask(wave: number) {
      if (asked.has(wave)) return
      asked.add(wave)
      worker ??= open()
      worker.postMessage(wave)
    },
    leave(deck: Deck) {
      if (decks.delete(deck) && !decks.size && worker) stop()
    },
  }
}
const shared = new WeakMap<BaseAudioContext, ReturnType<typeof createLoops>>()

/** The voice rack builds this when Volume first leaves zero. Until then no
 * loop is computed and no code reaches the audio thread. */
export function createWf2080(
  { ctx, gain, set }: VoiceNodes, destination: AudioNode, clock?: PulseClock,
): InstrumentVoice {
  const bus = gain(0)
  bus.connect(destination)
  const current = {} as Wf2080Settings & { writtenRoot: number }
  const loops = shared.get(ctx) ?? createLoops()
  shared.set(ctx, loops)
  const reading: WfReading = { state: 'loading', time: 0, sound: 0, bar: 0 }
  let node: AudioWorkletNode | undefined
  // The lookahead is shorter than one bar. Keep its downbeat separate
  // from the chord being heard, even when opening mid-playback.
  let bar = Math.max(0, Math.floor((clock?.stepAt(ctx.currentTime) ?? 0) / 16))
  const ahead = clock?.points.find(p => p.step % 16 === 0 && p.swung > ctx.currentTime)
  let queued = ahead && { bar: ahead.step / 16, when: ahead.swung }
  let resting = false, closed = false
  let playing: WfSound | undefined
  let ready: Promise<void> | undefined

  const send = (message: WfMessage, transfer: Transferable[] = []) => node?.port.postMessage(message, transfer)
  let settle = () => {}
  /** Disconnecting alone would leave the processor running. */
  function detach() {
    loops.leave(deck)
    send('close')
    node?.disconnect()
    node?.port.close()
    node = undefined
    settle()
  }
  function fail() {
    reading.state = 'unavailable'
    detach()
  }
  const here = () => soundOf(current).layers.every(layer => loops.arrived.has(waveOf(layer)))
  const deck: Deck = {
    send, fail,
    loaded() {
      if (!here()) return
      reading.state = 'active'
      if (playing !== soundOf(current)) refresh()
      settle()
    },
  }

  function advance() {
    if (queued && queued.when <= ctx.currentTime) {
      bar = queued.bar
      queued = undefined
    }
  }
  function schedule(s: Wf2080Settings) {
    if (!playing || !queued) return
    const bars = barsOf(playing, s)
    if (bars && queued.bar % bars === 0) send({ when: queued.when, notes: wfSteps(playing, s, queued.bar) })
  }
  /** Sending a sound replaces the processor's queue. Retune the current
   * chord immediately, then put back the next one at its original time. */
  function refresh() {
    if (!node) return
    const wanted = soundOf(current)
    for (const layer of wanted.layers) loops.ask(waveOf(layer))
    // Keep the old sound until all four loops of the new one are here.
    if (!playing || here()) playing = wanted
    reading.sound = wfSounds.indexOf(playing)
    advance()
    send({ sound: reading.sound, frame: wfFrame(playing, current), notes: wfSteps(playing, current, bar) })
    schedule(current)
  }
  async function start() {
    try {
      await install(ctx)
      if (closed || ctx.state === 'closed') return
      node = new AudioWorkletNode(ctx, wfProcessor, {
        numberOfInputs: 0, outputChannelCount: [2],
        processorOptions: { sourceRate: loopRate },
      })
      node.onprocessorerror = fail
      node.connect(bus)
      const loaded = new Promise<void>(done => { settle = done })
      loops.join(deck)
      refresh()
      if (resting) send('rest')
      deck.loaded()
      await loaded
    } catch {
      fail()
    }
  }
  return {
    get ready() { return ready },
    update(s: Wf2080Settings) {
      if (closed) return
      // A new scale changes held notes, even when the key stays put.
      const root = writtenRoot(s)
      let anew = resting || moodOf(s) !== moodOf(current), turned = root !== current.writtenRoot
      current.writtenRoot = root
      current.audioMood = s.audioMood
      resting = false
      const bars = playing && barsOf(playing, current)
      for (const key of keys) {
        if (current[key] === s[key]) continue
        current[key] = s[key]
        if (key === 'audioWf2080Sound') anew = true
        else turned ||= key !== 'audioWf2080'
      }
      set(bus.gain, s.audioWf2080 / 100)
      ready ??= start()
      // Another count of bars to a chord can make this bar a different one.
      if (anew || (playing && barsOf(playing, current) !== bars)) refresh()
      else if (turned && playing) send({ frame: wfFrame(playing, current) })
    },
    pulse(s: Wf2080Settings, step, when) {
      if (closed) return
      advance()
      const next = Math.floor(step / 16)
      if (next === bar || next === queued?.bar) return
      if (step % 16 === 0) {
        queued = { bar: next, when }
        schedule(s)
        return
      }
      // The clock skipped a downbeat. Join the current chord, even if
      // several bars went by, without striking a held chord again.
      const bars = playing && barsOf(playing, s)
      // With four bars per chord, bars 4 and 7 belong to group 1. A jump from 7 to
      // 13 crosses two boundaries and enters group 3 directly, with no attack for
      // the missed group.
      if (playing && bars && Math.floor(bar / bars) !== Math.floor(next / bars)) {
        send({ when: ctx.currentTime, notes: wfSteps(playing, s, next) })
      }
      bar = next
    },
    read() {
      advance()
      reading.bar = bar
      reading.time = ctx.currentTime
      return reading
    },
    silence() {
      advance()
      queued = undefined
      resting = true
      set(bus.gain, 0, 0.02)
      send('rest')
    },
    close() {
      if (closed) return
      closed = true
      detach()
      bus.disconnect()
    },
  }
}
