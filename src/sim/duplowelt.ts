import { audioModule } from './audio-module'
import { duplowelt, tracks, type DuploScene } from './duplowelt-design'
import { duploFrame, duploKernel, type DuploFrame, type Hit } from './duplowelt-kernel'
import { duploCard, duploSound } from './duplowelt-sounds'
import { sampleRate as sourceRate, type LocalSample } from './local-samples'
import type { PulseClock } from './pulse-clock'
import type { InstrumentVoice, VoiceNodes, VoiceReading } from './voice'

export interface DuploReading extends VoiceReading {
  state: 'loading' | 'unavailable' | 'active'
}

type Beat = { step: number; when: number }
type Message = 'close' | 'rest' | { frame: DuploFrame } | { pad: number; velocity: number } | { slot: number; sample: Hit } | Beat
type Setup = { processorOptions: { frame: DuploFrame; samples: Hit[]; rate: number; beats: Beat[] } }
declare const sampleRate: number, currentTime: number
declare class AudioWorkletProcessor { readonly port: MessagePort }
declare function registerProcessor(name: string, processor: new (options: Setup) => AudioWorkletProcessor): void

function register(kernel: typeof duploKernel, name: string) {
  class Sampler extends AudioWorkletProcessor {
    private readonly beats: Beat[]
    private readonly voice: ReturnType<typeof duploKernel>
    private active = true
    private resting = false
    constructor({ processorOptions: { frame, samples, rate, beats } }: Setup) {
      super()
      this.beats = beats
      const voice = kernel(sampleRate, rate, frame, samples)
      this.voice = voice
      this.port.onmessage = ({ data }: MessageEvent<Message>) => {
        if (data === 'close') this.active = false
        else if (data === 'rest') {
          this.resting = true
          this.beats.length = 0
          voice.reset()
        } else if ('frame' in data) {
          this.resting = false
          voice.update(data.frame)
        } else if ('slot' in data) voice.replace(data.slot, data.sample)
        else if ('pad' in data) voice.hit(data.pad, data.velocity)
        else this.beats.push(data)
      }
    }
    process(_: Float32Array[][], [[left, right]]: [[Float32Array, Float32Array]]) {
      if (!this.active) return false
      if (this.resting) {
        left.fill(0)
        right.fill(0)
        return true
      }
      let cursor = 0
      while (this.beats.length) {
        const beat = this.beats[0]!
        const frame = Math.max(cursor, Math.round((beat.when - currentTime) * sampleRate))
        if (frame >= left.length) break
        this.voice.render(left, right, cursor, frame)
        this.voice.tick(beat.step)
        this.beats.shift()
        cursor = frame
      }
      this.voice.render(left, right, cursor)
      return true
    }
  }
  registerProcessor(name, Sampler)
}
const processor = 'cascade-duplowelt'
export const duploSource = () => `(${register.toString()})(${duploKernel.toString()}, '${processor}')`
const install = audioModule(duploSource)
const keys = [...Object.keys(duplowelt.defaults) as (keyof typeof duplowelt.defaults)[], 'audioRoot', 'audioTempo'] as const

/** Print one fresh bar at the present settings, without a microphone, the
 * channel strip, or any other deck. The captured phrase can now be pitched
 * and triggered like an isolated note. No future change re-records it. */
export function printBar(s: DuploScene): LocalSample {
  const voice = duploKernel(sourceRate, sourceRate, duploFrame(s), tracks.map((_, i) => duploSound(i)))
  const length = sourceRate * 15 / s.audioTempo
  const pcm = new Float32Array(Math.round(16 * length))
  const right = new Float32Array(pcm.length)
  for (let i = 0; i < 16; i++) {
    const at = (step: number) => Math.round(length * (step + (step % 2 ? s.audioSwing / 100 : 0)))
    voice.tick(i)
    const end = at(i + 1)
    for (let j = at(i); j < end; j += 128) voice.render(pcm, right, j, Math.min(end, j + 128))
  }
  let peak = 0
  for (let i = 0; i < pcm.length; i++) {
    pcm[i] = (pcm[i]! + right[i]!) * 0.5
    peak = Math.max(peak, Math.abs(pcm[i]!))
  }
  if (peak < 0.00001) throw Error('Unmute a track and add a step before printing.')
  for (let i = 0; i < pcm.length; i++) pcm[i] = pcm[i]! * (0.84 / peak) * Math.min(1, (pcm.length - i - 1) / 128)
  return { pcm, name: `Print · ${Math.round(s.audioTempo)} BPM`, pitch: s.audioRoot, estimated: false }
}

export function createDuplowelt({ ctx, gain, set }: VoiceNodes, destination: AudioNode, clock?: PulseClock): InstrumentVoice {
  const bus = gain(0)
  bus.connect(destination)
  let node: AudioWorkletNode | undefined
  let ready: Promise<void> | undefined
  let stopWatching: (() => void) | undefined
  let closed = false, resting = true, failed = false
  const current = {} as DuploScene
  // The mixer schedules before it awaits ready. Send this first lookahead
  // in the constructor. A short offline render can finish before Chrome
  // dispatches even the first message on a newly created node's port.
  const opening: Beat[] = []
  let through = -1
  const samples = tracks.map((_, i) => duploSound(i))
  const send = (message: Message) => node?.port.postMessage(message)

  function replace() {
    for (let i = 0; i < samples.length; i++) {
      const sound = duploSound(i)
      if (samples[i] === sound) continue
      samples[i] = sound
      send({ slot: i, sample: sound })
    }
  }
  function queue(step: number, when: number) {
    if (step <= through) return
    through = step
    if (node) send({ step, when })
    else if (!failed) opening.push({ step, when })
  }
  function pending() {
    opening.length = 0
    through = -1
    for (const beat of clock?.points ?? []) {
      if (beat.swung >= ctx.currentTime) queue(beat.step, beat.swung)
    }
  }
  function detach() {
    stopWatching?.()
    send('close')
    node?.port.close()
    node?.disconnect()
    node = undefined
  }
  function fail() {
    failed = true
    detach()
  }
  async function start() {
    try {
      await install(ctx)
      if (closed || ctx.state === 'closed') return
      replace()
      const beats = opening.splice(0).filter(beat => beat.when >= ctx.currentTime - 0.015)
      const options: Setup = { processorOptions: { frame: duploFrame(current), rate: sourceRate, samples, beats } }
      node = new AudioWorkletNode(ctx, processor, { numberOfInputs: 0, outputChannelCount: [2], ...options })
      node.onprocessorerror = fail
      node.connect(bus)
      stopWatching = duploCard.watch(replace)
      if (resting) send('rest')
    } catch {
      fail()
    }
  }
  return {
    get ready() { return ready },
    update(s: DuploScene) {
      if (closed) return
      let changed = resting
      for (const key of keys) {
        if (s[key] === current[key]) continue
        current[key] = s[key]
        changed ||= key !== 'audioDuplowelt'
      }
      set(bus.gain, s.audioDuplowelt / 100)
      if (node && changed) send({ frame: duploFrame(current) })
      if (resting) pending()
      resting = false
      ready ??= start()
    },
    pulse(_s, step, when) {
      if (!closed && !resting) queue(step, when)
    },
    play(pad, velocity) {
      if (!resting && Number.isInteger(pad) && pad >= 0 && pad < 4) send({ pad, velocity })
    },
    read(): DuploReading {
      return {
        time: ctx.currentTime, phase: (clock?.stepAt(ctx.currentTime) ?? -1) % 16,
        state: failed ? 'unavailable' : node ? 'active' : 'loading',
      }
    },
    silence() {
      opening.length = 0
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
