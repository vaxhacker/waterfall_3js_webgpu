import type { PulseClock } from './pulse-clock'
import type { InstrumentVoice, VoiceNodes, VoiceReading } from './voice'
import { toneKey, toneNumbers, wf2080, type Wf2080, type Wf2080Settings } from './wf2080-design'
import { wfFrame, wfProcessor, wfSource, type WfMessage } from './wf2080-processor'
import { wfNotes } from './wf2080-score'
import { computeWave, loopRate, type LoopZone } from './wf2080-waves'

export interface WfReading extends VoiceReading {
  state: 'loading' | 'active' | 'unavailable'
  /** Held pitches in Hz for each tone, before its own tuning. */
  notes: readonly (readonly number[])[]
}

// These widen to VoiceBuilder once the dials join the shared sound design.
export interface WfVoice extends Omit<InstrumentVoice, 'update' | 'pulse' | 'read'> {
  update(s: Wf2080Settings, sceneTime: number): void
  pulse(s: Wf2080Settings, step: number, when: number): void
  read(): WfReading
}

const modules = new WeakMap<BaseAudioContext, Promise<void>>()
const keys = [...Object.keys(wf2080.defaults) as (keyof Wf2080)[], 'audioRoot'] as const
const script = (source: string) => URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))

async function install(ctx: BaseAudioContext) {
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
): WfVoice {
  const bus = gain(0)
  bus.connect(destination)
  const current = {} as Wf2080Settings
  const asked = new Set<number>()
  const reading: WfReading = { state: 'loading', time: 0, notes: [] }
  let node: AudioWorkletNode | undefined
  let bar = Math.max(0, Math.floor((clock?.points.at(-1)?.step ?? 0) / 16))
  let resting = false, closed = false, received = 0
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
    if (++received < asked.size) return
    reading.state = 'active'
    settle()
  }, () => {
    fail()
    settle()
  })

  function refresh() {
    if (!node) return
    for (const n of toneNumbers) {
      const wave = Math.round(current[toneKey('Wave', n)])
      if (asked.has(wave)) continue
      asked.add(wave)
      loops.ask(wave)
    }
    reading.notes = wfNotes(current, bar)
    send({ frame: wfFrame(current), notes: wfNotes(current, bar) })
  }
  async function start() {
    try {
      if (!modules.has(ctx)) modules.set(ctx, install(ctx))
      await modules.get(ctx)
      if (closed || ctx.state === 'closed') return
      node = new AudioWorkletNode(ctx, wfProcessor, {
        numberOfInputs: 0, outputChannelCount: [2],
        processorOptions: { frame: wfFrame(current), sourceRate: loopRate },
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
    update(s) {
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
    pulse(s, step, when) {
      if (step % 16 || closed) return
      bar = step / 16
      if (bar % Math.max(1, Math.round(s.audioWf2080Bars))) return
      reading.notes = wfNotes(s, bar)
      send({ when, notes: wfNotes(s, bar) })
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
