import type { PulseClock } from './pulse-clock'
import type { InstrumentVoice, VoiceNodes, VoiceReading } from './voice'
import { barsOf, soundOf, wf2080, wfSounds, type Wf2080Key, type Wf2080Settings, type WfSound } from './wf2080-design'
import { waveOf, wfFrame, wfProcessor, wfSource, type WfMessage } from './wf2080-processor'
import { wfNotes } from './wf2080-score'
import { computeWave, loopRate, type LoopZone } from './wf2080-waves'

export interface WfReading extends VoiceReading {
  state: 'loading' | 'active' | 'unavailable'
  /** The sound being heard. A new choice waits for its loops. */
  sound: number
  bar: number
  /** Held pitches in Hz for each layer, before its own octave. */
  notes: readonly (readonly number[])[]
}

const modules = new WeakMap<BaseAudioContext, Promise<void>>()
const keys = [...Object.keys(wf2080.defaults) as Wf2080Key[], 'audioRoot'] as const
const script = (source: string) => URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))

async function install(ctx: BaseAudioContext) {
  // Chrome refuses audio modules from blobs on a page opened as a file, as
  // the offline edition is. The same code in a data address loads there.
  if (origin === 'null') return ctx.audioWorklet.addModule(`data:text/javascript,${encodeURIComponent(wfSource())}`)
  const url = script(wfSource())
  try {
    await ctx.audioWorklet.addModule(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Compute loops away from the page and the audio thread. The result moves
 * straight on to the audio thread, so only one copy of a wave ever exists. */
function waveWorker(receive: (wave: number, zones: LoopZone[]) => void, fail: () => void) {
  const url = script(`const wave=${computeWave.toString()};onmessage=({data})=>{` +
    `const zones=wave(data,${loopRate});postMessage({wave:data,zones},zones.map(z=>z.data.buffer))}`)
  const worker = new Worker(url)
  worker.onmessage = ({ data }: MessageEvent<{ wave: number; zones: LoopZone[] }>) => receive(data.wave, data.zones)
  worker.onerror = fail
  return {
    ask: (wave: number) => worker.postMessage(wave),
    close() {
      worker.terminate()
      URL.revokeObjectURL(url)
    },
  }
}

/** The voice rack builds this when Volume first leaves zero. Until then no
 * loop is computed and no code reaches the audio thread. */
export function createWf2080(
  { ctx, gain, set }: VoiceNodes, destination: AudioNode, clock?: PulseClock,
): InstrumentVoice {
  const bus = gain(0)
  bus.connect(destination)
  const current = {} as Wf2080Settings
  const asked = new Set<number>(), arrived = new Set<number>()
  const reading: WfReading = { state: 'loading', time: 0, sound: 0, bar: 0, notes: [] }
  let node: AudioWorkletNode | undefined
  let bar = Math.max(0, Math.floor((clock?.points.at(-1)?.step ?? 0) / 16))
  let resting = false, closed = false
  let playing: WfSound | undefined
  let ready: Promise<void> | undefined

  const send = (message: WfMessage, transfer: Transferable[] = []) => node?.port.postMessage(message, transfer)
  function fail() {
    reading.state = 'unavailable'
    node?.disconnect()
    node = undefined
  }
  let settle = () => {}
  const loops = waveWorker((wave, zones) => {
    send({ wave, zones }, zones.map(z => z.data.buffer))
    arrived.add(wave)
    if (arrived.size < asked.size) return
    reading.state = 'active'
    if (playing !== soundOf(current)) refresh()
    settle()
  }, () => {
    fail()
    settle()
  })

  function refresh() {
    if (!node) return
    const wanted = soundOf(current), waves = wanted.layers.map(waveOf)
    for (const wave of waves) {
      if (asked.has(wave)) continue
      asked.add(wave)
      loops.ask(wave)
    }
    // Keep the old sound until all four loops of the new one are here.
    if (!playing || waves.every(wave => arrived.has(wave))) playing = wanted
    reading.sound = wfSounds.indexOf(playing)
    reading.bar = bar
    reading.notes = wfNotes(playing, current, bar)
    send({ sound: reading.sound, frame: wfFrame(playing, current), notes: wfNotes(playing, current, bar) })
  }
  async function start() {
    try {
      if (!modules.has(ctx)) modules.set(ctx, install(ctx))
      await modules.get(ctx)
      if (closed || ctx.state === 'closed') return
      node = new AudioWorkletNode(ctx, wfProcessor, {
        numberOfInputs: 0, outputChannelCount: [2],
        processorOptions: { sourceRate: loopRate },
      })
      node.onprocessorerror = fail
      node.connect(bus)
      const loaded = new Promise<void>(done => { settle = done })
      refresh()
      if (resting) send('rest')
      await loaded
    } catch {
      fail()
    }
  }
  return {
    get ready() { return ready },
    update(s: Wf2080Settings) {
      if (closed) return
      let changed = resting
      resting = false
      for (const key of keys) {
        if (current[key] === s[key]) continue
        current[key] = s[key]
        changed ||= key !== 'audioWf2080'
      }
      set(bus.gain, s.audioWf2080 / 100)
      ready ??= start()
      if (changed) refresh()
    },
    pulse(s: Wf2080Settings, step, when) {
      if (step % 16 || closed) return
      reading.bar = bar = step / 16
      const bars = playing && barsOf(playing, s)
      if (!playing || !bars || bar % bars) return
      reading.notes = wfNotes(playing, s, bar)
      send({ when, notes: wfNotes(playing, s, bar) })
    },
    read() {
      reading.time = ctx.currentTime
      return reading
    },
    silence() {
      resting = true
      set(bus.gain, 0, 0.02)
      send('rest')
    },
    close() {
      if (closed) return
      closed = true
      settle()
      loops.close()
      send('close')
      node?.disconnect()
      node?.port.close()
      node = undefined
      bus.disconnect()
    },
  }
}
